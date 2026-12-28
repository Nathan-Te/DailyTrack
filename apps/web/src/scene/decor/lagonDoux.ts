// Lot TR4 — le décor doux du Lagon (à la demande) : des îlots ronds posés sur une eau turquoise claire, des palmiers, du sable blond, des cases à toit de
// chaume, des voiliers. Grand soleil de vacances. **L'eau est la vedette** : la plage est étroite et plonge vite, rien ne fait mur au bord de la piste.
// La mer (`eau.ts`) et les arches de roche qui enjambent la route sont celles du Lagon (`lagon.ts`) ; mêmes règles de pose.
import { mix, shade, type Builder } from "../../meshKit";
import { boule, buisson, palmierDoux, rocheRonde, touffe, type STRATES_DOUCES } from "../douxFormes";
import { boite, pt, repereSol } from "../outils";
import { bordDePiste } from "./bordDoux";
import { moduleDecor, versRoute, type FormeTerrain } from "./commun";
import { DECOR as ANCIEN } from "./lagonBase";

const SABLE = 0xf0d496;
const MOUILLE = 0xd8bc80;
const HERBE = [0x46a050, 0x86cc5c] as const;
/** Une plage étroite qui plonge : la mer arrive près de la route. */
const PLAGE: FormeTerrain = { replat: 1, pente: 1.3 };
/** Un rocher poli par la mer. */
const GALET: typeof STRATES_DOUCES = [[0, 1.08, 0.86], [0.45, 1, 1], [0.82, 0.82, 1.14], [1, 0.42, 1.2]];
const ROCHE = [0xc4b094, 0xa8937a] as const;

/** Un îlot rond : le haut-fond clair, la plage, un dôme de verdure et ses palmiers. `r` : le rayon à la ligne d'eau. */
function ilot(g: Builder, x: number, y: number, z: number, r: number, rnd: () => number) {
  g.prism(x, y, z, r * 1.3, r * 1.1, 0.4, 14, 0xc8ecd0, 0xd8f4d8, rnd() * 3);
  buisson(g, x, y, z, r, 1.3, 12, MOUILLE, SABLE);
  buisson(g, x, y + 0.6, z, r * 0.58, r * 0.3, 10, HERBE[0], HERBE[1]);
  for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) palmierDoux(g, x + (rnd() - 0.5) * r * 0.7, y + 1.2, z + (rnd() - 0.5) * r * 0.7, 6 + rnd() * 3.5, rnd);
}

/** Une case ronde sur pilotis à toit de chaume. */
function paillote(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  for (const sx of [-1.7, 1.7]) for (const sz of [-1.7, 1.7]) boite(g, r, sx - 0.15, sx + 0.15, 0, 1.8, sz - 0.15, sz + 0.15, 0x7a5636);
  boite(g, r, -2.4, 2.4, 1.8, 2.05, -2.4, 2.4, 0xa87a4c);
  const mur = rnd() < 0.5 ? 0xf8f2e2 : 0x8fd4d0;
  g.prism(x, y + 2.05, z, 1.8, 1.8, 2, 10, mur, mur, cap);
  g.prism(x, y + 4.05, z, 2.9, 1.1, 1.2, 10, 0xc09a56, 0xd4b06a, cap);
  g.prism(x, y + 5.25, z, 1.1, 0.05, 0.8, 10, 0xd4b06a, 0xe4c47c, cap);
}

/** Un voilier : une coque arrondie, une grand-voile et un foc de couleur. */
function voilier(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  rocheRonde(g, r, 2.4, 7, 1, 0xfaf6ec, rnd, 10, [[0, 0.8, 0.86], [0.6, 1, 1], [1, 0.94, 1.04]], 0);
  boite(g, r, -0.08, 0.08, 1, 8, -0.1, 0.1, 0xdcd4c4);
  for (const [a, b, h, c] of [[-0.2, -3.2, 7.8, 0xffffff], [0.3, 3, 6.4, rnd() < 0.5 ? 0x2c9cc0 : 0xd0485c]] as const) g.tri(pt(r, 0.06, 1.6, a), pt(r, 0.06, h, a), pt(r, 0.06, 1.7, b), c);
}

