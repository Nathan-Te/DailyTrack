import { ciel, gelule, px, relief, ty } from "@cdj/visuels/decors/commun";
import { BAS, facettes, type Dessin, type Points } from "@cdj/visuels/decors/dessin";
import type { Ligne } from "@cdj/visuels/decors/plan";

// Lot DA6 — le fond du Désert, en fin de journée (décision de Nathan) : ciel rosé, soleil bas, mesas, pyramides, temple à fronton, palmiers, dunes à deux tons. **Thème clair** : ses seuils passent
// par le cerne des pièces ; les grandes surfaces restent entre les plateformes (1,45:1) et Jumpy (1,35:1). Le soleil est la seule tache plus claire.

const CIEL = [0xd18d76, 0xdfa07c, 0xe0a87e] as const;
const SOLEIL = 0xf3cda6;
const HALO = 0xe8b48a;
const NUAGE = 0xe9b592;
const MESA = [0xd08e78, 0xcd8f7b, 0xda967d] as const;
const BRUME = 0xdfa47a;
const PYRAMIDE = [0xd6965f, 0xc99265] as const;
const TEMPLE = [0xd59a5c, 0xcd9156, 0xca925b] as const;
const DUNES = [
  [0xd89a5c, 0xcd9159],
  [0xdb9b57, 0xd0914e],
  [0xd89850, 0xcf914d],
] as const;
const PALMIER = [0xc4955d, 0xb49b63, 0xb79a58] as const;

function mesa(d: Dessin, x: number, y: number, w: number, h: number): void {
  const p = (u: number, v: number): [number, number] => [x + u * w, y + v * h];
  d.poly([p(0, 0), p(1, 0), p(0.9, 0.5), p(0.82, 1), p(0.16, 1), p(0.1, 0.55)], MESA[0]);
  d.poly([p(0.58, 0), p(1, 0), p(0.9, 0.5), p(0.82, 1), p(0.62, 1)], MESA[1]);
  d.rect(x + w * 0.16, y + h - 0.07, x + w * 0.82, y + h, MESA[2]);
  d.rect(x + w * 0.115, y + h * 0.6, x + w * 0.575, y + h * 0.6 + 0.06, MESA[1]);
  d.rect(x + w * 0.09, y + h * 0.34, x + w * 0.59, y + h * 0.34 + 0.06, MESA[1]);
}

function pyramide(d: Dessin, x: number, y: number, s: number): void {
  const haut: [number, number] = [x, y + 3 * s];
  d.poly([haut, [x - 2.6 * s, y], [x + 2.6 * s, y]], PYRAMIDE[0]);
  d.poly([haut, [x + 0.6 * s, y], [x + 2.6 * s, y]], PYRAMIDE[1]);
  for (let i = 1; i < 5; i++) {
    const q = i / 5;
    d.rect(x - 2.6 * s * q, y + 3 * s * (1 - q) - 0.04, x + 0.6 * s * q, y + 3 * s * (1 - q), PYRAMIDE[1], 0.6);
  }
}

/** Un temple à fronton pointu : ses colonnes ne portent aucun dessus plat et clair. */
function temple(d: Dessin, x: number, y: number): void {
  d.rect(x - 1.75, y - 0.05, x + 1.75, y + 0.2, TEMPLE[1]);
  for (let i = 0; i < 5; i++) {
    const u = x - 1.45 + i * 0.65;
    d.rect(u, y + 0.2, u + 0.3, y + 1.6, TEMPLE[0]);
    d.rect(u + 0.2, y + 0.2, u + 0.3, y + 1.6, TEMPLE[2]);
  }
  d.rect(x - 1.65, y + 1.6, x + 1.65, y + 1.85, TEMPLE[1]);
  d.poly([[x - 1.65, y + 1.85], [x + 1.65, y + 1.85], [x, y + 2.5]], TEMPLE[0]);
}

function palmier(d: Dessin, x: number, y: number, s: number): void {
  const courbe = (a: readonly [number, number], c: readonly [number, number], b: readonly [number, number]): Points =>
    Array.from({ length: 6 }, (_, i): [number, number] => {
      const t = i / 5;
      return [a[0] * (1 - t) ** 2 + 2 * c[0] * t * (1 - t) + b[0] * t * t, a[1] * (1 - t) ** 2 + 2 * c[1] * t * (1 - t) + b[1] * t * t];
    });
  const [tx, tt] = [x + 0.1 * s, y + 1.95 * s];
  d.ligne(courbe([x, y], [x + 0.25 * s, y + s], [tx, tt]), 0.15 * s, PALMIER[0]);
  for (let i = 0; i < 7; i++) {
    const q = -2.9 + i * 0.43;
    const [co, si] = [Math.cos(q), -Math.sin(q)];
    d.ligne(courbe([tx, tt], [tx + co * 0.75 * s, tt + 0.2 * s + si * 0.6 * s], [tx + co * 1.2 * s, tt - 0.3 * s + si * 0.45 * s]), 0.12 * s, PALMIER[1 + (i % 2)]!);
  }
}

