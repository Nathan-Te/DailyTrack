import { themeDuSac, type ReglesSac } from "@cdj/core";
import type { ModuleTag } from "./modules";

// Lot JM4 (g32, niveaux en version 21) — **la mécanique à l'honneur et les formes de niveau**. Pur : la date donne la mécanique et la forme voulues
// (deux sacs, jamais deux jours de suite la même), les morceaux posés disent ce qui a été tenu. Rien ici ne change la physique ni les morceaux.
// Règles et mesures : `docs/jump/dispositions-et-mecanique-du-jour-lot-jm4.md`.

// ——— La mécanique du jour ———

/** Les six familles de mécaniques. L'ordre est celui du sac : ne pas le changer sans monter `JUMP_GENERATOR_VERSION`. */
export const MECANIQUES_DU_JOUR = ["mobile", "mural", "gravite", "canon", "ennemi", "danger"] as const;
export type MecaniqueDuJour = (typeof MECANIQUES_DU_JOUR)[number];

/** Les étiquettes de morceau de chaque famille. `danger` : les éléments du thème du jour (le catalogue n'offre que les siens) et les sols et boulets. */
export const ETIQUETTES_MECANIQUE: Readonly<Record<MecaniqueDuJour, readonly ModuleTag[]>> = {
  mobile: ["mobile"],
  mural: ["mural", "accroche"],
  gravite: ["gravite"],
  canon: ["canon", "ennemi"],
  ennemi: ["volant", "sauteur", "epineux"],
  danger: ["chaine", "rocher", "friable", "vent", "sable", "dard", "scorpion", "tourbillon", "tapis", "presse", "glace", "stalactite", "champignon", "clignotant", "pont", "alterne", "laser"],
};

/** Le morceau (ses étiquettes, et la mécanique de sa variante) est-il de cette famille ? */
export function estDeLaMecanique(famille: MecaniqueDuJour, tags: readonly ModuleTag[], mechanic: string | null = null): boolean {
  if (famille === "danger" && mechanic !== null) return true;
  return ETIQUETTES_MECANIQUE[famille].some((t) => tags.includes(t));
}

/** Les familles « à part » : un jour n'en mêle qu'un morceau d'une autre famille que la sienne (`HORS_MECANIQUE_MAX`), pour que les jours ne se ressemblent pas. */
export const FAMILLES_SPECIALES: readonly MecaniqueDuJour[] = ["mobile", "gravite", "canon", "ennemi"];
export const HORS_MECANIQUE_MAX = 1;

/** Les trois temps : découverte, maîtrise, retournement. */
export const TEMPS_MECANIQUE = 3;
/** La découverte est facile : exigence au plus. */
export const DECOUVERTE_MAX_EXIGENCE = 3;

/** Les étiquettes qui décrivent une situation et non une mécanique. */
const SANS_MECANIQUE: readonly ModuleTag[] = ["precision", "respiration", "vertical"];

/** Le morceau combine-t-il la mécanique `famille` à autre chose (le retournement) ? */
export function combine(famille: MecaniqueDuJour, tags: readonly ModuleTag[]): boolean {
  return tags.some((t) => !SANS_MECANIQUE.includes(t) && !ETIQUETTES_MECANIQUE[famille].includes(t)) || (famille === "danger" && tags.filter((t) => ETIQUETTES_MECANIQUE.danger.includes(t)).length > 1);
}

/** Ce qu'il faut d'un morceau posé pour juger la mécanique du jour. */
export interface MorceauMecanique {
  tags: readonly ModuleTag[];
  mechanic: string | null;
  exigence: number;
}

/** Le morceau peut-il être le temps `rang` (0 découverte, 1 maîtrise, 2 retournement) après la découverte d'exigence `decouverte` ? */
export function convientAuTemps(famille: MecaniqueDuJour, rang: number, m: Pick<MorceauMecanique, "tags" | "exigence">, decouverte: number): boolean {
  if (rang === 0) return m.exigence <= DECOUVERTE_MAX_EXIGENCE;
  if (rang === 1) return m.exigence >= decouverte;
  return m.exigence >= decouverte && combine(famille, m.tags);
}

/** La mécanique est-elle bien là : trois morceaux au moins, en trois temps, dans l'ordre du niveau ? */
export function mecaniqueTenue(famille: MecaniqueDuJour, pieces: readonly MorceauMecanique[]): boolean {
  const miens = pieces.filter((p) => estDeLaMecanique(famille, p.tags, p.mechanic));
  if (miens.length < TEMPS_MECANIQUE) return false;
  const d = miens[0]!.exigence;
  return d <= DECOUVERTE_MAX_EXIGENCE && convientAuTemps(famille, 1, miens[1]!, d) && convientAuTemps(famille, 2, miens[miens.length - 1]!, d);
}

