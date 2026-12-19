import {
  ATTEMPT_FINISHED,
  ATTEMPT_RUNNING,
  DEFAULT_JUMP_PARAMS,
  INPUT_JUMP,
  INPUT_LEFT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  ReplayRunner,
  TICK_RATE,
  UNITS_PER_TILE,
  ballBox,
  cannonAges,
  dartAges,
  dartBox,
  decodeReplay,
  demoAttempts,
  enemyAt,
  parseLevel,
  pressBoxes,
  replayAttempt,
  repriseParPhase,
  placeSurRoute,
  routeDe,
  vueRoute,
  sawCenters,
  type AttemptState,
  type JumpReplay,
  type Level,
} from "../src";
import type { NiveauCampagne } from "../src/daily";
import { sectionClock } from "../src/attempt";
import { VueGeometrie } from "../src/vueGeometrie";
import { CAMERA, followCamera, snapCamera, type CameraView, type Frame } from "./relecture-camera";

// Lot JCG8 — **les mesures de la relecture de la campagne** (outil hors CI : `npm run campagne:relire -w @cdj/jump`). Tout se mesure sur le niveau figé, sa preuve (l'auteur) et les parties du joueur fictif ;
// **rien n'écrit dans la simulation**. La caméra est celle du jeu (`camera.ts`) sur **l'écran le plus serré qu'on joue** : un téléphone en paysage 16:9 (13 tuiles de haut, 23,1 de large).

const T = UNITS_PER_TILE;
/** Lot JCG11 : la caméra mesurée : « ancienne » (suivi seul, l'« avant » de JCG10), « route » (JCG10 : le trajet de la preuve, campagne), « geometrie » (JCG11 : la grille et la vitesse, niveau du jour). */
export type ModeCamera = "ancienne" | "route" | "geometrie";
/** L'écran de référence : téléphone en paysage 16:9 (13 tuiles de haut). */
export const ECRAN = { halfH: 6.5, halfW: (6.5 * 16) / 9 } as const;
/** Une marge dans l'image (tuiles) : un point à moins de ça du bord n'est pas vu. */
const MARGE_VUE = 0.5;
/** La fenêtre de réaction : un danger doit être à l'écran au moins 0,5 s avant de pouvoir toucher le personnage. */
export const REACTION = 60;
/** Un danger « touche » le personnage s'il passe à moins de ça (tuiles). */
const PROXIMITE = 1;

const tuiles = (u: number): number => u / T;

