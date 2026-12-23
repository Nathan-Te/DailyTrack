import { Rng, mixSeed, themeDuSac, type ReglesSac } from "@cdj/core";
import { GENERATOR_VERSION } from "./constants";
import { GENERATOR_SAC_THEMES, generatorVersionOf } from "./dailyId";
import { GENERATOR_DIX_THEMES } from "./rythmes";
import type { BlockSurface, ShoulderKind, WidthLetter } from "./track";

// Les thèmes du jour (lot 8). Le thème est tiré de la date (même graine que la palette avant le lot 8) ; il règle :
// - la palette (couleurs de la scène) ;
// - les largeurs de route (lot 12) : poids de l'étroite, de la normale et de la large, et nombre de changements de largeur ;
// - les zones de revêtement (terre, glace, herbe) : nombre de zones et poids de chaque revêtement ;
// - les virages relevés (chance qu'un virage le soit) et les blocs à effet (super turbo, moteur coupé) ;
// - le relief (lot 17) : nombre de reliefs marqués (montées, crêtes, descentes) et part des plus raides ;
// - les sauts : chance d'un vrai saut au-dessus du vide, et chance de sections sans rebords sur les parties surélevées ;
// - les cuves (lot 18) : chance d'une cuve droite, d'un mur latéral ou d'un virage en cuve ;
// - un passage signature : une figure (figures.ts) que le circuit du thème contient toujours ;
// - les figures (lot 20) : celles que le thème favorise (tirées plus souvent) et celles qu'il s'interdit ;
// - l'identité (lot 21) : les bas-côtés (herbe, terre et gravier, neige poudreuse ou vide) et leur part, la route bosselée, une figure
//   obligatoire (sa « règle propre ») ; la lumière est côté jeu (palette, `trackMesh.ts`).
// - lot 22 : Canyon, Col alpin et Ville (le sable est leur bas-côté ou leur revêtement) ; les figures propres à un thème (`only`, figures.ts)
//   ne sortent que chez lui.
// Changer un thème (ou en ajouter un) change le circuit d'une date : `GENERATOR_VERSION` +1.

export const PALETTES = ["desert", "neige", "nuit", "neon", "campagne", "stade", "canyon", "alpin", "ville", "volcan", "lagon"] as const;
export type PaletteName = (typeof PALETTES)[number];

/** La rotation d'avant la v28 (huit thèmes) : celle de l'ancienne règle et du sac des jours d'avant `GENERATOR_DIX_THEMES`. Ne change jamais. */
export const THEME_NAMES_27 = ["stade", "rallye", "banquise", "nuit", "campagne", "canyon", "col", "ville"] as const;
/** Les thèmes du sac du jour (lot V1) et du Salon : **la rotation**. Changer cette liste change le thème de chaque jour à venir (`GENERATOR_VERSION` +1). Lot TCG11 : Volcan et Lagon. */
export const THEME_NAMES = [...THEME_NAMES_27, "volcan", "lagon"] as const;
/** Un thème de la rotation (sac du jour, Salon, planning). */
export type ThemeDeRotation = (typeof THEME_NAMES)[number];
/** Les thèmes **hors de la rotation** (jouables par `?theme=`, jamais tirés ni proposés au planning) : un thème neuf y attend la validation de Nathan. Vide depuis le lot TCG11 (Volcan et Lagon sont entrés). */
export const THEMES_HORS_ROTATION = [] as const;
/** Tous les thèmes jouables : la rotation, puis ceux qui attendent d'y entrer. */
export const TOUS_LES_THEMES = [...THEME_NAMES, ...THEMES_HORS_ROTATION] as const;
export type ThemeName = (typeof TOUS_LES_THEMES)[number];
export const estDeRotation = (name: string, generator: number = GENERATOR_VERSION): name is ThemeDeRotation => ((generator < GENERATOR_DIX_THEMES ? THEME_NAMES_27 : THEME_NAMES) as readonly string[]).includes(name);

/** Passages signature : voir `composeSpec` (generator.ts) pour les blocs de chacun. Lot TT1 : `lavaJump`, le saut au-dessus d'une coulée (Volcan) ; lot TT2 : `ilotJump`, le saut d'un îlot à l'autre au-dessus de l'eau (Lagon). */
export type Signature = "turboBank" | "dirtJump" | "iceChicane" | "cutRun" | "dirtPinch" | "rockJump" | "switchbacks" | "rightAngles" | "lavaJump" | "ilotJump";

