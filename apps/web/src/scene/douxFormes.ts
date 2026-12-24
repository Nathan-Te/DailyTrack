// Lot TR2 — les formes du rendu doux, à la demande : rochers arrondis, rebords de gros galets, boîtes aux arêtes adoucies, mesas d'horizon, nuages, touffes et
// buissons. De la vraie géométrie, dans des budgets de triangles fixés ici (`docs/regles/web/rendu-doux.md`). Présentation seule.
import { mix, shade, type Builder, type V3 } from "../meshKit";
import { pt, repereSol, type Repere } from "./outils";
import type { TronconRebord } from "./route";

/** Une bande d'une paroi : hauteur (part de la hauteur), largeur (part de la largeur), ton (facteur de la couleur). */
type Bande = readonly [h: number, l: number, ton: number];
/** Larges strates douces : un pied évasé, deux ressauts arrondis, un chapeau biseauté. */
export const STRATES_DOUCES: readonly Bande[] = [
  [0, 1.07, 0.92], [0.14, 1, 1], [0.44, 0.98, 1], [0.5, 0.9, 1.16], [0.56, 0.95, 1.08], [0.84, 0.9, 1.08], [0.95, 0.82, 1.2], [1, 0.66, 1.2],
];

/**
 * Un rocher à section de super-ellipse (un rectangle aux coins ronds) : `cotes` pans, les bandes de `bandes`, un dessus. ≈ `cotes × (2 × bandes - 1)`
 * triangles (10 pans, 8 bandes : 150 ; 8 pans, 5 bandes : 72). `w` et `d` : largeur et profondeur (m), `ride` : l'irrégularité, tirée de `rnd`.
 */
export function rocheRonde(g: Builder, r: Repere, w: number, d: number, h: number, couleur: number, rnd: () => number, cotes = 10, bandes: readonly Bande[] = STRATES_DOUCES, ride = 0.1): void {
  const phase = rnd() * 6;
  const bosses = Array.from({ length: cotes }, () => 1 + (rnd() - 0.5) * 2 * ride);
  const anneaux = bandes.map(([y, l]) =>
    bosses.map((b, k) => {
      const a = (k / cotes) * Math.PI * 2 + Math.PI / cotes;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      // Super-ellipse d'exposant 4 : entre l'ellipse et le rectangle.
      const m = (cs ** 4 + sn ** 4) ** -0.25;
      return pt(r, cs * m * (w / 2) * l * b, y * h + Math.sin(a * 2 + phase) * ride * 0.6 * (y > 0 && y < 1 ? 1 : 0), sn * m * (d / 2) * l * b);
    }),
  );
  for (let i = 1; i < bandes.length; i++) {
    const c = shade(couleur, bandes[i]![2]);
    for (let k = 0; k < cotes; k++) g.quad(anneaux[i - 1]![k]!, anneaux[i - 1]![(k + 1) % cotes]!, anneaux[i]![(k + 1) % cotes]!, anneaux[i]![k]!, c);
  }
  const haut = anneaux[anneaux.length - 1]!;
  const centre = pt(r, 0, h * 1.03, 0);
  for (let k = 0; k < cotes; k++) g.tri(centre, haut[k]!, haut[(k + 1) % cotes]!, shade(couleur, bandes[bandes.length - 1]![2]));
}

/** Un galet des rebords, vu en coupe : [au-delà du bord (m), hauteur (part), ton]. Le premier point est le pied côté piste. */
const COUPE_FINE: readonly (readonly [number, number, number])[] = [[0.08, -0.5, 0.94], [0.05, 0.5, 1], [0.2, 0.86, 1.14], [0.55, 1, 1.14], [1.0, 0.92, 1.05], [1.35, 0.4, 0.9]];
const COUPE_SIMPLE: readonly (readonly [number, number, number])[] = [[0.08, -0.5, 0.94], [0.06, 0.66, 1], [0.45, 1, 1.14], [1.3, 0.6, 0.95]];
/** Longueur d'un galet (m) : plus long que les blocs d'avant (4,4 m), donc moins d'éléments. */
export const GALET = 6;

/**
 * Le rebord « roche » adouci : des galets de 6 m aux bouts arrondis. Fin (palier 2 et plus) : 38 triangles par galet (6,3 par mètre de rebord) ; simple
 * (palier 1) : 22 (3,7 par mètre). La face tournée vers la piste reste au bord, comme les blocs d'avant : rien n'avance sur la route.
 */
