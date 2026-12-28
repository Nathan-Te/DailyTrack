import { colline, degrade, phare, trait, galet, pave } from "@cdj/visuels/jouets/decor";
import type { ThemeJouet } from "./toile";

// La NUIT : la même baie, le phare allumé, la lune et son halo, un bateau et son feu.
export const THEME: ThemeJouet = {
  loin({ g, X, Y, l, u }) {
    const m = u / 2;
    for (const [x, rx, ry] of [[-30, 11, 6.5], [1, 14, 7], [30, 12, 5.5]] as const) colline(g, X(x), Y(-0.6), rx * m, ry * m, "#34508A", "#2C4579");
    for (const [x, rx, ry] of [[-13, 10, 4.2], [20, 9, 3.6]] as const) colline(g, X(x), Y(-0.9), rx * m, ry * m, "#2A4274", "#223763");
    degrade(g, 0, Y(-0.7), l, Y(-16) - Y(-0.7), "#22386A", "#0D1834");
  },
  milieu({ g, X, Y, u }) {
    const m = u / 2;
    phare(g, X(-8.4), Y(-0.7), 6.4 * m);
    const lueur = g.createRadialGradient(X(-8.4), Y(4.6), 2, X(-8.4), Y(4.6), 2.2 * m);
    lueur.addColorStop(0, "rgba(255,226,122,0.55)");
    lueur.addColorStop(1, "rgba(255,226,122,0)");
    g.fillStyle = lueur;
    g.fillRect(X(-10.9), Y(7), 5 * m, 5 * m);
    colline(g, X(-8.4), Y(-0.7), 4 * m, 1.4 * m, "#24395F", "#1B2C4C");
    colline(g, X(14.5), Y(-0.9), 6.5 * m, 3.4 * m, "#24395F", "#1B2C4C");
  },
  sol({ g, l, h, s, u }) {
    degrade(g, 0, s, l, h - s, "#1B2F5C", "#0D1834");
    for (let i = 0; i * u * 2.6 < l; i++) {
      const x = i * u * 2.6 + u * 0.4;
      const y = s + u * (0.32 + ((i * 5) % 4) * 0.22);
      trait(g, [[x, y], [x + u * (0.6 + (i % 3) * 0.2), y]], u * 0.05, "#FFFFFF30");
    }
  },
  astre: { x: 0.6, y: 13.5, r: 1.2, couleur: "#F7EDC8" },
  vie: [
    {
      plan: "sol", x: 8.6, y: 0.75, l: 2.2, h: 2.2,
      peindre(g, u) {
        galet(g, [[u * 0.54, u * 0.08], [u * 0.54, u * 0.78], [u * 0.12, u * 0.78]], "#7D8FC0", u * 0.06);
        pave(g, u * 0.08, u * 0.84, u * 0.94, u * 0.2, u * 0.1, "#3D5288");
        pave(g, u * 0.62, u * 0.68, u * 0.14, u * 0.14, u * 0.07, "#FFE27A");
      },
      bouger: (t) => ({ dy: Math.sin(t * 1.1) * 0.07, angle: Math.sin(t * 0.7) * 0.035 }),
    },
  ],
};
