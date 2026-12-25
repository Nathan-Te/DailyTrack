// Lot TR6 — **les voitures du rendu doux** : la même voiture (mêmes plans, mêmes clés, mêmes roues aux points de contact), construite autrement — une caisse aux courbes
// continues, des ailes rondes, des pièces aux coins arrondis, des roues plus rondes, une peinture qui reflète le ciel du thème. Chargé à la demande avec `douxJeu.ts` ; ce
// module pose sa recette dans `RENDU_DOUX` (`voiture/pieces.ts`), que le constructeur commun lit : sans elle (la production), rien ne change. **Présentation seule.**
// Règle : `docs/regles/web/rendu-doux.md`, « Les voitures ».
import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from "three";
import { coqueDe, etapesDesCoins, profilTole, RAYONS_TOLE, type Coque } from "../voiture/surfaces";
import type { Cle, PlanRoue } from "../voiture/forme";
import { LIVREE } from "../voiture/livree";
import type { Contexte, FabriqueMateriaux, Matieres, ModeleId, PlanVoiture } from "../voiture/modele";
import { finiParSommet, RENDU_DOUX, srgb, type Fini, type Pieces, type RecetteDouce, type V3 } from "../voiture/pieces";

type Pt = readonly [number, number];
const { PI, abs, cos, hypot, max, min, sin, sqrt } = Math;
const mele = (a: number, b: number, t: number) => a + (b - a) * t;

// --- La caisse : des courbes continues d'une clé à l'autre -----------------------------------------------------------------------------------

/** Le rayon (m) d'au moins chaque point du profil : le flanc et l'épaule roulent, le pied de vitre et les encadrements restent francs. */
const RAYONS_DOUX: readonly number[] = [0, 0.07, 0.08, 0.2, 0.075, 0.02, 0, 0, 0.05, 0.12, 0];
/** Ce qu'un modèle garde de carré : la part des rayons doux (1 : tout). Le pick-up et le fourgon sont des boîtes, on ne les fond pas. */
const RONDEUR: Partial<Record<ModeleId, number>> = { F: 0.6, D: 0.8, I: 0.9 };
/** Deux clés plus proches que cela (m) : un mur (benne, poste ouvert), relié droit. */
const MUR = 0.13;

/** Les sections de la caisse à toute avance `z` : une cubique monotone par point (jamais plus haute que ses clés), avec un pli au pied du pare-brise et de la lunette. */
export function courbes(cles: readonly Cle[], plis: readonly number[]): (z: number) => Cle {
  const n = cles.length;
  const Z = cles.map((c) => c.z);
  const mur = (i: number) => Z[i + 1]! - Z[i]! < MUR;
  const pli = (i: number) => i === 0 || i === n - 1 || mur(i - 1) || mur(i) || plis.some((p) => abs(p - Z[i]!) < 0.02);
  // Les pentes à gauche et à droite de chaque clé.
  const pentes = cles[0]!.pts.map((_, k) =>
    [0, 1].map((axe) => {
      const v = cles.map((c) => c.pts[k]![axe]!);
      const d = v.slice(1).map((x, i) => (x - v[i]!) / (Z[i + 1]! - Z[i]!));
      return v.map((_, i): [number, number] => {
        if (pli(i)) return [d[i - 1] ?? d[0]!, d[i] ?? d[n - 2]!];
        const [a, b] = [d[i - 1]!, d[i]!];
        const h0 = Z[i]! - Z[i - 1]!, h1 = Z[i + 1]! - Z[i]!;
        const m = a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
        return [m, m];
      });
    }),
  );
  return (z) => {
    let i = 0;
    while (i < n - 2 && z > Z[i + 1]!) i++;
    const h = Z[i + 1]! - Z[i]!;
    const t = max(0, min(1, (z - Z[i]!) / h));
    const pt = (k: number, axe: 0 | 1) => {
      const a = cles[i]!.pts[k]![axe], b = cles[i + 1]!.pts[k]![axe];
      const m0 = pentes[k]![axe]![i]![1] * h, m1 = pentes[k]![axe]![i + 1]![0] * h;
      return a * (1 + 2 * t) * (1 - t) * (1 - t) + m0 * t * (1 - t) * (1 - t) + b * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
    };
    return { z, pts: cles[0]!.pts.map((_, k) => [pt(k, 0), pt(k, 1)] as Pt) };
  };
}

