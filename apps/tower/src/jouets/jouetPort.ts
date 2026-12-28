import { colline, degrade, galet, pave, phare, trait } from "@cdj/visuels/jouets/decor";
import type { ThemeJouet } from "./toile";

// Le PORT : collines rondes, l'îlot du phare, la mer, un voilier qui se balance.
export const THEME: ThemeJouet = {
  loin({ g, X, Y, l, u }) {
    const m = u / 2;
    for (const [x, rx, ry] of [[-30, 11, 6.5], [1, 14, 7], [30, 12, 5.5]] as const) colline(g, X(x), Y(-0.6), rx * m, ry * m, "#A6DCD2", "#9AD6CF");
    for (const [x, rx, ry] of [[-13, 10, 4.2], [20, 9, 3.6]] as const) colline(g, X(x), Y(-0.9), rx * m, ry * m, "#93DDB6", "#78BF9C");
    degrade(g, 0, Y(-0.7), l, Y(-16) - Y(-0.7), "#5FA9CC", "#2F6F96");
  },
  milieu({ g, X, Y, u }) {
    const m = u / 2;
    phare(g, X(-8.4), Y(-0.7), 6.4 * m);
    colline(g, X(-8.4), Y(-0.7), 4 * m, 1.4 * m, "#A2EC90", "#86CE86");
    colline(g, X(14.5), Y(-0.9), 6.5 * m, 3.4 * m, "#A2EC90", "#86CE86");
  },
  sol({ g, l, h, s, u }) {
    degrade(g, 0, s, l, h - s, "#4C93B8", "#2F6F96");
    for (let i = 0; i * u * 2.6 < l; i++) {
      const x = i * u * 2.6 + u * 0.4;
      const y = s + u * (0.32 + ((i * 5) % 4) * 0.22);
      trait(g, [[x, y], [x + u * (0.6 + (i % 3) * 0.2), y]], u * 0.05, "#FFFFFF47");
    }
  },
  astre: { x: 0.62, y: 14, r: 1.3, couleur: "#FFE9A8" },
  vie: [
    {
      // Un voilier, au large.
      plan: "sol", x: 8.6, y: 0.75, l: 2.2, h: 2.2,
      peindre(g, u) {
        galet(g, [[u * 0.54, u * 0.08], [u * 0.54, u * 0.78], [u * 0.12, u * 0.78]], "#FFF7EA", u * 0.06);
        galet(g, [[u * 0.66, u * 0.25], [u * 0.66, u * 0.78], [u * 0.98, u * 0.78]], "#FFD95A", u * 0.06);
        pave(g, u * 0.08, u * 0.84, u * 0.94, u * 0.2, u * 0.1, "#E8703A");
      },
      bouger: (t) => ({ dy: Math.sin(t * 1.1) * 0.07, angle: Math.sin(t * 0.7) * 0.035 }),
    },
  ],
};
