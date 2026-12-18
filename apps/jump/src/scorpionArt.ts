import { ENEMY_SIZE, SCORPION_STING, UNITS_PER_TILE } from "@cdj/jump-sim";
import { Art } from "./artKit";
import { HAZARD, HAZARD_OUTLINE } from "./themes";

// Le scorpion (lot JC2), **géométrie pure** : un patrouilleur bas, aux pinces devant et à la queue derrière. La queue enroulée dit qu'il marche (et qu'on peut l'écraser) ; elle se dresse
// pendant l'annonce (pointe pâle), puis se tend jusqu'en haut de sa boîte mortelle (pointe rouge). Tourné vers +x, posé sur y = 0, centré en x = 0 (comme les autres patrouilleurs).

const E = ENEMY_SIZE / UNITS_PER_TILE;
const STING = SCORPION_STING / UNITS_PER_TILE;
const SHINE = 0xffd9a0;
const PALE = 0xfff6e0;

/** Le pied de la queue (tuiles) : la queue dressée tourne et grandit autour de ce point. */
export const TAIL_BASE = { x: -0.3 * E, y: 0.36 * E };
/** La hauteur de la queue dressée, depuis son pied : jusqu'en haut de la boîte mortelle. */
export const TAIL_HEIGHT = E + STING - TAIL_BASE.y;

/** Le corps : trois segments, la carapace et ses yeux, deux pinces (bras, paume, mâchoire ouverte), quatre paires de pattes pliées. */
export function buildScorpionBodyArt(): Art {
  const a = new Art();
  const segs: [number, number, number][] = [[0.16, 0.34, 0.2], [-0.14, 0.33, 0.24], [-0.3, 0.32, 0.19]];
  // Les pattes : un segment qui monte au genou, un autre qui redescend au sol.
  for (const x of [-0.34, -0.14, 0.06, 0.24]) {
    a.quad([x * E, 0.26 * E, x * E + 0.05 * E, 0.3 * E, x * E + 0.15 * E, 0.12 * E, x * E + 0.09 * E, 0.1 * E], 0.004, HAZARD_OUTLINE);
    a.quad([x * E + 0.1 * E, 0.12 * E, x * E + 0.17 * E, 0.14 * E, x * E + 0.16 * E, 0, x * E + 0.1 * E, 0], 0.004, HAZARD_OUTLINE);
  }
  for (const [x, y, r] of segs) {
    a.disc(x * E, y * E, r * E + 0.022, 0.001, HAZARD_OUTLINE, 14);
    a.disc(x * E, y * E, r * E, 0.007, HAZARD, 14);
    // Le reflet du dos, puis la plaque sombre qui sépare les segments.
    a.rect((x - 0.09) * E, (y + 0.09) * E, (x + 0.07) * E, (y + 0.13) * E, 0.009, SHINE);
    a.rect((x - r * 0.9) * E, (y - 0.14) * E, (x - r * 0.9) * E + 0.02, (y + 0.14) * E, 0.008, HAZARD_OUTLINE);
  }
  // Les yeux : deux billes pâles pointées vers l'avant.
  for (const [x, y] of [[0.22, 0.46], [0.31, 0.4]] as const) {
    a.disc(x * E, y * E, 0.045 * E + 0.008, 0.012, PALE, 8);
    a.disc((x + 0.012) * E, y * E, 0.022 * E, 0.013, HAZARD_OUTLINE, 6);
  }
  // Les pinces : le bras, la paume ronde, puis la mâchoire du haut et celle du bas.
  for (const [dz, col] of [[0, HAZARD_OUTLINE], [0.005, HAZARD]] as const) {
    const o = dz === 0 ? 0.02 : 0;
    a.quad([0.28 * E, 0.3 * E - o, 0.44 * E, 0.34 * E - o, 0.44 * E, 0.46 * E + o, 0.26 * E, 0.4 * E + o], 0.002 + dz, col);
    a.disc(0.5 * E, 0.42 * E, 0.12 * E + o, 0.003 + dz, col, 10);
    a.quad([0.5 * E, 0.5 * E + o, 0.7 * E + o, 0.62 * E, 0.66 * E, 0.5 * E, 0.52 * E, 0.4 * E], 0.003 + dz, col);
    a.quad([0.52 * E, 0.4 * E, 0.7 * E + o, 0.36 * E, 0.66 * E, 0.3 * E - o, 0.5 * E, 0.32 * E - o], 0.003 + dz, col);
  }
  return a;
}

/** La queue enroulée sur le dos, dans la boîte du corps. */
export function buildCurledTailArt(): Art {
  const a = new Art();
  const pts: [number, number, number][] = [[-0.34, 0.46, 0.11], [-0.4, 0.64, 0.1], [-0.33, 0.8, 0.09], [-0.17, 0.87, 0.08], [-0.02, 0.83, 0.07]];
  for (const [x, y, r] of pts) {
    a.disc(x * E, y * E, r * E, 0.005, HAZARD, 10);
    a.disc(x * E, y * E, r * E + 0.02, 0.0015, HAZARD_OUTLINE, 10);
  }
  a.quad([-0.02 * E, 0.9 * E, 0.16 * E, 0.7 * E, -0.01 * E, 0.76 * E, -0.02 * E, 0.78 * E], 0.006, HAZARD_OUTLINE);
  return a;
}

/** La queue dressée, depuis son pied (0, 0), haute de `TAIL_HEIGHT` : des anneaux, puis l'ampoule ; la pointe est à part (sa couleur dit si elle tue). */
export function buildRaisedTailArt(): Art {
  const a = new Art();
  const n = 6;
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1);
    const x = -0.1 * E * Math.sin(u * Math.PI);
    const y = u * (TAIL_HEIGHT - 0.16);
    const r = (0.13 - 0.05 * u) * E;
    a.disc(x, y, r, 0.005, HAZARD, 10);
    a.disc(x, y, r + 0.02, 0.0015, HAZARD_OUTLINE, 10);
  }
  return a;
}

/** La pointe de la queue dressée, au même repère : pâle pendant l'annonce (`armed` faux), rouge des dangers quand elle tue. */
export function buildStingArt(armed: boolean): Art {
  const a = new Art();
  const y = TAIL_HEIGHT - 0.16;
  const color = armed ? HAZARD : PALE;
  a.disc(0.02, y, 0.07, 0.006, color, 10);
  a.quad([0.02, y + 0.06, 0.07, y + 0.16, 0.19, y + 0.03, 0.06, y - 0.02], 0.006, color);
  a.disc(0.02, y, 0.09, 0.002, HAZARD_OUTLINE, 10);
  return a;
}
