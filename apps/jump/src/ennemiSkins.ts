import { mix as mixColor } from "@cdj/visuels/plateformes";
import { Art } from "./artKit";
import { ENEMY_TILES } from "./cannon";
import { HAZARD, HAZARD_OUTLINE, type ThemeName } from "./themes";

// L'habillage des ennemis et dangers du lot JM3, **pur** (tampons `Art`, sans Three.js). La forme dit le rôle, la matière dit le thème :
//   - volant : chauve-souris (thèmes naturels) ou drone (usine, néon) ; sauteur : grenouille ou ressort ; épineux : hérisson ou mine ;
//   - ce qui tue garde le **rouge des dangers** ; l'épineux porte des **piquants à pointe claire** tout autour : on lit qu'on ne saute pas dessus ;
//   - les tuiles en chaîne et la trappe ne tuent pas : matière du thème, jamais rouge.
// Pièces écrites de l'avant vers l'arrière (`z` décroissant), comme dans `cannonSkins.ts`.

export interface BeastLook {
  /** Vrai : drone, ressort et mine ; faux : chauve-souris, grenouille et hérisson. */
  machine: boolean;
  accent: number;
  /** La tuile en chaîne : dessus, corps, fissure. */
  plankTop: number;
  plank: number;
  crack: number;
  rock: number;
  /** La lueur d'annonce de la trappe. */
  glow: number;
}

export const BEAST_LOOKS: Readonly<Record<ThemeName, BeastLook>> = {
  usine: { machine: true, accent: 0xffd9a0, plankTop: 0xc9b48a, plank: 0x8c7a5b, crack: 0x3b3226, rock: 0x6b4a44, glow: 0xffe2a8 },
  glace: { machine: false, accent: 0xe8f7ff, plankTop: 0xdff3ff, plank: 0x8fbfd9, crack: 0x2e5670, rock: 0x7a93a8, glow: 0xd4f1ff },
  nuit: { machine: false, accent: 0xd9d2ff, plankTop: 0xb8b0e0, plank: 0x6f679c, crack: 0x2a2450, rock: 0x565078, glow: 0xe3dcff },
  neon: { machine: true, accent: 0x7ff6ff, plankTop: 0x9af3ff, plank: 0x3b6f8f, crack: 0x0f2338, rock: 0x45406a, glow: 0xa8fbff },
  foret: { machine: false, accent: 0xf2f5c0, plankTop: 0xc79a62, plank: 0x8a623b, crack: 0x3c2715, rock: 0x6e5a48, glow: 0xf6ffd0 },
  desert: { machine: false, accent: 0xffefc4, plankTop: 0xe8cd93, plank: 0xb28f57, crack: 0x5b4324, rock: 0x9a6b45, glow: 0xfff0c2 },
};

const H = ENEMY_TILES;
const layers = (top = 0.02): (() => number) => {
  let z = top + 0.001;
  return () => (z -= 0.001);
};
const eyes = (a: Art, z: () => number, y: number, gap: number): void => {
  for (const x of [-gap, gap]) a.disc(x, y, 0.028, z(), HAZARD_OUTLINE, 8);
  for (const x of [-gap, gap]) a.disc(x, y, 0.06, z(), 0xffffff, 8);
};

/** Un éventail d'une seule couleur, quel que soit le sens dans lequel ses points sont écrits : `Art.fan` les attend à rebours des aiguilles, sinon le rendu élimine la face (ailes, oreilles, piquants). */
const fan = (a: Art, cx: number, cy: number, pts: readonly number[], z: number, rgb: number): void => {
  let aire = 0;
  for (let k = 0; k < pts.length; k += 2) aire += pts[k]! * pts[(k + 3) % pts.length]! - pts[(k + 2) % pts.length]! * pts[k + 1]!;
  const sens = aire >= 0 ? pts : Array.from({ length: pts.length / 2 }, (_, k) => pts.length - 2 - 2 * k).flatMap((i) => [pts[i]!, pts[i + 1]!]);
  a.fan(cx, cy, sens, z, rgb, rgb);
};

/** Le corps du volant, posé sur y = 0, centré en x = 0, dans sa boîte (`ENEMY_TILES`). Ses ailes (ou pales) sont à part. */
export function buildFlyerArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers();
  eyes(a, z, H * 0.56, 0.09);
  if (look.machine) {
    a.disc(0, H * 0.3, 0.05, z(), look.accent, 8);
    a.rect(-0.2, H * 0.28, 0.2, H * 0.74, z(), HAZARD);
    a.rect(-0.015, H * 0.74, 0.015, H, z(), HAZARD_OUTLINE);
    a.rect(-0.23, H * 0.24, 0.23, H * 0.78, z(), HAZARD_OUTLINE);
  } else {
    for (const x of [-0.14, 0.14]) fan(a, x, H * 0.82, [x - 0.07, H * 0.68, x, H, x + 0.07, H * 0.68], z(), HAZARD);
    a.disc(0, H * 0.5, 0.21, z(), HAZARD, 16);
    a.disc(0, H * 0.5, 0.245, z(), HAZARD_OUTLINE, 16);
  }
  return a;
}

/** Une aile (ou une pale) vers +x, depuis (0, 0). */
export function buildWingArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers(0.0);
  if (look.machine) {
    a.rect(0.14, 0.05, 0.46, 0.1, z(), look.accent);
    a.rect(0.12, -0.02, 0.18, 0.12, z(), HAZARD_OUTLINE);
  } else {
    fan(a, 0.28, 0.04, [0.14, 0.06, 0.34, 0.2, 0.52, 0.1, 0.42, 0.02, 0.36, -0.08, 0.28, 0.0, 0.2, -0.08, 0.14, -0.04], z(), mixColor(HAZARD, HAZARD_OUTLINE, 0.45));
  }
  return a;
}

