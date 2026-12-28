import { colline } from "@cdj/visuels/jouets/decor";
import { arche, cactus, caillou, mesa, sable, vautour } from "@cdj/visuels/jouets/motifs/canyon";
import type { ThemeJouet } from "./toile";

// Le CANYON : des mesas rayées, l'arche, les cactus, un vautour qui tourne.
export const THEME: ThemeJouet = {
  loin({ g, X, Y, s, u, l }) {
    for (const [x, w, t] of [[-26, 2.2, 2.6], [-14, 2, 3.1], [1, 1.7, 2.4], [15, 2.4, 3.5], [28, 2, 2.8]] as const) mesa(g, X(x), s, u * w, u * t, u, "#EC9C86", "#F7BCA0");
    g.fillStyle = "#EC9C86";
    g.fillRect(0, s + u * 0.5, l, Y(-16) - s);
  },
  milieu({ g, X, Y, s, u, l, h }) {
    mesa(g, X(-9), s, u * 1.6, u * 2.1, u, "#D6745F", "#EA9A7C");
    arche(g, X(10), s, u, "#D6745F");
    for (const [x, rx, ry] of [[-16, 3.4, 1], [4, 4.4, 0.8], [18, 3, 1.15]] as const) colline(g, X(x), s + u * 0.3, u * rx, u * ry, "#F4BC80", "#EDA45F");
    g.fillStyle = "#EDA45F";
    g.fillRect(0, Y(-1.6), l, h - Y(-1.6));
  },
  sol({ g, X, s, u, l, h }) {
    sable(g, l, h, s, u);
    cactus(g, X(-12), s, u, 1.05);
    cactus(g, X(9), s, u, 0.85);
    cactus(g, X(-6.6), s, u, 0.6);
    for (const [x, r] of [[-16, 0.22], [6, 0.17], [11, 0.26], [15, 0.2]] as const) caillou(g, X(x), s, u, r);
  },
  astre: { x: 0.44, y: 4.2, r: 2, couleur: "#FFEFB8" },
  vie: [
    {
      plan: "milieu", x: -6, y: 11, l: 1.8, h: 0.8,
      peindre: (g, u, L, H) => vautour(g, L / 2, H / 2, u * 0.8),
      bouger: (t) => ({ dx: Math.sin(t * 0.25) * 2.2, dy: Math.sin(t * 0.5) * 0.4 }),
    },
  ],
};
