import { Rng, daysFromCivil, formatDay, mixSeed } from "@cdj/core";
import { BEAST_WORDS, beastPointWord } from "./bestiaire";
import { ATTEMPT_DEAD, ATTEMPT_FINISHED, ATTEMPT_RUNNING, checkpointAttempt, circleHitsBox, initialAttempt, sawReach, stepAttempt, type AttemptState, type Box } from "./attempt";
import { ALT_KEPT_VERSION, BRIDGE_VERSION, CANNON_VERSION, CHECKPOINT_ZONE_VERSION, DESERT_VERSION, GRAVITY_VERSION, HAZARD_VERSION, LAYOUT_VERSION, MOBILE_VERSION, PALIER_HEADROOM_ROWS, JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, LASER_VERSION, JUMP_MIN_HOLD, MIN_HOLD_VERSION, MUSHROOM_VERSION, PLATFORM_VERSION, PRESS_VERSION, RESTART_VERSION, SECTION_CLOCK_VERSION, SINGLE_CLOCK_VERSION, STALACTITE_VERSION, TICK_RATE, UNITS_PER_TILE } from "./constants";
import { ALT_KEPT_GENERATOR, CANNON_GENERATOR, CHECKPOINT_ZONE_GENERATOR, LAME_GENERATOR, MIN_HOLD_GENERATOR, THEME_BAG_GENERATOR, MEDAILLES_ASSOUPLIES_VERSION, MEDAL_PERCENT, MEDAL_PERCENT_G1, MUSHROOM_GENERATOR, MOBILE_GENERATOR, GRAVITY_GENERATOR, HAZARD_GENERATOR, LAYOUT_GENERATOR, PLATFORM_GENERATOR, PREMIER_JOUR_JUMP, PRESS_GENERATOR, SECTION_CLOCK_GENERATOR, SINGLE_CLOCK_GENERATOR, SLOW_BRONZE_MARGIN, STALACTITE_GENERATOR, LASER_GENERATOR, BRIDGE_GENERATOR, RESTART_GENERATOR, dailyLevelId, jumpMedalFor, jumpMedalsFor, levelNumber, medalsWithSlow, generatorOfSim, type JumpMedal, type JumpMedals } from "./jours";
import { idiv } from "./idiv";
import { composer, type ReglesComposition } from "./composition";
import { formeTenue, formesDuJour, mecaniqueDuJour, mecaniqueTenue, type Forme, type MecaniqueDuJour } from "./dispositions";
import { PRESS_HEIGHT_TILES, TILE_EMPTY, TILE_SOLID, cannonLane, cycleMod, enemyBox, laserBarBox, laserBox, mushroomPad, parseLevel, platformPos, pressBox, sawCenter, sectionPeriod, withSingleClock, type Level } from "./level";
import { FROZEN_BASE_IDS } from "./figes";
import { platformProblems } from "./plateformes";
import { mushroomPieceProblems } from "./champignonsPieces";
import { mushroomProblems } from "./champignons";
import { cannonProblems } from "./canons";
import { barCourse, laserProblems } from "./lasers";
import { bridgeProblems } from "./ponts";
import { bridgePieceProblems } from "./pontsPieces";
import { stalactiteProblems } from "./stalactites";
import { stalactitePieceProblems } from "./stalactitesPieces";
import { presseProblems } from "./presses";
import { PHASE_HARD, PHASE_REFUSED } from "./phases";
import { ALT_B_REFUSED } from "./etats";
import { PARASITE_CLOSED } from "./parasites";
import { legacyCatalog } from "./legacyRegistry";
import { variantUsable } from "./usable";
import { checkpointShortcutProblems } from "./passages";
import { BLADE_TIGHT } from "./lameTable";
import { MODULES, PALIER_GUARD, PALIER_LENGTH, RACCORD_TAIL, blinkRhythmProblems, buildModule, centerCol, isCleanRun, moduleSolutions, soloLevel, textHash, variantExigence, variantTheme, type ModuleEntry, type ModuleTag, type Palier } from "./modules";
import { verifierGenerateurDuJour } from "./bascules";
import { SIGNATURE_MIN_PIECES, SIGNATURE_MIN_TICKS, SIGNATURE_SHARE_MAX, SIGNATURE_SHARE_MIN, SIGNATURE_SHARE_TARGET, auChangementDesJoursAnciens, jumpThemeOfSim, mechanicOf, type JumpThemeName, type Mechanic } from "./themes";
import { DEFAULT_JUMP_PARAMS, INPUT_JUMP, INPUT_RIGHT } from "./player";
import { decodeReplay, encodeReplay, fromRuns, replayAttempt, toRuns, type JumpReplay } from "./replay";
import { SLOW_MAX_EXTRA, SLOW_MIN_EXIGENCE, SLOW_REACH_ROWS, SLOW_ZONE_WIDTH, carveSlowRoute, slowCostMin, slowGalleryRow, slowHeadroom, slowLedges, slowScript, type SlowRoute } from "./voies";

// Lot 21 : le numéro et l'identifiant d'un niveau, ses médailles et les numéros de générateur de référence sont dans `jours.ts` ; réexportés ici.
export { ALT_KEPT_GENERATOR, CANNON_GENERATOR, MOBILE_GENERATOR, GRAVITY_GENERATOR, HAZARD_GENERATOR, LAYOUT_GENERATOR, CHECKPOINT_ZONE_GENERATOR, LAME_GENERATOR, MIN_HOLD_GENERATOR, THEME_BAG_GENERATOR, MEDAILLES_ASSOUPLIES_VERSION, MEDAL_PERCENT, MEDAL_PERCENT_G1, MUSHROOM_GENERATOR, PLATFORM_GENERATOR, PREMIER_JOUR_JUMP, PRESS_GENERATOR, SECTION_CLOCK_GENERATOR, SINGLE_CLOCK_GENERATOR, SLOW_BRONZE_MARGIN, STALACTITE_GENERATOR, LASER_GENERATOR, BRIDGE_GENERATOR, RESTART_GENERATOR, dailyLevelId, generatorOfSim, jumpMedalFor, jumpMedalsFor, levelNumber, medalsWithSlow, type JumpMedal, type JumpMedals };

// Le niveau du jour (lot 5) : `dailyLevel(jour)` assemble des morceaux du catalogue (lot 4) qui **portent leur solution**, puis **rejoue** la
// suite de ces solutions sur le niveau assemblé. Si elle arrive au bout sans mourir, le niveau est valide et ce rejeu donne le temps de
// l'auteur, d'où les médailles. Fonction pure : la date est un argument (numéro de jour, `@cdj/core`), rien ne lit l'heure.
//
// **Assemblage** (lot 6 ; une rangée = une rangée de tuiles, de haut en bas) :
//   garde · palier de départ `S` · morceau 1 · palier partagé `C` · morceau 2 · … · morceau n · palier d'arrivée · colonne d'arrivée `F`
//   - les paliers sont les **paliers standard** des morceaux (`PALIER_LENGTH` colonnes : sol plein, plein dessous, vide au-dessus) ; le
//     palier de sortie d'un morceau **est** le palier d'entrée du suivant (les mêmes tuiles, aucune colonne de raccord), aligné **par sa
//     rangée** ; son vide monte jusqu'en haut du plus haut des deux morceaux voisins ;
//   - le point de passage `C` du morceau suivant est au début de ce palier, au sol : y reprendre, c'est exactement le départ « à l'arrêt »
//     du morceau seul ;
//   - le premier morceau part à l'**arrêt** (départ `S` au début du premier palier, une colonne de garde devant, comme `buildModule`),
//     tous les suivants en **élan** ;
//   - hors des morceaux et des paliers, **tout est plein** ; une rangée de blocs ferme le haut (les côtés sont fermés par `tileAt`) ; sous
//     un morceau, le vide continue jusqu'en bas du niveau là où sa dernière rangée n'est pas un bloc (on y meurt en tombant, comme dans le
//     morceau seul) ;
//   - chaque morceau est **une section** (ses scies démarrent quand le centre du personnage passe le bord droit du palier qui le précède) ;
//     ses scies mobiles sont recopiées, coordonnées décalées.
//
// **La preuve** : la solution du premier morceau (à l'arrêt), jouée jusqu'à sa **sortie canonique** (le centre passe le bord droit du
// palier, au sol, en course propre : `isCleanRun`) ; puis, **au pas suivant, sans course entre les deux**, la solution en élan du morceau
// suivant, à partir de son entrée (`entryTick` : le pas où, joué seul, il franchit ce même bord) ; et ainsi de suite ; la dernière jusqu'à
// l'arrivée. Une seule possibilité par raccord (plus de repli « l'autre pas » du lot 5) : le raccord strict du lot 6 l'a rendu inutile.
// Cette rediffusion complète est ensuite **rejouée** par `replayAttempt` sur le niveau assemblé : rien n'est supposé.
//
// **Tirages** : `DAILY_DRAWS` tirages par jour (graine `mixSeed(jour, sel)` puis `mixSeed(graine, tirage)`) ; chacun compose une suite de
// morceaux sous les règles ci-dessous, l'assemble et la rejoue ; on garde le meilleur tirage valide (durée et exigence les plus proches du
// centre de la cible). Sans tirage valide, on continue jusqu'à `DAILY_MAX_ATTEMPTS` ; s'il n'y en a toujours pas, niveau de **secours**
// (`FALLBACK_PIECES`, assemblé et validé de la même façon).
//
// **Horloge unique (lot 15, générateur g10, niveaux en version 4)** : l'assemblage et la preuve se font comme ci-dessus, sur le niveau en
// version 3 (chaque section démarre quand la preuve y entre) ; puis chaque section reçoit la **phase** qui fait tourner ses éléments, sur
// l'horloge unique, exactement comme la preuve les rencontrait (`phase ≡ −entrée`, modulo la période de la section) et le niveau passe en
// version 4 (`withSingleClock`) ; la preuve y est **rejouée** : mêmes commandes, même temps, sans mort (la référence passe sans attendre). Ne
// sont posées que les variantes qui passent la **validation toutes phases** (`PHASE_REFUSED`, `npm run phases:modules`) : repartir de leur
// point de passage, à n'importe quelle phase de leur horloge, a une solution jouable par un humain ; et chaque point de reprise est **sûr à
// toute phase** (`respawnProblems`). `dailyLevel(jour, thème, 3)` rend encore le niveau g9 d'une date (référence v3, golden).
//
// **Toute modification qui change le niveau d'une date** (règles, seuils, catalogue, solutions, assemblage) : `JUMP_GENERATOR_VERSION` +1,
// golden régénérés (`UPDATE_GOLDEN=1 npx vitest run packages/jump-sim/test/golden-daily.test.ts`), puis `npm run measure:jump -w @cdj/jump-sim`.

// ——— Constantes de la cible (toutes en pas : 120 pas = 1 s) ———

/** Temps de l'auteur permis : 25 à 40 s… */
export const AUTHOR_MIN_TICKS = 25 * TICK_RATE;
export const AUTHOR_MAX_TICKS = 40 * TICK_RATE;
/** … centré vers 30 s (centre du score des tirages). */
export const AUTHOR_TARGET_TICKS = 30 * TICK_RATE;
/**
 * Temps **estimé** (somme des durées des solutions entre leur entrée et leur sortie canoniques, plus `JOINT_TICKS` par raccord) : on ajoute
 * des morceaux tant qu'il est sous `ESTIMATE_MIN_TICKS` ; le dernier ne doit pas le pousser au-delà de `ESTIMATE_MAX_TICKS`.
 */
export const ESTIMATE_MIN_TICKS = 28 * TICK_RATE;
export const ESTIMATE_MAX_TICKS = 32 * TICK_RATE;
/** Pas de course entre la sortie d'une solution et l'entrée de la suivante : 0 depuis le lot 6 (9 au lot 5, colonne de raccord). */
export const JOINT_TICKS = 0;
/** Morceaux par niveau : 6 à 13 (10 au lot 5 ; sans course à vide, il en faut 11 ou 12 pour la même durée). */
export const MIN_PIECES = 6;
export const MAX_PIECES = 13;
/**
 * Enchaînements longs (lot 7) : au moins `MIN_LONG` par niveau, au plus `MAX_LONG` ; imposé à partir de `FORCE_LONG_AT` (pour mille du
 * temps cible) s'il manque encore.
 */
export const MIN_LONG = 1;
export const MAX_LONG = 2;
export const FORCE_LONG_AT = 300;
/**
 * Plus longue course au sol sans saut (lot 7), sur la rediffusion de l'auteur : au plus 2 s (règle du générateur ; la cible de la moyenne,
 * 1,2 s, est mesurée par `measure:jump` et vérifiée par les tests).
 */
export const LONGEST_RUN_MAX = 2 * TICK_RATE;
/**
 * Lot 16 : la cible de la moyenne (1,2 s), mesurée et vérifiée par les tests ; en v4, le score d'un tirage compte ce qui la dépasse (pour mille
 * de la cible) : la zone de bifurcation d'une portion dure ajoute 6 colonnes de course (moyenne 1,23 s sur 60 dates sans ce terme, mesuré).
 */
export const LONGEST_RUN_TARGET = idiv(6 * TICK_RATE, 5);
/** Hauteur totale du niveau, rangée de blocs du haut comprise (48 au lot 5 : un morceau de plus, c'est plus de dénivelé ; 56 au lot 6, **jusqu'à la version 12 du générateur**). */
export const MAX_DAILY_HEIGHT = 56;
/**
 * **Lot 31 (g25, niveaux en version 13) : 57 rangées.** Avec la portion dure lue sur la pire phase, plus de morceaux portent une zone de bifurcation et sa galerie, et le 22/08/2027 (un néon, quatre morceaux
 * longs possibles dont trois durs) n'avait plus aucun tirage à 56 rangées : niveau de secours. Une rangée de plus suffit (mesuré : 0 secours sur 365 dates ; niveaux de 55 à 57 rangées : rapport du lot) ;
 * les versions d'avant gardent 56 (`maxDailyHeight`), leurs références ne bougent pas.
 */
export const MAX_DAILY_HEIGHT_V13 = 57;
/** Lot JM4 (version 21) : 80 rangées, pour qu'un niveau puisse monter de trois morceaux à la suite (la forme « montée »). */
export const MAX_DAILY_HEIGHT_V21 = 80;
/** Le plafond de hauteur d'un niveau du jour de cette version de la simulation. */
export const maxDailyHeight = (simVersion: number): number => (simVersion >= LAYOUT_VERSION ? MAX_DAILY_HEIGHT_V21 : simVersion >= MIN_HOLD_VERSION ? MAX_DAILY_HEIGHT_V13 : MAX_DAILY_HEIGHT);

// ——— Budget d'exigence (la même exigence chaque jour : pas de difficulté selon le jour de la semaine) ———

/**
 * Exigence du niveau = somme des exigences de ses morceaux (1 à 5, lot 4) **ramenée à sa durée**, en **dixièmes de point par minute** de
 * temps de l'auteur (`exigenceRate`). Elle doit tomber dans [`EXIGENCE_RATE_MIN`, `EXIGENCE_RATE_MAX`] ; le score des tirages vise
 * `EXIGENCE_RATE_CENTER`. Seuils réglés sur `npm run measure:jump` (README des lots 5 à 7 : 380–460 au lot 5, 430–520 au lot 6 ; lot 7 :
 * nouveau catalogue, la fenêtre est recentrée sur la médiane des tirages, même largeur relative, ±10 % ; lot 8c : notes lues sur la gigue
 * ±3, un peu plus hautes en moyenne, 445–540 → 445–570, centre 492 → 505 : 63,9 % de tirages validés au lieu de 57,1 %, mesuré ; retouche « jouable au clavier » du lot 11 : appuis humains, notes plus basses en queue, 445 → 425 : tirages validés 54,7 % → voir `docs/jump/lots/lot-11-themes-jouables.md`).
 */
export const EXIGENCE_RATE_MIN = 425;
export const EXIGENCE_RATE_MAX = 570;
export const EXIGENCE_RATE_CENTER = 505;
/** Au moins un morceau de cette exigence ou plus. */
export const EXIGENCE_PEAK = 4;
/**
 * Profil visé pendant le tirage, en dixièmes de point : un morceau placé à la fraction p du temps cible vise l'exigence
 * `PROFILE_START + (PROFILE_END − PROFILE_START) × p` (la variante la plus proche est choisie). Règle vérifiée après rejeu : le dernier
 * tiers (en temps) est au moins aussi exigeant, en moyenne pondérée par la durée, que le premier. 1,3 → 3,3 aux lots 5 et 6 ; 1,0 → 3,0 au
 * lot 7 (avec la correction ci-dessous, le niveau moyen remonte de lui-même) ; 1,0 → 3,6 au lot 7b (tension jusqu'à la fin).
 */
export const PROFILE_START = 10;
export const PROFILE_END = 36;
/**
 * Correction du profil (lot 7, pour cent) : la variante visée suit le profil plus cette part de l'écart entre l'exigence accumulée et celle
 * que donnerait `EXIGENCE_RATE_CENTER` pour le temps estimé. Sans elle, la somme de 10 morceaux d'exigence 1 à 5 s'étalait trop : 44 % des
 * tirages rejoués tombaient hors de la fenêtre (mesuré). Elle ne s'applique qu'à partir de `STEER_FROM` (pour mille du temps visé) : le
 * début garde son profil doux, la fin rattrape (sinon la règle « dernier tiers ≥ premier tiers » échouait plus souvent).
 */
export const EXIGENCE_STEER = 100;
export const STEER_FROM = 600;
/**
 * Lot 7b : la tension monte jusqu'à la fin — le dernier tiers est au moins aussi exigeant que le deuxième (en plus du premier). Mesurée sur
 * 120 dates : avec l'ancien pilotage (profil 1,0 → 3,0, correction 60 % dès 33 %) la règle ne laissait que 42 % de tirages validés ; avec
 * `PROFILE_END` 36, `EXIGENCE_STEER` 100 et `STEER_FROM` 600 (la correction ne joue que sur le dernier tiers, le milieu garde son profil
 * doux) 61,8 %, secours 0 (README du lot 7b).
 */
export const TENSION_RISES = true;

// ——— Quotas, repos, tirages ———

/** Jamais plus de ce nombre de morceaux `precision` d'affilée. */
export const MAX_PRECISION_RUN = 2;
/** Le morceau `respiration` du milieu : son milieu tombe entre 35 et 65 % du temps (pour mille). Un seul morceau `respiration` par niveau. */
export const RESPIRATION_FROM = 350;
export const RESPIRATION_TO = 650;
/** Un quota manquant (mural, scie) est imposé à partir de cette fraction du temps cible (pour mille) ; la pointe d'exigence, au dernier tiers. */
export const FORCE_QUOTA_AT = 550;
/** Le morceau `respiration` est imposé quand le temps estimé passe le haut de sa fenêtre moins ceci (un morceau et une demi-respiration). */
export const FORCE_REST_SLACK = 3 * TICK_RATE;
export const FORCE_PEAK_AT = 667;
/** Lot 11 : le quota de la mécanique est imposé à partir de cette fraction du temps cible (pour mille), et ses morceaux sont favorisés (poids). */
export const FORCE_MECH_AT = 450;
export const MECH_WEIGHT = 3;
/** Poids d'une respiration qui peut tomber au milieu (lot 7). */
export const REST_WEIGHT = 4;
/** Tirages par jour (on garde le meilleur valide) et tentatives au plus (au-delà : le secours). */
export const DAILY_DRAWS = 6;
export const DAILY_MAX_ATTEMPTS = 40;
/**
 * Lot 19 (v4) : tentatives au plus avant le secours. La règle de variété écarte une dizaine à une vingtaine de morceaux de base par jour :
 * plus d'impasses (une composition qui n'aboutit pas ne coûte presque rien : aucun rejeu). Réglé par la mesure : secours 0 sur 365 dates.
 */
export const DAILY_MAX_ATTEMPTS_V4 = 120;
/**
 * Lot 25 : **1 000 tentatives au plus pour les niveaux en version 9** (120 avant). À W = 4 le dernier jour d'une époque écarte les morceaux de six jours voisins : quelques jours
 * très étroits (mesurés : le 06/05/2027 en forêt, 204 tentatives ; le 11/07/2027 en nuit, 798) n'ont de composition valide que très rarement. Une impasse ne coûte presque
 * rien et un jour qui réussit en 120 tentatives s'arrête au même tirage qu'avant : seuls les jours qui tombaient au niveau de secours cherchent plus longtemps.
 */
export const DAILY_MAX_ATTEMPTS_LASERS = 1000;
const maxAttemptsV4 = (simVersion: number): number => (simVersion >= LASER_VERSION ? DAILY_MAX_ATTEMPTS_LASERS : DAILY_MAX_ATTEMPTS_V4);
/** Sels des graines : `mixSeed(jour, DAILY_SALT)`, et des groupes de repos. */
const DAILY_SALT = 0x6a6f7572;
/** Lot 32 (g26) : le sel des niveaux de la version 14, choisi par mesure (365 dates : 0 secours, aucun retour de morceau avant 4 jours) — `JUMP_SALT_G26`. */
const DAILY_SALT_G26 = 0x6a6f759a;
/** Lot JC2 (g28) : le sel des niveaux de la version 16, choisi par mesure (le sac à six thèmes change la suite des jours ; 365 dates : 0 secours, aucun retour de morceau avant 4 jours). */
const DAILY_SALT_G28 = 0x6a6f759b;
/** Lot JM1 : le sel des jours g29 (niveaux en version 18), choisi à la mesure parmi sept candidats (0x6a6f759c à 0x6a6f75a2) : le premier qui tienne à la fois le test de variété (365 dates, aucun secours, aucun morceau de base avant 4 jours) et celui des voies lentes (14 dates, note 2 au plus) ; les autres échouent à l'un des deux. */
const DAILY_SALT_G29 = 0x6a6f75a1;
/** Lot JM2 : le sel des jours g30 (niveaux en version 19), choisi à la mesure (voir la fiche du lot) : tient le test de variété (365 dates, aucun secours, aucun morceau de base avant 4 jours) et celui des voies lentes. */
const DAILY_SALT_G30 = 0x6a6f75a1;
/** Lot JM3 (g31) : le sel des niveaux en version 20. */
const DAILY_SALT_G31 = 0x6a6f75a3;
/** Lot JM4 (g32) : le sel des niveaux en version 21. */
const DAILY_SALT_G32 = 0x6a6f75a7;

/**
 * **Course à vide** (lot 6) : le temps passé au sol **sans appui de saut** quand le centre du personnage est au-dessus d'un palier de
 * raccord, sur la rediffusion de l'auteur, reste sous cette part du temps de l'auteur (pour mille). Cible du lot 6 : moins de 6 %.
 */
export const EMPTY_RUN_MAX = 60;


/**
 * **Repos sans historique** (comme `isRested` de DailyTrack ; lot 7 : généralisé) : chaque morceau appartient à l'un de `REST_GROUPS`
 * groupes (empreinte de son identifiant) ; le jour `d`, seuls `REST_OPEN` groupes consécutifs sont ouverts, à partir du groupe
 * `REST_OPEN × d` (modulo `REST_GROUPS`) : la fenêtre avance de `REST_OPEN` groupes par jour. Deux jours de suite n'ont donc en commun que
 * les morceaux de `2 × REST_OPEN − REST_GROUPS` groupes, sans aucune mémoire des jours passés. Le secours ignore le repos.
 * Lots 5 et 6 : 3 groupes, 2 ouverts (un en commun d'un jour au suivant, le tiers du catalogue) ; lot 7 : 7 groupes, 4 ouverts (un en commun,
 * le septième du catalogue) — mesuré par `measure:jump` (README du lot 7).
 */
