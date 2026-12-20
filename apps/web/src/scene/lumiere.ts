// La lumière de chaque thème (direction C du lot 38, construite directement par le palier 1 depuis le lot 43 ; lot 44 : sortie de `directionC.ts`, qui
// est parti avec les directions) : ciel, brume, soleil, hémisphère, exposition, ombres, sol, lampes de la nuit ; l'occlusion par sommets et la flaque de lumière des lampadaires. Quelques nombres par thème et un passage sur les sommets.
import { CanvasTexture, type BufferGeometry } from "three";
import type { PaletteName } from "@cdj/sim";

/** La lumière d'un thème (C). */
export interface ThemeC {
  ciel: [zenith: number, haut: number, horizon: number];
  brume: [couleur: number, near: number, far: number];
  soleil: [couleur: number, intensite: number];
  hemi: [ciel: number, sol: number, intensite: number];
  ambiante: number;
  exposition: number;
  /** Ombres portées : intensité (0–1) et flou du bord (rayon PCF, 1 = net). */
  ombre: [intensite: number, rayon: number];
  /** Force de l'occlusion par sommets (0–1). */
  ao: number;
  /** Couleurs du sol lointain (texture du thème). */
  sol: [string, string];
  /** Teinte des silhouettes lointaines vers l'horizon (0 = inchangées). */
  silhouettes: number;
  /** Nuit : des lampes qui éclairent vraiment (lumières ponctuelles posées sur les lampadaires les plus proches de la voiture). */
  lampes?: { couleur: number; nombre: number; intensite: number; portee: number };
  /** Lot TT1 : le sol lointain brille de sa propre texture (la lave du Volcan) ; la force de cette émission. */
  solLumineux?: number;
  /** Lot TT1 : la teinte du sol relevé près de la piste, quand elle n'est pas celle du sol lointain (le basalte noir du Volcan, au-dessus de la lave). */
  talus?: number;
  /** Lot TT1b : le décor lumineux (fissures, rivières, cratères de lave) brille plus que sa couleur : son éclat (> 1, la lueur de la lave l'attrape). */
  eclatDecor?: number;
  /** Lots TT2 et TT2b : le sol lointain est de l'eau qui bouge (la mer du Lagon) : présent, il active l'animation de l'eau (`eau.ts`, `composerP1.ts`). */
  eau?: number;
}

