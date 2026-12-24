// Lot TR3 — le décor doux du Rallye (palette « desert », à la demande) : une forêt de sapins aux étages arrondis et de feuillus, des rochers moussus ronds, des
// piles de grumes, l'assistance sous son auvent. Lumière basse ; mêmes règles de pose que l'ancien (`rallye.ts`).
import { mix, type Box } from "../../meshKit";
import { arbreBoule, buisson, rocheRonde, sapinRond, touffe, type STRATES_DOUCES } from "../douxFormes";
import { boite, pt, repereSol, tube } from "../outils";
import { METAL } from "../piste";
import { bordDePiste } from "./bordDoux";
import { camionnette, moduleDecor, pneus, versRoute } from "./commun";

const SAPINS = [0x2f6040, 0x3f7444, 0x527c3c] as const;
const FEUILLUS = [0x6a8a34, 0xa8ac48] as const;
const BOIS = 0x8a5c38;
/** Un rocher moussu : la pierre, puis la mousse sur le dessus. */
const MOUSSU: typeof STRATES_DOUCES = [[0, 1.1, 0.9], [0.45, 1, 1], [0.8, 0.84, 1.12], [1, 0.45, 1.16]];
/** Une butte : large au pied, un dessus de mousse. */
const BUTTE: typeof STRATES_DOUCES = [[0, 1.05, 0.85], [0.75, 0.94, 1], [1, 0.7, 1.2]];
const sapin = (rnd: () => number) => SAPINS[Math.floor(rnd() * SAPINS.length)]!;

export const DECOR = moduleDecor({
  densite: [0.4, 0.45, 0.8, 0.4],
  recette(c, _x, p, rnd) {
    const r = repereSol(p.x, p.y, p.z, versRoute(p));
    const k = rnd();
    if (p.anneau === 2 && k < 0.14) {
      camionnette(c.decor, r, [0x2f74d4, 0xf2efe6, 0x21a35a][Math.floor(rnd() * 3)]!);
      for (let i = 0; i < 2; i++) pneus(c.decor, ...pt(r, 2.2 + i * 0.95, 0, -1), 2 + i);
      boite(c.decor, r, -4.5, -2, 2.6, 2.8, -2, 2, 0xf2e2c4);
      for (const a of [-1.9, 1.9]) boite(c.decor, r, -4.45, -4.35, 0, 2.6, a - 0.05, a + 0.05, METAL);
    } else if (k < 0.55) {
      sapinRond(c.decor, p.x, p.y, p.z, 7 + rnd() * 6, sapin(rnd), 7);
      if (rnd() < 0.6) sapinRond(c.decor, p.x + 2.6, p.y, p.z + 1.6, 4 + rnd() * 3, sapin(rnd), 6);
    } else if (k < 0.68) arbreBoule(c.decor, p.x, p.y, p.z, 6 + rnd() * 3, FEUILLUS, rnd, 2, 8);
    else if (k < 0.82) {
      rocheRonde(c.decor, r, 3 + rnd() * 2.5, 2.5 + rnd() * 2, 1.6 + rnd() * 1.8, mix(0x8c8274, 0xa0907a, rnd()), rnd, 10, MOUSSU);
      buisson(c.decor, p.x + 1.8, p.y, p.z + 1, 0.9, 0.7, 7, 0x4f7434, 0x7c9a44);
    } else if (k < 0.92) {
      // Des grumes empilées : trois en bas, deux au-dessus, une en haut.
      for (let rang = 0; rang < 3; rang++) for (let i = 0; i < 3 - rang; i++) tube(c.decor, pt(r, (i - (2 - rang) / 2) * 0.9, 0.45 + rang * 0.72, -2), pt(r, (i - (2 - rang) / 2) * 0.9, 0.45 + rang * 0.72, 2), 0.45, 8, mix(BOIS, 0xa87648, rnd()));
    } else for (let i = 0; i < 5; i++) touffe(c.decor, p.x + (rnd() - 0.5) * 4, p.y, p.z + (rnd() - 0.5) * 4, 0.9 + rnd() * 0.6, 0x93a046, rnd);
  },
  // La forêt au bord de la piste : des buttes de terre et de mousse qui montent sous la route, trois sapins dessus.
  plus(s, c, x, near) {
    const pris: Box[] = [];
    // Lot TR4 : des sapins **près** de la piste, au-delà des bas-côtés, jamais à l'intérieur des virages : on voit où la route va.
    bordDePiste(s, c, x, near, {
      demi: [1.7, 1.7],
      ecart: [1.6, 2.4],
      chance: 0.5,
      depuisBasCotes: true,
      degageVirages: true,
      sel: "lisiere",
      batir(r, haut, rnd) {
        // Un sapin seul : son fût monte du sol lointain quand la route est haute.
        const pied = Math.max(0, haut - 2.5);
        if (pied > 0) c.decor.prism(r.o[0], r.o[1], r.o[2], 1.5, 1.1, pied, 5, 0x5e4a30, 0x6e5a3a);
        sapinRond(c.decor, r.o[0], r.o[1] + pied, r.o[2], 6.5 + rnd() * 3.5, sapin(rnd), 5, 2);
      },
    }, pris);
    bordDePiste(s, c, x, near, {
      demi: [4, 3],
      ecart: [2, 5],
      chance: 0.3,
      batir(r, haut, rnd) {
        const butte = Math.max(0.8, haut - 2);
        rocheRonde(c.decor, r, 7.6, 5.6, butte, mix(0x6e5a3a, 0x5c6a38, rnd()), rnd, 8, BUTTE, 0.05);
        for (let i = -1; i <= 1; i++) {
          const [px, , pz] = pt(r, i * 2.4 + (rnd() - 0.5), 0, (rnd() - 0.5) * 1.6);
          sapinRond(c.decor, px, r.o[1] + butte - 0.2, pz, 6 + rnd() * 5 - Math.abs(i), sapin(rnd), 5, 2);
        }
      },
    }, pris);
  },
  remplissage(g, _x, p, rnd) {
    if (rnd() < 0.85) sapinRond(g, p.x, p.y, p.z, 6 + rnd() * 6, sapin(rnd), 5, 2);
    else arbreBoule(g, p.x, p.y, p.z, 5 + rnd() * 3, FEUILLUS, rnd, 1);
  },
  petits(g, p, rnd) {
    const k = rnd();
    if (k < 0.25) buisson(g, p.x, p.y, p.z, 0.8 + rnd() * 0.4, 0.6, 6, 0x4f7434, 0x86a046);
    else if (k < 0.5) for (let i = 0; i < 2; i++) touffe(g, p.x + (rnd() - 0.5) * 3, p.y, p.z + (rnd() - 0.5) * 3, 0.5 + rnd() * 0.5, 0x93a046, rnd);
  },
});
