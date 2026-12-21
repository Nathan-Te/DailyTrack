import { Rng, mixSeed } from "@cdj/core";
import { generatorVersionOf } from "./dailyId";
import { GENERATOR_MECANIQUES } from "./rythmes";

// Lot TM2 — **la mécanique à l'honneur** (générateur v26, fichier léger : l'écran d'accueil et le panneau du jour l'annoncent sans générer le circuit). Chaque jour met une mécanique en
// avant, **garantie au moins deux fois dans le circuit**, avec une figure qui la met en valeur ; le générateur (`composeFigures`, generator.ts) l'exige (`MOMENTS_MIN`).
//
// **La règle** : un sac, comme celui des thèmes (lot V1) mais à part (le sac commun demande au moins cinq éléments, il y en a quatre) : les jours se découpent en cycles de
// `MECANIQUES.length` jours alignés sur le numéro de jour ; dans chaque cycle, chaque mécanique sort une fois, dans un ordre tiré de la graine du cycle ; **la dernière mécanique d'un cycle
// n'ouvre jamais le suivant** (on échange alors ses deux premières places) : jamais deux jours de suite la même. Le calcul est direct, sans histoire (le cycle d'avant ne
// compte que par sa dernière place, qui ne dépend que de lui) : quelques microsecondes. Un jour d'une version d'avant la v26 (le registre des jours) n'a pas de mécanique.
// **Ajouter une mécanique** (les loopings, les murs : lots suivants) change la longueur du cycle, donc la mécanique de chaque jour à venir : une nouvelle version du générateur, qui garde
// l'ancienne liste (`MECANIQUES_V26`).

/** Lot TM2 (v26) : les tentatives de la version courante avant le repli sur les règles de la v23 (la mécanique du jour exige plus de graines que la v25). Un circuit dont `attempt` est au-delà est un repli : il n'a pas sa mécanique garantie. */
export const TENTATIVES_26 = 150;

export type Mecanique = "plaques" | "obstacles" | "sauts" | "techniques";
/** Les mécaniques de la v26, dans l'ordre du sac (l'indice sert au tirage : ne pas réordonner). */
export const MECANIQUES_V26: readonly Mecanique[] = ["plaques", "obstacles", "sauts", "techniques"];
export const MECANIQUES: readonly Mecanique[] = MECANIQUES_V26;

/** Le moins de moments de la mécanique du jour qu'un circuit contient. */
export const MOMENTS_MIN = 2;

const SEL_MECANIQUES = 0x3ec4;

/** L'ordre brut d'un cycle : le tirage de sa graine seule. */
function brut(k: number, n: number): number[] {
  return new Rng(mixSeed(k, SEL_MECANIQUES)).shuffle([...Array(n).keys()]);
}

/** L'ordre d'un cycle : le tirage, sans que la dernière mécanique du cycle d'avant l'ouvre. */
function ordre(k: number, n: number): number[] {
  const o = brut(k, n);
  const derniere = brut(k - 1, n)[n - 1]!;
  if (o[0] === derniere) [o[0], o[1]] = [o[1]!, o[0]!];
  return o;
}

/** L'indice (dans `MECANIQUES_V26`) de la mécanique d'un jour, quelle que soit sa version. */
export function indiceMecanique(jour: number): number {
  const n = MECANIQUES_V26.length;
  const k = Math.floor(jour / n);
  return ordre(k, n)[jour - k * n]!;
}

/**
 * La mécanique à l'honneur d'un jour (ou d'une graine du Salon), ou `null` pour une version d'avant la v26. `generator` : la version du jour (le registre par défaut ; un test ou une
 * mesure peut l'imposer).
 */
export function mecaniqueDuJour(jour: number, generator = generatorVersionOf(jour)): Mecanique | null {
  return generator >= GENERATOR_MECANIQUES ? MECANIQUES_V26[indiceMecanique(jour)]! : null;
}

/**
 * Ce que l'interface annonce (accueil, menu, pause) : la mécanique du jour **seulement si le circuit la porte**. Un jour de repli (la tentative retenue est au-delà de `TENTATIVES_26`) ou un circuit
 * à thème imposé n'a pas sa mécanique garantie : on n'annonce rien. **Une seule règle pour tous les écrans** (lot TM3 : l'accueil l'annonçait encore ces jours-là, la pause non).
 */
export function mecaniqueAnnoncee(jour: number, attempt: number, themeImpose = false, generator = generatorVersionOf(jour)): Mecanique | null {
  return !themeImpose && attempt < TENTATIVES_26 ? mecaniqueDuJour(jour, generator) : null;
}

/** Ce que le pilote d'auteur a de plus, en ms, un jour qui met une mécanique à l'honneur (la durée tolérée un peu plus haute de ces jours-là : `PLUS_MECANIQUE.pilote`, generator.ts). */
export const PLUS_PILOTE_MECANIQUE_MS = 4000;

/**
 * La durée d'auteur la plus longue qu'un circuit du jour peut avoir : 40 s (`AUTHOR_MAX_MS`), **44 s** un jour qui met une mécanique à l'honneur (v26). Une graine du Salon ou un jour d'avant
 * la v26 : 40 s. Les tests de fenêtre de durée la lisent.
 */
export function auteurMaxMs(jour: number, generator = generatorVersionOf(jour)): number {
  return 40_000 + (mecaniqueDuJour(jour, generator) ? PLUS_PILOTE_MECANIQUE_MS : 0);
}