export function rebordDoux(g: Builder, t: TronconRebord, couleurs: readonly [number, number], fin: boolean, regulier = false): void {
  const coupe = fin ? COUPE_FINE : COUPE_SIMPLE;
  const [ox, oz] = t.dehors;
  // Des blocs réguliers un peu plus longs que les pierres (moins d'éléments).
  const long = regulier ? GALET * 1.25 : GALET;
  let u = 0;
  while (u < 1 - 1e-6) {
    const n = Math.floor((t.s + u * t.longueur) / long + 1e-6);
    const u1 = Math.min(1, ((n + 1) * long - t.s) / t.longueur);
    const k = ((n * 2654435761) >>> 0) / 4294967296;
    // Lot TR3 : « régulier » (bordures du Stade, rondins du Rallye, blocs de la Ville) : même hauteur, couleurs alternées ; sinon des pierres inégales.
    const hh = t.hauteur * (regulier ? 1 : 0.95 + k * 0.4);
    const base = couleurs[regulier ? ((n % 2) as 0 | 1) : k < 0.55 ? 0 : 1];
    const retrait = regulier ? 0.1 : 0.05 + k * 0.15;
    const L = u1 - u;
    const bout = Math.min(L / 3, 0.9 / t.longueur);
    // Les bouts arrondis seulement là où le galet commence et finit : un galet coupé par un tronçon (virages) continue à pleine section (lot TR3 : bien moins
    // de triangles, et plus de pincement au milieu des virages).
    const debut = Math.abs(t.s + u * t.longueur - n * long) < 0.01;
    const fini = Math.abs(t.s + u1 * t.longueur - (n + 1) * long) < 0.01;
    const sections: [number, number][] = [...(debut ? ([[u, 0.72], [u + bout, 1]] as [number, number][]) : ([[u, 1]] as [number, number][])), ...(fini ? ([[u1 - bout, 1], [u1, 0.72]] as [number, number][]) : ([[u1, 1]] as [number, number][]))];
    const anneaux = sections.map(([v, e]) =>
      coupe.map(([out, up]): V3 => {
        const o = retrait + 0.6 + (out - 0.6) * e; // les bouts rentrent vers le cœur du galet
        const y = up < 0 ? up : up * hh * e;
        return [t.a[0] + (t.b[0] - t.a[0]) * v + ox * o, t.a[1] + (t.b[1] - t.a[1]) * v + y, t.a[2] + (t.b[2] - t.a[2]) * v + oz * o];
      }),
    );
    for (let i = 1; i < anneaux.length; i++) for (let j = 1; j < coupe.length; j++) g.quad(anneaux[i - 1]![j - 1]!, anneaux[i]![j - 1]!, anneaux[i]![j]!, anneaux[i - 1]![j]!, shade(base, coupe[j]![2]));
    for (const a of [...(debut ? [anneaux[0]!] : []), ...(fini ? [anneaux[anneaux.length - 1]!] : [])]) for (let j = 2; j < coupe.length; j++) g.tri(a[0]!, a[j - 1]!, a[j]!, base);
    u = u1;
  }
}

/**
 * La boîte aux arêtes biseautées, à la place de `boite` pour les portiques, panneaux, tribunes et barrières d'un thème doux : 6 faces, 12 biseaux, 8 coins
 * (44 triangles au lieu de 12), entièrement dans la boîte d'origine. Une pièce mince (moins de 25 cm) garde ses arêtes.
 */
