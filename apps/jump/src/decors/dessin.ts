import { BufferGeometry, Color, Float32BufferAttribute } from "three";

// Lot DA5 — le tampon de dessin des décors : comme `Art` de `@cdj/visuels`, avec **une opacité par sommet** (brume, halos, dégradés) et, pour ce qui bouge, un mouvement par sommet lu par le shader
// (rien n'est recalculé en jeu). Tuiles, y vers le haut. Les formes se peignent dans l'ordre où elles sont écrites.
//
// Aucun mélange n'est additif : une couche mélangée ne dépasse donc jamais la plus claire de ses couleurs. Il suffit de vérifier les couleurs une à une pour connaître le pire pixel (`test/decors.test.ts`).

/** Une couleur, ou une couleur et une opacité qui dépendent de la hauteur (dégradé vertical). */
export type Encre = number | ((y: number) => readonly [number, number]);
/** Mouvement d'une forme : vitesse horizontale (tuiles/s, 0 : sur place), balancements en x et en y (tuiles), phase (0 à 1). */
export type Mouvement = readonly [number, number, number, number];
export type Points = readonly (readonly [number, number])[];

const lineaire = new Map<number, readonly [number, number, number]>();
const teinte = (c: number) => {
  let t = lineaire.get(c);
  if (!t) {
    const k = new Color(c);
    lineaire.set(c, (t = [k.r, k.g, k.b]));
  }
  return t;
};

export class Dessin {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly mouv: number[] = [];
  /** Les triangles pleins, puis ceux qui laissent voir derrière eux (dessinés après, à la même profondeur). */
  readonly idx: number[] = [];
  readonly voiles: number[] = [];
  /** Les couleurs écrites (les tests en vérifient la luminance). */
  readonly couleurs = new Set<number>();
  /** Le mouvement des formes écrites ensuite (`null` : un dessin fixe). */
  mouvement: Mouvement | null = null;
  /** La profondeur des formes écrites ensuite, dans le dessin : plus haut = devant. */
  z = 0;

  sommet(x: number, y: number, c: number, a = 1): number {
    this.couleurs.add(c);
    this.pos.push(x, y, this.z);
    this.col.push(...teinte(c), a);
    if (this.mouvement) this.mouv.push(...this.mouvement);
    return this.pos.length / 3 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    const plein = [a, b, c].every((i) => this.col[i * 4 + 3] === 1);
    (plein ? this.idx : this.voiles).push(a, b, c);
  }

  /** Un polygone convexe. */
  poly(p: Points, e: Encre, a = 1): void {
    const n = p.map(([x, y]) => (typeof e === "number" ? this.sommet(x, y, e, a) : this.sommet(x, y, ...e(y))));
    for (let i = 2; i < n.length; i++) this.triangle(n[0]!, n[i - 1]!, n[i]!);
  }