/** Les coins d'un profil en arcs, toujours le même nombre de points ; `seg` : le rang d'origine de chaque tronçon. */
function arrondi(pts: readonly Pt[], rayons: readonly number[], etapes: readonly number[]): { pts: [number, number][]; seg: number[] } {
  const out: [number, number][] = [[pts[0]![0], pts[0]![1]]];
  const seg: number[] = [];
  for (let k = 1; k < pts.length; k++) {
    const P = pts[k]!;
    const m = k < pts.length - 1 ? (etapes[k] ?? 0) : 0;
    if (!m) {
      out.push([P[0], P[1]]);
      seg.push(k - 1);
      continue;
    }
    const [A, B] = [pts[k - 1]!, pts[k + 1]!];
    const l0 = hypot(A[0] - P[0], A[1] - P[1]) || 1, l1 = hypot(B[0] - P[0], B[1] - P[1]) || 1;
    const t = min(rayons[k]!, 0.48 * l0, 0.48 * l1);
    for (let j = 0; j <= m; j++) {
      const u = j / m;
      const q = (i: 0 | 1) => (1 - u) * (1 - u) * (P[i] + ((A[i] - P[i]) / l0) * t) + 2 * (1 - u) * u * P[i] + u * u * (P[i] + ((B[i] - P[i]) / l1) * t);
      out.push([q(0), q(1)]);
      seg.push(j <= m / 2 ? k - 1 : k);
    }
  }
  return { pts: out, seg };
}

/** Le resserrement des bouts, en part de leur longueur (les phares et les feux comptent ces sections : `Coque.ruban`). */
const PAS = [[0, 0.13, 0.48], [0, 0.1, 0.28, 0.6]] as const;
/** Largeur (m) de l'encadrement d'une vitre. */
const FILET = 0.035;

