import { barriere, carcasse, cone, CROCHET, crochet, grue, immeuble, route } from "@cdj/visuels/jouets/motifs/chantier";
import type { ThemeJouet } from "./toile";

// Le CHANTIER : la ville au soleil couchant, la grue et son crochet qui balance, la route et ses cônes.
const GRUE = -10;
export const THEME: ThemeJouet = {
  loin({ g, X, Y, s, u, l }) {
    for (let i = 0, x = -u * 0.6; x < l + u; i++) {
      const w = u * (1.1 + ((i * 37) % 7) * 0.09);
      immeuble(g, x, s, w, u * (1.5 + ((i * 53) % 9) * 0.19), u, "#F6D3A0", "#FBE3BE");
      x += w + u * 0.12;
    }
    g.fillStyle = "#F6D3A0";
    g.fillRect(0, s + u * 0.5, l, Y(-16) - s);
    for (const [x, w, t] of [[-17, 1.5, 1.5], [7, 1.3, 1.9], [14, 1.6, 1.4]] as const) immeuble(g, X(x), s, u * w, u * t, u, "#EBB87A", "#F8D9A6");
  },
  milieu({ g, X, Y, s, u, l, h }) {
    carcasse(g, X(8), s, u);
    grue(g, X(GRUE), s, u);
    g.fillStyle = "#B9B2C4";
    g.fillRect(0, Y(-1.8), l, h - Y(-1.8));
  },
  sol({ g, X, s, u, l, h }) {
    route(g, l, h, s, u);
    cone(g, X(-14), s, u, 1);
    cone(g, X(13), s, u, 0.9);
    cone(g, X(6.4), s, u, 0.7);
    barriere(g, X(-8.6), s, u);
  },
  astre: { x: 0.6, y: 10.5, r: 1.2, couleur: "#FFF3C4" },
  vie: [
    {
      // Le crochet : il pend de la flèche et balance doucement autour de son point d'attache.
      plan: "milieu", x: GRUE + CROCHET.dx * 2, y: CROCHET.dy * 2, l: 2, h: 5,
      peindre: (g, u, L, H) => crochet(g, L / 2, H / 2, u),
      bouger: (t) => ({ angle: Math.sin(t * 0.9) * 0.05 }),
    },
  ],
};