export interface Theme {
  name: ThemeName;
  /** Nom affiché dans l'en-tête et les archives. */
  label: string;
  palette: PaletteName;
  /** Zones de revêtement : nombre (min, max) et poids de chaque revêtement ; `null` = route partout. */
  zones: { count: [number, number]; surfaces: [BlockSurface, number][] } | null;
  /** Largeurs de route : poids de chacune (la largeur de départ et chaque changement s'en tirent) et nombre de changements (min, max). */
  widths: { weights: Record<WidthLetter, number>; changes: [number, number] };
  /** Chance (%) qu'un virage soit relevé. */
  bankChance: number;
  /** Chance (%) d'un super turbo dans un créneau calme. */
  turboChance: number;
  /** Un bloc de moteur coupé (suivi d'un point de contrôle) sur le circuit. */
  cut: boolean;
  /** Relief (lot 17) : nombre (min, max) de reliefs marqués (le premier est toujours d'au moins deux niveaux) et chance (%) qu'un relief soit raide (U2 / U3, D2 / D3). */
  relief: { hills: [number, number]; steep: number };
  /** Chance (%) d'un vrai saut (rampe, vide, réception) en plus de la signature ; 100 = tous les circuits du thème en ont un. */
  jumpChance: number;
  /** Chance (%) qu'une partie surélevée du circuit n'ait pas de rebords. */
  openChance: number;
  /** Chance (%) d'une cuve (lot 18) : cuve droite, mur latéral ou virage en cuve ; 100 = tous les circuits du thème en ont une. */
  cuveChance: number;
  signature: Signature;
  /**
   * Figures (lot 20) : noms des figures favorites (poids ×4) et interdites du thème ; `require` (lot 21) : le circuit contient toujours
   * l'une d'elles (jamais au repos, comme la signature) — la règle propre du thème ; `requireAlso` (lot 48) : une seconde règle de même forme ;
   * `vedettes` (lot 49, v18) : les figures signatures de la fiche du thème, **une par circuit, à tour de rôle** (la `k`-ième apparition du thème
   * prend `vedettes[k mod n]` et s'interdit les autres) : deux circuits consécutifs d'un même thème n'ont jamais la même (voir `themeOccurrence`, generator.ts) ;
   * `aussi` (lot V2, v21) : des figures propres à un autre thème (`only`) que celui-ci peut tirer aussi.
   * `blocs` (lot 58, v22) : les familles de blocs nouveaux du thème (`FIGURES_LOT58`) ; chaque circuit en a une.
   * `sauts`, `transitions` (lot 57b, v23) : les sauts et les transitions de la grammaire du thème ; chaque circuit en a un saut et, si le budget le permet, une transition, à tour de rôle.
   */
  figures: { favor: readonly string[]; ban: readonly string[]; require?: readonly string[]; requireAlso?: readonly string[]; vedettes?: readonly string[]; aussi?: readonly string[]; blocs?: readonly string[]; sauts?: readonly string[]; transitions?: readonly string[] };
  /**
   * Bas-côtés (lot 21) : revêtement de la bande au bord de la route (ou le vide) et part (%) des blocs qui peuvent en porter, posés par
   * séries de 3 à 6 blocs (voir `assignShoulders`, generator.ts).
   */
  shoulder: { kind: ShoulderKind | "void"; share: number };
  /** Route bosselée (lot 21) : nombre (min, max) de séries de 2 à 4 droites bosselées. */
  bumpy: [number, number];
  /** Virages serrés (une cellule) permis par circuit (lot 22) : `MAX_TIGHT` (2) par défaut ; Ville en veut jusqu'à 4 (angles droits). */
  maxTight?: number;
}

/** Virages serrés permis par circuit, signature comprise : 2 sauf thème qui en fait son identité (Ville : 4). */
export const MAX_TIGHT = 2;
export const maxTightOf = (theme: Theme): number => theme.maxTight ?? MAX_TIGHT;

