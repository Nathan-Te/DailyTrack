import type { Rng } from "@cdj/core";
import type { Ligne } from "@cdj/visuels/decors/plan";
import type { ThemeName } from "../themes";
import { DESERT } from "./desert"; // en premier : l'ordre des modules d'avant le partage (lot DA8), le morceau garde sa taille à l'octet
import { FORET } from "@cdj/visuels/decors/foret";
import { GLACE } from "@cdj/visuels/decors/glace";
import { NEON } from "@cdj/visuels/decors/neon";
import { NUIT } from "@cdj/visuels/decors/nuit";
import { USINE } from "@cdj/visuels/decors/usine";

// Lot DA5 — **chaque thème a sa ligne** (un nouveau thème la livre dès sa création) : ce qu'un thème ajoute autour du jeu (fond, détails, lumière). La recette, pas à pas : `docs/regles/jump/decors-et-lumiere-lot-da5.md`.
// Lot DA8 : les cinq paysages que Gravity montre aussi vivent dans `@cdj/visuels/decors` ; le Désert, propre à Jump, reste ici.

export const LIGNES: Record<ThemeName, Ligne> = { foret: FORET, usine: USINE, glace: GLACE, nuit: NUIT, neon: NEON, desert: DESERT };

/** Toutes les couleurs du fond d'un thème. */
export const couleursDuFond = (n: ThemeName): number[] => {
  const c = LIGNES[n].couleurs;
  return [...c.ciel, ...c.corps, ...c.accents];
};

export const hasard = (r: Rng) => () => r.int(10_000) / 10_000;
