import { ReplayRunner, type JumpReplay } from "./replay";
import { UNITS_PER_TILE } from "./constants";
import { PLAYER_HEIGHT, PLAYER_WIDTH } from "./player";
import type { Level } from "./level";

// Lot JCG10 — **la caméra qui regarde où l'on va retomber** (affichage seul : rien ici n'entre dans la simulation, les parties et les rediffusions sont identiques). Dans la campagne, le trajet de la preuve de l'auteur
// (le fantôme Diamant, que le jeu charge déjà) sert de guide : l'image montre le trajet de la seconde et demie qui vient, et s'élargit **seulement** quand ce trajet sort de l'image normale (une chute, une cheminée).
// Une seule définition, lue par la caméra du jeu (`apps/jump/src/camera.ts`) et par celle de la relecture (`tools/relecture-camera.ts`), qui mesure les sauts à l'aveugle. Tuiles, y vers le haut.

/** Un point du trajet tous les tant de pas. */
export const ROUTE_PAS = 6;
/** Combien de pas à venir on cadre (1,75 s) : l'image a le temps d'arriver avant le décollage. */
export const ROUTE_PORTEE = 210;
/** Vers la droite, on ne cadre que les sauts qui décollent dans les tant de points qui viennent (0,6 s) : plus loin, l'image avance avec le personnage. */
const ROUTE_DROITE = 12;
/** Le personnage reste à tant de tuiles du bord gauche quand l'image se décale vers la droite. */
const ROUTE_GAUCHE = 3;
/** Les points du trajet restent à tant de tuiles du bord de l'image (la mesure des sauts à l'aveugle exige 0,5 : le reste est la marge de la course de l'image). */
export const ROUTE_MARGE = 2;
/** Le personnage reste à tant de tuiles du bord, au-dessus de son centre puis au-dessous. */
export const ROUTE_TETE = 2.5;
export const ROUTE_PIEDS = 2.5;
/** Au-dessus du personnage, l'image garde aussi cette part de sa demi-hauteur : la bande des plaques du haut (pause, titre, chrono ; 70 px sur 390) ne le cache jamais. */
export const ROUTE_HUD = 0.4;
/** L'image s'élargit d'au plus ce facteur. */
export const ROUTE_ZOOM_MAX = 2.5;
/** Le recentrage normal : l'image se pose cette hauteur au-dessus du personnage au sol. */
const ELEVATION = 1.5;
/** Au-delà de cet écart (tuiles) au trajet, le joueur est parti ailleurs : plus d'anticipation. */
const ECART_MAX = 10;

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

export interface VueVisee {
  /** Le centre vertical de l'image (tuiles, y vers le haut) et sa demi-hauteur (tuiles : celle de l'écran, ou davantage). */
  y: number;
  demi: number;
  /** Le centre horizontal visé (tuiles) quand un saut à venir se termine plus loin que l'image normale ; absent : le suivi habituel (avance comprise). */
  x?: number;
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
  const centre = cy + ELEVATION;
  const horsVertical = ymax + ROUTE_MARGE > centre + demi0 || ymin - ROUTE_MARGE < centre - demi0;
  // Vers la droite : décaler l'image jusqu'à ce que le personnage garde `ROUTE_GAUCHE` tuiles de marge à gauche, puis élargir.
  const besoinX = xmax + ROUTE_MARGE - demiL0;
  const horsDroite = besoinX > camX;
  if (!horsVertical && !horsDroite) return null;
  const lo = Math.min(ymin - ROUTE_MARGE, cy - ROUTE_PIEDS);
  const decalageMax = cx + demiL0 - ROUTE_GAUCHE;
  // Le haut de l'image garde une marge au-dessus de la tête qui croît avec l'image (la bande des plaques) : on cherche la demi-hauteur qui la contient, en trois passes.
  let hi = Math.max(ymax + ROUTE_MARGE, cy + ROUTE_TETE);
  let zoom = Math.max(1, (hi - lo) / 2 / demi0);
  for (let k = 0; k < 3; k++) {
    hi = Math.max(ymax + ROUTE_MARGE, cy + ROUTE_TETE, cy + ROUTE_HUD * demi0 * Math.min(ROUTE_ZOOM_MAX, zoom));
    zoom = Math.max(1, (hi - lo) / 2 / demi0);
  }
  let x: number | undefined;
  if (horsDroite) {
    if (besoinX <= decalageMax) x = besoinX;
    else {
      // Le décalage ne suffit pas : l'image s'élargit, le personnage à `ROUTE_GAUCHE` tuiles du bord gauche.
      zoom = Math.max(zoom, (xmax + ROUTE_MARGE - (cx - ROUTE_GAUCHE)) / 2 / demiL0);
      x = (cx - ROUTE_GAUCHE + xmax + ROUTE_MARGE) / 2;
    }
  }
  zoom = Math.min(ROUTE_ZOOM_MAX, zoom);
  const demi = demi0 * zoom;
  return { y: Math.min(Math.max(centre, hi - demi), lo + demi), demi, ...(x !== undefined ? { x } : {}) };
}
