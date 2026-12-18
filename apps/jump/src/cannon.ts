import { BALL_SIZE, BALL_SPEED, CANNON_WARN_TICKS, ENEMY_SIZE, ENEMY_SPEED, UNITS_PER_TILE, cycleMod, enemyPos, scorpionStopAge, type Cannon, type CannonDir, type Patroller } from "@cdj/jump-sim";

// Canons, boulets et patrouilleurs (lot JC1), **logique pure** : l'annonce du tir (avertissement, éclair, recul), la position dessinée d'un boulet (interpolée entre deux pas), le sens et
// la démarche d'un patrouilleur, l'écoute d'un tir (distance). Le dessin (couleurs et formes de chaque thème) est dans `cannonSkins.ts`, les objets Three.js dans `cannonArt.ts` ; la
// simulation (`packages/jump-sim`) ne connaît rien de tout cela. Principe du lot 18 : un élément à horloge **annonce chacun de ses changements d'état** par un signe continu, jamais un
// clignotement (un tir par cycle d'au moins 1,25 s : au plus 0,8 Hz, sous `FLICKER_MAX_HZ`), jamais le rouge des dangers pour l'annonce (le boulet, lui, est rouge : c'est le danger).

const T = UNITS_PER_TILE;

/** L'avertissement : les pas qui précèdent le tir (la constante de la simulation, qui ne s'en sert pas : affichage et son seulement). */
export const CANNON_WARN = CANNON_WARN_TICKS;
/** L'éclair de la bouche après le tir (pas) : 1 au pas du tir, retombe linéairement jusqu'à 0. */
export const CANNON_FLASH_TICKS = 18;
/** Le recul du tube après le tir (pas) et son amplitude (tuiles) ; avant le tir, le tube se recule de `CANNON_LOAD` au plus (il « se charge »). */
export const CANNON_KICK_TICKS = 14;
export const CANNON_KICK = 0.12;
export const CANNON_LOAD = 0.05;

/** Le sens d'un tir, en tuiles (x vers la droite, y vers le bas, comme la simulation) et l'angle du tube (rad, y vers le haut : celui de Three.js). */
export const DIRS: Record<CannonDir, { dx: number; dy: number; angle: number }> = {
  d: { dx: 1, dy: 0, angle: 0 },
  h: { dx: 0, dy: -1, angle: Math.PI / 2 },
  g: { dx: -1, dy: 0, angle: Math.PI },
  b: { dx: 0, dy: 1, angle: -Math.PI / 2 },
};

/** Où en est un canon : sa position dans son cycle (`q`, 0 = le pas du tir), l'avertissement (0 hors annonce), l'éclair, le recul du tube (tuiles, vers l'arrière). */
export interface CannonLook {
  q: number;
  /** 0 jusqu'à `cycle − CANNON_WARN − 1`, puis `(q − (cycle − CANNON_WARN) + 1) / CANNON_WARN` : strictement croissant, **1 au dernier pas avant le tir**, 0 au pas du tir. */
  warn: number;
  /** 1 au pas du tir, 0 dès `CANNON_FLASH_TICKS` pas plus tard (et jamais en même temps qu'un avertissement). */
  flash: number;
  /** Le tube reculé : `CANNON_LOAD × warn` pendant l'avertissement, `CANNON_KICK` au pas du tir puis retombe en `CANNON_KICK_TICKS` pas (courbe en carré) ; 0 sinon. */
  recoil: number;
}

/** La position dans le cycle d'un canon à la phase `phase` de sa section (négative avant le départ : elle se lit modulo le cycle). Un boulet part au pas où elle vaut 0. */
export const cannonQ = (c: Pick<Cannon, "cycle" | "shift">, phase: number): number => cycleMod(phase + c.shift, c.cycle);

/** L'avertissement d'une position `q` du cycle `cycle` : voir `CannonLook.warn`. */
export function warnAt(cycle: number, q: number): number {
  const w = Math.min(CANNON_WARN, cycle);
  return q >= cycle - w ? (q - (cycle - w) + 1) / w : 0;
}

/** L'état d'un canon à la phase `phase` de sa section (**pur**, entier jusqu'au dernier pas : l'avenir est exact). */
export function cannonLook(c: Pick<Cannon, "cycle" | "shift">, phase: number): CannonLook {
  const q = cannonQ(c, phase);
  const warn = warnAt(c.cycle, q);
  const flash = q < CANNON_FLASH_TICKS ? 1 - q / CANNON_FLASH_TICKS : 0;
  const k = q < CANNON_KICK_TICKS ? 1 - q / CANNON_KICK_TICKS : 0;
  return { q, warn, flash, recoil: warn > 0 ? CANNON_LOAD * warn : CANNON_KICK * k * k };
}

/** Le centre d'un boulet d'âge `age` (pas, éventuellement fractionnaire : l'affichage entre deux pas), en tuiles, y vers le bas : à `age × BALL_SPEED` de sa bouche. Un âge entier est le centre de `ballBox`. */
export function ballCenter(c: Pick<Cannon, "dir" | "col" | "row">, age: number): { x: number; y: number } {
  const d = DIRS[c.dir];
  const run = 0.5 + BALL_SIZE / 2 / T + (age * BALL_SPEED) / T;
  return { x: c.col + 0.5 + d.dx * run, y: c.row + 0.5 + d.dy * run };
}

