// Lot TR4 — le décor doux du Col alpin (à la demande) : sapins ronds, chalets à grand toit, rochers gris arrondis, fleurs d'alpage, télésiège ; les sommets
// enneigés sont à l'horizon (`colHorizon`). Fin de matinée, air vif ; mêmes règles de pose que l'ancien (`col.ts`).
import { mix } from "../../meshKit";
import { buisson, rocheRonde, sapinRond, type STRATES_DOUCES } from "../douxFormes";
import { boite, pt, repereSol, tube, type Repere } from "../outils";
import { CAOUTCHOUC, METAL, METAL_SOMBRE } from "../piste";
import { bordDePiste } from "./bordDoux";
import { moduleDecor, panneauPub, versRoute } from "./commun";
import type { Builder } from "../../meshKit";

const SAPINS = [0x28603c, 0x35724a, 0x44804a] as const;
const ALPAGE = [0x5c9a44, 0x8cbc58] as const;
const FLEURS = [0xf6d848, 0xf8f4ea, 0x9a72d8] as const;
const ROC: typeof STRATES_DOUCES = [[0, 1.1, 0.88], [0.45, 1, 1], [0.8, 0.82, 1.14], [1, 0.4, 1.3]];
const BUTTE: typeof STRATES_DOUCES = [[0, 1.05, 0.86], [0.75, 0.94, 1], [1, 0.7, 1.16]];
const sapin = (rnd: () => number) => SAPINS[Math.floor(rnd() * SAPINS.length)]!;

/** Un chalet : pierre en bas, bois au-dessus, un grand toit débordant coiffé de neige. */
function chalet(g: Builder, r: Repere, w: number) {
  const d = w * 0.8;
  boite(g, r, -w, w, 0, 1.2, -d, d, 0xb4b0ac);
  boite(g, r, -w, w, 1.2, 3.4, -d, d, 0xa8703e);
  const toit = (s: number, h: number, a: number, c: number) => g.quad(pt(r, -w - 0.7, h, s * a), pt(r, w + 0.7, h, s * a), pt(r, w + 0.7, 5.6, 0), pt(r, -w - 0.7, 5.6, 0), c);
  for (const s of [-1, 1]) {
    toit(s, 3.3, d + 0.9, 0xeef2f8);
    g.tri(pt(r, s * w, 3.4, -d), pt(r, s * w, 3.4, d), pt(r, s * w, 5.4, 0), 0xc08a50);
  }
  for (const a of [-w * 0.5, w * 0.5]) boite(g, r, a - 0.45, a + 0.45, 1.9, 2.9, -d - 0.08, -d, 0x4a86c0);
  boite(g, r, -w, w, 1.3, 1.45, -d - 0.7, -d, 0xc89058);
}

/** Un bouquet de fleurs d'alpage. */
function fleurs(g: Builder, x: number, y: number, z: number, rnd: () => number) {
  const c = FLEURS[Math.floor(rnd() * FLEURS.length)]!;
  for (let i = 0; i < 4; i++) g.prism(x + (rnd() - 0.5) * 3, y, z + (rnd() - 0.5) * 3, 0.06, 0.28, 0.45, 4, c, c);
}

export const DECOR = moduleDecor({
  densite: [0.8, 0.85, 0.6, 0.2],
  recette(c, x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.45) {
      for (let i = 0; i < 1 + Math.floor(rnd() * 2); i++) sapinRond(c.decor, p.x + (rnd() - 0.5) * 7, y, p.z + (rnd() - 0.5) * 7, 7 + rnd() * 5, sapin(rnd), 5, 2);
    } else if (k < 0.6 && p.anneau === 2) chalet(c.decor, r, 2.8 + rnd() * 0.8);
    else if (k < 0.72 && p.anneau === 2) {
      // Pylône de télésiège, son câble et un siège.
      tube(c.decor, [p.x, y, p.z], [p.x, y + 12, p.z], 0.35, 6, METAL);
      boite(c.decor, r, -3, 3, 11.6, 12.1, -0.3, 0.3, METAL_SOMBRE);
      for (const s of [-2.8, 2.8]) tube(c.decor, pt(r, s, 11.6, -6), pt(r, s, 11.6, 6), 0.05, 3, CAOUTCHOUC);
      boite(c.decor, r, 2.2, 3.4, 9.2, 10, -0.3, 0.3, 0xd0485c);
    } else if (k < 0.82) rocheRonde(c.decor, r, 3 + rnd() * 3, 2.4 + rnd() * 2.4, 1.6 + rnd() * 2.2, mix(0x8a90a0, 0xa8aab4, rnd()), rnd, 10, ROC);
    else if (k < 0.93) {
      buisson(c.decor, p.x, y, p.z, 1 + rnd() * 0.5, 0.8, 7, ALPAGE[0], ALPAGE[1]);
      fleurs(c.decor, p.x + 1.6, y, p.z + 1, rnd);
    } else panneauPub(c, x, r, 2.2, 1.1, rnd);
  },
  // Des replats d'alpage qui montent sous la route : des sapins, parfois un chalet.
  plus(s, c, x, near) {
    bordDePiste(s, c, x, near, {
      demi: [4, 3.2],
      ecart: [2, 5],
      chance: 0.3,
      batir(r, haut, rnd) {
        const butte = Math.max(0.6, haut - 2);
        rocheRonde(c.decor, r, 7.2, 5.8, butte, mix(0x5c8a44, 0x74a250, rnd()), rnd, 8, BUTTE, 0.05);
        if (rnd() < 0.25) chalet(c.decor, { o: pt(r, 0, butte, 0), f: r.f, l: r.l }, 2.4);
        else for (let i = -1; i <= 1; i++) {
          const [px, , pz] = pt(r, i * 2.4 + (rnd() - 0.5), 0, (rnd() - 0.5) * 1.6);
          sapinRond(c.decor, px, r.o[1] + butte - 0.2, pz, 5.5 + rnd() * 4 - Math.abs(i), sapin(rnd), 5, 2);
        }
      },
    });
  },
  remplissage(g, _x, p, rnd) {
    if (rnd() < 0.8) sapinRond(g, p.x, p.y, p.z, 6 + rnd() * 6, sapin(rnd), 5, 2);
    else rocheRonde(g, repereSol(p.x, p.y, p.z, rnd() * 3), 2.5 + rnd() * 2, 2 + rnd() * 2, 1.4 + rnd() * 2, 0x9498a6, rnd, 8, ROC);
  },
  petits(g, p, rnd) {
    const k = rnd();
    if (k < 0.2) buisson(g, p.x, p.y, p.z, 0.8, 0.6, 6, ALPAGE[0], ALPAGE[1]);
    else if (k < 0.45) fleurs(g, p.x, p.y, p.z, rnd);
  },
});
