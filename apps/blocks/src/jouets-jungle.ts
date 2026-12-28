import { arbre, colline, soleil, degrade } from "@cdj/visuels/jouets/decor";
import { buisson, cascade, fleur, liane, rive, temple, toucan } from "@cdj/visuels/jouets/motifs/jungle";
import type { FondJouet } from "./jouets-ciel";

// La JUNGLE : la forêt ronde, la cascade, le temple à degrés, la rivière, le toucan et les lianes.
export const FOND: FondJouet = {
  nuage: ["#FFFFFF", "#D5F0DC"],
  peindre(g, l, h, s, u) {
    degrade(g, 0, 0, l, s + 1, "#46BFC4", "#9FE3C4", "#EDF7C2");
    soleil(g, l * 0.3, s - u * 5.2, u * 0.6, "#FFF9D2");
    for (let i = 0, x = -u * 0.4; x < l + u; i++) {
      arbre(g, x, s, u, 1.05 + (i % 5) * 0.1, "#A5DDB4", "#A9CFA6");
      x += u * 1.5;
    }
    cascade(g, l * 0.8, s, u);
    temple(g, l * 0.17, s, u);
    arbre(g, l * 0.97, s, u, 1.35, "#5CBF7C", "#A98463");
    arbre(g, l * 0.36, s, u, 0.95, "#6CC98A", "#A98463");
    arbre(g, -u * 0.1, s, u, 1.3, "#5CBF7C", "#A98463");
    rive(g, l, h, s, u);
    colline(g, l * 0.08, s + u * 0.16, u * 2.4, u * 0.4, "#83D682", "#6CC777");
    colline(g, l * 0.95, s + u * 0.16, u * 2.2, u * 0.46, "#83D682", "#6CC777");
    for (const [x, r] of [[0.04, 0.34], [0.1, 0.26], [0.27, 0.24], [0.72, 0.26], [0.9, 0.34]] as const) buisson(g, l * x, s, u, r);
    for (const [x, c] of [[0.06, "#FF8FB4"], [0.28, "#FFFFFF"], [0.88, "#C79BFF"]] as const) fleur(g, l * x, s, u, c);
    liane(g, l * 0.05, 0, u * 2.1, u);
    liane(g, l * 0.94, 0, u * 2.7, u);
    // Sous le bandeau d'aide en portrait, à droite du plateau en paysage : jamais caché.
    toucan(g, l * (l < h ? 0.45 : 0.93), s - u * (l < h ? 1.4 : 2.4), u);
  },
};