export const DECOR = {
  ...moduleDecor({
    densite: [1.0, 1.2, 0.8, 0.3],
    terrain: PLAGE,
    teinte: (a, b, c) => {
      const h = (a[1] + b[1] + c[1]) / 3;
      return mix(MOUILLE, SABLE, Math.min(1, Math.max(0.15, (h + 8) / 9)));
    },
    recette(c, x, p, rnd) {
      const mer = p.y - x.floorY < 0.6;
      const y = mer ? x.floorY : p.y;
      const k = rnd();
      const cap = versRoute(p);
      if (mer) {
        if (k < 0.34) ilot(c.decor, p.x, y, p.z, 4 + rnd() * 4, rnd);
        else if (k < 0.5) voilier(c.decor, p.x, y, p.z, cap + Math.PI / 2 + (rnd() - 0.5), rnd);
        else if (k < 0.58) paillote(c.decor, p.x, y, p.z, cap, rnd);
        else if (k < 0.66) rocheRonde(c.decor, repereSol(p.x, y, p.z, rnd() * 3), 3 + rnd() * 3, 2.5 + rnd() * 2, 1.5 + rnd() * 2.5, mix(ROCHE[0], ROCHE[1], rnd()), rnd, 10, GALET);
        return; // le reste de la mer reste libre : on la voit
      }
      if (k < 0.45) for (let i = 0; i < 1 + Math.floor(rnd() * 2); i++) palmierDoux(c.decor, p.x + i * 2.4, y, p.z + (rnd() - 0.5) * 3, 6 + rnd() * 3, rnd);
      else if (k < 0.62) rocheRonde(c.decor, repereSol(p.x, y, p.z, rnd() * 3), 2.4 + rnd() * 2.4, 2 + rnd() * 2, 1.2 + rnd() * 1.4, mix(ROCHE[0], ROCHE[1], rnd()), rnd, 10, GALET);
      else if (k < 0.72) paillote(c.decor, p.x, y, p.z, cap, rnd);
      else if (k < 0.9) {
        buisson(c.decor, p.x, y, p.z, 1.1 + rnd() * 0.5, 0.9, 7, HERBE[0], HERBE[1]);
        for (let i = 0; i < 3; i++) boule(c.decor, p.x + (rnd() - 0.5) * 2.4, y + 0.7, p.z + (rnd() - 0.5) * 2.4, 0.22, 0.22, 5, 0xe8508c, 0xf8a0c0);
      } else for (let i = 0; i < 4; i++) touffe(c.decor, p.x + (rnd() - 0.5) * 4, y, p.z + (rnd() - 0.5) * 4, 0.7 + rnd() * 0.5, 0xa8c060, rnd);
    },
    remplissage(g, x, p, rnd) {
      if (p.y - x.floorY < 0.6) {
        if (rnd() < 0.3) ilot(g, p.x, x.floorY, p.z, 4 + rnd() * 4, rnd);
        return;
      }
      if (rnd() < 0.6) palmierDoux(g, p.x, p.y, p.z, 5 + rnd() * 3, rnd);
      else buisson(g, p.x, p.y, p.z, 1.1, 0.9, 7, HERBE[0], HERBE[1]);
    },
    petits(g, p, rnd) {
      if (rnd() < 0.3) buisson(g, p.x, p.y, p.z, 0.7 + rnd() * 0.4, 0.6, 6, HERBE[0], HERBE[1]);
    },
    plus(s, c, x, near) {
      ANCIEN.theme.plus!(s, c, x, near); // les arches de roche de la figure « sous l'arche »
      // De loin en loin, une langue de sable et son palmier montent de la mer jusqu'à la piste : la vitesse se lit, l'eau reste visible entre deux.
      bordDePiste(s, c, x, near, {
        demi: [3.4, 3.4],
        ecart: [2.5, 5],
        chance: 0.18,
        batir(r, haut, rnd) {
          const socle = Math.max(0.5, haut - 4);
          rocheRonde(c.decor, r, 4.2, 4.2, socle, shade(SABLE, 0.92), rnd, 10, [[0, 1.05, 0.9], [0.8, 0.86, 1], [1, 0.62, 1.08]], 0.05);
          palmierDoux(c.decor, r.o[0], r.o[1] + socle - 0.1, r.o[2], 6 + rnd() * 2, rnd);
        },
      });
    },
  }),
  eau: ANCIEN.eau!,
};