/** Figures qui n'ont de sens que sur de la route (terre, glace) ou de la cuve : interdites là où le thème n'en a pas. */
const ICE = ["slalom-glace", "chicane-glace", "glace-coupe-virage"];
const DIRT = ["epingle-terre", "etranglement-terre", "saut-terre", "changement-revetement"];
const CUVES = ["cuve-droite", "mur-lateral", "virage-cuve", "saut-cuve", "descente-cuve-saut", "saut-paroi"];

export const THEMES: Readonly<Record<ThemeName, Readonly<Theme>>> = {
  stade: { name: "stade", label: "Stade", palette: "stade", shoulder: { kind: "grass", share: 85 }, bumpy: [0, 0], zones: null, widths: { weights: { e: 1, n: 3, l: 6 }, changes: [1, 2] }, bankChance: 35, turboChance: 30, cut: false, relief: { hills: [1, 3], steep: 60 }, jumpChance: 100, openChance: 0, cuveChance: 100, signature: "turboBank", figures: { favor: ["turbo-courbe", "saut-releve", "saut-paroi", "saut-virage", "descente-cuve-saut", "turbo-saut-releve", "plaque-virage", "chaine-turbo", "releve-contre", "esse-relevee"], ban: [...ICE, ...DIRT] } },
  rallye: { name: "rallye", label: "Rallye", palette: "desert", shoulder: { kind: "gravel", share: 75 }, bumpy: [1, 2], zones: { count: [2, 3], surfaces: [["dirt", 1]] }, widths: { weights: { e: 6, n: 3, l: 1 }, changes: [1, 2] }, bankChance: 10, turboChance: 0, cut: false, relief: { hills: [2, 3], steep: 50 }, jumpChance: 60, openChance: 0, cuveChance: 0, signature: "dirtJump", figures: { require: ["epingle-terre", "demi-tour-large"], favor: ["saut-terre", "epingle-terre", "demi-tour-large", "changement-revetement", "saut-simple", "virage-aveugle", "crete-virage", "descente-plaque", "virage-descente"], ban: [...ICE, ...CUVES] } },
  banquise: { name: "banquise", label: "Banquise", palette: "neige", shoulder: { kind: "snow", share: 70 }, bumpy: [0, 0], zones: { count: [2, 2], surfaces: [["ice", 3], ["dirt", 1]] }, widths: { weights: { e: 1, n: 3, l: 5 }, changes: [1, 2] }, bankChance: 15, turboChance: 0, cut: false, relief: { hills: [1, 3], steep: 30 }, jumpChance: 35, openChance: 0, cuveChance: 25, signature: "iceChicane", figures: { favor: ["slalom-glace", "chicane-glace", "glace-coupe-virage", "changement-revetement", "esse-relevee", "demi-tour-large", "pincement"], ban: ["etranglement-terre", "saut-terre"] } },
  nuit: { name: "nuit", label: "Nuit", palette: "nuit", shoulder: { kind: "void", share: 30 }, bumpy: [0, 0], zones: null, widths: { weights: { e: 3, n: 4, l: 3 }, changes: [2, 3] }, bankChance: 20, turboChance: 25, cut: true, relief: { hills: [2, 3], steep: 60 }, jumpChance: 100, openChance: 70, cuveChance: 100, signature: "cutRun", figures: { favor: ["descente-cuve-saut", "saut-paroi", "coupe-virage", "saut-virage", "double-saut", "virage-aveugle", "virage-descente", "turbo-epingle", "plaque-epingle"], ban: [...ICE, ...DIRT] } },
  campagne: { name: "campagne", label: "Campagne", palette: "campagne", shoulder: { kind: "grass", share: 75 }, bumpy: [0, 0], zones: { count: [2, 3], surfaces: [["dirt", 2], ["grass", 1]] }, widths: { weights: { e: 6, n: 3, l: 1 }, changes: [1, 2] }, bankChance: 10, turboChance: 0, cut: false, relief: { hills: [2, 3], steep: 40 }, jumpChance: 40, openChance: 0, cuveChance: 0, signature: "dirtPinch", figures: { require: ["crete-virage", "virage-aveugle"], favor: ["etranglement-terre", "epingle-terre", "changement-revetement", "virage-aveugle", "crete-virage", "virage-descente", "freinage-epingle", "pincement"], ban: [...ICE, ...CUVES] } },
  canyon: { name: "canyon", label: "Canyon", palette: "canyon", shoulder: { kind: "sand", share: 80 }, bumpy: [0, 0], zones: { count: [2, 3], surfaces: [["sand", 1]] }, widths: { weights: { e: 3, n: 4, l: 3 }, changes: [1, 2] }, bankChance: 20, turboChance: 25, cut: false, relief: { hills: [1, 3], steep: 60 }, jumpChance: 100, openChance: 35, cuveChance: 85, signature: "rockJump", figures: { favor: ["paroi-long-saut", "demi-tour-large", "crete-virage", "virage-aveugle", "colline-raide", "virage-descente", "esse-relevee", "releve-contre"], ban: [...ICE, ...DIRT, "cuve-droite"] } },
  col: { name: "col", label: "Col alpin", palette: "alpin", shoulder: { kind: "snow", share: 60 }, bumpy: [0, 0], zones: { count: [0, 2], surfaces: [["ice", 1]] }, widths: { weights: { e: 2, n: 5, l: 3 }, changes: [1, 2] }, bankChance: 30, turboChance: 15, cut: false, relief: { hills: [3, 4], steep: 85 }, jumpChance: 25, openChance: 80, cuveChance: 0, signature: "switchbacks", figures: { favor: ["lacets", "demi-tour-large", "virage-descente", "descente-plaque", "colline-raide", "releve-contre", "esse-relevee", "plaque-epingle", "freinage-epingle"], ban: [...ICE, ...DIRT, ...CUVES] } },
  ville: { name: "ville", label: "Ville", palette: "ville", shoulder: { kind: "gravel", share: 0 }, bumpy: [0, 0], zones: null, widths: { weights: { e: 5, n: 5, l: 0 }, changes: [1, 2] }, bankChance: 0, turboChance: 20, cut: false, relief: { hills: [1, 2], steep: 30 }, jumpChance: 30, openChance: 0, cuveChance: 0, maxTight: 4, signature: "rightAngles", figures: { require: ["u-urbain", "freinage-epingle", "plaque-epingle", "turbo-epingle", "s-serre-large"], favor: ["chicane-angles", "u-urbain", "freinage-epingle", "plaque-epingle", "turbo-epingle", "s-serre-large", "pincement", "slalom-route", "virage-descente"], ban: [...ICE, ...DIRT, ...CUVES, "saut-etroit"] } },
  // Lot TT1 (hors rotation) : la lave est le vide — ses bas-côtés et ses parties sans rebords donnent sur elle (y tomber = une chute ordinaire). Route d'obsidienne : la route
  // ordinaire, habillée par le décor. Sa signature est un saut au-dessus d'une coulée ; ses figures propres (figuresVolcan.ts) : épingles et crêtes au bord du cratère.
  volcan: { name: "volcan", label: "Volcan", palette: "volcan", shoulder: { kind: "void", share: 30 }, bumpy: [0, 1], zones: null, widths: { weights: { e: 3, n: 5, l: 2 }, changes: [1, 2] }, bankChance: 15, turboChance: 20, cut: false, relief: { hills: [2, 3], steep: 60 }, jumpChance: 100, openChance: 40, cuveChance: 0, signature: "lavaJump", figures: { favor: ["epingle-cratere", "crete-cratere", "saut-virage", "double-saut", "crete-virage", "virage-descente", "freinage-epingle", "plaque-epingle"], ban: [...ICE, ...DIRT, ...CUVES] } },
  // Lots TT2 et TT2b (hors rotation) : la mer est le vide — ses bas-côtés et ses parties sans rebords donnent sur l'eau (y tomber = une chute ordinaire). Lot TT2b : la mer domine par le sol (plages
  // étroites, `terrain` du décor) et non par le circuit : mêmes tirages que le Port-Plage (35 % de vide, `openChance` 35). Le sable est le revêtement d'avant (la plage de l'îlot : une ou deux zones) ; les chaussées,
  // les ponts et la jetée sont la route ordinaire, habillée par le décor. Sa signature : un saut d'un îlot à l'autre ; ses figures propres (figuresLagon.ts) : l'enchaînement sur la
  // jetée, les virages du pont, le passage sous l'arche.
  lagon: { name: "lagon", label: "Lagon", palette: "lagon", shoulder: { kind: "void", share: 35 }, bumpy: [0, 0], zones: { count: [1, 2], surfaces: [["sand", 1]] }, widths: { weights: { e: 4, n: 4, l: 2 }, changes: [1, 2] }, bankChance: 15, turboChance: 20, cut: false, relief: { hills: [1, 2], steep: 40 }, jumpChance: 100, openChance: 35, cuveChance: 0, signature: "ilotJump", figures: { favor: ["saut-d-ilot", "jetee-etroite", "virages-pont", "sous-l-arche", "slalom-route", "saut-virage", "pincement", "s-serre-large"], ban: [...ICE, ...DIRT, ...CUVES] } },
};
/** Sel du tirage de l'ancienne règle des thèmes (celle des jours d'avant le sac, v19 et avant) et de celle du sac. */
const SEL_THEMES = 0x70a1;

