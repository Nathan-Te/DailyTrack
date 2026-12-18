import { Art } from "./artKit";
import { ENEMY_TILES } from "./cannon";
import { mix as mixColor } from "@cdj/visuels/plateformes";
import { HAZARD, HAZARD_OUTLINE, type ThemeName } from "./themes";

// L'habillage des canons, des boulets et des patrouilleurs (lot JC1) : **une peau par thème**, des tampons de géométrie purs (`Art`, sans Three.js) que `cannonArt.ts` pose. Les canons et
// les ennemis vont dans **tous** les thèmes : seuls leur matière et leurs détails changent, jamais leur rôle.
//   - **Le rouge des dangers est celui du boulet et du corps des ennemis** (`HAZARD`, cerné de `HAZARD_OUTLINE` comme les pics et les scies) : ce qui tue se lit d'un thème à l'autre. Le
//     canon, lui, est inoffensif : matière du thème, plus claire que les tuiles pour se détacher, **jamais rouge ni jaune** ; son éclat d'avertissement est un blanc teinté (`glow`).
//   - **Ajouter un thème** (le Désert, plus tard) : `ThemeName` vient de la simulation, donc `CANNON_SKINS` et `ENEMY_SKINS` refusent de compiler tant qu'ils n'ont pas sa ligne. Un style de plus
//     s'ajoute à `CANNON_STYLES` / `ENEMY_STYLES` (une fonction qui dessine ses détails), un style déjà là se réutilise tel quel.
//   - **Pièces qui ne se recouvrent pas par transparence** : le dessin est écrit **de l'avant vers l'arrière**, chaque pièce plus loin que celles qui la couvrent (`z` décroissant). Estompé
//     (carnage), le matériau écrit la profondeur : une pièce couverte n'apparaît pas à travers celle qui la couvre.

export type CannonStyle = "bois" | "fonte" | "givre" | "lune" | "neon" | "gres";
export type EnemyStyle = "coccinelle" | "robot" | "givre" | "ombre" | "cube" | "scarabee";

export interface CannonSkin {
  style: CannonStyle;
  /** La platine posée sur la tuile du canon, et son cadre sombre. */
  plate: number;
  plateRim: number;
  /** Le tube, son reflet, son ombre ; les bagues (bouche et milieu). */
  barrel: number;
  barrelLight: number;
  barrelDark: number;
  band: number;
  /** Les détails du thème (rivets, mousse, givre, étoiles, néon). */
  accent: number;
  accent2: number;
  /** La lueur de la bouche (avertissement et éclat du tir) : un blanc teinté, neutre. */
  glow: number;
  /** Le reflet du boulet (mêlé au rouge) : la température du thème. */
  shine: number;
}

export interface EnemySkin {
  style: EnemyStyle;
  /** Le corps (le rouge des dangers) et son cerne. */
  body: number;
  outline: number;
  /** Détails (givre, croissant, trait de néon…). */
  accent: number;
  accent2: number;
  /** Œil, pupille, pieds. */
  eye: number;
  pupil: number;
  foot: number;
}

export const CANNON_SKINS: Record<ThemeName, CannonSkin> = {
  foret: { style: "bois", plate: 0x8a6238, plateRim: 0x2a1a0c, barrel: 0x59616b, barrelLight: 0xa9b2bc, barrelDark: 0x363c44, band: 0xc8b48a, accent: 0x5f9e3c, accent2: 0x9fd46f, glow: 0xfff6e0, shine: 0xffe2d0 },
  usine: { style: "fonte", plate: 0x7a8594, plateRim: 0x1e2128, barrel: 0x4a525e, barrelLight: 0xb8c0ca, barrelDark: 0x2a2e36, band: 0xd7dde4, accent: 0xdde3ea, accent2: 0x5c6572, glow: 0xfff6e0, shine: 0xffd0b8 },
  glace: { style: "givre", plate: 0x7fc4e8, plateRim: 0x0b2a40, barrel: 0xa9dcf5, barrelLight: 0xffffff, barrelDark: 0x4f93b8, band: 0xeaf9ff, accent: 0xffffff, accent2: 0xcdeeff, glow: 0xdff8ff, shine: 0xffeef0 },
  nuit: { style: "lune", plate: 0x6a77c8, plateRim: 0x10132a, barrel: 0x9fb0ff, barrelLight: 0xe8ecff, barrelDark: 0x4a5499, band: 0xe8ecff, accent: 0xe8ecff, accent2: 0x9fb0ff, glow: 0xe8ecff, shine: 0xffd8e8 },
  desert: { style: "gres", plate: 0xc9a472, plateRim: 0x3a2210, barrel: 0x8a6a34, barrelLight: 0xe8c27a, barrelDark: 0x5e3820, band: 0xf0d090, accent: 0x6e4a22, accent2: 0x96704a, glow: 0xfff6e0, shine: 0xffdcc0 },
  neon: { style: "neon", plate: 0x7a55c4, plateRim: 0x14082a, barrel: 0x2a1040, barrelLight: 0x5ff3ff, barrelDark: 0x14082a, band: 0xff6ad5, accent: 0x5ff3ff, accent2: 0xff6ad5, glow: 0x5ff3ff, shine: 0xffb8f0 },
};