export function caisseDouce(p: Pieces, plan: PlanVoiture, c: Contexte): Coque {
  const fin = c.palier > 1;
  const { m } = c;
  const { vitres, pareBrise, lunette } = plan.zones;
  const cles = plan.cles.map(profilTole);
  const [z0, zf] = [cles[0]!.z, cles[cles.length - 1]!.z];
  const de = courbes(cles, [pareBrise[1], lunette[0]]);
  const [ra, rf] = [plan.tole!.boutArriere, plan.tole!.boutAvant];
  // Où couper : les clés, les limites des vitres, les bouts, puis des sections de plus là où une travée est longue.
  const dans = (z: number) => z > z0 + ra * 0.6 + 0.01 && z < zf - rf * 0.6 - 0.01;
  const zs = [vitres, ...(fin ? [pareBrise, lunette] : [])].flatMap(([a, b]) => [a, a + FILET, b - FILET, b]).filter(dans);
  const pas = PAS[fin ? 1 : 0];
  zs.push(...pas.map((u) => z0 + u * ra), ...pas.map((u) => zf - u * rf));
  // Une clé toute proche d'une autre coupe n'apporte rien (la courbe passe quand même par elle) — sauf un mur ou un pli, gardés tels quels.
  const net = (i: number) => cles.some((k, j) => j !== i && abs(k.z - cles[i]!.z) < MUR) || abs(cles[i]!.z - pareBrise[1]) < 0.02;
  cles.forEach((k, i) => dans(k.z) && (net(i) || !zs.some((z) => abs(z - k.z) < (fin ? 0.05 : 0.11))) && zs.push(k.z));
  zs.sort((a, b) => a - b);
  const travee = fin ? 0.22 : 0.52;
  const zz: number[] = [];
  for (const z of zs) {
    const a = zz[zz.length - 1];
    if (a !== undefined) {
      if (z - a < 0.012) continue;
      const n = Math.ceil((z - a) / travee);
      for (let k = 1; k < n; k++) zz.push(a + ((z - a) * k) / n);
    }
    zz.push(z);
  }
  const sections = zz.map((z): Cle => {
    const s = de(z);
    const u = min(1, (z - z0) / ra, (zf - z) / rf);
    const f = u >= 1 ? 1 : 0.8 + 0.2 * sqrt(max(0, 1 - (1 - u) * (1 - u)));
    // Le bord du museau et de la poupe roule aussi en hauteur (1,8 cm).
    const creux = u < 0.09 ? 0.018 : 0;
    const [bas, haut] = [min(...s.pts.map((q) => q[1])), max(...s.pts.map((q) => q[1]))];
    return { z, pts: s.pts.map(([x, y]): Pt => [x * f, y + (y > haut - 0.02 ? -creux : y < bas + 0.02 ? creux : 0)]) };
  });
  const propres = plan.tole!.rayons ?? RAYONS_TOLE;
  const part = RONDEUR[plan.id] ?? 1;
  const rayons = propres.map((r, k) => max(r, RAYONS_DOUX[k]! * part));
  const etapes = etapesDesCoins(sections, rayons, fin ? 24 : 50).map((e, k) => (fin ? e : k === 1 ? 0 : min(e, k === 4 ? 1 : 2)));
  const prof = sections.map((s) => arrondi(s.pts, rayons, etapes));
  const seg = prof[0]!.seg;
  const verre = (z: number, [a, b]: readonly [number, number]) => (z < a || z > b ? 0 : z > a + FILET && z < b - FILET ? 2 : 1);
  const fini = (rang: number, z: number): Fini => {
    if (rang <= 1) return m.garniture;
    const v = verre(z, vitres);
    if (rang === 5 || rang === 7) return v ? m.cadre : m.peinture;
    if (rang === 6) return v === 2 ? m.vitre : v ? m.cadre : m.peinture;
    const h = rang === 9 ? max(verre(z, pareBrise), verre(z, lunette)) : 0;
    return h === 2 ? m.vitre : h ? (fin ? m.cadre : m.vitre) : m.peinture;
  };
  const groupes = new Map<Fini, Fini>();
  const groupe = (f: Fini): Fini => groupes.get(f) ?? groupes.set(f, { ...f, groupe: p.nouveauGroupe() }).get(f)!;
  for (let s = 0; s + 1 < sections.length; s++) {
    const [za, zb, A, B] = [zz[s]!, zz[s + 1]!, prof[s]!.pts, prof[s + 1]!.pts];
    for (let i = 0; i + 1 < A.length; i++) {
      const f = groupe(fini(seg[i]!, (za + zb) / 2));
      for (const k of [1, -1]) {
        const [a, b, d, e]: V3[] = [[A[i]![0] * k, A[i]![1], za], [A[i + 1]![0] * k, A[i + 1]![1], za], [B[i + 1]![0] * k, B[i + 1]![1], zb], [B[i]![0] * k, B[i]![1], zb]];
        if (k > 0) p.quad(a!, b!, d!, e!, f);
        else p.quad(a!, e!, d!, b!, f);
      }
    }
  }
  const peinture = groupe(m.peinture);
  for (const [k, avant] of [[0, false], [sections.length - 1, true]] as const) {
    const pts = prof[k]!.pts;
    const centre: V3 = [0, pts.reduce((t, q) => t + q[1], 0) / pts.length, zz[k]!];
    for (let i = 0; i + 1 < pts.length; i++)
      for (const s of [1, -1]) {
        const a: V3 = [pts[i]![0] * s, pts[i]![1], zz[k]!];
        const b: V3 = [pts[i + 1]![0] * s, pts[i + 1]![1], zz[k]!];
        if (s > 0 === avant) p.tri(centre, a, b, peinture);
        else p.tri(centre, b, a, peinture);
      }
  }
  const coque = coqueDe(sections, prof);
  // Un phare posé sur une tôle bombée se plie avec elle : le ruban est coupé en hauteur là où la caisse s'écarte de la corde (sinon elle le traverse), sur une grille
  // commune — deux rubans l'un sur l'autre (boîtier, lampe) suivent les mêmes cordes. Aucun ne monte plus haut que le bord roulé de la caisse : il s'y tasse.
  const grille = fin ? 0.035 : 0.05;
  const bords = new Map<number, number>();
  const bord = (bout: 1 | -1): number => {
    const x = (y: number) => coque.bout(bout, y).x || 0;
    if (!bords.has(bout)) {
      const large = max(...Array.from({ length: 30 }, (_, i) => x(0.3 + i * 0.02)));
      let y = 1.3;
      while (y > 0.4 && x(y) < 0.8 * large) y -= 0.005;
      bords.set(bout, y);
    }
    return bords.get(bout)!;
  };
  const ruban: Coque["ruban"] = (q, bout, bas, haut, depart, ...reste) => {
    const lim = bord(bout);
    const tasse = (y: number) => (haut <= lim || y < lim - 0.08 ? y : lim - 0.08 + (y - lim + 0.08) * min(1, 0.08 / (0.08 + max(0.07, haut - lim))));
    const [y0, y1] = [tasse(bas), tasse(haut)];
    const x = (y: number) => coque.bout(bout, y).x;
    const ys = [y0];
    for (let y = (Math.floor(y0 / grille) + 1) * grille; y < y1 - 0.004; y += grille) if (y > y0 + 0.004 && !(abs(x(y) - (x(y - grille) + x(y + grille)) / 2) < 0.002)) ys.push(y);
    ys.push(y1);
    // Le nez plus étroit que le départ à une hauteur, plus large à une autre : la bande perdrait un point en route et se croiserait. Elle part alors du plus étroit.
    const larges = ys.map(x);
    const x0 = larges.some((v) => v <= depart + 1e-4) && larges.some((v) => v > depart + 1e-4) ? min(...larges) - 0.005 : depart;
    for (let k = 0; k + 1 < ys.length; k++) coque.ruban(q, bout, ys[k]!, ys[k + 1]!, x0, ...reste);
  };
  return { ...coque, ruban };
}