export function boiteDouce(this: Builder, r: Repere, g0: number, g1: number, h0: number, h1: number, a0: number, a1: number, couleur: number, cotes = couleur, dessous = false): void {
  const lim = [[Math.min(g0, g1), Math.max(g0, g1)], [Math.min(h0, h1), Math.max(h0, h1)], [Math.min(a0, a1), Math.max(a0, a1)]] as const;
  const mince = Math.min(...lim.map(([x, y]) => y - x));
  if (mince < 0.25) {
    const P = (i: number, j: number, k: number) => pt(r, lim[0][i]!, lim[1][j]!, lim[2][k]!);
    this.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), couleur);
    this.quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), cotes);
    this.quad(P(1, 0, 1), P(0, 0, 1), P(0, 1, 1), P(1, 1, 1), cotes);
    this.quad(P(0, 0, 1), P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), cotes);
    this.quad(P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), cotes);
    if (dessous) this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 0, 0), P(0, 0, 0), cotes);
    return;
  }
  const c = Math.min(0.18, mince * 0.28);
  // Un point d'un coin : sur la face `axe`, les deux autres coordonnées rentrées de `c`. `s` : 0 ou 1 par axe.
  const P = (axe: number, s: readonly number[]) => {
    // Sans dessous, les côtés descendent jusqu'au pied : pas de biseau en bas (sinon la boîte flottait de 18 cm, lot TR3).
    const v = [0, 1, 2].map((i) => lim[i]![s[i]!]! + (i === axe || (i === 1 && !s[i] && !dessous) ? 0 : s[i] ? -c : c));
    return pt(r, v[0]!, v[1]!, v[2]!);
  };
  const s3 = (axe: number, val: number, i: number, a: number, j: number, b: number) => {
    const s = [0, 0, 0];
    s[axe] = val;
    s[i] = a;
    s[j] = b;
    return s;
  };
  for (let axe = 0; axe < 3; axe++) {
    const [i, j] = [(axe + 1) % 3, (axe + 2) % 3];
    for (const val of [0, 1]) {
      if (axe === 1 && val === 0 && !dessous) continue;
      this.quad(P(axe, s3(axe, val, i, 0, j, 0)), P(axe, s3(axe, val, i, 1, j, 0)), P(axe, s3(axe, val, i, 1, j, 1)), P(axe, s3(axe, val, i, 0, j, 1)), axe === 1 && val === 1 ? couleur : cotes);
    }
    // Les biseaux le long de l'axe : entre la face `i` et la face `j`.
    for (const a of [0, 1]) {
      for (const b of [0, 1]) {
        if (!dessous && ((i === 1 && a === 0) || (j === 1 && b === 0))) continue;
        const bas = s3(axe, 0, i, a, j, b);
        const haut = s3(axe, 1, i, a, j, b);
        this.quad(P(i, bas), P(i, haut), P(j, haut), P(j, bas), (i === 1 && a === 1) || (j === 1 && b === 1) ? mix(couleur, cotes, 0.5) : cotes);
      }
    }
  }
  for (const a of [0, 1]) for (const b of dessous ? [0, 1] : [1]) for (const d of [0, 1]) this.tri(P(0, [a, b, d]), P(1, [a, b, d]), P(2, [a, b, d]), b ? mix(couleur, cotes, 0.5) : cotes);
}

/** Une boule à facettes aplatie (`n` pans, trois anneaux) : buisson (6 pans : 24 triangles) ou bouffée de nuage (8 pans : 32 triangles). */
export function boule(g: Builder, x: number, y: number, z: number, rx: number, ry: number, n: number, bas: number, haut: number): void {
  const anneau = (h: number, l: number): V3[] => Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * Math.PI * 2 + h) * rx * l, y + h * ry, z + Math.sin((k / n) * Math.PI * 2 + h) * rx * l]);
  const a = anneau(-0.55, 0.82);
  const b = anneau(0.15, 1);
  const c = anneau(0.75, 0.62);
  const sommet: V3 = [x, y + ry, z];
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    g.quad(a[k]!, a[k1]!, b[k1]!, b[k]!, bas);
    g.quad(b[k]!, b[k1]!, c[k1]!, c[k]!, mix(bas, haut, 0.6));
    g.tri(sommet, c[k]!, c[k1]!, haut);
  }
}

/** Un buisson rond **posé** : le bas de la boule est à `y` (rien sous le sol). */
export function buisson(g: Builder, x: number, y: number, z: number, rx: number, ry: number, n: number, bas: number, haut: number): void {
  boule(g, x, y + ry * 0.55, z, rx, ry, n, bas, haut);
}

/** Une touffe d'herbe sèche : sept brins (7 triangles). */
export function touffe(g: Builder, x: number, y: number, z: number, h: number, couleur: number, rnd: () => number): void {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rnd();
    const [cs, sn] = [Math.cos(a), Math.sin(a)];
    const l = h * (0.7 + rnd() * 0.5);
    g.tri([x - sn * 0.09, y, z + cs * 0.09], [x + sn * 0.09, y, z - cs * 0.09], [x + cs * l * 0.55, y + l, z + sn * l * 0.55], i % 2 ? couleur : shade(couleur, 1.12));
  }
}