interface Boite {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Les pas de la preuve : l'état de chaque pas, la commande, la caméra (téléphone). */
export interface Course {
  etats: AttemptState[];
  commandes: number[];
  cameras: CameraView[];
  frame: Frame;
}

export function parcourir(level: Level, replay: JumpReplay, mode: ModeCamera = "route"): Course {
  const frame: Frame = { width: level.width, height: level.height, halfW: ECRAN.halfW, halfH: ECRAN.halfH };
  const runner = new ReplayRunner(level, replay);
  const route = routeDe(level, replay);
  let place = -1;
  const geo = new VueGeometrie();
  /** Lot JCG10 : ce que la caméra vise (le trajet de la preuve sur 1,75 s) : `null` tant qu'il tient dans l'image normale. */
  const suivre = (s: AttemptState, camX: number) => {
    const cx = (s.player.x + PLAYER_WIDTH / 2) / T;
    const cy = -(s.player.y + PLAYER_HEIGHT / 2) / T;
    let cible = null;
    if (mode === "geometrie") cible = geo.vue(level, s, DEFAULT_JUMP_PARAMS, cx, cy, frame.halfH, frame.halfW, camX);
    if (mode === "route") {
      place = placeSurRoute(route, place, cx, cy) ?? place;
      if (place >= 0) cible = vueRoute(route, place, cx, cy, frame.halfH, frame.halfW, camX);
    }
    return { cx, cy, vx: (s.player.vx * TICK_RATE) / T, ground: s.player.ground === 1, cible };
  };
  const etats: AttemptState[] = [runner.state];
  const commandes: number[] = [0];
  const cameras: CameraView[] = [snapCamera(suivre(runner.state, runner.state.player.x / T), frame)];
  const bitsParPas = replay.runs.flatMap((r) => Array.from({ length: r.count }, () => r.bits));
  while (runner.step()) {
    etats.push(runner.state);
    commandes.push(bitsParPas[runner.tick - 1] ?? 0);
    const dernier = cameras[cameras.length - 1]!;
    cameras.push(followCamera(dernier, suivre(runner.state, dernier.x), frame, 1 / TICK_RATE));
  }
  return { etats, commandes, cameras, frame };
}

/** Le rectangle vu (tuiles, y vers le haut) pour une caméra. */
const vue = (c: CameraView, frame: Frame) => ({ x0: c.x - frame.halfW * c.zoom, x1: c.x + frame.halfW * c.zoom, y0: c.y - frame.halfH * c.zoom, y1: c.y + frame.halfH * c.zoom });

/** Une boîte (unités, y vers le bas) est-elle **entièrement hors de l'image** (marge comprise) ? */
function horsEcran(b: Boite, c: CameraView, frame: Frame): boolean {
  const v = vue(c, frame);
  const x0 = tuiles(b.x);
  const x1 = tuiles(b.x + b.w);
  const y1 = -tuiles(b.y);
  const y0 = -tuiles(b.y + b.h);
  return x1 < v.x0 + MARGE_VUE || x0 > v.x1 - MARGE_VUE || y1 < v.y0 + MARGE_VUE || y0 > v.y1 - MARGE_VUE;
}

const joueur = (s: AttemptState): Boite => ({ x: s.player.x, y: s.player.y, w: PLAYER_WIDTH, h: PLAYER_HEIGHT });

function ecart(a: Boite, b: Boite): number {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h)));
  return Math.hypot(dx, dy) / T;
}

// ——— Lisibilité : les sauts à l'aveugle ———

export interface SautAveugle {
  /** Pas du décollage, colonne, et où le personnage se pose (colonne, rangée). */
  pas: number;
  col: number;
  atterrit: { col: number; row: number };
  /** « bas » : le point d'arrivée est sous l'image ; « haut » ; « devant » : au-delà du bord droit. */
  ou: "bas" | "haut" | "devant";
  /** Lot JCG10 : de combien de tuiles l'atterrissage sort de l'image (marge comprise) au décollage, et la hauteur du saut (tuiles, positif = vers le haut) : pour le diagnostic, aucun critère n'en dépend. */
  manque: number;
  dy: number;
}

/** Les phases en l'air de la preuve (hors ressort et champignon : leur arc est subi, pas décidé) dont **l'atterrissage n'est pas à l'écran** au pas du décollage. */
export function sautsAveugles(level: Level, c: Course, delai = 0): SautAveugle[] {
  const out: SautAveugle[] = [];
  const n = c.etats.length;
  for (let t = 1; t < n; t++) {
    const avant = c.etats[t - 1]!.player;
    const apres = c.etats[t]!.player;
    if (avant.ground !== 1 || apres.ground === 1) continue;
    // Le prochain pas posé (au plus 4 s plus loin).
    let u = t + 1;
    while (u < n && u < t + 480 && c.etats[u]!.player.ground !== 1 && c.etats[u]!.status === ATTEMPT_RUNNING) u++;
    if (u >= n || c.etats[u]!.player.ground !== 1) continue;
    if (u - t < 6 || u - t > 180) continue;
    const cible = c.etats[u]!.player;
    const v = vue(c.cameras[Math.min(t - 1 + delai, u - 1)]!, c.frame);
    const cx = tuiles(cible.x + PLAYER_WIDTH / 2);
    const cy = -tuiles(cible.y + PLAYER_HEIGHT / 2);
    let ou: SautAveugle["ou"] | null = null;
    let manque = 0;
    if (cy < v.y0 + MARGE_VUE) (ou = "bas"), (manque = v.y0 + MARGE_VUE - cy);
    else if (cy > v.y1 - MARGE_VUE) (ou = "haut"), (manque = cy - (v.y1 - MARGE_VUE));
    else if (cx > v.x1 - MARGE_VUE) (ou = "devant"), (manque = cx - (v.x1 - MARGE_VUE));
    if (ou) out.push({ pas: t, col: Math.floor(tuiles(avant.x + PLAYER_WIDTH / 2)), atterrit: { col: Math.floor(cx), row: Math.floor(-cy) }, ou, manque, dy: tuiles(avant.y - cible.y) });
  }
  // Un même décollage peut se répéter sur des pas voisins (coyote, rebond) : on garde le premier de chaque seconde.
  return out.filter((s, i) => i === 0 || s.pas - out[i - 1]!.pas > TICK_RATE);
}