// ——— Les formes ———

export const FORMES = ["montee", "choix", "respiration", "final"] as const;
export type Forme = (typeof FORMES)[number];

/** Les combinaisons du sac : une ou deux formes par jour ; deux jours de suite n'ont jamais la même. L'ordre est celui du sac. */
export const COMBINAISONS: readonly (readonly Forme[])[] = [["montee"], ["choix"], ["respiration", "final"], ["montee", "final"], ["choix", "respiration"], ["choix", "final"]];

/** Montée : au moins ce nombre de morceaux à la suite qui grimpent chacun d'au moins `MONTEE_PAR_MORCEAU` rangées, `MONTEE_TOTALE` en tout. */
export const MONTEE_MORCEAUX = 3;
export const MONTEE_PAR_MORCEAU = 3;
export const MONTEE_TOTALE = 18;
/** Choix : au moins ce nombre de portions dures à la suite, chacune avec sa voie lente et prudente. */
export const CHOIX_BRANCHES = 2;
/** Respiration : le passage calme suit un morceau au moins aussi dur. */
export const RESPIRATION_APRES = 4;
/** Final : le dernier morceau est au moins aussi dur, et le dernier tiers dépasse le deuxième d'au moins `FINAL_PENTE` dixièmes d'exigence. */
export const FINAL_EXIGENCE = 4;
export const FINAL_PENTE = 3;

/** Ce qu'il faut d'un morceau posé pour reconnaître les formes. */
export interface MorceauForme {
  tags: readonly ModuleTag[];
  exigence: number;
  /** Rangées gagnées : `entryRow − exitRow` (positif : on monte). */
  montee: number;
  /** Portion dure, qui porte une voie lente (jamais le premier morceau). */
  dure: boolean;
}

/** La plus longue suite de morceaux montants atteint-elle la montée ? */
export function aUneMontee(pieces: readonly Pick<MorceauForme, "montee">[]): boolean {
  let n = 0;
  let total = 0;
  for (const p of pieces) {
    if (p.montee >= MONTEE_PAR_MORCEAU) {
      n++;
      total += p.montee;
      if (n >= MONTEE_MORCEAUX && total >= MONTEE_TOTALE) return true;
    } else {
      n = 0;
      total = 0;
    }
  }
  return false;
}

export function aUnChoix(pieces: readonly Pick<MorceauForme, "dure">[]): boolean {
  let n = 0;
  for (const p of pieces) {
    n = p.dure ? n + 1 : 0;
    if (n >= CHOIX_BRANCHES) return true;
  }
  return false;
}

export function aUneRespiration(pieces: readonly Pick<MorceauForme, "tags" | "exigence">[]): boolean {
  return pieces.some((p, k) => k > 0 && p.tags.includes("respiration") && pieces[k - 1]!.exigence >= RESPIRATION_APRES);
}

/** `tiers` : l'exigence moyenne de chaque tiers (`DailyExigence.thirds`). */
export function aUnFinal(pieces: readonly Pick<MorceauForme, "exigence">[], tiers: readonly [number, number, number]): boolean {
  return (pieces[pieces.length - 1]?.exigence ?? 0) >= FINAL_EXIGENCE && tiers[2] >= tiers[1] + FINAL_PENTE;
}

export function formeTenue(forme: Forme, pieces: readonly MorceauForme[], tiers: readonly [number, number, number]): boolean {
  if (forme === "montee") return aUneMontee(pieces);
  if (forme === "choix") return aUnChoix(pieces);
  if (forme === "respiration") return aUneRespiration(pieces);
  return aUnFinal(pieces, tiers);
}

// ——— Les sacs ———

const sac = (sel: number, n: number): ReglesSac => ({ n, sel, ancien: () => 0, estAncien: () => false });
const SAC_MECANIQUE = sac(0x6d656361, MECANIQUES_DU_JOUR.length); // « meca »
const SAC_FORMES = sac(0x666f726d, COMBINAISONS.length); // « form »

/** La mécanique que ce jour met à l'honneur : chacune une fois par cycle de six jours, jamais deux jours de suite. */
export function mecaniqueDuJour(day: number): MecaniqueDuJour {
  return MECANIQUES_DU_JOUR[themeDuSac(day, SAC_MECANIQUE)]!;
}

/** La forme (une ou deux) que ce jour vise. */
export function formesDuJour(day: number): readonly Forme[] {
  return COMBINAISONS[themeDuSac(day, SAC_FORMES)]!;
}