/** Trois plans de mesas rondes à l'horizon, à la place des prismes (autour de l'origine : le groupe suit la caméra). ≈ 6 800 triangles. */
export function mesasHorizon(g: Builder, teintes: readonly [proche: number, moyen: number, loin: number], rnd: () => number): void {
  const plans = [
    { n: 22, r: 230, h: 14, sh: 16, w: 40, sw: 34, c: teintes[0] },
    { n: 26, r: 320, h: 34, sh: 46, w: 52, sw: 50, c: teintes[1] },
    { n: 20, r: 430, h: 60, sh: 70, w: 90, sw: 70, c: teintes[2] },
  ];
  const bandes: readonly Bande[] = [[0, 1.12, 0.95], [0.45, 1, 1], [0.55, 0.9, 1.1], [0.9, 0.86, 1.06], [1, 0.7, 1.12]];
  for (const p of plans) {
    for (let i = 0; i < p.n; i++) {
      const t = ((i + rnd() * 0.7) / p.n) * Math.PI * 2;
      const r = p.r + rnd() * 35;
      const w = p.w + rnd() * p.sw;
      const rep = repereSol(Math.cos(t) * r, -12, Math.sin(t) * r, -t); // large le long de l'horizon
      rocheRonde(g, rep, w * 0.55, w, p.h + rnd() * p.sh, shade(p.c, 0.94 + rnd() * 0.12), rnd, 9, bandes, 0.14);
    }
  }
}

/** De gros nuages doux : sept amas de cinq bouffées (≈ 1 100 triangles), peints à plat (blanc dessus, lavande dessous). */
export function nuagesDoux(g: Builder, clair: number, sombre: number, rnd: () => number): void {
  for (let i = 0; i < 7; i++) {
    const t = ((i + rnd() * 0.8) / 7) * Math.PI * 2;
    const r = 300 + rnd() * 80;
    const [x, z] = [Math.cos(t) * r, Math.sin(t) * r];
    const y = 95 + rnd() * 70;
    const s = 13 + rnd() * 10;
    for (let k = 0; k < 5; k++) {
      const d = (k - 2) * s * 0.95;
      const gros = 1 - Math.abs(k - 2) * 0.22 + rnd() * 0.15;
      boule(g, x - Math.sin(t) * d, y + (k === 2 ? s * 0.25 : 0), z + Math.cos(t) * d, s * 1.25 * gros, s * 0.75 * gros, 8, sombre, clair);
    }
  }
}

// --- Lot TR3 — les formes des thèmes de jour -----------------------------------------------------------------------------------

/** Un arbre en boules : un tronc et `n` boules de feuillage (5 + n × 40 triangles environ, `pans` = 8). */
export function arbreBoule(g: Builder, x: number, y: number, z: number, h: number, verts: readonly [number, number], rnd: () => number, n = 2, pans = 7): void {
  g.prism(x, y, z, h * 0.06, h * 0.045, h * 0.5, 5, 0x7a5436, 0x7a5436);
  const r = h * 0.27;
  for (let i = 0; i < n; i++) {
    const dx = i ? (rnd() - 0.5) * r * 1.5 : 0;
    const dz = i ? (rnd() - 0.5) * r * 1.5 : 0;
    boule(g, x + dx, y + h * 0.66 + (i ? -r * 0.35 : 0), z + dz, r * (i ? 0.7 : 1), r * (i ? 0.65 : 0.95), pans, verts[0], verts[1]);
  }
}

/** Un sapin aux étages arrondis : trois cloches à `pans` pans qui se chevauchent, la pointe douce (≈ 3 × 3 × `pans` triangles). */
export function sapinRond(g: Builder, x: number, y: number, z: number, h: number, vert: number, pans = 7, etages = 3): void {
  g.prism(x, y, z, h * 0.04, h * 0.035, h * 0.2, 5, 0x5e3f2a, 0x5e3f2a);
  const k = 3 / etages; // moins d'étages (au loin) : plus hauts, plus espacés
  for (let t = 0; t < etages; t++) {
    const r = h * (0.24 - t * 0.055 * k);
    const base = y + h * (0.14 + t * 0.24 * k);
    g.prism(x, base, z, r, r * 0.62, h * 0.17 * k, pans, shade(vert, 0.82 + t * 0.08), shade(vert, 1 + t * 0.08), t * 0.4);
    g.prism(x, base + h * 0.17 * k, z, r * 0.62, t === etages - 1 ? 0.04 : r * 0.28, h * 0.17 * k, pans, shade(vert, 1 + t * 0.08), shade(vert, 1.2 + t * 0.06), t * 0.4);
  }
}

type Teintes = readonly [proche: number, moyen: number, loin: number];
/** Trois plans autour de l'origine : angle et rayon de la pièce `i` sur `n`. */
const autour = (i: number, n: number, r: number, rnd: () => number): [number, number, number] => {
  const t = ((i + rnd() * 0.7) / n) * Math.PI * 2;
  const d = r + rnd() * 30;
  return [Math.cos(t) * d, Math.sin(t) * d, t];
};

