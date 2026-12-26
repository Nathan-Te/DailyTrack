import { mixSeed, Rng } from "@cdj/core";
import { COLONNES, type ReglageSaisi, TAILLE_SERIE } from "../constantes";
import { type Famille, PIECES, type Piece } from "../pieces";

// LES SURPRISES, À L'ESSAI (lot B9) — une version de règles SÉPARÉE, que le jeu du jour n'utilise pas : rien d'ici n'est dans l'index du paquet (`@cdj/blocks-sim/surprises`), le serveur ne la connaît pas et refuse ses rediffusions
// (`version_inconnue`). La grille, le tirage et le barème du jeu ne changent pas d'un bit (golden). Règle entière : `docs/regles/blocks/surprises.md`.

/** La version des règles « avec surprises » : loin des versions du jeu (1 à 3), pour qu'aucune rediffusion ne passe de l'une à l'autre. */
export const BLOCKS_SURPRISES_VERSION = 103;

/** Famille A — un symbole sur une case d'une pièce : son effet part quand sa case disparaît (ligne, colonne, autre effet ou marteau). */
export const SPECIAUX = ["bombe", "eclair", "etoile", "peinture", "aimant"] as const;
export type Special = (typeof SPECIAUX)[number];
/** Famille B — un pouvoir gardé en réserve, joué quand on veut. */
export const POUVOIRS = ["tourner", "echanger", "marteau", "case"] as const;
export type Pouvoir = (typeof POUVOIRS)[number];
export type Element = Special | Pouvoir;
/** Les neuf éléments : leur rang est leur bit dans `ConfigSurprises.elements` et leur numéro dans la rediffusion. */
export const ELEMENTS: readonly Element[] = [...SPECIAUX, ...POUVOIRS];
export const estSpecial = (e: Element): e is Special => (SPECIAUX as readonly string[]).includes(e);

export const MASQUE_A = 0b11111;
export const MASQUE_B = 0b1111 << SPECIAUX.length;
export const RESERVE_MAX = 2;
export const RYTHME_PAR_DEFAUT = 9;
export const RYTHME_MIN = 3;
export const RYTHME_MAX = 30;

export interface ConfigSurprises {
  /** Les éléments actifs, un bit chacun (`ELEMENTS`). */
  elements: number;
  /** Une surprise toutes les `rythme` pièces : un multiple de 3 (des séries entières), de 3 à 30. */
  rythme: number;
  /** La dureté du tirage, de 0 (celui du jeu) à 3 (`TIRAGES`) : les surprises aident, les pièces compensent. */
  durete: number;
  /** Ce qu'on peut couper pour comparer, un bit chacun : `ACCELERE`, `COMBINAISONS`. */
  options: number;
}
/** Les surprises se rapprochent en cours de partie (`rythmeA`). */
export const ACCELERE = 1;
/** Deux symboles collés s'amplifient (`Fusion`, `resoudre.ts`). */
export const COMBINAISONS = 2;
export const OPTIONS_PAR_DEFAUT = ACCELERE | COMBINAISONS;
/** Le nombre de pièces entre deux surprises, à la série `serie` : trois de moins à partir de la série `SERIE_ACCELEREE` (30 pièces). Une seule fois : à 3 pièces, le bot fort jouait deux fois plus longtemps (mesures du lot B9). */
export const SERIE_ACCELEREE = 10;
export const rythmeA = (c: ConfigSurprises, serie: number): number => (c.options & ACCELERE && serie >= SERIE_ACCELEREE ? Math.max(RYTHME_MIN, c.rythme - TAILLE_SERIE) : c.rythme);
/** Le tirage de chaque dureté : les grosses pièces montent plus vite, la garantie « les trois pièces rentrent » s'arrête plus tôt, le coup de pouce est plus rare. */
export const TIRAGES: readonly ReglageSaisi[] = [
  {},
  { rampe: { pente: 2, apres: 3 }, posable: { jusqua: 16, rang: 45 }, pouce: { pct: 50, pctFin: 10, rang: 50 } },
  { rampe: { pente: 3, apres: 3 }, posable: { jusqua: 12, rang: 40 }, pouce: { pct: 40, pctFin: 10, rang: 50 } },
  { rampe: { pente: 5, apres: 5 }, posable: { jusqua: 8, rang: 30 }, pouce: { pct: 30, pctFin: 5, rang: 40 } },
];
export const DURETE_PAR_DEFAUT = 0;
/** La dureté conseillée (mesures du lot B9) : 0 sans surprise, 1 avec les blocs spéciaux seuls, 2 avec un pouvoir, 3 avec plusieurs. La partie garde ainsi à peu près la durée du jeu. */
export function dureteConseillee(elements: number): number {
  const pouvoirs = POUVOIRS.filter((_, i) => elements & (1 << (SPECIAUX.length + i))).length;
  return pouvoirs > 0 ? Math.min(3, 1 + pouvoirs) : elements & MASQUE_A ? 1 : 0;
}
export const configSurprises = (elements: number = MASQUE_A | MASQUE_B, rythme: number = RYTHME_PAR_DEFAUT, durete: number = DURETE_PAR_DEFAUT, options: number = OPTIONS_PAR_DEFAUT): ConfigSurprises => ({
  elements: elements & (MASQUE_A | MASQUE_B),
  rythme: Math.max(RYTHME_MIN, Math.min(RYTHME_MAX, Math.round(rythme / TAILLE_SERIE) * TAILLE_SERIE)) || RYTHME_PAR_DEFAUT,
  durete: Math.max(0, Math.min(TIRAGES.length - 1, Math.round(durete) || 0)),
  options: options & OPTIONS_PAR_DEFAUT,
});

