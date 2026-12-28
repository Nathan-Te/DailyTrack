import { ciel, etoiles, gelule, px, relief, ty, voile } from "./commun";
import { BAS, TOUR, crete, facettes, hauteurDe, type Dessin } from "./dessin";
import type { Ligne } from "./lignes";

// Lot DA6 — le fond de la Nuit : grande lune voilée de nuages, étoiles, château sur sa colline, village et lanternes bleutées, arbres nus, grille, brume. Aucun carré ni rectangle clair (ce serait un
// bloc de nuit) : les fenêtres sont étroites et en arc, les étoiles en losanges. Aucune chauve-souris.

const CIEL = [0x04060f, 0x060a22, 0x070a21] as const;
const HALO = 0x303970;
const LUNE = [0x2f3875, 0x303971, 0x2f3971] as const;
const NUAGE = 0x1a2250;
const COLLINE = [0x0f1537, 0x0c112d] as const;
const CHATEAU = [0x0f1538, 0x1b2350, 0x0c112d, 0x182049] as const;
const PLAINE = [0x0f1536, 0x0b102c] as const;
const MAISON = [0x0c1130, 0x141b42] as const;
const BOIS = 0x0a0e28;
const POTEAU = 0x161e48;
const BRUME = [0x2f3875, 0x2c377c] as const;
const LUEUR = 0x313a6a;
const SOL = 0x080c22;
const ETOILE = 0x3a3d4b;
const CROIX = 0x383c51;

/** Une fenêtre étroite en arc. */
function fenetre(d: Dessin, x: number, y: number, c: number): void {
  d.poly([[x - 0.06, y], [x + 0.06, y], [x + 0.06, y + 0.2], [x, y + 0.3], [x - 0.06, y + 0.2]], c);
}

function tour(d: Dessin, r: () => number, x: number, y: number, w: number, h: number, fleche: boolean): void {
  d.rect(x, y, x + w, y + h, CHATEAU[0]);
  d.rect(x + w * 0.68, y, x + w, y + h, CHATEAU[1]);
  if (fleche) {
    d.poly([[x - 0.15, y + h], [x + w + 0.15, y + h], [x + w / 2, y + h + w * 1.5]], CHATEAU[2]);
    d.poly([[x + w * 0.6, y + h], [x + w + 0.15, y + h], [x + w / 2, y + h + w * 1.5]], CHATEAU[3]);
  } else for (let i = 0; i < 4; i++) d.rect(x - 0.08 + (i * (w + 0.15)) / 3.6, y + h, x - 0.08 + (i * (w + 0.15)) / 3.6 + (w + 0.15) / 6, y + h + 0.22, CHATEAU[0]);
  for (let v = y + h - 0.75; v > y + 0.5; v -= 0.85) fenetre(d, x + w * 0.38, v, r() < 0.55 ? LUEUR : BOIS);
}

function chateau(d: Dessin, r: () => number, x: number, y: number): void {
  for (const [u, v, w, h, fleche] of [[0, 0, 2.25, 1.75, false], [-0.6, -0.15, 0.85, 3.25, true], [2, 0, 0.75, 2.6, true], [0.7, 0, 0.95, 4.2, true], [2.95, -0.3, 1.5, 1.35, false], [4.15, -0.4, 0.7, 2.3, true]] as const) tour(d, r, x + u, y + v, w, h, fleche);
}

/** Un arbre nu : des branches qui se divisent. */
function arbre(d: Dessin, r: () => number, x: number, y: number, s: number): void {
  const branche = (ax: number, ay: number, q: number, l: number, w: number): void => {
    const [bx, by] = [ax + Math.cos(q) * l, ay + Math.sin(q) * l];
    d.trait(ax, ay, bx, by, w, BOIS);
    if (w <= 0.045 * s) return;
    branche(bx, by, q + 0.5 + r() * 0.25, l * 0.7, w * 0.66);
    branche(bx, by, q - 0.42 - r() * 0.3, l * 0.72, w * 0.66);
  };
  branche(x, y, TOUR / 4, 1.1 * s, 0.23 * s);
}

