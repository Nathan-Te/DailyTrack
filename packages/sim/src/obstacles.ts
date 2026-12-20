import { COLLIDER_RADIUS, type CarState } from "./car";
import { TICK_RATE } from "./constants";
import { CELL, blockPoint, blockWidth, canonP, canonQ, type Block, type ObstacleKind, type Track } from "./track";

// Lot TM2 — **les obstacles animés** (fichier léger : la course (`race.ts`) et le rendu le lisent dès le premier écran).
//
// **Une horloge, un cycle.** Chaque obstacle suit l'horloge du circuit, `CarState.tick` (120 Hz ; elle ne s'arrête pas à une reprise : le chrono continue), donc la même course se
// rejoue au pas près (rediffusion, fantôme, serveur). Un cycle de période `P` (pas) : l'obstacle est **fermé** (niveau 1) pendant `Hc` pas, **s'ouvre** en `Tm` pas (niveau de 1 à 0), reste
// **ouvert** (niveau 0), puis **se referme** en `Tm` pas ; le décalage de l'horloge (`phase`, en dixièmes de période) fait que deux obstacles ne battent pas ensemble. Le **danger** est
// un seuil du niveau (`seuil`, en %) : au-dessus, on touche. La fenêtre sûre d'un cycle est donc un intervalle d'entiers (`[debut, fin[` dans le cycle), sans aucun flottant dans la
// décision : la fenêtre de la collision, celle du pilote et celle des lumières sont la même.
//
// **Quatre obstacles** (`Block.obstacle`, notation `Ob/35` : le rythme 1 vif, 2 moyen, 3 lent, puis le décalage) :
// - **barrière** (`Ob`) : une barre en travers de toute la route, qui se lève et s'abaisse ;
// - **pistons** (`Op`) : trois pistons côte à côte qui sortent du sol, décalés d'un tiers de période — un seul est levé à la fois, le balayage passe d'une voie à l'autre ;
// - **portes coulissantes** (`Oc`) : deux vantaux qui se referment des deux bords ; l'ouverture rétrécit jusqu'à ne plus laisser passer la voiture (plus la voiture est décentrée, moins
//   la fenêtre est longue) ;
// - **pont-levis** (`Ol`) : le tablier d'une cellule entière se lève au-dessus d'un vide ; fermé (levé), c'est un mur suivi d'un trou.
// Toucher un obstacle dangereux **arrête net** la voiture (vitesse nulle, replacée juste avant l'obstacle) : la perte est le temps de repartir, la même où qu'on soit sur le circuit
// (une reprise au point de contrôle coûtait selon la distance depuis lui). Aucun obstacle n'a de collision en l'air ni dans le vide : ils ne sont posés que sur une droite à plat.

/** Demi-largeur utile de la voiture (m) pour la collision latérale : le disque de la simulation plus une marge. */
export const OBSTACLE_MARGE = COLLIDER_RADIUS + 0.5;

interface Reglage {
  /** Période (secondes) du rythme 1, 2 et 3. */
  periodes: readonly [number, number, number];
  /** Part de la période où l'obstacle est fermé (maintien, sans les rampes). */
  ferme: number;
  /** Durée de la rampe (secondes) : ouverture et fermeture. */
  rampe: number;
  /** Seuil de danger (% du niveau). */
  seuil: number;
  /** Zone qui blesse, dans le sens de la route (m, de l'entrée du bloc). */
  q0: number;
  q1: number;
}

const REGLAGES: Readonly<Record<ObstacleKind, Reglage>> = {
  barriere: { periodes: [2.4, 3.2, 4.2], ferme: 0.4, rampe: 0.4, seuil: 50, q0: 15.2, q1: 16.8 },
  // Pistons : la rampe est courte ; le maintien levé est calculé pour qu'un piston et un seul soit levé à tout moment (voir `creerObstacle`).
  pistons: { periodes: [2.4, 3.0, 3.6], ferme: 0, rampe: 0.3, seuil: 30, q0: 14, q1: 18 },
  portes: { periodes: [2.8, 3.6, 4.4], ferme: 0.4, rampe: 0.6, seuil: 0, q0: 15, q1: 17 },
  // Pont-levis : le tablier d'une cellule entière, une rampe lente (on le voit se lever de loin).
  levis: { periodes: [5.2, 6.4, 7.6], ferme: 0.2, rampe: 0.8, seuil: 50, q0: 0, q1: CELL },
};

