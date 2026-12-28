import { ciel, etoiles, px, ty, voile } from "./commun";
import { BAS, facettes, type Dessin } from "./dessin";
import type { Ligne } from "./lignes";

// Lot DA6 — le fond de la Glace : nuit polaire étoilée, aurore en rubans, deux chaînes à facettes avec leur neige, lisière de sapins, lac gelé et ses fêlures, neige qui tombe.

const CIEL = [0x040b18, 0x06172b, 0x051825] as const;
const AURORE = [0x124540, 0x213f62, 0x42346c] as const;
const LOIN = [0x0b2037, 0x0b1e35, 0x1a3f60] as const;
const PRES = [0x0b2037, 0x0b1e35, 0x143350] as const;
const NEIGE_LOIN = [0x234055, 0x20405a] as const;
const NEIGE_PRES = [0x214059, 0x1a3f60] as const;
const SAPIN = [0x0b1e33, 0x12304a] as const;
const LAC = [0x092133, 0x0a2136, 0x081a2e] as const;
const REFLET = [0x184159, 0x194254, 0x18415b] as const;
const BRUME = 0x1f4152;
const FLOCON = 0x323f45;
const ETOILE = 0x393e45;

/** Une montagne : sa face, son côté sombre, une arête éclairée et sa neige. */
function pic(d: Dessin, x: number, y: number, w: number, h: number, c: readonly [number, number, number], neige: readonly [number, number]): void {
  const p = (u: number, v: number): [number, number] => [x + u * w, y + v * h];
  const s = p(0.04, 1);
  d.poly([s, p(-0.5, 0), p(0.5, 0)], c[0]);
  d.poly([s, p(0.5, 0), p(0.14, 0), p(0.1, 0.45)], c[1]);
  d.poly([s, p(-0.16, 0.52), p(-0.06, 0.3), p(-0.24, 0)], c[2]);
  d.poly([s, p(-0.13, 0.68), p(-0.07, 0.62), p(-0.03, 0.72)], neige[0]);
  d.poly([s, p(-0.03, 0.72), p(0.03, 0.6), p(0.08, 0.7), p(0.15, 0.73)], neige[0]);
  d.poly([s, p(0.04, 0.63), p(0.08, 0.7), p(0.15, 0.73)], neige[1]);
}

function sapin(d: Dessin, x: number, y: number, h: number): void {
  for (let i = 0; i < 4; i++) {
    const haut = y + h - i * h * 0.21;
    const bas = haut - h * 0.34;
    const w = h * (0.13 + i * 0.065);
    d.poly([[x, haut], [x - w, bas], [x + w, bas]], SAPIN[0]);
    d.poly([[x, haut], [x + w * 0.25, bas], [x + w, bas]], SAPIN[1]);
  }
}