export const ENEMY_SKINS: Record<ThemeName, EnemySkin> = {
  foret: { style: "coccinelle", body: HAZARD, outline: HAZARD_OUTLINE, accent: HAZARD_OUTLINE, accent2: 0x4f8a34, eye: 0xf4efe2, pupil: 0x1a0408, foot: HAZARD_OUTLINE },
  usine: { style: "robot", body: HAZARD, outline: HAZARD_OUTLINE, accent: 0x2f343c, accent2: 0x9aa3ad, eye: 0xf4f8fa, pupil: 0x1a0408, foot: 0x2f343c },
  glace: { style: "givre", body: HAZARD, outline: HAZARD_OUTLINE, accent: 0xdff8ff, accent2: 0x8fd4f0, eye: 0xffffff, pupil: 0x1a0408, foot: 0x8fd4f0 },
  nuit: { style: "ombre", body: HAZARD, outline: HAZARD_OUTLINE, accent: 0xe8ecff, accent2: 0x9fb0ff, eye: 0xe8ecff, pupil: 0x1a0408, foot: HAZARD_OUTLINE },
  desert: { style: "scarabee", body: HAZARD, outline: HAZARD_OUTLINE, accent: 0xf0d090, accent2: 0x5e3820, eye: 0xfff6e0, pupil: 0x1a0408, foot: 0x2c180c },
  neon: { style: "cube", body: HAZARD, outline: HAZARD_OUTLINE, accent: 0x5ff3ff, accent2: 0xff6ad5, eye: 0x5ff3ff, pupil: 0x14082a, foot: 0x14082a },
};

/** Un dessinateur à profondeur décroissante : chaque appel à `z()` rend une profondeur un peu plus loin que la précédente (la pièce est écrite derrière celles déjà écrites). */
function layers(top = 0.05): () => number {
  let z = top + 0.001;
  return () => (z -= 0.001);
}

// ——— Le canon ———

/** La demi-largeur de la platine (tuiles) : elle recouvre la tuile du canon en laissant voir son bord. */
export const PLATE_HALF = 0.35;
/** Le tube : où il commence, où il finit (la tuile s'arrête à 0,5 ; le tube dépasse de `MUZZLE_LIP`), sa demi-hauteur. */
export const BARREL_FROM = -0.02;
export const BARREL_TO = 0.56;
export const BARREL_HALF = 0.19;
export const MUZZLE_LIP = BARREL_TO - 0.5;

type Decor = (a: Art, s: CannonSkin, z: () => number) => void;

