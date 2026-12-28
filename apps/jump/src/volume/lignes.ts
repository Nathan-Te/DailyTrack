// Lot DA4 — **la ligne d'un thème** (comme `THEMES_DOUX` de Track) : un thème qui a une ligne ici se dessine en volume, les autres gardent leur
// décor. Ajouter un thème : `docs/regles/jump/2d-en-volume.md`. Pur (lu par les tests de contraste).
import type { ThemeName } from "../themes";

export interface LigneVolume {
  /** Le trait sombre autour de tout ce qui se touche ou se ramasse (jamais autour du fond). */
  trait: number;
  /** La masse du sol, son plein profond, l'ombre (bas et droite) et la lumière (haut et gauche). */
  sol: number;
  profond: number;
  ombre: number;
  clair: number;
  /** La garniture de la surface où l'on court : bord clair, corps, liseré bas. */
  dessus: "herbe" | "neon";
  garniture: readonly [number, number, number];
  /** La matière du sol : quelques pierres en relief, ou de grandes plaques et de rares voyants. */
  matiere: "pierres" | "plaques";
  /** Les pics, de la pointe à la base, et leur halo. */
  pics: readonly [number, number, number];
  /** Le ciel, de haut en bas. */
  ciel: readonly [number, number, number];
  lueur: number;
  /** Les trois plans du fond, du plus loin (le plus pâle) au plus proche : le plein, puis le détail (feuillage, côté sombre). */
  plans: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
  motif: "arbres" | "immeubles";
}

export const LIGNES_VOLUME: Partial<Record<ThemeName, LigneVolume>> = {
  foret: {
    trait: 0x06140e,
    sol: 0x4a8a3c,
    profond: 0x17372a,
    ombre: 0x062416,
    clair: 0xb0f080,
    dessus: "herbe",
    garniture: [0xc9fa86, 0x6cc444, 0x3f9230],
    matiere: "pierres",
    pics: [0xff6a5c, 0xff3b35, 0xd42236],
    ciel: [0x020d14, 0x051b23, 0x08282e],
    lueur: 0x4cb59a,
    plans: [
      [0x0f3e3c, 0x114244],
      [0x0b3033, 0x0f3d3a],
      [0x061e22, 0x0a2c2a],
    ],
    motif: "arbres",
  },
  neon: {
    trait: 0x0b0322,
    sol: 0x6a50d0,
    profond: 0x2a1868,
    ombre: 0x12053e,
    clair: 0xc496ff,
    dessus: "neon",
    garniture: [0xc6fff7, 0x3bf0dc, 0x12a594],
    matiere: "plaques",
    pics: [0xff7088, 0xff3358, 0xcf1748],
    ciel: [0x070218, 0x140832, 0x240e52],
    lueur: 0xa648cc,
    plans: [
      [0x482688, 0x301464],
      [0x2c1262, 0x160838],
      [0x1a0942, 0x0c0426],
    ],
    motif: "immeubles",
  },
};

export const ligneVolume = (nom: string): LigneVolume | undefined => LIGNES_VOLUME[nom as ThemeName];