export const GLACE: Ligne = {
  couleurs: {
    ciel: CIEL,
    corps: [LOIN[0], LOIN[1], PRES[0], PRES[1], SAPIN[0], ...LAC],
    accents: [...AURORE, LOIN[2], PRES[2], ...NEIGE_LOIN, ...NEIGE_PRES, SAPIN[1], ...REFLET, BRUME, FLOCON, ETOILE],
  },
  lisere: [0x5fa8c8, 0.35],
  sol: [0x73c8e8, 0.24, 1.3],
  terrain: "glace",
  plans: [
    {
      fx: 0, fy: 0, horizon: 0, leger: true,
      fixe(d, r) {
        ciel(d, [[9, CIEL[0]], [ty(336), CIEL[1]], [ty(560), CIEL[2]]]);
        etoiles(d, r, 120, 1, ETOILE);
      },
      mobile(d) {
        // L'aurore : des rubans pleins en bas, qui s'éteignent vers le haut ; ils ondulent sur place, lentement.
        for (const [y, a, c, o, phase] of [[120, 46, AURORE[0], 0.9, 0], [178, 38, AURORE[1], 0.75, 1.7], [92, 30, AURORE[2], 0.65, 3.1]] as const) {
          d.mouvement = [0, 0.9, 0.18, phase / 5];
          let avant: number[] = [];
          for (let u = -200; u <= 1480; u += 40) {
            const v = y + Math.sin(u / 170 + phase) * a + Math.sin(u / 67 + phase * 2) * a * 0.25;
            const h = 92 + Math.sin(u / 90 + phase) * 34;
            const k = o * (0.7 + 0.3 * Math.sin(u / 120 + phase));
            const x = px(u, 0)[0];
            const ici = [d.sommet(x, ty(v - h), c, 0), d.sommet(x, ty(v - h * 0.2), c, k), d.sommet(x, ty(v + 30), c, 0)];
            for (let i = 0; i < avant.length - 1; i++) {
              d.triangle(avant[i]!, ici[i]!, ici[i + 1]!);
              d.triangle(avant[i]!, ici[i + 1]!, avant[i + 1]!);
            }
            avant = ici;
          }
        }
      },
    },
    {
      fx: 0.08, fy: 0.05, horizon: 0, leger: true,
      fixe(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 5 + r() * 2.5) pic(d, x, ty(470), 8 + r() * 2.8, 5 + r() * 2.5, LOIN, NEIGE_LOIN);
        d.rect(x0, -BAS, x1, ty(470), LOIN[0]);
        voile(d, ty(430), 1.75, BRUME, 0.34, x0, x1);
      },
    },
    {
      fx: 0.18, fy: 0.09, horizon: 0,
      fixe(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 4.5 + r() * 2.6) pic(d, x, ty(530), 7.5 + r() * 1.7, 3.2 + r() * 1.6, PRES, NEIGE_PRES);
        d.rect(x0, -BAS, x1, ty(528), PRES[1]);
        for (let x = x0; x < x1; x += 0.7 + r() * 0.6) sapin(d, x, ty(520 + r() * 14), 1.1 + r() * 1.1);
        voile(d, ty(512), 1.15, BRUME, 0.3, x0, x1);
      },
    },
    {
      fx: 0.3, fy: 0.14, horizon: 0.4,
      fixe(d, r, x0, x1) {
        const rive = ty(524);
        for (const [a, b, c, e] of [[rive, rive - 1.4, LAC[0], LAC[1]], [rive - 1.4, -BAS, LAC[1], LAC[2]]] as const) {
          const q = [d.sommet(x0, a, c), d.sommet(x1, a, c), d.sommet(x1, b, e), d.sommet(x0, b, e)];
          d.triangle(q[0]!, q[1]!, q[2]!);
          d.triangle(q[0]!, q[2]!, q[3]!);
        }
        // Les reflets, les fêlures, les petites arêtes de glace.
        for (let x = x0; x < x1; x += 0.6 + r() * 1.6) {
          const y = rive - 0.15 - r() ** 1.5 * 4.2;
          d.rect(x, y, x + 1 + r() * 3.7, y + 0.04, REFLET[0], 0.55);
        }
        for (let x = x0; x < x1; x += 7 + r() * 8) {
          const y = rive - 0.6 - r() * 2.6;
          d.ligne([[x, y], [x + 0.95, y - 0.4], [x + 1.75, y - 0.3]], 0.035, REFLET[1], 0.75);
          d.ligne([[x + 0.95, y - 0.4], [x + 0.75, y - 0.85], [x + 1.3, y - 1.25]], 0.035, REFLET[1], 0.75);
          d.ligne([[x, y], [x - 0.85, y - 0.25]], 0.035, REFLET[1], 0.75);
        }
        for (let x = x0; x < x1; x += 2.6 + r() * 2.2) {
          const [y, s] = [rive - 0.5 - r() * 0.45, 0.7 + r() * 0.6];
          d.poly([[x - 0.6 * s, y], [x - 0.25 * s, y + 0.65 * s], [x + 0.05 * s, y + 0.25 * s], [x + 0.35 * s, y + 0.85 * s], [x + 0.7 * s, y]], LAC[0]);
          d.poly([[x + 0.35 * s, y + 0.85 * s], [x + 0.7 * s, y], [x + 0.25 * s, y]], REFLET[2]);
        }
      },
      mobile(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 0.2 + r() * 0.25) {
          // Un « balancement » vertical négatif fait tomber le flocon (shader de `course-decors.ts`).
          d.mouvement = [0, 0.8 + r() * 0.5, -(0.35 + r() * 0.45), r()];
          d.poly(facettes(x, -3 + r() * 8, 0.035 + r() * 0.035, 6), FLOCON, 0.6 + r() * 0.4);
        }
      },
    },
  ],
};

