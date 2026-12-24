// Lot TR5 — le décor doux du Volcan (à la demande) : grands rochers de basalte aux pans arrondis, cônes au cratère rougeoyant, lacs de lave ronds et, au bord de
// la piste, des vasques de basalte pleines de lave qui montent presque jusqu'à elle : la lave est la vedette, et se voit de la voiture. Jamais sur la piste ni
// contre elle (`bordDePiste` : à plus de 1,5 m) ; mêmes règles de pose que l'ancien (`volcan.ts`).
import { mix, shade, type Builder } from "../../meshKit";
import { rocheRonde, type STRATES_DOUCES } from "../douxFormes";
import { pt, repereSol, type Repere } from "../outils";
import { bordDePiste } from "./bordDoux";
import { moduleDecor, versRoute, type FormeTerrain } from "./commun";

const BASALTE = 0x2a2530;
const ROCHE = 0x17121a;
/** La lave : franche, du cramoisi à l'or ; jamais l'orange de la voiture ni le jaune d'une plaque (testé). */
export const LAVE = [0xc81410, 0xffa01a] as const;
/** Un replat étroit et une pente raide : la piste court sur une crête, la lave du sol lointain se voit. */
const CRETE: FormeTerrain = { replat: 6, pente: 1.1 };
/** Un rocher de basalte : trois grands pans. */
const PANS: typeof STRATES_DOUCES = [[0, 1.12, 0.85], [0.5, 0.94, 1], [0.84, 0.76, 1.2], [1, 0.42, 1.3]];
/** Un cône : large au pied, ouvert au sommet. */
const CONE: typeof STRATES_DOUCES = [[0, 1.1, 0.8], [0.35, 0.68, 0.95], [0.75, 0.42, 1.1], [1, 0.34, 1.25]];

/** Une nappe de lave ronde : le bord cramoisi, l'or au cœur (deux disques superposés), dans le calque lumineux. */
function nappe(l: Builder, x: number, y: number, z: number, r: number, rnd: () => number) {
  l.prism(x, y, z, r, r * 0.97, 0.1, 14, LAVE[0], LAVE[0], rnd() * 3);
  l.prism(x, y + 0.1, z, r * 0.74, r * 0.7, 0.05, 12, LAVE[1], LAVE[1], rnd() * 3);
}

function cone(g: Builder, l: Builder, x: number, y: number, z: number, w: number, h: number, rnd: () => number) {
  rocheRonde(g, repereSol(x, y, z, rnd() * 3), w, w, h, mix(BASALTE, ROCHE, rnd()), rnd, 12, CONE, 0.08);
  nappe(l, x, y + h * 1.04, z, w * 0.17, rnd);
  l.halo(x, y + h + 1, z, LAVE[1], w * 0.6);
}

function rocher(g: Builder, r: Repere, w: number, h: number, rnd: () => number) {
  rocheRonde(g, r, w, w * 0.8, h, mix(BASALTE, ROCHE, rnd()), rnd, 9, PANS, 0.14);
}

export const DECOR = moduleDecor({
  densite: [1.2, 1.3, 1.0, 0.3],
  terrain: CRETE,
  recette(c, _x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.34) rocher(c.decor, r, 3 + rnd() * 4, 2 + rnd() * 5, rnd);
    else if (k < 0.46 && p.anneau === 2) cone(c.decor, c.decorLumineux, p.x, y, p.z, 8 + rnd() * 5, 6 + rnd() * 7, rnd);
    else if (k < 0.74) {
      const d = 2.4 + rnd() * 3;
      nappe(c.decorLumineux, p.x, y + 0.02, p.z, d, rnd);
      c.decorLumineux.halo(p.x, y + 0.8, p.z, LAVE[1], d * 2.2);
    } else {
      rocher(c.decor, r, 1.8 + rnd() * 1.6, 1 + rnd() * 1.4, rnd);
      rocher(c.decor, repereSol(p.x + 2.4, y, p.z + 1.2, rnd() * 3), 1.2 + rnd(), 0.7 + rnd(), rnd);
    }
  },
  // Les vasques : la lave à hauteur de la voiture ou presque.
  plus(s, c, x, near) {
    bordDePiste(s, c, x, near, {
      demi: [4.6, 4.6],
      ecart: [1.6, 3],
      chance: 0.34,
      batir(r, haut, rnd) {
        const h = Math.max(0.7, haut - 0.3);
        const [vx, vz] = [r.o[0], r.o[2]];
        rocheRonde(c.decor, r, 8.6, 8.6, h, shade(BASALTE, 0.9 + rnd() * 0.3), rnd, 11, [[0, 1.06, 0.8], [0.7, 0.86, 1], [1, 0.96, 1.25]], 0.07);
        nappe(c.decorLumineux, vx, r.o[1] + h * 1.04, vz, 3.7, rnd);
        c.decorLumineux.halo(...pt(r, 0, h + 1.2, 0), LAVE[1], 11);
        // Une fois sur trois, un piton de basalte se dresse au fond de la vasque et verse sa lave vers la piste.
        if (rnd() < 0.34) {
          const fond: Repere = { o: pt(r, 0, h, 3), f: r.f, l: r.l };
          const hp = 4 + rnd() * 3;
          rocher(c.decor, fond, 4.4, hp, rnd);
          for (const [w, a, couleur] of [[0.75, -2.3, LAVE[0]], [0.35, -2.36, LAVE[1]]] as const) c.decorLumineux.quad(pt(fond, -w, 0, a), pt(fond, w, 0, a), pt(fond, w * 0.5, hp * 0.82, a + 0.9), pt(fond, -w * 0.5, hp * 0.82, a + 0.9), couleur);
        }
      },
    });
  },
  remplissage(g, _x, p, rnd) {
    rocher(g, repereSol(p.x, p.y, p.z, rnd() * 3), 3 + rnd() * 4, 2 + rnd() * 5, rnd);
  },
  petits(g, p, rnd) {
    if (rnd() < 0.25) rocher(g, repereSol(p.x, p.y, p.z, rnd() * 3), 0.9 + rnd(), 0.5 + rnd() * 0.6, rnd);
  },
});
