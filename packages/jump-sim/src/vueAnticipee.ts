import { ReplayRunner, type JumpReplay } from "./replay";
import { UNITS_PER_TILE } from "./constants";
import { PLAYER_HEIGHT, PLAYER_WIDTH } from "./player";
import type { Level } from "./level";
import { ECART_MAX, ROUTE_DROITE, ROUTE_PAS, ROUTE_PORTEE, cadre, type VueVisee } from "./vueCadre";

export * from "./vueCadre";

// Lot JCG10 — **la caméra qui regarde où l'on va retomber** (affichage seul : rien ici n'entre dans la simulation, les parties et les rediffusions sont identiques). Dans la campagne, le trajet de la preuve de l'auteur
// (le fantôme Diamant, que le jeu charge déjà) sert de guide : l'image montre le trajet de la seconde et demie qui vient, et s'élargit **seulement** quand ce trajet sort de l'image normale (une chute, une cheminée).
// Une seule définition, lue par la caméra du jeu (`apps/jump/src/camera.ts`) et par celle de la relecture (`tools/relecture-camera.ts`), qui mesure les sauts à l'aveugle. Tuiles, y vers le haut.

/** Le trajet : un point (centre du personnage, en tuiles, y vers le haut) tous les `ROUTE_PAS` pas. */
export interface Route {
  x: Float32Array;
  y: Float32Array;
  /** Pour un point en l'air : la colonne (tuiles) où le saut se termine ; 0 au sol. */
  ax: Float32Array;
}

/** Le trajet de la preuve `replay` sur `level` (une rediffusion de plus, au chargement : quelques millisecondes). */
export function routeDe(level: Level, replay: JumpReplay): Route {
  const runner = new ReplayRunner(level, replay);
  const xs: number[] = [];
  const ys: number[] = [];
  const air: boolean[] = [];
  const noter = (): void => {
    const p = runner.state.player;
    xs.push((p.x + PLAYER_WIDTH / 2) / UNITS_PER_TILE);
    ys.push(-(p.y + PLAYER_HEIGHT / 2) / UNITS_PER_TILE);
    air.push(p.ground !== 1);
  };
  noter();
  while (runner.step()) if (runner.tick % ROUTE_PAS === 0) noter();
  noter();
  // Où chaque saut se termine : tous les points en l'air d'un même saut y renvoient.
  const ax = new Float32Array(xs.length);
  for (let j = 0; j < xs.length; j++) {
    if (!air[j]) continue;
    let k = j;
    while (k < xs.length && air[k]) k++;
    for (let m = j; m < k; m++) ax[m] = xs[Math.min(k, xs.length - 1)]!;
    j = k;
  }
  return { x: Float32Array.from(xs), y: Float32Array.from(ys), ax };
}

/**
 * Où l'on en est sur le trajet : le point le plus proche de (`cx`, `cy`) près de l'ancien (`depuis`, ou partout si `depuis` < 0 : départ, reprise). `null` si le joueur est parti trop loin du trajet.
 */
export function placeSurRoute(route: Route, depuis: number, cx: number, cy: number): number | null {
  const n = route.x.length;
  const de = depuis < 0 ? 0 : Math.max(0, depuis - 20);
  const a = depuis < 0 ? n - 1 : Math.min(n - 1, depuis + 70);
  let meilleur = -1;
  let dMin = Infinity;
  for (let j = de; j <= a; j++) {
    const dx = route.x[j]! - cx;
    const dy = route.y[j]! - cy;
    const d = dx * dx + dy * dy;
    if (d <= dMin) {
      dMin = d;
      meilleur = j;
    }
  }
  return dMin > ECART_MAX * ECART_MAX ? null : meilleur;
}

/**
 * Ce que l'image doit montrer pour qu'on voie le trajet des `ROUTE_PORTEE` prochains pas (et, vers la droite, la fin des sauts qui décollent dans la demi-seconde), ou `null` s'il tient dans l'image normale (centrée `ELEVATION`
 * au-dessus du personnage, demi-hauteur `demi0`, demi-largeur `demiL0`, centre horizontal `camX`). L'image se décale d'abord (vers le haut ou le bas, ou plus à droite) ; elle s'élargit si le décalage ne suffit pas ; le personnage reste dans l'image.
 */
export function vueRoute(route: Route, i: number, cx: number, cy: number, demi0: number, demiL0: number, camX: number): VueVisee | null {
  const fin = Math.min(route.x.length - 1, i + Math.ceil(ROUTE_PORTEE / ROUTE_PAS));
  let ymin = cy;
  let ymax = cy;
  let xmax = cx;
  for (let j = i; j <= fin; j++) {
    const y = route.y[j]!;
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
    if (j - i <= ROUTE_DROITE && route.ax[j]! > xmax) xmax = route.ax[j]!;
  }
  return cadre(ymin, ymax, xmax, cx, cy, demi0, demiL0, camX);
}