/** Des collines rondes (Campagne), avec quelques arbres en boules sur la plus proche. */
export function collinesHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  const plans = [[20, 240, 18, 14, 55, 30, teintes[0]], [22, 330, 34, 24, 80, 40, teintes[1]], [18, 440, 55, 45, 120, 60, teintes[2]]] as const;
  for (const [p, [n, r, h, sh, w, sw, c]] of plans.entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z] = autour(i, n, r, rnd);
      const haut = h + rnd() * sh;
      const large = w + rnd() * sw;
      boule(g, x, -12, z, large, haut, 12, shade(c, 0.94), shade(c, 1.06 + rnd() * 0.05));
      if (p === 0) for (let k = 0; k < 3; k++) boule(g, x * 0.9 + (rnd() - 0.5) * 40, -3 + rnd() * 3, z * 0.9 + (rnd() - 0.5) * 40, 5 + rnd() * 3, 6 + rnd() * 3, 7, shade(c, 0.7), shade(c, 0.86));
    }
  }
}

/** La forêt à l'horizon (Rallye) : des rangées de sapins en pointe sur des crêtes sombres. */
export function foretHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  const plans = [[110, 235, 20, 12, teintes[0]], [120, 315, 34, 20, teintes[1]], [44, 430, 40, 30, teintes[2]]] as const;
  for (const [p, [n, r, h, sh, c]] of plans.entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z] = autour(i, n, r, rnd);
      const haut = h + rnd() * sh;
      if (p === 2) boule(g, x, -14, z, 70 + rnd() * 50, haut + 20, 10, c, shade(c, 1.08));
      else {
        g.prism(x, -12, z, haut * 0.32, haut * 0.12, haut * 0.7, 6, shade(c, 0.92), c, rnd() * 3);
        g.prism(x, -12 + haut * 0.6, z, haut * 0.2, 0.1, haut * 0.55, 6, c, shade(c, 1.12), rnd() * 3);
      }
    }
  }
}

/** Les tribunes et les mâts d'éclairage (Stade) devant des collines boisées. */
export function stadeHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  for (let i = 0; i < 18; i++) {
    const [x, z, t] = autour(i, 18, 250, rnd);
    const rep = repereSol(x, -12, z, -t);
    const w = 34 + rnd() * 18;
    const h = 13 + rnd() * 6;
    rocheRonde(g, rep, 14, w, h, 0xdfe6ee, rnd, 12, [[0, 1, 0.9], [0.55, 1, 1], [1, 0.92, 1.05]], 0);
    // La foule : trois rangs de couleurs, puis le toit.
    for (let k = 0; k < 3; k++) rocheRonde(g, repereSol(x * 0.965, -12 + h * (0.28 + k * 0.2), z * 0.965, -t), 2, w * 0.9, h * 0.13, [0x3f78c8, 0xf0cf4a, 0xd0505a][(k + i) % 3]!, rnd, 8, [[0, 1, 1], [1, 1, 1.1]], 0);
    rocheRonde(g, repereSol(x * 0.98, -12 + h * 1.12, z * 0.98, -t), 18, w * 1.06, 2, teintes[0], rnd, 10, [[0, 1, 0.85], [1, 0.96, 1.1]], 0);
    if (i % 3 === 0) {
      g.prism(x * 1.02, -12, z * 1.02, 0.9, 0.7, 48, 5, 0xc4ced8, 0xc4ced8);
      rocheRonde(g, repereSol(x * 1.015, 35, z * 1.015, -t), 3, 11, 5, 0xf3f6fa, rnd, 8, [[0, 1, 1], [1, 0.9, 1.1]], 0);
    }
  }
  for (let i = 0; i < 24; i++) {
    const [x, z] = autour(i, 24, 380, rnd);
    boule(g, x, -14, z, 60 + rnd() * 50, 30 + rnd() * 25, 10, shade(teintes[1], 0.94), shade(i % 2 ? teintes[1] : teintes[2], 1.06));
  }
}

/** La ville au loin : des tours aux angles adoucis sur trois plans, leurs étages vitrés qui prennent le ciel. */
export function villeHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  const plans = [[34, 240, 18, 26, teintes[0]], [34, 320, 30, 40, teintes[1]], [30, 430, 45, 55, teintes[2]]] as const;
  for (const [p, [n, r, h, sh, c]] of plans.entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z, t] = autour(i, n, r, rnd);
      const haut = h + rnd() * sh;
      const w = 14 + rnd() * 16;
      rocheRonde(g, repereSol(x, -12, z, -t), w * 0.7, w, haut, shade(c, 0.93 + rnd() * 0.14), rnd, 8, [[0, 1, 0.95], [0.96, 1, 1.05], [1, 0.9, 1.12]], 0);
      if (p < 2) for (let y = 7; y < haut - 4; y += 7) rocheRonde(g, repereSol(x, -12 + y, z, -t), w * 0.72, w * 1.02, 2.4, mix(0x8fb4dd, 0xffd9b0, Math.min(1, y / haut)), rnd, 8, [[0, 1, 1], [1, 1, 1]], 0);
    }
  }
}