// --- Les pièces : coins arrondis, ailes rondes ---------------------------------------------------------------------------------------------

/** Une boîte aux coins arrondis dans son plan (l'axe le plus mince est l'épaisseur) ; `null` : trop petite pour que l'arrondi se voie, elle reste droite. */
function boiteRonde(p: Pieces, y0: number, w0: number, z0: number, z1: number, y1: number, w1: number, t0: number, t1: number, f: Fini, dx: number): boolean {
  const fin = p.palier > 1;
  const dims = [2 * max(w0, w1), abs(y1 - y0), max(z1 - z0, t1 - t0)];
  const ordre = [0, 1, 2].sort((a, b) => dims[a]! - dims[b]!);
  const [e, a, b] = ordre as [number, number, number];
  const moyen = dims[a]!;
  if (moyen < (fin ? 0.06 : f.livree ? 0.12 : 9)) return false;
  // Un point du cube unité (0 à 1 sur chaque axe) dans le tronc de pyramide.
  const P = (u: number[]): V3 => {
    const v = u[1]!;
    return [dx + (u[0]! * 2 - 1) * mele(w0, w1, v), mele(y0, y1, v), mele(mele(z0, t0, v), mele(z1, t1, v), u[2]!)];
  };
  const r = min((f.livree ? 0.42 : 0.16) * moyen, 0.075); // une plaque, un support restent presque carrés
  const pas = fin && moyen > 0.12 && f.livree ? 3 : 1;
  const contour = (retrait: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let q = 0; q < 4; q++)
      for (let k = 0; k <= pas; k++) {
        const t = (q + k / pas) * (PI / 2);
        const cx = q === 0 || q === 3 ? dims[a]! - r : r;
        const cy = q < 2 ? dims[b]! - r : r;
        out.push([(cx + cos(t) * (r - retrait)) / dims[a]!, (cy + sin(t) * (r - retrait)) / dims[b]!]);
      }
    return out;
  };
  const g: Fini = { ...f, groupe: p.nouveauGroupe() };
  const biseau = fin && dims[e]! > 0.035 && moyen > 0.14 && f.livree ? min(0.3 * dims[e]!, 0.014) : 0;
  const couches: [number, [number, number][]][] = biseau ? [[0, contour(biseau)], [biseau / dims[e]!, contour(0)], [1 - biseau / dims[e]!, contour(0)], [1, contour(biseau)]] : [[0, contour(0)], [1, contour(0)]];
  const pt = (couche: number, k: number): V3 => {
    const [h, l] = couches[couche]!;
    const q = l[k % l.length]!;
    const u = [0, 0, 0];
    u[e] = h;
    u[a] = q[0];
    u[b] = q[1];
    return P(u);
  };
  // Le sens des faces : (a, b, e) direct ou non.
  const direct = (b - a + 3) % 3 === 1;
  const n = couches[0]![1].length;
  const tri = (A: V3, B: V3, C: V3) => (direct ? p.tri(A, B, C, g) : p.tri(A, C, B, g));
  const der = couches.length - 1;
  for (let k = 0; k < n; k++) {
    for (let c = 0; c < der; c++) {
      tri(pt(c, k), pt(c, k + 1), pt(c + 1, k + 1));
      tri(pt(c, k), pt(c + 1, k + 1), pt(c + 1, k));
    }
    if (k > 0 && k < n - 1) {
      tri(pt(der, 0), pt(der, k), pt(der, k + 1));
      tri(pt(0, 0), pt(0, k + 1), pt(0, k));
    }
  }
  return true;
}

