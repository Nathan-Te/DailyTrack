import { colline, montagne } from "@cdj/visuels/jouets/decor";
import { aurore, flocons, glacon, igloo, manchot, mer } from "@cdj/visuels/jouets/motifs/banquise";
import type { ThemeJouet } from "./toile";

// La BANQUISE : l'aurore, des montagnes de glace, l'igloo, deux manchots sur leur glaçon, la neige en suspension.
export const THEME: ThemeJouet = {
  loin({ g, X, Y, s, u, l }) {
    for (const [x, w, t, c] of [[-28, 2.8, 2.2, "#C8E7F8"], [-15, 3, 2.7, "#BFE2F6"], [-4, 2.6, 1.9, "#C8E7F8"], [8, 3.2, 3, "#BFE2F6"], [18, 2.6, 2.1, "#C8E7F8"], [29, 3, 2.6, "#BFE2F6"]] as const) montagne(g, X(x), s + u * 0.2, u * w, u * t, u, c);
    g.fillStyle = "#BFE2F6";
    g.fillRect(0, s + u * 0.15, l, Y(-16) - s);
  },
  milieu({ g, X, Y, s, u, l, h }) {
    montagne(g, X(-10), s + u * 0.2, u * 1.9, u * 1.5, u, "#A9D5F0");
    montagne(g, X(13), s + u * 0.2, u * 1.8, u * 1.4, u, "#A9D5F0");
    for (const [x, rx, ry] of [[-15, 2.6, 0.62], [14, 2.9, 0.72]] as const) colline(g, X(x), s + u * 0.12, u * rx, u * ry, "#F4FBFF", "#E3F2FC");
    g.fillStyle = "#8CC6E8";
    g.fillRect(0, Y(-1.6), l, h - Y(-1.6));
  },
  sol({ g, X, s, u, l, h }) {
    mer(g, l, h, s, u);
    glacon(g, X(-8.5), s, u * 2.4, u);
    glacon(g, X(11), s, u * 2.1, u);
    glacon(g, X(-4.6), s, u * 0.9, u, 0.6);
    glacon(g, X(6), s, u * 0.7, u, 0.75);
    igloo(g, X(11), s, u);
  },
  ecran(g, l, h, u) {
    aurore(g, 0, l, h, u);
    flocons(g, l, h, u, 90);
  },
  vie: [
    {
      // Les manchots se dandinent sur leur glaçon.
      plan: "sol", x: -8.6, y: 0.62, l: 2.6, h: 2.2,
      peindre(g, u, L, H) {
        manchot(g, L * 0.36, H * 0.9, u, 1);
        manchot(g, L * 0.36 + u * 0.62, H * 0.9, u, 0.72, -1);
      },
      bouger: (t) => ({ angle: Math.sin(t * 1.6) * 0.025 }),
    },
  ],
};