// --- Lot TR4 — les horizons du Lagon, du Col et de la Banquise, le palmier ------------------------------------------------------

/** Un palmier rond : un tronc courbe en trois tronçons à cinq pans, sept palmes pliées (2 triangles chacune) et deux noix (≈ 70 triangles). */
export function palmierDoux(g: Builder, x: number, y: number, z: number, h: number, rnd: () => number): void {
  const a = rnd() * Math.PI * 2;
  let [px, py, pz] = [x, y, z];
  for (let i = 0; i < 3; i++) {
    const [nx, ny, nz] = [px + Math.cos(a) * h * 0.04 * (i + 1), py + h / 3, pz + Math.sin(a) * h * 0.04 * (i + 1)];
    const bas: V3[] = [];
    const haut: V3[] = [];
    for (let k = 0; k < 5; k++) {
      const t = (k / 5) * Math.PI * 2;
      bas.push([px + Math.cos(t) * (0.28 - i * 0.04), py, pz + Math.sin(t) * (0.28 - i * 0.04)]);
      haut.push([nx + Math.cos(t) * (0.24 - i * 0.04), ny, nz + Math.sin(t) * (0.24 - i * 0.04)]);
    }
    for (let k = 0; k < 5; k++) g.quad(bas[k]!, bas[(k + 1) % 5]!, haut[(k + 1) % 5]!, haut[k]!, i % 2 ? 0x8a6842 : 0x9a7850);
    [px, py, pz] = [nx, ny, nz];
  }
  const long = Math.min(3.4, h * 0.5);
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * Math.PI * 2 + rnd() * 0.3;
    const [cs, sn] = [Math.cos(t), Math.sin(t)];
    const m = (e: number): V3 => [px + cs * long * 0.55 - sn * e, py + long * 0.2, pz + sn * long * 0.55 + cs * e];
    const bout: V3 = [px + cs * long, py - long * (0.22 + rnd() * 0.15), pz + sn * long];
    const vert = i % 2 ? 0x2f9a48 : 0x52b852;
    g.tri([px, py + 0.1, pz], m(0.55), m(-0.55), vert);
    g.tri(m(0.55), bout, m(-0.55), shade(vert, 0.9));
  }
  for (const s of [-0.22, 0.22]) boule(g, px + s, py - 0.25, pz, 0.24, 0.24, 5, 0x6a4a28, 0x8a6434);
}

/** Des îlots ronds à l'horizon (Lagon) : une plage blonde, un dôme de verdure, quelques palmiers sur le plan proche, des voiles blanches. */
export function lagonHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  const plans = [[9, 240, 10, teintes[0]], [12, 330, 18, teintes[1]], [14, 440, 30, teintes[2]]] as const;
  for (const [p, [n, r, h, c]] of plans.entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z] = autour(i, n, r, rnd);
      const large = 20 + rnd() * 24 + p * 10;
      const haut = h + rnd() * h;
      boule(g, x, -13, z, large * 1.25, 4 + p, 12, p ? shade(c, 1.12) : 0xe8cc8c, p ? shade(c, 1.2) : 0xf4dca0);
      boule(g, x, -10, z, large * 0.8, haut, 12, shade(c, 0.9), shade(c, 1.1));
      if (p === 0) for (let k = 0; k < 2; k++) palmierDoux(g, x + (rnd() - 0.5) * large, -10 + haut * 0.6, z + (rnd() - 0.5) * large, 14 + rnd() * 6, rnd);
    }
  }
  for (let i = 0; i < 8; i++) {
    const [x, z, t] = autour(i, 8, 280, rnd);
    const [cs, sn] = [-Math.sin(t) * 5, Math.cos(t) * 5];
    g.tri([x, -8, z], [x, 8 + rnd() * 4, z], [x + cs, -8, z + sn], 0xffffff);
    g.box(x - 3, -12, z - 3, x + 3, -9, z + 3, 0xf4efe2);
  }
}

