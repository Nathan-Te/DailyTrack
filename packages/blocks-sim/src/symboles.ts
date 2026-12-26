import { mixSeed, Rng } from "@cdj/core";
import { COLONNES, TAILLE_SERIE } from "./constantes";
import { type Famille, type Piece } from "./pieces";

// LES SYMBOLES (lot B10, règles v4) : toutes les 9 pièces, puis toutes les 6 après 30 pièces, une case d'une des trois pièces porte un symbole. Son effet part quand sa case disparaît (`resoudre.ts`). **Lequel, quand et où : de la graine du
// jour et de rien d'autre**, jamais de la grille du joueur. Règle entière : `docs/regles/blocks/surprises.md`.

export const SPECIAUX = ["bombe", "eclair", "etoile", "peinture", "aimant"] as const;
export type Special = (typeof SPECIAUX)[number];

/** Une surprise toutes les `RYTHME` séries, puis `RYTHME_ACCELERE` à partir de la série `SERIE_ACCELEREE` (30 pièces). Pas plus serré : à une série, le bot fort jouait deux fois plus longtemps (mesures du lot B9). */
export const RYTHME = 3;
export const RYTHME_ACCELERE = 2;
export const SERIE_ACCELEREE = 10;
/** La série de la surprise qui suit celle de la série `derniere`. */
export const serieSuivante = (derniere: number): number => derniere + (derniere >= SERIE_ACCELEREE ? RYTHME_ACCELERE : RYTHME);

const SEL_TYPE = 0x5a9e;
const SEL_PLACE = 0x5a9f;

/** Le symbole de la surprise de rang `k` : un sac (chacun une fois par tour, **l'aimant un tour sur deux** : c'est le plus fort) ; jamais deux fois de suite le même. */
export function symboleDeRang(graine: number, k: number): Special {
  const n = SPECIAUX.length;
  const cycle = 2 * n - 1;
  const reste = k % cycle;
  const second = reste >= n; // deux tours font un cycle : le second est sans aimant
  const sac = (tour: number): Special[] => new Rng(mixSeed(mixSeed(graine, SEL_TYPE), tour)).shuffle(tour % 2 === 1 ? SPECIAUX.filter((s) => s !== "aimant") : SPECIAUX);
  const tour = 2 * Math.floor(k / cycle) + (second ? 1 : 0);
  const ici = sac(tour);
  // Un sac dont la tête répète la fin du précédent échange ses deux premiers (il en a quatre au moins : sa fin ne change pas).
  if (tour > 0 && sac(tour - 1).at(-1) === ici[0]) [ici[0], ici[1]] = [ici[1]!, ici[0]!];
  return ici[second ? reste - n : reste]!;
}
/** Où va le symbole de la surprise de rang `k` : l'emplacement (0 à 2) et un nombre qui choisit la case de la pièce (modulo son nombre de cases). */
export function placeDeRang(graine: number, k: number): { emplacement: number; choix: number } {
  const r = new Rng(mixSeed(mixSeed(graine, SEL_PLACE), k));
  return { emplacement: r.int(TAILLE_SERIE), choix: r.int(5040) }; // 5040 : divisible par toutes les tailles de pièce, le choix est uniforme
}

/** Un symbole porté par une pièce qui attend : lequel, et sur quelle case de sa boîte (`ligne × 8 + colonne`). */
export interface Porte {
  special: Special;
  case: number;
}

/** Les cases d'une pièce, en `ligne × 8 + colonne` dans sa boîte, dans l'ordre de lecture. */
export function casesDePiece(p: Piece): number[] {
  const out: number[] = [];
  p.rangees.forEach((o, l) => {
    for (let c = 0; c < p.largeur; c++) if (o & (1 << c)) out.push(l * COLONNES + c);
  });
  return out;
}

const FAMILLES_NUM: readonly Famille[] = ["petite", "barre", "carre", "coin", "l", "grandL", "tsz", "rectangle"];
/** Le numéro d'une famille dans une case de la grille (1 à 8 ; 0 : case vide, `FAMILLE_DEPART` : une case de départ, d'aucune famille). */
export const numeroDeFamille = (f: Famille): number => FAMILLES_NUM.indexOf(f) + 1;
export const FAMILLE_DEPART = 9;
/** Une case : sa famille (4 bits du bas) et son symbole (`SPECIAUX` + 1, bits du haut). 0 = vide. */
export const caseDe = (famille: number, special: Special | null): number => famille | ((special === null ? 0 : SPECIAUX.indexOf(special) + 1) << 4);
export const familleDeCase = (v: number): number => v & 15;
export const specialDeCase = (v: number): Special | null => (v >> 4 === 0 ? null : SPECIAUX[(v >> 4) - 1]!);
