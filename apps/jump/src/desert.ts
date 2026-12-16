import { DART_GRAVITY, DART_LIFT, DART_SPEED, PLAYER_HEIGHT, SCORPION_WARN, SINK_TICKS, UNITS_PER_TILE, dartBox, scorpionStopAge, type Patroller, type Statue } from "@cdj/jump-sim";

// Les dangers du Désert (lot JC2), **logique pure** : l'enfoncement dessiné dans les sables mouvants, l'inclinaison d'un dard en vol, la queue d'un scorpion. Les objets Three.js
// sont dans `course-desert.ts` (sables, tourbillons, statues, dards) et `scorpionArt.ts` ; la simulation (`packages/jump-sim`) ne connaît rien de tout cela. Mêmes principes que les
// canons (`cannon.ts`) : tout changement d'état s'annonce par un signe continu, jamais un clignotement, et le rouge des dangers est réservé à ce qui tue.

const T = UNITS_PER_TILE;

/** La part de la taille du personnage que le sable recouvre au plus (au pas de la mort). */
export const SINK_COVER = 0.85;

/** La hauteur de sable (tuiles) dessinée devant le personnage enfoncé depuis `sink` pas. 0 : il n'est pas dans le sable. */
export function sinkHeight(sink: number): number {
  return (PLAYER_HEIGHT / T) * SINK_COVER * Math.max(0, Math.min(1, sink / SINK_TICKS));
}

/**
 * Le centre (tuiles, y vers le bas) d'un dard d'âge `age`, **entier ou non** : entre deux pas, il se dessine sur le segment qui joint ses deux boîtes (la simulation ne connaît que des âges
 * entiers : `dartBox` refuse le reste).
 */
export function dartCenter(c: Pick<Statue, "dir" | "col" | "row">, age: number): { x: number; y: number } {
  const whole = Math.floor(age);
  const f = age - whole;
  const a = dartBox(c, whole);
  const b = f > 0 ? dartBox(c, whole + 1) : a;
  return { x: (a.x + (b.x - a.x) * f + a.w / 2) / T, y: (a.y + (b.y - a.y) * f + a.h / 2) / T };
}

/** L'angle (rad, y vers le haut) d'un dard d'âge `age` : il monte d'abord, puis retombe. */
export function dartAngle(dir: Statue["dir"], age: number): number {
  return Math.atan2(DART_LIFT - DART_GRAVITY * age, dir === "d" ? DART_SPEED : -DART_SPEED);
}

/** La queue d'un scorpion : enroulée (il marche), qui se dresse (annonce, encore écrasable), dressée (elle tue, il ne s'écrase pas). `rise` : 0 à 1. */
export interface TailLook {
  state: "repos" | "annonce" | "frappe";
  rise: number;
}

export function scorpionTail(p: Pick<Patroller, "c0" | "c1" | "cycle" | "shift" | "scorpion">, phase: number): TailLook {
  const age = scorpionStopAge(p, phase);
  if (age < 0) return { state: "repos", rise: 0 };
  if (age < SCORPION_WARN) return { state: "annonce", rise: (age + 1) / SCORPION_WARN };
  return { state: "frappe", rise: 1 };
}
