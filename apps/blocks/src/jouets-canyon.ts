import { colline, soleil, degrade } from "@cdj/visuels/jouets/decor";
import { arche, cactus, caillou, mesa, sable } from "@cdj/visuels/jouets/motifs/canyon";
import type { FondJouet } from "./jouets-ciel";

// Le CANYON : le soleil bas, les mesas rayées, l'arche, les cactus.
export const FOND: FondJouet = {
  nuage: ["#FFE3D3", "#F2A99A"],
  peindre(g, l, h, s, u) {
    degrade(g, 0, 0, l, s + 1, "#D06C8C", "#F59C80", "#FFD9A0");
    soleil(g, l * 0.72, s - u * 1.55, u * 1.05, "#FFEFB8", "#FFE59A");
    for (const [x, w, t] of [[0.1, 2, 3.1], [0.52, 1.7, 2.4], [0.93, 2.4, 3.5]] as const) mesa(g, l * x, s, u * w, u * t, u, "#EC9C86", "#F7BCA0");
    mesa(g, l * 0.26, s, u * 1.6, u * 2.1, u, "#D6745F", "#EA9A7C");
    arche(g, l * 0.84, s, u, "#D6745F");
    for (const [x, y, rx, ry, c] of [[0.05, 0.3, 3.4, 1, "#F0AE6C"], [0.62, 0.3, 4.4, 0.8, "#F0AE6C"], [0.99, 0.4, 3, 1.15, "#EDA45F"]] as const) colline(g, l * x, s + u * y, u * rx, u * ry, "#F4BC80", c);
    sable(g, l, h, s, u);
    cactus(g, l * 0.15, s, u, 1.05);
    cactus(g, l * 0.9, s, u, 0.85);
    for (const [x, r] of [[0.06, 0.22], [0.78, 0.26], [0.97, 0.2]] as const) caillou(g, l * x, s, u, r);
  },
};
