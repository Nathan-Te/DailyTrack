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
// **Un passage libre, toujours** (retour de Nathan) : **un obstacle ne barre jamais toute la route**. Il n'occupe qu'une part de la largeur, `COUVERTURE` (60 %) à partir d'un bord ; l'autre
// côté (`ObstacleSpec.libre`, 0 gauche, 1 droite) est ouvert en permanence, sans aucune attente : le générateur le met **du côté intérieur du virage qui suit** (la bonne trajectoire), donc
// la voie libre est aussi la plus courte ; le créneau du rythme sert à couper par la part barrée. Une voiture n'est jamais enfermée : elle ne s'arrête pas sans solution de repli.
//
// **Quatre obstacles** (`Block.obstacle`, notation `Ob/350` : le rythme 1 vif, 2 moyen, 3 lent, le décalage, puis le côté libre) :
// - **barrière** (`Ob`) : une barre sur la part barrée de la route, qui se lève et s'abaisse ;
// - **pistons** (`Op`) : deux pistons côte à côte (les deux tiers de la largeur) qui sortent du sol, décalés d'un tiers de période — un seul est levé à la fois ; le troisième tiers est libre ;
// - **portes coulissantes** (`Oc`) : un vantail qui coulisse du bord barré vers l'autre, sur 60 % de la largeur au plus ; plus la voiture roule près du passage libre, moins il la gêne ;
// - **pont-levis** (`Ol`) : le tablier de la part barrée, sur une cellule entière, se lève au-dessus d'un vide ; fermé (levé), c'est un mur suivi d'un trou ; le reste du tablier est fixe.
// Toucher un obstacle dangereux **arrête net** la voiture (vitesse nulle, replacée juste avant l'obstacle) : la perte est le temps de repartir, la même où qu'on soit sur le circuit
// (une reprise au point de contrôle coûtait selon la distance depuis lui). Aucun obstacle n'a de collision en l'air ni dans le vide : ils ne sont posés que sur une droite à plat.

/** Demi-largeur utile de la voiture (m) pour la collision latérale : le disque de la simulation plus une marge. */
export const OBSTACLE_MARGE = COLLIDER_RADIUS + 0.5;
/** Part de la largeur de la route qu'un obstacle occupe (le reste est le passage libre) : 60 % ; deux pistons sur trois (les deux tiers). */
export const COUVERTURE = 0.6;
export const COUVERTURE_PISTONS = 2 / 3;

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
  /** Nombre de voies barrées : 2 pistons (sur trois voies, la troisième est libre), 1 sinon. */
  voies: number;
  /** Côté du passage libre : 0 à gauche, 1 à droite. */
  libre: 0 | 1;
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
    voies: spec.kind === "pistons" ? 2 : 1,
    libre: spec.libre,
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

/** La fenêtre sûre `[debut, fin[` d'un cycle pour un seuil de danger (%) : le niveau n'y dépasse pas le seuil. Vide (`fin <= debut`) si le seuil est nul ; tout le cycle à 100 % (jamais dangereux : le passage libre). */
export function fenetreSure(o: Obstacle, seuil: number): { debut: number; fin: number } {
  if (seuil <= 0) return { debut: 0, fin: 0 };
  if (seuil >= 100) return { debut: 0, fin: o.P };
  const debut = o.Hc + Math.ceil((o.Tm * (100 - seuil)) / 100);
  const fin = o.P - o.Tm + Math.floor((o.Tm * seuil) / 100) + 1;
  return { debut, fin: Math.min(fin, o.P) };
}

/** Part de la largeur barrée (`COUVERTURE`, ou les deux tiers pour les pistons). */
const couverture = (o: Obstacle): number => (o.kind === "pistons" ? COUVERTURE_PISTONS : COUVERTURE);

/**
 * Écarts de l'axe ramenés « côté barré » : la part barrée est toujours du côté négatif (le bord barré à `-largeur / 2`), que le passage libre soit à gauche (écarts inchangés) ou à droite
 * (miroir). `lo` et `hi` : les écarts extrêmes du centre de la voiture (positif = à gauche).
 */
const coteBarre = (o: Obstacle, lo: number, hi: number): [number, number] => (o.libre === 0 ? [lo, hi] : [-hi, -lo]);

/** La part barrée en écarts « côté barré » : de `-largeur / 2` à `-largeur / 2 + couverture × largeur`. */
function zoneBarree(o: Obstacle): { de: number; a: number } {
  return { de: -o.largeur / 2, a: -o.largeur / 2 + couverture(o) * o.largeur };
}

