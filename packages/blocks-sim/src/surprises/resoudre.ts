import { COLONNES, LIGNES, NB_CASES, POINTS_EFFACEMENT } from "../constantes";
import { compterPleines, type Grille, pleines } from "../grille";
import { familleDeCase, type Special, specialDeCase } from "./regles";

// LA RÉSOLUTION d'un effacement avec symboles (lot B9) : pure, entière, sans aléa. Les cases sont un tableau de 64 octets (`caseDe`). Chaque effet est une ÉTAPE, une à la fois, dans un ordre fixe : l'écran les montre telles quelles.

/** Un point par case détruite par un effet : `POINTS_CASE × cases × combo × rang de l'effet dans la chaîne`. */
export const POINTS_CASE = 2;

export interface Etape {
  /** `lignes` : l'effacement de départ, ou celui que l'aimant provoque ; sinon l'effet du symbole. */
  genre: "lignes" | Special;
  /** La case du symbole (-1 pour `lignes`). */
  origine: number;
  /** Les cases détruites, dans l'ordre de lecture. */
  cases: number[];
  /** L'aimant : chaque case qui tombe, `[de, vers]`. */
  chutes: [number, number][];
  /** Les points de l'étape, avant les étoiles. */
  points: number;
  /** Le rang de l'effet dans la chaîne (0 : l'effacement de départ). */
  rang: number;
}

export function grilleDeCases(cases: Uint8Array): Grille {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < 32; i++) {
    if (cases[i]) lo |= 1 << i;
    if (cases[i + 32]) hi |= 1 << i;
  }
  return { lo: lo >>> 0, hi: hi >>> 0 };
}

/** Les cases des lignes et colonnes pleines, et leur nombre. */
export function casesPleines(cases: Uint8Array): { n: number; lignes: number; colonnes: number; liste: number[] } {
  const m = pleines(grilleDeCases(cases));
  const n = compterPleines(m);
  const liste: number[] = [];
  if (n > 0) for (let i = 0; i < NB_CASES; i++) if ((m.lignes >> (i >> 3)) & 1 || (m.colonnes >> (i & 7)) & 1) liste.push(i);
  return { n, ...m, liste };
}

/** Fait tomber chaque case au bas de sa colonne (l'ordre d'une colonne est gardé). Rend les chutes. */
function tasser(cases: Uint8Array): [number, number][] {
  const chutes: [number, number][] = [];
  for (let c = 0; c < COLONNES; c++) {
    let bas = LIGNES - 1;
    for (let l = LIGNES - 1; l >= 0; l--) {
      const de = l * COLONNES + c;
      if (cases[de] === 0) continue;
      const vers = bas-- * COLONNES + c;
      if (vers === de) continue;
      cases[vers] = cases[de]!;
      cases[de] = 0;
      chutes.push([de, vers]);
    }
  }
  return chutes;
}

interface Attente {
  special: Special;
  pos: number;
  famille: number;
}

/**
 * Détruit `depart` (points `points`, déjà comptés par l'appelant) puis déroule la chaîne. Change `cases` sur place ; rend les étapes et le total, étoiles comprises. `combo` : le multiplicateur (au moins 1).
 * Ordre : les étoiles d'abord (le « ×2 » se voit avant ce qu'il double), puis les effets dans l'ordre où ils se déclenchent, **l'aimant en dernier** (il tasse ce que les autres ont laissé).
 */
export function derouler(cases: Uint8Array, depart: readonly number[], points: number, combo: number): { etapes: Etape[]; total: number } {
  const etapes: Etape[] = [];
  const file: Attente[] = [];
  let multi = 1;
  let rang = 0;
  const detruire = (liste: readonly number[]): number[] => {
    const parties = liste.filter((i) => cases[i] !== 0);
    for (const i of parties) {
      const special = specialDeCase(cases[i]!);
      if (special) file.push({ special, pos: i, famille: familleDeCase(cases[i]!) });
      cases[i] = 0;
    }
    return parties;
  };
  etapes.push({ genre: "lignes", origine: -1, cases: detruire(depart), chutes: [], points, rang: 0 });
  while (file.length > 0) {
    let k = file.findIndex((a) => a.special === "etoile");
    if (k < 0) k = file.findIndex((a) => a.special !== "aimant");
    if (k < 0) k = 0;
    const { special, pos, famille } = file.splice(k, 1)[0]!;
    rang++;
    const base = { genre: special, origine: pos, rang };
    if (special === "etoile") {
      multi *= 2;
      etapes.push({ ...base, cases: [], chutes: [], points: 0 });
      continue;
    }
    if (special === "aimant") {
      etapes.push({ ...base, cases: [], chutes: tasser(cases), points: 0 });
      // Les lignes que la chute remplit s'effacent, puis ce qui reste au-dessus tombe à son tour.
      for (let p = casesPleines(cases); p.n > 0; p = casesPleines(cases)) {
        rang++;
        const parties = detruire(p.liste);
        etapes.push({ genre: "lignes", origine: -1, cases: parties, chutes: tasser(cases), points: POINTS_EFFACEMENT * p.n * p.n * combo * rang, rang });
      }
      continue;
    }
    const l0 = pos >> 3;
    const c0 = pos & 7;
    const cible: number[] = [];
    for (let i = 0; i < NB_CASES; i++) {
      const l = i >> 3;
      const c = i & 7;
      if (special === "bombe" ? Math.abs(l - l0) <= 1 && Math.abs(c - c0) <= 1 : special === "eclair" ? l === l0 || c === c0 : familleDeCase(cases[i]!) === famille) cible.push(i);
    }
    const parties = detruire(cible);
    etapes.push({ ...base, cases: parties, chutes: [], points: POINTS_CASE * parties.length * combo * rang });
  }
  return { etapes, total: etapes.reduce((s, e) => s + e.points, 0) * multi };
}