export const REST_GROUPS = 7;
export const REST_OPEN = 4;
/**
 * Sel de l'empreinte des groupes : choisi par `npm run repos:modules -w @cdj/jump-sim` (README du lot 7) pour que les groupes aient la même
 * taille, que chaque étiquette, les enchaînements longs et les morceaux qui finissent plus bas y soient répartis, et que les morceaux d'une
 * même famille tombent le plus possible dans des groupes différents. Changer de sel change les niveaux : `JUMP_GENERATOR_VERSION` +1.
 * (Lot 5 : `repos4310:`.)
 */
export const REST_SALT = "repos19541:";
export function restGroup(id: string): number {
  const fixed = THEMED_REST_GROUPS[id];
  if (fixed !== undefined) return fixed;
  return Number.parseInt(textHash(`${REST_SALT}${id}`), 16) % REST_GROUPS;
}
/**
 * Lot 11 : le groupe de repos des morceaux d'une mécanique (`theme:`), rangés **à la main** (`npm run repos:modules -w @cdj/jump-sim --
 * --themes`) : le sel ne change pas (les niveaux des thèmes sans mécanique restent ceux d'avant), les groupes gardent la même taille à un
 * près et chaque jour ouvre au moins quatre morceaux ou variantes de chaque mécanique. Lot 12 : nuit et néon (`repos:modules -- --themes` ne
 * place que les morceaux absents de la table : usine et glace gardent leurs groupes). Lot 13 : forêt (vent), de même.
 */
export const THEMED_REST_GROUPS: Readonly<Record<string, number>> = {
  "desert-arene": 1,
  "desert-dunes": 6,
  "desert-galerie": 3,
  "desert-gue": 3,
  "desert-idole": 6,
  "desert-ilots": 1,
  "desert-nid": 1,
  "desert-puits": 2,
  "desert-relais": 1,
  "desert-sanctuaire": 3,
  "desert-scorpion": 0,
  "desert-temple": 0,
  "desert-tombeau": 2,
  "desert-tornade": 5,
  "glace-cheminee": 2,
  "glace-corniches": 4,
  "glace-freinage": 6,
  "glace-mur": 5,
  "glace-promenade": 4,
  "glace-relais": 2,
  "glace-saut-haut": 1,
  "neon-cheminee": 2,
  "neon-couloir": 3,
  "neon-pics": 4,
  "neon-relais": 6,
  "neon-respiration": 5,
  "neon-silence": 0,
  "nuit-cheminee": 2,
  "nuit-escalier": 5,
  "nuit-marelle": 6,
  "nuit-opposition": 1,
  "nuit-pont": 4,
  "nuit-portes": 1,
  "nuit-relais": 3,
  "tapis-alternes": 2,
  "tapis-contraire": 6,
  "tapis-escalier": 2,
  "tapis-lance": 2,
  "tapis-mur": 0,
  "tapis-relais": 5,
  "tapis-respiration": 3,
  "vent-brise": 0,
  "vent-colonne": 1,
  "vent-derive": 6,
  "vent-piliers": 5,
  "vent-planeur": 3,
  "vent-pont": 0,
  "vent-puits": 4,
  "vent-rafale": 1,
  "vent-relais": 2,
};
/** Le groupe `g` est-il ouvert le jour `day` ? (Entre `REST_OPEN × day` et `REST_OPEN × day + REST_OPEN − 1`, modulo `REST_GROUPS`.) */
export function isOpenGroup(g: number, day: number): boolean {
  const from = (((REST_OPEN * day) % REST_GROUPS) + REST_GROUPS) % REST_GROUPS;
  return (((g - from) % REST_GROUPS) + REST_GROUPS) % REST_GROUPS < REST_OPEN;
}
export function isRestedModule(id: string, day: number): boolean {
  return !isOpenGroup(restGroup(id), day);
}

// ——— Variété (lot 19, générateur g14, niveaux v4) ———

/**
 * **Un morceau de base ne revient pas avant `VARIETY_DAYS` jours** (toutes variantes confondues) : deux niveaux du jour à moins de 3 jours
 * l'un de l'autre n'ont aucun morceau en commun. Remplace le repos par groupes pour les niveaux v4 (la référence v3 le garde, au bit près).
 * **Choisi par la mesure** (README du lot 19) : sous la règle bornée ci-dessous, W = 3 garde 0 secours sur 365 dates ; W = 4 en donne 6 à 12
 * sur 120 dates (même avec 150 tirages par jour), W = 5 davantage : le catalogue est trop mince.
 */
export const VARIETY_DAYS = 4;
/**
 * Lot 25 : **W passe de 3 à 4 pour les niveaux en version 9 et suivants** (générateur g19) : la mesure directe du lot 24 (365 dates, 0 secours, aucun retour avant 4 jours)
 * l'a montré tenable avec les 6 morceaux de la glace. Les références v4 à v8 (g14 à g18) gardent W = 3, au bit près (`varietyDays`).
 */
export const VARIETY_DAYS_BEFORE_LASERS = 3;

/** Le délai de variété W d'un niveau de cette version de simulation (4 depuis la version 9, 3 avant). */
export function varietyDays(simVersion = JUMP_SIM_VERSION): number {
  return simVersion >= LASER_VERSION ? VARIETY_DAYS : VARIETY_DAYS_BEFORE_LASERS;
}
/**
 * **Règle bornée : des époques de `VARIETY_EPOCH` jours**, alignées sur `VARIETY_ORIGIN`. Dans une époque, chaque jour écarte les morceaux
 * des jours qui le précèdent dans l'époque (à moins de `VARIETY_DAYS`) ; les `VARIETY_DAYS − 1` derniers jours d'une époque écartent **aussi**
 * ceux des premiers jours de l'époque suivante (qui, eux, ne regardent jamais en arrière au-delà de leur époque). Aucune chaîne : un niveau
 * dépend au plus des jours de son époque et des premiers jours de la suivante (`VARIETY_EPOCH + VARIETY_DAYS − 1` niveaux en tout, mis en
 * cache). Mesuré : 6 jours, 0 secours (4 jours : 3 secours sur 120 dates, le dernier jour d'une époque écarte 4 jours de morceaux).
 */
export const VARIETY_EPOCH = 6;
/** Le premier jour g14 (J + 2 de la PR du lot 19) : début de la première époque. */
export const VARIETY_ORIGIN = daysFromCivil(2026, 10, 27);
/**
 * **Les jours déjà figés comptent avec leur contenu réel** : les morceaux de base des jours qui précèdent `VARIETY_ORIGIN` (figés par la mise
 * en production du 25/10/2026, générateur g10 : `apps/jump/public/levels/`). Les premiers jours de la première époque les écartent comme s'ils étaient de
 * leur époque. **Lot 20 : cette table n'est plus tenue à la main** : `src/figes.ts` est déduit des fichiers figés par `npm run figes:jump -w @cdj/jump-sim`
 * (un test vérifie qu'il est à jour et qu'il couvre la jonction).
 */
export const VARIETY_FROZEN: Readonly<Record<string, readonly string[]>> = FROZEN_BASE_IDS;

/** Position d'un jour dans son époque (0 à `VARIETY_EPOCH − 1`). */
export function varietyPosition(day: number): number {
  return (((day - VARIETY_ORIGIN) % VARIETY_EPOCH) + VARIETY_EPOCH) % VARIETY_EPOCH;
}

/**
 * Les jours dont le niveau v4 du jour `day` écarte les morceaux de base (règle bornée, voir `VARIETY_EPOCH`) : ceux qui le précèdent dans son
 * époque à moins de `VARIETY_DAYS` jours (avant `VARIETY_ORIGIN` : les jours figés de `VARIETY_FROZEN`), et, pour les derniers jours d'une
 * époque, les premiers jours de la suivante à moins de `VARIETY_DAYS` jours. Toute paire de jours à moins de `VARIETY_DAYS` jours y est
 * couverte exactement une fois (par le plus tardif dans une époque, par celui de la première époque à travers une coupure).
 */
export function varietyNeighbours(day: number, simVersion = JUMP_SIM_VERSION): number[] {
  const W = varietyDays(simVersion);
  const pos = varietyPosition(day);
  const out: number[] = [];
  for (let k = 1; k < W; k++) {
    if (k <= pos || (day - k < VARIETY_ORIGIN && day >= VARIETY_ORIGIN)) out.push(day - k);
  }
  for (let k = 1; k < W; k++) {
    const q = pos + k;
    if (q >= VARIETY_EPOCH && q - VARIETY_EPOCH < W - 1) out.push(day + k);
  }
  return out;
}

/** Les morceaux de base du niveau du jour `day` (son thème, v4) : le contenu figé avant `VARIETY_ORIGIN`, sinon celui que donne `dailyLevel`. */
export function dailyBaseIds(day: number, simVersion = JUMP_SIM_VERSION): readonly string[] {
  // Lot 25 : la table des jours figés couvre les `VARIETY_DAYS − 1` jours d'avant l'origine (W = 4) ; une version à W = 3 (g14 à g18) n'en lit que les deux derniers, comme avant le lot.
  const frozen = day < VARIETY_ORIGIN && VARIETY_ORIGIN - day < varietyDays(simVersion) ? VARIETY_FROZEN[formatDay(day)] : undefined;
  return frozen ?? calculerNiveau(day, null, simVersion).pieces.map((p) => p.id);
}

/** Les morceaux de base que le niveau v4 du jour `day` ne peut pas poser (lot 19). */
export function varietyExcluded(day: number, simVersion = JUMP_SIM_VERSION): Set<string> {
  const out = new Set<string>();
  for (const d of varietyNeighbours(day, simVersion)) for (const id of dailyBaseIds(d, simVersion)) out.add(id);
  return out;
}

// ——— Le catalogue vu par le générateur ———

/** Une variante utilisable : solutions stockées aux deux entrées, exigence ≥ 1. */
interface Choice {
  id: string;
  variant: number;
  tags: readonly ModuleTag[];
  /** Lot 11 : le thème auquel la variante est réservée (null : tous), et la mécanique qu'elle porte (celle de ce thème). */
  theme: JumpThemeName | null;
  mechanic: Mechanic | null;
  /** Famille (une seule de chaque par niveau) et enchaînement long (lot 7). */
  family: string;
  long: boolean;
  exigence: number;
  /** Durées des solutions entre leur entrée et leur sortie canoniques (pas). */
  arret: number;
  elan: number;
  height: number;
  width: number;
  entryRow: number;
  exitRow: number;
  /** Lot 16 (niveaux v4, g11) : portion dure (note ≥ `SLOW_MIN_EXIGENCE`) : elle reçoit une voie lente et sa zone de bifurcation. */
  hard: boolean;
}

/**
 * Lot 17 (g12) : les variantes ajoutées pour **remplacer** une variante refusée par la validation toutes phases (`PHASE_REFUSED`) : la refusée
 * garde son texte, ses solutions et sa place (la référence v3, g9, la connaît telle quelle : golden v3 au bit près) et la nouvelle, au bout de la
 * liste, n'existe que pour les niveaux à une seule horloge.
 */
export const V4_ONLY_VARIANTS: Readonly<Record<string, readonly number[]>> = Object.freeze({
  "scie-sol": [6],
  "cheminee-scie": [4, 5, 6, 7, 8, 9], // lot 31 (g25) : 5 à 9, les remplaçantes de la place autour de la lame (rail collé à une paroi, `rail=3` ou `rail=5`)
  // Lot 18 (g13) : les remplaçantes des variantes de nuit refusées par la règle des 1,5 s par phase (`BLINK_PHASE_MIN`), chacune plus lente que la sienne.
  "nuit-opposition": [5, 6, 7, 8, 9],
  "nuit-cheminee": [4, 5, 6, 7],
  "nuit-escalier": [4, 5, 6, 7],
  "nuit-marelle": [4, 5, 6, 7],
  "nuit-pont": [5, 6, 7, 8, 9],
  "nuit-portes": [4, 5, 6, 7],
  "nuit-relais": [3, 4, 5],
  marelle: [6],
  piliers: [6],
  // Lot 19 (g14) : les variantes des mutateurs de silhouette (`hausse`, `ecart`, `decale`, `echange`) et de la mécanique du thème posée sur des
  // morceaux génériques ; ajoutées au bout de leurs morceaux, inconnues de la référence v3.
  ascenseur: [6, 7],
  "cheminee-vide": [4, 5],
  "chute-pics": [5, 6, 7],
  corniches: [5, 6],
  "demi-tour": [6],
  "descente-scies": [6, 7, 8],
  "escalier-friable": [3],
  "iles-scie": [6],
  lucarne: [4],
  "mur-friable": [4],
  "mur-seul": [6, 7, 8],
  pendule: [6, 7, 8],
  "petits-trous": [6, 7, 8],
  plongeon: [6],
  puits: [4, 5],
  quinconce: [6],
  "rebonds-doux": [5, 6],
  "saut-long": [6, 7],
  "scie-ronde": [6],
  tunnel: [5, 6],
});

let tooFast: Record<string, number[]> | null = null;

/**
 * Lot 18 (g13) : les variantes dont un cycle de clignotement a une phase, présente ou absente, de moins de 1,5 s (`BLINK_PHASE_MIN`) — le joueur
 * n'a pas le temps de lire l'annonce ni de réagir. Calculée sur les textes des morceaux (aucun fichier à tenir à jour). Le générateur à une seule
 * horloge ne les pose jamais ; la référence v3 (g9) les connaît telles quelles (golden v3 inchangés), comme elle connaît `PHASE_REFUSED`.
 */
export function blinkTooFast(): Readonly<Record<string, readonly number[]>> {
  if (tooFast) return tooFast;
  const out: Record<string, number[]> = {};
  for (const def of MODULES) {
    for (let v = 0; v < def.variants.length; v++) {
      const blinks = def.tags.includes("clignotant") || (def.mutations[v] ?? []).some((m) => m.name === "clignotant");
      if (blinks && blinkRhythmProblems(buildModule(def.id, v).level).length > 0) (out[def.id] ??= []).push(v);
    }
  }
  tooFast = out;
  return out;
}

/**
 * Lot 31 (g25) : les variantes dont une scie mobile, dans un couloir ou une cheminée qu'on traverse, ne laisse pas **2 tuiles libres entre la lame et une paroi** sur toute sa course
 * (`bladeRoomProblems`, `lame.ts`) : le générateur g25 ne les pose jamais ; elles gardent leur texte, leurs solutions et leur place (méthode du lot 17 : le catalogue d'avant, `src/legacy/`, les
 * connaît telles quelles), et des variantes **ajoutées au bout de la liste** (rail collé à une paroi) les remplacent. **Table générée** (`npm run lame:modules -- --ecrire`, `src/lameTable.ts`, un test
 * la relit sur les textes) : la règle elle-même (`lame.ts`) ne voyage pas dans le jeu.
 */
export function bladeTooTight(): Readonly<Record<string, readonly number[]>> {
  return BLADE_TIGHT;
}

/**
 * Lot 27 (g21) : les variantes **ajoutées** pour que le vent de la forêt souffle en continu (`cycle=0` : la clause de rafale est retirée), au bout de la liste de leur morceau (méthode
 * du lot 17) ; les références v3 à v10 ne les connaissent pas (golden au bit près), le générateur g21 les pose. Leurs sœurs à rafales gardent leur texte, leurs solutions et leur place.
 */
export const V11_ONLY_VARIANTS: Readonly<Record<string, readonly number[]>> = Object.freeze({
  // Vent continu (`cycle=0`) : le champignon donne la hauteur, le souffle (continu) la distance ; le puits où le courant montant souffle sans arrêt ; le relais dont le dernier souffle est continu.
  "champignon-rafale": [6, 7, 8],
  "champignon-tourbillon": [6, 7, 8, 9],
  "vent-relais": [2, 3, 4],
  // Le gouffre entre deux scies : le vent y porte en continu (le morceau demandait d'attendre la rafale jusqu'à g20).
  "vent-rafale": [6, 7],
});

let gusty: Record<string, number[]> | null = null;

/**
 * Lot 27 (g21) : les variantes dont une zone de vent souffle **par rafales** — le générateur g21 ne les pose jamais (« le vent souffle en continu » ; un morceau dont toutes les
 * variantes sont à rafales, comme `vent-rafale`, disparaît du catalogue g21) ; les références v3 à v10 les connaissent telles quelles. Calculée sur les textes des morceaux
 * (aucun fichier à tenir à jour).
 */
export function gustyVariants(): Readonly<Record<string, readonly number[]>> {
  if (gusty) return gusty;
  const out: Record<string, number[]> = {};
  for (const def of MODULES) {
    for (let v = 0; v < def.variants.length; v++) {
      const wind = def.tags.includes("vent") || (def.mutations[v] ?? []).some((m) => m.name === "vent");
      if (wind && buildModule(def.id, v).level.winds.some((w) => w.gust !== null)) (out[def.id] ??= []).push(v);
    }
  }
  gusty = out;
  return out;
}

/**
 * Lot 16 : une portion dure reçoit une voie lente. Lot 31 (g25, niveaux en version 13) : la note se lit sur **la pire des phases** de l'horloge de la variante (`PHASE_HARD`, `phases:modules`) et
 * plus seulement sur la course de référence (`exigence`, la plus haute de ses deux entrées) ; avant la version 13, la seule course de référence, comme avant (références au bit près).
 */
const isHard = (c: Pick<Choice, "id" | "variant" | "exigence">, simVersion: number): boolean =>
  c.exigence >= SLOW_MIN_EXIGENCE || (simVersion >= MIN_HOLD_VERSION && (PHASE_HARD[c.id]?.includes(c.variant) ?? false));

/** Lot 27 : cette variante existe-t-elle pour cette version de la simulation ? (g21 : ni rafale ; avant : pas les variantes à vent continu ajoutées.) */
const knownTo = (c: Pick<Choice, "id" | "variant">, simVersion: number): boolean =>
  (simVersion >= DESERT_VERSION || !desertModuleIds().has(c.id)) && (simVersion >= MOBILE_VERSION || !mobileModuleIds().has(c.id)) && (simVersion >= GRAVITY_VERSION || !gravityModuleIds().has(c.id)) && (simVersion >= HAZARD_VERSION || !hazardModuleIds().has(c.id)) && (simVersion >= RESTART_VERSION ? !gustyVariants()[c.id]?.includes(c.variant) : !V11_ONLY_VARIANTS[c.id]?.includes(c.variant));

/** Lot JC2 : les morceaux du Désert (`theme: desert`) : réservés aux niveaux en version 16 ; les catalogues des versions d'avant ne les connaissent pas (golden au bit près). */
let desertIds: ReadonlySet<string> | null = null;
export function desertModuleIds(): ReadonlySet<string> {
  return (desertIds ??= new Set(MODULES.filter((def) => def.theme === "desert").map((def) => def.id)));
}

/** Lot JM1 : les morceaux à plateforme en cercle, qui tombe ou ascenseur (étiquette `mobile`) : réservés aux niveaux en version 18 ; les catalogues des versions d'avant ne les connaissent pas (golden au bit près). */
let gravityIds: ReadonlySet<string> | null = null;
/** Lot JM2 : les morceaux à portiques de gravité (étiquette `gravite`) ou à murs accrocheurs (étiquette `accroche`) : réservés aux niveaux en version 19 ; les catalogues des versions d'avant ne les connaissent pas (golden au bit près). */
export function gravityModuleIds(): ReadonlySet<string> {
  return (gravityIds ??= new Set(MODULES.filter((def) => def.tags.includes("gravite") || def.tags.includes("accroche")).map((def) => def.id)));
}

let hazardIds: ReadonlySet<string> | null = null;
/** Lot JM3 : les morceaux à volant, sauteur, épineux, boulet qui roule ou sol en chaîne : réservés aux niveaux en version 20 ; les catalogues des versions d'avant ne les connaissent pas (golden au bit près). */
export function hazardModuleIds(): ReadonlySet<string> {
  return (hazardIds ??= new Set(MODULES.filter((def) => isHazardPiece(def.tags)).map((def) => def.id)));
}

let mobileIds: ReadonlySet<string> | null = null;
export function mobileModuleIds(): ReadonlySet<string> {
  return (mobileIds ??= new Set(MODULES.filter((def) => def.tags.includes("mobile")).map((def) => def.id)));
}

let catalogAll: Choice[][] | null = null;
let catalog: Choice[][] | null = null;
let catalogV4: Choice[][] | null = null;
let catalogV5: Choice[][] | null = null;
let catalogV6: Choice[][] | null = null;
let catalogV7: Choice[][] | null = null;
let catalogV8: Choice[][] | null = null;
let catalogV9: Choice[][] | null = null;
let catalogV10: Choice[][] | null = null;
let catalogV11: Choice[][] | null = null;
let catalogV12: Choice[][] | null = null;
let catalogV13: Choice[][] | null = null;
let catalogV14: Choice[][] | null = null;
let catalogV16: Choice[][] | null = null;
let catalogV18: Choice[][] | null = null;
let catalogV19: Choice[][] | null = null;
let catalogV20: Choice[][] | null = null;
let catalogAllLegacy: Choice[][] | null = null;

/**
 * Lot 20 : les morceaux de base à plateformes mobiles (une ligne `plateforme` dans leur bloc annexe) : réservés aux niveaux en version 5. Les catalogues des
 * versions 3 et 4 ne les connaissent pas (golden v3 et v4 au bit près), comme ils ne connaissent pas les variantes de `V4_ONLY_VARIANTS`.
 */
export function platformModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.annex.some((l) => l.startsWith("plateforme "))).map((def) => def.id));
}

/**
 * Lot 22 : les morceaux de base à presses (une ligne `presse` dans leur bloc annexe) : réservés aux niveaux en version 6. Les catalogues des versions 3, 4 et 5 ne
 * les connaissent pas (golden v3, v4 et v5 au bit près).
 */
export function pressModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.annex.some((l) => l.startsWith("presse "))).map((def) => def.id));
}

/**
 * Lot 23 : les morceaux de base à champignons (étiquette `champignon` : des `m` `w` `(` `)` dans leur grille) : réservés aux niveaux en version 7. Les catalogues
 * des versions 3 à 6 ne les connaissent pas (golden v3, v4, v5 et v6 au bit près).
 */
export function mushroomModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.tags.includes("champignon")).map((def) => def.id));
}

/**
 * Lot 24 : les morceaux de base à stalactites (étiquette `stalactite` : une ligne `stalactite` dans leur bloc annexe) : réservés aux niveaux en version 8. Les catalogues
 * des versions 3 à 7 ne les connaissent pas (golden v3 à v7 au bit près).
 */
export function stalactiteModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.tags.includes("stalactite")).map((def) => def.id));
}

/**
 * Lot 25 : les morceaux de base à lasers (étiquette `laser` : une ligne `laser` ou `barre` dans leur bloc annexe) : réservés aux niveaux en version 9. Les catalogues
 * des versions 3 à 8 ne les connaissent pas (golden v3 à v8 au bit près).
 */
export function laserModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.tags.includes("laser")).map((def) => def.id));
}

/**
 * Lot 26 : les morceaux de base à ponts à interrupteur (étiquette `pont` : une ligne `pont` dans leur bloc annexe) : réservés aux niveaux en version 10. Les catalogues des
 * versions 3 à 9 ne les connaissent pas (golden v3 à v9 au bit près).
 */
export function bridgeModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.tags.includes("pont")).map((def) => def.id));
}

/**
 * Lot JC1 : les morceaux de base à canons ou à patrouilleurs (étiquettes `canon` et `ennemi` : une ligne `canon` ou `patrouilleur` dans leur bloc annexe) : réservés aux niveaux en version 15. Les catalogues
 * des versions 3 à 14 ne les connaissent pas (golden v3 à v14 au bit près).
 */
export function cannonModuleIds(): ReadonlySet<string> {
  return new Set(MODULES.filter((def) => def.tags.includes("canon") || def.tags.includes("ennemi")).map((def) => def.id));
}

