import type { Rng } from "@cdj/core";
import type { ThemeName } from "../themes";
import type { Dessin } from "./dessin";
import { FORET } from "./foret";
import { NEON } from "./neon";

// Lot DA5 — **un thème a sa ligne ou garde le rendu de base** : ce qu'un thème ajoute autour du jeu (fond, détails, lumière). La recette, pas à pas : `docs/regles/jump/decors-et-lumiere-lot-da5.md`.

/** Un plan du fond, du plus lointain au plus proche. */
export interface Plan {
  /** Parallaxe : 0 fixe à l'écran, 1 avec le niveau. `fy` : la même en hauteur. */
  fx: number;
  fy: number;
  /** Hauteur de son zéro, en tuiles sous le centre de l'écran quand la caméra est au milieu du niveau. */
  horizon: number;
  /** Gardé avec les effets réduits. */
  leger?: boolean;
  /** Suit le coin haut gauche de l'écran (la lune et ses rayons). */
  coin?: boolean;
  /** Lignes de fuite : l'écart de deux lignes à l'horizon, ce qu'il gagne par tuile de profondeur, et la vitesse du sol. */
  fuite?: { pas: number; gain: number; vitesse: number };
  fixe(d: Dessin, r: () => number, x0: number, x1: number): void;
  mobile?(d: Dessin, r: () => number, x0: number, x1: number): void;
}

/** Les couleurs du fond, par rôle : chaque rôle a son seuil (`test/decors.test.ts`). */
export interface CouleursDuFond {
  /** Le ciel (du haut à l'horizon). */
  ciel: readonly number[];
  /** Le corps des plans : les grandes surfaces, là où l'on tombe. */
  corps: readonly number[];
  /** Le reste : faces éclairées, fenêtres, brume, lune, lucioles. */
  accents: readonly number[];
}

export interface Ligne {
  couleurs: CouleursDuFond;
  plans: readonly Plan[];
  /** Le liseré le long des bords du terrain, et le dégradé sous les surfaces où l'on court (couleur, opacité, profondeur en tuiles). */
  lisere: readonly [number, number];
  sol: readonly [number, number, number];
  /** Ce qui se dessine dans la matière du terrain et devant le fond (`terrain.ts`). */
  terrain: "foret" | "neon";
}

export const LIGNES: Partial<Record<ThemeName, Ligne>> = { foret: FORET, neon: NEON };

/** Toutes les couleurs du fond d'un thème. */
export const couleursDuFond = (n: ThemeName): number[] => {
  const c = LIGNES[n]?.couleurs;
  return c ? [...c.ciel, ...c.corps, ...c.accents] : [];
};

export const hasard = (r: Rng) => () => r.int(10_000) / 10_000;