/** Un sommet aux grands pans doux : des anneaux qui se resserrent, la roche en bas, la neige au-dessus d'une limite inégale. */
function pic(g: Builder, x: number, z: number, r: number, h: number, roc: number, neige: number, rnd: () => number, pans = 11): void {
  const profil = [[0, 1.15], [0.3, 0.74], [0.56, 0.47], [0.8, 0.22], [1, 0.03]] as const;
  const phase = rnd() * 6;
  const bosses = Array.from({ length: pans }, () => 0.82 + rnd() * 0.36);
  const anneaux = profil.map(([y, l], i) =>
    bosses.map((b, k): V3 => {
      const a = (k / pans) * Math.PI * 2 + phase + i * 0.12;
      return [x + Math.cos(a) * r * l * b, -12 + h * y * (i && i < 4 ? 0.9 + bosses[(k + i) % pans]! * 0.1 : 1), z + Math.sin(a) * r * l * b];
    }),
  );
  for (let i = 1; i < profil.length; i++) {
    for (let k = 0; k < pans; k++) {
      const k1 = (k + 1) % pans;
      const blanc = i > 2 || (i === 2 && bosses[k]! > 1);
      g.quad(anneaux[i - 1]![k]!, anneaux[i - 1]![k1]!, anneaux[i]![k1]!, anneaux[i]![k]!, shade(blanc ? neige : roc, 0.94 + (k % 3) * 0.04));
    }
  }
}

/** Le Col : des collines boisées, puis deux plans de sommets enneigés. */
export function colHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  for (let i = 0; i < 20; i++) {
    const [x, z] = autour(i, 20, 240, rnd);
    boule(g, x, -14, z, 45 + rnd() * 30, 16 + rnd() * 14, 11, shade(teintes[0], 0.92), shade(teintes[0], 1.08));
    for (let k = 0; k < 2; k++) g.prism(x * 0.92 + (rnd() - 0.5) * 36, -8, z * 0.92 + (rnd() - 0.5) * 36, 4 + rnd() * 2, 0.2, 14 + rnd() * 8, 6, shade(teintes[0], 0.66), shade(teintes[0], 0.8));
  }
  for (const [n, r, h, sh, c] of [[13, 330, 70, 45, teintes[1]], [12, 440, 110, 55, teintes[2]]] as const) {
    for (let i = 0; i < n; i++) {
      const [x, z] = autour(i, n, r, rnd);
      pic(g, x, z, 70 + rnd() * 40, h + rnd() * sh, c, 0xf6f9fe, rnd);
    }
  }
}

/** La Banquise : des icebergs arrondis, à dôme ou à plateau, sur trois plans de plus en plus pâles. */
export function banquiseHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  const plans = [[18, 240, 16, 14, 30, teintes[0]], [20, 330, 24, 22, 50, teintes[1]], [18, 440, 36, 30, 80, teintes[2]]] as const;
  const BANDES: readonly Bande[] = [[0, 1.1, 0.86], [0.18, 1, 1], [0.62, 0.86, 1.1], [0.88, 0.64, 1.24], [1, 0.3, 1.28]];
  for (const [n, r, h, sh, w, c] of plans) {
    for (let i = 0; i < n; i++) {
      const [x, z, t] = autour(i, n, r, rnd);
      const large = w + rnd() * w;
      const haut = (h + rnd() * sh) * (i % 3 === 0 ? 0.5 : 1);
      rocheRonde(g, repereSol(x, -12, z, -t), large * 0.6, large, haut, c, rnd, 10, BANDES, 0.12);
      if (i % 3 === 1) boule(g, x + Math.sin(t) * large * 0.5, -10, z - Math.cos(t) * large * 0.5, large * 0.3, haut * 0.9, 9, c, shade(c, 1.25));
    }
  }
}

// --- Lot TR5 — les horizons de la Nuit et du Volcan (le maillage de l'horizon est sans lumière : une fenêtre ou une lave y brille d'elle-même) --------