/**
 * Par morceau (ordre du catalogue), ses variantes utilisables. Calculé une fois (déterministe). Lot 15 : en version 4, sans les variantes
 * refusées par la validation toutes phases (`PHASE_REFUSED`) ; lot 18 : ni celles dont une phase de clignotement dure moins de 1,5 s (`blinkTooFast`).
 */
function choices(simVersion = SECTION_CLOCK_VERSION): Choice[][] {
  // Lot 30 : depuis la version 13 le catalogue est celui qui a été re-résolu pour le maintien minimal du saut ; avant, celui d'avant (`src/legacy`, chargé par les tests et les outils).
  const legacy = simVersion < MIN_HOLD_VERSION;
  const refused = legacy ? { phase: legacyCatalog().phaseRefused, altB: legacyCatalog().altBRefused, parasite: legacyCatalog().parasiteClosed } : { phase: PHASE_REFUSED, altB: ALT_B_REFUSED, parasite: PARASITE_CLOSED };
  const everything = () => allChoices(legacy);
  if (simVersion >= SINGLE_CLOCK_VERSION) {
    const usable = (list: Choice[]) => list.filter((c) => !refused.phase[c.id]?.includes(c.variant) && !refused.parasite[c.id]?.includes(c.variant) && !blinkTooFast()[c.id]?.includes(c.variant) && knownTo(c, simVersion)).map((c) => ({ ...c, hard: isHard(c, simVersion) }));
    if (simVersion >= MIN_HOLD_VERSION) {
      // Lot 30 (g24) : le catalogue re-résolu pour le maintien minimal (mêmes règles que g22 et g23 ; les variantes sans solution, refusées par la règle des appuis, n'y sont pas).
      // Lot 31 (g25) : en plus, jamais une scie mobile qui ne laisse pas 2 tuiles libres entre la lame et la paroi d'une cheminée (`bladeTooTight`).
      // Lot JC1 (g27) : en plus, les morceaux à canons et à patrouilleurs ; les catalogues des versions 13 et 14 (g24 à g26) ne les connaissent pas.
      const kept = (list: Choice[]) => usable(list).filter((c) => !refused.altB[c.id]?.includes(c.variant) && !bladeTooTight()[c.id]?.includes(c.variant));
      if (simVersion >= HAZARD_VERSION) {
        // Lot JM3 (g31) : en plus, les ennemis et dangers nouveaux (`isHazardPiece`) ; le catalogue de la version 19 ne les connaît pas (`knownTo`).
        catalogV20 ??= everything().map(kept).filter((list) => list.length > 0);
        return catalogV20;
      }
      if (simVersion >= GRAVITY_VERSION) {
        // Lot JM2 (g30) : en plus, les morceaux à portiques de gravité et à murs accrocheurs ; le catalogue de la version 18 ne les connaît pas (`knownTo`).
        catalogV19 ??= everything().map(kept).filter((list) => list.length > 0);
        return catalogV19;
      }
      if (simVersion >= MOBILE_VERSION) {
        // Lot JM1 (g29) : en plus, les morceaux à plateformes mobiles nouvelles (`mobile`) ; le catalogue de la version 16 ne les connaît pas (`knownTo`).
        catalogV18 ??= everything().map(kept).filter((list) => list.length > 0);
        return catalogV18;
      }
      if (simVersion >= DESERT_VERSION) {
        catalogV16 ??= everything().map(kept).filter((list) => list.length > 0);
        return catalogV16;
      }
      if (simVersion >= CANNON_VERSION) {
        catalogV14 ??= everything().map(kept).filter((list) => list.length > 0);
        return catalogV14;
      }
      catalogV13 ??= everything()
        .filter((list) => !cannonModuleIds().has(list[0]!.id))
        .map(kept)
        .filter((list) => list.length > 0);
      return catalogV13;
    }
    if (simVersion >= ALT_KEPT_VERSION) {
      // Lot 28 (g22) : en plus, jamais une variante à blocs alternés qu'on ne peut pas reprendre depuis l'état B (`ALT_B_REFUSED`, `npm run etats:modules`).
      catalogV12 ??= everything()
        .map((list) => usable(list).filter((c) => !refused.altB[c.id]?.includes(c.variant)))
        .filter((list) => list.length > 0);
      return catalogV12;
    }
    if (simVersion >= RESTART_VERSION) {
      catalogV11 ??= everything().map(usable).filter((list) => list.length > 0);
      return catalogV11;
    }
    if (simVersion >= BRIDGE_VERSION) {
      catalogV10 ??= everything().map(usable).filter((list) => list.length > 0);
      return catalogV10;
    }
    if (simVersion >= LASER_VERSION) {
      // Lot 26 : la référence v9 (g19) ne connaît pas les morceaux à ponts.
      catalogV9 ??= everything()
        .filter((list) => !bridgeModuleIds().has(list[0]!.id))
        .map(usable)
        .filter((list) => list.length > 0);
      return catalogV9;
    }
    if (simVersion >= STALACTITE_VERSION) {
      // Lot 25 : la référence v8 (g18) ne connaît pas les morceaux à lasers.
      catalogV8 ??= everything()
        .filter((list) => !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
        .map(usable)
        .filter((list) => list.length > 0);
      return catalogV8;
    }
    if (simVersion >= MUSHROOM_VERSION) {
      // Lot 24 : la référence v7 (g17) ne connaît pas les morceaux à stalactites.
      catalogV7 ??= everything()
        .filter((list) => !stalactiteModuleIds().has(list[0]!.id) && !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
        .map(usable)
        .filter((list) => list.length > 0);
      return catalogV7;
    }
    if (simVersion >= PRESS_VERSION) {
      // Lot 23 : la référence v6 (g16) ne connaît pas les morceaux à champignons.
      catalogV6 ??= everything()
        .filter((list) => !mushroomModuleIds().has(list[0]!.id) && !stalactiteModuleIds().has(list[0]!.id) && !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
        .map(usable)
        .filter((list) => list.length > 0);
      return catalogV6;
    }
    if (simVersion >= PLATFORM_VERSION) {
      // Lot 22 : la référence v5 (g15) ne connaît pas les morceaux à presses (lot 23 : ni ceux à champignons).
      catalogV5 ??= everything()
        .filter((list) => !pressModuleIds().has(list[0]!.id) && !mushroomModuleIds().has(list[0]!.id) && !stalactiteModuleIds().has(list[0]!.id) && !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
        .map(usable)
        .filter((list) => list.length > 0);
      return catalogV5;
    }
    // Lot 20 : la référence v4 (g14) ne connaît pas les morceaux à plateformes (lot 22 : ni ceux à presses ; lot 23 : ni ceux à champignons).
    catalogV4 ??= everything()
      .filter((list) => !platformModuleIds().has(list[0]!.id) && !pressModuleIds().has(list[0]!.id) && !mushroomModuleIds().has(list[0]!.id) && !stalactiteModuleIds().has(list[0]!.id) && !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
      .map(usable)
      .filter((list) => list.length > 0);
    return catalogV4;
  }
  // Lots 17 et 18 : la référence v3 ne connaît pas les variantes ajoutées aux g12 et g13 (lot 20 : ni les morceaux à plateformes ; lot 22 : ni ceux à presses ; lot 23 : ni ceux à champignons).
  catalog ??= everything()
    .filter((list) => !platformModuleIds().has(list[0]!.id) && !pressModuleIds().has(list[0]!.id) && !mushroomModuleIds().has(list[0]!.id) && !stalactiteModuleIds().has(list[0]!.id) && !laserModuleIds().has(list[0]!.id) && !bridgeModuleIds().has(list[0]!.id))
    .map((list) => list.filter((c) => !V4_ONLY_VARIANTS[c.id]?.includes(c.variant) && knownTo(c, simVersion)))
    .filter((list) => list.length > 0);
  return catalog;
}

/** Toutes les variantes utilisables (solutions jouables aux deux entrées), sans filtre de version. */
function allChoices(legacy = false): Choice[][] {
  if (legacy ? catalogAllLegacy : catalogAll) return (legacy ? catalogAllLegacy : catalogAll)!;
  const built = MODULES.map((def) =>
    def.variants.flatMap((_, variant) => {
      const s = moduleSolutions(def.id, variant, legacy);
      const exigence = variantExigence(s);
      if (!s?.arret || !s.elan || exigence < 1 || (!legacy && !variantUsable(def.id, variant))) return [];
      const b = buildModule(def.id, variant);
      const span = (x: { entryTick: number; exitTick: number }) => x.exitTick - x.entryTick;
      const theme = variantTheme(def, variant);
      return [{ id: def.id, variant, tags: def.tags, theme, mechanic: theme === null ? null : mechanicOf(theme), family: def.family, long: def.long, exigence, arret: span(s.arret), elan: span(s.elan), height: b.height, width: b.width, entryRow: b.entryRow, exitRow: b.exitRow, hard: false }];
    }),
  ).filter((list) => list.length > 0);
  if (legacy) catalogAllLegacy = built;
  else catalogAll = built;
  return built;
}

const has = (c: { tags: readonly ModuleTag[] }, tag: ModuleTag) => c.tags.includes(tag);

// ——— Le niveau ———

/** Un morceau dans le niveau du jour. */
export interface DailyPiece {
  id: string;
  variant: number;
  entry: ModuleEntry;
  tags: readonly ModuleTag[];
  /** Famille et enchaînement long (lot 7). */
  family: string;
  long: boolean;
  /** Lot 11 : la mécanique de la variante (tapis, glace), null si elle n'en a pas. */
  mechanic: Mechanic | null;
  exigence: number;
  /** Durée de sa solution entre son entrée et sa sortie canoniques (pas), celle qui compte dans l'estimation. */
  solutionTicks: number;
  /** Colonnes du morceau dans le niveau (bornes comprises) : c'est sa section. */
  col0: number;
  col1: number;
  /** Rangée du niveau où commence sa grille, et rangées de ses paliers d'entrée et de sortie (sol). */
  top: number;
  entryRow: number;
  exitRow: number;
  /** Pas de la preuve où il commence (son entrée : la sortie du précédent ; 0 pour le premier) et où il finit (début du suivant, ou l'arrivée). */
  start: number;
  end: number;
}

export interface DailyExigence {
  /** Somme des exigences des morceaux. */
  sum: number;
  /** Dixièmes de point par minute de temps de l'auteur. */
  rate: number;
  /** Exigence moyenne (dixièmes de point, pondérée par la durée) de chaque tiers du temps : début, milieu, fin. */
  thirds: readonly [number, number, number];
}

/** Ce qu'a donné un tirage. */
export interface DailyAttempt {
  index: number;
  /**
   * `impasse` : la composition n'a pas abouti ; `refusé` : composé mais le rejeu échoue ou une règle n'est pas tenue ; `valide` ; lot 19 (v4) :
   * `écarté` : composé, pas prouvé (un tirage de son lot, mieux estimé, est valide ; `score` est alors le score estimé).
   */
  status: "impasse" | "refusé" | "valide" | "écarté";
  /** Pourquoi (impasse ou refus), sinon vide. */
  reason: string;
  /** Morceaux (`id:variante`) quand le tirage a été composé. */
  pieces: string[];
  /** Temps de l'auteur et exigence (rejeu arrivé au bout, 0 sinon), score (plus petit = plus près du centre). */
  ticks: number;
  rate: number;
  score: number;
}

export interface DailyLevel {
  day: number;
  /** AAAA-MM-JJ. */
  date: string;
  /** Numéro du niveau (`levelNumber`). */
  number: number;
  /** `jour-AAAA-MM-JJ-g<N>` (suffixe `-t<thème>` pour un thème forcé). */
  id: string;
  /** Lot 11 : le thème du niveau (celui de la date, ou le thème forcé) et si c'est un essai (thème forcé différent de celui de la date). */
  theme: JumpThemeName;
  forcedTheme: boolean;
  level: Level;
  /** Texte complet du niveau (grille et bloc annexe), et son empreinte FNV-1a. */
  ascii: string;
  hash: string;
  pieces: readonly DailyPiece[];
  /** Les paliers (`pieces.length + 1`) : départ, raccords (palier de sortie de l'un = palier d'entrée du suivant), arrivée. */
  paliers: readonly Palier[];
  /** Course à vide sur chaque palier de raccord (`pieces.length − 1`), en pas, sur la rediffusion de l'auteur (`palierTicksOf`). */
  palierTicks: readonly number[];
  /** Plus longue course au sol sans saut de la rediffusion de l'auteur, en pas (`longestRunOf`, lot 7). */
  longestRun: number;
  /** La preuve : la rediffusion de l'auteur (et son texte base64url), rejouée par `replayAttempt`. */
  replay: JumpReplay;
  code: string;
  /** Temps de l'auteur, en pas : celui du rejeu. */
  authorTicks: number;
  medals: JumpMedals;
  exigence: DailyExigence;
  /** Les tirages essayés, dans l'ordre ; `chosen` = indice du tirage retenu (−1 pour le secours). */
  attempts: readonly DailyAttempt[];
  chosen: number;
  fallback: boolean;
  /** Lot JM4 (g32) : la mécanique à l'honneur quand elle est bien là, sinon `null` (rien n'est annoncé) ; les formes de ce jour que le niveau tient. */
  mecanique: MecaniqueDuJour | null;
  formes: readonly Forme[];
  /**
   * Lot 16 : les voies lentes des portions dures (une par morceau noté 4 ou 5, sauf le premier), avec leurs temps, et le temps de référence
   * « toutes voies lentes » (temps de l'auteur + la somme des surcoûts). Vides (et `slowTicks` = `authorTicks`) pour un niveau v3.
   */
  slowRoutes: readonly SlowRoute[];
  slowTicks: number;
}

/** Une pièce avant assemblage. */
interface Slot {
  choice: Choice;
  entry: ModuleEntry;
}

/** Lot 16 : la course sous la cage d'une zone de bifurcation (7 colonnes à pleine vitesse), comptée dans l'estimation d'une portion dure. */
export const SLOW_ZONE_TICKS = idiv(SLOW_ZONE_WIDTH * UNITS_PER_TILE, DEFAULT_JUMP_PARAMS.runSpeed);
const ticksOf = (p: Slot) => (p.entry === "arret" ? p.choice.arret : p.choice.elan) + (p.choice.hard ? SLOW_ZONE_TICKS : 0);

/**
 * Rangées de chaque morceau (haut de sa grille), et hauteur totale (rangée du haut comprise), d'une suite de morceaux. Lot 16 : une portion
 * dure réserve au-dessus d'elle la hauteur de sa voie lente (`slowHeadroom`, avec `extras[k]` montées de plus).
 */
function stack(picks: readonly Slot[], extras: readonly number[] = []): { tops: number[]; height: number } {
  const offs: number[] = [];
  let o = 0;
  picks.forEach((p, k) => {
    if (k > 0) o = offs[k - 1]! + picks[k - 1]!.choice.exitRow - p.choice.entryRow;
    offs.push(o);
  });
  let lo = 0;
  let hi = 0;
  picks.forEach((p, k) => {
    const head = p.choice.hard ? slowHeadroom(p.choice.entryRow, extras[k] ?? 0) : 0;
    if (k === 0 || offs[k]! - head < lo) lo = offs[k]! - head;
    if (k === 0 || offs[k]! + p.choice.height > hi) hi = offs[k]! + p.choice.height;
  });
  return { tops: offs.map((v) => v - lo + 1), height: hi - lo + 1 };
}

// ——— Composition d'un tirage ———

/** Pour mille. */
const per = (part: number, whole: number) => idiv(part * 1000, whole);

// ——— L'équilibre des mécaniques (lot 26, niveaux en version 10) ———
// Chaque thème a une **mécanique d'origine** (tapis, vent, glace au sol, blocs alternés, blocs clignotants) et un **élément** que lui a apporté un lot de DailyJump (presses, champignons,
// stalactites, lasers, ponts). Le lot 25 a montré que les lasers sortaient sur tous les jours de néon et effaçaient les blocs alternés. Règles du générateur, pour les cinq thèmes :
//   - sur un jour de thème, **au plus `ELEMENT_MAX_PIECES` (2) morceaux** utilisent l'élément du thème ;
//   - **au moins un morceau** utilise la mécanique d'origine **sans** cet élément ;
//   - **la part des jours qui contiennent l'élément** est réglée par `ELEMENT_DAY_PERMILLE` : un jour est « à élément » ou non, tiré de la date seule (`hasElementDay`, pur) ; un jour à
//     élément en pose au moins un, un jour sans élément n'en pose aucun (le quota de signature est alors rempli par la mécanique d'origine). Mesure et choix : README du lot 26.
// Les niveaux d'avant la version 10 (g9 à g19) ne connaissent pas ces règles : leurs golden sont inchangés.

/** L'étiquette du morceau qui porte l'élément du lot de chaque thème. */
export const ELEMENT_TAG: Readonly<Record<JumpThemeName, ModuleTag>> = { usine: "presse", foret: "champignon", glace: "stalactite", neon: "laser", nuit: "pont", desert: "tourbillon" };
/** Au plus ce nombre de morceaux à élément sur un jour de thème. */
export const ELEMENT_MAX_PIECES = 2;
/** Part des jours « à élément » (‰) : 750 = trois jours sur quatre. Choisie par la mesure du lot 26 (60 à 85 % visés). */
export const ELEMENT_DAY_PERMILLE = 750;
const ELEMENT_SALT = 0x656c656d;

/** Ce jour a-t-il des morceaux à élément ? Pur, tiré de la date seule (un thème forcé garde le même tirage). */
export function hasElementDay(day: number): boolean {
  return new Rng(mixSeed(day, ELEMENT_SALT)).int(1000) < ELEMENT_DAY_PERMILLE;
}

/** Un morceau (ou une variante) porte-t-il l'élément du thème `theme` ? */
export const isElementPiece = (tags: readonly ModuleTag[], theme: JumpThemeName): boolean => tags.includes(ELEMENT_TAG[theme]);
/** Un morceau utilise-t-il la mécanique d'origine du thème sans son élément ? (`mechanic` : celle de sa variante.) */
export const isOriginPiece = (c: { tags: readonly ModuleTag[]; mechanic: Mechanic | null }, theme: JumpThemeName): boolean => c.mechanic !== null && !isElementPiece(c.tags, theme);

// ——— Les jours à canons ou à ennemis (lot JC1, niveaux en version 15) ———
// Les morceaux à canons et à patrouilleurs ne sont d'aucun thème (ils habillent les cinq) : leur part est réglée comme celle des éléments, par un tirage de la date seule.
// Un jour « à canons » en pose un ou deux, un jour sans canon n'en pose aucun ; sur les niveaux d'avant la version 15 rien de tout cela n'existe.

/** Au plus ce nombre de morceaux à canon ou à patrouilleur sur un jour. */
export const CANNON_MAX_PIECES = 2;
/** Lot JC1 : à partir de ce tirage, un jour à canons se compose sans canon (la contrainte n'aboutissait pas : néon, jours voisins serrés). */
export const CANNON_RELAX_AT = 300;
/** Part des jours « à canons ou ennemis » (‰) : 500 = un jour sur deux (mesure du lot JC1 : README). */
export const CANNON_DAY_PERMILLE = 500;
/** Le sel du tirage des jours à canons : choisi parmi douze candidats (0x63616e6f + 0 à 11) pour que le générateur ne tombe sur aucun niveau de secours dans les 730 premiers jours (README du lot JC1 ; la référence g26 en a 4 sur 1 095). */
const CANNON_SALT = 0x63616e76;

/** Ce jour a-t-il des morceaux à canons ou à patrouilleurs ? Pur, tiré de la date seule (un thème forcé garde le même tirage). */
export function hasCannonDay(day: number): boolean {
  return new Rng(mixSeed(day, CANNON_SALT)).int(1000) < CANNON_DAY_PERMILLE;
}

/** Un morceau (ou une variante) porte-t-il un canon ou un patrouilleur ? */
export const isCannonPiece = (tags: readonly ModuleTag[]): boolean => tags.includes("canon") || tags.includes("ennemi");

// ——— Les jours à plateformes mobiles (lot JM1, niveaux en version 18) ———
// Les morceaux à plateforme en cercle, qui tombe ou ascenseur (étiquette `mobile`) ne sont d'aucun thème (chacun a son habillage par thème côté jeu) : leur part est réglée comme celle
// des canons, par un tirage de la date seule. Un jour « à plateformes mobiles » en pose un ou deux ; un jour sans, aucun. Sur les niveaux d'avant la version 18 rien de tout cela n'existe.

/** Au plus ce nombre de morceaux à plateforme mobile sur un jour. */
export const MOBILE_MAX_PIECES = 2;
/** À partir de ce tirage, un jour à plateformes mobiles se compose sans (la contrainte n'aboutissait pas) : la décision ne dépend que de l'indice du tirage. */
export const MOBILE_RELAX_AT = 300;
/** Part des jours « à plateformes mobiles » (‰) : mesurée au lot JM1 (README). */
export const MOBILE_DAY_PERMILLE = 600;
/** Le sel du tirage des jours à plateformes mobiles (`0x6d6f6269` : « mobi »). */
const MOBILE_SALT = 0x6d6f6269;

/** Ce jour a-t-il des morceaux à plateformes mobiles ? Pur, tiré de la date seule (un thème forcé garde le même tirage). */
export function hasMobileDay(day: number): boolean {
  return new Rng(mixSeed(day, MOBILE_SALT)).int(1000) < MOBILE_DAY_PERMILLE;
}

/** Un morceau (ou une variante) porte-t-il une plateforme en cercle, qui tombe ou un ascenseur ? */
export const isMobilePiece = (tags: readonly ModuleTag[]): boolean => tags.includes("mobile");

// ——— Les jours à capacité nouvelle : portiques de gravité et murs accrocheurs (lot JM2, niveaux en version 19) ———
// Les morceaux `gravite` (le plafond, la tête en bas) et `accroche` (le mur accrocheur) forment une seule famille de « capacités » : un tirage de la date seule dit si le jour en contient ; un jour qui en
// contient en pose un ou deux, et **la première apparition de chaque capacité est son morceau de découverte** (facile, seul de son espèce avant la première combinaison) ; un jour sans, aucun. Sur les niveaux
// d'avant la version 19 rien de tout cela n'existe.

/** Au plus ce nombre de morceaux de gravité ou à mur accrocheur sur un jour. */
export const GRAVITY_MAX_PIECES = 2;
/** À partir de ce tirage, un jour à capacité nouvelle se compose sans (la contrainte n'aboutissait pas) : la décision ne dépend que de l'indice du tirage. */
export const GRAVITY_RELAX_AT = 300;
/** Part des jours à capacité nouvelle (‰) : mesurée au lot JM2 (fiche). */
export const GRAVITY_DAY_PERMILLE = 500;
/** Le sel du tirage des jours à capacité nouvelle (`0x67726176` : « grav »). */
const GRAVITY_SALT = 0x67726176;
/** Les morceaux de découverte de chaque capacité (le premier est celui du tutoriel) : seuls, sans mécanique en plus, et l'exigence au plus de la variante qu'on en prend. */
export const GRAVITY_DISCOVERY: Readonly<Record<"gravite" | "accroche", readonly string[]>> = {
  gravite: ["envers-decouverte", "envers-fosses", "envers-pics"],
  accroche: ["grimpe-douce", "grimpe-haute"],
};
export const GRAVITY_DISCOVERY_MAX_EXIGENCE = 3;

/** Ce jour a-t-il un morceau de gravité ou de mur accrocheur ? Pur, tiré de la date seule. */
export function hasGravityDay(day: number): boolean {
  return new Rng(mixSeed(day, GRAVITY_SALT)).int(1000) < GRAVITY_DAY_PERMILLE;
}

/** La capacité qu'un morceau enseigne ou demande (`gravite` ou `accroche`), `null` s'il n'en porte aucune. */
export const gravityCapacity = (tags: readonly ModuleTag[]): "gravite" | "accroche" | null => (tags.includes("gravite") ? "gravite" : tags.includes("accroche") ? "accroche" : null);
/** Un morceau (ou une variante) porte-t-il un portique de gravité ou un mur accrocheur ? */
export const isGravityPiece = (tags: readonly ModuleTag[]): boolean => gravityCapacity(tags) !== null;

// ——— Les jours à ennemis et dangers nouveaux (lot JM3, niveaux en version 20) ———
// Cinq familles (volant, sauteur, épineux, boulet qui roule, sol en chaîne) : un tirage de la date seule dit si le jour en contient ; un jour avec en pose d'un à trois, et la première apparition
// d'une famille est un morceau simple d'elle seule (exigence au plus `GRAVITY_DISCOVERY_MAX_EXIGENCE`). Seul le morceau final (`bestiaire`, plusieurs familles) peut en introduire une de plus, si le
// jour en connaît déjà deux des siennes. Pas un seul morceau de découverte imposé : la règle de variété l'écartait souvent (mesuré : des jours sans aucune nouveauté).

/** Les familles du lot JM3, dans l'ordre des fiches. */
export const HAZARD_FAMILIES = ["volant", "sauteur", "epineux", "rocher", "chaine"] as const;
export type HazardFamily = (typeof HAZARD_FAMILIES)[number];
/** Au plus ce nombre de morceaux à ennemi ou danger nouveau sur un jour. */
export const HAZARD_MAX_PIECES = 3;
/** À partir de ce tirage, un jour à dangers nouveaux se compose sans : la décision ne dépend que de l'indice du tirage. */
export const HAZARD_RELAX_AT = 300;
/** Part des jours à ennemis ou dangers nouveaux (‰) : mesurée au lot JM3 (fiche). */
export const HAZARD_DAY_PERMILLE = 650;
/** Tant que le jour n'a pas encore son morceau nouveau, leur poids dans le tirage : posé tôt, il n'est pas imposé à la fin avec les autres quotas. */
export const HAZARD_WEIGHT = 4;
/** Le sel du tirage de ces jours (`0x62657374` : « best »). */
const HAZARD_SALT = 0x62657374;
/** Ce jour a-t-il un ennemi ou un danger du lot JM3 ? Pur, tiré de la date seule. */
export function hasHazardDay(day: number): boolean {
  return new Rng(mixSeed(day, HAZARD_SALT)).int(1000) < HAZARD_DAY_PERMILLE;
}

/** Les familles du lot JM3 qu'un morceau demande (vide : aucune). */
export const hazardFamilies = (tags: readonly ModuleTag[]): HazardFamily[] => HAZARD_FAMILIES.filter((f) => tags.includes(f));
/** Un morceau (ou une variante) porte-t-il un ennemi ou un danger du lot JM3 ? */
export const isHazardPiece = (tags: readonly ModuleTag[]): boolean => hazardFamilies(tags).length > 0;

/** Ce morceau peut-il venir après ceux qui ont montré les familles `known` ? (Une seule famille : toujours ; plusieurs : au plus une de nouvelle, et au moins deux déjà vues.) */
function hazardAllowed(tags: readonly ModuleTag[], known: ReadonlySet<HazardFamily>): boolean {
  const families = hazardFamilies(tags);
  const unknown = families.filter((f) => !known.has(f)).length;
  return families.length <= 1 || unknown === 0 || (unknown === 1 && families.length >= 3);
}

/** Compose une suite de morceaux (sans l'assembler). Rend la raison de l'échec si elle n'aboutit pas. */
function compose(day: number, rng: Rng, theme: JumpThemeName, simVersion: number, excluded: ReadonlySet<string> | null, index = 0): Slot[] | string {
  // Lot 11 : les variantes réservées à un autre thème sortent du catalogue ; pour un thème sans mécanique, ce qui reste est exactement le
  // catalogue d'avant (même ordre, mêmes variantes), donc la même composition.
  const mechanic = mechanicOf(theme);
  // Lot 26 (v10) : l'équilibre des mécaniques — un jour sans élément n'en pose aucun ; un jour à élément en pose un ou deux.
  const balance = simVersion >= BRIDGE_VERSION && mechanic !== null;
  const wantElement = balance && hasElementDay(day);
  // Lot JC1 (v15) : les jours à canons ou à ennemis — un jour sans canon n'en pose aucun ; un jour à canons en pose un ou deux.
  const cannons = simVersion >= CANNON_VERSION;
  // Un jour à canons dont la composition n'aboutit pas après `CANNON_RELAX_AT` tirages devient un jour sans canon (plutôt que le niveau de secours) : la décision ne dépend que de l'indice du tirage.
  const wantCannon = cannons && hasCannonDay(day) && index < CANNON_RELAX_AT;
  // Lot JM1 (v18) : les jours à plateformes mobiles — un jour sans n'en pose aucune ; un jour à plateformes mobiles en pose une ou deux.
  const mobiles = simVersion >= MOBILE_VERSION;
  const wantMobile = mobiles && hasMobileDay(day) && index < MOBILE_RELAX_AT;
  // Lot JM2 (v19) : les jours à capacité nouvelle — un jour sans n'en pose aucune ; un jour avec en pose une ou deux, la première de chaque espèce étant son morceau de découverte.
  const gravs = simVersion >= GRAVITY_VERSION;
  const wantGravity = gravs && hasGravityDay(day) && index < GRAVITY_RELAX_AT;
  // Lot JM3 (v20) : les jours à ennemis et dangers nouveaux — un jour sans n'en pose aucun ; un jour avec en pose un à trois.
  const hazards = simVersion >= HAZARD_VERSION;
  const wantHazard = hazards && hasHazardDay(day) && index < HAZARD_RELAX_AT;
  const pool = choices(simVersion)
    .map((list) => list.filter((c) => c.theme === null || c.theme === theme))
    // Lot 19 (v4) : les morceaux de base des jours voisins sont écartés (`varietyExcluded`) ; la référence v3 garde le repos par groupes.
    .filter((list) => list.length > 0 && (excluded ? !excluded.has(list[0]!.id) : !isRestedModule(list[0]!.id, day)))
    .filter((list) => !balance || wantElement || !isElementPiece(list[0]!.tags, theme))
    .filter((list) => !cannons || wantCannon || !isCannonPiece(list[0]!.tags))
    .filter((list) => !mobiles || wantMobile || !isMobilePiece(list[0]!.tags))
    .filter((list) => !gravs || wantGravity || !isGravityPiece(list[0]!.tags))
    .filter((list) => !hazards || wantHazard || !isHazardPiece(list[0]!.tags));
  const picks: Slot[] = [];
  const used = new Set<string>();
  const families = new Set<string>();
  let est = 0;
  for (;;) {
    if (picks.length >= MAX_PIECES) return "trop de morceaux";
    const first = picks.length === 0;
    const entry: ModuleEntry = first ? "arret" : "elan";
    const p = per(est, AUTHOR_TARGET_TICKS);
    // Le profil visé, corrigé (lot 7) d'une part du retard ou de l'avance de l'exigence accumulée sur ce que donnerait le centre de la
    // fenêtre pour ce temps estimé (en centièmes de point : rate × pas ÷ 720) : la composition revient vers le centre au lieu d'y tomber au
    // hasard.
    const done = picks.reduce((n, q) => n + q.choice.exigence, 0) * 100;
    const steer = p < STEER_FROM ? 0 : idiv((idiv(EXIGENCE_RATE_CENTER * est, 720) - done) * EXIGENCE_STEER, 100);
    const target = PROFILE_START * 10 + idiv((PROFILE_END - PROFILE_START) * 10 * (p < 1000 ? p : 1000), 1000) + steer; // centièmes de point
    const precisionRun = picks.length >= MAX_PRECISION_RUN && picks.slice(-MAX_PRECISION_RUN).every((q) => has(q.choice, "precision"));
    const needMural = !picks.some((q) => has(q.choice, "mural"));
    const needScie = !picks.some((q) => has(q.choice, "scie"));
    const needRest = !picks.some((q) => has(q.choice, "respiration"));
    const needPeak = !picks.some((q) => q.choice.exigence >= EXIGENCE_PEAK);
    const longs = picks.filter((q) => q.choice.long).length;
    const forceLong = longs < MIN_LONG && p >= FORCE_LONG_AT;
    const restWindow = (c: Choice, ticks: number) => {
      const mid = est + idiv(ticks, 2);
      return mid >= idiv(ESTIMATE_MAX_TICKS * RESPIRATION_FROM, 1000) && mid <= idiv(ESTIMATE_MIN_TICKS * RESPIRATION_TO, 1000) && has(c, "respiration");
    };
    // Le morceau de respiration est imposé quand, après un morceau de plus, il ne pourrait plus tomber au milieu (lot 6 : les morceaux plus
    // courts le faisaient imposer trop tôt, quand aucun ne pouvait encore avoir son milieu dans la fenêtre).
    const forceRest = needRest && est + FORCE_REST_SLACK > idiv(ESTIMATE_MIN_TICKS * RESPIRATION_TO, 1000);
    const forceMural = needMural && p >= FORCE_QUOTA_AT;
    const forceScie = needScie && p >= FORCE_QUOTA_AT;
    const forcePeak = needPeak && p >= FORCE_PEAK_AT;
    // Lot 11 : le quota de signature (au moins `SIGNATURE_MIN_PIECES` morceaux de la mécanique, `SIGNATURE_SHARE_MIN`–`MAX` ‰ du temps).
    const mechPicks = picks.filter((q) => q.choice.mechanic !== null);
    const mechTicks = mechPicks.reduce((n, q) => n + ticksOf(q), 0);
    const forceMech = mechanic !== null && mechPicks.length < SIGNATURE_MIN_PIECES && p >= FORCE_MECH_AT;
    // Lot 26 : l'équilibre — pas plus de `ELEMENT_MAX_PIECES` morceaux à élément ; un morceau d'origine sans élément ; sur un jour à élément, au moins un morceau à élément.
    const elements = balance ? picks.filter((q) => isElementPiece(q.choice.tags, theme)).length : 0;
    const origins = balance ? picks.filter((q) => isOriginPiece(q.choice, theme)).length : 0;
    const forceOrigin = balance && origins < 1 && p >= FORCE_MECH_AT;
    const forceElement = balance && wantElement && elements < 1 && p >= FORCE_MECH_AT;
    const cannonCount = cannons ? picks.filter((q) => isCannonPiece(q.choice.tags)).length : 0;
    const forceCannon = wantCannon && cannonCount < 1 && p >= FORCE_MECH_AT;
    const mobileCount = mobiles ? picks.filter((q) => isMobilePiece(q.choice.tags)).length : 0;
    const forceMobile = wantMobile && mobileCount < 1 && p >= FORCE_MECH_AT;
    const gravityCount = gravs ? picks.filter((q) => isGravityPiece(q.choice.tags)).length : 0;
    const forceGravity = wantGravity && gravityCount < 1 && p >= FORCE_MECH_AT;
    const hazardCount = hazards ? picks.filter((q) => isHazardPiece(q.choice.tags)).length : 0;
    const forceHazard = wantHazard && hazardCount < 1 && p >= FORCE_MECH_AT;
    const knownHazards = new Set(picks.flatMap((q) => hazardFamilies(q.choice.tags)));
    const knownCapacities = new Set(picks.map((q) => gravityCapacity(q.choice.tags)));
    const mechOk = (picked: readonly Slot[], total: number) => {
      const mine = picked.filter((q) => q.choice.mechanic !== null);
      const t = mine.reduce((n, q) => n + ticksOf(q), 0);
      return mine.length >= SIGNATURE_MIN_PIECES && t * 1000 >= SIGNATURE_SHARE_MIN * total && t * 1000 <= SIGNATURE_SHARE_MAX * total;
    };

    interface Cand {
      pick: Slot;
      weight: number;
    }
    const cands: Cand[] = [];
    for (const list0 of pool) {
      // Lot 16 : le premier morceau part à l'arrêt du départ, sans zone de bifurcation : jamais une portion dure.
      const list = first ? list0.filter((c) => !c.hard) : list0;
      if (list.length === 0) continue;
      const id = list[0]!.id;
      if (used.has(id) || families.has(list[0]!.family)) continue;
      const tags = list[0]!.tags;
      const long = list[0]!.long;
      if (long ? longs >= MAX_LONG : forceLong && !forceRest) continue;
      if (balance && elements >= ELEMENT_MAX_PIECES && isElementPiece(tags, theme)) continue;
      if (cannons && cannonCount >= CANNON_MAX_PIECES && isCannonPiece(tags)) continue;
      if (mobiles && mobileCount >= MOBILE_MAX_PIECES && isMobilePiece(tags)) continue;
      if (gravs && gravityCount >= GRAVITY_MAX_PIECES && isGravityPiece(tags)) continue;
      if (hazards && hazardCount >= HAZARD_MAX_PIECES && isHazardPiece(tags)) continue;
      if (hazards && !hazardAllowed(tags, knownHazards)) continue;
      // Lot JM2 : la première apparition d'une capacité est son morceau de découverte, avant toute combinaison.
      const capacity = gravs ? gravityCapacity(tags) : null;
      if (capacity !== null && !knownCapacities.has(capacity) && !GRAVITY_DISCOVERY[capacity].includes(list[0]!.id)) continue;
      if (precisionRun && tags.includes("precision")) continue;
      if (tags.includes("respiration") && !needRest) continue;
      if (forceRest && !tags.includes("respiration")) continue;
      if ((forceMural || forceScie || forceMech || forceOrigin || forceElement || forceCannon || forceMobile || forceGravity || forceHazard) && !((forceHazard && isHazardPiece(tags)) || (forceGravity && isGravityPiece(tags)) || (forceMobile && isMobilePiece(tags)) || (forceCannon && isCannonPiece(tags)) || (forceMural && tags.includes("mural")) || (forceScie && tags.includes("scie")) || (forceMech && list.some((c) => c.mechanic !== null)) || (forceOrigin && list.some((c) => isOriginPiece(c, theme))) || (forceElement && isElementPiece(tags, theme)))) continue;
      // Variantes qui tiennent : hauteur, durée, respiration au milieu, pointe d'exigence imposée.
      const ok = list.filter((c) => {
        const pick = { choice: c, entry };
        const ticks = ticksOf(pick) + (first ? 0 : JOINT_TICKS);
        if (has(c, "respiration") && !restWindow(c, ticks)) return false;
        if (forcePeak && c.exigence < EXIGENCE_PEAK) return false;
        // Lot JM2 : un morceau de découverte se prend dans ses variantes faciles.
        if (gravs && (GRAVITY_DISCOVERY.gravite.includes(c.id) || GRAVITY_DISCOVERY.accroche.includes(c.id)) && !knownCapacities.has(gravityCapacity(c.tags)) && c.exigence > GRAVITY_DISCOVERY_MAX_EXIGENCE) return false;
        // Lot JM3 : de même pour ceux des ennemis et dangers nouveaux.
        if (hazards && isHazardPiece(c.tags) && hazardFamilies(c.tags).some((f) => !knownHazards.has(f)) && c.exigence > GRAVITY_DISCOVERY_MAX_EXIGENCE) return false;
        if (forceMech && !forceOrigin && !forceElement && c.mechanic === null && !(forceHazard && isHazardPiece(c.tags)) && !(forceGravity && isGravityPiece(c.tags)) && !(forceMobile && isMobilePiece(c.tags)) && !(forceCannon && isCannonPiece(c.tags)) && !((forceMural && tags.includes("mural")) || (forceScie && tags.includes("scie")))) return false;
        if (forceOrigin && !forceElement && !isOriginPiece(c, theme) && !(forceHazard && isHazardPiece(c.tags)) && !(forceGravity && isGravityPiece(c.tags)) && !(forceMobile && isMobilePiece(c.tags)) && !(forceCannon && isCannonPiece(c.tags)) && !((forceMural && tags.includes("mural")) || (forceScie && tags.includes("scie")))) return false;
        const end = est + ticks;
        // Lot 11 : la mécanique ne dépasse pas sa part (ni ne s'installe seule : 40 % du temps au plus).
        if (c.mechanic !== null && (mechTicks + ticks) * 1000 > SIGNATURE_SHARE_MAX * ESTIMATE_MAX_TICKS) return false;
        if (end > ESTIMATE_MAX_TICKS) return false;
        if (end >= ESTIMATE_MIN_TICKS) {
          // Ce morceau finirait le niveau : tous les quotas doivent être tenus avec lui.
          const all = [...picks.map((q) => q.choice), c];
          if (!all.some((q) => has(q, "mural")) || !all.some((q) => has(q, "scie")) || !all.some((q) => has(q, "respiration"))) return false;
          if (!all.some((q) => q.exigence >= EXIGENCE_PEAK) || all.length < MIN_PIECES) return false;
          if (all.filter((q) => q.long).length < MIN_LONG) return false;
          if (mechanic !== null && !mechOk([...picks, pick], end)) return false;
          // Lot 26 : l'équilibre doit être tenu avec ce dernier morceau.
          if (balance) {
            const els = [...picks, pick].filter((q) => isElementPiece(q.choice.tags, theme)).length;
            if (els > ELEMENT_MAX_PIECES || (wantElement && els < 1) || ![...picks, pick].some((q) => isOriginPiece(q.choice, theme))) return false;
          }
          // Lot JC1 : un jour à canons en pose au moins un, et jamais plus de `CANNON_MAX_PIECES`.
          if (cannons) {
            const cs = [...picks, pick].filter((q) => isCannonPiece(q.choice.tags)).length;
            if (cs > CANNON_MAX_PIECES || (wantCannon && cs < 1)) return false;
          }
          // Lot JM1 : un jour à plateformes mobiles en pose au moins une, et jamais plus de `MOBILE_MAX_PIECES`.
          if (mobiles) {
            const ms = [...picks, pick].filter((q) => isMobilePiece(q.choice.tags)).length;
            if (ms > MOBILE_MAX_PIECES || (wantMobile && ms < 1)) return false;
          }
          // Lot JM2 : un jour à capacité nouvelle en pose au moins une, et jamais plus de `GRAVITY_MAX_PIECES`.
          if (gravs) {
            const gs = [...picks, pick].filter((q) => isGravityPiece(q.choice.tags)).length;
            if (gs > GRAVITY_MAX_PIECES || (wantGravity && gs < 1)) return false;
          }
          // Lot JM3 : un jour à dangers nouveaux en pose au moins un, et jamais plus de `HAZARD_MAX_PIECES`.
          if (hazards) {
            const hs = [...picks, pick].filter((q) => isHazardPiece(q.choice.tags)).length;
            if (hs > HAZARD_MAX_PIECES || (wantHazard && hs < 1)) return false;
          }
        }
        return stack([...picks, pick]).height <= maxDailyHeight(simVersion);
      });
      if (ok.length === 0) continue;
      // La variante la plus proche du profil visé (à égalité : tirée au sort).
      let best: Choice[] = [];
      let gap = Infinity;
      for (const c of ok) {
        const g = Math.abs(c.exigence * 100 - target);
        if (g < gap) {
          gap = g;
          best = [c];
        } else if (g === gap) best.push(c);
      }
      const choice = best.length === 1 ? best[0]! : rng.pick(best);
      let weight = gap <= 50 ? 8 : gap <= 100 ? 5 : gap <= 200 ? 2 : 1;
      if ((needMural && has(choice, "mural")) || (needScie && has(choice, "scie"))) weight *= 2;
      // Lot 7 : une respiration qui peut tomber au milieu est préférée tout de suite (`REST_WEIGHT`) ; attendue jusqu'au dernier moment, elle
      // manquait souvent (deux à quatre disponibles par jour, parfois prises par leur famille) : 20 % des tirages finissaient en impasse.
      if (has(choice, "respiration")) weight *= REST_WEIGHT;
      // Lot 11 : tant que la mécanique est sous sa part visée, ses morceaux sont préférés.
      if (choice.mechanic !== null && mechTicks * 1000 < SIGNATURE_SHARE_TARGET * (est + ticksOf({ choice, entry }))) weight *= MECH_WEIGHT;
      if (wantHazard && hazardCount === 0 && isHazardPiece(tags)) weight *= HAZARD_WEIGHT;
      cands.push({ pick: { choice, entry }, weight });
    }
    if (cands.length === 0) {
      const forced = [forceRest && "respiration", forceLong && !forceRest && "long", forceMural && "mural", forceScie && "scie", forcePeak && "pointe", forceOrigin && "origine", forceElement && "élément", forceCannon && "canon", forceMobile && "plateforme mobile", forceHazard && "ennemi ou danger nouveau", forceGravity && "gravité ou mur accrocheur"].filter(Boolean);
      return `impasse au morceau ${picks.length + 1}${forced.length ? ` (imposés : ${forced.join(", ")})` : ""}`;
    }
    let total = 0;
    for (const c of cands) total += c.weight;
    let r = rng.int(total);
    let chosen = cands[0]!;
    for (const c of cands) {
      if (r < c.weight) {
        chosen = c;
        break;
      }
      r -= c.weight;
    }
    picks.push(chosen.pick);
    used.add(chosen.pick.choice.id);
    families.add(chosen.pick.choice.family);
    est += ticksOf(chosen.pick) + (picks.length > 1 ? JOINT_TICKS : 0);
    if (est >= ESTIMATE_MIN_TICKS) return picks;
  }
}

// ——— Lot JM4 (version 21) : la mécanique à l'honneur et les formes ———

/** À partir de ce tirage, un jour se compose sans sa forme, puis sans sa mécanique (rien n'est alors annoncé) : la décision ne dépend que de l'indice du tirage. */
export const FORME_RELAX_AT = 480;
export const MECANIQUE_RELAX_AT = 720;

/** Les règles d'apprentissage des lots JM2 et JM3, sur un niveau rangé : la première apparition d'un portique ou d'un mur accrocheur est son morceau de découverte ; celle d'un ennemi ou danger du lot JM3 est simple. */
function apprentissage(picks: readonly Slot[]): string | null {
  const capacites = new Set<string>();
  const connus = new Set<HazardFamily>();
  for (const { choice: c } of picks) {
    const capacite = gravityCapacity(c.tags);
    if (capacite !== null && !capacites.has(capacite)) {
      if (!GRAVITY_DISCOVERY[capacite].includes(c.id) || c.exigence > GRAVITY_DISCOVERY_MAX_EXIGENCE) return "apprentissage d'une capacité";
      capacites.add(capacite);
    }
    if (!hazardAllowed(c.tags, connus) || (hazardFamilies(c.tags).some((f) => !connus.has(f)) && c.exigence > GRAVITY_DISCOVERY_MAX_EXIGENCE)) return "apprentissage d'un ennemi ou danger";
    for (const f of hazardFamilies(c.tags)) connus.add(f);
  }
  return null;
}

const estDecouverte = (c: Choice): boolean => {
  const capacite = gravityCapacity(c.tags);
  return capacite !== null && GRAVITY_DISCOVERY[capacite].includes(c.id) && c.exigence <= GRAVITY_DISCOVERY_MAX_EXIGENCE;
};

/** Les règles de composition d'un niveau de la version 21 : les quotas du générateur, réunis pour `composition.ts`. */
function reglesDe(day: number, theme: JumpThemeName, simVersion: number): ReglesComposition<Choice> {
  const mechanic = mechanicOf(theme);
  return {
    minTicks: ESTIMATE_MIN_TICKS,
    maxTicks: ESTIMATE_MAX_TICKS - 90,
    minPieces: MIN_PIECES,
    maxPieces: MAX_PIECES,
    rate: EXIGENCE_RATE_CENTER - 30,
    peak: EXIGENCE_PEAK,
    maxLong: MAX_LONG,
    maxPrecisionRun: MAX_PRECISION_RUN,
    signature: mechanic === null ? null : { min: SIGNATURE_MIN_PIECES, shareMin: SIGNATURE_SHARE_MIN, shareMax: SIGNATURE_SHARE_MAX },
    equilibre: mechanic === null ? null : { estElement: (c) => isElementPiece(c.tags, theme), estOrigine: (c) => isOriginPiece(c, theme), max: ELEMENT_MAX_PIECES, voulu: hasElementDay(day) },
    refus: (picks) => {
      if (stack(picks).height > maxDailyHeight(simVersion)) return "hauteur";
      // Les rangements perdus d'avance avant tout assemblage : blocs alternés qui entreraient en B, première apparition d'une capacité ou d'un ennemi trop dure.
      return apprentissage(picks) ?? (oddAltEntry(picks.map((p) => ({ id: p.choice.id, variant: p.choice.variant }))) > 0 ? "parité des alternés" : estimateProblem(picks));
    },
    capacite: (c, choisis) => {
      const capacite = gravityCapacity(c.tags);
      return capacite === null || choisis.some((q) => gravityCapacity(q.tags) === capacite) || estDecouverte(c);
    },
    apprendre: (ordre) => {
      for (const capacite of ["gravite", "accroche"] as const) {
        const i = ordre.findIndex((c) => gravityCapacity(c.tags) === capacite);
        if (i < 0 || estDecouverte(ordre[i]!)) continue;
        const j = ordre.findIndex((c) => gravityCapacity(c.tags) === capacite && estDecouverte(c));
        if (j > i) [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!];
      }
      // De même pour les ennemis et dangers du lot JM3 : la première apparition d'une famille est un morceau simple d'elle seule.
      for (const famille of HAZARD_FAMILIES) {
        const i = ordre.findIndex((c) => c.tags.includes(famille));
        if (i < 0 || (ordre[i]!.exigence <= GRAVITY_DISCOVERY_MAX_EXIGENCE && hazardFamilies(ordre[i]!.tags).length === 1)) continue;
        const j = ordre.findIndex((c) => c.tags.includes(famille) && c.exigence <= GRAVITY_DISCOVERY_MAX_EXIGENCE && hazardFamilies(c.tags).length === 1);
        if (j > i) [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!];
      }
    },
    enseigne: (famille, c, choisis) => {
      if (famille === "gravite" && !GRAVITY_DISCOVERY.gravite.includes(c.id)) return false;
      // Un mur accrocheur déjà choisi sans découverte : c'est elle qu'il faut prendre maintenant.
      const accroche = choisis.some((q) => gravityCapacity(q.tags) === "accroche") && !choisis.some((q) => estDecouverte(q) && gravityCapacity(q.tags) === "accroche");
      return !accroche || (gravityCapacity(c.tags) === "accroche" && estDecouverte(c));
    },
    tiers: (picks) => {
      let t = 0;
      return exigenceOfPieces(
        picks.map((p) => {
          const start = t;
          t += ticksOf(p);
          return { exigence: p.choice.exigence, start, end: t };
        }),
        t,
      ).thirds;
    },
  };
}

/** Compose un tirage de la version 21 : la mécanique et la forme de la date, tant que le tirage est assez tôt. */
function composeLayout(day: number, rng: Rng, theme: JumpThemeName, simVersion: number, excluded: ReadonlySet<string>, index: number): Slot[] | string {
  const pool = choices(simVersion)
    .map((list) => list.filter((c) => c.theme === null || c.theme === theme))
    .filter((list) => list.length > 0 && !excluded.has(list[0]!.id))
    // La règle du lot 26 tient toujours : un jour sans élément n'en pose aucun, même quand les dangers sont à l'honneur (le thème en a d'autres).
    .filter((list) => mechanicOf(theme) === null || hasElementDay(day) || !isElementPiece(list[0]!.tags, theme));
  return composer(rng, pool, index < MECANIQUE_RELAX_AT ? mecaniqueDuJour(day) : null, index < FORME_RELAX_AT ? formesDuJour(day) : [], reglesDe(day, theme, simVersion));
}

// ——— Assemblage ———

export interface Assembled {
  level: Level;
  ascii: string;
  pieces: DailyPiece[];
  paliers: Palier[];
  /** Lot 16 : les voies lentes posées (sans leurs temps : `prove` les mesure), et les cases creusées pour chacune. Lot 32 : `sealed` — la descente est fermée de chaque côté (une colonne au moins reste libre à chaque rangée). */
  slow: { piece: number; zone: number; entryRow: number; galleryRow: number; extra: number; carved: { col: number; row: number }[]; walls: { col: number; row: number }[]; sealed: boolean }[];
}

/** Options d'assemblage (lot 16) : poser les voies lentes des portions dures (niveaux v4), avec `extras[k]` montées de plus pour le morceau k. */
export interface AssembleOptions {
  slow?: boolean;
  extras?: readonly number[];
  /**
   * Lot 30 : la version de la simulation du niveau assemblé (la dernière par défaut). Depuis la version 13 le niveau a le maintien minimal du saut (ligne `maintien` du bloc
   * annexe) et les morceaux sont ceux du catalogue re-résolu ; avant, les solutions d'avant.
   */
  simVersion?: number;
}

/** Assemble une suite de morceaux en un niveau (grille + bloc annexe). */
export function assemble(picks: readonly { id: string; variant: number }[], options: AssembleOptions = {}): Assembled {
  const hold = (options.simVersion ?? JUMP_SIM_VERSION) >= MIN_HOLD_VERSION;
  const closedWells = (options.simVersion ?? JUMP_SIM_VERSION) >= CHECKPOINT_ZONE_VERSION;
  const all = allChoices(!hold).flat();
  const full: Slot[] = picks.map((p, k) => {
    const choice = all.find((c) => c.id === p.id && c.variant === p.variant);
    if (!choice) throw new RangeError(`Morceau « ${p.id} », variante ${p.variant} : pas de solution utilisable`);
    return { choice: { ...choice, hard: options.slow === true && k > 0 && isHard(choice, options.simVersion ?? JUMP_SIM_VERSION) }, entry: k === 0 ? "arret" : "elan" };
  });
  if (full.length === 0) throw new RangeError("Assemblage vide");
  const extras = options.extras ?? [];
  const L = PALIER_LENGTH;
  const Z = SLOW_ZONE_WIDTH;
  const { tops, height } = stack(full, extras);
  const G = PALIER_GUARD;
  const width = G + full.reduce((s, p) => s + p.choice.width + (p.choice.hard ? Z : 0), 0) + (full.length + 1) * L + 1;
  const rows: string[][] = [];
  for (let r = 0; r < height; r++) rows.push(new Array<string>(width).fill("#"));
  const annex: string[] = [];
  const pieces: DailyPiece[] = [];
  const paliers: Palier[] = [];
  const zones: number[] = [];
  let col = G + L;
  full.forEach((p, k) => {
    // Lot 16 : une portion dure a sa zone de bifurcation entre son palier d'entrée et elle.
    zones.push(p.choice.hard ? col : -1);
    if (p.choice.hard) col += Z;
    const built = buildModule(p.choice.id, p.choice.variant);
    const [gridText, annexText = ""] = built.ascii.split("\n\n");
    const g = gridText!.split("\n").map((line) => line.slice(built.lead, built.lead + built.width));
    const top = tops[k]!;
    for (let r = 0; r < g.length; r++) for (let c = 0; c < built.width; c++) rows[top + r]![col + c] = g[r]![c]!;
    // Sous le morceau : le vide continue jusqu'en bas là où sa dernière rangée n'est pas un bloc.
    const last = g[g.length - 1]!;
    for (let c = 0; c < built.width; c++) if (last[c] !== "#") for (let r = top + g.length; r < height; r++) rows[r]![col + c] = ".";
    // Bloc annexe : la section du morceau, ses scies (identifiants préfixés, coordonnées décalées).
    annex.push(`section ${p.choice.id} ${col}-${col + built.width - 1}`);
    for (const line of annexText.split("\n")) {
      const words = line.trim().split(/\s+/);
      // Lot 12 : le cycle des blocs clignotants du morceau, rattaché à sa section (mêmes colonnes, rien à décaler).
      if (words[0] === "clignote") {
        annex.push(`clignote ${p.choice.id} ${words.slice(2).join(" ")}`);
        continue;
      }
      // Lot 13 : une zone de vent, colonnes et rangées décalées comme les scies (la section est celle de sa première colonne : le morceau).
      if (words[0] === "vent") {
        const [c0, c1] = words[1]!.split("-").map((v) => Number(v) - built.lead + col);
        const [r0, r1] = words[2]!.split("-").map((v) => Number(v) + top);
        annex.push(["vent", `${c0}-${c1}`, `${r0}-${r1}`, ...words.slice(3)].join(" "));
        continue;
      }
      // Lot 20 : une plateforme mobile, identifiant préfixé du morceau, extrémités décalées comme les points d'une scie.
      if (words[0] === "plateforme") {
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i >= 5 ? /^(\d+),(\d+)$/.exec(w) : null;
              return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
            })
            .join(" "),
        );
        continue;
      }
      // Lot 22 : une presse, identifiant préfixé du morceau, son coin haut-gauche (4e mot) décalé comme les points d'une scie.
      if (words[0] === "presse") {
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i === 3 ? /^(\d+),(\d+)$/.exec(w) : null;
              return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
            })
            .join(" "),
        );
        continue;
      }
      // Lot 24 : une stalactite, identifiant préfixé du morceau, sa tuile (3e mot) décalée comme les points d'une scie.
      if (words[0] === "stalactite") {
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i === 2 ? /^(\d+),(\d+)$/.exec(w) : null;
              return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
            })
            .join(" "),
        );
        continue;
      }
      // Lot 25 : un laser fixe (sa première tuile, 4e mot) ou une barre coulissante (ses deux positions, mots 6 et 7), identifiant préfixé du morceau, décalés comme les points d'une scie.
      if (words[0] === "laser" || words[0] === "barre") {
        const first = words[0] === "laser" ? 3 : 5;
        const last = words[0] === "laser" ? 3 : 6;
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i >= first && i <= last ? /^(\d+),(\d+)$/.exec(w) : null;
              return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
            })
            .join(" "),
        );
        continue;
      }
      // Lot JC2 : un tourbillon, ses colonnes et ses rangées décalées comme les zones de vent, identifiant préfixé du morceau.
      if (words[0] === "tourbillon") {
        const [c0, c1] = words[2]!.split("-").map((v) => Number(v) - built.lead + col);
        const [r0, r1] = words[3]!.split("-").map((v) => Number(v) + top);
        annex.push(["tourbillon", `${p.choice.id}/${words[1]}`, `${c0}-${c1}`, `${r0}-${r1}`, ...words.slice(4)].join(" "));
        continue;
      }
      // Lot JC1 : un canon (sa tuile, 4e mot) ou un patrouilleur (sa tuile, 3e mot), identifiant préfixé du morceau, décalés comme les points d'une scie. Lot JC2 : de même statue et scorpion.
      if (words[0] === "volant" && words[2] === "vague") {
        const [c0, c1] = words[3]!.split("-").map((v) => Number(v) - built.lead + col);
        annex.push([words[0], `${p.choice.id}/${words[1]}`, words[2], `${c0}-${c1}`, String(Number(words[4]) + top), ...words.slice(5)].join(" "));
        continue;
      }
      if (words[0] === "canon" || words[0] === "patrouilleur" || words[0] === "statue" || words[0] === "scorpion" || BEAST_WORDS.includes(words[0]!)) {
        const at = BEAST_WORDS.includes(words[0]!) ? beastPointWord(words) : words[0] === "canon" || words[0] === "statue" ? 3 : 2;
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i === at ? /^(\d+),(\d+)$/.exec(w) : null;
              return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
            })
            .join(" "),
        );
        continue;
      }
      // Lot 26 : un pont à interrupteur — l'interrupteur (4e mot) et les tuiles (`c,r`, `c0-c1,r`, `c,r0-r1`) décalés comme les points d'une scie, identifiant préfixé du morceau.
      if (words[0] === "pont") {
        annex.push(
          words
            .map((w, i) => {
              if (i === 1) return `${p.choice.id}/${w}`;
              const m = i >= 3 ? /^(\d+)(?:-(\d+))?,(\d+)(?:-(\d+))?$/.exec(w) : null;
              if (!m) return w;
              const c0 = Number(m[1]) - built.lead + col;
              const r0 = Number(m[3]) + top;
              return `${c0}${m[2] !== undefined ? `-${Number(m[2]) - built.lead + col}` : ""},${r0}${m[4] !== undefined ? `-${Number(m[4]) + top}` : ""}`;
            })
            .join(" "),
        );
        continue;
      }
      if (words[0] !== "scie") continue;
      annex.push(
        words
          .map((w, i) => {
            if (i === 1) return `${p.choice.id}/${w}`;
            const m = i >= 5 ? /^(\d+),(\d+)$/.exec(w) : null;
            return m ? `${Number(m[1]) - built.lead + col},${Number(m[2]) + top}` : w;
          })
          .join(" "),
      );
    }
    pieces.push({
      id: p.choice.id,
      variant: p.choice.variant,
      entry: p.entry,
      tags: p.choice.tags,
      family: p.choice.family,
      long: p.choice.long,
      mechanic: p.choice.mechanic,
      exigence: p.choice.exigence,
      solutionTicks: ticksOf(p),
      col0: col,
      col1: col + built.width - 1,
      top,
      entryRow: top + built.entryRow,
      exitRow: top + built.exitRow,
      start: 0,
      end: 0,
    });
    col += built.width + L;
  });
  // Les paliers : avant le premier morceau, entre deux morceaux (partagé), après le dernier ; sol à la rangée du raccord, plein dessous,
  // vide au-dessus jusqu'en haut du plus haut des morceaux voisins. Puis la colonne d'arrivée, comme le dernier palier.
  const roofs: number[] = [];
  for (let k = 0; k <= full.length; k++) {
    const before = pieces[k - 1];
    const after = pieces[k];
    const row = after ? after.entryRow : before!.exitRow;
    let roof = Math.min(before ? before.top : height, after ? after.top : height);
    // Lot 32 (version 14) : le puits d'un palier de raccord (celui d'un point de passage) est fermé à `PALIER_HEADROOM_ROWS` rangées au-dessus du sol : on n'y entre plus par le haut, depuis le haut
    // des morceaux voisins ; la voie lente d'une portion y descend, creusée dans le plein.
    if (closedWells && k >= 1 && k < full.length) roof = Math.max(roof, row - PALIER_HEADROOM_ROWS);
    const zone = k < full.length ? zones[k]! : -1;
    const col0 = zone >= 0 ? zone - L : after ? after.col0 - L : before!.col1 + 1;
    // Le premier palier a sa colonne de garde devant lui, le dernier la colonne d'arrivée derrière lui.
    const from = k === 0 ? col0 - G : col0;
    const to = k === full.length ? col0 + L + 1 : col0 + L;
    for (let c = from; c < to; c++) for (let r = roof; r < row; r++) rows[r]![c] = ".";
    paliers.push({ col0, col1: col0 + L - 1, row });
    roofs.push(roof);
    rows[row - 1]![col0] = k === 0 ? "S" : k === full.length ? "." : "C";
    if (k === full.length) rows[row - 1]![col0 + L] = "F";
    if (zone >= 0) {
      // La zone : la piste (une rangée libre sous la cage) et le palier bis, vide jusqu'en haut du morceau.
      for (let c = zone; c < zone + Z; c++) rows[row - 1]![c] = ".";
      for (let c = zone + Z - L; c < zone + Z; c++) for (let r = after!.top; r < row; r++) rows[r]![c] = ".";
    }
  }
  // Lot 16 : les voies lentes, creusées dans le plein (la cage au-dessus de la piste, la galerie au-dessus du morceau, la descente).
  const slow: Assembled["slow"] = [];
  full.forEach((p, k) => {
    const zone = zones[k]!;
    if (zone < 0) return;
    const piece = pieces[k]!;
    const extra = extras[k] ?? 0;
    const galleryRow = piece.top + slowGalleryRow(piece.entryRow - piece.top, extra);
    const out = paliers[k + 1]!;
    const carved = carveSlowRoute(rows, zone, piece.entryRow, galleryRow, out, roofs[k + 1]!);
    // La descente ne doit pas donner sur le haut du morceau suivant (hors de portée d'un saut depuis le palier) : sinon, la colonne droite du
    // puits est murée au-dessus de cette portée (on descend par la colonne de gauche).
    const walls: { col: number; row: number }[] = [];
    const high = out.row - SLOW_REACH_ROWS;
    const shaftTop = Math.min(roofs[k + 1]!, galleryRow - 3);
    // À droite du puits : le morceau suivant, ou le mur gauche de la cage de la portion dure suivante (plein au-dessus de son entrée).
    const side = out.col1 + 1;
    let sealed = true;
    if (closedWells) {
      // Lot 32 (version 14) : le puits du palier est fermé à `PALIER_HEADROOM_ROWS` rangées, la descente est donc creusée dans le plein jusqu'à lui — le long de la fin du morceau (à gauche) et du début du
      // morceau suivant (à droite) quand ils montent plus haut que le plafond du palier. Une rangée dont un côté est libre est murée de ce côté ; si les deux côtés sont libres, ou si le mur change de côté,
      // la descente donnerait sur un morceau : le tirage est refusé (« palier sous une descente de voie lente »).
      const wallSides = new Set<number>();
      for (let r = shaftTop; r < roofs[k + 1]!; r++) {
        // Dans les rangées de la galerie (au-dessus de son sol), la case de gauche est la galerie elle-même : seule la droite peut fuir.
        const left = r >= galleryRow && rows[r]![out.col0 - 1] !== "#";
        const right = rows[r]![out.col1 + 1] !== "#";
        if (left && right) sealed = false;
        for (const [leaks, c] of [[left, out.col0], [right, out.col1]] as const) {
          if (!leaks) continue;
          wallSides.add(c);
          if (rows[r]![c] !== "#") walls.push({ col: c, row: r });
          rows[r]![c] = "#";
        }
      }
      if (wallSides.size > 1) sealed = false;
    } else if (k + 1 < full.length) {
      let open = false;
      for (let r = shaftTop; r < high; r++) if (rows[r]![side] !== "#") open = true;
      if (open) {
        for (let r = shaftTop; r < high; r++) {
          if (rows[r]![out.col1] !== "#") walls.push({ col: out.col1, row: r });
          rows[r]![out.col1] = "#";
        }
      }
    }
    const kept = carved.filter((c) => !walls.some((w) => w.col === c.col && w.row === c.row));
    slow.push({ piece: k, zone, entryRow: piece.entryRow, galleryRow, extra, carved: kept, walls, sealed });
  });
  if (hold) annex.push(`maintien ${JUMP_MIN_HOLD}`);
  const ascii = rows.map((r) => r.join("")).join("\n") + "\n\n" + annex.join("\n") + "\n";
  return { level: parseLevel(ascii), ascii, pieces, paliers, slow };
}