/** Une aile ronde autour d'une roue, à la place de la lèvre plate : elle sort de la caisse, roule vers l'extérieur et rentre dans un passage sombre. Elle fait tout l'arc, au-dessus du capot compris. */
function aile(p: Pieces, cote: number, x0: number, x1: number, zc: number, yc: number, r0: number, r1: number, a0: number, a1: number, f: Fini, dessous: Fini): void {
  const fin = p.palier > 1;
  const n = fin ? 16 : 10;
  const dehors = max(x1, 1.04);
  const ri = r0 - 0.025;
  const re = r1 - 0.005;
  const d = re - ri;
  // Une aile rapportée (plastique : le pick-up) reste dans l'épaisseur du flanc : plus profonde, elle dépasserait dans la benne.
  const creux = f.livree ? 1 : 0.12;
  const profil: [number, number][] = fin
    ? [[x0 - 0.32 * creux, re - 0.17], [x0 - 0.2 * creux, re - 0.06], [x0 - 0.05 * creux, re - 0.008], [x0 + 0.02, re], [dehors - 0.03, re - d * 0.13], [dehors, re - d * 0.5], [dehors - 0.012, ri]]
    : [[x0 - 0.3 * creux, re - 0.16], [x0 - 0.02, re], [dehors - 0.012, re - d * 0.3], [dehors - 0.008, ri]];
  const g: Fini = { ...f, groupe: p.nouveauGroupe() };
  const s: Fini = { ...dessous, groupe: p.nouveauGroupe() };
  // Le sommet se tasse sous 0,9 m : au-dessus commence le toit du motif bicolore (`cadre.toit`), l'aile garderait une tache claire.
  const P = ([x, r]: readonly [number, number], a: number): V3 => {
    const y = yc + sin(a) * r;
    return [x * cote, y > 0.85 ? 0.85 + (y - 0.85) * 0.4 : y, zc + cos(a) * r];
  };
  const q = (A: V3, B: V3, C: V3, D: V3, h: Fini) => (cote > 0 ? p.quad(A, B, C, D, h) : p.quad(A, D, C, B, h));
  const dernier = profil[profil.length - 1]!;
  const fond: [number, number] = [x0 - 0.2 * creux, min(ri, re - 0.14)]; // sous la tôle de l'aile, sinon le passage sombre la perce
  for (let k = 0; k < n; k++) {
    const a = mele(a0, a1, k / n), b = mele(a0, a1, (k + 1) / n);
    for (let i = 0; i + 1 < profil.length; i++) q(P(profil[i + 1]!, a), P(profil[i + 1]!, b), P(profil[i]!, b), P(profil[i]!, a), g);
    q(P(fond, a), P(fond, b), P(dernier, b), P(dernier, a), s);
  }
}

