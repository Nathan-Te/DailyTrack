// Source unique des paramètres d'adresse de DailyJump : nom, description, valeurs. Le jeu ne lit l'adresse que par `readUrlOptions`
// (un test vérifie qu'aucun autre fichier ne lit un paramètre absent de cette liste). La future page d'admin de DailyJump lira `URL_OPTIONS`
// pour construire ses liens, comme `adminLogic.ts` de DailyTrack.

import { parseDay } from "@cdj/core";
import { MODULE_ENTRIES, type ModuleEntry } from "@cdj/jump-sim";
import { MODULE_INDEX } from "./moduleIndex";
import { THEME_NAMES, themeByName, type ThemeName } from "./themes";

export interface UrlOption {
  name: string;
  description: string;
  /** Valeurs permises ; vide = drapeau (sa seule présence compte). */
  values: readonly string[];
  /** Valeur prise sans le paramètre (ou avec une valeur inconnue). */
  default?: string;
}

/** Les niveaux qu'on peut ouvrir par `?scenario=`. */
export const SCENARIOS = ["essai", "dangers", "bac-a-sable", "vent"] as const;
export type Scenario = (typeof SCENARIOS)[number];

export const URL_OPTIONS: readonly UrlOption[] = [
  {
    name: "scenario",
    description:
      "Niveau écrit à la main à ouvrir au lieu du niveau du jour (la page par défaut depuis le lot 5). « essai » : le niveau d'essai du lot 2 (≈ 22 s, tous les dangers) ; « dangers » : la galerie, chaque danger seul ; « bac-a-sable » : le bac à sable du personnage (lot 1) ; « vent » (lot 13) : la galerie des courants d'air (colonne montante, dérive, vent contraire, rafale), dans le thème forêt. Une valeur inconnue ouvre l'essai.",
    values: SCENARIOS,
  },
  {
    name: "bac",
    description:
      "Lot JC1 : `?bac=canons` enchaîne les onze morceaux à canons et à ennemis (étiquettes `canon` et `ennemi`), du plus simple au plus retors (exigences mesurées de 1 à 5), jouable de bout en bout avec ses points de passage : de quoi essayer les boulets (avertissement, tir, vol), les patrouilleurs (sens de marche, écrasement) et leurs peaux dans chaque thème (`&theme=usine`, `glace`, `nuit`, `neon`, `foret`). Ni classement ni niveau du jour : aucun temps n'est envoyé. Avec `debug` : `__jump.bac`, `__jump.cannons`. Lot JC2 : `?bac=desert` enchaîne les quatorze morceaux du Désert (sables mouvants, tourbillons, statues à dards, scorpion), dans le thème désert. Lot JM1 : `?bac=plateformes` enchaîne les quatorze morceaux à plateformes en cercle, qui tombent ou qui montent (étiquette `mobile`), du plus simple au plus retors : de quoi essayer les rails et trajets, les dalles qui tremblent puis lâchent, les ascenseurs, dans chaque thème. Lot JM2 : `?bac=gravite` enchaîne les quinze morceaux du mur accrocheur (étiquette `accroche` : on y glisse lentement) et de l'inversion de gravité (étiquette `gravite` : portiques `U` et `D`, on court au plafond la tête en bas), découverte d'abord (`envers-decouverte`, `grimpe-douce`), puis du plus simple au plus retors ; avec `debug` : `__jump.gravite` (gravité, retournement, portiques, glisse lente).",
    values: ["canons", "desert", "plateformes", "gravite", "ennemis"],
  },
  {
    name: "tutoriel",
    description:
      "Lot JCG4 : le tutoriel d'arrivée : un petit niveau fixe (des morceaux du catalogue), une consigne à la fois, validée par le geste ; jamais classé, envoyé ni enregistré. « Passer le tutoriel » : un bouton, la touche K, le bouton B. Au lancement (option `tutorielAuLancement` du build CrazyGames, ou premier passage d'un joueur qui n'a encore joué à aucun niveau), il s'ouvre de lui-même tant qu'il n'a pas été fait : `?tutoriel`.",
    values: [],
  },
  {
    name: "menu",
    description:
      "Lot JCG5 : le menu principal (grandes tuiles, le personnage au centre qui saute au toucher) à la place de l'accueil. Au build CrazyGames (option `menuPrincipal`, `VITE_MENU_PRINCIPAL=1`) toujours ; sur Du Jour, **hors production seulement** (la recette, les aperçus, les essais : `VITE_PRODUCTION` absent) — sur la page nue du niveau du jour il y est de lui-même, `?menu` l'ouvre aussi avec d'autres paramètres (`?menu&debug`), `?menu=0` le coupe. Rien dans l'adresse ne le rend sur la production.",
    values: ["0"],
  },
  {
    name: "campagne",
    description:
      "Lot JCG6 : la campagne (6 mondes de 8 niveaux, figés, avec les fantômes des médailles). `?campagne=2-4` joue le niveau 4 du monde 2 (jamais classé, envoyé ni compté dans la journée, le cumul ou la série) ; `?menu&campagne` ouvre le menu sur le panneau de la campagne. Au build CrazyGames et sur la recette de Du Jour (le menu principal), jamais en production.",
    values: [],
  },
  {
    name: "ouverte",
    description: "Lot JCG6 : avec `?debug`, tous les niveaux de la campagne sont ouverts (essayer le monde Néon sans avoir fini les autres). Sans `?debug`, rien.",
    values: [],
  },
  {
    name: "seed",
    description:
      "Le niveau du jour d'une date (AAAA-MM-JJ) : `?seed=2026-10-20`. Une date passée se joue en archive. Sur le site publié, une date future est refusée (le niveau d'aujourd'hui s'ouvre, « Ce niveau n'est pas encore sorti ») ; sur un aperçu de branche ou en local, toutes les dates sont ouvertes. Une date illisible ouvre le niveau du jour.",
    values: [],
  },
  {
    name: "debug",
    description: "Outils de test : surimpression (vitesse, état, compteurs, position) et `window.__jump` (phase, manual, advance, input…).",
    values: [],
  },
  {
    name: "tune",
    description: "Avec `debug` : panneau de réglages du personnage (mémorisé dans `jump:tune`). Une partie aux réglages modifiés n'est jamais enregistrée.",
    values: [],
  },
  {
    name: "sprint",
    description:
      "Avec `debug&tune` : `1` allume l'essai d'élan progressif (lot 8b) aux valeurs de départ (15 tuiles/s après 0,4 s à pleine vitesse au sol, atteint en ≈ 0,57 s). Désactivé par défaut ; une partie avec l'élan est `tuned`, jamais enregistrée. Exemple : `?scenario=bac-a-sable&debug&tune&sprint=1`.",
    values: ["1"],
  },
  {
    name: "hitbox",
    description: "Avec `debug` : dessine les boîtes de collision « justes » (personnage, pics réduits, disques mortels des scies) et les sections ; lot 11 : les surfaces en surimpression — tapis roulants (cadre de la face du dessus et un chevron par tuile dans le sens du tapis, en cyan) et glace (liseré et losanges, en bleu pâle) ; lot 12 : l'état des blocs clignotants et alternés — cadre vert = plein, croix rose = absent — et, avec des blocs alternés, « JEU A ACTIF » ou « JEU B ACTIF » en haut à gauche.",
    values: [],
  },
  {
    name: "pieces",
    description: "Avec `debug` : `off` cache les limites des morceaux (identifiant, variante, exigence) dessinées sur le niveau du jour — lot I5, pour les captures de l'interface (`e2e/captures-lot-i5.spec.ts`).",
    values: ["off"],
  },
  {
    name: "volume",
    description: "Lot DA4, la 2D en volume (recette et aperçus) : `volume=0` rend l'ancien dessin, `volume=simple` le palier simple (ni ombre portée, ni matière, ni lueurs).",
    values: ["0", "simple"],
  },
  {
    name: "fx",
    description:
      "`off` coupe les effets visuels : éclatement à la mort, poussière, débris, confettis, traînée, tremblement d'écran (comme « Effets visuels : aucun » des Réglages, sans toucher au réglage mémorisé). Les taches restent. Affichage seulement. Lot JCG3 : `?debug&fx` (sans valeur) ouvre le panneau de dosage des sensations — un curseur par effet, « Copier les réglages » — et rend à l'arrivée et à la mort leur ralenti, qu'un `?debug` seul coupe pour les tests ; gardé dans `jump:fx`.",
    values: ["off"],
  },
  {
    name: "touch",
    description: "Commandes tactiles : `1` les force (la souris simule le doigt, boutons visibles), `0` les coupe ; sans le paramètre, l'appareil décide (pointeur grossier).",
    values: ["1", "0"],
  },
  {
    name: "ghost",
    description:
      "Les fantômes, sans changer les réglages mémorisés (« Fantôme » de la pause ou touche G pour le tien, « Fantôme du premier » des Réglages pour l'autre). `off` : aucun fantôme ; lot P2 (plateforme) : `best` : seulement le tien (le fantôme du premier caché) ; `first` : seulement celui du premier (le tien caché).",
    values: ["off", "best", "first"],
  },
  {
    name: "carnage",
    description:
      "`demo` lance tout de suite un carnage de démonstration sur l'essai : le héros est la solution de l'auteur, les autres vies sont des essais fictifs déterministes (perturbations à graine fixe de la solution, rejouées comme des vraies). Rien n'est enregistré. Lot R9 : **absent de la production**.",
    values: ["demo"],
  },
  {
    name: "watch",
    description:
      "`best` rejoue ton meilleur essai du jour, seul, sans pouvoir jouer (R le relance). Sans meilleur essai, la partie est normale. Lot P2 (plateforme) : `first` rejoue l'essai du **premier du classement** de ce jour (le niveau du jour, ou une archive avec `seed`), lu sur le serveur (ou la démonstration) et vérifié par le rejeu du jeu ; sans serveur, sans premier ou d'une autre version, la partie est normale et un message le dit.",
    values: ["best", "first"],
  },
  {
    name: "modules",
    description: "La galerie des morceaux (lot 4) : intention, étiquettes, exigence et durée de chaque variante, avec « Jouer » et « Regarder ».",
    values: [],
  },
  {
    name: "module",
    description: "Joue un morceau du catalogue (lot 4) au lieu d'un scénario : `?module=cheminee`. Un identifiant inconnu ouvre la galerie.",
    values: MODULE_INDEX.map(([id]) => id),
  },
  {
    name: "variante",
    description: "Avec `module` : la variante (0 par défaut). Une variante qui n'existe pas revient à 0.",
    values: ["0", "1", "2", "3"],
    default: "0",
  },
  {
    name: "entree",
    description: "Avec `module` : `arret` (au départ, immobile ; par défaut) ou `elan` (un couloir de lancement est ajouté devant le palier d'entrée ; la solution part lancée).",
    values: MODULE_ENTRIES,
    default: "arret",
  },
  {
    name: "solution",
    description:
      "Avec `module` : regarder la solution stockée du morceau ; sur le niveau du jour (sans paramètre ou avec `seed`) : regarder la rediffusion de l'auteur (rejouée par `replayAttempt`, qui donne le temps de l'auteur). Sans jouer (R la relance). Ne lève jamais le refus d'une date future. Lot R9 : **absent de la production** (construction `VITE_PRODUCTION=1`, `readUrlOptions(…, restricted)`).",
    values: [],
  },
  {
    name: "theme",
    description:
      "Impose un thème (forêt, usine, glace, nuit, néon). Depuis le lot 11 le thème est une donnée du générateur (usine : tapis roulants ; glace : glace ; lot 12 : nuit : blocs clignotants ; néon : blocs alternés) : sur le niveau du jour, un thème **différent de celui de la date** donne un autre niveau, un **essai** (identifiant suffixé `-t<thème>`, `?seed=2026-10-20&theme=usine`) dont rien n'est enregistré (ni meilleur temps, ni fantôme, ni taches, ni historique, ni série, ni partage) ; le thème de la date lui-même donne le niveau ordinaire. Permis aussi sur le site publié (un essai n'est jamais classé). Sur un morceau (`?module=…&theme=glace`) ou un scénario, il ne change que le décor et les surfaces dessinées : la galerie ouvre chaque morceau de mécanique dans son thème. Un nom inconnu garde le thème du jour.",
    values: THEME_NAMES,
  },
  {
    name: "metronome",
    description:
      "Lot 12 : `off` coupe le métronome de la nuit (le tic discret qui marque le cycle des blocs clignotants de la section courante), sans toucher aux réglages mémorisés. Les autres sons (clic du néon…) restent. Affichage et son seulement : la simulation ne le lit pas.",
    values: ["off"],
  },
  {
    name: "simuler",
    description: "Lot D2, avec `debug`, hors production : `lent` retarde l'envoi de 12 s, `perime` annonce une autre version du jeu.",
    values: ["lent", "perime"],
  },
  {
    name: "accueil",
    description:
      "Lot 10 : `0` saute l'accueil (le niveau du jour s'ouvre tout de suite, comme avant ; les tests de navigateur s'en servent), `1` le montre. Sans le paramètre, la page par défaut ouvre l'accueil ; les liens directs (`seed`, `module`, `scenario`, `solution`, `watch`, `carnage`) ouvrent toujours directement leur contenu.",
    values: ["0", "1"],
  },
  {
    name: "archives",
    description: "Lot 10 : ouvre l'accueil sur la liste des archives (les niveaux passés, du n° 1 à hier, avec ta médaille et ton temps) : `?archives`.",
    values: [],
  },
  {
    name: "api",
    description:
      "Lot P1 (plateforme) : adresse du serveur du classement (`?api=https://…`, essais), ou `demo` : le classement de démonstration (des joueurs fictifs « Démo … » sur 14 jours plus « aujourd'hui », lu dans `demo/` ; on y joue le niveau du 30/10/2026 comme niveau du jour ; rien n'est envoyé, tout est gardé à part, sous `demo:`). Lot R4 : `/` = le serveur de la même origine (`/api/…` sur l'adresse de la page). Sans elle : `VITE_API_URL` de la construction (`/` sur la production, la recette et les aperçus Firebase ; l'adresse d'une révision de recette pour l'aperçu d'une PR qui touche le serveur), sinon pas de classement. Gardée par les liens internes.",
    values: ["demo"],
  },
  {
    name: "apercu",
    description:
      "Lot P (plateforme) : le lien d'aperçu d'un jeu pas encore ouvert (`?apercu=<clé>`, donné par l'administration). La page range la clé sur l'appareil, la retire aussitôt de l'adresse (`history.replaceState`) et l'envoie ensuite dans l'en-tête `X-Preview-Key`, jamais dans l'adresse d'une requête. Sans effet si le jeu est ouvert à tous ; ne désigne ni serveur ni niveau.",
    values: [],
  },
  {
    name: "filtre",
    description: "Lot F2 : `?filtre=amis` ouvre le classement sur « Amis » (toi et tes amis). Le sélecteur l'écrit dans l'adresse ; sans identité ni serveur il est sans effet.",
    values: ["amis"],
  },
  {
    name: "semaine",
    description:
      "Lot 19 : outil de la variété (en français, chargé à la demande, sans Three.js) : les 7 niveaux du jour à partir de cette date (AAAA-MM-JJ), côte à côte — pour chacun une miniature du niveau et la liste de ses morceaux de base ; un morceau présent dans plusieurs des 7 jours est surligné (en jaune, la miniature le marque aussi). Calculé par le générateur en vigueur (aucun fichier figé n'est lu). Exemple : `?semaine=2026-10-27`. Lot R9 : **absent de la production** (les sept niveaux suivants calculés dans le navigateur : outil réservé aux constructions hors production, avec `outils/`).",
    values: [],
  },
  {
    name: "generateur",
    description:
      "Avec `semaine` : `13` montre la même semaine telle que l'aurait faite le générateur g13 (d'avant le lot 19), lue dans `outils/semaine-g13.json` (du 27/10 au 23/11/2026, de quoi comparer à l'œil) au lieu de la calculer ; `14` (lot 20) : telle que l'aurait faite le générateur g14 (d'avant les plateformes mobiles), recalculée par la référence v4 du générateur (`dailyLevel(jour, thème, 4)`, aucun fichier). Lot R9 : **absent de la production** (comme `semaine`).",
    values: ["13", "14"],
  },
  {
    name: "zones",
    description: "Dessine les zones tactiles (←, →, saut, bande haute) et un point par doigt posé : de quoi vérifier les frontières sur un vrai téléphone.",
    values: [],
  },
];

