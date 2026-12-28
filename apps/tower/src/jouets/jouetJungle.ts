import { arbre } from "@cdj/visuels/jouets/decor";
import { buisson, cascade, filets, FILETS, fleur, liane, rive, temple, toucan } from "@cdj/visuels/jouets/motifs/jungle";
import type { ThemeJouet } from "./toile";

// La JUNGLE : la forêt ronde, le temple à degrés, la cascade qui coule, le toucan, les lianes au bord de l'écran.
const CHUTE = 9;
export const THEME: ThemeJouet = {
  loin({ g, Y, s, u, l }) {
    for (let i = 0, x = -u * 0.4; x < l + u; i++) {
      arbre(g, x, s, u, 1.05 + ((i * 31) % 5) * 0.1, "#A5DDB4", "#A9CFA6");
      x += u * 1.5;
    }
    g.fillStyle = "#93D3A6";
    g.fillRect(0, s + u * 0.2, l, Y(-16) - s);
  },
  milieu({ g, X, Y, s, u, l, h }) {
    cascade(g, X(CHUTE), s, u);
    temple(g, X(-10), s, u);
    arbre(g, X(16), s, u, 1.35, "#5CBF7C", "#A98463");
    arbre(g, X(-6.2), s, u, 0.95, "#6CC98A", "#A98463");
    arbre(g, X(-17), s, u, 1.3, "#5CBF7C", "#A98463");
    g.fillStyle = "#62BD79";
    g.fillRect(0, Y(-1.6), l, h - Y(-1.6));
  },
  sol({ g, X, s, u, l, h }) {
    rive(g, l, h, s, u);
    for (const [x, r] of [[-15, 0.34], [-13, 0.26], [-8, 0.24], [8, 0.26], [13.5, 0.34], [16, 0.3]] as const) buisson(g, X(x), s, u, r);
    for (const [x, c] of [[-14, "#FF8FB4"], [-7, "#FFFFFF"], [12, "#C79BFF"], [15, "#FF8FB4"]] as const) fleur(g, X(x), s, u, c);
  },
  astre: { x: -0.4, y: 12, r: 1.2, couleur: "#FFF9D2" },
  vie: [
    {
      // L'eau qui coule : une période d'image qui défile.
      plan: "milieu", x: CHUTE + (FILETS.x + FILETS.l / 2) * 2, y: (FILETS.haut + FILETS.bas), l: FILETS.l * 2, h: (FILETS.haut - FILETS.bas) * 2,
      peindre: (g, _u, L, H) => filets(g, L, H),
      bouger: (t) => ({ defile: t * 0.35 }),
    },
    {
      plan: "milieu", x: -5.4, y: 4.7, l: 2, h: 2,
      peindre: (g, u, L, H) => toucan(g, L * 0.45, H * 0.62, u),
      bouger: (t) => ({ angle: Math.sin(t * 1.3) * 0.04, dy: Math.sin(t * 0.8) * 0.04 }),
    },
    { plan: "ecran", x: -1, y: 3, l: 1.4, h: 6, peindre: (g, u, L) => liane(g, L / 2, 0, u * 2.6, u) },
    { plan: "ecran", x: 1, y: 3.6, l: 1.4, h: 7.2, peindre: (g, u, L) => liane(g, L / 2, 0, u * 3.2, u) },
  ],
};
