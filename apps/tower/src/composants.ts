import type { PieceKind } from "@cdj/tower-sim";
import { el, svg } from "@cdj/ui";
import { paletteCourante } from "./palette";

// Les petits morceaux d'interface propres à Tower (lot T1), tous construits par `el` / `svg` (jamais `innerHTML`) : les cœurs des vies, l'aperçu de la pièce suivante, la petite tour de
// pièces à yeux, l'action forte (lot UI4-T : le bouton commun de la variante douce).

const COEUR_PLEIN = "M8 13 1.6 6.6a3.6 3.6 0 0 1 5.1-5.1L8 2.8l1.3-1.3a3.6 3.6 0 0 1 5.1 5.1z";
const COEUR_VIDE = "M8 12.5 1.9 6.4a3.3 3.3 0 0 1 4.7-4.7L8 3.1l1.4-1.4a3.3 3.3 0 0 1 4.7 4.7z";

/** Les vies en cœurs : un plein par vie restante, un contour par vie perdue. Le groupe porte le nom lu (`ariaLabel`), les cœurs sont décoratifs. */
export function coeurs(total: number, restantes: number, ariaLabel: string): HTMLElement {
  const g = el("span", { classe: "coeurs", attrs: { role: "img", "aria-label": ariaLabel } });
  majCoeurs(g, total, restantes);
  return g;
}

export function majCoeurs(g: HTMLElement, total: number, restantes: number): void {
  const faits = g.children.length;
  if (faits === total) {
    [...g.children].forEach((c, i) => c.classList.toggle("coeur--vide", i >= restantes));
    return;
  }
  g.replaceChildren(
    ...Array.from({ length: total }, (_, i) =>
      svg("svg", { classe: ["coeur", i >= restantes && "coeur--vide"], attrs: { "aria-hidden": "true", viewBox: "0 0 16 14", width: 15, height: 14 } }, svg("path", { attrs: { d: i >= restantes ? COEUR_VIDE : COEUR_PLEIN } })),
    ),
  );
}

/** La petite pile de pièces « jouets » (lot UI4-T : coins ronds, sans contour d'encre, des yeux), décorative : la tour de l'accueil et de l'arrivée, aux couleurs du thème du jour. */
export function petiteTour(taille = 92): SVGSVGElement {
  const piece = (kind: PieceKind, d: string) => svg("path", { attrs: { d, fill: paletteCourante().pieces[kind], stroke: paletteCourante().pieces[kind] }, classe: "tour-piece" });
  const oeil = (cx: number, cy: number) => [svg("circle", { classe: "oeil", attrs: { cx, cy, r: 5.5 } }), svg("circle", { classe: "oeil-pupille", attrs: { cx: cx + 1, cy: cy + 1, r: 2.8 } })];
  return svg(
    "svg",
    { classe: "petite-tour", attrs: { viewBox: "0 0 118 108", width: taille, height: taille, "aria-hidden": "true" } },
    svg("rect", { classe: "tour-sol", attrs: { x: 4, y: 97, width: 110, height: 9, rx: 4.5 } }),
    piece("J", "M17 77h82v17H17z"),
    piece("O", "M23 55h34v16H23z"),
    piece("L", "M63 71V55h20V33h14v38z"),
    piece("T", "M31 49V33h20V11h14v22h-2v16z"),
    ...oeil(33, 62),
    ...oeil(47, 62),
    ...oeil(51, 85),
    ...oeil(65, 85),
  );
}

/** L'action forte d'un écran (« Reprendre », « Rejouer ») : le bouton commun en relief, à la menthe de Tower. */
export function boutonJouer(texte: string, onClick: () => void, id?: string): HTMLButtonElement {
  const b = el("button", { classe: "dj-bouton dj-bouton--marque", attrs: { type: "button", id }, texte });
  b.addEventListener("click", onClick);
  return b;
}