export interface UrlChoices {
  /** Un niveau écrit à la main (`?scenario=`), ou null : le niveau du jour. */
  scenario: Scenario | null;
  /** Lot JC1 et JC2 : le bac d'essai à ouvrir (`?bac=canons`, `?bac=desert`, `?bac=plateformes`), null sinon. */
  bac: "canons" | "desert" | "plateformes" | "gravite" | "ennemis" | null;
  /** Lot JCG4 : le tutoriel d'arrivée (`?tutoriel`, ou ouvert au lancement : `readUrlOptions(…, true)`) ; il remplace le niveau du jour. */
  tutoriel: boolean;
  /** Lot JCG6 : le niveau de campagne joué (`?campagne=2-4` : monde 1 à 6, niveau 1 à 8), ou `null`. Il remplace le niveau du jour. */
  campagne: { monde: number; niveau: number } | null;
  /** Lot JCG6 : le menu s'ouvre sur le panneau de la campagne (`?menu&campagne`, sans place). */
  campagneOuverte: boolean;
  /** Lot JCG6 : `?debug&ouverte` : tous les niveaux de la campagne sont ouverts. */
  toutOuvert: boolean;
  /** Le niveau du jour (lot 5) : ni `scenario`, ni morceau, ni galerie, ni tutoriel, ni niveau de campagne, ni bac. */
  daily: boolean;
  /** `?seed=AAAA-MM-JJ` lu (numéro de jour), null s'il est absent ou illisible. */
  seed: number | null;
  /** `&solution` sur le niveau du jour : la rediffusion de l'auteur. */
  solution: boolean;
  debug: boolean;
  /** Panneau de réglages : seulement avec `debug`. */
  tune: boolean;
  /** Lot 8b : l'essai d'élan progressif aux valeurs de départ (`?sprint=1`) : seulement avec `debug&tune`. */
  sprint: boolean;
  /** `1` / `0` : tactile imposé ou coupé ; `null` : l'appareil décide. */
  touch: "1" | "0" | null;
  /** Zones et doigts dessinés. */
  zones: boolean;
  /** Boîtes de collision dessinées : seulement avec `debug`. */
  hitbox: boolean;
  /** Lot I5 : les limites des morceaux dessinées sur le niveau du jour (avec `debug`, sauf `?pieces=off`). */
  pieces: boolean;
  /** Effets visuels (particules, secousses, traînée) ; `?fx=off` les coupe (pas les taches). */
  fx: boolean;
  /** Lot DA4 : `?volume=0` rend l'ancien dessin, `?volume=simple` le palier simple ; `null` : le dessin en volume là où il est permis (jamais en production, `main.ts`). */
  volume: "0" | "simple" | null;
  /** Lot JCG3 : le panneau de dosage des sensations (`?debug&fx`, sans `=off`). */
  fxPanneau: boolean;
  /** Fantôme forcé à « caché » (`?ghost=off`, ou `?ghost=first` : seulement celui du premier). */
  ghostOff: boolean;
  /** Lot P2 : fantôme du premier forcé à « caché » (`?ghost=off` ou `?ghost=best`). */
  firstGhostOff: boolean;
  /** Lot P2 : la valeur de `?ghost=` (gardée par les liens internes), ou `null`. */
  ghost: "off" | "best" | "first" | null;
  /** Carnage de démonstration au chargement (`?carnage=demo`). */
  carnageDemo: boolean;
  /** Lecture du meilleur essai, sans jouer (`?watch=best`). */
  watchBest: boolean;
  /** Lot P2 : lecture de l'essai du premier du classement, sans jouer (`?watch=first`). */
  watchFirst: boolean;
  /** La galerie des morceaux (`?modules`, ou un `?module=` inconnu). */
  gallery: boolean;
  /** Lot 19 : l'outil de la variété (`?semaine=AAAA-MM-JJ`, numéro de jour), null sans lui ; `&generateur=13` : la semaine en g13 (fichier). */
  semaine: number | null;
  semaineG13: boolean;
  /** Lot 20 : `&generateur=14` : la semaine telle que l'aurait faite le générateur g14 (calculée par la référence v4). */
  semaineG14: boolean;
  /** Le morceau à jouer (`?module=<id>`), sa variante, son entrée, et la lecture de sa solution (`&solution`) ; null : un scénario. */
  module: { id: string; variant: number; entry: ModuleEntry; solution: boolean } | null;
  /** Lot 9 : thème imposé (`?theme=`), null : le thème du jour. Lot 11 : sur le niveau du jour, un thème différent de celui de la date est un **essai** ; sur un morceau ou un scénario, il reste cosmétique. */
  theme: ThemeName | null;
  /** Lot 12 : le métronome de la nuit (`?metronome=off` le coupe). */
  metronome: boolean;
  /** Lot D2 : `?debug&simuler=lent|perime` (jamais en production). */
  simuler: "lent" | "perime" | null;
  /** Lot 10 : `?accueil=1` (vrai) / `?accueil=0` (faux) ; null : la page décide (`wantsHome`, homeLogic.ts). */
  home: boolean | null;
  /** Lot 10 : `?archives` : l'accueil s'ouvre sur la liste des archives. */
  archives: boolean;
  /** Lot JCG5 : le menu principal — `?menu` (vrai : demandé), `?menu=0` (faux : coupé), `null` : la page décide (`menuPrincipalJump`, `menuOption.ts`). */
  menu: boolean | null;
  /** Lot P1 : `?api=` (adresse du serveur du classement, ou `demo`), sinon `null`. */
  api: string | null;
  /** Lot P : `?apercu=` présent (un lien d'aperçu) : l'interrupteur des jeux attend la clé avant de laisser le jeu appeler le serveur. */
  apercu: boolean;
  /** Lot F2 : `?filtre=amis` (le classement s'ouvre sur « Amis »), sinon `tous`. */
  filtre: "tous" | "amis";
}