export const THEMES_C: Record<PaletteName, ThemeC> = {
  stade: { ciel: [0x1a63d6, 0x5aa2ec, 0xc4e6ff], brume: [0xc4e6ff, 190, 540], soleil: [0xfff6e6, 3.1], hemi: [0xd8ecff, 0x4f9a3a, 0.62], ambiante: 0.1, exposition: 1.0, ombre: [1, 1], ao: 0.55, sol: ["#4aa83a", "#56b544"], silhouettes: 0.25 },
  desert: { ciel: [0x2f8fd0, 0x9cc6dc, 0xf2c08a], brume: [0xf0c590, 90, 320], soleil: [0xffe2b0, 2.8], hemi: [0xffe8c8, 0xc8904c, 0.55], ambiante: 0.12, exposition: 1.02, ombre: [0.9, 1], ao: 0.5, sol: ["#d9a35f", "#c78f4c"], silhouettes: 0.35 },
  neige: { ciel: [0xb9cde0, 0xdbe6f0, 0xf2f6fa], brume: [0xeef3f7, 50, 230], soleil: [0xffffff, 1.2], hemi: [0xf4f9ff, 0xe6eef6, 1.3], ambiante: 0.2, exposition: 1.05, ombre: [0.35, 4], ao: 0.35, sol: ["#f4f8fb", "#e3ecf4"], silhouettes: 0.45 },
  nuit: { ciel: [0x010208, 0x050a22, 0x10193e], brume: [0x060a1c, 35, 180], soleil: [0x8ea6ff, 0.32], hemi: [0x1c2550, 0x05060f, 0.14], ambiante: 0.03, exposition: 1.0, ombre: [0.6, 1], ao: 0.6, sol: ["#0a0d1c", "#0a0d1c"], silhouettes: 0.2, lampes: { couleur: 0xffa94d, nombre: 4, intensite: 260, portee: 26 } },
  campagne: { ciel: [0x3f6fc4, 0xc9a7a0, 0xffc77a], brume: [0xf6c88a, 110, 360], soleil: [0xffb35c, 2.7], hemi: [0xffdcae, 0x5f8a34, 0.48], ambiante: 0.1, exposition: 1.0, ombre: [0.95, 1], ao: 0.5, sol: ["#5a8f3a", "#4c7f31"], silhouettes: 0.3 }, // lot 48 : sol plus sombre, l'herbe de course s'en détache
  canyon: { ciel: [0x4a3b8c, 0xb06a8a, 0xffa25a], brume: [0xf4a065, 90, 320], soleil: [0xff8a3c, 3.0], hemi: [0xffc49a, 0xa8552e, 0.5], ambiante: 0.1, exposition: 1.02, ombre: [1, 1], ao: 0.55, sol: ["#d49a55", "#b8743a"], silhouettes: 0.3 },
  alpin: { ciel: [0x0f4fb8, 0x4f95dc, 0xd6ecfa], brume: [0xd6ecfa, 170, 540], soleil: [0xfffaf0, 2.9], hemi: [0xdcecff, 0x6f9a5a, 0.58], ambiante: 0.1, exposition: 1.0, ombre: [0.95, 1], ao: 0.45, sol: ["#86b56f", "#74a25e"], silhouettes: 0.2 },
  ville: { ciel: [0x5f86b4, 0x9fb7cf, 0xd4dbe2], brume: [0xc9d1d9, 80, 300], soleil: [0xfff1d8, 2.0], hemi: [0xe6ecf5, 0x7c8088, 0.7], ambiante: 0.14, exposition: 0.98, ombre: [0.75, 2], ao: 0.65, sol: ["#9a9da4", "#8f9298"], silhouettes: 0.4 },
  neon: { ciel: [0x06000f, 0x1a0636, 0x3a0b66], brume: [0x14062a, 40, 200], soleil: [0xff9af0, 0.4], hemi: [0x4a2a80, 0x0a0518, 0.16], ambiante: 0.04, exposition: 1.0, ombre: [0.5, 1], ao: 0.6, sol: ["#1a0830", "#1a0830"], silhouettes: 0.2, lampes: { couleur: 0xff4fd8, nombre: 4, intensite: 220, portee: 24 } },
  // Lot TT1 : ciel et brume, soleil bas voilé de cendres ; la lave du sol lointain brille de sa texture (croûte noire, fissures et lacs de lave) ; le sol relevé
  // près de la piste est du basalte noir (`talus`). Lot TT1b : le ciel est sombre (violet au zénith, rouge brique à l'horizon), la brume baisse (on voit loin :
  // 150 à 560 m) et prend la couleur de l'horizon ; l'hémisphère du bas est **la lave** (orange vif) : elle éclaire le dessous des rebords et des sauts ; la
  // lave brille plus fort (`solLumineux`) et le décor lumineux aussi (`eclatDecor`).
  volcan: { ciel: [0x0b0610, 0x3a1030, 0xc23c1c], brume: [0x4a1a24, 150, 560], soleil: [0xffd8bc, 2.0], hemi: [0xc4b4d4, 0xff5a1c, 0.75], ambiante: 0.08, exposition: 1.0, ombre: [0.7, 2], ao: 0.6, sol: ["#ffa01a", "#ec6a0c"], silhouettes: 0.12, solLumineux: 1.7, eclatDecor: 2.2, talus: 0x17161c },
  // Lots TT2 et TT2b : un lagon sous un soleil bas et chaud — ciel d'un bleu franc qui pâlit en crème à l'horizon, brume claire et lointaine (on voit la mer jusqu'au ciel), soleil bas
  // et doré (il allonge les ombres et allume les scintillements de l'eau) ; l'hémisphère du bas est du sable clair (il éclaire le dessous des rebords) ; le sol lointain est la mer,
  // turquoise sur les hauts-fonds et bleu profond au large (ses deux couleurs ne servent qu'avant l'arrivée du décor : le nuanceur de `decor/eau.ts` les refait d'après la profondeur) ;
  // le sol relevé près de la piste est du sable doré (`talus`), la route anthracite s'en détache comme de la mer.
  lagon: { ciel: [0x1160d0, 0x55aeea, 0xe6f1ee], brume: [0xcfe8ec, 230, 760], soleil: [0xffeed0, 3.0], hemi: [0xe0f2ff, 0xe8d09a, 0.7], ambiante: 0.12, exposition: 1.0, ombre: [1, 1], ao: 0.5, sol: ["#35d0a0", "#1470c8"], silhouettes: 0.12, talus: 0xdcc080, eau: 0.5 },
};

/**
 * Occlusion par sommets : sur chaque face pentue (mur, flanc, tronc, façade), les sommets du bas s'assombrissent jusqu'à `force` × 50 % sur 1,6 m
 * au-dessus du point le plus bas de la face. Une seule fois, à la construction ; rien par image. Les faces horizontales ne changent pas.
 */
export function occlusionSommets(g: BufferGeometry, force: number): void {
  const pos = g.getAttribute("position");
  const col = g.getAttribute("color");
  if (!pos || !col || g.index) return;
  const p = pos.array as ArrayLike<number>;
  const c = col.array as Float32Array;
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const ax = p[i * 3]!, ay = p[i * 3 + 1]!, az = p[i * 3 + 2]!;
    const bx = p[i * 3 + 3]! - ax, by = p[i * 3 + 4]! - ay, bz = p[i * 3 + 5]! - az;
    const cx = p[i * 3 + 6]! - ax, cy = p[i * 3 + 7]! - ay, cz = p[i * 3 + 8]! - az;
    const nx = by * cz - bz * cy;
    const ny = bz * cx - bx * cz;
    const nz = bx * cy - by * cx;
    const n = Math.hypot(nx, ny, nz) || 1;
    if (Math.abs(ny / n) > 0.6) continue;
    const y0 = Math.min(ay, ay + by, ay + cy);
    for (let k = 0; k < 3; k++) {
      const y = p[(i + k) * 3 + 1]!;
      const f = 1 - force * 0.5 * (1 - Math.min(1, (y - y0) / 1.6));
      for (let j = 0; j < 3; j++) c[(i + k) * 3 + j] = c[(i + k) * 3 + j]! * f;
    }
  }
  col.needsUpdate = true;
}

/** Flaque de lumière : un disque doux (la lumière, en 3D, peut avoir un dégradé : voir le document de direction). */
export function textureFlaque(couleur: number): CanvasTexture {
  const n = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const r = (couleur >> 16) & 255;
  const g = (couleur >> 8) & 255;
  const b = couleur & 255;
  const grad = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.5, `rgba(${r},${g},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, n, n);
  return new CanvasTexture(canvas);
}
