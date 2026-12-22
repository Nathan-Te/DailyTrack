import { daysFromCivil, formatDay } from "@cdj/core";
import { ALT_KEPT_VERSION, BRIDGE_VERSION, CANNON_VERSION, DESERT_VERSION, GRAVITY_VERSION, HAZARD_VERSION, LAYOUT_VERSION, MOBILE_VERSION, CHECKPOINT_ZONE_VERSION, JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, LASER_VERSION, MIN_HOLD_VERSION, MUSHROOM_VERSION, PLATFORM_VERSION, PRESS_VERSION, RESTART_VERSION, SINGLE_CLOCK_VERSION, STALACTITE_VERSION } from "./constants";
import { idiv } from "./idiv";
import { DESERT_GENERATOR, jumpThemeOfSim, type JumpThemeName } from "./themes";
import type { SlowRoute } from "./voies";

// Lot 21 : le numéro du niveau du jour, son identifiant et ses médailles (venus de `daily.ts`, le générateur, sans rien changer) : la page du jeu les lit au
// premier chargement, sans le catalogue des morceaux ni le générateur. `daily.ts` les réexporte : tout importeur d'avant les trouve où il les trouvait.

/** Le niveau n° 1 : le 16/10/2026 (numéro de jour, comme `parseDay`). */
export const PREMIER_JOUR_JUMP = daysFromCivil(2026, 10, 16);

/** Numéro du niveau du jour (1 le 16/10/2026 ; 0 ou moins avant). */
export function levelNumber(day: number): number {
  return day - PREMIER_JOUR_JUMP + 1;
}

/** Lot JC1 : le générateur des niveaux d'une version de simulation (g27 pour la 15, g26 pour la 14, etc.) : celui dont `dailyLevelId` écrit le numéro. */
export function generatorOfSim(simVersion: number): number {
  return simVersion >= LAYOUT_VERSION ? LAYOUT_GENERATOR : simVersion >= HAZARD_VERSION ? HAZARD_GENERATOR : simVersion >= GRAVITY_VERSION ? GRAVITY_GENERATOR : simVersion >= MOBILE_VERSION ? MOBILE_GENERATOR : simVersion >= DESERT_VERSION ? DESERT_GENERATOR : simVersion >= CANNON_VERSION ? CANNON_GENERATOR : simVersion >= CHECKPOINT_ZONE_VERSION ? CHECKPOINT_ZONE_GENERATOR : simVersion >= MIN_HOLD_VERSION ? LAME_GENERATOR : simVersion >= ALT_KEPT_VERSION ? THEME_BAG_GENERATOR : simVersion >= RESTART_VERSION ? RESTART_GENERATOR : simVersion >= BRIDGE_VERSION ? BRIDGE_GENERATOR : simVersion >= LASER_VERSION ? LASER_GENERATOR : simVersion >= STALACTITE_VERSION ? STALACTITE_GENERATOR : simVersion >= MUSHROOM_VERSION ? MUSHROOM_GENERATOR : simVersion >= PRESS_VERSION ? PRESS_GENERATOR : simVersion >= PLATFORM_VERSION ? PLATFORM_GENERATOR : simVersion >= SINGLE_CLOCK_VERSION ? SINGLE_CLOCK_GENERATOR : SECTION_CLOCK_GENERATOR;
}

/**
 * Identifiant du niveau d'une date : `jour-AAAA-MM-JJ-g<JUMP_GENERATOR_VERSION>` (identifiant des rediffusions et de la mémoire). Un thème
 * **forcé** (lot 11 : un autre que celui de la date) y ajoute `-t<thème>` : c'est un essai (`forcedTheme`), jamais enregistré.
 */
export function dailyLevelId(day: number, forced: JumpThemeName | null = null, simVersion = JUMP_SIM_VERSION): string {
  const natural = jumpThemeOfSim(day, simVersion);
  const g = generatorOfSim(simVersion);
  return `jour-${formatDay(day)}-g${g}${forced !== null && forced !== natural ? `-t${forced}` : ""}`;
}