/**
 * Lot R9 : `restricted` = la construction de production (`BUILD_RESTRICTED`). **Rien dans l'adresse ne peut lever la restriction** (pas même `?debug`) ;
 * elle **ferme** ce qui montre la preuve de l'auteur ou les niveaux à venir : `&solution` (niveau du jour comme morceau), `?carnage=demo` (la preuve de
 * l'auteur en héros), `?semaine=` et `&generateur=` (les sept niveaux suivants calculés dans le navigateur). Le reste (`debug`, `seed` d'un jour passé,
 * `theme`, `module`…) ne peut ni faire classer un temps (le serveur rejoue tout ; un essai n'est jamais envoyé : `mayRank`) ni révéler un niveau à venir
 * (`isPreview` refuse une date future) : l'inventaire est au README du lot R9.
 */
export function readUrlOptions(search: string, restricted = false, tutorielAuLancement = false): UrlChoices {
  const params = new URLSearchParams(search);
  const scenario = params.get("scenario");
  const debug = params.has("debug");
  // Lot JCG4 : le tutoriel est un niveau à part : il écarte le morceau, la galerie et l'outil de la variété demandés par la même adresse.
  const tutoriel = tutorielAuLancement || params.has("tutoriel");
  const campagne = tutoriel ? null : placeDeCampagne(params.get("campagne"));
  const mod = tutoriel || campagne ? null : moduleOf(params, restricted);
  const semaine = restricted || tutoriel || campagne ? null : parseDay(params.get("semaine") ?? "");
  const gallery = !tutoriel && !campagne && semaine === null && (params.has("modules") || (params.has("module") && mod === null));
  const chosen = scenario === null || campagne ? null : (SCENARIOS as readonly string[]).includes(scenario) ? (scenario as Scenario) : "essai";
  // Lot JC1 : les bacs d'essai (canons ; désert, lot JC2) ; un tutoriel, une campagne, un scénario, un morceau, la galerie ou l'outil de la variété, s'ils sont demandés, l'emportent.
  const demande = params.get("bac");
  const bac = (demande === "canons" || demande === "desert" || demande === "plateformes" || demande === "gravite" || demande === "ennemis") && !tutoriel && !campagne && chosen === null && mod === null && !gallery && semaine === null ? demande : null;
  const daily = !tutoriel && !campagne && chosen === null && mod === null && !gallery && semaine === null && bac === null;
  const g = params.get("ghost");
  const ghost = g === "off" || g === "best" || g === "first" ? g : null;
  return {
    scenario: tutoriel ? null : chosen,
    bac,
    tutoriel,
    campagne,
    campagneOuverte: !tutoriel && !campagne && params.has("campagne"),
    toutOuvert: debug && params.has("ouverte"),
    daily,
    seed: daily ? parseDay(params.get("seed") ?? "") : null,
    solution: !restricted && daily && params.has("solution"),
    debug,
    tune: debug && params.has("tune"),
    sprint: debug && params.has("tune") && params.get("sprint") === "1",
    touch: params.get("touch") === "1" ? "1" : params.get("touch") === "0" ? "0" : null,
    zones: params.has("zones"),
    hitbox: debug && params.has("hitbox"),
    pieces: debug && params.get("pieces") !== "off",
    fx: params.get("fx") !== "off",
    volume: params.get("volume") === "0" ? "0" : params.get("volume") === "simple" ? "simple" : null,
    fxPanneau: debug && params.has("fx") && params.get("fx") !== "off",
    ghostOff: ghost === "off" || ghost === "first",
    firstGhostOff: ghost === "off" || ghost === "best",
    ghost,
    carnageDemo: !restricted && !tutoriel && params.get("carnage") === "demo",
    watchBest: !tutoriel && params.get("watch") === "best",
    watchFirst: daily && params.get("watch") === "first",
    gallery,
    semaine,
    semaineG13: semaine !== null && params.get("generateur") === "13",
    semaineG14: semaine !== null && params.get("generateur") === "14",
    module: mod,
    theme: themeByName(params.get("theme"))?.name ?? null,
    metronome: params.get("metronome") !== "off",
    simuler: !restricted && debug && (params.get("simuler") === "lent" || params.get("simuler") === "perime") ? (params.get("simuler") as "lent" | "perime") : null,
    home: params.get("accueil") === "1" ? true : params.get("accueil") === "0" ? false : null,
    archives: daily && params.has("archives"),
    menu: params.has("menu") ? params.get("menu") !== "0" : null,
    api: params.get("api") || null,
    apercu: params.has("apercu"),
    filtre: params.get("filtre") === "amis" ? "amis" : "tous",
  };
}

