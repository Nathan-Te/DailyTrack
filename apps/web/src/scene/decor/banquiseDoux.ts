// Lot TR4 — le décor doux de la Banquise (à la demande) : icebergs arrondis à base bleue, congères rondes, igloos, manchots, une cabane rouge de loin en
// loin. Lumière froide et rasante ; la neige est blanc cassé (jamais brûlée), ses ombres sont bleues ; mêmes règles de pose que l'ancien (`banquise.ts`).
import { mix, shade, type Builder } from "../../meshKit";
import { boule, buisson, rocheRonde, type STRATES_DOUCES } from "../douxFormes";
import { boite, pt, repereSol, tube, type Repere } from "../outils";
import { bordDePiste } from "./bordDoux";
import { moduleDecor, panneauPub, versRoute } from "./commun";

const NEIGE = [0xdde5f2, 0xebeff6] as const;
const GLACE = [0x8cc8e2, 0xa6d6ec, 0xbcdcf0] as const;
/** Un iceberg : un pied d'un bleu plus dense, un haut qui s'éclaircit (la glace prend la lumière). */
const ICEBERG: typeof STRATES_DOUCES = [[0, 1.12, 0.82], [0.14, 1, 0.94], [0.55, 0.88, 1.08], [0.84, 0.66, 1.26], [1, 0.3, 1.3]];
const DOME: typeof STRATES_DOUCES = [[0, 1, 0.92], [0.45, 0.94, 1], [0.8, 0.68, 1.05], [1, 0.28, 1.08]];

function iceberg(g: Builder, x: number, y: number, z: number, w: number, h: number, rnd: () => number, pans = 10) {
  const c = GLACE[Math.floor(rnd() * GLACE.length)]!;
  rocheRonde(g, repereSol(x, y, z, rnd() * 3), w, w * 0.75, h, c, rnd, pans, ICEBERG, 0.14);
}

function igloo(g: Builder, r: Repere, rnd: () => number) {
  rocheRonde(g, r, 5, 5, 2.6, NEIGE[1], rnd, 12, DOME, 0);
  rocheRonde(g, { o: pt(r, 0, 0, -2.6), f: r.f, l: r.l }, 2, 1.8, 1.5, NEIGE[0], rnd, 8, DOME, 0);
  boite(g, r, -0.5, 0.5, 0, 0.9, -3.56, -3.5, 0x31486c);
}

/** Un manchot : un corps sombre, un ventre blanc, un bec jaune (≈ 80 triangles). */
function manchot(g: Builder, x: number, y: number, z: number, cap: number) {
  const r = repereSol(x, y, z, cap);
  boule(g, x, y + 0.6, z, 0.42, 0.65, 8, 0x26344e, 0x34466a);
  const [vx, , vz] = pt(r, 0, 0, -0.18);
  boule(g, vx, y + 0.55, vz, 0.3, 0.45, 6, 0xf0f2f6, 0xf0f2f6);
  boite(g, r, -0.08, 0.08, 0.98, 1.06, -0.52, -0.34, 0xf2c838);
}

export const DECOR = moduleDecor({
  densite: [1.0, 1.1, 0.8, 0.3],
  recette(c, x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.32) {
      iceberg(c.decor, p.x, y, p.z, 4 + rnd() * 5, 3.5 + rnd() * 6, rnd);
      if (rnd() < 0.5) iceberg(c.decor, p.x + 3.4, y, p.z + 2, 2 + rnd() * 2, 2 + rnd() * 2, rnd, 8);
    } else if (k < 0.54) {
      for (let i = 0; i < 2; i++) buisson(c.decor, p.x + i * 2.6, y, p.z + (rnd() - 0.5) * 2, 2 + rnd() * 1.6, 0.9 + rnd() * 0.9, 10, NEIGE[0], NEIGE[1]);
    } else if (k < 0.68 && p.anneau === 2) igloo(c.decor, r, rnd);
    else if (k < 0.8) for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) manchot(c.decor, p.x + (rnd() - 0.5) * 5, y, p.z + (rnd() - 0.5) * 5, versRoute(p) + (rnd() - 0.5) * 2);
    else if (k < 0.86 && p.anneau === 2) {
      // La cabane de pêche : la seule couleur chaude du paysage.
      boite(c.decor, r, -1.4, 1.4, 0, 2.2, -1.6, 1.6, 0xb83450);
      c.decor.prism(p.x, y + 2.2, p.z, 2.4, 0.05, 1.2, 4, NEIGE[1], NEIGE[1], versRoute(p) + Math.PI / 4);
      boite(c.decor, r, -0.4, 0.4, 0, 1.5, -1.66, -1.6, 0x31486c);
      tube(c.decor, pt(r, 2.4, 0, -1), pt(r, 2.4, 2.4, -1), 0.07, 4, 0x6a5040);
    } else if (k < 0.93) {
      for (let i = 0; i < 3; i++) {
        const h = 1.6 + rnd() * 2.6;
        c.decor.prism(p.x + (rnd() - 0.5) * 4, y, p.z + (rnd() - 0.5) * 4, 0.6 + rnd() * 0.5, 0.05, h, 5, GLACE[0]!, GLACE[2]!, rnd() * 3);
      }
    } else panneauPub(c, x, r, 2.4, 1.2, rnd);
  },
  // Des icebergs qui montent jusqu'à la piste, de loin en loin.
  plus(s, c, x, near) {
    bordDePiste(s, c, x, near, {
      demi: [4, 3.2],
      ecart: [2.5, 6],
      chance: 0.28,
      batir(r, haut, rnd) {
        rocheRonde(c.decor, r, 6.2, 4.8, haut + 1 + rnd() * 3, mix(GLACE[0], GLACE[2], rnd()), rnd, 10, ICEBERG, 0.1);
      },
    });
  },
  remplissage(g, _x, p, rnd) {
    const k = rnd();
    if (k < 0.45) iceberg(g, p.x, p.y, p.z, 3 + rnd() * 5, 2.5 + rnd() * 6, rnd, 8);
    else buisson(g, p.x, p.y, p.z, 2 + rnd() * 2.4, 0.9 + rnd() * 1.4, 9, NEIGE[0], NEIGE[1]);
  },
  petits(g, p, rnd) {
    const k = rnd();
    if (k < 0.3) buisson(g, p.x, p.y, p.z, 0.9 + rnd() * 0.6, 0.5, 6, NEIGE[0], NEIGE[1]);
    else if (k < 0.4) rocheRonde(g, repereSol(p.x, p.y, p.z, rnd() * 3), 1.2, 1, 0.7, shade(GLACE[1]!, 1), rnd, 7, DOME, 0.1);
  },
});
