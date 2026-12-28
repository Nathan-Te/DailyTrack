import { colline, degrade, phare, soleil, trait } from "@cdj/visuels/jouets/decor";
import type { FondJouet } from "./jouets-ciel";

// Le PORT et la NUIT : la même baie et son phare ; le jour un soleil bas, la nuit les étoiles et la lune.
const baie = (nuit: boolean): FondJouet => {
  const c = (jour: string, soir: string): string => (nuit ? soir : jour);
  return {
    nuage: [c("#FFFFFF", "#5A6FA8"), c("#CFE3F5", "#384A7A")],
    peindre(g, l, h, s, u) {
      degrade(g, 0, 0, l, s + 1, c("#47ACF8", "#131F45"), c("#D3EFFB", "#41548C"));
      if (nuit) {
        g.fillStyle = "#FFF6E0";
        for (let i = 0; i < 60; i++) {
          g.globalAlpha = 0.3 + ((i * 7) % 10) / 16;
          g.beginPath();
          g.arc((((i * 397) % 1021) / 1021) * l, (((i * 631) % 1013) / 1013) * s * 0.85, 0.6 + (i % 3) * 0.5, 0, 2 * Math.PI);
          g.fill();
        }
        g.globalAlpha = 1;
        soleil(g, l * 0.85, h * 0.07, 17, "#F7EDC8");
      } else soleil(g, l * 0.82, s - u * 2.6, u * 0.42, "#FFE9A8");
      colline(g, l * 0.12, s, u * 2.6, u * 1.05, c("#A6DCD2", "#34508A"), c("#9AD6CF", "#2C4579"));
      colline(g, l * 0.86, s, u * 3.4, u * 1.25, c("#93DDB6", "#2A4274"), c("#78BF9C", "#223763"));
      degrade(g, 0, s, l, h - s, c("#5FA9CC", "#1B2F5C"), c("#3C7FA6", "#0D1834"));
      phare(g, l * 0.09, s + u * 0.06, u * 1.3);
      colline(g, l * 0.09, s + u * 0.07, u * 0.7, u * 0.22, c("#A2EC90", "#24395F"), c("#86CE86", "#1B2C4C"));
      for (const [x, y, k] of [[0.22, 0.2, 0.06], [0.55, 0.45, 0.09], [0.8, 0.22, 0.05], [0.36, 0.7, 0.07]] as const) trait(g, [[l * x, s + u * y * 1.6], [l * (x + k), s + u * y * 1.6]], 2, "#FFFFFF4D");
    },
  };
};
export const PORT = baie(false);
export const NUIT = baie(true);
