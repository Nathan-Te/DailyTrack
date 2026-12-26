import { COLONNES, LIGNES, NB_CASES, POINTS_EFFACEMENT } from "../constantes";
import { compterPleines, type Grille, pleines } from "../grille";
import { familleDeCase, type Special, specialDeCase } from "./regles";

// LA RÉSOLUTION d'un effacement avec symboles (lot B9) : pure, entière, sans aléa. Les cases sont un tableau de 64 octets (`caseDe`). Chaque effet est une ÉTAPE, une à la fois, dans un ordre fixe : l'écran les montre telles quelles.

/** Les points d'un effet : `POINTS_CASE × cases détruites × combo × rang de l'effet dans la chaîne` (le 2ᵉ compte double, le 3ᵉ triple…). */
export const POINTS_CASE = 20;
/** Une grande chaîne : à partir de ce rang, chaque effet ajoute `BONUS_GRANDE_CHAINE × combo`. */
export const GRANDE_CHAINE = 3;
export const BONUS_GRANDE_CHAINE = 100;

/**
 * Deux symboles collés (par un côté) s'amplifient : quand l'un part, il emporte l'autre. **Mégabombe** (deux bombes) : 5 × 5. **Superéclair** (éclair + éclair, ou éclair + bombe) : trois lignes et trois colonnes. Ils comptent pour deux
 * effets dans la chaîne. **Superétoile** (une étoile collée à un autre symbole, qui joue quand même) : les points triplent au lieu de doubler. Les autres paires ne font rien de plus.
 */
export type Fusion = "megabombe" | "supereclair" | "superetoile";
export function fusionDe(a: Special, b: Special): Fusion | null {
  if ((a === "etoile") !== (b === "etoile")) return "superetoile";
  if (a === "bombe" && b === "bombe") return "megabombe";
  return (a === "eclair" && (b === "eclair" || b === "bombe")) || (a === "bombe" && b === "eclair") ? "supereclair" : null;
}
/** Les cases voisines par un côté, dans l'ordre : haut, gauche, droite, bas. */
export const voisines = (i: number): number[] => [i - COLONNES, (i & 7) > 0 ? i - 1 : -1, (i & 7) < 7 ? i + 1 : -1, i + COLONNES].filter((v) => v >= 0 && v < NB_CASES);

export interface Etape {
  /** `lignes` : l'effacement de départ, ou celui que l'aimant provoque ; sinon l'effet du symbole. */
  genre: "lignes" | Special;
  /** La case du symbole (-1 pour `lignes`). */
  origine: number;
  /** La fusion, et la case de l'autre symbole (-1 : aucune). */
  fusion: Fusion | null;
  avec: number;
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
export function derouler(cases: Uint8Array, depart: readonly number[], points: number, combo: number, combinaisons = true): { etapes: Etape[]; total: number } {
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
  /** Le symbole collé à `pos` avec lequel celui-ci fusionne : encore sur la grille, ou déjà dans la file. */
  const partenaire = (special: Special, pos: number): { fusion: Fusion; pos: number } | null => {
    if (!combinaisons) return null;
    for (const v of voisines(pos)) {
      const autre = specialDeCase(cases[v]!) ?? file.find((a) => a.pos === v)?.special;
      const fusion = autre ? fusionDe(special, autre) : null;
      // Une bombe ou un éclair collé à une étoile n'en sait rien : c'est l'étoile qui triple.
      if (fusion && (fusion === "superetoile") === (special === "etoile")) return { fusion, pos: v };
    }
    return null;
  };
  etapes.push({ genre: "lignes", origine: -1, fusion: null, avec: -1, cases: detruire(depart), chutes: [], points, rang: 0 });
  while (file.length > 0) {
    let k = file.findIndex((a) => a.special === "etoile");
    if (k < 0) k = file.findIndex((a) => a.special !== "aimant");
    if (k < 0) k = 0;
    const { special, pos, famille } = file.splice(k, 1)[0]!;
    const paire = partenaire(special, pos);
    const grande = paire !== null && paire.fusion !== "superetoile";
    if (grande) {
      // L'autre symbole part avec lui : il ne jouera pas une seconde fois.
      cases[paire.pos] = familleDeCase(cases[paire.pos]!);
      const j = file.findIndex((a) => a.pos === paire.pos);
      if (j >= 0) file.splice(j, 1);
    }
    rang += grande ? 2 : 1;
    const base = { genre: special, origine: pos, rang, fusion: paire?.fusion ?? null, avec: paire?.pos ?? -1 };
    if (special === "etoile") {
      multi *= paire ? 3 : 2;
      etapes.push({ ...base, cases: [], chutes: [], points: 0 });
      continue;
    }
    if (special === "aimant") {
      etapes.push({ ...base, cases: [], chutes: tasser(cases), points: 0 });
      // Les lignes que la chute remplit s'effacent, puis ce qui reste au-dessus tombe à son tour.
      for (let p = casesPleines(cases); p.n > 0; p = casesPleines(cases)) {
        rang++;
        const parties = detruire(p.liste);
        etapes.push({ genre: "lignes", origine: -1, fusion: null, avec: -1, cases: parties, chutes: tasser(cases), points: POINTS_EFFACEMENT * p.n * p.n * combo * rang, rang });
      }
      continue;
    }
    const l0 = pos >> 3;
    const c0 = pos & 7;
    const cible: number[] = [];
    for (let i = 0; i < NB_CASES; i++) {
      const l = i >> 3;
      const c = i & 7;
      const [dl, dc] = [Math.abs(l - l0), Math.abs(c - c0)];
      const rayon = grande ? 1 : 0;
      if (base.fusion === "supereclair" || special === "eclair" ? dl <= rayon || dc <= rayon : special === "bombe" ? dl <= 1 + rayon && dc <= 1 + rayon : familleDeCase(cases[i]!) === famille) cible.push(i);
    }
    const parties = detruire(cible);
    etapes.push({ ...base, cases: parties, chutes: [], points: POINTS_CASE * parties.length * combo * rang });
  }
  // La fête d'une grande chaîne : son bonus va à la dernière étape qui compte des points.
  if (rang >= GRANDE_CHAINE) ([...etapes].reverse().find((e) => e.points > 0) ?? etapes[0]!).points += BONUS_GRANDE_CHAINE * rang * combo;
  return { etapes, total: etapes.reduce((s, e) => s + e.points, 0) * multi };
}