/** L'indice du thème que l'ancienne règle donne à un jour (v19 et avant) : tiré de la date seule, un tirage indépendant par jour (il pouvait répéter la veille). Ne change jamais. */
const indexAncien = (day: number): number => new Rng(mixSeed(day, SEL_THEMES)).int(THEME_NAMES_27.length);

/** Le thème que l'ancienne règle donne à un jour (v19 et avant) : c'est celui de tout jour déjà servi. Ne change jamais. */
export const themeAncien = (day: number): Theme => THEMES[THEME_NAMES_27[indexAncien(day)]!];

/** Lot V1 : les règles du sac de thèmes de Track. Un jour est « ancien » quand le registre des jours (`generatorVersionOf`) lui donne une version d'avant le sac. */
const REGLES_SAC: ReglesSac = { n: THEME_NAMES_27.length, sel: SEL_THEMES, ancien: indexAncien, estAncien: (day) => generatorVersionOf(day) < GENERATOR_SAC_THEMES };
/**
 * Lot TCG11 (v28) : le sac à dix thèmes (les huit d'avant, puis Volcan et Lagon). Un jour d'une version d'avant est « ancien » : il garde le thème du sac à huit (ou de l'ancienne
 * règle), et le premier jour à dix évite de répéter la veille.
 */
