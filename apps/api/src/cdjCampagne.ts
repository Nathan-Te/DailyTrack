import { ReplayError, SIM_VERSION, campagneTrackId, circuitCampagne, decodeReplay, lirePlace, medalFor, nomCircuitCampagne, parseTrack, replayRace, type CircuitCampagne, type Medal, type PlaceCampagne, type Track } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { SEUIL_COPIE_FANTOME, commandesDe, pasDeCommandes, plusProche } from "./copieFantome";
import type { SqlDb } from "./db";
import { HttpError } from "./errors";
import type { Platform, RequestInfo, Statement } from "./games";
import type { Logger } from "./log";
import { calculerNiveau, type CircuitCampagneCalcule, type ExecuteurNiveaux } from "./niveauxFil";
import { replayUnits } from "./replayCost";

// Lot PCG2 (plateforme et Track) — **le classement de chaque circuit de la campagne** (`campagne-track.json`, 8 coupes de 5 circuits). Routes (sous `/api`, comme le reste de Track) :
//
//   POST /api/campagne/submit { circuit: "1-1", replay, name?, voiture? }   rejoué par le serveur sur le circuit refait depuis le registre ; le meilleur temps de chaque joueur est gardé
//   GET  /api/campagne/<circuit>/leaderboard?limit=10                      les premiers, ta ligne (ta place) et le nombre de joueurs classés du circuit
//   GET  /api/campagne/me                                                  ton meilleur temps et ta médaille sur chaque circuit (l'écran de la campagne)
//
// **Comme pour le classement du jour, le serveur ne fait jamais confiance à un temps annoncé** : la rediffusion est décodée, sa version vérifiée, puis rejouée par `replayRace` sur le circuit
// de la campagne (refait depuis sa graine, sa version du générateur et son format, comme le jeu : `campagneCircuit`, dans le fil de calcul). La médaille vient des seuils figés du registre.
// **Anti-triche** : les fantômes des médailles et la course du pilote sont publics ; une course qui en reprend les commandes sur presque tous les pas est refusée (409 `campaign_ghost_copy`,
// `copieFantome.ts` : seuil mesuré sur les 40 circuits). Table `campaign_runs` : **le temps seulement, jamais la rediffusion** (rien à rejouer ni à montrer ensuite). Règles :
// `docs/track/campagne-lot-tcg4.md`, « Classement des circuits (PCG2) ».

/** Lecture du classement d'un circuit : lignes rendues au plus. */
export const CAMPAGNE_LIGNES_MAX = 50;
/** Lot PCG2 : lectures du classement d'un circuit par adresse et par fenêtre (comptées en mémoire). */
export const CAMPAGNE_LECTURES_PAR_ADRESSE = 300;
/** Le nombre de classés d'un circuit est gardé ce temps par instance (une lecture compte une ligne d'index par classé) ; un envoi accepté l'oublie. */
export const CAMPAGNE_CLASSES_MEMO_MS = 30_000;