/**
 * Lot 16 : le même assemblage que celui d'un niveau du jour (mêmes morceaux, voies lentes et montées ajoutées), en version 3 comme le fait le
 * générateur avant la mise à l'heure unique : ses voies lentes et leurs cases creusées (tests, outils).
 */
export function reassemble(d: Pick<DailyLevel, "pieces" | "slowRoutes" | "level">): Assembled {
  const extras = d.pieces.map((_, k) => d.slowRoutes.find((r) => r.piece === k)?.extra ?? 0);
  return assemble(
    d.pieces.map((p) => ({ id: p.id, variant: p.variant })),
    { slow: d.level.simVersion >= SINGLE_CLOCK_VERSION, extras, simVersion: d.level.simVersion },
  );
}

// ——— La preuve ———

type Step = (s: AttemptState, bits: number) => AttemptState;

/**
 * Met les solutions bout à bout en jouant la simulation : la solution du morceau `k` est jouée à partir de son entrée (`entryTick` ; 0 pour le
 * premier, à l'arrêt) depuis l'état où le précédent est sorti, jusqu'à **sa** sortie canonique — le centre passe le bord droit du palier qui
 * le suit (la première colonne du morceau suivant), vivant, en course propre —, ou jusqu'à l'arrivée pour le dernier. Rend les commandes et
 * le pas où commence chaque morceau, ou la raison de l'échec.
 */