export interface Obstacle {
  kind: ObstacleKind;
  /** Indice du bloc, et le bloc. */
  block: number;
  b: Block;
  rythme: 1 | 2 | 3;
  /** Période, rampe, maintien fermé, décalage de l'horloge (pas) et décalage entre deux pistons voisins. */
  P: number;
  Tm: number;
  Hc: number;
  phase: number;
  laneShift: number;
  /** Seuil de danger (%), zone dangereuse dans le sens de la route (m) et largeur de la route au milieu du bloc (m). */
  seuil: number;
  q0: number;
  q1: number;
  largeur: number;
  /** Nombre de voies : 3 pour les pistons, 1 sinon. */
  voies: number;
}

const modulo = (n: number, m: number) => ((n % m) + m) % m;

function creerObstacle(b: Block): Obstacle {
  const spec = b.obstacle!;
  const r = REGLAGES[spec.kind];
  // Une période multiple de 3 (les pistons se décalent d'un tiers) et une rampe paire.
  const P = 3 * Math.round((r.periodes[spec.rythme - 1]! * TICK_RATE) / 3);
  const Tm = 2 * Math.round((r.rampe * TICK_RATE) / 2);
  // Pistons : un seul levé à la fois = chaque piston est levé le tiers de la période (rampes comprises).
  const Hc = spec.kind === "pistons" ? Math.round(P / 3) - Tm : Math.round(r.ferme * P);
  return {
    kind: spec.kind,
    block: b.index,
    b,
    rythme: spec.rythme,
    P,
    Tm,
    Hc,
    phase: Math.floor((spec.phase * P) / 10),
    laneShift: Math.round(P / 3),
    seuil: r.seuil,
    q0: r.q0,
    q1: r.q1,
    largeur: blockWidth(b, CELL / 2),
    voies: spec.kind === "pistons" ? 3 : 1,
  };
}

const caches = new WeakMap<Track, readonly Obstacle[]>();
const AUCUN: readonly Obstacle[] = Object.freeze([]);
/** Les obstacles d'un circuit (les blocs qui en portent), dans l'ordre du circuit ; vide pour un circuit d'avant le lot TM2. */
export function obstaclesOf(track: Track): readonly Obstacle[] {
  let o = caches.get(track);
  if (!o) {
    const list = track.blocks.filter((b) => b.obstacle).map(creerObstacle);
    o = list.length > 0 ? list : AUCUN;
    caches.set(track, o);
  }
  return o;
}

/** Position dans le cycle (0 à P − 1) de l'obstacle au pas `tick`, pour la voie `voie` (les pistons sont décalés d'un tiers de période). */
export const obstacleCycle = (o: Obstacle, tick: number, voie = 0): number => modulo(tick + o.phase + voie * o.laneShift, o.P);

/**
 * Niveau de l'obstacle (0 = ouvert, 1 = fermé) : la barre baissée, le piston sorti, les vantaux joints, le tablier levé. Continu (rampes linéaires) : c'est ce que dessine le rendu.
 */
export function obstacleLevel(o: Obstacle, tick: number, voie = 0): number {
  const u = obstacleCycle(o, tick, voie);
  if (u < o.Hc) return 1;
  if (u < o.Hc + o.Tm) return 1 - (u - o.Hc) / o.Tm;
  if (u < o.P - o.Tm) return 0;
  return (u - (o.P - o.Tm)) / o.Tm;
}