// --- La roue -------------------------------------------------------------------------------------------------------------------------------

/** Une roue ronde et présente : pneu bombé, jante claire à grosses branches, fond sombre ; le disque et l'étrier aux paliers 2 et 3. Moins de triangles que l'ancienne au palier 1. */
function roueDouce(p: Pieces, cote: number, r: PlanRoue): void {
  const fin = p.palier > 1;
  const n = fin ? 28 : 16;
  const R = r.rayon;
  const w = 0.172;
  const rj = R * min(0.74, r.jante);
  const g = (f: Fini, tourne = true): Fini => ({ ...f, tourne, groupe: p.nouveauGroupe() });
  const P = (x: number, rr: number, a: number): V3 => [x * cote, sin(a) * rr, cos(a) * rr];
  const quad = (A: V3, B: V3, C: V3, D: V3, f: Fini) => (cote > 0 ? p.quad(A, B, C, D, f) : p.quad(A, D, C, B, f));
  /** Une surface de révolution : le profil va de l'intérieur de la voiture vers l'extérieur, puis vers l'axe. */
  const tour = (profil: readonly (readonly [number, number])[], f: Fini, m = n) => {
    for (let k = 0; k < m; k++) {
      const a = (k / m) * PI * 2, b = ((k + 1) / m) * PI * 2;
      for (let i = 0; i + 1 < profil.length; i++) quad(P(...profil[i]!, a), P(...profil[i + 1]!, a), P(...profil[i + 1]!, b), P(...profil[i]!, b), f);
    }
  };
  const h = R - rj;
  tour(fin ? [[-0.8 * w, rj], [-w, rj + h * 0.45], [-0.92 * w, R - h * 0.12], [-0.7 * w, R * 0.997], [0, R], [0.66 * w, R * 0.997], [0.9 * w, R - h * 0.13], [w, rj + h * 0.5], [0.93 * w, rj + h * 0.12], [0.84 * w, rj]] : [[-0.85 * w, rj], [-0.8 * w, R * 0.985], [0.72 * w, R], [w, rj + h * 0.55], [0.84 * w, rj]], g(r.pneu));
  if (fin) tour([[1.004 * w, rj + h * 0.52], [1.0 * w, rj + h * 0.38]], g(r.marque ?? r.flanc));
  // La jante : une lèvre épaisse, un fût sombre.
  const xf = 0.9 * w;
  tour([[0.84 * w, rj * 1.02], [xf + 0.004, rj * 0.97], [xf, rj * 0.89]], g(r.metal));
  tour(fin ? [[xf, rj * 0.9], [-0.1 * w, rj * 0.86], [-0.1 * w, 0.02]] : [[xf, rj * 0.9], [0.3 * w, 0]], g(r.fond));
  const x1 = xf - 0.004, x0 = xf - 0.045;
  const metal = g(r.metal);
  const lame = (a: number, l0: number, l1: number, t0: number, t1: number, d0 = 0, d1 = 0) => {
    const [s, c] = [sin(a), cos(a)];
    const pt = (x: number, l: number, t: number): V3 => [x * cote, s * l + c * t, c * l - s * t];
    const [A, B, C, D] = [pt(x1 + 0.012, l0, d0 - t0), pt(x1, l1, d1 - t1), pt(x1, l1, d1 + t1), pt(x1 + 0.012, l0, d0 + t0)];
    const [A2, B2, C2, D2] = [pt(x0, l0, d0 - t0 * 1.35), pt(x0, l1, d1 - t1 * 1.35), pt(x0, l1, d1 + t1 * 1.35), pt(x0, l0, d0 + t0 * 1.35)];
    for (const [E, F, G, H] of [[A, B, C, D], [A2, B2, B, A], [D, C, C2, D2]] as const) quad(E, H, G, F, metal);
  };
  const k = R / 0.38;
  if (r.dessiner) r.dessiner(lame, rj, k);
  else
    for (let i = 0; i < r.branches; i++) {
      const a = (i / r.branches) * PI * 2;
      if (r.dessin === "doubles") for (const d of [-0.15, 0.15]) lame(a + d, rj * 0.18, rj * 0.92, 0.024 * k, 0.024 * k);
      else if (r.dessin === "y") {
        lame(a, rj * 0.2, rj * 0.55, 0.05 * k, 0.042 * k);
        for (const d of [-1, 1]) lame(a, rj * 0.5, rj * 0.92, 0.026 * k, 0.026 * k, d * 0.022 * k, d * 0.085 * k);
      } else if (r.dessin === "larges") lame(a, rj * 0.2, rj * 0.92, 0.04 * k, 0.062 * k);
      else lame(a, rj * 0.2, rj * 0.92, 0.056 * k, 0.05 * k);
    }
  // Le cache-moyeu, bombé.
  tour([[x0, rj * 0.24], [xf + 0.012, rj * 0.2], [xf + 0.022, 0]], g(r.moyeu), fin ? 16 : 8);
  if (!fin) return;
  tour([[-0.02 * w, rj * 0.8], [0.02 * w, rj * 0.8], [0.02 * w, rj * 0.3]], g(r.disque, false), 24);
  const etrier = g(r.etrier, false);
  for (let i = 0; i < 4; i++) {
    const a = (0.35 + 0.1 * i) * PI, b = a + 0.1 * PI;
    quad(P(0.2 * w, rj * 0.84, a), P(0.2 * w, rj * 0.5, a), P(0.2 * w, rj * 0.5, b), P(0.2 * w, rj * 0.84, b), etrier);
    quad(P(-0.1 * w, rj * 0.84, a), P(0.2 * w, rj * 0.84, a), P(0.2 * w, rj * 0.84, b), P(-0.1 * w, rj * 0.84, b), etrier);
  }
}