/** Lot JCG6 : « 2-4 » → monde 1 (index 0) à 6, niveau 1 à 8 (index 0 à 7) ; tout autre texte : `null`. Lecture seule, rien n'est chargé. */
function placeDeCampagne(texte: string | null): UrlChoices["campagne"] {
  const m = /^([1-6])-([1-8])$/.exec(texte ?? "");
  return m ? { monde: Number(m[1]) - 1, niveau: Number(m[2]) - 1 } : null;
}

function moduleOf(params: URLSearchParams, restricted = false): UrlChoices["module"] {
  const id = params.get("module");
  // Lot 21 : l'index léger (identifiant, nombre de variantes), pas le catalogue : lire l'adresse ne charge aucun morceau.
  const def = MODULE_INDEX.find(([known]) => known === id);
  if (!def) return null;
  const v = Number(params.get("variante") ?? "0");
  const variant = Number.isInteger(v) && v >= 0 && v < def[1] ? v : 0;
  return { id: def[0], variant, entry: params.get("entree") === "elan" ? "elan" : "arret", solution: !restricted && params.has("solution") };
}

/**
 * Ce qu'un lien interne garde de l'adresse actuelle : les outils et réglages d'affichage (debug, tactile, effets, fantôme, thème imposé), et
 * `accueil=0` (lot 10) avec `home` : un test qui saute l'accueil le saute encore après « recommencer » au passage de minuit.
 */
