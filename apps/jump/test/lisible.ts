import { contrastRatio } from "../src/contrast";
import { PLAYER, type Theme } from "../src/themes";
import { cerneVisible } from "../src/tenueJoueur";

// Lot JC2 (choix de Nathan : le Désert en plein jour) — **ce qui se lit** : le plein atteint 3:1 sur le fond, ou bien, sur un thème clair seulement (`contour`), son cerne
// sombre l'atteint et le plein se détache à 3:1 de ce cerne. Les thèmes sombres n'ont pas de cerne : la règle y reste la règle directe d'origine.
export function lisible(t: Theme, plein: number, fond: number, cerne = true): boolean {
  if (contrastRatio(plein, fond) >= 3) return true;
  return cerne && t.contour !== undefined && contrastRatio(t.contour, fond) >= 3 && contrastRatio(plein, t.contour) >= 3;
}

/**
 * Lot JCG8 — **ce qui se lit pour un corps** (une couleur du look, `corps`). Le jaune de départ (`PLAYER`) n'a jamais de cerne : sur le Désert son plein se juge directement sur les sols (≥ 3:1) et le ciel et les plans du
 * fond, de la couleur du sable, en sont exemptés (choix de Nathan, JC2) ; sur les cinq autres thèmes, directement sur tous les fonds. **Tout autre corps sur le Désert porte le cerne du thème** (`cerneVisible`,
 * `tenueJoueur.ts`) : il se juge sur **chaque fond, ciel et plans compris**, par la règle de `lisible` (le plein atteint 3:1, ou bien le cerne l'atteint sur ce fond et le plein se détache à 3:1 du cerne) : le cerne
 * n'excuse rien, un fond où ni le plein ni le cerne ne tiennent fait échouer. Ailleurs, un corps se juge directement sur tous les fonds, comme avant.
 */
export function fondsDuCorps(t: Theme, backdrop: number[], solides: number[], corps: number = PLAYER): number[] {
  return t.contour === undefined || cerneDuCorps(t, corps) !== undefined ? [...backdrop, ...solides] : solides;
}

/** Le cerne que porterait ce corps sur ce thème (`undefined` : aucun). */
export function cerneDuCorps(t: Theme, corps: number): number | undefined {
  return cerneVisible(corps === PLAYER ? null : corps, PLAYER) ? t.contour : undefined;
}

/** Un corps se lit sur ce fond, avec le cerne qu'il porte sur ce thème. */
export function lisibleCorps(t: Theme, corps: number, fond: number): boolean {
  return lisible(t, corps, fond, cerneDuCorps(t, corps) !== undefined);
}