// --- La matière : la peinture reflète le ciel du thème -------------------------------------------------------------------------------------

/**
 * Le reflet du ciel, dessiné dans le nuanceur à partir des lumières du thème (aucune texture de plus, tous les paliers) : une nappe claire sur ce qui regarde le ciel,
 * plus vive près de l'horizon et de biais — elle glisse sur la caisse quand la voiture ou la caméra bouge. Une peinture mate (finition du Garage) n'en prend presque rien.
 */
const REFLET = /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
{
  vec3 vue = normalize( vViewPosition );
  vec3 haut = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  vec3 r = reflect( - vue, normal );
  float h = dot( r, haut );
  vec3 monde = ( vec4( r, 0.0 ) * viewMatrix ).xyz;
  float cap = atan( monde.x, monde.z );
  float biais = pow( 1.0 - clamp( dot( normal, vue ), 0.0, 1.0 ), 3.0 );
  float brillant = ( 1.0 - roughnessFactor ) * ( 1.0 - roughnessFactor );
  // L'horizon clair, puis de grandes nappes douces, fixes dans le monde : elles glissent sur la caisse quand la voiture tourne.
  float onde = sin( cap * 2.0 + 0.8 + h * 3.0 ) + 0.5 * sin( cap * 5.0 );
  float nappe = smoothstep( 0.02, 0.1, h ) * ( 1.0 - smoothstep( 0.22, 0.44, h ) ) * smoothstep( 0.1, 0.9, onde );
  nappe += 0.8 * smoothstep( 0.5, 0.56, h + 0.05 * onde ) * ( 1.0 - smoothstep( 0.66, 0.74, h + 0.05 * onde ) );
  vec3 ciel = hemisphereLights[ 0 ].skyColor;
  ciel = mix( ciel, vec3( dot( ciel, vec3( 0.3333 ) ) ), 0.6 );
  #ifdef USE_LIVREE
  if ( vLivree > 1.5 ) brillant *= 0.45;
  #endif
  outgoingLight += ciel * brillant * ( nappe * ( FORCE_CIEL + 0.3 * biais ) + 0.12 * biais * step( 0.0, h ) );
  // La nuit (un ciel sombre), un fond de sa propre couleur et un liseré froid : la caisse ne se perd jamais dans la route.
  float sombre = 1.0 - smoothstep( 0.12, 0.45, dot( hemisphereLights[ 0 ].skyColor, vec3( 0.3333 ) ) );
  outgoingLight += sombre * ( diffuseColor.rgb * 0.16 + vec3( 0.1, 0.13, 0.2 ) * biais );
}
#endif
`;

function peindreReflet<M extends Material>(m: M, force: number, volume = false): M {
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `${REFLET.replace("FORCE_CIEL", force.toFixed(3))}\n#include <opaque_fragment>`);
    // Le bas de caisse s'assombrit un peu : le volume se lit même à l'ombre.
    if (volume) s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", "diffuseColor.rgb *= mix( 0.72, 1.0, smoothstep( 0.18, 0.62, vOP.y ) );\n#include <roughnessmap_fragment>");
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${cle()}|doux`;
  return m;
}

const fabrique = (fin: boolean): FabriqueMateriaux => ({
  caisse: (livree, nuit) => peindreReflet(finiParSommet(fin ? new MeshPhysicalMaterial({ vertexColors: true, side: DoubleSide, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.5 }) : new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, envMapIntensity: 0.6 }), { livree, nuit }, `voiture-douce-${fin}`), 0.2, true),
  roue: (angle) => peindreReflet(finiParSommet(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }), { angle }, "voiture-douce"), 0.1),
  lisse: 62,
  reflets: 0,
  matieres: (): Matieres => ({
    palier: fin ? 2 : 1,
    peinture: { couleur: srgb(0xffffff), rugosite: 0.27, vernis: 1, livree: true },
    vitre: { couleur: srgb(0x0d1722), rugosite: 0.08, metal: 0.1, vernis: 1, vitre: true },
    garniture: { couleur: srgb(0x24252b), rugosite: 0.6, vernis: 0 },
    creme: { couleur: srgb(LIVREE.creme), rugosite: 0.4, vernis: 1 },
    noir: { couleur: srgb(0x15161a), rugosite: 0.65, vernis: 0 },
    metal: { couleur: srgb(0xd6dae0), rugosite: 0.28, metal: 0.4, vernis: 0 },
    cadre: { couleur: srgb(0x121318), rugosite: 0.42, vernis: 0.5 },
    grille: { couleur: srgb(0x454950), rugosite: 0.4, metal: 0.3, vernis: 0 },
    boitier: { couleur: srgb(0x7b828c), rugosite: 0.2, metal: 0.5, vernis: 0 },
    plastique: { couleur: srgb(0x2c2e35), rugosite: 0.55, vernis: 0 },
  }),
  roueFinis: () => ({
    pneu: { couleur: srgb(0x1f2026), rugosite: 0.72 },
    flanc: { couleur: srgb(0x2c2e35), rugosite: 0.7 },
    marque: { couleur: srgb(0x4a4d56), rugosite: 0.65 },
    metal: { couleur: srgb(0xd3d9e4), rugosite: 0.32, metal: 0.15 },
    fond: { couleur: srgb(0x15161a), rugosite: 0.8 },
    moyeu: { couleur: srgb(0xe4e8f0), rugosite: 0.32, metal: 0.1 },
    disque: { couleur: srgb(0x50545c), rugosite: 0.4, metal: 0.4 },
    etrier: { couleur: srgb(0xd7352b), rugosite: 0.4 },
  }),
});
const [SIMPLE, FINE] = [fabrique(false), fabrique(true)];

const RECETTE: RecetteDouce = {
  materiaux: (fin) => (fin ? FINE : SIMPLE),
  caisse: caisseDouce,
  boite: boiteRonde,
  levre: aile,
  roue: roueDouce,
};

/** Pose (ou retire) la recette des voitures douces : `VoitureEnJeu` refait la voiture d'elle-même. */
export function activer(oui: boolean): void {
  RENDU_DOUX.recette = oui ? RECETTE : undefined;
}