function carried(from: UrlChoices, home = false): string[] {
  const out: string[] = [];
  if (from.debug) out.push("debug");
  if (from.touch) out.push(`touch=${from.touch}`);
  if (!from.fx) out.push("fx=off");
  else if (from.fxPanneau) out.push("fx");
  if (from.volume) out.push(`volume=${from.volume}`);
  if (from.ghost) out.push(`ghost=${from.ghost}`);
  if (from.theme) out.push(`theme=${from.theme}`);
  if (!from.metronome) out.push("metronome=off");
  if (from.simuler) out.push(`simuler=${from.simuler}`);
  if (home && from.home === false) out.push("accueil=0");
  if (from.menu !== null) out.push(from.menu ? "menu" : "menu=0"); // lot JCG5 : une adresse d'essai qui demande (ou coupe) le menu le garde d'un lien interne à l'autre
  if (from.api) out.push(`api=${encodeURIComponent(from.api)}`);
  return out;
}

/** Lot DA4, `?debug` « Avant / Après » : l'adresse actuelle, avec l'ancien dessin (`volume=0`) ou sans ce paramètre. Lit `location.search`. */
export function basculeVolumeHref(ancien: boolean): string {
  const autres = location.search.replace(/^\?/, "").split("&").filter((p) => p !== "" && p !== "volume" && !p.startsWith("volume="));
  return `?${[...autres, ...(ancien ? [] : ["volume=0"])].join("&")}`;
}

