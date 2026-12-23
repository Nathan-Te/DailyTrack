import { themeDuSac, type ReglesSac } from "@cdj/core";
import { generatorVersionOf } from "./dailyId";
import { themeForDay, type ThemeName } from "./themes";

// Lot V2 — **le rythme d'un circuit** (générateur v21) : technique, rapide, mixte, vertical ou aérien. Il oriente le choix des figures (poids, generator.ts), pour que deux jours
// ne se jouent pas pareil, et décide du motif « boost → longue ligne droite → virage serré » (permis un jour rapide seulement, une fois au plus).
//
// **La règle.** Un sac de cinq rythmes, la règle commune du sac de thèmes (`themeDuSac`, `@cdj/core`, sel propre) : chaque rythme une fois par cycle de cinq jours, jamais deux
// jours de suite le même. **Le rythme dominant du biome** (sa fiche, `docs/track/biomes.md`) prend la place du rythme « mixte » de son jour, sauf s'il est celui du sac la veille
// ou le lendemain : il sort donc deux fois plus que les autres dans ce biome, et **deux jours qui se suivent n'ont jamais le même rythme** (testé). Un jour d'une version d'avant
// (le registre des jours) n'a pas de rythme ; le sac le compte comme « rapide » (il a pu avoir le motif) : le premier jour de la v21 n'est donc pas rapide.
// Pur, direct (trois cycles au plus, aucune histoire) : quelques microsecondes.

export const RYTHMES = ["technique", "rapide", "mixte", "vertical", "aerien"] as const;
export type Rythme = (typeof RYTHMES)[number];

/** Première version du générateur qui a des rythmes, des fiches de biomes et la règle du motif (lot V2). */
export const GENERATOR_RYTHMES = 21;

/**
 * Lot TC1 : la première version du générateur des séquences techniques (`figuresTechniques.ts`) — et de la règle des rythmes qui sort l'aérien moins souvent et le technique plus
 * souvent (`rythmeDuJour`). Ici et non dans themesVersion.ts : les figures la lisent, et themesVersion.ts lit ce fichier.
 */
export const GENERATOR_TECHNIQUES = 24;

/**
 * Lot TM1 : la première version du générateur des plaques spéciales (`figuresPlaques.ts` : glissante, rebond, moteur coupé avant une descente, direction bloquée avant un saut ;
 * `BLOCS_V25`, themesVersion.ts : les familles de blocs de chaque thème, avec des circuits sans plaque). Ici et non dans themesVersion.ts : les figures la lisent.
 */
export const GENERATOR_PLAQUES = 25;

/**
 * Lot TM2 : la première version du générateur des **obstacles animés** (`figuresObstacles.ts`) et de la **mécanique du jour** (`mecaniques.ts` : chaque jour met une mécanique à l'honneur,
 * garantie au moins deux fois dans le circuit). Ici et non dans mecaniques.ts : les figures la lisent, et mecaniques.ts lit les figures.
 */
export const GENERATOR_MECANIQUES = 26;

/**
 * Lot TM5 : la première version du générateur qui pose des **murs** (`figuresMurs.ts`) dans les circuits du jour et du Salon : les murs sont la cinquième mécanique du sac
 * (`mecaniques.ts`). Ici et non dans mecaniques.ts : les figures la lisent.
 */
export const GENERATOR_MURS = 27;

/**
 * Lot TCG11 : la première version du générateur dont **la rotation compte Volcan et Lagon** (dix thèmes dans le sac et au Salon), et dont un jour « obstacles » au Stade, à la Nuit
 * ou au Rallye peut monter à 46 s (ces thèmes gardent leurs figures).
 */
export const GENERATOR_DIX_THEMES = 28;

/** Le rythme dominant de chaque biome (sa fiche, `docs/track/biomes.md`). */
export const RYTHME_DOMINANT: Readonly<Record<ThemeName, Rythme>> = {
  stade: "rapide",
  rallye: "aerien",
  banquise: "mixte",
  nuit: "aerien",
  campagne: "technique",
  canyon: "technique",
  col: "vertical",
  ville: "technique",
  // Lot TT1 (hors rotation) : les sauts au-dessus des coulées.
  volcan: "aerien",
  // Lot TT2 (hors rotation) : des chicanes, des virages de promenade, un saut de quai : la technique.
  lagon: "technique",
};

const RAPIDE = RYTHMES.indexOf("rapide");
const MIXTE = RYTHMES.indexOf("mixte");
const REGLES: ReglesSac = { n: RYTHMES.length, sel: 0x7e7a, ancien: () => RAPIDE, estAncien: (day) => generatorVersionOf(day) < GENERATOR_RYTHMES };

/**
 * Le rythme du circuit d'un jour (ou d'une graine du Salon), ou `null` pour une version d'avant les rythmes. `theme` : le thème du circuit (celui du jour par défaut ; un thème
 * imposé par un essai ou le planning donne son rythme dominant).
 */
export function rythmeDuJour(day: number, generator = generatorVersionOf(day), theme?: ThemeName): Rythme | null {
  if (generator < GENERATOR_RYTHMES) return null;
  const r = rythme21(day, generator, theme);
  if (generator < GENERATOR_TECHNIQUES) return r;
  // Lot TC1 (v24) : un cycle de cinq jours sur deux (le cycle impair du sac), le jour aérien devient technique — sauf si la veille ou le lendemain l'est déjà (deux jours qui se
  // suivent n'ont jamais le même rythme) — et un biome dont le rythme dominant est l'aérien (Rallye, Nuit) ne le prend pas à la place du jour mixte. L'aérien sort donc deux fois
  // moins, le technique une fois et demie plus. Un jour aérien n'a jamais un voisin aérien (le sac ne répète pas, et le dominant ne prend pas la place d'un voisin du sac) : le
  // rythme des voisins est celui de la v21, sauf l'aérien qui ne touche pas cette règle.
  const impair = (Math.floor(day / RYTHMES.length) & 1) === 1;
  if (!impair) return r;
  if (r === "aerien" && themeDuSac(day, REGLES) !== MIXTE) {
    const voisin = (d: number) => rythme21(d, generator);
    return voisin(day - 1) === "technique" || voisin(day + 1) === "technique" ? r : "technique";
  }
  if (r === "aerien") return "mixte";
  return r;
}

/** Le rythme d'un jour selon la règle de la v21 (lot V2). */
function rythme21(day: number, generator: number, theme?: ThemeName): Rythme {
  const sac = (d: number) => themeDuSac(d, REGLES);
  const r = sac(day);
  if (r !== MIXTE) return RYTHMES[r]!;
  const dominant = RYTHMES.indexOf(RYTHME_DOMINANT[theme ?? themeForDay(day, generator).name]);
  return RYTHMES[dominant === sac(day - 1) || dominant === sac(day + 1) ? MIXTE : dominant]!;
}
