// Lot JCG11 — **le cadre de la caméra qui anticipe** : une seule définition, lue par la campagne (le trajet de la preuve de l'auteur, `vueAnticipee.ts`) et par le niveau du jour (la grille et la vitesse, `vueGeometrie.ts`).
// **Ce fichier n'importe rien** : en particulier aucune rediffusion (la preuve de l'auteur ne quitte pas le serveur, `test/vueGeometrie.test.ts`). Tuiles, y vers le haut. Affichage seul : rien ici n'entre dans la simulation.

/** Un point du trajet tous les tant de pas. */
export const ROUTE_PAS = 6;
/** Combien de pas à venir on cadre (1,75 s) : l'image a le temps d'arriver avant le décollage. */
export const ROUTE_PORTEE = 210;
/** Vers la droite, on ne cadre que les sauts qui décollent dans les tant de points qui viennent (0,6 s) : plus loin, l'image avance avec le personnage. */
export const ROUTE_DROITE = 12;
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
export const ELEVATION = 1.5;
/** Au-delà de cet écart (tuiles) au trajet, le joueur est parti ailleurs : plus d'anticipation. */
export const ECART_MAX = 10;

export interface VueVisee {
  /** Le centre vertical de l'image (tuiles, y vers le haut) et sa demi-hauteur (tuiles : celle de l'écran, ou davantage). */
  y: number;
  demi: number;
  /** Le centre horizontal visé (tuiles) quand un saut à venir se termine plus loin que l'image normale ; absent : le suivi habituel (avance comprise). */
  x?: number;
}

/**
 * Lot JCG11 : le cadre, une fois connus les extrêmes de ce qu'il faut montrer : le plus bas et le plus haut des points du trajet (`ymin`, `ymax`, personnage compris) et, vers la droite, la fin du saut le plus lointain (`xmax`).
 * Une seule définition pour le trajet de la preuve (campagne : `vueRoute`) et pour le trajet calculé d'après la grille (niveau du jour : `vueGeometrie.ts`).
 */
export function cadre(ymin: number, ymax: number, xmax: number, cx: number, cy: number, demi0: number, demiL0: number, camX: number): VueVisee | null {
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