/** Les détails de la platine de chaque style : **symétriques** (la platine ne tourne pas avec le tube : un détail « en haut » reste en haut). */
export const CANNON_STYLES: Record<CannonStyle, Decor> = {
  gres: (a, s, z) => {
    // Lot JC2 : une pierre gravée : une frise de petits carrés en haut et en bas, un œil rond de chaque côté.
    for (const x of [-0.22, -0.08, 0.06, 0.2]) for (const y of [0.25, -0.3]) a.rect(x, y, x + 0.07, y + 0.05, z(), s.accent);
    for (const x of [-0.27, 0.27]) a.disc(x, 0, 0.04, z(), s.accent2, 8);
  },
  fonte: (a, s, z) => {
    for (const [x, y] of [[-0.29, 0.29], [0.29, 0.29], [-0.29, -0.29], [0.29, -0.29]] as const) a.disc(x, y, 0.04, z(), s.accent, 8);
  },
  bois: (a, s, z) => {
    for (const [x, r] of [[-0.2, 0.1], [0.02, 0.13], [0.22, 0.09]] as const) a.half(x, PLATE_HALF - 0.01, r, z(), x > 0 ? s.accent : s.accent2, 8);
    for (const x of [-0.12, 0.12]) a.rect(x - 0.012, -PLATE_HALF + 0.02, x + 0.012, PLATE_HALF - 0.08, z(), s.plateRim);
  },
  givre: (a, s, z) => {
    for (const [x, r] of [[-0.18, 0.1], [0.04, 0.14], [0.24, 0.08]] as const) a.half(x, PLATE_HALF - 0.01, r, z(), x > 0 ? s.accent2 : s.accent, 8);
    a.disc(-0.24, -0.22, 0.03, z(), s.accent, 6);
  },
  lune: (a, s, z) => {
    // Un croissant (un disque pâle, creusé par un disque de la couleur de la platine, devant lui) et deux étoiles.
    a.disc(-0.15, 0.17, 0.06, z(), s.plate, 10);
    a.disc(-0.2, 0.17, 0.08, z(), s.accent, 10);
    a.disc(0.24, -0.22, 0.025, z(), s.accent, 6);
    a.disc(0.2, 0.26, 0.02, z(), s.accent, 6);
  },
  neon: (a, s, z) => {
    for (const y of [-0.28, 0.26]) a.rect(-PLATE_HALF + 0.04, y, PLATE_HALF - 0.04, y + 0.03, z(), s.accent);
    for (const x of [-0.27, 0.27]) a.disc(x, 0, 0.035, z(), s.accent2, 8);
  },
};

/** La platine d'un canon (fixe, centrée sur sa tuile, y vers le haut) : le détail du style, puis la platine, puis son cadre. */
export function buildCannonBaseArt(skin: CannonSkin): Art {
  const a = new Art();
  const z = layers(0.06);
  CANNON_STYLES[skin.style](a, skin, z);
  a.rect(-PLATE_HALF, -PLATE_HALF, PLATE_HALF, PLATE_HALF, z(), skin.plate);
  a.rect(-PLATE_HALF - 0.045, -PLATE_HALF - 0.045, PLATE_HALF + 0.045, PLATE_HALF + 0.045, z(), skin.plateRim);
  return a;
}

/** Le tube d'un canon tourné vers +x, centré en y = 0 : les bagues, le reflet, l'ombre, puis le corps. Il recule (toute la pièce) et le jeu le tourne ou le retourne selon le sens du tir. */
export function buildBarrelArt(skin: CannonSkin): Art {
  const a = new Art();
  const z = layers(0.08);
  const B = BARREL_HALF;
  a.rect(0.44, -B - 0.05, BARREL_TO, B + 0.05, z(), skin.band); // la bague de la bouche
  a.rect(0.12, -B - 0.03, 0.18, B + 0.03, z(), skin.band); // la bague du milieu
  a.rect(BARREL_FROM, B * 0.35, 0.44, B * 0.75, z(), skin.barrelLight); // le reflet
  a.rect(BARREL_FROM, -B, 0.44, -B * 0.55, z(), skin.barrelDark); // l'ombre
  a.rect(BARREL_FROM, -B, 0.44, B, z(), skin.barrel);
  return a;
}

/** La lueur de la bouche : un disque de rayon 1, blanc au centre et noir au bord (additif, teinté par son matériau). */
export function buildGlowArt(): Art {
  const a = new Art();
  // Un dodécagone écrit en dur : rien ne varie avec l'horloge de la scène.
  const pts = [1, 0, 0.866, 0.5, 0.5, 0.866, 0, 1, -0.5, 0.866, -0.866, 0.5, -1, 0, -0.866, -0.5, -0.5, -0.866, 0, -1, 0.5, -0.866, 0.866, -0.5];
  a.fan(0, 0, pts, 0, 0xffffff, Array.from({ length: pts.length / 2 }, () => 0x000000));
  return a;
}

