import { BAS, TOUR, type Dessin, type Points } from "./dessin";

// Lot DA6 — les formes que plusieurs thèmes partagent. Les positions viennent des références (1280 × 720, 40 points par tuile) : `px` les passe en tuiles, y vers le haut.

export const px = (u: number, v: number): [number, number] => [(u - 640) / 40, (360 - v) / 40];
export const ty = (v: number) => (360 - v) / 40;

/** Un ciel : des couleurs à des hauteurs, de haut en bas, sur tout l'écran. */
export function ciel(d: Dessin, etapes: readonly (readonly [number, number])[]): void {
  const n = etapes.length;
  const rangs: (readonly [number, number])[] = [[60, etapes[0]![1]], ...etapes, [-60, etapes[n - 1]![1]]];
  for (let i = 1; i < rangs.length; i++) {
    const [[y0, c0], [y1, c1]] = [rangs[i - 1]!, rangs[i]!];
    const q = [d.sommet(-60, y0, c0), d.sommet(60, y0, c0), d.sommet(60, y1, c1), d.sommet(-60, y1, c1)];
    d.triangle(q[0]!, q[1]!, q[2]!);
    d.triangle(q[0]!, q[2]!, q[3]!);
  }
}

/** Des étoiles en losanges : jamais de carré clair dans un ciel (un bloc de nuit en est un). */
export function etoiles(d: Dessin, r: () => number, n: number, yBas: number, c: number): void {
  for (let i = 0; i < n; i++) {
    const [x, y, s] = [-30 + r() * 60, yBas + r() * (13 - yBas), 0.025 + r() * 0.03];
    d.poly([[x, y - s], [x + s, y], [x, y + s], [x - s, y]], c, 0.4 + r() * 0.6);
  }
}

/** Une bande de brume : transparente en haut et en bas, `a` au milieu. */
export function voile(d: Dessin, y: number, h: number, c: number, a: number, x0 = -60, x1 = 60): void {
  for (const [de, vers] of [[y + h, y], [y - h, y]] as const) {
    const q = [d.sommet(x0, de, c, 0), d.sommet(x1, de, c, 0), d.sommet(x1, vers, c, a), d.sommet(x0, vers, c, a)];
    d.triangle(q[0]!, q[1]!, q[2]!);
    d.triangle(q[0]!, q[2]!, q[3]!);
  }
}

/** Une gélule (nuage allongé) : un seul polygone convexe, son opacité ne se cumule pas. */
export function gelule(d: Dessin, x: number, y: number, w: number, h: number, c: number, a = 1): void {
  const r = h / 2;
  const p: [number, number][] = [];
  for (let i = 0; i <= 6; i++) p.push([x + w - r + Math.cos((i / 12) * TOUR - TOUR / 4) * r, y + Math.sin((i / 12) * TOUR - TOUR / 4) * r]);
  for (let i = 0; i <= 6; i++) p.push([x + r + Math.cos((i / 12) * TOUR + TOUR / 4) * r, y + Math.sin((i / 12) * TOUR + TOUR / 4) * r]);
  d.poly(p, c, a);
}

/** Ce qui est sous une ligne de crête, en aplat, jusqu'en bas (`bas` : où s'arrête le relief, puis un seul rectangle). */
export function relief(d: Dessin, p: Points, bas: number, c: number): void {
  for (let i = 1; i < p.length; i++) {
    const [[ax, ay], [bx, by]] = [p[i - 1]!, p[i]!];
    d.poly([[ax, bas], [bx, bas], [bx, by], [ax, ay]], c);
  }
  d.rect(p[0]![0], -BAS, p[p.length - 1]![0], bas, c);
}
