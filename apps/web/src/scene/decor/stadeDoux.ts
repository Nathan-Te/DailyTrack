// Lot TR3 — le décor doux du Stade (à la demande) : des tribunes pleines sous un toit rond, des tentes blanches, des mâts à fanions, des haies taillées et des
// arbres en boules. Grand jour net ; mêmes règles de pose que l'ancien (`stade.ts`). **Lot TR3 : des tribunes le long de la piste** (demande du lot), en plus de
// celle du départ.
import { shade } from "../../meshKit";
import { arbreBoule, buisson } from "../douxFormes";
import { boite, pt, repereSol, type Repere } from "../outils";
import { ROUGE_PISTE } from "../palier1";
import { bordDePiste } from "./bordDoux";
import { MAILLOTS, drapeau, moduleDecor, panneauPub, pneus, versRoute } from "./commun";
import type { Builder } from "../../meshKit";

const VERTS = [0x3f9a3a, 0x66c247] as const;
const BLANC = 0xeef1f5;
const FANIONS = [ROUGE_PISTE, 0x2f74d4, 0xf0cf4a, 0x21a35a] as const;

/** Une tribune de trois rangs, pleine, sous un toit : le public fait face à la piste. */
function gradins(g: Builder, r: Repere, rnd: () => number): void {
  const toit = rnd() < 0.5 ? 0x2f74d4 : 0xf4f1e8;
  for (let i = 0; i < 3; i++) {
    // `r` regarde la piste (avant) : les rangs montent en s'en éloignant.
    const a1 = 1.6 - i * 1.3;
    boite(g, r, -5, 5, 0, 0.8 + i * 0.9, a1 - 1.3, a1, shade(BLANC, 0.94 - i * 0.03));
    for (let gg = -4.5; gg < 4.6; gg += 1.28) {
      const m = MAILLOTS[Math.floor(rnd() * MAILLOTS.length)]!;
      const h = 0.8 + i * 0.9;
      const [x, y, z] = pt(r, gg, h, a1 - 0.6);
      g.prism(x, y, z, 0.55, 0.4, 0.75, 4, m, m);
      g.prism(x, y + 0.75, z, 0.28, 0.2, 0.42, 4, 0xd9a073, 0x8a5a36);
    }
  }
  for (const gg of [-4.9, 4.9]) boite(g, r, gg - 0.13, gg + 0.13, 0, 5.2, -2.5, -2.2, 0x8f9aa6);
  boite(g, r, -5.6, 5.6, 5.2, 5.6, -2.8, 1.2, toit);
}

export const DECOR = moduleDecor({
  densite: [0.3, 0.3, 0.8, 0],
  recette(c, x, p, rnd) {
    const r = repereSol(p.x, p.y, p.z, versRoute(p));
    const k = rnd();
    if (p.anneau === 2 && k < 0.35) {
      // Une tente blanche à toit rond.
      boite(c.decor, r, -2.6, 2.6, 0, 2.4, -2.2, 2.2, BLANC);
      c.decor.prism(p.x, p.y + 2.4, p.z, 3.9, 1.6, 1.2, 8, FANIONS[Math.floor(rnd() * 4)]!, BLANC);
      c.decor.prism(p.x, p.y + 3.6, p.z, 1.6, 0.05, 0.8, 8, BLANC, BLANC);
    } else if (k < 0.74) {
      panneauPub(c, x, r, 3, 1.4, rnd);
      pneus(c.decor, ...pt(r, -4, 0, 0.8), 3, BLANC);
    } else if (k < 0.9) arbreBoule(c.decor, p.x, p.y, p.z, 5 + rnd() * 2.5, VERTS, rnd, 2);
    else for (let i = -1; i <= 1; i++) drapeau(c.decor, ...pt(r, i * 2.2, 0, 0), 6, FANIONS[(i + 1 + Math.floor(rnd() * 4)) % 4]!, versRoute(p));
  },
  // Les tribunes pleines, le long de la piste, à sa hauteur : un socle depuis le sol, puis les gradins.
  plus(s, c, x, near) {
    bordDePiste(s, c, x, near, {
      demi: [5.7, 2.8],
      ecart: [1.8, 1.5],
      chance: 0.42,
      batir(r, haut, rnd) {
        const socle = Math.max(0.2, haut - 0.6);
        boite(c.decor, r, -5.4, 5.4, 0, socle, -2.6, 1.8, 0xc4ced8, 0xaeb9c6);
        gradins(c.decor, { o: [r.o[0], r.o[1] + socle, r.o[2]], f: r.f, l: r.l }, rnd);
      },
    });
  },
  remplissage(g, _x, p, rnd) {
    const k = rnd();
    if (k < 0.55) arbreBoule(g, p.x, p.y, p.z, 4.5 + rnd() * 3, VERTS, rnd, 1);
    else if (k < 0.85) for (let i = -1; i <= 1; i++) buisson(g, p.x + i * 1.5, p.y, p.z, 1.1, 0.9, 7, 0x2f8a34, 0x52ac40);
    else drapeau(g, p.x, p.y, p.z, 6 + rnd() * 3, FANIONS[Math.floor(rnd() * 4)]!, rnd() * 6);
  },
  petits(g, p, rnd) {
    // La pelouse reste nette : quelques buissons taillés, rien d'autre.
    if (rnd() < 0.25) buisson(g, p.x, p.y, p.z, 0.8, 0.75, 7, 0x2f8a34, 0x52ac40);
  },
});
