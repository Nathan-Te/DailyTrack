import { BAS, TOUR, crete, decouper, facettes, hauteurDe, melange, type Dessin, type Points } from "./dessin";
import type { Ligne } from "./lignes";

// Lot DA5 — le fond de la Forêt : ciel étoilé et lune, montagnes et lisière de sapins, deux rangées d'arbres à trois tons, sous-bois, brume, rayons de lune, lucioles.
// Aplats sombres et formes à facettes. Les tons sont ceux des références, assombris jusqu'aux seuils de lisibilité (`test/decors.test.ts`).

const CIEL = [0x050f16, 0x091d21, 0x0a1e1c] as const;
const MONT = [0x0f2628, 0x0e2526] as const;
const SAPIN = 0x0e2626;
const COLLINE = [0x0d2324, 0x0b1e1f] as const;
const LOIN = [0x0d2424, 0x163837, 0x1c4240] as const;
const SOL = [0x0b1d1e, 0x0a1a1b] as const;
const PRES = [0x0a1c1c, 0x102a29, 0x153432] as const;
const MONT_CLAIR = 0x153636;
const SAPIN_CLAIR = 0x122f2e;
const BRUME = 0x24413d;
const LUNE = 0x254340;
const CRATERE = 0x1c3632;
const HALO = 0x1d423e;
const RAYON = 0x20423b;
const ETOILE = 0x373e3c;
const LUCIOLE = 0x3a3f28;

type Tons = readonly [number, number, number];

/** Un arbre : la silhouette de toujours (quatre boules sur un tronc), une face éclairée et une plus claire, découpées dans chaque boule. */
function arbre(d: Dessin, x: number, y: number, s: number, c: Tons): void {
  const p = (u: number, v: number): [number, number] => [x + (u * s) / 40, y - (v * s) / 40];
  d.poly([p(-9, 60), p(9, 60), p(8, -90), p(-8, -90)], c[0]);
  d.poly([p(3, 60), p(9, 60), p(8, -90), p(3, -90)], c[1]);
  const boules = [[0, -150, 52], [-44, -112, 42], [44, -112, 43], [0, -104, 40]] as const;
  const rond = (u: number, v: number, r: number) => facettes(...p(u, v), (r * s) / 40);
  for (const [u, v, r] of boules) d.poly(rond(u, v, r), c[0]);
  for (const [u, v, r] of [boules[0], boules[1], boules[2]]) {
    const boule = rond(u, v, r);
    d.poly(decouper(rond(u + r * 0.3, v - r * 0.34, r * 0.86), boule), c[1]);
    d.poly(decouper(rond(u + r * 0.5, v - r * 0.55, r * 0.55), boule), c[2]);
  }
}

function sapin(d: Dessin, x: number, y: number, h: number): void {
  for (let i = 0; i < 4; i++) {
    const haut = y + h - i * h * 0.21;
    const bas = haut - h * 0.34;
    const w = h * (0.13 + i * 0.065);
    d.poly([[x, haut], [x - w, bas], [x + w, bas]], SAPIN);
    d.poly([[x, haut], [x + w * 0.25, bas], [x + w, bas]], SAPIN_CLAIR);
  }
}

/** Une colline : sa crête, un dégradé sur `h` tuiles, puis un aplat jusqu'en bas. */
function colline(d: Dessin, p: Points, c: readonly [number, number], h: number): void {
  const haut = Math.max(...p.map((q) => q[1]));
  const bas = Math.min(...p.map((q) => q[1])) - h;
  const e = (y: number) => [melange(c[0], c[1], Math.min(1, (haut - y) / (haut - bas))), 1] as const;
  for (let i = 1; i < p.length; i++) {
    const [[ax, ay], [bx, by]] = [p[i - 1]!, p[i]!];
    d.poly([[ax, bas], [bx, bas], [bx, by], [ax, ay]], e);
  }
  d.rect(p[0]![0], -BAS, p[p.length - 1]![0], bas, c[1]);
}

/** De longues nappes qui dérivent sur place, lentement. */
function brume(d: Dessin, r: () => number, x0: number, x1: number, y: number, h: number, a: number): void {
  for (let x = x0; x < x1; x += 8 + r() * 4) {
    d.mouvement = [0, 0.8 + r(), 0.1, r()];
    d.halo(x, y + (r() - 0.5) * h * 0.5, 9 + r() * 4, h, BRUME, a, 14);
  }
}

function fougere(d: Dessin, x: number, y: number, s: number): void {
  for (let i = -3; i <= 3; i++) d.ligne([[x, y - 0.25], [x + i * 0.12 * s, y + 0.25 * s], [x + i * 0.24 * s, y + (0.55 - Math.abs(i) * 0.05) * s], [x + i * 0.36 * s, y + (0.62 - Math.abs(i) * 0.13) * s]], 0.055, PRES[2]);
}

