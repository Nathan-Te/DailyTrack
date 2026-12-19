import type { JumpMedals } from "@cdj/jump-sim";
import { jumpMedalFor } from "@cdj/jump-sim";
import { chargerRegistre, parsePlace } from "@cdj/jump-sim/src/campagne";
import { masqueValide } from "@cdj/jump-sim/src/campagne";
import { LOOK_DEFAUT, OBJETS_A_GAGNER, lireLook, lookBienForme, lookRefuse, nombreGagnes, objetsGagnes, progresLook, type Look, type MedailleLook, type ProgresLook } from "@cdj/jump-sim/src/look";
import { HttpError } from "./errors";
import type { Platform, RequestInfo, Statement } from "./games";

// Lot JCG7 (plateforme et Jump) — **le look de Jumpy, gardé et vérifié par le serveur**. Routes (sous `/api/jump`, comme le reste de Jump ; joueur en `X-Player-Id`, en mode CrazyGames celui du jeton) :
//
//   GET /api/jump/look           ton avancement, les objets gagnés, ton look équipé (un invité : le look de départ, rien de gagné)
//   PUT /api/jump/look { look }  équipe un look ; refusé (403 `look_locked`) si un objet n'est pas gagné, (400 `invalid_look`) s'il est mal formé
//
// **Le serveur ne croit jamais ce que le jeu dit avoir gagné** : il recalcule l'avancement à chaque lecture et à chaque équipement, depuis les parties qu'il a lui-même rejouées — les niveaux de la campagne
// (`jump_campaign_runs`, lot PJ1) et leur médaille (seuils du registre figé), les défis du jour finis (`jump_results`, hors aperçu) et leur médaille (`jump_levels.medals`, le niveau gardé de chaque jour), la plus
// longue série de jours, et les chutes comptées ici (`chutes` : chaque vie acceptée par `POST /api/jump/lives`, chaque mort d'une partie de campagne acceptée). La règle est celle du jeu (`progresLook`,
// `packages/jump-sim/src/look.ts`). **Le look n'est qu'un affichage** : il n'entre dans aucune rediffusion ni aucun classement. Table `jump_looks` : une ligne par joueur (le look, les chutes) ; vidée à la remise
// à zéro et à l'effacement du joueur (crochet `effacement` de Jump). Règles : `docs/jump/look-lot-jcg7.md`.

/** Lectures par adresse et par fenêtre (comptées en mémoire, comme les lectures de la campagne). */
export const LOOK_JUMP_LECTURES_PAR_ADRESSE = 300;

