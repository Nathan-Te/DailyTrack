import { contrastRatio } from "../src/contrast";
import type { Theme } from "../src/themes";

// Lot JC2 (choix de Nathan : le Désert en plein jour) — **ce qui se lit** : le plein atteint 3:1 sur le fond, ou bien, sur un thème clair seulement (`contour`), son cerne
// sombre l'atteint et le plein se détache à 3:1 de ce cerne. Les thèmes sombres n'ont pas de cerne : la règle y reste la règle directe d'origine.
export function lisible(t: Theme, plein: number, fond: number): boolean {
  if (contrastRatio(plein, fond) >= 3) return true;
  return t.contour !== undefined && contrastRatio(t.contour, fond) >= 3 && contrastRatio(plein, t.contour) >= 3;
}