export const FORET: Ligne = {
  couleurs: {
    ciel: CIEL,
    corps: [...MONT, SAPIN, ...COLLINE, LOIN[0], ...SOL, PRES[0]],
    accents: [MONT_CLAIR, SAPIN_CLAIR, LOIN[1], LOIN[2], PRES[1], PRES[2], BRUME, LUNE, CRATERE, HALO, RAYON, ETOILE, LUCIOLE],
  },
  lisere: [0x4d8533, 0.42],
  sol: [0x6fae4a, 0.4, 1.15],
  terrain: "foret",
  plans: [
    {
      fx: 0, fy: 0, horizon: 0, leger: true,
      fixe(d, r) {
        const e = (y: number) => [y > 1.2 ? melange(CIEL[1], CIEL[0], Math.min(1, (y - 1.2) / 7.8)) : melange(CIEL[2], CIEL[1], Math.max(0, (y + 5) / 6.2)), 1] as const;
        for (const [a, b] of [[-60, -5], [-5, 1.2], [1.2, 9], [9, 60]] as const) d.rect(-60, a, 60, b, e);
        for (let i = 0; i < 150; i++) {
          const [x, y, s] = [-30 + r() * 60, 1.5 + r() * 14, 0.018 + r() * 0.022];
          d.rect(x - s, y - s, x + s, y + s, ETOILE, 0.4 + r() * 0.6);
        }
      },
    },
    {
      fx: 0, fy: 0, horizon: 0, leger: true, coin: true,
      fixe(d) {
        d.halo(0, 0, 11, 11, HALO, 0.55, 24);
        d.z = 0.1;
        d.poly(facettes(0, 0, 1.15, 18), LUNE);
        for (const [x, y, s, n] of [[-0.3, 0.2, 0.22, 8], [0.35, -0.3, 0.3, 9], [0.15, 0.5, 0.15, 7]] as const) d.poly(facettes(x, y, s, n), CRATERE);
      },
    },
    {
      fx: 0.1, fy: 0.05, horizon: -1.5, leger: true,
      fixe(d, r, x0, x1) {
        const p: [number, number][] = [];
        for (let x = x0; x < x1 + 6; ) {
          const w = 2.4 + r() * 1.6;
          const g = 2.2 + r() * 1.4;
          const h = 1 + r() * 1.5;
          const creux = 0.1 + r() * 0.5;
          p.push([x, creux], [x + w, h]);
          x += w + g;
        }
        colline(d, p, MONT, 4);
        // La face éclairée de quelques sommets, sous la crête.
        for (let i = 1; i + 1 < p.length; i += 2) {
          const [[x, y], [ax, ay], [bx, by]] = [p[i]!, p[i - 1]!, p[i + 1]!];
          if (r() < 0.65) d.poly([[x, y], [x + (ax - x) * 0.2, y + (ay - y) * 0.2 - 0.35], [x + 0.35, y - 0.95], [x + (bx - x) * 0.42, y + (by - y) * 0.42]], MONT_CLAIR);
        }
        for (let x = x0; x < x1; x += 0.9 + r() * 0.6) sapin(d, x, -1.7 + r() * 0.4, 1.3 + r());
      },
      mobile: (d, r, x0, x1) => brume(d, r, x0, x1, -1.5, 1.6, 0.4),
    },
    {
      fx: 0.2, fy: 0.1, horizon: 1,
      fixe(d, r, x0, x1) {
        const p = crete(r, x0, x1 + 8, [5, 8], [-0.4, 1.5]);
        colline(d, p, COLLINE, 3);
        for (let x = x0 + 1; x < x1; x += 2.8 + r() * 2.4) {
          const s = 0.6 + r() * 0.42;
          arbre(d, x, hauteurDe(p, x) + 0.4, s, LOIN);
        }
      },
    },
    {
      fx: 0, fy: 0, horizon: 0, coin: true,
      fixe(d) {
        for (const [x, w, a] of [[-4.5, 1.7, 0.28], [0, 2.3, 0.36], [5.2, 1.7, 0.34], [10.2, 2.1, 0.28]] as const) {
          // Deux épaisseurs translucides : un bord doux, sans flou.
          for (const k of [1, 0.55]) d.poly([[-0.15, -0.8], [x - w * k, -11.5], [x + w * k, -11.5], [0.15, -0.8]], (y) => [RAYON, y > -1 ? 0 : a], 1);
          for (const k of [1, 0.55]) d.poly([[x - w * k, -11.5], [x * 1.3 - w * 1.3 * k, -15], [x * 1.3 + w * 1.3 * k, -15], [x + w * k, -11.5]], (y) => [RAYON, y < -14 ? 0 : a], 1);
        }
      },
    },
    {
      fx: 0.38, fy: 0.19, horizon: 2.25,
      fixe(d, r, x0, x1) {
        const p = crete(r, x0, x1 + 10, [7, 10], [-0.4, 0.6]);
        colline(d, p, SOL, 2);
        for (let x = x0 + 2; x < x1; x += 5 + r() * 7) arbre(d, x, -1.4 - r() * 0.8, 0.7 + r() * 0.3, PRES);
        // Le sous-bois : buissons, fougères, puis le sol.
        for (let x = x0; x < x1; x += 1.1 + r() * 0.9) {
          const [y, s] = [-2.05 - r() * 0.25, 0.42 + r() * 0.5];
          const b = facettes(x, y, s, 9, r() * TOUR);
          d.poly(b, PRES[0]);
          d.poly(decouper(facettes(x + s * 0.25, y + s * 0.3, s * 0.62, 8), b), PRES[1]);
        }
        d.rect(x0, -BAS, x1, -2.1, PRES[0]);
        for (let x = x0 + 3; x < x1; x += 7 + r() * 9) fougere(d, x, -1.9, 0.9 + r() * 0.4);
      },
      mobile(d, r, x0, x1) {
        brume(d, r, x0, x1, 0.2, 1.6, 0.4);
        for (let x = x0; x < x1; x += 1 + r() * 2.6) {
          const y = -1.9 + r() * 6;
          d.mouvement = [0, 0.3 + r() * 0.5, 0.25 + r() * 0.3, r()];
          d.halo(x, y, 0.27, 0.27, LUCIOLE, 0.75, 10);
          d.poly(facettes(x, y, 0.035 + r() * 0.02, 6), LUCIOLE);
        }
      },
    },
  ],
};
