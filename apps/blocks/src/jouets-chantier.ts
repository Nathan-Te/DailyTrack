import { degrade, soleil } from "@cdj/visuels/jouets/decor";
import { barriere, carcasse, cone, CROCHET, crochet, grue, immeuble, route } from "@cdj/visuels/jouets/motifs/chantier";
import type { FondJouet } from "./jouets-ciel";

// Le CHANTIER : la ville au couchant, la grue, l'immeuble en construction, la route et ses cônes.
export const FOND: FondJouet = {
  nuage: ["#FFFFFF", "#FBE3C4"],
  peindre(g, l, h, s, u) {
    degrade(g, 0, 0, l, s + 1, "#F9B96A", "#FFDFA8", "#FFF1D6");
    soleil(g, l * 0.8, s - u * 4.4, u * 0.62, "#FFF3C4");
    for (let i = 0, x = -u * 0.6; x < l + u; i++) {
      const w = u * (1.1 + ((i * 37) % 7) * 0.09);
      immeuble(g, x, s, w, u * (1.5 + ((i * 53) % 9) * 0.19), u, "#F6D3A0", "#FBE3BE");
      x += w + u * 0.12;
    }
    for (const [x, w, t] of [[0.02, 1.5, 1.5], [0.7, 1.3, 1.9], [0.9, 1.6, 1.4]] as const) immeuble(g, l * x, s, u * w, u * t, u, "#EBB87A", "#F8D9A6");
    carcasse(g, l * 0.76 - u * 0.2, s, u);
    grue(g, l * 0.2, s, u);
    crochet(g, l * 0.2 + u * CROCHET.dx, s - u * CROCHET.dy, u);
    route(g, l, h, s, u);
    cone(g, l * 0.07, s, u, 1);
    cone(g, l * 0.95, s, u, 0.9);
    barriere(g, l * 0.3, s, u);
  },
};