// ——— Lisibilité : les dangers qui surgissent hors de l'écran ———

export interface Surgissement {
  pas: number;
  type: "scie" | "presse" | "boulet" | "dard" | "ennemi";
  col: number;
}

/** Les boîtes des dangers mobiles à un état (unités) : scies mobiles, presses, ennemis vivants ; les boulets et les dards sont suivis par leur âge (ci-dessous). */
function dangersMobiles(level: Level, s: AttemptState): { type: Surgissement["type"]; id: string; boite: Boite }[] {
  const out: { type: Surgissement["type"]; id: string; boite: Boite }[] = [];
  if (level.saws.length > 0) {
    const centres = sawCenters(level, s);
    level.saws.forEach((saw, i) => {
      if (saw.mode === "fixe") return;
      const c = centres[i]!;
      out.push({ type: "scie", id: `s${i}`, boite: { x: c.x - saw.radius, y: c.y - saw.radius, w: 2 * saw.radius, h: 2 * saw.radius } });
    });
  }
  if (level.presses.length > 0) pressBoxes(level, s).forEach((b, i) => out.push({ type: "presse", id: `p${i}`, boite: b }));
  level.patrollers.forEach((_, i) => {
    if (s.enemies && s.enemies[i] === 1) return;
    out.push({ type: "ennemi", id: `e${i}`, boite: enemyAt(level, s.sections, s.time, i) });
  });
  return out;
}

/**
 * Les dangers **qui passent à moins d'une tuile du personnage de la preuve alors que, 0,5 s plus tôt, ils étaient entièrement hors de l'image** (téléphone). Les scies et presses se rejouent à
 * l'état d'avant ; un boulet (ou un dard) se retrouve par son âge : 0,5 s plus tôt il était 60 pas plus près de sa bouche (ou à la bouche, tiré à l'instant).
 */
export function surgissements(level: Level, c: Course): Surgissement[] {
  const out: Surgissement[] = [];
  const dernier = new Map<string, number>();
  const note = (pas: number, type: Surgissement["type"], id: string, col: number) => {
    const avant = dernier.get(id);
    dernier.set(id, pas);
    if (avant !== undefined && pas - avant < TICK_RATE) return;
    out.push({ pas, type, col });
  };
  for (let t = REACTION; t < c.etats.length; t++) {
    const s = c.etats[t]!;
    const passe = c.etats[t - REACTION]!;
    const cam = c.cameras[t - REACTION]!;
    const moi = joueur(s);
    const colMoi = Math.floor(tuiles(moi.x + moi.w / 2));
    const maintenant = dangersMobiles(level, s);
    const avant = new Map(dangersMobiles(level, passe).map((d) => [d.id, d.boite] as const));
    for (const d of maintenant) {
      if (ecart(d.boite, moi) > PROXIMITE) continue;
      const b = avant.get(d.id);
      if (b && horsEcran(b, cam, c.frame)) note(t, d.type, d.id, colMoi);
    }
    level.cannons.forEach((cn, i) => {
      for (const age of cannonAges(cn, sectionClock(level, s.sections, s.time, cn.section))) {
        const b = ballBox(cn, age);
        if (ecart(b, moi) > PROXIMITE) continue;
        if (horsEcran(ballBox(cn, Math.max(0, age - REACTION)), cam, c.frame)) note(t, "boulet", `b${i}:${age}`, colMoi);
      }
    });
    level.statues.forEach((st, i) => {
      for (const age of dartAges(st, sectionClock(level, s.sections, s.time, st.section))) {
        const b = dartBox(st, age);
        if (ecart(b, moi) > PROXIMITE) continue;
        if (horsEcran(dartBox(st, Math.max(0, age - REACTION)), cam, c.frame)) note(t, "dard", `d${i}:${age}`, colMoi);
      }
    });
  }
  return out;
}