/** Le sauteur, posé sur y = 0 : une grenouille ramassée, ou un palet sur son ressort. */
export function buildHopperArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers();
  if (look.machine) {
    eyes(a, z, H * 0.74, 0.1);
    a.rect(-0.26, H * 0.55, 0.26, H * 0.92, z(), HAZARD);
    a.rect(-0.29, H * 0.51, 0.29, H * 0.96, z(), HAZARD_OUTLINE);
    for (let k = 0; k < 3; k++) a.rect(-0.2, H * (0.1 + k * 0.14), 0.2, H * (0.17 + k * 0.14), z(), look.accent);
    a.rect(-0.25, 0, 0.25, H * 0.08, z(), HAZARD_OUTLINE);
  } else {
    eyes(a, z, H * 0.78, 0.13);
    for (const x of [-0.13, 0.13]) a.disc(x, H * 0.76, 0.1, z(), HAZARD, 12);
    a.rect(-0.14, H * 0.3, 0.14, H * 0.36, z(), HAZARD_OUTLINE);
    a.disc(0, H * 0.42, 0.24, z(), HAZARD, 16);
    for (const x of [-0.24, 0.24]) a.disc(x, H * 0.16, 0.11, z(), mixColor(HAZARD, HAZARD_OUTLINE, 0.3), 12);
    a.disc(0, H * 0.42, 0.275, z(), HAZARD_OUTLINE, 16);
    for (const x of [-0.24, 0.24]) a.disc(x, H * 0.16, 0.14, z(), HAZARD_OUTLINE, 12);
  }
  return a;
}

/** L'épineux, posé sur y = 0 : des piquants tout autour (pointes claires), le dessus compris. */
export function buildSpikyArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers(0.03);
  const cy = H * 0.46;
  const spikes = look.machine ? 8 : 9;
  const from = look.machine ? 0 : -Math.PI / 12;
  const span = look.machine ? Math.PI * 2 : Math.PI + Math.PI / 6;
  eyes(a, z, look.machine ? cy : H * 0.3, 0.085);
  if (!look.machine) a.disc(0, H * 0.14, 0.055, z(), look.accent, 8);
  a.disc(0, cy, 0.2, z(), look.machine ? HAZARD : mixColor(HAZARD, HAZARD_OUTLINE, 0.25), 16);
  a.disc(0, cy, 0.23, z(), HAZARD_OUTLINE, 16);
  const count = look.machine ? spikes : spikes - 1;
  for (let k = 0; k <= (look.machine ? spikes - 1 : count); k++) {
    const t = from + (span * k) / count;
    const at = (r: number, d: number): [number, number] => [Math.cos(t + d) * r, cy + Math.sin(t + d) * r];
    const tip = at(0.4, 0);
    fan(a, ...at(0.3, 0), [...at(0.27, -0.09), ...tip, ...at(0.27, 0.09)], z(), look.accent);
    fan(a, ...at(0.22, 0), [...at(0.17, -0.3), ...at(0.42, 0), ...at(0.17, 0.3)], z(), HAZARD_OUTLINE);
  }
  if (!look.machine) for (const x of [-0.14, 0.14]) a.rect(x - 0.07, 0, x + 0.07, 0.07, z(), HAZARD_OUTLINE);
  return a;
}

/** Le boulet qui roule, centré en (0, 0) : une boule rouge cerclée, des fissures qui font lire la rotation. */
export function buildBoulderArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers();
  a.rect(-0.2, -0.025, 0.2, 0.025, z(), HAZARD_OUTLINE);
  a.rect(-0.025, -0.2, 0.025, 0.02, z(), HAZARD_OUTLINE);
  for (const [x, y] of [[-0.12, 0.13], [0.14, -0.11]] as const) a.disc(x, y, 0.045, z(), look.accent, 8);
  a.disc(0, 0, 0.29, z(), mixColor(HAZARD, look.rock, 0.3), 16);
  a.disc(0, 0, 0.345, z(), HAZARD_OUTLINE, 16);
  return a;
}

/** La trappe d'où le boulet est lâché (une tuile, centrée) : un anneau sombre dans la matière du thème. */
export function buildHatchArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers();
  a.disc(0, -0.08, 0.36, z(), look.crack, 16);
  a.disc(0, -0.08, 0.45, z(), look.plankTop, 16);
  a.rect(-0.5, -0.5, 0.5, -0.36, z(), look.plank);
  return a;
}

/** Une tuile de sol qui s'effondre, centrée : un bloc fendu, ses deux attaches et son liseré clair (le dessus et le dessous : on marche aussi au plafond). */
export function buildChainTileArt(look: BeastLook): Art {
  const a = new Art();
  const z = layers();
  for (const x of [-0.34, 0.34]) a.disc(x, 0, 0.07, z(), look.crack, 8);
  a.rect(-0.04, 0.08, 0.02, 0.36, z(), look.crack);
  a.rect(0.0, -0.12, 0.06, 0.12, z(), look.crack);
  a.rect(-0.05, -0.36, 0.01, -0.08, z(), look.crack);
  a.rect(-0.45, 0.34, 0.45, 0.47, z(), look.plankTop);
  a.rect(-0.45, -0.47, 0.45, -0.34, z(), look.plankTop);
  a.rect(-0.45, -0.47, 0.45, 0.47, z(), look.plank);
  a.rect(-0.5, -0.5, 0.5, 0.5, z(), look.crack);
  return a;
}