export function chainSolutions(asm: Assembled): { inputs: number[]; starts: number[]; final: AttemptState } | string {
  const zoned = new Set(asm.slow.map((r) => r.piece));
  const level = asm.level;
  const step: Step = (s, bits) => stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
  const inputs: number[] = [];
  const starts: number[] = [];
  let s: AttemptState = initialAttempt(level);
  for (let k = 0; k < asm.pieces.length; k++) {
    const piece = asm.pieces[k]!;
    const sol = moduleSolutions(piece.id, piece.variant, level.minHold === 0)?.[piece.entry];
    if (!sol) return `${piece.id}:${piece.variant} sans solution`;
    const commands = fromRuns(decodeReplay(sol.code).runs);
    const last = k === asm.pieces.length - 1;
    // Lot 16 : la sortie est le bord droit du palier qui suit (avant la zone de bifurcation d'une portion dure).
    const exitCol = last ? -1 : asm.paliers[k + 1]!.col1 + 1;
    starts.push(inputs.length);
    // Lot 16 : une portion dure commence par la course sous la cage, droite tenue, jusqu'au bord de son palier bis.
    if (zoned.has(k)) {
      for (let n = 0; centerCol(s.player) < piece.col0; n++) {
        if (n > 2 * SLOW_ZONE_WIDTH * 12) return `${piece.id}:${piece.variant} : la zone n'est pas traversée`;
        s = step(s, INPUT_RIGHT);
        inputs.push(INPUT_RIGHT);
        if (s.status !== ATTEMPT_RUNNING || !isCleanRun(s.player)) return `${piece.id}:${piece.variant} : course sous la cage interrompue`;
      }
    }
    let done = false;
    // Selon la position d'entrée (dans un pas de course), la sortie peut venir quelques pas après la fin des commandes stockées : on
    // continue alors droite tenue, comme le test de raccord (`RACCORD_TAIL`).
    const end = commands.length + RACCORD_TAIL;
    for (let t = k === 0 ? 0 : sol.entryTick; t < end && !done; t++) {
      const bits = t < commands.length ? commands[t]! : INPUT_RIGHT;
      s = step(s, bits);
      inputs.push(bits);
      if (s.status === ATTEMPT_DEAD) return `${piece.id}:${piece.variant} meurt (morceau ${k + 1})`;
      if (s.status === ATTEMPT_FINISHED) {
        if (!last) return `${piece.id}:${piece.variant} touche l'arrivée (morceau ${k + 1})`;
        done = true;
      } else if (!last && centerCol(s.player) >= exitCol) {
        if (!isCleanRun(s.player)) return `${piece.id}:${piece.variant} sort hors de la course propre (morceau ${k + 1})`;
        done = true;
      }
    }
    if (!done) return `${piece.id}:${piece.variant} n'aboutit pas (morceau ${k + 1})`;
  }
  return { inputs, starts, final: s };
}

/** Ce qui suffit d'un morceau placé pour juger l'exigence : son exigence, son début et sa fin (pas). */
export interface PlacedExigence {
  exigence: number;
  start: number;
  end: number;
}

/** Exigence d'une suite de morceaux placés sur un temps total (pas). */
export function exigenceOfPieces(pieces: readonly PlacedExigence[], total: number): DailyExigence {
  let sum = 0;
  const acc = [
    [0, 0],
    [0, 0],
    [0, 0],
  ] as [number, number][];
  for (const p of pieces) {
    sum += p.exigence;
    const mid = idiv(p.start + p.end, 2);
    const third = mid * 3 < total ? 0 : mid * 3 < total * 2 ? 1 : 2;
    acc[third]![0] += p.exigence * (p.end - p.start);
    acc[third]![1] += p.end - p.start;
  }
  const mean = (a: [number, number]) => (a[1] === 0 ? 0 : idiv(a[0] * 10, a[1]));
  return { sum, rate: total > 0 ? idiv(sum * 10 * 60 * TICK_RATE, total) : 0, thirds: [mean(acc[0]!), mean(acc[1]!), mean(acc[2]!)] };
}