const REGLES_SAC_10: ReglesSac = { n: THEME_NAMES.length, sel: SEL_THEMES, ancien: (day) => themeDuSac(day, REGLES_SAC), estAncien: (day) => generatorVersionOf(day) < GENERATOR_DIX_THEMES };

/**
 * Thème de la journée, identique pour tout le monde. **Lot V1 (générateur 20)** : le sac de thèmes — chaque thème une fois par cycle de huit jours (dix depuis la v28), dans un ordre tiré de la
 * graine, jamais deux jours de suite le même (`themeDuSac`, `@cdj/core`, règle commune aux deux jeux) ; un jour que le registre nomme avec une version d'avant garde l'ancienne
 * règle (`themeAncien`), et le premier jour du sac lit le thème de la veille. `generator` : la version du jour (le registre par défaut ; un test ou une mesure peut l'imposer).
 */
export function themeForDay(day: number, generator = generatorVersionOf(day)): Theme {
  if (generator < GENERATOR_SAC_THEMES) return themeAncien(day);
  return THEMES[THEME_NAMES[themeDuSac(day, generator < GENERATOR_DIX_THEMES ? REGLES_SAC : REGLES_SAC_10)]!];
}

export function paletteForDay(day: number, generator = generatorVersionOf(day)): PaletteName {
  return themeForDay(day, generator).palette;
}

/** Thème demandé par un nom (`?theme=banquise`), ou `null`. Lot TT1 : un thème hors rotation (`?theme=volcan`) aussi — un essai, jamais classé. */
export function themeByName(name: string | null | undefined): Theme | null {
  return name && (TOUS_LES_THEMES as readonly string[]).includes(name) ? THEMES[name as ThemeName] : null;
}

/** Lot TT1 : un thème de la rotation par son nom, ou `null` — ce que le planning et le serveur acceptent (un thème hors rotation n'y entre pas). */
export function themeDeRotation(name: string | null | undefined, generator: number = GENERATOR_VERSION): Theme | null {
  return name && estDeRotation(name, generator) ? THEMES[name] : null;
}