/** Lien vers un morceau : `?module=<id>&variante=<n>[&entree=elan][&solution]`, plus ce que l'adresse actuelle garde. */
export function moduleHref(target: { id: string; variant: number; entry: ModuleEntry; solution?: boolean; theme?: ThemeName }, from: UrlChoices): string {
  const parts = [`module=${encodeURIComponent(target.id)}`, `variante=${target.variant}`];
  if (target.entry === "elan") parts.push("entree=elan");
  if (target.solution) parts.push("solution");
  // Lot 11 : un morceau de mécanique s'ouvre dans son thème (`&theme=<nom>`), qui l'emporte sur celui de l'adresse actuelle.
  const kept = target.theme ? carried(from).filter((p) => !p.startsWith("theme=")) : carried(from);
  if (target.theme) parts.push(`theme=${target.theme}`);
  return `?${[...parts, ...kept].join("&")}`;
}

/** Lot JCG4 : l'adresse du tutoriel (les mêmes réglages d'affichage et de test, sans le choix d'un niveau). */
export function tutorielHref(from: UrlChoices): string {
  return `?${["tutoriel", ...carried(from)].join("&")}`;
}

/** Lot JCG4 : l'adresse de l'accueil du jeu **montré** (`?accueil=1` : le tutoriel du premier passage ne le détourne pas), depuis la pause du tutoriel. */
export function accueilHref(from: UrlChoices): string {
  return `?${["accueil=1", ...carried(from)].join("&")}`;
}