/** Lot 15 : le dernier générateur des niveaux en version 3 (g9, lot 13) : `dailyLevel(jour, thème, 3)` le rend encore, à l'identique. */
export const SECTION_CLOCK_GENERATOR = 9;
/**
 * Lot 20 : le dernier générateur des niveaux en version 4 (g14, lot 19) : `dailyLevel(jour, thème, 4)` le rend encore, à l'identique (référence v4 : le catalogue
 * sans les morceaux à plateformes, la même règle de variété). Les niveaux du jour depuis le générateur g15 (`PLATFORM_GENERATOR`) sont en version 5.
 */
export const SINGLE_CLOCK_GENERATOR = 14;
export const PLATFORM_GENERATOR = 15;
/**
 * Lot 22 : le dernier générateur des niveaux en version 5 est g15 : `dailyLevel(jour, thème, 5)` le rend encore, à l'identique (référence v5 : le catalogue sans
 * les morceaux à presses, la même règle de variété). Les niveaux du jour depuis le générateur g16 (`PRESS_GENERATOR`) sont en version 6.
 */
export const PRESS_GENERATOR = 16;
/**
 * Lot 23 : le dernier générateur des niveaux en version 6 est g16 : `dailyLevel(jour, thème, 6)` le rend encore, à l'identique (référence v6 : le catalogue sans les
 * morceaux à champignons, la même règle de variété). Les niveaux du jour depuis le générateur g17 (`MUSHROOM_GENERATOR`) sont en version 7.
 */
export const MUSHROOM_GENERATOR = 17;
/**
 * Lot 24 : le dernier générateur des niveaux en version 7 est g17 : `dailyLevel(jour, thème, 7)` le rend encore, à l'identique (référence v7 : le catalogue sans les
 * morceaux à stalactites, la même règle de variété). Les niveaux du jour depuis le générateur g18 (`STALACTITE_GENERATOR`) sont en version 8.
 */
export const STALACTITE_GENERATOR = 18;
/**
 * Lot 25 : le dernier générateur des niveaux en version 8 est g18 : `dailyLevel(jour, thème, 8)` le rend encore, à l'identique (référence v8 : le catalogue sans les
 * morceaux à lasers, la règle de variété à 3 jours). Les niveaux du jour depuis le générateur g19 (`LASER_GENERATOR`) sont en version 9.
 */
export const LASER_GENERATOR = 19;
/**
 * Lot 26 : le dernier générateur des niveaux en version 9 est g19 : `dailyLevel(jour, thème, 9)` le rend encore, à l'identique (référence v9 : le catalogue sans les morceaux
 * à ponts, sans la règle d'équilibre des mécaniques). Les niveaux du jour depuis le générateur g20 (`BRIDGE_GENERATOR`) sont en version 10.
 */
export const BRIDGE_GENERATOR = 20;
/**
 * Lot 27 : le dernier générateur des niveaux en version 10 est g20 : `dailyLevel(jour, thème, 10)` le rend encore, à l'identique (référence v10 : mort avant le premier point = reprise au départ,
 * chrono qui continue ; forêt à rafales). Les niveaux du jour depuis le générateur g21 (`RESTART_GENERATOR`) sont en version 11.
 */
export const RESTART_GENERATOR = 21;
/**
 * Lot 28 : le dernier générateur des niveaux en version 11 est g21 : `dailyLevel(jour, thème, 11)` le rend encore, à l'identique (référence v11 : les blocs alternés repartent de A à la reprise).
 * Les niveaux du jour depuis le générateur g22 (`ALT_KEPT_GENERATOR`) sont en version 12.
 */
export const ALT_KEPT_GENERATOR = 22;
/**
 * Lot V1 : le dernier générateur des niveaux en version 12 est g23 (le sac de thèmes ; la physique et les morceaux de g22 ne changent pas) : `dailyLevel(jour, thème, 12)` le rend encore, à
 * l'identique (référence v12 : `daily-golden-v12.json`, id `…-g23`). Lot 30 : les niveaux du jour depuis le générateur g24 (`MIN_HOLD_GENERATOR`) sont en version 13.
 */
