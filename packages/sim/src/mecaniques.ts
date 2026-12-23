import { Rng, mixSeed } from "@cdj/core";
import { generatorVersionOf } from "./dailyId";
import { GENERATOR_DIX_THEMES, GENERATOR_MECANIQUES, GENERATOR_MURS } from "./rythmes";
import { themeForDay, type ThemeName } from "./themes";

// Lot TM2 — **la mécanique à l'honneur** (générateur v26, fichier léger : l'écran d'accueil et le panneau du jour l'annoncent sans générer le circuit). Chaque jour met une mécanique en
// avant, **garantie au moins deux fois dans le circuit**, avec une figure qui la met en valeur ; le générateur (`composeFigures`, generator.ts) l'exige (`MOMENTS_MIN`).
//
// **La règle** : un sac, comme celui des thèmes (lot V1) mais à part (le sac commun demande au moins cinq éléments, il y en a quatre) : les jours se découpent en cycles de
// cinq jours (quatre avant la v27 : `MECANIQUES_V26`) alignés sur le numéro de jour ; dans chaque cycle, chaque mécanique sort une fois, dans un ordre tiré de la graine du cycle ; **la dernière mécanique d'un cycle
// n'ouvre jamais le suivant** (on échange alors ses deux premières places) : jamais deux jours de suite la même. Le calcul est direct, sans histoire (le cycle d'avant ne
// compte que par sa dernière place, qui ne dépend que de lui) : quelques microsecondes. Un jour d'une version d'avant la v26 (le registre des jours) n'a pas de mécanique.
// **Ajouter une mécanique** change la longueur du cycle, donc la mécanique de chaque jour à venir : une nouvelle version du générateur, qui garde l'ancienne liste (lot TM5 : les murs,
// v27, `MECANIQUES_V26` gardée pour les jours de la v26 ; les loopings ne viendront pas dans ce sac, ils sont posés à la main dans la campagne).

/** Lot TM2 (v26) : les tentatives de la version courante avant le repli sur les règles de la v23 (la mécanique du jour exige plus de graines que la v25). Un circuit dont `attempt` est au-delà est un repli : il n'a pas sa mécanique garantie. */
export const TENTATIVES_26 = 150;

export type Mecanique = "plaques" | "obstacles" | "sauts" | "techniques" | "murs";
/** Les mécaniques de la v26, dans l'ordre du sac (l'indice sert au tirage : ne pas réordonner). */
export const MECANIQUES_V26: readonly Mecanique[] = ["plaques", "obstacles", "sauts", "techniques"];
/** Lot TM5 : les mécaniques de la v27, les murs en cinquième. */
export const MECANIQUES_V27: readonly Mecanique[] = [...MECANIQUES_V26, "murs"];
export const MECANIQUES: readonly Mecanique[] = MECANIQUES_V27;
/** La liste du sac d'une version du générateur (la v26 garde la sienne : ses jours ne changent pas). */
export const mecaniquesDe = (generator: number): readonly Mecanique[] => (generator >= GENERATOR_MURS ? MECANIQUES_V27 : MECANIQUES_V26);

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

/** La place d'un jour dans le sac de `n` mécaniques. */
function indiceMecanique(jour: number, n: number): number {
  const k = Math.floor(jour / n);
  return ordre(k, n)[jour - k * n]!;
}

/**
 * La mécanique à l'honneur d'un jour (ou d'une graine du Salon), ou `null` pour une version d'avant la v26. `generator` : la version du jour (le registre par défaut ; un test ou une
 * mesure peut l'imposer).
 */
export function mecaniqueDuJour(jour: number, generator = generatorVersionOf(jour)): Mecanique | null {
  if (generator < GENERATOR_MECANIQUES) return null;
  const liste = mecaniquesDe(generator);
  return liste[indiceMecanique(jour, liste.length)]!;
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

/** Lot TCG11 (v28) : les thèmes dont un jour « obstacles » peut monter à 46 s (ils gardent saut et paroi obligatoires, que la durée refusait). */
export const THEMES_OBSTACLES_LONGS: readonly ThemeName[] = ["stade", "nuit", "rallye"];
/** Ce que ces jours-là ont en plus des autres jours de mécanique (ms) : 44 s + 2 s. */
export const PLUS_OBSTACLES_LONGS_MS = 2000;
/** Vrai pour un jour « obstacles » d'un de ces thèmes, à partir de la v28. */
export const longObstacles = (m: Mecanique | null | undefined, theme: ThemeName | undefined, generator: number): boolean =>
  generator >= GENERATOR_DIX_THEMES && m === "obstacles" && !!theme && THEMES_OBSTACLES_LONGS.includes(theme);

/**
 * La durée d'auteur la plus longue qu'un circuit du jour peut avoir : 40 s (`AUTHOR_MAX_MS`), **44 s** un jour qui met une mécanique à l'honneur (v26), **46 s** un jour « obstacles »
 * du Stade, de la Nuit ou du Rallye (v28). Une graine du Salon ou un jour d'avant la v26 : 40 s. Les tests de fenêtre de durée la lisent. `theme` : celui du jour par défaut.
 */
export function auteurMaxMs(jour: number, generator = generatorVersionOf(jour), theme: ThemeName = themeForDay(jour, generator).name): number {
  const m = mecaniqueDuJour(jour, generator);
  return 40_000 + (m ? PLUS_PILOTE_MECANIQUE_MS : 0) + (longObstacles(m, theme, generator) ? PLUS_OBSTACLES_LONGS_MS : 0);
}