/** La table du look (jointe à `JUMP_SCHEMA`). `look` : JSON `{ corps, yeux, chapeau, trainee, mort, arrivee }`, `NULL` : jamais équipé (le look de départ). `chutes` : les morts comptées. */
export const JUMP_LOOK_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS jump_looks (
     player_id TEXT PRIMARY KEY,
     look TEXT,
     chutes INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL
   )`,
];

export interface JumpLookKit {
  platform: Platform;
  /** Le joueur de l'en-tête `X-Player-Id` (en mode CrazyGames, celui du jeton) ; 400 `invalid_player` s'il est exigé et manque. */
  joueurEntete(req: Request, requis: boolean): string | null;
  /**
   * Les vies du jour : elles ne s'ajoutent aux chutes gardées qu'à leur oubli (`oubliDesVies`, dans la transaction de l'oubli, pour ne
   * pas écrire une ligne de plus par lot de vies) ; d'ici là elles se lisent dans `jump_lives`. `avantLecture` lance l'oubli des jours
   * fermés (s'il reste à faire) ; `joursDesVies` dit les jours encore ouverts (aujourd'hui, et hier pendant la grâce).
   */
  avantLecture?(): Promise<void>;
  joursDesVies?(): number[];
}

/** La réponse des deux routes. */
export interface EtatLookJump {
  look: Look;
  gagnes: string[];
  nombre: number;
  total: number;
  progres: ProgresLook;
  /** Vrai sans joueur reconnu (aucun en-tête ; sur CrazyGames, aucun jeton) : le jeu garde alors son calcul local. */
  invite: boolean;
}

export function createJumpLook(kit: JumpLookKit) {
  const { platform } = kit;
  const { db, now, log, players, limits } = platform;

  /** Les vies du joueur aux jours pas encore oubliés (lectures par la clé `(day, player_id)`). */
  async function viesOuvertes(playerId: string): Promise<number> {
    const jours = kit.joursDesVies?.() ?? [];
    if (jours.length === 0) return 0;
    const r = await db.first<{ n: number | null }>(
      `SELECT SUM(count) AS n FROM jump_lives WHERE day IN (${jours.map(() => "?").join(", ")}) AND player_id = ?`,
      [...jours, playerId],
    );
    return r?.n ?? 0;
  }

  /** L'avancement du joueur, recalculé depuis ses parties (trois lectures indexées par le joueur). */
  async function avancement(playerId: string): Promise<{ progres: ProgresLook; ligne: { look: string | null; chutes: number } | null }> {
    await kit.avantLecture?.();
    const [niveaux, jours, ligne, registre, vies] = await Promise.all([
      db.all<{ niveau: string; ticks: number; stars: number }>("SELECT niveau, ticks, stars FROM jump_campaign_runs WHERE player_id = ?", [playerId]),
      db.all<{ day: number; ticks: number; medals: string | null }>(
        "SELECT r.day AS day, r.ticks AS ticks, l.medals AS medals FROM jump_results r LEFT JOIN jump_levels l ON l.day = r.day WHERE r.player_id = ? AND r.apercu = 0",
        [playerId],
      ),
      db.first<{ look: string | null; chutes: number }>("SELECT look, chutes FROM jump_looks WHERE player_id = ?", [playerId]),
      chargerRegistre(),
      viesOuvertes(playerId),
    ]);
    const medailleNiveau = (niveau: string, ticks: number): MedailleLook => {
      const p = parsePlace(niveau);
      const seuils = p ? registre.mondes[p.monde]?.niveaux[p.niveau]?.medailles : undefined;
      return seuils ? jumpMedalFor(ticks, seuils) : null;
    };
    const medailleJour = (ticks: number, medals: string | null): MedailleLook => {
      if (!medals) return null; // le niveau du jour n'est plus gardé : la médaille ne compte pas (le jour, si)
      try {
        return jumpMedalFor(ticks, JSON.parse(medals) as JumpMedals);
      } catch {
        return null;
      }
    };
    const progres = progresLook({
      niveaux: niveaux.map((r) => ({ place: r.niveau, medaille: medailleNiveau(r.niveau, r.ticks), etoiles: masqueValide(r.stars) })),
      jours: jours.map((r) => ({ jour: r.day, medaille: medailleJour(r.ticks, r.medals) })),
      chutes: (ligne?.chutes ?? 0) + vies,
    });
    return { progres, ligne };
  }

  function etat(look: Look, progres: ProgresLook): EtatLookJump {
    const gagnes = objetsGagnes(progres);
    // Un look gardé dont un objet n'est plus gagné (une partie retirée par l'administration) reprend le départ pour cette catégorie.
    const g = new Set(gagnes);
    const vu = { ...look };
    for (const c of Object.keys(vu) as (keyof Look)[]) if (!g.has(vu[c])) vu[c] = LOOK_DEFAUT[c];
    return { look: vu, gagnes, nombre: nombreGagnes(gagnes), total: OBJETS_A_GAGNER, progres, invite: false };
  }

  /** `GET /api/jump/look`. */
  async function lire(req: Request, info: RequestInfo): Promise<EtatLookJump> {
    await platform.readHitAddress(info, "jlook", LOOK_JUMP_LECTURES_PAR_ADRESSE);
    const me = kit.joueurEntete(req, false);
    if (me === null) return { ...etat({ ...LOOK_DEFAUT }, progresLook({ niveaux: [], jours: [], chutes: 0 })), invite: true };
    await players.assertActive(me);
    const { progres, ligne } = await avancement(me);
    return etat(lireLook(ligne?.look ? safeParse(ligne.look) : null), progres);
  }

  /** `PUT /api/jump/look`. */
  async function equiper(req: Request, info: RequestInfo): Promise<EtatLookJump> {
    await platform.hitAddress(info, "jlookp", limits.perClient);
    const me = kit.joueurEntete(req, true)!;
    await platform.hit(await platform.hashKey("jlp", me), limits.perPlayer);
    const body = await platform.readJson(req);
    if (!lookBienForme(body.look)) throw new HttpError(400, "invalid_look", "Look mal formé");
    await players.assertActive(me);
    const look = body.look;
    const { progres } = await avancement(me);
    const refus = lookRefuse(look, new Set(objetsGagnes(progres)));
    if (refus) {
      log("INFO", "look de Jump refusé : objet non gagné", { categorie: refus, objet: look[refus] });
      throw new HttpError(403, "look_locked", "Cet objet n'est pas encore gagné");
    }
    await db.run(
      `INSERT INTO jump_looks (player_id, look, chutes, updated_at) VALUES (?, ?, 0, ?)
       ON CONFLICT (player_id) DO UPDATE SET look = excluded.look, updated_at = excluded.updated_at`,
      [me, JSON.stringify(look), now()],
    );
    return etat(look, progres);
  }

  return {
    async route(path: string, req: Request, _url: URL, info: RequestInfo): Promise<unknown> {
      if (path !== "/api/jump/look") return undefined;
      if (req.method === "GET") return await lire(req, info);
      if (req.method === "PUT") return await equiper(req, info);
      throw new HttpError(405, "method_not_allowed", "GET ou PUT attendu");
    },
    /** L'oubli des vies d'un jour fermé (`jumpLives.ts`) : leurs morts rejoignent les chutes gardées, dans la même transaction. */
    oubliDesVies: (day: number): Statement[] => [
      {
        sql: `INSERT INTO jump_looks (player_id, look, chutes, updated_at) SELECT player_id, NULL, count, ? FROM jump_lives WHERE day = ? AND count > 0
              ON CONFLICT (player_id) DO UPDATE SET chutes = jump_looks.chutes + excluded.chutes`,
        params: [now(), day],
      },
    ],
    /** Des chutes de plus (morts d'une partie de campagne acceptée) : une écriture, seulement s'il y en a. */
    async chutes(playerId: string, n: number): Promise<void> {
      if (!(n > 0)) return;
      await db.run(
        `INSERT INTO jump_looks (player_id, look, chutes, updated_at) VALUES (?, NULL, ?, ?)
         ON CONFLICT (player_id) DO UPDATE SET chutes = jump_looks.chutes + excluded.chutes, updated_at = excluded.updated_at`,
        [playerId, Math.floor(n), now()],
      );
    },
    /** « Changer mon code » : le look suit le joueur. */
    rotateStatements: (oldId: string, newId: string): Statement[] => [{ sql: "UPDATE jump_looks SET player_id = ? WHERE player_id = ?", params: [newId, oldId] }],
    /** Effacement d'un joueur (lot R5) : sa ligne (`n` : 1 seulement s'il avait équipé un look, pour que la réponse d'un joueur qui n'a fait que tomber reste celle d'avant) et la suppression. */
    async effacer(id: string): Promise<{ n: number; statements: Statement[] }> {
      const row = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM jump_looks WHERE player_id = ? AND look IS NOT NULL", [id]);
      return { n: row?.n ?? 0, statements: [{ sql: "DELETE FROM jump_looks WHERE player_id = ?", params: [id] }] };
    },
  };
}

function safeParse(t: string): unknown {
  try {
    return JSON.parse(t) as unknown;
  } catch {
    return null;
  }
}
