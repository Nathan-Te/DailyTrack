import { colline, montagne, degrade } from "@cdj/visuels/jouets/decor";
import { aurore, flocons, glacon, igloo, manchot, mer } from "@cdj/visuels/jouets/motifs/banquise";
import type { FondJouet } from "./jouets-ciel";

// La BANQUISE : l'aurore, les montagnes de glace, la mer, l'igloo et deux manchots.
export const FOND: FondJouet = {
  nuage: ["#FFFFFF", "#D3E9F8"],
  peindre(g, l, h, s, u) {
    degrade(g, 0, 0, l, s + 1, "#6DB6EE", "#B7E2FB", "#EEFAFF");
    aurore(g, -u, l + u, s, u);
    for (const [x, w, t, c] of [[0.08, 3, 2.7, "#BFE2F6"], [0.4, 2.6, 1.9, "#C8E7F8"], [0.72, 3.2, 3, "#BFE2F6"], [0.99, 2.6, 2.1, "#C8E7F8"], [0.24, 1.9, 1.5, "#A9D5F0"]] as const) montagne(g, l * x, s + u * 0.2, u * w, u * t, u, c);
    colline(g, l * 0.1, s + u * 0.12, u * 2.6, u * 0.62, "#F4FBFF", "#E3F2FC");
    colline(g, l * 0.93, s + u * 0.12, u * 2.9, u * 0.72, "#F4FBFF", "#E3F2FC");
    mer(g, l, h, s, u);
    glacon(g, l * 0.13, s, u * 2.4, u);
    glacon(g, l * 0.9, s, u * 2.1, u);
    glacon(g, l * 0.36, s, u * 0.9, u, 0.6);
    igloo(g, l * 0.9, s, u);
    manchot(g, l * 0.1, s + u * 0.2, u, 1);
    manchot(g, l * 0.1 + u * 0.62, s + u * 0.2, u, 0.72, -1);
    flocons(g, l, s, u, 60);
  },
};