const SEL_TYPE = 0x5a9e;
const SEL_PLACE = 0x5a9f;

/** Le type de la surprise de rang `k` : un sac (chaque élément actif une fois par tour, **l'aimant un tour sur deux** : c'est le plus fort), tiré de la graine du jour et de rien d'autre ; jamais deux fois de suite le même. `null` si rien n'est actif. */
export function typeDeSurprise(graine: number, k: number, elements: number): Element | null {
  const actifs = ELEMENTS.filter((_, i) => elements & (1 << i));
  const n = actifs.length;
  if (n === 0) return null;
  const sac = (tour: number): Element[] => new Rng(mixSeed(mixSeed(graine, SEL_TYPE), tour)).shuffle(tour % 2 === 1 && n > 2 ? actifs.filter((e) => e !== "aimant") : actifs);
  if (n <= 2) return sac(0)[k % n]!; // un ou deux éléments : ils alternent
  // Deux tours font un cycle : le second est sans aimant. Un sac dont la tête répète la fin du précédent échange ses deux premiers ; il en reste au moins deux, et la fin ne change que s'il n'en a que deux.
  const cycle = sac(0).length + sac(1).length;
  const reste = k % cycle;
  const second = reste >= n;
  const tour = 2 * Math.floor(k / cycle) + (second ? 1 : 0);
  const range = (t: number): Element[] => {
    const ici = sac(t);
    const avant = t > 0 ? (ici.length > 2 && sac(t - 1).length > 2 ? sac(t - 1) : range(t - 1)) : null;
    if (avant && avant.at(-1) === ici[0]) [ici[0], ici[1]] = [ici[1]!, ici[0]!];
    return ici;
  };
  return range(tour)[second ? reste - n : reste]!;
}
/** Où va le symbole de la surprise de rang `k` : l'emplacement (0 à 2) et un nombre qui choisit la case de la pièce (modulo son nombre de cases). De la graine seulement. */
export function placeDeSurprise(graine: number, k: number): { emplacement: number; choix: number } {
  const r = new Rng(mixSeed(mixSeed(graine, SEL_PLACE), k));
  return { emplacement: r.int(TAILLE_SERIE), choix: r.int(5040) }; // 5040 : divisible par toutes les tailles de pièce, le choix est uniforme
}

/** Les cases d'une pièce, en `ligne × 8 + colonne` dans sa boîte, dans l'ordre de lecture. */
export function casesDePiece(p: Piece): number[] {
  const out: number[] = [];
  p.rangees.forEach((o, l) => {
    for (let c = 0; c < p.largeur; c++) if (o & (1 << c)) out.push(l * COLONNES + c);
  });
  return out;
}

/** La pièce tournée d'un quart de tour (sens horaire) : toutes les orientations sont au catalogue. `ROTATION[id]` = son id. */
export const ROTATION: readonly number[] = PIECES.map((p) => {
  const cases = casesDePiece(p).map((c) => caseTournee(p, c));
  const cle = (cs: readonly number[]): string => [...cs].sort((a, b) => a - b).join();
  return PIECES.find((q) => cle(casesDePiece(q)) === cle(cases))!.id;
});
/** Où va la case `c` (dans la boîte de `p`) quand la pièce tourne d'un quart de tour. */
export function caseTournee(p: Piece, c: number): number {
  return (c % COLONNES) * COLONNES + (p.hauteur - 1 - Math.floor(c / COLONNES));
}

/** Le numéro d'une famille dans une case de la grille (1 à 8 ; 0 : case vide, 9 : une case de départ, d'aucune famille). */
export const FAMILLES_NUM: readonly Famille[] = ["petite", "barre", "carre", "coin", "l", "grandL", "tsz", "rectangle"];
export const numeroDeFamille = (f: Famille): number => FAMILLES_NUM.indexOf(f) + 1;
export const FAMILLE_DEPART = 9;
/** Une case : sa famille (4 bits du bas) et son symbole (`SPECIAUX` + 1, bits du haut). 0 = vide. */
export const caseDe = (famille: number, special: Special | null): number => famille | ((special === null ? 0 : SPECIAUX.indexOf(special) + 1) << 4);
export const familleDeCase = (v: number): number => v & 15;
export const specialDeCase = (v: number): Special | null => (v >> 4 === 0 ? null : SPECIAUX[(v >> 4) - 1]!);