  rect(x0: number, y0: number, x1: number, y1: number, e: Encre, a = 1): void {
    this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e, a);
  }

  /** Un trait droit d'épaisseur `w`. */
  trait(x0: number, y0: number, x1: number, y1: number, w: number, c: number, a = 1): void {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const dx = ((y1 - y0) / l) * (w / 2);
    const dy = ((x1 - x0) / l) * (w / 2);
    this.poly([[x0 - dx, y0 + dy], [x0 + dx, y0 - dy], [x1 + dx, y1 - dy], [x1 - dx, y1 + dy]], c, a);
  }

  /** Une ligne brisée (une fougère, une racine, une enseigne). */
  ligne(p: Points, w: number, c: number, a = 1): void {
    for (let i = 1; i < p.length; i++) this.trait(...p[i - 1]!, ...p[i]!, w, c, a);
  }

  /** Un halo : opacité `a` au centre, nulle au bord. */
  halo(x: number, y: number, rx: number, ry: number, c: number, a: number, n = 16): void {
    this.anneaux([[0, a], [0.3, a * 0.49], [0.62, a * 0.145], [1, 0]], (t, i) => [x + Math.cos((i / n) * TOUR) * rx * t, y + Math.sin((i / n) * TOUR) * ry * t], n, c);
  }

  /** La lueur du tour d'une boîte : opacité `a` au bord, nulle à `r` tuiles. */
  lueur(x0: number, y0: number, x1: number, y1: number, r: number, c: number, a: number): void {
    const n = 16;
    this.anneaux([[0, a], [0.35, a * 0.45], [0.7, a * 0.1], [1, 0]], (t, i) => {
      const g = ((i + 0.5) / n) * TOUR;
      return [(Math.cos(g) > 0 ? x1 : x0) + Math.cos(g) * r * t, (Math.sin(g) > 0 ? y1 : y0) + Math.sin(g) * r * t];
    }, n, c);
  }

  private anneaux(etapes: Points, point: (t: number, i: number) => readonly [number, number], n: number, c: number): void {
    let avant: number[] = [];
    for (const [t, a] of etapes) {
      const ici = Array.from({ length: n }, (_, i) => this.sommet(...point(t, i), c, a));
      avant.forEach((p, i) => {
        const j = (i + 1) % n;
        this.triangle(p, ici[i]!, ici[j]!);
        this.triangle(p, ici[j]!, avant[j]!);
      });
      avant = ici;
    }
  }

  /** La forme des triangles pleins, et celle des voiles (les mêmes sommets) ; `null` : il n'y en a pas. */
  geometries(): (BufferGeometry | null)[] {
    if (!this.pos.length) return [null, null];
    const [position, color] = [new Float32BufferAttribute(this.pos, 3), new Float32BufferAttribute(this.col, 4)];
    const mouv = this.mouv.length ? new Float32BufferAttribute(this.mouv, 4) : null;
    return [this.idx, this.voiles].map((idx) => {
      if (!idx.length) return null;
      const g = new BufferGeometry().setAttribute("position", position).setAttribute("color", color).setIndex(idx);
      return mouv ? g.setAttribute("aMouv", mouv) : g;
    });
  }
}

export const TOUR = Math.PI * 2;
/** Jusqu'où descend un plan sous son horizon (tuiles) : le bas d'une grande montée est toujours couvert. */
export const BAS = 120;

/** Un disque à facettes. */
export const facettes = (x: number, y: number, r: number, n = 11, t = 0): [number, number][] => Array.from({ length: n }, (_, i) => [x + r * Math.cos(t + (i * TOUR) / n), y + r * Math.sin(t + (i * TOUR) / n)]);

/** La part du polygone `p` qui est dans le polygone convexe `c` (les deux tournent dans le sens direct). */
export function decouper(p: Points, c: Points): Points {
  let out = p;
  c.forEach(([ax, ay], i) => {
    const [bx, by] = c[(i + 1) % c.length]!;
    const cote = ([x, y]: readonly [number, number]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const suite: [number, number][] = [];
    out.forEach((q, j) => {
      const r = out[(j + 1) % out.length]!;
      const [dq, dr] = [cote(q), cote(r)];
      if (dq >= 0) suite.push([q[0], q[1]]);
      if (dq * dr < 0) suite.push([q[0] + ((r[0] - q[0]) * dq) / (dq - dr), q[1] + ((r[1] - q[1]) * dq) / (dq - dr)]);
    });
    out = suite;
  });
  return out;
}

/** Une ligne de crête : des points entre `x0` et `x1`, à pas et à hauteur tirés au sort. */
export function crete(r: () => number, x0: number, x1: number, pas: readonly [number, number], hauteur: readonly [number, number]): [number, number][] {
  const p: [number, number][] = [];
  for (let x = x0; ; x += pas[0] + r() * (pas[1] - pas[0])) {
    p.push([x, hauteur[0] + r() * (hauteur[1] - hauteur[0])]);
    if (x > x1) return p;
  }
}

export function hauteurDe(p: Points, x: number): number {
  const i = Math.max(1, p.findIndex((q) => q[0] >= x));
  const [a, b] = [p[i - 1]!, p[i]!];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

const composante = (a: number, b: number, t: number, s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
/** Mélange de deux couleurs (sRGB). */
export const melange = (a: number, b: number, t: number): number => composante(a, b, t, 16) | composante(a, b, t, 8) | composante(a, b, t, 0);
