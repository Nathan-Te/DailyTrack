// Lot TR5 — le décor doux de la Nuit (à la demande) : arbres ronds bleu nuit, maisons aux fenêtres allumées et à l'enseigne de néon, lampadaires, et, au bord
// de la piste, des petites tours rondes qui montent jusqu'à elle. Mêmes règles de pose que l'ancien (`nuit.ts`).
import { shade, type Builder } from "../../meshKit";
import { arbreBoule, buisson, rocheRonde, sapinRond, type STRATES_DOUCES } from "../douxFormes";
import { boite, face, pt, repereSol, type Repere } from "../outils";
import { bordDePiste } from "./bordDoux";
import { lampadaire, moduleDecor, panneauPub, versRoute } from "./commun";

const FEUILLES = [0x1c3a5e, 0x2a5478] as const;
const MURS = [0x35427a, 0x403a72, 0x2c4e70] as const;
const NEONS = [0x4ae8ff, 0xff5ad0, 0xc48aff] as const;
const FENETRE = 0xffd48a;
const BLOC: typeof STRATES_DOUCES = [[0, 1, 0.9], [0.92, 1, 1.05], [1, 0.84, 1.18]];

/** Une maison ronde : ses fenêtres allumées face à la piste, un bandeau de néon sous le toit. */
function maison(g: Builder, l: Builder, r: Repere, w: number, h: number, rnd: () => number) {
  rocheRonde(g, r, w, w * 0.7, h, MURS[Math.floor(rnd() * MURS.length)]!, rnd, 12, BLOC, 0);
  const avant = -w * 0.35 - 0.06;
  for (let y = 0.9; y < h - 1.4; y += 1.9) for (let a = -w * 0.28; a <= w * 0.2; a += 1.7) if (rnd() < 0.7) face(l, r, a, a + 0.9, y, y + 1.1, avant, FENETRE);
  face(l, r, -w * 0.3, w * 0.3, h - 0.7, h - 0.45, avant - 0.02, NEONS[Math.floor(rnd() * NEONS.length)]!);
}

export const DECOR = moduleDecor({
  densite: [1.2, 1.3, 1.0, 0.3],
  recette(c, x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (p.anneau === 1 && k < 0.35) lampadaire(c, r, 6.5, 0xffb45c);
    else if (k < 0.5 && p.anneau === 2) {
      maison(c.decor, c.decorLumineux, r, 6 + rnd() * 3, 4 + rnd() * 5, rnd);
      c.decorLumineux.halo(...pt(r, 0, 2.4, -3), NEONS[Math.floor(rnd() * NEONS.length)]!, 9);
    } else if (k < 0.72) arbreBoule(c.decor, p.x, y, p.z, 5 + rnd() * 3, FEUILLES, rnd, 2);
    else if (k < 0.86) sapinRond(c.decor, p.x, y, p.z, 6 + rnd() * 4, FEUILLES[0], 6, 2);
    else if (k < 0.94) {
      buisson(c.decor, p.x, y, p.z, 1.2 + rnd() * 0.6, 0.9, 7, FEUILLES[0], FEUILLES[1]);
      // Une borne lumineuse.
      boite(c.decor, r, 1.4, 1.7, 0, 0.8, -0.15, 0.15, 0x1c2248);
      boite(c.decorLumineux, r, 1.4, 1.7, 0.8, 1.05, -0.15, 0.15, NEONS[Math.floor(rnd() * NEONS.length)]!);
    } else panneauPub(c, x, r, 2.4, 1.2, rnd);
  },
  plus(s, c, x, near) {
    bordDePiste(s, c, x, near, {
      demi: [4, 3.2],
      ecart: [3, 6],
      chance: 0.22,
      batir(r, haut, rnd) {
        const h = haut + 1.5 + rnd() * 4;
        maison(c.decor, c.decorLumineux, r, 6, h, rnd);
        c.decorLumineux.halo(...pt(r, 0, h - 0.5, -2.4), NEONS[Math.floor(rnd() * NEONS.length)]!, 7);
      },
    });
  },
  remplissage(g, _x, p, rnd) {
    const k = rnd();
    if (k < 0.45) sapinRond(g, p.x, p.y, p.z, 5 + rnd() * 5, FEUILLES[0], 5, 2);
    else if (k < 0.75) arbreBoule(g, p.x, p.y, p.z, 4 + rnd() * 3, FEUILLES, rnd, 1, 6);
    else rocheRonde(g, repereSol(p.x, p.y, p.z, rnd() * 3), 4 + rnd() * 4, 3 + rnd() * 3, 3 + rnd() * 6, shade(MURS[0], 0.8), rnd, 8, BLOC, 0);
  },
  petits(g, p, rnd) {
    if (rnd() < 0.3) buisson(g, p.x, p.y, p.z, 0.7 + rnd() * 0.4, 0.6, 6, FEUILLES[0], FEUILLES[1]);
  },
});