/** Lot JCG5 : l'adresse du menu principal (`?menu`, plus ce que l'adresse actuelle garde) : la fin du tutoriel et « Passer » y mènent quand le menu est là. */
export function menuHref(from: UrlChoices): string {
  return `?${["menu", ...carried({ ...from, menu: null })].join("&")}`;
}

/** Lot JCG6 : l'adresse d'un niveau de campagne (`?campagne=2-4`), plus ce que l'adresse actuelle garde ; `menu` y est gardé : « Menu » revient au menu principal. */
export function campagneHref(place: { monde: number; niveau: number }, from: UrlChoices): string {
  return `?${[`campagne=${place.monde + 1}-${place.niveau + 1}`, ...(from.toutOuvert ? ["ouverte"] : []), ...carried(from)].join("&")}`;
}

/** Lot JCG6 : l'adresse du menu ouvert sur le panneau de la campagne (« Menu » depuis un niveau, « Next » après le huitième niveau d'un monde…). */
export function campagneMenuHref(from: UrlChoices): string {
  return `?${["menu", "campagne", ...(from.toutOuvert ? ["ouverte"] : []), ...carried({ ...from, menu: null })].join("&")}`;
}

/** Lot JCG4 : l'adresse du niveau du jour, **jouée tout de suite** (sans l'accueil), depuis la fin du tutoriel (« Niveau du jour ») ou en le passant. */
export function jourHref(from: UrlChoices): string {
  return `?${["accueil=0", ...carried(from)].join("&")}`;
}

