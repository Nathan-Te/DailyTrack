import { contrastRatio } from "../src/contrast";
import type { Theme } from "../src/themes";

// Lot JC2 (choix de Nathan : le Désert en plein jour) — **ce qui se lit** : le plein atteint 3:1 sur le fond, ou bien, sur un thème clair seulement (`contour`), son cerne
// sombre l'atteint et le plein se détache à 3:1 de ce cerne. Les thèmes sombres n'ont pas de cerne : la règle y reste la règle directe d'origine.
export function lisible(t: Theme, plein: number, fond: number, cerne = true): boolean {
  if (contrastRatio(plein, fond) >= 3) return true;
  return cerne && t.contour !== undefined && contrastRatio(t.contour, fond) >= 3 && contrastRatio(plein, t.contour) >= 3;
}

/** Les fonds sur lesquels le **corps** du personnage doit se lire. Le Désert n'a pas de cerne autour du personnage (choix de Nathan, JC2) : son plein se juge directement sur les sols (≥ 3:1), et le ciel et les plans du fond, de la couleur du sable, en sont exemptés. */
export function fondsDuCorps(t: Theme, backdrop: number[], solides: number[]): number[] {
  return t.contour === undefined ? [...backdrop, ...solides] : solides;
}
