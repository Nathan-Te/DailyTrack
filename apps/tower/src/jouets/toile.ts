// Ce qu'un thème de décor « jouet » de Tower fournit à l'assembleur (`decor.ts`). Coordonnées : `X`, `Y` convertissent les mètres du monde en pixels du canevas ; `s` : la ligne du sol (ou de l'eau) en pixels ;
// `u` : la taille de référence des formes (2 m).
export interface Toile {
  g: CanvasRenderingContext2D;
  X(m: number): number;
  Y(m: number): number;
  s: number;
  u: number;
  /** La largeur et la hauteur du canevas. */
  l: number;
  h: number;
}

/** Un petit élément qui vit : peint une fois, puis déplacé. `x` : son milieu (m) ; `y` : la hauteur de son milieu au-dessus du sol (m). */
export interface Vie {
  /** `milieu` : suit ce plan ; `sol` : devant l'eau ; `ecran` : accroché à l'écran (`x` : un bord, −1 ou 1 ; `y` : depuis le haut). */
  plan: "milieu" | "sol" | "ecran";
  x: number;
  y: number;
  l: number;
  h: number;
  /** Peint dans un canevas `l` × `h` mètres ; `u` : 2 m en pixels ; `L`, `H` : sa taille en pixels. */
  peindre(g: CanvasRenderingContext2D, u: number, L: number, H: number): void;
  /** Le mouvement à l'instant `t` (s) : décalage en mètres et angle ; `defile` : le décalage vertical de l'image (tours). Jamais appelé avec « Réduire les animations ». */
  bouger?(t: number): { dx?: number; dy?: number; angle?: number; defile?: number };
}

export interface ThemeJouet {
  /** Le plan lointain (parallaxe 0,2), de 9 m à −16 m. */
  loin(t: Toile): void;
  /** Le plan moyen (parallaxe 0,5), de 12 m à −8 m. */
  milieu(t: Toile): void;
  /** Le sol ou l'eau, fixé au monde : peint une fois, posé derrière ET devant les pièces qui tombent. */
  sol(t: Toile): void;
  vie: readonly Vie[];
  /** Le soleil ou la lune : `x` en part de la demi-largeur, `y` en mètres au-dessus du bas de l'écran. */
  astre?: { x: number; y: number; r: number; couleur: string };
  /** Ce qui est peint sur le ciel, qui suit l'écran (aurore, flocons) : une image deux fois plus large que haute. */
  ecran?(g: CanvasRenderingContext2D, l: number, h: number, u: number): void;
}
