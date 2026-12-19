import { JUMP_SIM_VERSION_MAX, JumpReplayError, decodeReplay, jumpMedalFor, replayAttempt, type JumpMedal, type JumpMedals, type JumpReplay, type Level } from "@cdj/jump-sim";
import { chargerRegistre, etoilesDeLaPartie, idCampagne, masqueValide, ouvrirNiveauCampagne, parsePlace, placeId, type PlaceCampagne } from "@cdj/jump-sim/src/campagne";
import { HttpError } from "./errors";
import type { Platform, RequestInfo, Statement } from "./games";
import { SEUIL_COPIE_FANTOME_JUMP, pasDeCommandes, plusProcheJump } from "./jumpCopie";
import { replayUnits } from "./replayCost";

// Lot PJ1 (plateforme et Jump) — **le classement de chaque niveau de la campagne de Daily Jump** (`campagne-jump.json`, 6 mondes de 8 niveaux). Routes (sous `/api/jump`, comme le reste de Jump) :
//
//   POST /api/jump/campagne/submit { niveau: "1-1", replay, name? }       rejoué par le serveur sur le niveau figé du registre ; le meilleur temps de chaque joueur est gardé
//   GET  /api/jump/campagne/<niveau>/leaderboard?limit=10                 les premiers, ta ligne (ta place) et le nombre de joueurs classés du niveau
//   GET  /api/jump/campagne/me                                            ton meilleur temps et ta médaille sur chaque niveau (le panneau de la campagne)
//
// **Comme pour le classement du jour, le serveur ne fait jamais confiance à un temps annoncé** : la rediffusion est décodée, sa version vérifiée, puis rejouée par `replayAttempt` sur le niveau figé de la
// campagne (`ouvrirNiveauCampagne` : registre, fichier du monde, preuve et fantômes rejoués ; aucun générateur, aucun calcul d'un jour). Le serveur garde **son** temps (en pas) et ses morts ; la médaille vient
// des seuils figés du registre. **Anti-triche** : la preuve de l'auteur (Diamant) et les parties du joueur fictif (Or, Argent, Bronze) sont publiques ; une partie dont les commandes sont celles de l'un d'eux
// est refusée (409 `campaign_ghost_copy`, `jumpCopie.ts` : seuil mesuré sur les 48 niveaux). Table `jump_campaign_runs` : **le temps seulement, jamais la rediffusion** (rien à rejouer ni à montrer ensuite).
// Règles : `docs/jump/campagne-lot-jcg6.md`, « Classement des niveaux (PJ1) ».
//
// **Lot JCG9 — les étoiles** : un niveau de la campagne en simulation v17 a trois étoiles ; le rejeu les ramasse (`AttemptState.stars`, un masque de 3 bits) et le serveur garde, par joueur et par niveau, le masque
// **cumulé** des étoiles de toutes ses parties **finies et acceptées** (`stars`, colonne de `jump_campaign_runs`) : une étoile ramassée reste acquise même si la partie n'améliore pas le temps. Une partie qui ne
// finit pas (422) ou refusée (copie d'un fantôme) ne compte pas. Un niveau en v16 n'a pas d'étoile : masque 0, sans erreur.

/** Lecture du classement d'un niveau : lignes rendues au plus. */
export const CAMPAGNE_JUMP_LIGNES_MAX = 50;
/** Lectures du classement d'un niveau par adresse et par fenêtre (comptées en mémoire). */
export const CAMPAGNE_JUMP_LECTURES_PAR_ADRESSE = 300;
/** Le nombre de classés d'un niveau est gardé ce temps par instance (une lecture compte une ligne d'index par classé) ; un envoi accepté l'oublie. */
export const CAMPAGNE_JUMP_CLASSES_MEMO_MS = 30_000;