// ——— Lisibilité : les points de reprise ———

export interface Reprise {
  col: number;
  /** Le piège qui suit le point à moins de `PORTEE_REPRISE` tuiles (« scie », « pics », « trou »…), ou `null` : rien. */
  piege: string | null;
  /** Distance (tuiles) jusqu'à lui. */
  distance: number;
}

/** Après une reprise, le joueur repart à l'arrêt : un piège dans les 4 tuiles qui suivent le point ne lui laisse pas le temps de voir ni de prendre son élan. */
export const PORTEE_REPRISE = 4;

/** Le premier piège (statique ou en cycle) dans les `PORTEE_REPRISE` tuiles après chaque point de passage : lecture de la grille et des listes du niveau. */
export function reprises(level: Level, _c?: Course): Reprise[] {
  const w = level.width;
  const sol = (col: number, row: number): boolean => col >= 0 && col < w && row >= 0 && row < level.height && level.tiles[row * w + col] === 1;
  return level.checkpoints.map((cp) => {
    // Le couloir devant le point : de la colonne suivante à 4 tuiles plus loin, de 4 rangées au-dessus à 1 sous le sol.
    const c0 = cp.col + 1;
    const c1 = cp.col + PORTEE_REPRISE;
    const r0 = cp.row - 4;
    const r1 = cp.row + 1;
    let meilleur: { piege: string; col: number } | null = null;
    const vu = (piege: string, col: number) => {
      if (!meilleur || col < meilleur.col) meilleur = { piege, col };
    };
    const dans = (x0: number, x1: number, y0: number, y1: number) => x1 >= c0 && x0 <= c1 + 1 && y1 >= r0 && y0 <= r1 + 1;
    for (let col = c0; col <= c1; col++) for (let row = r0; row <= r1; row++) {
      const t = row >= 0 && col < w ? level.tiles[row * w + col]! : 0;
      if (t >= 4 && t <= 7) vu("pics", col);
      if (t === 16) vu("sable", col);
    }
    for (let col = c0; col <= c1; col++) if (!sol(col, cp.row + 1) && !sol(col, cp.row + 2)) vu("trou", col);
    for (const s of level.saws) {
      const pts = s.nodes.length > 0 ? s.nodes : s.points;
      const xs = pts.map((p) => p.x / T);
      const ys = pts.map((p) => p.y / T);
      const rr = s.radius / T;
      if (dans(Math.min(...xs) - rr, Math.max(...xs) + rr, Math.min(...ys) - rr, Math.max(...ys) + rr)) vu("scie", Math.max(c0, Math.floor(Math.min(...xs) - rr)));
    }
    for (const p of level.presses) if (dans(p.col, p.col + p.width, p.row, p.row + p.travel + 2)) vu("presse", p.col);
    for (const cn of level.cannons) {
      const horiz = cn.dir === "g" || cn.dir === "d";
      const x0 = horiz ? (cn.dir === "g" ? cn.col - cn.reach : cn.col) : cn.col;
      const x1 = horiz ? (cn.dir === "g" ? cn.col : cn.col + cn.reach) : cn.col + 1;
      const y0 = horiz ? cn.row : cn.dir === "h" ? cn.row - cn.reach : cn.row;
      const y1 = horiz ? cn.row + 1 : cn.dir === "h" ? cn.row + 1 : cn.row + cn.reach;
      if (dans(x0, x1, y0, y1)) vu("canon", Math.max(c0, x0));
    }
    for (const st of level.statues) if (dans(st.lane.x / T, (st.lane.x + st.lane.w) / T, st.lane.y / T, (st.lane.y + st.lane.h) / T)) vu("dard", Math.max(c0, Math.floor(st.lane.x / T)));
    for (const pa of level.patrollers) if (dans(pa.c0, pa.c1 + 1, pa.row - 1, pa.row + 1)) vu(pa.scorpion ? "scorpion" : "ennemi", Math.max(c0, pa.c0));
    for (const l of level.lasers) if (dans(l.col, l.axis === "h" ? l.col + l.length : l.col + 1, l.row, l.axis === "v" ? l.row + l.length : l.row + 1)) vu("laser", Math.max(c0, l.col));
    for (const st of level.stalactites) if (dans(st.col, st.col + 1, st.row, st.row + 8)) vu("stalactite", st.col);
    for (const wh of level.whirls) if (dans(wh.c0, wh.c1 + 2, wh.r0, wh.r1)) vu("tourbillon", Math.max(c0, wh.c0));
    const m = meilleur as { piege: string; col: number } | null;
    return { col: cp.col, piege: m?.piege ?? null, distance: m ? Math.max(0, m.col - cp.col) : PORTEE_REPRISE + 1 };
  });
}