/** La fenêtre sûre `[debut, fin[` d'un cycle pour un seuil de danger (%) : le niveau n'y dépasse pas le seuil. Vide (`fin <= debut`) si le seuil est nul. */
export function fenetreSure(o: Obstacle, seuil: number): { debut: number; fin: number } {
  if (seuil <= 0) return { debut: 0, fin: 0 };
  const debut = o.Hc + Math.ceil((o.Tm * (100 - seuil)) / 100);
  const fin = o.P - o.Tm + Math.floor((o.Tm * seuil) / 100) + 1;
  return { debut, fin: Math.min(fin, o.P) };
}

/**
 * Seuil de danger (%) d'une voiture décalée de `d` m de l'axe : celui de l'obstacle, sauf les portes, dont l'ouverture (`(1 − niveau) × largeur`) doit laisser passer la voiture et
 * sa marge de chaque côté de son centre.
 */
export function seuilDe(o: Obstacle, d: number): number {
  if (o.kind !== "portes") return o.seuil;
  const e = Math.abs(d) + OBSTACLE_MARGE;
  return Math.max(0, Math.min(99, Math.floor(100 * (1 - (2 * e) / o.largeur))));
}

/** Demi-largeur d'une voie de pistons (voies de gauche à droite : 0 à 2) : l'écart (m) de ses bords à l'axe, positif vers la gauche. */
export function voieDePiston(o: Obstacle, voie: number): { de: number; a: number } {
  const w = o.largeur / 3;
  const droite = -o.largeur / 2 + voie * w;
  return { de: droite, a: droite + w };
}

/**
 * Vrai si une voiture dont le centre est à `d` m de l'axe (positif = à gauche) est touchée au pas `tick` : l'obstacle est sorti au-delà de son seuil à l'endroit où elle passe. Les
 * pistons ne comptent que les voies que la voiture recouvre.
 */
export function obstacleDanger(o: Obstacle, tick: number, d: number): boolean {
  if (o.kind === "pistons") {
    for (let v = 0; v < 3; v++) {
      const { de, a } = voieDePiston(o, v);
      if (d + OBSTACLE_MARGE <= de || d - OBSTACLE_MARGE >= a) continue;
      if (!dansLaFenetre(o, obstacleCycle(o, tick, v), o.seuil)) return true;
    }
    return false;
  }
  return !dansLaFenetre(o, obstacleCycle(o, tick), seuilDe(o, d));
}

function dansLaFenetre(o: Obstacle, u: number, seuil: number): boolean {
  const f = fenetreSure(o, seuil);
  return u >= f.debut && u < f.fin;
}

/** Les lumières : 0 vert (on passe), 1 orange (ça va se refermer : moins de `ORANGE_PAS`), 2 rouge (dangereux). Calculées pour la voiture au centre de la route (les voies des pistons : `voie`). */
export const ORANGE_PAS = 72;
export type Signal = 0 | 1 | 2;
export function obstacleSignal(o: Obstacle, tick: number, voie = 0): Signal {
  const seuil = o.kind === "pistons" ? o.seuil : seuilDe(o, 0);
  const f = fenetreSure(o, seuil);
  const u = obstacleCycle(o, tick, voie);
  if (u < f.debut || u >= f.fin) return 2;
  return f.fin - u <= ORANGE_PAS ? 1 : 0;
}

/** Pas avant le prochain danger (centre de la route) à partir de `tick`, ou 0 s'il est déjà dangereux : pour le son et le panneau. */
export function pasAvantDanger(o: Obstacle, tick: number, voie = 0): number {
  const f = fenetreSure(o, o.kind === "pistons" ? o.seuil : seuilDe(o, 0));
  const u = obstacleCycle(o, tick, voie);
  return u >= f.debut && u < f.fin ? f.fin - u : 0;
}

// --- Collision ---------------------------------------------------------------------------------

/** Distance (m) dont la voiture est replacée avant l'obstacle quand elle le touche (la moitié de sa longueur et une marge). */
export const RECUL_OBSTACLE = 3.2;