/** La Nuit : des collines bleues, des tours rondes aux fenêtres allumées sur deux plans, des néons sur quelques toits. */
export function nuitHorizon(g: Builder, teintes: Teintes, rnd: () => number): void {
  for (let i = 0; i < 18; i++) {
    const [x, z] = autour(i, 18, 420, rnd);
    boule(g, x, -14, z, 70 + rnd() * 60, 28 + rnd() * 34, 11, teintes[2], shade(teintes[2], 1.15));
  }
  for (const [p, [n, r, h, sh, c]] of ([[22, 250, 16, 24, teintes[0]], [20, 340, 28, 40, teintes[1]]] as const).entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z, t] = autour(i, n, r, rnd);
      const haut = h + rnd() * sh;
      const w = 12 + rnd() * 12;
      rocheRonde(g, repereSol(x, -12, z, -t), w * 0.7, w, haut, c, rnd, 8, [[0, 1, 0.9], [0.94, 1, 1.05], [1, 0.82, 1.2]], 0);
      // Les fenêtres, sur la face tournée vers la piste.
      const [ux, uz] = [Math.cos(t), Math.sin(t)];
      for (let y = 3; y < haut - 14; y += 5) {
        for (const k of [-0.22, 0.22]) {
          if (rnd() < 0.55) continue;
          const [fx, fz] = [x - ux * (w * 0.36 + 0.4) - uz * k * w, z - uz * (w * 0.36 + 0.4) + ux * k * w];
          const [dx, dz] = [-uz * 0.9, ux * 0.9];
          const lampe = rnd() < 0.8 ? 0xffd48a : 0x8fe0ff;
          g.quad([fx - dx, y, fz - dz], [fx + dx, y, fz + dz], [fx + dx, y + 2, fz + dz], [fx - dx, y + 2, fz - dz], p ? shade(lampe, 0.7) : lampe);
        }
      }
      if (p === 0 && i % 5 === 0) rocheRonde(g, repereSol(x, -12 + haut, z, -t), w * 0.5, w * 0.8, 1.2, i % 2 ? 0xff5ad0 : 0x4ae8ff, rnd, 8, [[0, 1, 1], [1, 0.9, 1]], 0);
    }
  }
}

/** Le Volcan : des cônes de basalte aux grands pans doux sur trois plans ; au cratère, la lave qui rougeoie, et sur un sur deux sa coulée. `crateres` : où la fumée monte. */
export function volcanHorizon(g: Builder, teintes: Teintes, rnd: () => number, crateres?: [number, number, number, number][]): void {
  const plans = [[9, 260, 34, 26, teintes[0]], [11, 350, 56, 34, teintes[1]], [13, 450, 72, 44, teintes[2]]] as const;
  for (const [p, [n, r, h, sh, c]] of plans.entries()) {
    for (let i = 0; i < n; i++) {
      const [x, z, t] = autour(i, n, r, rnd);
      const haut = h + rnd() * sh;
      const large = haut * (1.5 + rnd() * 0.6);
      const sommet = -12 + haut;
      const profil = [[0, 1], [0.3, 0.6], [0.62, 0.36], [1, 0.17]] as const;
      const phase = rnd() * 6;
      const bosses = Array.from({ length: 11 }, () => 0.88 + rnd() * 0.24);
      const anneaux = profil.map(([y, l]) => bosses.map((b, k): V3 => [x + Math.cos((k / 11) * Math.PI * 2 + phase) * large * l * b, -12 + haut * y, z + Math.sin((k / 11) * Math.PI * 2 + phase) * large * l * b]));
      for (let j = 1; j < profil.length; j++) for (let k = 0; k < 11; k++) g.quad(anneaux[j - 1]![k]!, anneaux[j - 1]![(k + 1) % 11]!, anneaux[j]![(k + 1) % 11]!, anneaux[j]![k]!, shade(c, 0.9 + (k % 3) * 0.1 + j * 0.05));
      const bord = anneaux[3]!;
      for (let k = 0; k < 11; k++) g.tri([x, sommet - 2, z], bord[k]!, bord[(k + 1) % 11]!, p === 2 ? 0xc8381a : 0xffa01a);
      if (p < 2 && i % 2 === 0) {
        // La coulée, sur le flanc tourné vers la piste : un ruban clair qui s'élargit en descendant.
        const face = t + Math.PI;
        const q = (y: number, l: number, e: number): V3 => [x + Math.cos(face) * (large * l * 1.14) - Math.sin(face) * e, -12 + haut * y, z + Math.sin(face) * (large * l * 1.14) + Math.cos(face) * e];
        for (let j = 1; j < profil.length; j++) {
          const [y0, l0] = profil[j - 1]!;
          const [y1, l1] = profil[j]!;
          const e = (y: number) => large * 0.008 + (1 - y) * large * 0.022;
          const serpente = (y: number) => Math.sin(y * 11 + phase) * large * 0.06 * (1 - y);
          g.quad(q(y0, l0, serpente(y0) - e(y0)), q(y0, l0, serpente(y0) + e(y0)), q(y1, l1, serpente(y1) + e(y1)), q(y1, l1, serpente(y1) - e(y1)), j === 1 ? 0xc81410 : j === 2 ? 0xd83010 : 0xffa01a);
        }
      }
      if (p < 2 && i % 3 === 0) crateres?.push([x, sommet, z, large * 0.17]);
    }
  }
}
