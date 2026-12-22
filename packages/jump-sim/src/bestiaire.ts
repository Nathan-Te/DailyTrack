import { UNITS_PER_TILE } from "./constants";
import { idiv } from "./idiv";

// Lot JM3 (version 20) : les nouveaux ennemis (volant, sauteur, épineux), le rocher roulant et le sol qui s'effondre en chaîne. Fonctions pures et entières : tout se lit sur la phase de la section
// (`sectionClock`) ou sur un compteur de l'essai ; aucun ennemi ne suit le personnage. Règles : docs/jump/ennemis-et-dangers-lot-jm3.md.

const T = UNITS_PER_TILE;

// ——— Volant ———
/** Volant « vague » : sa course d'un bord à l'autre (cycle pair) ; il ondule deux fois par aller et retour. */
export const FLYER_MIN_CYCLE = 240;
export const FLYER_MAX_CYCLE = 1200;
export const FLYER_MAX_AMPLITUDE = 3;
/** Volant « pique » : descente accélérée, court arrêt en bas, remontée. Le reste du cycle, il attend à son perchoir. */
export const DIVE_DOWN = 48;
export const DIVE_HOLD = 24;
export const DIVE_UP = 96;
export const DIVE_MIN_DEPTH = 1;
export const DIVE_MAX_DEPTH = 8;

// ——— Sauteur ———
/** La durée d'un bond (0,9 s) ; le reste du cycle, il est posé. */
export const HOP_TICKS = 108;
export const HOP_MIN_CYCLE = 180;
export const HOP_MAX_CYCLE = 1200;
export const HOP_MIN_HEIGHT = 2;
export const HOP_MAX_HEIGHT = 6;

/** Pas d'annonce avant un piqué, un bond ou un lâcher de rocher (0,4 s, comme le canon). Affichage et son seulement : la simulation ne s'en sert pas. */
export const HAZARD_WARN_TICKS = 48;

// ——— Rocher ———
/** Le côté du carré mortel d'un rocher (≈ 0,69 tuile). */
export const BOULDER_SIZE = 2816;
/** Sa vitesse de roulement (≈ 2,8 tuiles/s), sa chute (accélération et vitesse maximales). */
export const BOULDER_SPEED = 96;
export const BOULDER_GRAVITY = 3;
export const BOULDER_MAX_FALL = 384;
export const BOULDER_MIN_CYCLE = 240;
export const BOULDER_MAX_CYCLE = 1200;
export const BOULDER_MIN_FLIGHT = 60;
export const BOULDER_MAX_FLIGHT = 1200;

// ——— Sol qui s'effondre en chaîne ———
/** La première tuile tombe `CHAIN_DELAY` pas après qu'on s'est posé sur la rangée (0,3 s), puis une tuile tous les `CHAIN_STEP` pas (10 tuiles/s : un peu moins que la course). */
export const CHAIN_DELAY = 36;
export const CHAIN_STEP = 12;
export const CHAIN_MIN_TILES = 3;
export const CHAIN_MAX_TILES = 24;

/** Lot JM3 : les lignes d'annexe des nouveaux éléments (morceaux et niveaux assemblés les décalent). */
export const BEAST_WORDS: readonly string[] = ["volant", "sauteur", "epineux", "rocher"];

/** Lot JM3 : l'indice du mot « col,rangée » d'une ligne `volant … pique`, `sauteur`, `epineux` ou `rocher` (−1 : un volant « vague », qui a une plage de colonnes (mot 3) et une rangée (mot 4)). */
export function beastPointWord(words: readonly string[]): number {
  if (words[0] === "volant") return words[2] === "pique" ? 3 : -1;
  return words[0] === "rocher" ? 3 : 2;
}

const mod = (v: number, n: number): number => {
  const r = v % n;
  return r < 0 ? r + n : r + 0;
};

/** La position dans le cycle (0 à cycle − 1). */
export const cycleAt = (p: { cycle: number; shift: number }, phase: number): number => mod(phase + p.shift, p.cycle);

/** Enfoncement (unités) d'un piqué à la position `q` de son cycle : 0 au perchoir, `depth` tuiles au plus bas. Le piqué part à `q = 0`. */
export function diveOffset(depth: number, q: number): number {
  const low = depth * T;
  if (q < DIVE_DOWN) return idiv(low * q * q, DIVE_DOWN * DIVE_DOWN);
  if (q < DIVE_DOWN + DIVE_HOLD) return low;
  const up = q - DIVE_DOWN - DIVE_HOLD;
  return up < DIVE_UP ? low - idiv(low * up, DIVE_UP) : 0;
}

/** Hauteur (unités) d'un bond à la position `q` de son cycle : une parabole de `height` tuiles sur `HOP_TICKS` pas. Le bond part à `q = 0`. */
export function hopOffset(height: number, q: number): number {
  if (q >= HOP_TICKS) return 0;
  return idiv(height * T * 4 * q * (HOP_TICKS - q), HOP_TICKS * HOP_TICKS);
}

/** La grille dont a besoin la trajectoire d'un rocher : `solid(col, row)` vrai pour un plein (les bords gauche et droit compris). */
export interface BoulderGrid {
  width: number;
  height: number;
  solid: (col: number, row: number) => boolean;
}

/**
 * La trajectoire d'un rocher, une position par pas (`[x0, y0, x1, y1, …]`, coin haut-gauche). Il part posé au bas de la tuile `col,row`, roule dans le sens `dir`, tombe quand le sol manque,
 * reprend sa course où il se pose, et disparaît contre un mur ou en sortant de la grille. Sans pente dans la grille, il « dévale » des marches. `ceil` : il roule au plafond et « tombe » vers le haut.
 */
export function boulderPath(grid: BoulderGrid, col: number, row: number, dir: 1 | -1, ceil: boolean): number[] {
  const H = grid.height * T;
  // Tout se calcule dans le repère « sol en bas » ; au plafond on lit la grille à l'envers et l'on retourne le résultat.
  const solid = (c: number, r: number): boolean => grid.solid(c, ceil ? grid.height - 1 - r : r);
  const startRow = ceil ? grid.height - 1 - row : row;
  let x = col * T + idiv(T - BOULDER_SIZE, 2);
  let y = (startRow + 1) * T - BOULDER_SIZE;
  let vy = 0;
  const out: number[] = [];
  const blocked = (bx: number, by: number): boolean => {
    for (let r = idiv(by, T); r <= idiv(by + BOULDER_SIZE - 1, T); r++) for (let c = Math.floor(bx / T); c <= Math.floor((bx + BOULDER_SIZE - 1) / T); c++) if (r >= 0 && r < grid.height && solid(c, r)) return true;
    return false;
  };
  for (let t = 0; t < BOULDER_MAX_FLIGHT; t++) {
    out.push(x, ceil ? H - y - BOULDER_SIZE : y);
    const nx = x + dir * BOULDER_SPEED;
    if (blocked(nx, y)) break;
    x = nx;
    vy = Math.min(BOULDER_MAX_FALL, vy + BOULDER_GRAVITY);
    let ny = y + vy;
    if (blocked(x, ny)) {
      // Il se pose sur le dessus de la première tuile pleine rencontrée.
      ny = idiv(ny + BOULDER_SIZE - 1, T) * T - BOULDER_SIZE;
      vy = 0;
      if (blocked(x, ny)) break;
    }
    y = ny;
    if (y >= H) break;
  }
  return out;
}