/**
 * Les règles du niveau du jour, vérifiées sur le niveau **après rejeu** (durées réelles) : rend la liste de ce qui ne va pas (vide : valide).
 * Les tests du lot 5 l'appliquent à chaque date.
 */
/**
 * Lot JCG6 : les règles que l'on juge. `jour` (défaut) : celles du niveau du jour, **inchangées** ; `campagne` : seules les règles de **construction** (hauteur, doublons, élan, course à vide, mécanique
 * du thème, géométrie des éléments) — ni la fenêtre de durée (un niveau de la campagne va de 15 à 40 s), ni le nombre de morceaux, ni les quotas (mural, scie, respiration, pointe, enchaînement long),
 * ni la part de la mécanique, ni la pente d'exigence : l'outil de choix (`campagne:choisir`) les compose lui-même.
 */
export type ReglesNiveau = "jour" | "campagne";

export function dailyProblems(d: Pick<DailyLevel, "pieces" | "authorTicks" | "level" | "exigence" | "palierTicks" | "longestRun"> & { theme?: JumpThemeName }, regles: ReglesNiveau = "jour"): string[] {
  const out: string[] = [];
  const { pieces, authorTicks: total } = d;
  const jour = regles === "jour";
  if (jour && (total < AUTHOR_MIN_TICKS || total > AUTHOR_MAX_TICKS)) out.push(`temps de l'auteur ${total} pas hors de [${AUTHOR_MIN_TICKS}, ${AUTHOR_MAX_TICKS}]`);
  if (jour && (pieces.length < MIN_PIECES || pieces.length > MAX_PIECES)) out.push(`${pieces.length} morceaux (de ${MIN_PIECES} à ${MAX_PIECES})`);
  if (d.level.height > maxDailyHeight(d.level.simVersion)) out.push(`hauteur ${d.level.height} (au plus ${maxDailyHeight(d.level.simVersion)})`);
  if (new Set(pieces.map((p) => p.id)).size !== pieces.length) out.push("morceau en double");
  if (new Set(pieces.map((p) => p.family)).size !== pieces.length) out.push("famille en double");
  const longs = pieces.filter((p) => p.long).length;
  if (jour && (longs < MIN_LONG || longs > MAX_LONG)) out.push(`${longs} enchaînements longs (de ${MIN_LONG} à ${MAX_LONG})`);
  if (d.longestRun > LONGEST_RUN_MAX) out.push(`course au sol sans saut de ${d.longestRun} pas (au plus ${LONGEST_RUN_MAX})`);
  if (jour && !pieces.some((p) => p.tags.includes("mural"))) out.push("aucun morceau mural");
  if (jour && !pieces.some((p) => p.tags.includes("scie"))) out.push("aucun morceau scie");
  let run = 0;
  for (const p of pieces) {
    run = p.tags.includes("precision") ? run + 1 : 0;
    if (run > MAX_PRECISION_RUN) out.push(`plus de ${MAX_PRECISION_RUN} morceaux precision d'affilée`);
  }
  const rest = pieces.filter((p) => p.tags.includes("respiration"));
  if (jour && rest.length !== 1) out.push(`${rest.length} morceaux respiration (un seul, au milieu)`);
  if (jour)
    for (const p of rest) {
      const mid = per(p.start + p.end, 2 * total);
      if (mid < RESPIRATION_FROM || mid > RESPIRATION_TO) out.push(`respiration à ${mid} ‰ (entre ${RESPIRATION_FROM} et ${RESPIRATION_TO})`);
    }
  if (pieces[0]?.entry !== "arret" || pieces.slice(1).some((p) => p.entry !== "elan")) out.push("entrées : le premier à l'arrêt, les autres en élan");
  if (jour && !pieces.some((p) => p.exigence >= EXIGENCE_PEAK)) out.push(`aucun morceau d'exigence ${EXIGENCE_PEAK} ou plus`);
  const e = d.exigence;
  if (jour && (e.rate < EXIGENCE_RATE_MIN || e.rate > EXIGENCE_RATE_MAX)) out.push(`exigence ${e.rate} hors de [${EXIGENCE_RATE_MIN}, ${EXIGENCE_RATE_MAX}]`);
  if (jour && e.thirds[2] < e.thirds[0]) out.push(`le dernier tiers (${e.thirds[2]}) est moins exigeant que le premier (${e.thirds[0]})`);
  if (jour && TENSION_RISES && e.thirds[2] < e.thirds[1]) out.push(`le dernier tiers (${e.thirds[2]}) est moins exigeant que le deuxième (${e.thirds[1]})`);
  // Lot 11 : le quota de signature d'un thème à mécanique, sur le temps réel de l'auteur. Lot 13 : seuls comptent les morceaux de **la**
  // mécanique du thème ; un morceau d'une autre mécanique est hors de son thème (le générateur n'en pose jamais : rien ne change pour les autres).
  if (d.theme !== undefined && pieces.some((p) => p.mechanic !== null && p.mechanic !== mechanicOf(d.theme!))) out.push("un morceau de mécanique hors de son thème");
  if (d.theme !== undefined && mechanicOf(d.theme) !== null && jour) {
    const mech = pieces.filter((p) => p.mechanic === mechanicOf(d.theme!));
    const t = mech.reduce((n, p) => n + (p.end - p.start), 0);
    if (mech.length < SIGNATURE_MIN_PIECES) out.push(`${mech.length} morceaux de la mécanique ${mechanicOf(d.theme)} (au moins ${SIGNATURE_MIN_PIECES})`);
    if (mech.some((p) => p.end - p.start < SIGNATURE_MIN_TICKS)) out.push("un morceau de la mécanique dure moins d'une seconde");
    if (t * 1000 < SIGNATURE_SHARE_MIN * total || t * 1000 > SIGNATURE_SHARE_MAX * total) out.push(`la mécanique prend ${per(t, total)} ‰ du temps (de ${SIGNATURE_SHARE_MIN} à ${SIGNATURE_SHARE_MAX})`);
  } else if (d.theme !== undefined && pieces.some((p) => p.mechanic !== null && (jour || mechanicOf(d.theme!) === null))) out.push("un morceau de mécanique hors de son thème");
  const idle = d.palierTicks.reduce((a, b) => a + b, 0);
  if (idle * 1000 >= EMPTY_RUN_MAX * total) out.push(`course à vide sur les paliers ${per(idle, total)} ‰ (moins de ${EMPTY_RUN_MAX} ‰)`);
  // Lot 15 : une seule horloge, rien ne s'arrête à la mort : chaque point de reprise doit être sûr à toute phase.
  if (d.level.simVersion >= SINGLE_CLOCK_VERSION) out.push(...respawnProblems(d.level));
  // Lot 20 : les règles de trajet des plateformes mobiles (dégagement, jamais poussé, dans son morceau).
  out.push(...platformProblems(d.level));
  // Lot 22 : les règles des presses (sol plein, place pour attendre, ni tapis ni vent qui pousse dessous, rien dans sa course, pas de point de passage dessous).
  out.push(...presseProblems(d.level));
  // Lot 23 : les règles des champignons (posés sur du plein, ni départ ni point de passage dans leur section ; la trajectoire des 0,3 premières secondes de chaque morceau).
  out.push(...mushroomProblems(d.level));
  if (d.level.mushrooms.length > 0) for (const p of pieces) out.push(...mushroomPieceProblems(p.id, p.variant, d.level.minHold === 0));
  // Lot 24 : les règles des stalactites (zone dans le morceau et loin des paliers, un bloc plein pour la briser ; la course franche de chaque morceau).
  out.push(...stalactiteProblems(d.level));
  if (d.level.stalactites.length > 0) for (const p of pieces) out.push(...stalactitePieceProblems(p.id, p.variant, d.level.minHold === 0));
  // Lot 25 : les règles des lasers (dans leur morceau, rien d'autre dans leur course, pas de point de passage, une place sûre pour attendre, une barre qui ne coince pas).
  out.push(...laserProblems(d.level));
  // Lot JC1 : les règles des canons et des patrouilleurs (dans leur morceau, rien d'autre dans leur course, pas de point de passage dessus).
  out.push(...cannonProblems(d.level));
  // Lot 26 : les règles des ponts (dans leur morceau, pas de point de passage dessus, un interrupteur sûr, un pont droit court ; la poursuite franche de chaque morceau).
  out.push(...bridgeProblems(d.level));
  if (d.level.bridges.length > 0) for (const p of pieces) out.push(...bridgePieceProblems(p.id, p.variant, d.level.minHold === 0));
  // Lot 27 (g21, niveaux en version 11) : le vent souffle en continu — aucune zone en rafales.
  if (d.level.simVersion >= RESTART_VERSION && d.level.winds.some((w) => w.gust !== null)) out.push("une zone de vent en rafales (g21 : le vent souffle en continu)");
  // Lot 28 (g22, niveaux en version 12) : les blocs alternés ne sont posés que dans le néon (aucun morceau ni mutateur ne les met ailleurs).
  if (d.level.simVersion >= ALT_KEPT_VERSION && d.theme !== undefined && d.theme !== "neon" && d.level.alts.length > 0) out.push(`des blocs alternés dans un niveau ${d.theme} (le néon seulement)`);
  // Lot 26 : l'équilibre des mécaniques de chaque thème (niveaux en version 10).
  if (d.theme !== undefined && d.level.simVersion >= BRIDGE_VERSION && mechanicOf(d.theme) !== null) {
    const els = pieces.filter((p) => isElementPiece(p.tags, d.theme!)).length;
    if (els > ELEMENT_MAX_PIECES) out.push(`${els} morceaux à ${ELEMENT_TAG[d.theme]} (au plus ${ELEMENT_MAX_PIECES})`);
    if (jour && !pieces.some((p) => isOriginPiece(p, d.theme!))) out.push("aucun morceau de la mécanique d'origine sans l'élément du thème");
  }
  return out;
}

/** Lot 15 : rangées libres au-dessus du sol d'un point de reprise qui doivent rester sûres (la hauteur libre minimale d'un palier). */
export const RESPAWN_ZONE_ROWS = 4;

/**
 * Lot 15 — **la zone d'un point de reprise est sûre à toute phase** (niveau en version 4 : les dangers ne s'arrêtent jamais) : pour le départ
 * `S` et chaque point de passage `C`, la boîte du palier (`PALIER_LENGTH` colonnes depuis le point, `RESPAWN_ZONE_ROWS` rangées au-dessus du
 * sol) n'est touchée par **aucune scie à aucun pas de son cycle**, ne contient ni pic, ni bloc, ni zone de vent, et le sol dessous est plein
 * et immobile (ni friable, ni clignotant, ni alterné). Rend ce qui ne va pas (vide : sûr).
 */