/** Lien vers la galerie des morceaux. */
/**
 * Lot 19 : l'outil de la variété sur la semaine qui commence à `date` (AAAA-MM-JJ), en g13 (fichier) ou avec le générateur en vigueur. Lot 20 : `generator`
 * peut aussi être 14 (la référence v4) ; `true` vaut 13 et `false` le générateur en vigueur.
 */
export function semaineHref(date: string, generator: boolean | 13 | 14, from: UrlChoices): string {
  const g = generator === true ? 13 : generator === false ? null : generator;
  return `?semaine=${date}${g ? `&generateur=${g}` : ""}${from.debug ? "&debug" : ""}`;
}

export function galleryHref(from: UrlChoices): string {
  return `?${["modules", ...carried(from)].join("&")}`;
}

/** Lien vers le niveau d'aujourd'hui (passage de minuit, lot 5) : sans `seed` ni `solution`, avec ce que l'adresse actuelle garde. */
export function dailyHref(from: UrlChoices): string {
  return `?${carried(from, true).join("&")}`;
}

/** Lot 10 : lien vers l'accueil (le niveau du jour, accueil montré) : sans `seed` ni `solution`, avec les outils d'affichage gardés. */
export function homeHref(from: UrlChoices): string {
  return `?${carried(from).join("&")}`;
}

/** Lot P2 : lien vers la lecture de l'essai du premier (`?watch=first`) d'une date (`seed` pour une archive), avec les outils d'affichage gardés. */
export function watchFirstHref(date: string | null, from: UrlChoices): string {
  return `?${[...(date ? [`seed=${date}`] : []), "watch=first", ...carried(from)].join("&")}`;
}

/** Lot 10 : lien vers l'archive d'une date (`?seed=AAAA-MM-JJ`), avec les outils d'affichage gardés. */
export function archiveHref(date: string, from: UrlChoices): string {
  return `?${[`seed=${date}`, ...carried(from)].join("&")}`;
}