/** La table de la campagne (jointe à `CDJ_SCHEMA`). `circuit` : « 1-1 » à « 8-5 ». `hidden` : copie du joueur masqué (comme `results.hidden`). */
export const CAMPAGNE_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS campaign_runs (
     circuit TEXT NOT NULL,
     player_id TEXT NOT NULL,
     ms INTEGER NOT NULL,
     respawns INTEGER NOT NULL,
     submitted_at INTEGER NOT NULL,
     hidden INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (circuit, player_id)
   )`,
  // Le classement d'un circuit (les premiers, la place) lit cet index dans l'ordre ; « mes circuits », l'effacement et « Changer mon code » passent par le joueur.
  `CREATE INDEX IF NOT EXISTS campaign_by_time ON campaign_runs (circuit, ms, submitted_at)`,
  `CREATE INDEX IF NOT EXISTS campaign_by_player ON campaign_runs (player_id)`,
];

/** Un circuit de la campagne tel que le serveur le garde : la piste à rejouer, ses seuils figés et les commandes publiques qu'une course ne doit pas recopier. */
interface CircuitServi {
  place: PlaceCampagne;
  entree: CircuitCampagne;
  track: Track;
  references: Map<string, Float64Array>;
}

export interface CampagneKit {
  db: SqlDb;
  now: () => number;
  log: Logger;
  platform: Platform;
  /** Ce qui calcule le circuit hors du fil principal ; absent : sur place. */
  niveaux?: ExecuteurNiveaux;
  /** Le joueur qui lit (en-tête `X-Player-Id`, ou le jeton CrazyGames), ou `null` : un spectateur, un invité. */
  playerOf(req: Request, url: URL, route: string): string | null;
}

const nomDe = (p: PlaceCampagne) => nomCircuitCampagne(p);
/** Le circuit d'une adresse ou d'un corps (`1-1`) : `null` hors du registre. */
const placeDe = (texte: unknown): PlaceCampagne | null => lirePlace(typeof texte === "string" ? texte : null);

export function createCampagne(kit: CampagneKit) {
  const { db, now, log, platform } = kit;
  const { players, limits } = platform;
  const servis = new Map<string, Promise<CircuitServi>>();
  const classesMemo = new Map<string, { at: number; n: number }>();

  /** Le circuit d'une place : refait par le fil de calcul (le générateur coûte ≈ 0,4 s), gardé en mémoire (40 au plus), une seule fois par instance même sous requêtes simultanées. */
  function circuitServi(place: PlaceCampagne): Promise<CircuitServi> {
    const nom = nomDe(place);
    let p = servis.get(nom);
    if (!p) {
      p = (async () => {
        const entree = circuitCampagne(place)!;
        const demande = { jeu: "campagne" as const, coupe: place.coupe, circuit: place.circuit };
        const c = (kit.niveaux ? await kit.niveaux.rejouer(demande) : calculerNiveau(demande)) as CircuitCampagneCalcule;
        if (!c || c.trackId !== campagneTrackId(place, entree.g)) throw new HttpError(503, "circuit_unavailable", "Circuit indisponible, réessaie plus tard");
        const references = new Map<string, Float64Array>([["pilote", commandesDe(decodeReplay(c.pilote))]]);
        const fantomes = await fantomesDuCircuit(place);
        if (fantomes) for (const m of ["author", "gold", "silver", "bronze"] as Medal[]) references.set(m, commandesDe(decodeReplay(fantomes.replays[m])));
        return { place, entree, track: parseTrack(c.trackId, c.spec), references };
      })();
      p.catch(() => servis.delete(nom)); // un échec n'est pas gardé : la requête suivante réessaie
      servis.set(nom, p);
    }
    return p;
  }

  async function participants(circuit: string): Promise<number> {
    const gardee = classesMemo.get(circuit);
    if (gardee && now() - gardee.at < CAMPAGNE_CLASSES_MEMO_MS) return gardee.n;
    const n = await classes(circuit);
    classesMemo.set(circuit, { at: now(), n });
    return n;
  }
  const classes = async (circuit: string): Promise<number> => (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM campaign_runs WHERE circuit = ? AND hidden = 0", [circuit]))?.n ?? 0;

  async function rank(circuit: string, ms: number, submittedAt: number): Promise<number> {
    const row = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM campaign_runs WHERE circuit = ? AND hidden = 0 AND (ms < ? OR (ms = ? AND submitted_at < ?))", [circuit, ms, ms, submittedAt]);
    return (row?.n ?? 0) + 1;
  }

  /** `POST /api/campagne/submit` : voir l'en-tête du fichier. Le joueur vient de l'en-tête `X-Player-Id` (en mode CrazyGames, du jeton : `crazygames.ts`). */
  async function submit(req: Request, info: RequestInfo): Promise<unknown> {
    const body = await kit.platform.readJson(req);
    const playerId = platform.playerIdOf(req.headers.get("x-player-id") ?? body.playerId);
    const place = placeDe(body.circuit);
    if (!place) throw new HttpError(404, "unknown_circuit", "Circuit inconnu");
    if (typeof body.replay !== "string" || body.replay.length === 0) throw new HttpError(400, "invalid_replay", "Rediffusion manquante");
    await platform.hitAddress(info, "cmp", limits.perClient);
    await platform.hit(await platform.hashKey("p", playerId), limits.perPlayer);
    await players.assertActive(playerId);
    const known = await players.find(playerId);
    const name = await players.resolveName(playerId, body.name, known);

    // Vérifications bon marché d'abord, rejeu (coûteux) ensuite.
    let replay;
    try {
      replay = decodeReplay(body.replay);
    } catch (e) {
      throw new HttpError(400, "invalid_replay", e instanceof ReplayError ? e.message : "Rediffusion illisible");
    }
    if (replay.simVersion !== SIM_VERSION) {
      const why = replay.simVersion < SIM_VERSION ? "une ancienne version du jeu" : "une version du jeu plus récente que le serveur";
      throw new HttpError(409, "sim_version", `Course enregistrée avec ${why} (simulation v${replay.simVersion}, serveur v${SIM_VERSION}) : recharge la page et refais un temps`);
    }
    const circuit = await circuitServi(place);
    if (replay.trackId !== campagneTrackId(place, circuit.entree.g)) throw new HttpError(409, "track_mismatch", "Cette rediffusion n'est pas celle de ce circuit");
    platform.spendReplays(replayUnits(replay.runs)); // plafond global de rejeux de l'instance, proportionnel à la durée (503 au-delà)
    const result = replayRace(circuit.track, replay); // la seule source du temps
    if (!result.finished) throw new HttpError(422, "not_finished", "Cette rediffusion ne franchit pas la ligne d'arrivée");

    // **Anti-triche** : les fantômes des médailles et la course du pilote sont publics. Jamais d'identifiant ni de pseudo dans le journal : le circuit, la référence et la ressemblance.
    const proche = plusProche(pasDeCommandes(replay.runs, result.ticks), circuit.references);
    if (proche && proche.ressemblance >= SEUIL_COPIE_FANTOME) {
      log("WARNING", "course de campagne refusée : copie d'un fantôme", { circuit: nomDe(place), reference: proche.nom, ressemblance: Math.round(proche.ressemblance * 1000) / 1000 });
      throw new HttpError(409, "campaign_ghost_copy", "Cette course recopie un fantôme de médaille");
    }

    const t = now();
    await players.save(playerId, name, known);
    const cle = nomDe(place);
    const previous = await db.first<{ ms: number; submitted_at: number }>("SELECT ms, submitted_at FROM campaign_runs WHERE circuit = ? AND player_id = ?", [cle, playerId]);
    const improved = !previous || result.finishMs < previous.ms;
    if (improved) {
      await db.run(
        `INSERT INTO campaign_runs (circuit, player_id, ms, respawns, submitted_at, hidden) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (circuit, player_id) DO UPDATE SET ms = excluded.ms, respawns = excluded.respawns, submitted_at = excluded.submitted_at WHERE excluded.ms < campaign_runs.ms`,
        [cle, playerId, result.finishMs, result.respawns, t, known?.hidden === 1 ? 1 : 0], // un joueur masqué reste masqué
      );
      classesMemo.delete(cle);
    }
    log("INFO", "temps de campagne", { circuit: cle, ms: result.finishMs, improved });
    const bestMs = improved ? result.finishMs : previous!.ms;
    const bestAt = improved ? t : previous!.submitted_at;
    return {
      accepted: true,
      improved,
      circuit: cle,
      ms: result.finishMs,
      bestMs,
      rank: await rank(cle, bestMs, bestAt),
      participants: await classes(cle),
      medal: medalFor(result.finishMs, circuit.entree.medailles) as Medal | null,
      bestMedal: medalFor(bestMs, circuit.entree.medailles) as Medal | null,
    };
  }

  /** `GET /api/campagne/<circuit>/leaderboard?limit=10` : `{ circuit, participants, top [{ rank, name, ms, medal }], me }`. Les seuils sont ceux du registre : aucun calcul de circuit. */
  async function leaderboard(circuit: string, req: Request, url: URL, info: RequestInfo): Promise<unknown> {
    const place = placeDe(circuit);
    if (!place) throw new HttpError(404, "unknown_circuit", "Circuit inconnu");
    await platform.readHitAddress(info, "cmpl", CAMPAGNE_LECTURES_PAR_ADRESSE);
    const limit = Math.min(CAMPAGNE_LIGNES_MAX, Math.max(1, Math.floor(Number(url.searchParams.get("limit") ?? 10)) || 10));
    const me = kit.playerOf(req, url, "campagne");
    const cle = nomDe(place);
    const entree = circuitCampagne(place)!;
    const count = await participants(cle);
    if (count === 0 && !me) return { circuit: cle, participants: 0, top: [], me: null };
    const rows = await db.all<{ ms: number; name: string; ref: string | null }>(
      "SELECT r.ms AS ms, p.name AS name, p.ref AS ref FROM campaign_runs r JOIN players p ON p.id = r.player_id WHERE r.circuit = ? AND r.hidden = 0 ORDER BY r.ms ASC, r.submitted_at ASC LIMIT ?",
      [cle, limit],
    );
    const top = rows.map((r, i) => ({ rank: i + 1, name: r.name, ms: r.ms, medal: medalFor(r.ms, entree.medailles) as Medal | null, ...(r.ref ? { ref: r.ref } : {}) }));
    let mine: { rank: number; name: string; ms: number; medal: Medal | null; ref?: string } | null = null;
    if (me) {
      const own = await db.first<{ ms: number; submitted_at: number; name: string | null; ref: string | null }>(
        "SELECT r.ms AS ms, r.submitted_at AS submitted_at, p.name AS name, p.ref AS ref FROM campaign_runs r JOIN players p ON p.id = r.player_id WHERE r.circuit = ? AND r.player_id = ?",
        [cle, me],
      );
      if (own) mine = { rank: await rank(cle, own.ms, own.submitted_at), name: own.name ?? "", ms: own.ms, medal: medalFor(own.ms, entree.medailles), ...(own.ref ? { ref: own.ref } : {}) };
    }
    return { circuit: cle, participants: Math.max(count, mine ? mine.rank : 0), top, me: mine };
  }

  /** `GET /api/campagne/me` : le meilleur temps du joueur et sa médaille sur chaque circuit où il est classé (une requête par joueur) ; un invité ou un joueur inconnu : une liste vide. */
  async function mine(req: Request, url: URL, info: RequestInfo): Promise<unknown> {
    await platform.readHitAddress(info, "cmpm", CAMPAGNE_LECTURES_PAR_ADRESSE);
    const me = kit.playerOf(req, url, "campagne");
    if (me === null) return { circuits: [] };
    await players.assertActive(me);
    const rows = await db.all<{ circuit: string; ms: number }>("SELECT circuit, ms FROM campaign_runs WHERE player_id = ?", [me]);
    const circuits = [];
    for (const r of rows) {
      const place = placeDe(r.circuit);
      if (place) circuits.push({ circuit: r.circuit, ms: r.ms, medal: medalFor(r.ms, circuitCampagne(place)!.medailles) as Medal | null });
    }
    return { circuits };
  }

  /** Les routes de la campagne ; `undefined` : ce chemin n'est pas à la campagne. */
  async function route(path: string, req: Request, url: URL, info: RequestInfo): Promise<unknown> {
    if (path === "/api/campagne/submit") {
      if (req.method !== "POST") throw new HttpError(405, "method_not_allowed", "POST attendu");
      return await submit(req, info);
    }
    if (path === "/api/campagne/me") {
      if (req.method !== "GET") throw new HttpError(405, "method_not_allowed", "GET attendu");
      return await mine(req, url, info);
    }
    const m = /^\/api\/campagne\/([^/]+)\/leaderboard$/.exec(path);
    if (m) {
      if (req.method !== "GET") throw new HttpError(405, "method_not_allowed", "GET attendu");
      return await leaderboard(decodeURIComponentSure(m[1]!), req, url, info);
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
    rotateStatements: (oldId: string, newId: string): Statement[] => [{ sql: "UPDATE campaign_runs SET player_id = ? WHERE player_id = ?", params: [newId, oldId] }],
    /** Masquer (ou rétablir) un joueur : ses temps quittent (ou reviennent dans) les classements. */
    masquer: (id: string, masque: boolean): Statement[] => [{ sql: "UPDATE campaign_runs SET hidden = ? WHERE player_id = ?", params: [masque ? 1 : 0, id] }],
    /** Effacement d'un joueur (lot R5) : le nombre de temps et la suppression. */
    async effacer(id: string): Promise<{ n: number; statements: Statement[] }> {
      const row = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM campaign_runs WHERE player_id = ?", [id]);
      return { n: row?.n ?? 0, statements: [{ sql: "DELETE FROM campaign_runs WHERE player_id = ?", params: [id] }] };
    },
  };
}

function decodeURIComponentSure(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    throw new HttpError(404, "unknown_circuit", "Circuit inconnu");
  }
}