// ——— Le boulet ———

/** Le rayon du boulet dessiné (tuiles) : le cercle inscrit dans sa boîte mortelle (`BALL_SIZE`, une demi-tuile) ; son cerne est dans le rayon. */
export const BALL_RADIUS = 0.25;
export const BALL_BODY = 0.2;

/** Le boulet : un disque rouge des dangers, cerné de sombre, un reflet à la couleur du thème et un point brillant. Centré en (0, 0). */
export function buildBallArt(skin: CannonSkin): Art {
  const a = new Art();
  const z = layers(0.02);
  a.disc(-0.07, 0.07, 0.04, z(), 0xffffff, 8);
  a.disc(-0.04, 0.04, 0.095, z(), mixColor(HAZARD, skin.shine, 0.55), 12);
  a.disc(0, 0, BALL_BODY, z(), HAZARD, 16);
  a.disc(0, 0, BALL_RADIUS, z(), HAZARD_OUTLINE, 16);
  return a;
}

/** La lueur du boulet et sa traînée (additives, tournées vers +x : le boulet vole dans ce sens, la traînée derrière lui) : une aura ronde et un sillage qui s'éteint. */
export function buildBallGlowArt(): Art {
  const a = new Art();
  const halo = mixColor(HAZARD, 0xffffff, 0.15);
  const mid = mixColor(halo, 0x000000, 0.55);
  const pts: number[] = [];
  for (let k = 0; k < 12; k++) pts.push(Math.cos((k / 12) * Math.PI * 2) * 0.46, Math.sin((k / 12) * Math.PI * 2) * 0.46);
  a.fan(0, 0, pts, 0, mid, 0x000000);
  a.rect(-0.85, 0, -0.18, 0.11, 0, [0x000000, mid, 0x000000, 0x000000]);
  a.rect(-0.85, -0.11, -0.18, 0, 0, [0x000000, 0x000000, mid, 0x000000]);
  return a;
}

// ——— Le patrouilleur ———

/** Le patrouilleur dessiné tourné vers +x, **posé sur y = 0, centré en x = 0**, dans sa boîte (`ENEMY_TILES` de côté). */
type EnemyDraw = (a: Art, s: EnemySkin, z: () => number) => void;
const H = ENEMY_TILES;