// ——— Le joueur fictif : où meurt-il, et combien de temps après une reprise ? ———

export interface MortsDuBot {
  essais: number;
  finis: number;
  morts: number;
  /** Morts par morceau (indice du morceau → nombre), sur tous les essais. */
  parMorceau: number[];
  /** Part des morts qui tombent dans le morceau le plus meurtrier. */
  concentration: number;
  /** Morts survenues moins d'une seconde après une reprise (un point placé juste avant un piège). */
  apresReprise: number;
  /** Causes (`DEATH_*`) comptées. */
  causes: Record<number, number>;
}

export function mortsDuBot(n: NiveauCampagne, essais = 60, graine = 0x6a6738): MortsDuBot {
  const parMorceau = n.pieces.map(() => 0);
  const causes: Record<number, number> = {};
  let finis = 0;
  let morts = 0;
  let apresReprise = 0;
  for (const a of demoAttempts(n.level, n.replay, graine, { attempts: essais, reprise: repriseParPhase(n) })) {
    const r = replayAttempt(n.level, a.replay, n.id);
    if (r.finished) finis++;
    for (const d of r.deaths) {
      morts++;
      causes[d.cause] = (causes[d.cause] ?? 0) + 1;
      const col = Math.floor(d.x / T);
      let k = n.pieces.findIndex((p) => col >= p.col0 && col <= p.col1);
      if (k < 0) k = col < (n.pieces[0]?.col0 ?? 0) ? 0 : n.pieces.length - 1;
      parMorceau[k]!++;
      const vie = r.lives[d.life];
      if (vie && vie.start.checkpoint >= 0 && vie.ticks < 2 * TICK_RATE) apresReprise++;
    }
  }
  const total = parMorceau.reduce((x, y) => x + y, 0);
  return { essais, finis, morts, parMorceau, concentration: total === 0 ? 0 : Math.max(...parMorceau) / total, apresReprise, causes };
}

// ——— L'intérêt ———

/** Les familles de dangers et de mécaniques d'un niveau (les étiquettes de ses morceaux, sans les neutres). */
export const NEUTRES = new Set(["respiration", "precision", "vertical", "mural", "long"]);
export function famillesDe(n: { pieces: readonly { tags: readonly string[] }[] }): Set<string> {
  const f = new Set<string>();
  for (const p of n.pieces) for (const t of p.tags) if (!NEUTRES.has(t)) f.add(t);
  return f;
}

/** Ressemblance de deux niveaux : la part de morceaux (identifiants) qu'ils partagent (indice de Jaccard). */
export function ressemblance(a: readonly string[], b: readonly string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  let commun = 0;
  for (const x of A) if (B.has(x)) commun++;
  return commun / (A.size + B.size - commun || 1);
}

/** L'exigence moyenne d'un niveau, pondérée par la durée de chaque morceau (comme `campagne:choisir`). */
export function exigenceMoyenne(n: { pieces: readonly { exigence: number; start: number; end: number }[] }): number {
  let somme = 0;
  let total = 0;
  for (const p of n.pieces) {
    const d = p.end - p.start;
    somme += p.exigence * d;
    total += d;
  }
  return total === 0 ? 0 : somme / total;
}

export { ATTEMPT_FINISHED, decodeReplay, parseLevel, CAMERA };