const pt = { x: 0, z: 0 };

/**
 * Cherche l'obstacle que la voiture touche au pas `car.tick` : elle est dans la cellule de son bloc, dans sa zone (agrandie du rayon de la voiture) et à l'endroit dangereux.
 * Renvoie son indice dans `obstacles`, ou -1. Aucune collision en l'air (une voiture à plus de 2,5 m du sol passe au-dessus).
 */
export function obstacleTouche(car: Readonly<CarState>, obstacles: readonly Obstacle[]): number {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i]!;
    const b = o.b;
    const u = car.x - b.cx * CELL;
    const v = car.z - b.cz * CELL;
    if (u < 0 || u >= CELL || v < 0 || v >= CELL) continue;
    const q = canonQ(b.dir, u, v);
    if (q < o.q0 - COLLIDER_RADIUS || q > o.q1 + COLLIDER_RADIUS) continue;
    if (car.y > b.y0 + 2.5) continue;
    if (obstacleDanger(o, car.tick, canonP(b.dir, u, v) - CELL / 2)) return i;
  }
  return -1;
}

/** Arrête net la voiture contre l'obstacle `o` : vitesse nulle, replacée `RECUL_OBSTACLE` m avant sa zone (même position latérale), plaque et élan éteints. */
export function arreterContre(car: CarState, o: Obstacle): void {
  const b = o.b;
  const p = canonP(b.dir, car.x - b.cx * CELL, car.z - b.cz * CELL);
  blockPoint(b, p, o.q0 - RECUL_OBSTACLE, pt);
  car.x = pt.x;
  car.z = pt.z;
  car.vx = 0;
  car.vz = 0;
  car.yawRate = 0;
  car.steer = 0;
  car.boost = 0;
  car.turbo = 0;
  car.drift = 0;
  car.vy = 0;
  car.pitchRate = 0;
  car.rollRate = 0;
}

// --- Pour le pilote ----------------------------------------------------------------------------

/**
 * Les pas sûrs d'une voiture décalée de `d` m de l'axe, sur un cycle : `courses[u]` = le nombre de pas consécutifs sûrs à partir de la position `u` du cycle (0 si `u` est dangereux ;
 * au plus `P`) moins `marge` pas (la marge de sortie). Le pilote y lit en quelques accès le prochain créneau où passer.
 */
export function creneauxSurs(o: Obstacle, d: number, marge: number): Int32Array {
  const P = o.P;
  const sur = new Uint8Array(P);
  for (let u = 0; u < P; u++) sur[u] = obstacleDanger(o, u - o.phase, d) ? 0 : 1;
  const courses = new Int32Array(P);
  // Une passe en arrière, circulaire : la course commençant en `u` est 1 + celle de `u + 1`.
  let tout = true;
  for (let u = 0; u < P; u++) if (!sur[u]) tout = false;
  if (tout) return courses.fill(P);
  let u = P - 1;
  while (sur[u]) u = modulo(u - 1, P);
  for (let k = 0; k < P; k++) {
    courses[u] = sur[u] ? courses[(u + 1) % P]! + 1 : 0;
    u = modulo(u - 1, P);
  }
  if (marge > 0) for (let i = 0; i < P; i++) courses[i] = Math.max(0, courses[i]! - marge);
  return courses;
}

/**
 * Le premier pas `t` ≥ `depuis` (au plus deux cycles plus loin) où une voiture qui franchit la zone en `duree(t)` pas passe sans être touchée ; `null` si aucun. `courses` : voir `creneauxSurs`
 * (la marge de sortie y est déjà ; celle d'entrée est dans `depuis`).
 */
export function prochainPassage(o: Obstacle, courses: Int32Array, depuis: number, duree: (t: number) => number): number | null {
  for (let t = depuis; t < depuis + 2 * o.P; t += 2) {
    if (courses[obstacleCycle(o, t)]! >= duree(t)) return t;
  }
  return null;
}