/** Une dune : sa crête, et une face à l'ombre sous les pentes qui descendent. */
function dune(d: Dessin, r: () => number, x0: number, x1: number, haut: number, bas: number, tons: readonly [number, number]): Points {
  const p: [number, number][] = [];
  for (let x = x0, k = 0; ; k++) {
    p.push([x, k % 2 ? ty(haut + r() * 14) : ty(bas - r() * 14)]);
    if (x > x1) break;
    x += 3.6 + r() * 2.6;
  }
  relief(d, p, ty(bas + 20), tons[0]);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i]!, p[i + 1]!];
    if (b[1] < a[1] - 0.15) d.poly([a, b, [b[0] - 0.5, b[1] - 1], [a[0] + 0.75, a[1] - 1.35]], tons[1]);
  }
  return p;
}

export const DESERT: Ligne = {
  clair: true,
  couleurs: {
    ciel: CIEL,
    corps: [MESA[0], MESA[1], PYRAMIDE[0], PYRAMIDE[1], ...TEMPLE, ...DUNES.flat()],
    accents: [SOLEIL, HALO, NUAGE, MESA[2], BRUME, ...PALMIER],
  },
  lisere: [0xd08030, 0.08],
  sol: [0xd89040, 0.1, 1.1],
  ombre: [0x5a2a10, 0.22],
  halo: 0.2,
  terrain: "desert",
  plans: [
    {
      fx: 0, fy: 0, horizon: 0, leger: true,
      fixe(d, r) {
        ciel(d, [[ty(30), CIEL[0]], [ty(250), CIEL[1]], [ty(470), CIEL[2]]]);
        const [x, y] = px(420, 132);
        d.halo(x, y, 7.5, 7.5, HALO, 0.55, 28);
        d.poly(facettes(x, y, 1.05, 18), SOLEIL);
        for (let i = 0; i < 7; i++) {
          const [a, b, w] = [-22 + i * 6.5 + r() * 3, ty(80 + r() * 50), 2.8 + r() * 2];
          for (const [u, v, l] of [[0, 0, 1], [0.18, 0.18, 0.6], [0.3, -0.18, 0.62]] as const) gelule(d, a + w * u, b + v, w * l, 0.2, NUAGE, 0.55);
        }
      },
    },
    {
      fx: 0.06, fy: 0.04, horizon: 0, leger: true,
      fixe(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 6 + r() * 2.5) mesa(d, x, ty(290), 4.2 + r() * 2.8, 2.1 + r() * 1.5);
        d.poly([[x0, ty(250)], [x1, ty(250)], [x1, ty(330)], [x0, ty(330)]], (v) => [BRUME, v > ty(290) ? 0 : 1]);
        d.rect(x0, -BAS, x1, ty(330), BRUME);
      },
    },
    {
      fx: 0.13, fy: 0.07, horizon: 0,
      fixe(d, r, x0, x1) {
        let i = 0;
        for (let x = x0 + 3; x < x1; x += 9 + r() * 6) {
          if (i++ % 3 === 2) temple(d, x, ty(352));
          else {
            const s = 0.6 + r() * 0.4;
            pyramide(d, x, ty(350), s);
            if (r() < 0.5) pyramide(d, x + 2.7 * s, ty(350), s * 0.65);
          }
        }
        dune(d, r, x0, x1, 318, 348, DUNES[0]);
      },
    },
    {
      fx: 0.22, fy: 0.11, horizon: 0,
      fixe(d, r, x0, x1) {
        dune(d, r, x0, x1, 362, 398, DUNES[1]);
        for (let x = x0 + 2; x < x1; x += 8 + r() * 8) {
          palmier(d, x, ty(410), 0.85 + r() * 0.2);
          if (r() < 0.7) palmier(d, x + 1.2, ty(410), 0.65 + r() * 0.15);
        }
        dune(d, r, x0, x1, 404, 440, DUNES[2]);
        for (let x = x0; x < x1; x += 0.6 + r()) {
          const [y, w] = [ty(455 + r() * 250), 1 + r() * 2.2];
          d.ligne([[x, y], [x + w * 0.3, y + 0.08], [x + w * 0.7, y + 0.08], [x + w, y]], 0.045, DUNES[2][1], 0.6);
        }
      },
    },
  ],
};