export function respawnProblems(level: Level): string[] {
  const out: string[] = [];
  const T = UNITS_PER_TILE;
  for (const [name, cell] of [["départ", level.start] as const, ...level.checkpoints.map((c, i) => [`point ${i + 1}`, c] as const)]) {
    const r0 = cell.row - RESPAWN_ZONE_ROWS + 1;
    const c1 = cell.col + PALIER_LENGTH - 1;
    const box: Box = { x: cell.col * T, y: r0 * T, w: PALIER_LENGTH * T, h: RESPAWN_ZONE_ROWS * T };
    for (let c = cell.col; c <= c1; c++) {
      for (let r = r0; r <= cell.row; r++) {
        if (level.tiles[r * level.width + c] !== TILE_EMPTY) out.push(`${name} : la case ${c},${r} n'est pas vide`);
      }
      const ground = level.tiles[(cell.row + 1) * level.width + c];
      if (ground !== TILE_SOLID) out.push(`${name} : le sol en ${c},${cell.row + 1} n'est pas un bloc immobile`);
    }
    if (level.winds.some((w) => w.c0 <= c1 && cell.col <= w.c1 && w.r0 <= cell.row && r0 <= w.r1)) out.push(`${name} : une zone de vent couvre le point`);
    // Lot 23 : ni un champignon (un personnage qui reprend ne rebondit jamais).
    for (const m of level.mushrooms) {
      if (boxesOverlapUnits(box, mushroomPad(m))) out.push(`${name} : le champignon (${m.col},${m.row}) touche le palier`);
    }
    for (const saw of level.saws) {
      // (Optimisation du lot 25 : une scie dont tout le trajet est loin de la boîte ne peut pas y passer, à aucun pas : même verdict, sans parcourir son cycle.)
      const reach = sawReach(saw);
      if (!boxesOverlapUnits(box, { x: reach.x0, y: reach.y0, w: reach.x1 - reach.x0, h: reach.y1 - reach.y0 })) continue;
      const steps = saw.cycle === 0 ? 1 : saw.cycle;
      for (let t = 0; t < steps; t++) {
        const at = sawCenter(saw, t);
        if (circleHitsBox(at.x, at.y, saw.radius, box)) {
          out.push(`${name} : la scie ${saw.id} y passe (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    // Lot 20 : ni une plateforme mobile, à aucun pas de son cycle (elle ne porte, ne cache ni ne pousse personne à la reprise).
    for (const plat of level.platforms) {
      // (Optimisation du lot 25 : même principe, avec le rectangle que balaie la plateforme.)
      const px0 = Math.min(plat.a.col, plat.b.col) * UNITS_PER_TILE;
      const py0 = Math.min(plat.a.row, plat.b.row) * UNITS_PER_TILE;
      if (!boxesOverlapUnits(box, { x: px0, y: py0, w: (Math.abs(plat.b.col - plat.a.col) + plat.width) * UNITS_PER_TILE, h: (Math.abs(plat.b.row - plat.a.row) + 1) * UNITS_PER_TILE })) continue;
      for (let t = 0; t < plat.cycle; t++) {
        const at = platformPos(plat, t);
        if (boxesOverlapUnits(box, { x: at.x, y: at.y, w: plat.width * UNITS_PER_TILE, h: UNITS_PER_TILE })) {
          out.push(`${name} : la plateforme ${plat.id} y passe (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    // Lot 22 : ni une presse, à aucun pas de son cycle (le point reste sûr à toute phase : la presse n'y passe jamais).
    for (const press of level.presses) {
      if (!boxesOverlapUnits(box, { x: press.col * UNITS_PER_TILE, y: press.row * UNITS_PER_TILE, w: press.width * UNITS_PER_TILE, h: (press.travel + PRESS_HEIGHT_TILES) * UNITS_PER_TILE })) continue;
      for (let t = 0; t < press.cycle; t++) {
        if (boxesOverlapUnits(box, pressBox(press, t))) {
          out.push(`${name} : la presse ${press.id} y passe (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    // Lot JC1 : ni la ligne de tir d'un canon (un boulet passe à toute phase) ni la patrouille d'un ennemi (à aucun pas de son aller-retour) : le point reste sûr à toute phase.
    for (const cannon of level.cannons) {
      if (boxesOverlapUnits(box, cannonLane(cannon))) out.push(`${name} : le canon ${cannon.id} y tire`);
    }
    // Lot JC2 : ni la trajectoire d'une statue ni la course d'un tourbillon.
    for (const statue of level.statues) {
      if (boxesOverlapUnits(box, statue.lane)) out.push(`${name} : la statue ${statue.id} y crache`);
    }
    for (const w of level.whirls) {
      if (boxesOverlapUnits(box, { x: w.c0 * UNITS_PER_TILE, y: w.r0 * UNITS_PER_TILE, w: (w.c1 - w.c0 + 1) * UNITS_PER_TILE, h: (w.r1 - w.r0 + 1) * UNITS_PER_TILE })) out.push(`${name} : le tourbillon ${w.id} y passe`);
    }
    // Lot JM3 : ni la course d'un rocher.
    for (const b of level.boulders) {
      if (boxesOverlapUnits(box, b.lane)) out.push(`${name} : le rocher ${b.id} y roule`);
    }
    for (const enemy of level.patrollers) {
      for (let t = 0; t < enemy.cycle; t++) {
        if (boxesOverlapUnits(box, enemyBox(enemy, t))) {
          out.push(`${name} : le patrouilleur ${enemy.id} y passe (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    // Lot 25 : ni un rayon, à aucun pas (un laser fixe, allumé ou non ; une barre coulissante, sur tout son cycle) : le point reste sûr à toute phase.
    for (const laser of level.lasers) {
      if (boxesOverlapUnits(box, laserBox(laser))) out.push(`${name} : le laser ${laser.id} y passe`);
    }
    for (const bar of level.laserBars) {
      const c = barCourse(bar);
      if (!boxesOverlapUnits(box, { x: c.c0 * UNITS_PER_TILE, y: c.r0 * UNITS_PER_TILE, w: (c.c1 - c.c0 + 1) * UNITS_PER_TILE, h: (c.r1 - c.r0 + 1) * UNITS_PER_TILE })) continue;
      for (let t = 0; t < bar.cycle; t++) {
        if (boxesOverlapUnits(box, laserBarBox(bar, t))) {
          out.push(`${name} : la barre ${bar.id} y passe (pas ${t} de son cycle)`);
          break;
        }
      }
    }
  }
  return out;
}

/** Deux boîtes [x, x + w) × [y, y + h) se chevauchent-elles ? */
const boxesOverlapUnits = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Lot 15 : la phase de chaque section du niveau v4, d'après le pas où la preuve (en v3) y est entrée (`entries`, −1 : jamais) : `−entrée`
 * modulo la période de la section, pour que ses éléments tournent sur l'horloge unique exactement comme la preuve les rencontrait.
 */
export function phasesFromEntries(level: Level, entries: readonly number[]): number[] {
  return level.sections.map((_, i) => {
    const period = sectionPeriod(level, i);
    const e = entries[i]!;
    return period === 0 || e < 0 ? 0 : cycleMod(-e, period);
  });
}

/**
 * Course à vide sur les paliers de raccord (`paliers` sans le premier ni le dernier) : pour chacun, les pas où, après le pas joué, le
 * personnage est au sol, le bouton de saut relâché dans la commande de ce pas, et son centre au-dessus des colonnes du palier. Rejoue les
 * commandes depuis le départ (jusqu'à l'arrivée ou une mort).
 */
export function palierTicksOf(level: Level, paliers: readonly Palier[], inputs: readonly number[]): number[] {
  const joints = paliers.slice(1, -1);
  const out = joints.map(() => 0);
  let s = initialAttempt(level);
  for (const bits of inputs) {
    s = stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
    if (s.status === ATTEMPT_DEAD) break;
    if (s.player.ground === 1 && (bits & INPUT_JUMP) === 0) {
      const col = centerCol(s.player);
      for (let k = 0; k < joints.length; k++) if (col >= joints[k]!.col0 && col <= joints[k]!.col1) out[k]!++;
    }
    if (s.status === ATTEMPT_FINISHED) break;
  }
  return out;
}

/**
 * Plus longue course au sol sans saut (lot 7) : le plus grand nombre de pas consécutifs où, après le pas joué, le personnage est au sol et le
 * bouton de saut relâché dans la commande de ce pas (la même mesure que `tools/vide.ts`). Rejoue les commandes depuis le départ.
 */
export function longestRunOf(level: Level, inputs: readonly number[]): number {
  let s = initialAttempt(level);
  let run = 0;
  let best = 0;
  for (const bits of inputs) {
    s = stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
    if (s.status === ATTEMPT_DEAD) break;
    run = s.player.ground === 1 && (bits & INPUT_JUMP) === 0 ? run + 1 : 0;
    if (run > best) best = run;
    if (s.status === ATTEMPT_FINISHED) break;
  }
  return best;
}

/**
 * Lot 19 : `palierTicksOf` et `longestRunOf` en un seul rejeu (mêmes résultats, au pas près : le générateur passe deux fois moins de temps à
 * les mesurer).
 */
export function runStatsOf(level: Level, paliers: readonly Palier[], inputs: readonly number[], states?: AttemptState[]): { palierTicks: number[]; longestRun: number } {
  const joints = paliers.slice(1, -1);
  const palierTicks = joints.map(() => 0);
  let s = initialAttempt(level);
  let run = 0;
  let longestRun = 0;
  for (const bits of inputs) {
    s = stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
    states?.push(s);
    if (s.status === ATTEMPT_DEAD) break;
    const quiet = s.player.ground === 1 && (bits & INPUT_JUMP) === 0;
    if (quiet) {
      const col = centerCol(s.player);
      for (let k = 0; k < joints.length; k++) if (col >= joints[k]!.col0 && col <= joints[k]!.col1) palierTicks[k]!++;
    }
    run = quiet ? run + 1 : 0;
    if (run > longestRun) longestRun = run;
    if (s.status === ATTEMPT_FINISHED) break;
  }
  return { palierTicks, longestRun };
}

/**
 * Lot 19 (v4) : les règles d'exigence de `dailyProblems` (fenêtre de l'exigence par minute, dernier tiers au moins aussi exigeant que les deux
 * autres, respiration au milieu) **sur la composition estimée** (durées des solutions mises bout à bout, `ticksOf`) : un tirage qui ne les tient
 * pas est refusé sans rejeu. C'était le premier motif de refus après rejeu (mesuré) ; le rejeu les vérifie de nouveau sur le temps réel.
 */
function estimateProblem(picks: readonly Slot[]): string | null {
  let t = 0;
  const placed = picks.map((p) => {
    const start = t;
    t += ticksOf(p);
    return { exigence: p.choice.exigence, start, end: t, rest: has(p.choice, "respiration") };
  });
  const e = exigenceOfPieces(placed, t);
  if (e.rate < EXIGENCE_RATE_MIN || e.rate > EXIGENCE_RATE_MAX) return `exigence estimée ${e.rate} hors de [${EXIGENCE_RATE_MIN}, ${EXIGENCE_RATE_MAX}]`;
  if (e.thirds[2] < e.thirds[0] || (TENSION_RISES && e.thirds[2] < e.thirds[1])) return `tension estimée : dernier tiers ${e.thirds[2]} (${e.thirds[0]}, ${e.thirds[1]})`;
  for (const p of placed) {
    const mid = per(p.start + p.end, 2 * t);
    if (p.rest && (mid < RESPIRATION_FROM || mid > RESPIRATION_TO)) return `respiration estimée à ${mid} ‰`;
  }
  return null;
}

/**
 * Lot 19 : le score **estimé** d'une composition (sans rejeu) : celui de `scoreOf` sur la somme des durées de ses solutions (`ticksOf`) et
 * l'exigence ramenée à cette durée.
 */
function estimateScore(picks: readonly Slot[]): number {
  const ticks = picks.reduce((n, p) => n + ticksOf(p), 0);
  const sum = picks.reduce((n, p) => n + p.choice.exigence, 0);
  return scoreOf(ticks, ticks > 0 ? idiv(sum * 10 * 60 * TICK_RATE, ticks) : 0);
}

/** Score d'un tirage valide : écart au centre de la durée et de l'exigence, en pour mille de chacun (plus petit = meilleur). */
function scoreOf(ticks: number, rate: number): number {
  return per(Math.abs(ticks - AUTHOR_TARGET_TICKS), AUTHOR_TARGET_TICKS) + per(Math.abs(rate - EXIGENCE_RATE_CENTER), EXIGENCE_RATE_CENTER);
}

type Built = Omit<DailyLevel, "attempts" | "chosen" | "fallback" | "day" | "date" | "number" | "theme" | "forcedTheme" | "mecanique" | "formes">;

/**
 * Assemble, enchaîne les solutions, **rejoue** et vérifie les règles. Lot 15 : en version 4, le niveau passe à l'horloge unique (phases tirées
 * des entrées de la preuve dans chaque section) et la même preuve y est rejouée : même temps, sans mort. Lot 16 : en version 4, chaque
 * portion dure reçoit sa voie lente ; si l'une ne coûte pas assez, sa cage monte de `SLOW_STEP_ROWS` rangées et tout est refait.
 */
function prove(picks: readonly { id: string; variant: number }[], id: string, theme: JumpThemeName, simVersion: number, regles: ReglesNiveau = "jour"): { built: Built; problems: string[] } | string {
  const extras = picks.map(() => 0);
  for (;;) {
    const r = proveOnce(picks, id, theme, simVersion, extras, regles);
    if (typeof r === "string" || r.cheap.length === 0) return typeof r === "string" ? r : { built: r.built, problems: r.problems };
    for (const k of r.cheap) {
      if (extras[k]! >= SLOW_MAX_EXTRA) return `voie lente du morceau ${k + 1} : coût minimal impossible à tenir`;
      extras[k]!++;
    }
  }
}

/** Lot 25 : un seul rejeu de la preuve sur le niveau à une seule horloge : ses états, ses statistiques de course (`runStatsOf`) et son temps. */
interface ProofPlay {
  states: AttemptState[];
  palierTicks: number[];
  longestRun: number;
  time: number;
}

/**
 * Joue les commandes de la preuve une fois et rend ce que `replayAttempt` (finie, sans mort, au temps `expected`) et `runStatsOf` rendaient séparément, ou `null` si le cas
 * n'est pas l'ordinaire : une mort, l'arrivée avant le dernier pas ou pas du tout, un autre temps. L'appelant rejoue alors comme avant, avec les mêmes messages.
 */
function playProof(level: Level, paliers: readonly Palier[], inputs: readonly number[], expected: number): ProofPlay | null {
  const joints = paliers.slice(1, -1);
  const palierTicks = joints.map(() => 0);
  const states: AttemptState[] = [];
  let s = initialAttempt(level);
  let run = 0;
  let longestRun = 0;
  for (let i = 0; i < inputs.length; i++) {
    const bits = inputs[i]!;
    s = stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
    states.push(s);
    if (s.status === ATTEMPT_DEAD) return null;
    const quiet = s.player.ground === 1 && (bits & INPUT_JUMP) === 0;
    if (quiet) {
      const col = centerCol(s.player);
      for (let k = 0; k < joints.length; k++) if (col >= joints[k]!.col0 && col <= joints[k]!.col1) palierTicks[k]!++;
    }
    run = quiet ? run + 1 : 0;
    if (run > longestRun) longestRun = run;
    if (s.status === ATTEMPT_FINISHED) {
      if (i !== inputs.length - 1 || s.time !== expected) return null;
      break;
    }
  }
  if (s.status !== ATTEMPT_FINISHED) return null;
  return { states, palierTicks, longestRun, time: s.time };
}

/**
 * Lot 32 (version 14) : **la parité des alternés à l'entrée de chaque morceau qui en a**, estimée sans rien assembler. Plus de remise à A au point de passage : la preuve de l'auteur arrive à un morceau
 * à alternés dans l'état où les sauts d'avant l'ont laissé, et ses solutions partent de A. Chaque saut qui part inverse la parité ; on compte les appuis de saut de la solution de chaque morceau
 * (fronts montants entre son entrée et sa sortie). Estimation seulement (un appui en l'air ne fait pas partir de saut) : elle écarte les tirages perdus d'avance avant de les assembler ; la chaîne
 * des solutions, qui joue le niveau, reste le juge. Rend le numéro (1-based) du premier morceau à alternés qui entre en B, ou 0.
 */
const FLIPS_CACHE = new Map<string, number>();
const ALT_PIECE_CACHE = new Map<string, boolean>();
function solutionJumps(pieceId: string, variant: number, entry: ModuleEntry): number {
  const key = `${pieceId}:${variant}:${entry}`;
  let n = FLIPS_CACHE.get(key);
  if (n === undefined) {
    const sol = moduleSolutions(pieceId, variant, false)?.[entry];
    n = 0;
    if (sol) {
      const bits = fromRuns(decodeReplay(sol.code).runs);
      for (let t = sol.entryTick; t <= sol.exitTick && t < bits.length; t++) if ((bits[t]! & INPUT_JUMP) !== 0 && (t === 0 || (bits[t - 1]! & INPUT_JUMP) === 0)) n++;
    }
    FLIPS_CACHE.set(key, n);
  }
  return n;
}
function hasAlts(pieceId: string, variant: number): boolean {
  const key = `${pieceId}:${variant}`;
  let v = ALT_PIECE_CACHE.get(key);
  if (v === undefined) {
    v = buildModule(pieceId, variant).level.alts.length > 0;
    ALT_PIECE_CACHE.set(key, v);
  }
  return v;
}
function oddAltEntry(picks: readonly { id: string; variant: number }[]): number {
  let parity = 0;
  for (let k = 0; k < picks.length; k++) {
    const p = picks[k]!;
    if (parity === 1 && hasAlts(p.id, p.variant)) return k + 1;
    parity = (parity + solutionJumps(p.id, p.variant, k === 0 ? "arret" : "elan")) % 2;
  }
  return 0;
}

function proveOnce(picks: readonly { id: string; variant: number }[], id: string, theme: JumpThemeName, simVersion: number, extras: readonly number[], regles: ReglesNiveau = "jour"): { built: Built; problems: string[]; cheap: number[] } | string {
  if (simVersion >= CHECKPOINT_ZONE_VERSION) {
    const odd = oddAltEntry(picks);
    if (odd > 0) return `alternés : le morceau ${odd} entre en B (parité des sauts d'avant, sans remise à A au point de passage)`;
  }
  let asm: Assembled;
  try {
    asm = assemble(picks, { slow: simVersion >= SINGLE_CLOCK_VERSION, extras, simVersion });
  } catch (e) {
    return `assemblage : ${(e as Error).message}`;
  }
  // Lot 32 (version 14) : la géométrie des points de passage se juge avant la preuve (elle ne dépend que de l'assemblage) : un tirage dont la descente d'une voie lente donne sur un morceau voisin, ou
  // dont un palier a un autre accès que la portion et sa voie lente, est refusé tout de suite.
  if (simVersion >= CHECKPOINT_ZONE_VERSION) {
    const unsealed = asm.slow.filter((r) => !r.sealed).map((r) => `voie lente du morceau ${r.piece + 1} : la descente donne sur un morceau voisin`);
    if (unsealed.length > 0) return unsealed.join(" ; ");
    // Les cases d'abord (peu coûteux) ; les scies qui touchent la voie, qui parcourent tout leur cycle, sont jugées avec le reste des règles.
    const geometry = [...slowShortcutProblems(asm, true, false), ...checkpointShortcutProblems(asm)];
    if (geometry.length > 0) return `${geometry.join(" ; ")}`;
  }
  // Lot 32 (version 14) : plus de remise des alternés à A au point de passage — la chaîne des solutions (assemblée en version 3) joue déjà cette règle : un morceau à alternés qui n'arrive pas à A est refusé ici.
  if (simVersion >= CHECKPOINT_ZONE_VERSION) asm = { ...asm, level: { ...asm.level, altKeep: true } };
  const single = simVersion >= SINGLE_CLOCK_VERSION;
  // Lot 19 (v4) : un niveau trop haut est refusé avant tout rejeu (la règle de `dailyProblems`, vérifiée plus tôt).
  if (single && asm.level.height > maxDailyHeight(simVersion)) return `hauteur ${asm.level.height} (au plus ${maxDailyHeight(simVersion)})`;
  const chain = chainSolutions(asm);
  if (typeof chain === "string") return chain;
  const start = { checkpoint: -1, held: 0, time: 0, sections: [], elan: 0 };
  let replay: JumpReplay = { simVersion: SECTION_CLOCK_VERSION, levelId: id, start, runs: toRuns(chain.inputs) };
  // La preuve : le rejeu, rien d'autre. Lot 19 (v4) : la preuve est le rejeu v4 ci-dessous ; l'état v3 d'où l'on tire les phases est celui de la
  // chaîne, qui vient de jouer exactement ces commandes depuis le départ (le rejeu v3 le referait au pas près ; la référence v3 le garde).
  let fast: ProofPlay | null = null;
  let result = single ? { finished: chain.final.status === ATTEMPT_FINISHED, deaths: [] as unknown[], time: chain.final.time, final: chain.final } : replayAttempt(asm.level, replay, id);
  if (!result.finished) return "le rejeu n'arrive pas";
  if (result.deaths.length > 0) return `le rejeu meurt ${result.deaths.length} fois`;
  if (single) {
    const v3Time = result.time;
    let ascii: string;
    try {
      ascii = withSingleClock(asm.ascii, phasesFromEntries(asm.level, result.final.sections), simVersion >= LAYOUT_VERSION ? LAYOUT_VERSION : simVersion >= HAZARD_VERSION ? HAZARD_VERSION : simVersion >= GRAVITY_VERSION ? GRAVITY_VERSION : simVersion >= MOBILE_VERSION ? MOBILE_VERSION : simVersion >= DESERT_VERSION ? DESERT_VERSION : simVersion >= CANNON_VERSION ? CANNON_VERSION : simVersion >= CHECKPOINT_ZONE_VERSION ? CHECKPOINT_ZONE_VERSION : simVersion >= MIN_HOLD_VERSION ? MIN_HOLD_VERSION : simVersion >= ALT_KEPT_VERSION ? ALT_KEPT_VERSION : simVersion >= RESTART_VERSION ? RESTART_VERSION : simVersion >= BRIDGE_VERSION ? BRIDGE_VERSION : simVersion >= LASER_VERSION ? LASER_VERSION : simVersion >= STALACTITE_VERSION ? STALACTITE_VERSION : simVersion >= MUSHROOM_VERSION ? MUSHROOM_VERSION : simVersion >= PRESS_VERSION ? PRESS_VERSION : simVersion >= PLATFORM_VERSION ? PLATFORM_VERSION : SINGLE_CLOCK_VERSION);
      asm = { ...asm, ascii, level: parseLevel(ascii) };
    } catch (e) {
      return `horloge unique : ${(e as Error).message}`;
    }
    replay = { ...replay, simVersion: asm.level.simVersion };
    // Lot 25 (optimisation, mêmes résultats) : la preuve v4 et les statistiques de course jouent les mêmes commandes sur le même niveau : un seul rejeu les donne
    // toutes deux. Il ne sert que dans le cas ordinaire (aucune mort, l'arrivée au tout dernier pas, au temps de la preuve v3) ; sinon on rejoue comme avant (messages inchangés).
    fast = playProof(asm.level, asm.paliers, chain.inputs, v3Time);
    if (!fast) {
      result = replayAttempt(asm.level, replay, id);
      if (!result.finished || result.deaths.length > 0 || result.time !== v3Time) return "horloge unique : la preuve ne passe plus sans attendre";
    }
  }
  const total = fast ? fast.time : result.time;
  // Lot 19 : les états du rejeu de la preuve, gardés pour la voie lente (un seul rejeu de plus pour la course au sol et les voies lentes).
  const states: AttemptState[] = fast ? fast.states : [];
  const pieces = asm.pieces.map((p, k) => ({ ...p, start: chain.starts[k]!, end: k + 1 < asm.pieces.length ? chain.starts[k + 1]! : total }));
  const base: Built = {
    id,
    level: asm.level,
    ascii: asm.ascii,
    hash: textHash(asm.ascii),
    pieces,
    paliers: asm.paliers,
    ...(fast ? { palierTicks: fast.palierTicks, longestRun: fast.longestRun } : runStatsOf(asm.level, asm.paliers, chain.inputs, states)),
    replay,
    code: encodeReplay(replay),
    authorTicks: total,
    medals: jumpMedalsFor(total, simVersion),
    exigence: exigenceOfPieces(pieces, total),
    slowRoutes: [],
    slowTicks: total,
  };
  // Un tirage que les règles refusent déjà n'a pas besoin de ses voies lentes (elles ne changent aucune de ces règles) : on s'arrête là.
  const early = dailyProblems({ ...base, theme }, regles);
  if (early.length > 0) return { built: base, problems: early, cheap: [] };
  // Lot 32 (version 14) : la reprise sur le point de passage de chaque morceau se juge avant les voies lentes (un rejeu de sa solution « arrêt » par morceau : moins cher qu'un script de voie lente).
  if (simVersion >= CHECKPOINT_ZONE_VERSION) {
    const respawn = slowRespawnProblems(asm, pieces);
    if (respawn.length > 0) return { built: base, problems: respawn, cheap: [] };
  }
  // Lot 16 : les voies lentes, mesurées contre la preuve.
  const slow = slowRoutesOf(asm, chain.inputs, id, total, states);
  if (typeof slow === "string") return slow;
  const cheap = slow.filter((r) => r.slowTicks < r.fastTicks + slowCostMin(r.fastTicks)).map((r) => r.piece);
  const slowTicks = total + slow.reduce((n, r) => n + r.slowTicks - r.fastTicks, 0);
  const built: Built = { ...base, medals: medalsWithSlow(total, slow, simVersion), slowRoutes: slow, slowTicks };
  const problems = [...early];
  problems.push(...slowShortcutProblems(asm));
  if (simVersion < CHECKPOINT_ZONE_VERSION) problems.push(...slowRespawnProblems(asm, pieces));
  // Lot 32 (version 14) : aucun raccourci par point de passage.
  if (asm.level.simVersion >= CHECKPOINT_ZONE_VERSION) {
    // Déjà jugé plus haut pour un tirage ordinaire ; `dailyProblems`-like : la même règle sur le niveau final (garde-fou, même résultat).
    for (const r of asm.slow) if (!r.sealed) problems.push(`voie lente du morceau ${r.piece + 1} : la descente donne sur un morceau voisin`);
    problems.push(...checkpointShortcutProblems(asm));
  }
  return { built, problems, cheap };
}

/**
 * Lot 16 : la voie lente de chaque portion dure, jouée par son script (`slowScript`) dans le niveau final à partir de l'état de la preuve au
 * pas où son centre entre sur le palier d'entrée ; la portion rapide va de ce pas à la sortie canonique du palier suivant (ou à l'arrivée).
 */
function slowRoutesOf(asm: Assembled, inputs: readonly number[], id: string, total: number, known: readonly AttemptState[] = []): SlowRoute[] | string {
  if (asm.slow.length === 0) return [];
  const level = asm.level;
  // Les pas où la preuve entre sur chaque palier (centre dans ses colonnes) et où elle passe son bord droit.
  const enter = asm.paliers.map(() => -1);
  const leave = asm.paliers.map(() => -1);
  // Lot 19 : les états déjà joués par `runStatsOf` (la même preuve sur le même niveau), sinon on les rejoue.
  const states: AttemptState[] = known.length === inputs.length ? [...known] : [];
  let s = initialAttempt(level);
  for (let t = 0; t < inputs.length; t++) {
    if (states.length === inputs.length) s = states[t]!;
    else {
      s = stepAttempt(s, inputs[t]!, level, DEFAULT_JUMP_PARAMS);
      states.push(s);
    }
    const col = centerCol(s.player);
    asm.paliers.forEach((p, k) => {
      if (enter[k]! < 0 && col >= p.col0) enter[k] = t + 1;
      if (leave[k]! < 0 && col > p.col1) leave[k] = t + 1;
    });
  }
  const out: SlowRoute[] = [];
  for (const r of asm.slow) {
    const k = r.piece;
    const last = k === asm.pieces.length - 1;
    const fork = enter[k]!;
    const end = last ? total : leave[k + 1]!;
    if (fork < 1 || end < 0) return `voie lente du morceau ${k + 1} : la preuve ne passe pas ses paliers`;
    const palierOut = asm.paliers[k + 1]!;
    // Lot 32 : une descente murée à gauche (la fin du morceau fuit) se prend par la colonne de droite.
    const descentCol = r.walls.some((w) => w.col === palierOut.col0) ? palierOut.col1 : palierOut.col0;
    const script = slowScript(level, states[fork - 1]!, { zone: r.zone, entryRow: r.entryRow, galleryRow: r.galleryRow, palierOut, descentCol }, last);
    if (typeof script === "string") return `morceau ${k + 1} : ${script}`;
    const all = [...inputs.slice(0, fork), ...script];
    const code = encodeReplay({ simVersion: level.simVersion, levelId: id, start: { checkpoint: -1, held: 0, time: 0, sections: [], elan: 0 }, runs: toRuns(all) });
    out.push({
      piece: k,
      zone: r.zone,
      entryRow: r.entryRow,
      galleryRow: r.galleryRow,
      extra: r.extra,
      palierIn: asm.paliers[k]!,
      palierOut,
      ledges: slowLedges(r.zone, r.entryRow, r.galleryRow),
      fork,
      fastTicks: end - fork,
      slowTicks: script.length,
      code,
    });
  }
  return out;
}

/**
 * Lot 19 — **une voie lente ne gêne pas la reprise d'un morceau voisin** : la géométrie d'une voie lente sort de son morceau — le mur gauche de
 * sa cage se dresse juste après le palier de sortie du morceau d'avant, et une descente murée (`walls`) au-dessus du palier de sortie de la
 * portion dure —, là où le morceau seul n'a que du vide. La preuve (solutions en élan) passe par construction ; une **reprise sur le point de
 * passage** joue la solution « arrêt » du morceau : elle doit en sortir au bord du palier, en course propre, à la phase où elle attend l'horloge
 * (la vérification que `daily.test.ts` fait sur 20 dates, posée en règle pour les morceaux voisins d'une voie lente : en g14, le 19/10/2026 —
 * `chute-pics` v0 suivi de `mur-seul` v2 — et le 02/11/2026 l'avaient cassée). Rend ce qui ne va pas.
 */
export function slowRespawnProblems(asm: Pick<Assembled, "level" | "slow" | "paliers">, pieces: readonly Pick<DailyPiece, "id" | "variant" | "col0" | "entryRow">[], every = asm.level.simVersion >= CHECKPOINT_ZONE_VERSION): string[] {
  const out: string[] = [];
  const lv = asm.level;
  const hard = new Set(asm.slow.map((r) => r.piece));
  const zoneOf = new Map(asm.slow.map((r) => [r.piece, r]));
  for (let k = 1; k < pieces.length - 1; k++) {
    // Lot 32 (version 14) : tous les morceaux — le palier est fermé à 6 rangées, une solution « arrêt » qui montait plus haut dans le puits ne se rejoue plus après une reprise.
    if (!every && !hard.has(k + 1) && !(zoneOf.get(k)?.walls.length ?? 0)) continue;
    const p = pieces[k]!;
    const sol = moduleSolutions(p.id, p.variant, lv.minHold === 0)?.arret;
    if (!sol) continue;
    const m = buildModule(p.id, p.variant);
    const own = fromRuns(decodeReplay(sol.code).runs);
    const e = replayAttempt(soloLevel(m, lv.minHold === 0), decodeReplay(sol.code)).final.sections[0] ?? 0;
    const period = sectionPeriod(lv, k);
    const time = 5000 + (period === 0 ? 0 : cycleMod(-e - (lv.sections[k]?.phase ?? 0) - 5000, period));
    let s = checkpointAttempt(lv, { ...initialAttempt(lv), checkpoint: k - 1, time });
    // Devant une portion dure, la reprise se joue depuis le palier « bis » de la zone (l'entrée du morceau seul).
    if (hard.has(k)) s = { ...s, player: { ...s.player, x: s.player.x + (p.col0 - PALIER_LENGTH - asm.paliers[k]!.col0) * UNITS_PER_TILE } };
    for (let t = 0; t < sol.exitTick && s.status === ATTEMPT_RUNNING; t++) s = stepAttempt(s, own[t]!, lv, DEFAULT_JUMP_PARAMS);
    if (s.status !== ATTEMPT_RUNNING || centerCol(s.player) !== asm.paliers[k + 1]!.col1 + 1 || !isCleanRun(s.player)) out.push(`morceau ${k + 1} : la reprise sur son point de passage n'en sort pas (palier fermé ou voie lente voisine)`);
  }
  return out;
}

/**
 * Lot 16 — **aucun raccourci** : chaque voie lente n'est reliée au reste du niveau que par son entrée (le puits du palier d'entrée, par
 * l'ouverture du mur gauche de la cage) et par sa descente (le puits du palier suivant) ; dans ce puits, au-dessus de la portée d'un saut depuis le sol
 * (`SLOW_REACH_ROWS`), le morceau suivant n'a aucune case libre contre la descente (on ne tombe pas dans le haut du morceau suivant). Aucune
 * scie ne touche une case de la voie, à aucun pas de son cycle. Rend ce qui ne va pas.
 */
export function slowShortcutProblems(asm: Pick<Assembled, "level" | "slow" | "paliers" | "pieces">, closedWells = asm.level.simVersion >= CHECKPOINT_ZONE_VERSION, withSaws = true): string[] {
  const out: string[] = [];
  const level = asm.level;
  const T = UNITS_PER_TILE;
  const at = (c: number, r: number) => (c < 0 || r < 0 || c >= level.width || r >= level.height ? TILE_SOLID : level.tiles[r * level.width + c]!);
  const mine = new Map<string, number>();
  asm.slow.forEach((r, i) => r.carved.forEach((cell) => mine.set(`${cell.col},${cell.row}`, i)));
  // Le trajet de chaque scie (tous les pas de son cycle) et sa boîte, rayon compris : calculés une fois pour toutes les voies.
  const sawPaths = asm.slow.length === 0 || !withSaws ? [] : level.saws.map((saw) => {
    const steps = saw.cycle === 0 ? 1 : saw.cycle;
    const centers: { x: number; y: number }[] = [];
    for (let t = 0; t < steps; t++) centers.push(sawCenter(saw, t));
    let x0 = centers[0]!.x;
    let x1 = x0;
    let y0 = centers[0]!.y;
    let y1 = y0;
    for (const p of centers) {
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
    }
    return { saw, centers, x0: x0 - saw.radius, x1: x1 + saw.radius, y0: y0 - saw.radius, y1: y1 + saw.radius };
  });
  asm.slow.forEach((r, i) => {
    const pin = asm.paliers[r.piece]!;
    const pout = asm.paliers[r.piece + 1]!;
    const next = asm.pieces[r.piece + 1];
    for (const cell of r.carved) {
      // Voisines par un côté (une boîte de ¾ de tuile ne passe pas entre deux coins pleins).
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        {
          const c = cell.col + dc;
          const row = cell.row + dr;
          if (at(c, row) === TILE_SOLID) continue;
          const owner = mine.get(`${c},${row}`);
          if (owner === i) continue;
          if (owner !== undefined) {
            // La descente d'une voie longe l'ouverture de la cage de la suivante (portions dures voisines) : c'est l'entrée de celle-ci, qu'on
            // prend de toute façon depuis ce palier ; aucune autre jonction n'est permise.
            const opening = (q: (typeof asm.slow)[number], col: number, rr: number) => col === q.zone && rr >= q.entryRow - 5 && rr <= q.entryRow - 3;
            const other = asm.slow[owner]!;
            const joint = (other.piece === r.piece + 1 && opening(other, c, row)) || (other.piece === r.piece - 1 && opening(r, cell.col, cell.row));
            if (!joint) out.push(`voies lentes ${i + 1} et ${owner + 1} se touchent en ${c},${row}`);
            continue;
          }
          const entrance = c >= pin.col0 && c <= pin.col1;
          const descent = c >= pout.col0 && c <= pout.col1;
          if (!entrance && !descent) out.push(`voie lente ${i + 1} : ouverte sur la case ${c},${row}`);
        }
      }
    }
    // La descente longe le morceau suivant : rien de libre au-dessus de la portée d'un saut.
    if (next) {
      // Lot 32 (version 14) : au-dessus du plafond du palier (`PALIER_HEADROOM_ROWS`), pas seulement hors de portée d'un saut.
      const reach = closedWells ? PALIER_HEADROOM_ROWS + 1 : SLOW_REACH_ROWS;
      for (let row = 0; row < pout.row - reach; row++) {
        let c = pout.col0;
        while (c <= pout.col1 + 1 && at(c, row) !== TILE_SOLID) c++;
        if (c > pout.col1 + 1) out.push(`voie lente ${i + 1} : la descente donne sur le morceau suivant en ${pout.col1 + 1},${row}`);
      }
    }
    sawPaths.forEach(({ saw, centers, x0, x1, y0, y1 }) => {
      // Seules les cases dans la boîte du trajet de la scie (rayon compris) peuvent être touchées : les autres ne sont pas testées.
      const near = r.carved.filter((cell) => (cell.col + 1) * T > x0 && cell.col * T < x1 && (cell.row + 1) * T > y0 && cell.row * T < y1);
      if (near.length === 0) return;
      for (const p of centers) {
        for (const cell of near) {
          if (circleHitsBox(p.x, p.y, saw.radius, { x: cell.col * T, y: cell.row * T, w: T, h: T })) {
            out.push(`voie lente ${i + 1} : la scie ${saw.id} touche ${cell.col},${cell.row}`);
            return;
          }
        }
      }
    });
  });
  return out;
}

/**
 * Lot 30 (g24) : les suites de secours de chaque thème, **rechoisies** pour le catalogue re-résolu (`secours:modules`, maintien minimal à 6 pas : 80 niveaux valides sur 80 dates par thème, 79 pour l’usine). Les anciennes (`FALLBACK_BY_THEME`) gardent la référence v12 et celles d'avant, au bit près : plusieurs de leurs morceaux n'ont plus de solution.
 */
export const FALLBACK_V13: Readonly<Record<Exclude<JumpThemeName, "desert">, readonly { id: string; variant: number }[]>> = {
  foret: [
    { id: "plafond-pics", variant: 0 },
    { id: "monte-charge", variant: 0 },
    { id: "tour-mobile", variant: 2 },
    { id: "ressort-scie", variant: 1 },
    { id: "ressort-mur-iles", variant: 1 },
    { id: "corniches", variant: 4 },
    { id: "vent-pont", variant: 5 },
    { id: "mur-seul", variant: 7 },
    { id: "puits", variant: 5 },
    { id: "navette", variant: 2 },
    { id: "saut-plafond", variant: 2 },
  ],
  usine: [
    { id: "ressort-scie", variant: 1 },
    { id: "quinconce", variant: 2 },
    { id: "descente-scies", variant: 2 },
    { id: "tapis-mur", variant: 1 },
    { id: "tapis-respiration", variant: 1 },
    { id: "tapis-escalier", variant: 0 },
    { id: "saut-plafond", variant: 0 },
    { id: "escalier-scies", variant: 1 },
    { id: "grande-scie", variant: 0 },
    { id: "tapis-contraire", variant: 3 },
  ],
  glace: [
    { id: "cheminee", variant: 1 },
    { id: "paroi-friable", variant: 3 },
    { id: "glace-relais", variant: 0 },
    { id: "escalier", variant: 2 },
    { id: "stalactite-decroche", variant: 2 },
    { id: "plongeon", variant: 2 },
    { id: "marelle", variant: 3 },
    { id: "grande-scie", variant: 2 },
    { id: "puits", variant: 0 },
    { id: "glace-cheminee", variant: 1 },
    { id: "scies-jumelles", variant: 2 },
  ],
  nuit: [
    { id: "navette", variant: 0 },
    { id: "scie-sol", variant: 6 },
    { id: "descente-scies", variant: 8 },
    { id: "nuit-pont", variant: 6 },
    { id: "rebonds-doux", variant: 0 },
    { id: "saut-long", variant: 7 },
    { id: "marelle", variant: 3 },
    { id: "nuit-cheminee", variant: 4 },
    { id: "pont-clignotant-escalier", variant: 3 },
    { id: "grande-scie", variant: 1 },
    { id: "mur-seul", variant: 1 },
  ],
  neon: [
    { id: "neon-couloir", variant: 0 },
    { id: "ressort-plafond", variant: 4 },
    { id: "monte-charge", variant: 0 },
    { id: "iles-scie", variant: 5 },
    { id: "neon-pics", variant: 1 },
    { id: "mur-trous", variant: 1 },
    { id: "tunnel", variant: 5 },
    { id: "plafond-pics", variant: 1 },
    { id: "chaland", variant: 2 },
    { id: "cheminee-scie", variant: 6 },
    { id: "saut-long", variant: 6 },
    { id: "neon-silence", variant: 2 },
  ],
};

/**
 * Lot 32 (g26) : les suites de secours de chaque thème, **rechoisies** pour la version 14 (puits des paliers fermés, descente des voies lentes scellée : les anciennes (`FALLBACK_V13`) ne tiennent plus la règle « aucun raccourci par point
 * de passage » et servent aux références de la version 13). Choisies par `secours:modules` (le niveau valide le plus près du centre sur 40 dates en thème forcé).
 */
export const FALLBACK_V14: Readonly<Record<JumpThemeName, readonly { id: string; variant: number }[]>> = {
  desert: [
    { id: "desert-temple", variant: 2 },
    { id: "desert-nid", variant: 1 },
    { id: "va-et-vient", variant: 0 },
    { id: "tunnel-scies", variant: 1 },
    { id: "desert-puits", variant: 0 },
    { id: "corniches", variant: 1 },
    { id: "tremplin", variant: 0 },
    { id: "balancier", variant: 4 },
    { id: "ressort-mur", variant: 3 },
    { id: "desert-galerie", variant: 3 },
  ],
  foret: [
    { id: "ressorts-trous", variant: 1 },
    { id: "vent-derive", variant: 2 },
    { id: "cheminee-pics", variant: 0 },
    { id: "monte-charge", variant: 2 },
    { id: "descente-scies", variant: 4 },
    { id: "vent-brise", variant: 1 },
    { id: "lucarne", variant: 3 },
    { id: "paroi-friable", variant: 0 },
    { id: "ressort-plafond", variant: 1 },
    { id: "vent-piliers", variant: 2 },
  ],
  usine: [
    { id: "mur-trous", variant: 2 },
    { id: "saut-long", variant: 7 },
    { id: "scie-sol", variant: 1 },
    { id: "tapis-respiration", variant: 1 },
    { id: "grande-scie", variant: 5 },
    { id: "presse-ilot", variant: 4 },
    { id: "pont-friable", variant: 4 },
    { id: "descente-scies", variant: 4 },
    { id: "plongeon", variant: 4 },
    { id: "tapis-contraire", variant: 3 },
  ],
  glace: [
    { id: "glace-mur", variant: 1 },
    { id: "scie-ronde", variant: 4 },
    { id: "scies-jumelles", variant: 5 },
    { id: "glace-saut-haut", variant: 2 },
    { id: "pont-friable", variant: 5 },
    { id: "escalier-scies", variant: 4 },
    { id: "tunnel", variant: 5 },
    { id: "ressorts-trous", variant: 0 },
    { id: "mur-friable", variant: 4 },
    { id: "glace-corniches", variant: 1 },
    { id: "tour-mobile", variant: 0 },
  ],
  nuit: [
    { id: "ascenseur", variant: 5 },
    { id: "pendule", variant: 4 },
    { id: "mur-trous", variant: 5 },
    { id: "escalier", variant: 2 },
    { id: "nuit-escalier", variant: 6 },
    { id: "marelle", variant: 6 },
    { id: "plafond-pics", variant: 3 },
    { id: "ressort-mur", variant: 3 },
    { id: "cheminee-pics", variant: 2 },
    { id: "nuit-pont", variant: 9 },
    { id: "monte-charge", variant: 2 },
  ],
  neon: [
    { id: "paroi-friable", variant: 3 },
    { id: "plongeon", variant: 6 },
    { id: "va-et-vient", variant: 1 },
    { id: "chaland", variant: 0 },
    { id: "tunnel-rase", variant: 6 },
    { id: "neon-respiration", variant: 0 },
    { id: "laser-barre-sol", variant: 3 },
    { id: "descente-scies", variant: 4 },
    { id: "laser-cheminee", variant: 8 },
    { id: "ressort-scie", variant: 0 },
  ],
};

/** La suite de secours d'un thème (lot 16 : celle du néon a changé pour la v4 ; lot 18 : celle de la nuit aussi ; lot 19 : celle de la forêt). */
export function fallbackFor(theme: JumpThemeName, simVersion = JUMP_SIM_VERSION): readonly { id: string; variant: number }[] {
  // Lot JC2 : le Désert n'existe que depuis la version 16 : toujours la suite de la dernière table.
  if (simVersion >= CHECKPOINT_ZONE_VERSION || theme === "desert") return FALLBACK_V14[theme];
  if (simVersion >= MIN_HOLD_VERSION) return FALLBACK_V13[theme];
  return legacyCatalog().fallbackFor(theme, simVersion);
}

const cache = new Map<string, DailyLevel>();

/** Lot 19 : oublie les niveaux gardés en mémoire (tests et mesures : une génération « à froid », dépendances de variété comprises). */
export function forgetDailyLevels(): void {
  cache.clear();
}
// Lot V1 : le thème d'un jour dépend des niveaux figés déclarés (`declareOldFrozenDays`) ; un niveau gardé en mémoire avant une déclaration (et la variété de ses voisins) n'est plus le bon.
auChangementDesJoursAnciens(forgetDailyLevels);

/**
 * **Le niveau du jour** `day` (numéro de jour de `@cdj/core`, la date de Paris lue hors de la simulation). Pur et déterministe : même date,
 * même niveau, partout. Le résultat est gardé en mémoire (même objet pour une même date).
 * Lot 11 : le thème du jour (`jumpThemeOfSim` : le sac de thèmes depuis g23, l'ancienne règle avant la version 12) décide des morceaux permis et du quota de signature ; `forced` impose un autre thème : c'est
 * un **essai** (`forcedTheme`, identifiant suffixé `-t<thème>`), jamais enregistré. Forcer le thème de la date donne le niveau de la date.
 * Lot 15 : `simVersion` 3 : le niveau g9 d'avant le lot, à l'identique (référence v3). Lot 20 : 4 : le niveau g14 d'avant les plateformes, à l'identique (référence v4) ;
 * 5 (défaut) : le niveau du générateur g15, en version 5.
 */
export function dailyLevel(day: number, forced: JumpThemeName | null = null, simVersion = JUMP_SIM_VERSION): DailyLevel {
  // Lot 33 : un jour ne se génère qu'avec le générateur en vigueur à sa date (calendrier des bascules, `bascules.ts`) ; les références des versions d'avant (`simVersion` < 14) sont des rendus à part.
  // Lot JC1 : le garde compare au générateur de la version demandée (g26 pour la 14, g27 pour la 15) : rendre un jour de g26 en version 14 reste possible après la bascule vers g27.
  if (simVersion >= CHECKPOINT_ZONE_VERSION) verifierGenerateurDuJour(day, generatorOfSim(simVersion));
  return calculerNiveau(day, forced, simVersion);
}

/**
 * Le calcul du niveau d'un jour, **sans le garde du calendrier**. Seul `dailyBaseIds` l'appelle en dehors de `dailyLevel` : la règle de variété lit les morceaux de base des jours voisins
 * « comme ce générateur les calcule » (c'est la définition du niveau d'un jour de ce générateur), même si ces voisins, servis par un générateur d'avant, viennent d'un fichier figé.
 */
function calculerNiveau(day: number, forced: JumpThemeName | null, simVersion: number): DailyLevel {
  const natural = jumpThemeOfSim(day, simVersion);
  const theme = forced ?? natural;
  const isForced = theme !== natural;
  const key = `${day}:${theme}:${simVersion}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const id = dailyLevelId(day, theme, simVersion);
  const seed = mixSeed(day, simVersion >= LAYOUT_VERSION ? DAILY_SALT_G32 : simVersion >= HAZARD_VERSION ? DAILY_SALT_G31 : simVersion >= GRAVITY_VERSION ? DAILY_SALT_G30 : simVersion >= MOBILE_VERSION ? DAILY_SALT_G29 : simVersion >= DESERT_VERSION ? DAILY_SALT_G28 : simVersion >= CHECKPOINT_ZONE_VERSION ? DAILY_SALT_G26 : DAILY_SALT);
  const attempts: DailyAttempt[] = [];
  let best: { built: Built; index: number; score: number } | null = null;
  /** Prouve un tirage composé, l'inscrit dans `attempts` et rend son résultat s'il est valide. */
  const tryDraw = (index: number, picks: Slot[]): { built: Built; score: number; runOver: number } | null => {
    const names = picks.map((p) => `${p.choice.id}:${p.choice.variant}`);
    const proof = prove(
      picks.map((p) => ({ id: p.choice.id, variant: p.choice.variant })),
      id,
      theme,
      simVersion,
    );
    if (typeof proof === "string") {
      attempts.push({ index, status: "refusé", reason: proof, pieces: names, ticks: 0, rate: 0, score: 0 });
      return null;
    }
    const { built, problems } = proof;
    // Lot 16 (v4) : la piste sous la cage allonge la course au sol ; à score égal, le tirage dont la plus longue course passe 1,2 s perd.
    const runOver = simVersion >= SINGLE_CLOCK_VERSION && built.longestRun > LONGEST_RUN_TARGET ? per(built.longestRun - LONGEST_RUN_TARGET, LONGEST_RUN_TARGET) : 0;
    const score = scoreOf(built.authorTicks, built.exigence.rate) + runOver;
    const status = problems.length > 0 ? "refusé" : "valide";
    attempts.push({ index, status, reason: problems.join(" ; "), pieces: names, ticks: built.authorTicks, rate: built.exigence.rate, score });
    return problems.length > 0 ? null : { built, score, runOver };
  };
  if (simVersion < SINGLE_CLOCK_VERSION) {
    // La référence v3 (g9) : le meilleur des `DAILY_DRAWS` premiers tirages valides, au bit près comme avant.
    for (let index = 0; index < DAILY_MAX_ATTEMPTS; index++) {
      if (index >= DAILY_DRAWS && best) break;
      const picks = compose(day, new Rng(mixSeed(seed, index)), theme, simVersion, null);
      if (typeof picks === "string") {
        attempts.push({ index, status: "impasse", reason: picks, pieces: [], ticks: 0, rate: 0, score: 0 });
        continue;
      }
      const r = tryDraw(index, picks);
      if (r && (!best || r.score < best.score)) best = { ...r, index };
    }
  } else {
    // Lot 19 (g14) : les morceaux de base des jours voisins sont écartés, et les tirages sont **prouvés dans l'ordre de leur score estimé**
    // (durée et exigence de la composition, sans rejeu) par lots de `DAILY_DRAWS` : le premier valide est retenu. Le score estimé suit le score
    // rejoué à quelques pas près (les solutions sont mises bout à bout sans course entre deux) ; on prouve 2 à 3 tirages au lieu de 6 à 8, ce
    // qui paie les niveaux voisins que la règle de variété fait calculer (« une génération d'un niveau sous 2 s »).
    const excluded = varietyExcluded(day, simVersion);
    const maxAttempts = maxAttemptsV4(simVersion);
    for (let from = 0; from < maxAttempts && !best; from += DAILY_DRAWS) {
      const batch: { index: number; picks: Slot[]; estimate: number }[] = [];
      for (let index = from; index < from + DAILY_DRAWS && index < maxAttempts; index++) {
        const rng = new Rng(mixSeed(seed, index));
        const picks = simVersion >= LAYOUT_VERSION ? composeLayout(day, rng, theme, simVersion, excluded, index) : compose(day, rng, theme, simVersion, excluded, index);
        if (typeof picks === "string") attempts.push({ index, status: "impasse", reason: picks, pieces: [], ticks: 0, rate: 0, score: 0 });
        else batch.push({ index, picks, estimate: estimateScore(picks) });
      }
      batch.sort((a, b) => a.estimate - b.estimate || a.index - b.index);
      // Le premier valide dont la plus longue course au sol tient sous 1,2 s (`LONGEST_RUN_TARGET`) arrête le lot ; sinon on prouve la suite du
      // lot et le meilleur score rejoué l'emporte (le score estimé ne voit pas la course au sol).
      let done = false;
      for (const b of batch) {
        if (done) {
          attempts.push({ index: b.index, status: "écarté", reason: "un tirage mieux estimé est valide", pieces: b.picks.map((p) => `${p.choice.id}:${p.choice.variant}`), ticks: 0, rate: 0, score: b.estimate });
          continue;
        }
        const early = estimateProblem(b.picks);
        if (early) {
          attempts.push({ index: b.index, status: "refusé", reason: early, pieces: b.picks.map((p) => `${p.choice.id}:${p.choice.variant}`), ticks: 0, rate: 0, score: 0 });
          continue;
        }
        const r = tryDraw(b.index, b.picks);
        if (r && (!best || r.score < best.score)) best = { ...r, index: b.index };
        if (r && r.runOver === 0) done = true;
      }
    }
    attempts.sort((a, b) => a.index - b.index);
  }
  let out: DailyLevel;
  if (best) out = { ...best.built, ...disposition(day, simVersion, best.built), medals: medalsWithSlow(best.built.authorTicks, best.built.slowRoutes, simVersion), theme, forcedTheme: isForced, day, date: formatDay(day), number: levelNumber(day), attempts, chosen: best.index, fallback: false };
  else {
    const proof = prove(fallbackFor(theme, simVersion), id, theme, simVersion);
    if (typeof proof === "string" || proof.problems.length > 0) throw new Error(`Niveau de secours invalide : ${typeof proof === "string" ? proof : proof.problems.join(" ; ")}`);
    out = { ...proof.built, mecanique: null, formes: [], medals: medalsWithSlow(proof.built.authorTicks, proof.built.slowRoutes, simVersion), theme, forcedTheme: isForced, day, date: formatDay(day), number: levelNumber(day), attempts, chosen: -1, fallback: true };
  }
  cache.set(key, out);
  return out;
}

/** Lot JM4 : ce que le niveau rejoué tient de la mécanique et de la forme du jour (rien avant la version 21 : les niveaux d'avant ne les annoncent pas). */
function disposition(day: number, simVersion: number, built: Built): { mecanique: MecaniqueDuJour | null; formes: readonly Forme[] } {
  if (simVersion < LAYOUT_VERSION) return { mecanique: null, formes: [] };
  const famille = mecaniqueDuJour(day);
  const dures = new Set(built.slowRoutes.map((r) => r.piece));
  const posed = built.pieces.map((p, k) => ({ tags: p.tags, exigence: p.exigence, montee: p.entryRow - p.exitRow, dure: dures.has(k) }));
  return { mecanique: mecaniqueTenue(famille, built.pieces) ? famille : null, formes: formesDuJour(day).filter((f) => formeTenue(f, posed, built.exigence.thirds)) };
}

/** Le niveau de secours d'une date (pour les tests et la mesure : il ne sert que si aucun tirage ne passe). */
export function fallbackLevel(day: number, forced: JumpThemeName | null = null, simVersion = JUMP_SIM_VERSION): DailyLevel | string {
  const natural = jumpThemeOfSim(day, simVersion);
  const theme = forced ?? natural;
  const proof = prove(fallbackFor(theme, simVersion), dailyLevelId(day, theme, simVersion), theme, simVersion);
  if (typeof proof === "string") return proof;
  if (proof.problems.length > 0) return proof.problems.join(" ; ");
  return { ...proof.built, mecanique: null, formes: [], medals: medalsWithSlow(proof.built.authorTicks, proof.built.slowRoutes, simVersion), theme, forcedTheme: theme !== natural, day, date: formatDay(day), number: levelNumber(day), attempts: [], chosen: -1, fallback: true };
}

// ——— Lot JCG6 : les niveaux de la campagne ———
// La campagne assemble des morceaux du même catalogue que le niveau du jour, avec **les mêmes preuves** (solutions mises bout à bout puis rejouées, horloge unique, voies lentes des portions dures,
// géométrie des points de passage), mais sous les règles de construction seules (`ReglesNiveau` « campagne ») : l'outil `campagne:choisir` compose et mesure, puis **fige** (`campagne.ts` : le
// registre garde la grille jouée, jamais une recette à refaire). Ces deux fonctions ne servent qu'à l'outil et aux tests ; le jeu ne les appelle pas.

/** Une variante utilisable d'un morceau, telle que la voit l'outil de choix de la campagne. */
export interface CampagneVariante {
  id: string;
  variant: number;
  tags: readonly ModuleTag[];
  theme: JumpThemeName | null;
  mechanic: Mechanic | null;
  family: string;
  long: boolean;
  exigence: number;
  /** Durée de sa solution entre son entrée et sa sortie, à l'arrêt (le premier morceau) et en élan (les suivants), en pas. */
  arret: number;
  elan: number;
  height: number;
  /** Rangées du sol de ses paliers d'entrée et de sortie dans sa grille (elles décident de la hauteur de la pile). */
  entryRow: number;
  exitRow: number;
  /** Portion dure : elle reçoit une voie lente (jamais en premier morceau). */
  hard: boolean;
}

/** Les variantes que le niveau d'un thème peut poser (celles du thème et les communes), regroupées par morceau, dans l'ordre du catalogue. */
export function campagnePool(theme: JumpThemeName, simVersion = CHECKPOINT_ZONE_VERSION): CampagneVariante[][] {
  return choices(simVersion)
    .map((list) => list.filter((c) => c.theme === null || c.theme === theme))
    .filter((list) => list.length > 0)
    .map((list) => list.map((c) => ({ id: c.id, variant: c.variant, tags: c.tags, theme: c.theme, mechanic: c.mechanic, family: c.family, long: c.long, exigence: c.exigence, arret: c.arret, elan: c.elan, height: c.height, entryRow: c.entryRow, exitRow: c.exitRow, hard: c.hard })));
}

/** Un niveau de la campagne tel que l'assemble et le prouve le générateur (ni date, ni numéro, ni tirage : `campagne.ts` le fige). */
export type NiveauCampagne = Omit<DailyLevel, "attempts" | "chosen" | "fallback" | "day" | "date" | "number" | "forcedTheme" | "mecanique" | "formes">;

/**
 * Assemble et prouve une suite de morceaux sous les règles de la campagne : la raison du refus (texte), ou le niveau. `id` : l'identifiant de la rediffusion (`campagne-1-1`). Les médailles rendues
 * sont celles de la formule du jour, **provisoires** : les seuils de la campagne sont les temps des fantômes (`campagne:fantomes`).
 */
export function campagneProuver(picks: readonly { id: string; variant: number }[], id: string, theme: JumpThemeName, simVersion = CHECKPOINT_ZONE_VERSION): NiveauCampagne | string {
  const proof = prove(picks, id, theme, simVersion, "campagne");
  if (typeof proof === "string") return proof;
  if (proof.problems.length > 0) return proof.problems.join(" ; ");
  const { built } = proof;
  return { ...built, medals: medalsWithSlow(built.authorTicks, built.slowRoutes, simVersion), theme };
}

/** La hauteur du niveau que feraient ces variantes mises bout à bout (rangée du haut comprise, voies lentes des portions dures comprises) : la composition la garde sous `maxDailyHeight`. */
export function campagneHauteur(suite: readonly CampagneVariante[]): number {
  return stack(suite.map((c, k) => ({ choice: { ...c, hard: c.hard && k > 0 } as unknown as Choice, entry: (k === 0 ? "arret" : "elan") as ModuleEntry }))).height;
}

/** Les blocs alternés d'une suite de morceaux entrent-ils tous en A (la parité des sauts d'avant est paire) ? Le test du générateur, pour que la composition de la campagne l'évite au lieu de la subir. */
export function campagneAlternesOk(picks: readonly { id: string; variant: number }[]): boolean {
  return oddAltEntry(picks) === 0;
}