export const THEME_BAG_GENERATOR = 23;
/**
 * Lot 30 : le premier générateur des niveaux en version 13 (le maintien minimal du saut) : g24. `dailyLevel(jour, thème, 12)` rend encore g23 à l'identique ; un jour figé de la version 13
 * exige un générateur ≥ 24 et réciproquement (`frozen.ts`).
 */
export const MIN_HOLD_GENERATOR = 24;
/**
 * Lot 31 : le dernier générateur des niveaux en version 13 est g25 (la place autour de la lame, la portion dure sur la pire phase ; la simulation ne change pas) : `dailyLevel(jour, thème, 13)`
 * le rend encore, à l'identique (référence v13 : `daily-golden-v13.json`, id `…-g25`). Lot 32 : les niveaux du jour depuis le générateur g26 (`CHECKPOINT_ZONE_GENERATOR`) sont en version 14.
 */
export const LAME_GENERATOR = 25;
/**
 * Lot 32 : le premier générateur des niveaux en version 14 (un point de passage ne se valide que sur son palier, aucun raccourci par point de passage) : g26. Un jour figé de la version 14 exige
 * un générateur ≥ 26 et réciproquement (`frozen.ts`).
 */
export const CHECKPOINT_ZONE_GENERATOR = 26;
/**
 * Lot JC1 : le premier générateur des niveaux en version 15 (canons, boulets et patrouilleurs : les nouveaux morceaux et la règle des jours à canons ou ennemis) : g27. Un jour figé de la version 15 exige
 * un générateur ≥ 27 et réciproquement (`frozen.ts`) ; g26 reste celui des niveaux en version 14.
 */
export const CANNON_GENERATOR = 27;

// Lot JC2 : g28, le premier générateur des niveaux en version 16 (le Désert). Un jour figé de la version 16 exige un générateur ≥ 28 et réciproquement (`frozen.ts`).
export { DESERT_GENERATOR };

/**
 * Lot JM1 : g29, le premier générateur des niveaux en version 18 (les plateformes en cercle, qui tombent, les ascenseurs et leurs morceaux ; la règle des jours à plateformes mobiles). Un jour figé de la
 * version 18 exige un générateur ≥ 29 et réciproquement (`frozen.ts`) ; g28 reste celui des niveaux en version 16.
 */
export const MOBILE_GENERATOR = 29;

/**
 * Lot JM2 : g30, le premier générateur des niveaux en version 19 (les portiques de gravité, les murs accrocheurs et leurs morceaux ; la règle des jours à capacité nouvelle, avec un morceau de découverte d'abord). Un jour figé
 * de la version 19 exige un générateur ≥ 30 et réciproquement (`frozen.ts`) ; g29 reste celui des niveaux en version 18.
 */
export const GRAVITY_GENERATOR = 30;

/**
 * Lot JM3 : g31, le premier générateur des niveaux en version 20 (les volants, sauteurs et épineux, les boulets qui roulent, les sols qui s'effondrent en chaîne et leurs morceaux). Un jour figé
 * de la version 20 exige un générateur ≥ 31 et réciproquement (`frozen.ts`) ; g30 reste celui des niveaux en version 19.
 */
export const HAZARD_GENERATOR = 31;
/** Lot JM4 : la mécanique à l\'honneur et les formes (niveaux en version 21). */
export const LAYOUT_GENERATOR = 32;

/** Médailles : facteurs (en pour cent) du temps de l'auteur, arrondis au pas supérieur. À calibrer sur de vraies parties (seed § 5). */
export const MEDAL_PERCENT = { gold: 110, silver: 130, bronze: 160 } as const;

/** Les médailles d'un niveau, en pas (le temps de l'auteur est le palier au-dessus de l'or). */
export interface JumpMedals {
  author: number;
  gold: number;
  silver: number;
  bronze: number;
}

export type JumpMedal = keyof JumpMedals;

/** Pas × pour cent ÷ 100, arrondi au pas supérieur (entiers seulement). */
const ceilPercent = (ticks: number, percent: number): number => idiv(ticks * percent + 99, 100);