/** La table de la campagne (jointe à `JUMP_SCHEMA`). `niveau` : « 1-1 » à « 6-8 ». `hidden` : copie du joueur masqué (comme `jump_results.hidden`). */
export const JUMP_CAMPAGNE_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS jump_campaign_runs (
     niveau TEXT NOT NULL,
     player_id TEXT NOT NULL,
     ticks INTEGER NOT NULL,
     deaths INTEGER NOT NULL,
     submitted_at INTEGER NOT NULL,
     hidden INTEGER NOT NULL DEFAULT 0,
     stars INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (niveau, player_id)
   )`,
  // Le classement d'un niveau (les premiers, la place) lit cet index dans l'ordre ; « mes niveaux », l'effacement et « Changer mon code » passent par le joueur.
  `CREATE INDEX IF NOT EXISTS jump_campaign_by_time ON jump_campaign_runs (niveau, ticks, submitted_at, player_id)`,
  `CREATE INDEX IF NOT EXISTS jump_campaign_by_player ON jump_campaign_runs (player_id)`,
];

/** Un niveau de la campagne tel que le serveur le garde : le niveau à rejouer, ses seuils figés et les commandes publiques qu'une partie ne doit pas recopier. */
interface NiveauServi {
  place: PlaceCampagne;
  id: string;
  level: Level;
  medals: JumpMedals;
  references: Map<string, Uint8Array>;
}

export interface JumpCampagneKit {
  platform: Platform;
  /** Le joueur de l'en-tête `X-Player-Id` (en mode CrazyGames, celui du jeton) ; 400 `invalid_player` s'il est exigé et manque. */
  joueurEntete(req: Request, requis: boolean): string | null;
  /** Lot JCG7 : une partie acceptée (ses morts sont des chutes du look). */
  apresPartie?(playerId: string, morts: number): Promise<void>;
}

interface LigneClassee {
  rank: number;
  name: string;
  ticks: number;
  deaths: number;
  medal: JumpMedal | null;
  ref?: string;
}

/** Le niveau d'une adresse ou d'un corps (`1-1`) : `null` hors du registre. */
const placeDe = (texte: unknown): PlaceCampagne | null => (typeof texte === "string" ? parsePlace(texte) : null);

export function createJumpCampagne(kit: JumpCampagneKit) {
  const { platform } = kit;
  const { db, now, log, players, limits } = platform;
  const servis = new Map<string, Promise<NiveauServi>>();
  const classesMemo = new Map<string, { at: number; n: number }>();

  /** Le niveau d'une place : ouvert (preuve et fantômes rejoués), gardé en mémoire (48 au plus), une seule fois par instance même sous requêtes simultanées. */
  function niveauServi(place: PlaceCampagne): Promise<NiveauServi> {
    const cle = placeId(place);
    let p = servis.get(cle);
    if (!p) {
      p = (async () => {
        const ouvert = await ouvrirNiveauCampagne(place);
        if (typeof ouvert === "string") {
          log("ERROR", "campagne de Jump : niveau refusé", { niveau: cle, raison: ouvert.slice(0, 120) });
          throw new HttpError(503, "circuit_unavailable", "Niveau indisponible, réessaie plus tard");
        }
        const references = new Map<string, Uint8Array>();
        for (const f of ouvert.fantomes) references.set(f.medaille, pasDeCommandes(f.replay));
        return { place, id: idCampagne(place), level: ouvert.niveau.level, medals: ouvert.niveau.medals, references };
      })();
      p.catch(() => servis.delete(cle)); // un échec n'est pas gardé : la requête suivante réessaie
      servis.set(cle, p);
    }
    return p;
  }

  const classes = async (niveau: string): Promise<number> => (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM jump_campaign_runs WHERE niveau = ? AND hidden = 0", [niveau]))?.n ?? 0;
  async function participants(niveau: string): Promise<number> {
    const gardee = classesMemo.get(niveau);
    if (gardee && now() - gardee.at < CAMPAGNE_JUMP_CLASSES_MEMO_MS) return gardee.n;
    const n = await classes(niveau);
    classesMemo.set(niveau, { at: now(), n });
    return n;
  }

  /** La place d'un temps : les classés visibles qui passent devant (moins de pas, ou autant de pas et envoyé avant, ou au même instant avec un identifiant plus petit), plus un. */
  async function rank(niveau: string, ticks: number, submittedAt: number, playerId: string): Promise<number> {
    const row = await db.first<{ n: number }>(
      "SELECT COUNT(*) AS n FROM jump_campaign_runs WHERE niveau = ? AND hidden = 0 AND (ticks < ? OR (ticks = ? AND (submitted_at < ? OR (submitted_at = ? AND player_id < ?))))",
      [niveau, ticks, ticks, submittedAt, submittedAt, playerId],
    );
    return (row?.n ?? 0) + 1;
  }

  /** `POST /api/jump/campagne/submit` : voir l'en-tête du fichier. */
  async function submit(req: Request, info: RequestInfo): Promise<unknown> {
    // 1. Débit, compté en base, avant de lire le corps et avant tout rejeu.
    await platform.hitAddress(info, "jcmp", limits.perClient);
    const playerId = kit.joueurEntete(req, true)!;
    await platform.hit(await platform.hashKey("jcp", playerId), limits.perPlayer);
    const body = await platform.readJson(req);
    const place = placeDe(body.niveau);
    if (!place) throw new HttpError(404, "not_found", "Niveau inconnu");
    if (typeof body.replay !== "string" || body.replay.length === 0) throw new HttpError(400, "invalid_replay", "Rediffusion manquante");
    // 2. Le joueur et son pseudo, la rediffusion lisible, sa version, le bon niveau : du moins cher au plus cher.
    await players.assertActive(playerId);
    const known = await players.find(playerId);
    const name = await players.resolveName(playerId, body.name, known);
    let replay: JumpReplay;
    try {
      replay = decodeReplay(body.replay);
    } catch (e) {
      throw new HttpError(400, "invalid_replay", e instanceof JumpReplayError ? e.message : "Rediffusion illisible");
    }
    if (replay.simVersion > JUMP_SIM_VERSION_MAX) throw new HttpError(409, "version", `Rediffusion v${replay.simVersion}, serveur v${JUMP_SIM_VERSION_MAX} : recharge la page`);
    const niveau = await niveauServi(place);
    if (replay.simVersion !== niveau.level.simVersion) throw new HttpError(409, "version", `Rediffusion v${replay.simVersion}, niveau en v${niveau.level.simVersion} : recharge la page`);
    if (replay.levelId !== niveau.id) throw new HttpError(400, "invalid_replay", "Cette rediffusion n'est pas celle de ce niveau");
    // Un essai part du départ, à l'arrêt, chrono à zéro (comme un jour : une « vie » qui repartirait d'un point de passage n'est pas un essai).
    if (replay.start.checkpoint !== -1 || replay.start.time !== 0 || replay.start.elan !== 0 || replay.start.sections.length !== 0) throw new HttpError(400, "invalid_replay", "Un essai part du départ du niveau");
    // 3. Le rejeu, la seule source du temps et des morts.
    platform.spendReplays(replayUnits(replay.runs)); // plafond global de rejeux de l'instance, proportionnel à la durée (503 au-delà)
    let r;
    try {
      r = replayAttempt(niveau.level, replay, niveau.id);
    } catch (e) {
      throw new HttpError(400, "invalid_replay", e instanceof JumpReplayError ? e.message : "Rediffusion illisible");
    }
    if (!r.finished) throw new HttpError(422, "not_finished", "Cet essai n'arrive pas au bout du niveau");

    // 4. **Anti-triche** : la preuve de l'auteur et les parties du joueur fictif sont publiques. Jamais d'identifiant ni de pseudo dans le journal : le niveau, la référence et la ressemblance.
    const proche = plusProcheJump(pasDeCommandes(replay), niveau.references);
    const ressemblance = proche ? Math.round(proche.ressemblance * 1000) / 1000 : 0;
    if (proche && proche.ressemblance >= SEUIL_COPIE_FANTOME_JUMP) {
      log("WARNING", "partie de campagne de Jump refusée : copie d'un fantôme", { niveau: placeId(place), reference: proche.nom, ressemblance });
      throw new HttpError(409, "campaign_ghost_copy", "Cette partie recopie un fantôme de médaille");
    }

    const cle = placeId(place);
    const t = now();
    await players.save(playerId, name, known);
    const ticks = r.time;
    const deaths = r.deaths.length;
    const previous = await db.first<{ ticks: number; deaths: number; submitted_at: number; stars: number }>("SELECT ticks, deaths, submitted_at, stars FROM jump_campaign_runs WHERE niveau = ? AND player_id = ?", [cle, playerId]);
    const improved = !previous || ticks < previous.ticks;
    // Les étoiles de cette partie (rejouées) s'ajoutent à celles déjà acquises, meilleure ou non.
    const etoiles = masqueValide(etoilesDeLaPartie(r.final));
    const avant = masqueValide(previous?.stars ?? 0);
    const acquises = avant | etoiles;
    const nouvelles = etoiles & ~avant;
    if (improved) {
      await db.run(
        `INSERT INTO jump_campaign_runs (niveau, player_id, ticks, deaths, submitted_at, hidden, stars) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (niveau, player_id) DO UPDATE SET ticks = excluded.ticks, deaths = excluded.deaths, submitted_at = excluded.submitted_at, stars = (jump_campaign_runs.stars | excluded.stars) WHERE excluded.ticks < jump_campaign_runs.ticks`,
        [cle, playerId, ticks, deaths, t, known?.hidden === 1 ? 1 : 0, etoiles], // un joueur masqué reste masqué
      );
      classesMemo.delete(cle);
    } else if (nouvelles !== 0) {
      await db.run("UPDATE jump_campaign_runs SET stars = (stars | ?) WHERE niveau = ? AND player_id = ?", [nouvelles, cle, playerId]);
    }
    await kit.apresPartie?.(playerId, deaths);
    log("INFO", "temps de campagne de Jump", { niveau: cle, ticks, deaths, improved, ressemblance, etoiles: nouvelles });
    const best = improved ? { ticks, deaths, at: t } : { ticks: previous!.ticks, deaths: previous!.deaths, at: previous!.submitted_at };
    return {
      accepted: true,
      improved,
      niveau: cle,
      ticks,
      deaths,
      bestTicks: best.ticks,
      bestDeaths: best.deaths,
      rank: await rank(cle, best.ticks, best.at, playerId),
      participants: await classes(cle),
      medal: jumpMedalFor(ticks, niveau.medals),
      bestMedal: jumpMedalFor(best.ticks, niveau.medals),
      etoiles, // celles de cette partie (masque : bit n − 1 = étoile n)
      acquises, // le cumul du joueur sur ce niveau
      nouvelles, // ce que cette partie ajoute
    };
  }

  /** `GET /api/jump/campagne/<niveau>/leaderboard?limit=10` : `{ niveau, participants, top [{ rank, name, ticks, deaths, medal, ref? }], me }`. Les seuils sont ceux du registre (un fichier léger). */
  async function leaderboard(texte: string, req: Request, url: URL, info: RequestInfo): Promise<unknown> {
    const place = placeDe(texte);
    if (!place) throw new HttpError(404, "not_found", "Niveau inconnu");
    await platform.readHitAddress(info, "jcmpl", CAMPAGNE_JUMP_LECTURES_PAR_ADRESSE);
    const limit = Math.min(CAMPAGNE_JUMP_LIGNES_MAX, Math.max(1, Math.floor(Number(url.searchParams.get("limit") ?? 10)) || 10));
    const me = kit.joueurEntete(req, false);
    const cle = placeId(place);
    const medals = await seuils(place);
    const count = await participants(cle);
    if (count === 0 && !me) return { niveau: cle, participants: 0, top: [], me: null };
    const rows = await db.all<{ ticks: number; deaths: number; name: string; ref: string | null }>(
      "SELECT r.ticks AS ticks, r.deaths AS deaths, p.name AS name, p.ref AS ref FROM jump_campaign_runs r JOIN players p ON p.id = r.player_id WHERE r.niveau = ? AND r.hidden = 0 ORDER BY r.ticks ASC, r.submitted_at ASC, r.player_id ASC LIMIT ?",
      [cle, limit],
    );
    const top: LigneClassee[] = rows.map((r, i) => ({ rank: i + 1, name: r.name, ticks: r.ticks, deaths: r.deaths, medal: jumpMedalFor(r.ticks, medals), ...(r.ref ? { ref: r.ref } : {}) }));
    let mine: LigneClassee | null = null;
    if (me) {
      const own = await db.first<{ ticks: number; deaths: number; submitted_at: number; name: string | null; ref: string | null }>(
        "SELECT r.ticks AS ticks, r.deaths AS deaths, r.submitted_at AS submitted_at, p.name AS name, p.ref AS ref FROM jump_campaign_runs r JOIN players p ON p.id = r.player_id WHERE r.niveau = ? AND r.player_id = ?",
        [cle, me],
      );
      if (own) mine = { rank: await rank(cle, own.ticks, own.submitted_at, me), name: own.name ?? "", ticks: own.ticks, deaths: own.deaths, medal: jumpMedalFor(own.ticks, medals), ...(own.ref ? { ref: own.ref } : {}) };
    }
    return { niveau: cle, participants: Math.max(count, mine ? mine.rank : 0), top, me: mine };
  }

  /** Les seuils des médailles d'un niveau : ceux du registre figé (le niveau n'est pas ouvert pour eux). */
  async function seuils(place: PlaceCampagne): Promise<JumpMedals> {
    const registre = await chargerRegistre();
    const entree = registre.mondes[place.monde]?.niveaux[place.niveau];
    if (!entree) throw new HttpError(404, "not_found", "Niveau inconnu");
    return entree.medailles;
  }

  /** `GET /api/jump/campagne/me` : le meilleur temps du joueur et sa médaille sur chaque niveau où il est classé (une requête par joueur) ; un invité : une liste vide. */
  async function mine(req: Request, info: RequestInfo): Promise<unknown> {
    await platform.readHitAddress(info, "jcmpm", CAMPAGNE_JUMP_LECTURES_PAR_ADRESSE);
    const me = kit.joueurEntete(req, false);
    if (me === null) return { niveaux: [] };
    await players.assertActive(me);
    const rows = await db.all<{ niveau: string; ticks: number; deaths: number; stars: number }>("SELECT niveau, ticks, deaths, stars FROM jump_campaign_runs WHERE player_id = ?", [me]);
    const niveaux = [];
    for (const r of rows) {
      const place = placeDe(r.niveau);
      if (place) niveaux.push({ niveau: r.niveau, ticks: r.ticks, deaths: r.deaths, medal: jumpMedalFor(r.ticks, await seuils(place)), etoiles: masqueValide(r.stars) });
    }
    return { niveaux };
  }

  /** Les routes de la campagne ; `undefined` : ce chemin n'est pas à la campagne. */
  async function route(path: string, req: Request, url: URL, info: RequestInfo): Promise<unknown> {
    if (path === "/api/jump/campagne/submit") {
      if (req.method !== "POST") throw new HttpError(405, "method_not_allowed", "POST attendu");
      return await submit(req, info);
    }
    if (path === "/api/jump/campagne/me") {
      if (req.method !== "GET") throw new HttpError(405, "method_not_allowed", "GET attendu");
      return await mine(req, info);
    }
    const m = /^\/api\/jump\/campagne\/([^/]+)\/leaderboard$/.exec(path);
    if (m) {
      if (req.method !== "GET") throw new HttpError(405, "method_not_allowed", "GET attendu");
      let niveau: string;
      try {
        niveau = decodeURIComponent(m[1]!);
      } catch {
        throw new HttpError(404, "not_found", "Niveau inconnu");
      }
      return await leaderboard(niveau, req, url, info);
    }
    return undefined;
  }

  return {
    route,
    oublier: () => {
      servis.clear();
      classesMemo.clear();
    },
    /** « Changer mon code » : les temps suivent le joueur. */
    rotateStatements: (oldId: string, newId: string): Statement[] => [{ sql: "UPDATE jump_campaign_runs SET player_id = ? WHERE player_id = ?", params: [newId, oldId] }],
    /** Masquer (ou rétablir) un joueur : ses temps quittent (ou reviennent dans) les classements. */
    masquer: (id: string, masque: boolean): Statement[] => [{ sql: "UPDATE jump_campaign_runs SET hidden = ? WHERE player_id = ?", params: [masque ? 1 : 0, id] }],
    /** Effacement d'un joueur (lot R5) : le nombre de temps et la suppression. */
    async effacer(id: string): Promise<{ n: number; statements: Statement[] }> {
      const row = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM jump_campaign_runs WHERE player_id = ?", [id]);
      return { n: row?.n ?? 0, statements: [{ sql: "DELETE FROM jump_campaign_runs WHERE player_id = ?", params: [id] }] };
    },
  };
}