export const ENEMY_STYLES: Record<EnemyStyle, EnemyDraw> = {
  scarabee: (a, s, z) => {
    // Lot JC2 : un scarabée des ruines : une carapace fendue, une bande de sable, des mandibules rondes.
    for (const x of [0.1, 0.22]) a.disc(x, 0.34, 0.026, z(), s.pupil, 8);
    for (const x of [0.09, 0.21]) a.disc(x, 0.34, 0.052, z(), s.eye, 8);
    for (const y of [0.2, 0.3]) a.disc(0.265, y, 0.045, z(), s.outline, 8);
    a.rect(-0.14, 0.12, -0.122, 0.56, z(), s.outline);
    a.rect(-0.26, 0.43, 0.02, 0.48, z(), s.accent);
    for (const x of [-0.2, -0.03, 0.13]) a.rect(x, 0, x + 0.08, 0.08, z(), s.foot);
    a.disc(-0.035, 0.32, 0.25, z(), s.body, 16);
    a.disc(0.135, 0.3, 0.15, z(), s.body, 12);
    a.disc(-0.035, 0.32, 0.28, z(), s.outline, 16);
    a.disc(0.135, 0.3, 0.18, z(), s.outline, 12);
  },
  coccinelle: (a, s, z) => {
    a.disc(0.22, 0.34, 0.02, z(), s.pupil, 8);
    a.disc(0.2, 0.35, 0.05, z(), s.eye, 8);
    a.disc(0.19, 0.3, 0.115, z(), s.accent, 12);
    for (const [x, y] of [[-0.12, 0.4], [0.02, 0.5], [-0.07, 0.22]] as const) a.disc(x, y, 0.05, z(), s.accent, 8);
    a.rect(-0.009, 0.1, 0.009, 0.56, z(), s.outline);
    for (const x of [-0.17, 0.1]) a.rect(x, 0, x + 0.09, 0.07, z(), s.foot);
    a.disc(0, 0.32, 0.265, z(), s.body, 16);
    a.disc(0, 0.32, 0.3, z(), s.outline, 16);
  },
  robot: (a, s, z) => {
    a.disc(0.16, 0.42, 0.028, z(), s.pupil, 8);
    a.disc(0.14, 0.42, 0.06, z(), s.eye, 8);
    a.rect(0.0, 0.33, 0.25, 0.5, z(), s.accent);
    for (const x of [-0.2, 0.2]) a.disc(x, 0.53, 0.025, z(), s.accent2, 6);
    for (const x of [-0.19, 0.19]) {
      a.disc(x, 0.095, 0.04, z(), s.accent2, 8);
      a.disc(x, 0.095, 0.095, z(), s.foot, 10);
    }
    a.rect(-0.27, 0.14, 0.27, 0.585, z(), s.body);
    a.rect(-0.31, 0.1, 0.31, H, z(), s.outline);
  },
  givre: (a, s, z) => {
    for (const [x, r] of [[0.075, 0.025], [0.21, 0.025]] as const) a.disc(x + 0.015, 0.3, r, z(), s.pupil, 8);
    for (const x of [0.06, 0.2]) a.disc(x, 0.3, 0.055, z(), s.eye, 8);
    a.half(0, 0.43, 0.185, z(), s.accent, 10);
    for (const x of [-0.18, 0.06]) a.rect(x, 0, x + 0.12, 0.07, z(), s.foot);
    a.disc(0, 0.32, 0.265, z(), s.body, 16);
    a.disc(0, 0.32, 0.3, z(), s.outline, 16);
  },
  ombre: (a, s, z) => {
    for (const x of [0.095, 0.235]) a.disc(x, 0.3, 0.028, z(), s.pupil, 8);
    for (const x of [0.08, 0.22]) a.disc(x, 0.3, 0.06, z(), s.eye, 8);
    a.disc(-0.075, 0.44, 0.065, z(), s.body, 10); // le creux du croissant
    a.disc(-0.1, 0.42, 0.075, z(), s.accent, 10);
    a.disc(-0.17, 0.2, 0.02, z(), s.accent, 6);
    for (const x of [-0.17, 0.17]) a.disc(x, 0.55, 0.065, z(), s.body, 10); // deux oreilles rondes
    for (const x of [-0.15, 0.08]) a.rect(x, 0, x + 0.09, 0.07, z(), s.foot);
    a.disc(0, 0.31, 0.25, z(), s.body, 16);
    for (const x of [-0.17, 0.17]) a.disc(x, 0.55, 0.085, z(), s.outline, 10);
    a.disc(0, 0.31, 0.285, z(), s.outline, 16);
  },
  cube: (a, s, z) => {
    a.rect(0.15, 0.28, 0.25, 0.36, z(), s.eye);
    a.rect(0.02, 0.24, 0.27, 0.4, z(), s.pupil);
    a.rect(-0.27, 0.44, 0.27, 0.48, z(), s.accent);
    a.rect(-0.27, 0.14, 0.27, 0.17, z(), s.accent2);
    a.disc(-0.2, 0.3, 0.035, z(), s.accent2, 8);
    a.disc(-0.1, 0.3, 0.035, z(), s.accent, 8);
    for (const x of [-0.22, 0.1]) a.rect(x, 0, x + 0.12, 0.06, z(), s.foot);
    a.rect(-0.27, 0.08, 0.27, 0.58, z(), s.body);
    a.rect(-0.31, 0.04, 0.31, 0.62, z(), s.outline);
  },
};

export function buildEnemyArt(skin: EnemySkin): Art {
  const a = new Art();
  ENEMY_STYLES[skin.style](a, skin, layers(0.05));
  return a;
}

/** Les peaux d'un thème. */
export const skinsOf = (theme: ThemeName): { cannon: CannonSkin; enemy: EnemySkin } => ({ cannon: CANNON_SKINS[theme], enemy: ENEMY_SKINS[theme] });