export const NUIT: Ligne = {
  couleurs: {
    ciel: CIEL,
    corps: [...COLLINE, CHATEAU[0], CHATEAU[2], ...PLAINE, MAISON[0], BOIS, SOL],
    accents: [HALO, ...LUNE, NUAGE, CHATEAU[1], CHATEAU[3], MAISON[1], POTEAU, ...BRUME, LUEUR, ETOILE, CROIX],
  },
  lisere: [0x5a6ae0, 0.45],
  sol: [0x7a8cff, 0.3, 1.2],
  terrain: "nuit",
  plans: [
    {
      fx: 0, fy: 0, horizon: 0, leger: true,
      fixe(d, r) {
        ciel(d, [[9, CIEL[0]], [ty(308), CIEL[1]], [ty(560), CIEL[2]]]);
        etoiles(d, r, 150, -1, ETOILE);
        for (const [u, v] of [[610, 60], [720, 180], [540, 240], [1190, 300]] as const) {
          const [x, y] = px(u, v);
          d.trait(x - 0.11, y, x + 0.11, y, 0.035, CROIX);
          d.trait(x, y - 0.11, x, y + 0.11, 0.035, CROIX);
        }
        const [x, y] = px(1018, 172);
        d.halo(x, y, 9, 9, HALO, 0.75, 28);
        d.poly(facettes(x, y, 2.2, 22), LUNE[0]);
        d.poly(facettes(x - 0.25, y + 0.2, 1.85, 20), LUNE[1]);
        for (const [a, b, s] of [[-0.75, 0.5, 0.42], [0.65, -0.5, 0.6], [0.2, 1.1, 0.25], [-0.5, -0.95, 0.3]] as const) d.poly(facettes(x + a, y + b, s, 10), LUNE[2]);
      },
      mobile(d) {
        for (const [u, v, w, a] of [[860, 206, 330, 0.8], [960, 238, 260, 0.6], [640, 130, 240, 0.5], [120, 250, 300, 0.5], [1120, 120, 200, 0.5]] as const) {
          d.mouvement = [0, 0.9 + a, 0.05, a];
          for (const [k, dv, l] of [[0, 0, 1], [0.14, -9, 0.66], [0.3, 9, 0.8]] as const) gelule(d, px(u + w * k, 0)[0], ty(v + dv + 5), (w * l) / 40, 0.28, NUAGE, a);
        }
      },
    },
    {
      fx: 0.08, fy: 0.05, horizon: 0, leger: true,
      fixe(d, r, x0, x1) {
        const p = crete(r, x0, x1 + 8, [5, 9], [ty(420), ty(345)]);
        relief(d, p, ty(470), COLLINE[0]);
        for (let x = x0 + 40; x < x1; x += 34 + r() * 12) chateau(d, r, x, hauteurDe(p, x + 1) - 0.4);
        const bas = crete(r, x0, x1 + 8, [6, 9], [ty(465), ty(425)]);
        relief(d, bas, ty(520), COLLINE[1]);
        voile(d, ty(432), 1.5, BRUME[0], 0.3, x0, x1);
      },
    },
    {
      fx: 0.2, fy: 0.1, horizon: 0,
      fixe(d, r, x0, x1) {
        relief(d, crete(r, x0, x1 + 8, [7, 10], [ty(500), ty(478)]), ty(540), PLAINE[0]);
        for (let x = x0; x < x1; x += 2 + r() * 1.4) {
          const [w, h, y] = [1.3 + r() * 0.85, 0.75 + r() * 0.65, ty(490 + r() * 8)];
          d.rect(x, y - 0.75, x + w, y + h, MAISON[0]);
          d.rect(x + w * 0.7, y + h, x + w * 0.7 + 0.17, y + h + 0.65, MAISON[1]);
          d.poly([[x - 0.15, y + h], [x + w + 0.15, y + h], [x + w * 0.5, y + h + 0.65]], MAISON[1]);
          if (r() < 0.7) fenetre(d, x + w * 0.4, y + h - 0.55, LUEUR);
        }
      },
    },
    {
      fx: 0.32, fy: 0.16, horizon: 0.25,
      fixe(d, r, x0, x1) {
        relief(d, crete(r, x0, x1 + 8, [7, 8], [ty(525), ty(504)]), ty(546), PLAINE[1]);
        for (let x = x0 + 1; x < x1; x += 7.5 + r() * 2) arbre(d, r, x, ty(530), 0.95 + r() * 0.3);
        // La grille.
        for (let x = x0; x < x1; x += 0.82) {
          d.rect(x, ty(554), x + 0.075, ty(520), BOIS);
          d.poly([[x - 0.075, ty(520)], [x + 0.15, ty(520)], [x + 0.04, ty(511)]], BOIS);
        }
        for (const v of [528, 545]) d.rect(x0, ty(v) - 0.065, x1, ty(v), BOIS);
        for (let x = x0 + 4; x < x1; x += 9 + r() * 6) {
          d.rect(x - 0.05, ty(544), x + 0.05, ty(474), BOIS);
          d.poly([[x - 0.25, ty(474)], [x + 0.25, ty(474)], [x + 0.15, ty(458)], [x - 0.15, ty(458)]], POTEAU);
          fenetre(d, x, ty(472), LUEUR);
          d.halo(x, ty(466), 1.2, 1.2, LUEUR, 0.7, 14);
        }
        d.rect(x0, -BAS, x1, ty(546), SOL);
        voile(d, ty(556), 1.2, BRUME[1], 0.4, x0, x1);
      },
    },
  ],
};