/**
 * Les âges **dessinés** des boulets d'un canon : ceux de la simulation à l'état courant (`ages`, `cannonBallAges`), reculés de ce qui reste à jouer du pas (`delta` pas écoulés entre l'état
 * d'avant et l'état courant, 0 ou 1 ; `alpha` ∈ [0, 1] : l'avancement dans le pas), jamais avant la bouche. Un autre écart (reprise, saut du chrono) : pas d'interpolation.
 */
export function drawnAges(ages: readonly number[], delta: number, alpha: number): number[] {
  const back = delta === 1 ? 1 - Math.max(0, Math.min(1, alpha)) : 0;
  return ages.map((a) => Math.max(0, a - back));
}

/** Combien de boulets un canon a-t-il en vol au plus (pour poser leur réserve de dessins, une fois pour toutes). */
export const maxBalls = (c: Pick<Cannon, "cycle" | "flight">): number => Math.max(1, Math.ceil(c.flight / c.cycle));

/** La bouche d'un canon (le centre de sa face de tir), en tuiles, y vers le bas : là où part l'étincelle de l'amorce et l'éclat du tir. */
export function mouth(c: Pick<Cannon, "dir" | "col" | "row">): { x: number; y: number } {
  const d = DIRS[c.dir];
  return { x: c.col + 0.5 + d.dx * 0.5, y: c.row + 0.5 + d.dy * 0.5 };
}

// ——— L'écoute d'un tir ———

/** Portée de l'écoute d'un canon (tuiles) : au-delà, l'événement n'existe pas ; entre les deux, il est dessiné (étincelle) mais son volume baisse avec la distance. */
export const CANNON_EAR = 14;
export const CANNON_SIGHT = 26;

/** Le volume d'un canon à `distance` tuiles du personnage : `(1 − d / portée)²`, 0 au-delà. */
export function cannonVolume(distance: number): number {
  if (!(distance < CANNON_EAR)) return 0;
  const k = 1 - Math.max(0, distance) / CANNON_EAR;
  return k * k;
}

// ——— Les patrouilleurs ———

/** La boîte d'un patrouilleur en tuiles (côté). */
export const ENEMY_TILES = ENEMY_SIZE / T;
/** Distance parcourue (tuiles) pour un cycle complet de démarche (deux pas, un par pied). */
export const ENEMY_STEP_TILES = 0.4;

/** Sens de marche d'un patrouilleur à la phase `phase` de sa section : 1 vers la droite, −1 vers la gauche (au demi-tour exact, celui d'où il vient reste vrai un pas : on lit le pas d'avant). */
export function enemyFacing(p: Pick<Patroller, "c0" | "c1" | "row" | "cycle" | "shift" | "scorpion">, phase: number): 1 | -1 {
  // Lot JC2 : un scorpion arrêté frappe devant lui : il garde le sens dans lequel il est arrivé.
  const stopped = scorpionStopAge(p, phase);
  if (stopped >= 0) return enemyFacing(p, phase - stopped - 1);
  const here = enemyPos(p, phase).x;
  const next = enemyPos(p, phase + 1).x - here;
  if (next !== 0) return next > 0 ? 1 : -1;
  const before = here - enemyPos(p, phase - 1).x;
  return before >= 0 ? -1 : 1;
}

/** Combien de tuiles le patrouilleur a parcouru dans son cycle (le rythme de ses pieds se cale sur la distance, jamais sur le temps : il s'arrête avec le monde). */
export function enemyWalk(p: Pick<Patroller, "c0" | "c1" | "cycle" | "shift" | "scorpion">, phase: number): number {
  const stopped = scorpionStopAge(p, phase);
  // Lot JC2 : les pattes d'un scorpion arrêté ne bougent pas (on lit la marche au pas où il s'est arrêté).
  return (cycleMod(phase - Math.max(0, stopped) + p.shift, p.cycle) * ENEMY_SPEED) / T;
}

/** Le balancement d'un patrouilleur (0 à 1) : une arche par pas, sur la distance parcourue. */
export function enemyBob(walk: number): number {
  return Math.abs(Math.sin((walk / ENEMY_STEP_TILES) * Math.PI));
}

/** L'écrasement : durée (secondes) pendant laquelle un patrouilleur écrasé s'aplatit avant de disparaître ; sans mouvement, il disparaît tout de suite. */
export const SQUASH_SECONDS = 0.22;

/** La forme d'un patrouilleur qui s'aplatit à l'instant `age` (secondes) de son écrasement : `{ sx, sy, visible }`. */
export function squashShape(age: number, animate: boolean): { sx: number; sy: number; visible: boolean } {
  if (!animate || age >= SQUASH_SECONDS) return { sx: 1, sy: 1, visible: false };
  const k = Math.max(0, age) / SQUASH_SECONDS;
  return { sx: 1 + 0.45 * k, sy: Math.max(0.12, 1 - 0.9 * k), visible: true };
}