/** La part barrée en écarts de l'axe réels (positif = à gauche), `de` < `a` : pour le rendu. Le reste de la largeur est le passage libre. */
export function partBarree(o: Obstacle): { de: number; a: number } {
  const w = o.largeur;
  const c = couverture(o) * w;
  return o.libre === 0 ? { de: -w / 2, a: -w / 2 + c } : { de: w / 2 - c, a: w / 2 };
}

/**
 * Seuil de danger (%) d'une voiture dont le centre se tient entre `lo` et `hi` m de l'axe (positif = à gauche) : celui de l'obstacle là où il barre la route, **100 (jamais dangereux) dans le
 * passage libre**. Les portes : le vantail va du bord barré jusqu'à `niveau × couverture × largeur` ; la voiture passe quand son bord le plus proche du vantail reste au-delà de sa pointe.
 * Les pistons se jugent voie par voie (`obstacleDanger`).
 */
export function seuilDe(o: Obstacle, lo: number, hi = lo): number {
  const [l, h] = coteBarre(o, lo, hi);
  const z = zoneBarree(o);
  if (o.kind === "portes") {
    const r = (l - OBSTACLE_MARGE - z.de) / (couverture(o) * o.largeur);
    return Math.max(1, Math.min(100, Math.floor(100 * r)));
  }
  return l - OBSTACLE_MARGE < z.a && h + OBSTACLE_MARGE > z.de ? o.seuil : 100;
}

/** Les deux voies de pistons (0 et 1, à partir du bord barré) : l'écart (m) de leurs bords à l'axe, positif vers la gauche (`de` < `a`). */
export function voieDePiston(o: Obstacle, voie: number): { de: number; a: number } {
  const w = o.largeur / 3;
  const depuis = -o.largeur / 2 + voie * w;
  return o.libre === 0 ? { de: depuis, a: depuis + w } : { de: -(depuis + w), a: -depuis };
}

/**
 * Vrai si une voiture dont le centre se tient entre `d` et `dHaut` m de l'axe (positif = à gauche) est touchée au pas `tick` : l'obstacle est sorti au-delà de son seuil à l'endroit où
 * elle passe. **Jamais dans le passage libre.** Les pistons ne comptent que les voies que la voiture recouvre.
 */
export function obstacleDanger(o: Obstacle, tick: number, d: number, dHaut = d): boolean {
  if (o.kind === "pistons") {
    for (let v = 0; v < 2; v++) {
      const { de, a } = voieDePiston(o, v);
      if (d - OBSTACLE_MARGE >= a || dHaut + OBSTACLE_MARGE <= de) continue;
      if (!dansLaFenetre(o, obstacleCycle(o, tick, v), o.seuil)) return true;
    }
    return false;
  }
  return !dansLaFenetre(o, obstacleCycle(o, tick), seuilDe(o, d, dHaut));
}

function dansLaFenetre(o: Obstacle, u: number, seuil: number): boolean {
  const f = fenetreSure(o, seuil);
  return u >= f.debut && u < f.fin;
}

/** Les lumières : 0 vert (on passe), 1 orange (ça va se refermer : moins de `ORANGE_PAS`), 2 rouge (dangereux). Elles disent l'état de la part barrée (voiture au centre de la route ; les voies des pistons : `voie`). */
export const ORANGE_PAS = 72;
export type Signal = 0 | 1 | 2;
export function obstacleSignal(o: Obstacle, tick: number, voie = 0): Signal {
  const seuil = o.kind === "pistons" ? o.seuil : seuilDe(o, 0);
  const f = fenetreSure(o, seuil);
  const u = obstacleCycle(o, tick, voie);
  if (u < f.debut || u >= f.fin) return 2;
  return f.fin - u <= ORANGE_PAS ? 1 : 0;
}

/** Pas avant le prochain danger (part barrée, voiture au centre) à partir de `tick`, ou 0 s'il est déjà dangereux : pour le son et le panneau. */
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
export function creneauxSurs(o: Obstacle, d: number, marge: number, dHaut = d): Int32Array {
  const P = o.P;
  const sur = new Uint8Array(P);
  for (let u = 0; u < P; u++) sur[u] = obstacleDanger(o, u - o.phase, d, dHaut) ? 0 : 1;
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
