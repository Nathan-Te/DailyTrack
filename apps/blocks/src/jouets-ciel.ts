// Ce qu'un thème de décor « jouet » de Blocks fournit (`jouets.ts`) : une image peinte une fois par taille d'écran, et les couleurs des nuages qui passent.
export interface FondJouet {
  nuage: readonly [string, string];
  /** `l` × `h` : la planche ; `s` : la ligne du sol (ou de l'eau) ; `u` : la taille de référence des formes. */
  peindre(g: CanvasRenderingContext2D, l: number, h: number, s: number, u: number): void;
}