/**
 * Lot G1 — **médailles assouplies** (demande de Nathan, 28/10/2026 : le Diamant, au temps exact de l'auteur, était imprenable) : pour les niveaux de la version
 * `MEDAILLES_ASSOUPLIES_VERSION` et suivantes, le **seuil du Diamant est à 105 %** du temps de l'auteur (la preuve du niveau, que personne ne bat), l'or à 115 %, l'argent
 * à 137 %, le bronze à 170 % ; les versions d'avant gardent leurs seuils (or 110 %, argent 130 %, bronze 160 %, Diamant = le temps de l'auteur). **Aucune date** : un jour
 * déjà servi garde ses médailles parce que « Mettre en production » le fige (fichier `levels/AAAA-MM-JJ.json`, `medailles`) avec le code alors en production ; les jours
 * suivants prennent les nouvelles. Le fantôme Diamant est la trajectoire de l'auteur **étirée jusqu'à ce seuil** (serveur, `apps/api/CLAUDE.md`).
 */
export const MEDAL_PERCENT_G1 = { author: 105, gold: 115, silver: 137, bronze: 170 } as const;

/** Première version des niveaux aux médailles assouplies du lot G1 : la version 12 (lot 28 de DailyJump, pas encore servie au moment du lot). */
export const MEDAILLES_ASSOUPLIES_VERSION = ALT_KEPT_VERSION;

/** Les médailles d'un niveau à partir du temps de l'auteur et de la version du niveau (les références des versions d'avant gardent leurs seuils). */
export function jumpMedalsFor(authorTicks: number, simVersion = JUMP_SIM_VERSION): JumpMedals {
  const p = simVersion >= MEDAILLES_ASSOUPLIES_VERSION ? MEDAL_PERCENT_G1 : { author: 100, ...MEDAL_PERCENT };
  return {
    author: p.author === 100 ? authorTicks : ceilPercent(authorTicks, p.author),
    gold: ceilPercent(authorTicks, p.gold),
    silver: ceilPercent(authorTicks, p.silver),
    bronze: ceilPercent(authorTicks, p.bronze),
  };
}

/** La meilleure médaille d'un temps (en pas), ou null. */
export function jumpMedalFor(ticks: number, medals: JumpMedals): JumpMedal | null {
  if (ticks <= medals.author) return "author";
  if (ticks <= medals.gold) return "gold";
  if (ticks <= medals.silver) return "silver";
  if (ticks <= medals.bronze) return "bronze";
  return null;
}

/** Lot 16 : marge du bronze au-dessus du temps « toutes voies lentes » (pour cent). */
export const SLOW_BRONZE_MARGIN = 110;

/**
 * Lot 16 — les médailles d'un niveau à voies lentes : celles du temps de l'auteur (`jumpMedalsFor`), puis, au minimum, **l'or sous le temps
 * de n'importe quelle voie lente** (auteur + le plus petit surcoût − 1 pas) et **le bronze au-dessus du temps « toutes voies lentes »** avec
 * `SLOW_BRONZE_MARGIN` ; l'argent reste entre les deux. La calibration complète est pour le lot 17.
 */
export function medalsWithSlow(author: number, slow: readonly Pick<SlowRoute, "fastTicks" | "slowTicks">[], simVersion = JUMP_SIM_VERSION): JumpMedals {
  const m = jumpMedalsFor(author, simVersion);
  if (slow.length === 0) return m;
  const minExtra = slow.reduce((n, r) => (r.slowTicks - r.fastTicks < n ? r.slowTicks - r.fastTicks : n), slow[0]!.slowTicks - slow[0]!.fastTicks);
  const all = author + slow.reduce((n, r) => n + r.slowTicks - r.fastTicks, 0);
  const goldMax = author + minExtra - 1;
  const gold = m.gold > goldMax ? goldMax : m.gold;
  const bronzeMin = ceilPercent(all, SLOW_BRONZE_MARGIN);
  const bronze = m.bronze < bronzeMin ? bronzeMin : m.bronze;
  const silver = m.silver < gold ? gold : m.silver > bronze ? bronze : m.silver;
  return { author: m.author, gold, silver, bronze };
}
