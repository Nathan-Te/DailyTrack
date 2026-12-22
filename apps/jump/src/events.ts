import { STRIDE_TILES } from "@cdj/visuels/plateformes";
import { blockEvents } from "./blocks";
import { CANNON_SIGHT, CANNON_WARN, cannonQ, cannonVolume, mouth } from "./cannon";
import { windEvents } from "./wind";
import { desertEvents, hasDesertEvents } from "./desertEvents";
import { flipOf, gripContact } from "./graviteLook";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  ATTEMPT_READY,
  CRUMBLE_GONE,
  CRUMBLE_INTACT,
  DEATH_BALL,
  DEATH_DART,
  DEATH_SAND, DEATH_FLYER, DEATH_HOPPER, DEATH_SPIKY, DEATH_BOULDER, HAZARD_WARN_TICKS, CHAIN_DELAY, CHAIN_STEP, cycleAt,
  DEATH_SCORPION,
  DEATH_ENEMY,
  DEATH_FALL,
  DEATH_LASER,
  DEATH_PRESS,
  DEATH_STALACTITE,
  DEATH_SAW,
  DEATH_SPIKE,
  INPUT_LEFT,
  INPUT_RIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  TICK_RATE,
  TILE_BELT_LEFT,
  TILE_BELT_RIGHT,
  TILE_GRIP,
  TILE_ICE,
  UNITS_PER_TILE,
  ENEMY_ALIVE,
  ENEMY_STOMPED,
  enemyAt,
  groundTile,
  isEventPlatform,
  isResume,
  mirrorPlayer,
  platformAt,
  mushroomHit,
  mushroomPad,
  sectionClock,
  stalactiteFloorRow,
  type AttemptState,
  type CannonDir,
  type JumpMedal,
  type JumpParams,
  type Level,
  type PlayerState,
} from "@cdj/jump-sim";

// Événements de jeu (lot 8), **logique pure** : on compare deux états successifs d'un essai (avant et après un pas) et l'on en déduit ce qui
// vient d'arriver. Le son (`audio.ts`), les particules (`feel.ts`, `fx.ts`) et les vibrations ne s'abonnent qu'à cette liste : ils ne lisent
// jamais la simulation directement, et rien ici ne l'influence (on ne fait que lire deux états).
//
// Positions en tuiles, **y vers le bas** comme la simulation (le centre du personnage, sauf mention contraire).
//
// Comment chaque événement se lit dans l'état (sans rejouer la simulation) :
//   - saut / saut mural : un appui (front montant de `held`) ou un tampon actif, et `buffer` remis à 0 par le saut (`stepPlayer` : seul un
//     saut le remet à 0 avant la fin du tampon) ; sinon une vitesse de montée nouvelle (vy plus négative qu'au pas d'avant : la gravité ne
//     fait que l'augmenter). Pas un ressort (il remet aussi `buffer` à 0). Au sol ou dans le coyote : `saut` ; sinon `sautMural`.
//   - atterrissage : `ground` passe de 0 à 1 ; intensité = vitesse de chute du pas d'avant ÷ chute maximale (0 à 1).
//   - pas : au sol avant et après, un pas chaque fois que le centre franchit un multiple de `STRIDE_TILES` (la cadence suit la distance).
//   - glisse : `slide` passe de 0 à ±1 (début) ou revient à 0 (fin, aussi à la mort et à l'arrivée).
//   - mort, réapparition, point de passage, arrivée : transitions de `status` et de `checkpoint`.
//   - ressort : `springTime` / `springCell` changent ; friable : minuterie lancée (craque), bloc tombé (tombe).
//   - champignon (lot 23) : `mushroomHit` de la simulation (la boîte du personnage commence à chevaucher le chapeau d'un champignon : exactement la condition du rebond) ;
//     `boost` : le saut était tenu à ce pas (`held` = 1), donc le rebond est renforcé. Aucune secousse de caméra (règle du lot 14).
//   - stalactite (lot 24) : `stalactiteTremble` quand l'état d'une stalactite passe de 0 (intacte) à un âge (elle est déclenchée), `stalactiteCasse` quand il passe d'un âge à −1 (elle se brise) ;
//     lus sur deux états successifs (`AttemptState.stalactites`), sans état de plus. Aucune secousse de caméra (règle du lot 14), aucun n'est gardé pour les autres vies du carnage.
//   - pont (lot 26) : `pontAllume` quand l'âge d'un pont (`AttemptState.bridges`) passe à 1 (le personnage vient de se poser sur son interrupteur : allumage, ou rallumage), lu sur deux états
//     successifs ; position : le haut de l'interrupteur. Aucune secousse de caméra (règle du lot 14), jamais gardé pour les autres vies du carnage.
//   - canons et patrouilleurs (lot JC1) : `canonAmorce` quand la position d'un canon dans son cycle (`cannonQ`) devient `cycle − CANNON_WARN` (le premier pas de l'avertissement), `canonTir` quand elle
//     devient 0 (le pas où le boulet part), lus sur deux pas qui se suivent (le chrono avance de 1) ; position : la bouche. **Ils portent `vol`** (0 à 1, la distance du personnage à la bouche :
//     `cannonVolume`) : le son ne joue que les canons proches ; un canon à plus de `CANNON_SIGHT` tuiles n'a pas d'événement. `ennemiEcrase` quand l'état d'un patrouilleur (`AttemptState.enemies`)
//     passe de vivant à écrasé (`boost` : le saut était tenu, rebond renforcé) ; position : le haut de sa boîte. Aucune secousse de caméra (règle du lot 14), jamais gardés pour les autres vies du carnage.
//   - gravité inversée et mur accrocheur (lot JM2) : `graviteInverse` / `graviteRetablie` quand `AttemptState.gravity` change (le centre du personnage vient d'entrer dans un portique `U` / `D`) ;
//     `accrocheDebut` / `accrocheFin` quand la glisse murale (`slide`) commence ou finit **contre un mur `W`** (la glisse lente : `gripContact` pose la même question que la simulation ; la mort et l'arrivée ferment
//     l'état). **À l'envers, tout ce qui suit se lit dans le repère miroir** (`mirrorPlayer`) : le personnage y « tombe » comme d'habitude, donc saut, atterrissage, pas, dérapage, glisse, tapis et glace se disent comme
//     à l'endroit ; les positions des événements restent celles du monde (les pieds sont au plafond), et chaque événement du personnage porte `flip` (les particules partent vers le bas). Aucune secousse de caméra (règle du lot 14).
//   - blocs (lot 12) : voir `blocks.ts` — `blocApparait` / `blocDisparait` (un par section et par sens, comparaison des grilles), `blocVacille` (le
//     groupe plein d'une section passe sous 0,25 s avant de s'éteindre), `bascule` (la parité des alternés change, ou remise à A au point de
//     passage), `metronome` (un des quatre temps du cycle de la section courante). Aucun n'est gardé pour les autres vies du carnage.
//   - dérapage (lot 8b) : au sol avant et après, la commande vient de passer à l'opposé du mouvement (demi-tour) alors que la vitesse est
//     d'au moins `SKID_SPEED` × la course. Seul événement qui lit les commandes (celle du pas et celle d'avant, `EventInputs`) : sans
//     elles (héros du carnage), pas de dérapage. Lot 11 : sur la glace il porte `ice` (la poussière devient du givre, le frottement un crissement).
//   - tapis et glace (lot 11) : la tuile sous les pieds (`groundTile` de la simulation, lue des deux côtés d'un pas, au sol seulement) passe
//     d'autre chose à un tapis (`tapisDebut`, `side` = sens du tapis : −1 gauche, 1 droite) ou à la glace (`glaceDebut`), et inversement
//     (`tapisFin`, `glaceFin`) ; la mort et l'arrivée ferment aussi l'état (comme `glisseFin`), le décollage aussi. Un changement de sens de
//     tapis est une fin puis un début. `glaceFrein` : sur la glace avant et après, la vitesse au sol d'au moins `ICE_BRAKE_SPEED` × la course
//     baisse (frein, lâcher, demi-tour : on le lit dans l'état, pas dans les commandes), un par `ICE_STRIDE_TILES` parcourues : il porte le
//     givre et le crissement. Aucun de ces événements n'est gardé pour les autres vies du carnage (`CarnageFilter` : mort et arrivée seulement).
//   - vent (lot 13) : voir `wind.ts` — `ventDebut` / `ventFin` (le centre du personnage entre dans une zone qui souffle, ou la zone où il est se
//     met à souffler, et l'inverse ; la mort et l'arrivée ferment l'état), `rafale` (une rafale de la section courante part, position : le
//     centre de la zone). Jamais gardés pour les autres vies du carnage.

export type DeathCauseName = "pic" | "scie" | "chute" | "presse" | "stalactite" | "laser" | "boulet" | "ennemi" | "dard" | "scorpion" | "sable" | "volant" | "sauteur" | "epineux" | "rocher";

/** D'où vient un événement : la partie (ou une lecture), le héros du carnage, une autre vie du carnage (filtrée). */
export type EventSource = "jeu" | "heros" | "vie";

interface Base {
  /** Pas de la session (ou du carnage) où il est survenu. */
  tick: number;
  source: EventSource;
  /** Centre, en tuiles (y vers le bas). */
  x: number;
  y: number;
  /** Lot JM2 : l'événement survient la tête en bas (gravité inversée) : les particules partent vers le bas. Absent à l'endroit. */
  flip?: boolean;
}

export type GameEvent =
  | (Base & { kind: "saut" })
  /** `side` : côté du mur quitté (−1 gauche, 1 droite). */
  | (Base & { kind: "sautMural"; side: number })
  /** `intensity` ∈ [0, 1] : vitesse de chute ÷ chute maximale. */
  | (Base & { kind: "atterrissage"; intensity: number })
  /** `speed` : vitesse au sol (tuiles/s) ; `cadence` : pas par seconde à cette vitesse. */
  | (Base & { kind: "pas"; speed: number; cadence: number; full: boolean })
  | (Base & { kind: "glisseDebut"; side: number })
  | (Base & { kind: "glisseFin" })
  | (Base & { kind: "mort"; cause: DeathCauseName })
  | (Base & { kind: "reapparition"; checkpoint: boolean })
  | (Base & { kind: "pointDePassage"; index: number })
  | (Base & { kind: "arrivee" })
  /** Position : le haut de la tuile du ressort. */
  | (Base & { kind: "ressort" })
  /** Lot 24 : une stalactite est déclenchée (elle se met à trembler). `index` : dans `Level.stalactites`. Position : le milieu de son corps. */
  | (Base & { kind: "stalactiteTremble"; index: number })
  /** Lot 24 : une stalactite se brise sur un plein. `index` : dans `Level.stalactites`. Position : le point d'impact, au sol. */
  | (Base & { kind: "stalactiteCasse"; index: number })
  /** Lot JC1 : un canon commence son avertissement / tire. `index` : dans `Level.cannons` ; `dir` : son sens ; `vol` : le volume à l'écoute (0 à 1, la distance du personnage). Position : la bouche. */
  | (Base & { kind: "canonAmorce"; index: number; dir: CannonDir; vol: number })
  | (Base & { kind: "canonTir"; index: number; dir: CannonDir; vol: number })
  /** Lot JC1 : un patrouilleur est écrasé. `index` : dans `Level.patrollers` ; `boost` : le saut était tenu (rebond renforcé). Position : le haut de sa boîte. */
  | (Base & { kind: "ennemiEcrase"; index: number; boost: boolean })
  /** Lot JM3 : un volant va plonger (`index` dans `Level.patrollers`), un sauteur va bondir, une trappe va lâcher son boulet puis le lâche (`index` dans `Level.boulders`) ; `vol` : volume à l'écoute. */
  | (Base & { kind: "piqueAmorce"; index: number; vol: number })
  | (Base & { kind: "bondAmorce"; index: number; vol: number })
  | (Base & { kind: "rocherAmorce"; index: number; vol: number })
  | (Base & { kind: "rocherLache"; index: number; vol: number })
  /** Lot JM3 : un sol en chaîne part (on vient de s'y poser), puis chacune de ses tuiles tombe (`index` : la chaîne ; `tile` : sa tuile). */
  | (Base & { kind: "chaineCraque"; index: number })
  | (Base & { kind: "chaineTombe"; index: number; tile: number })
  /** Lot JC2 : une statue commence son avertissement / crache sa salve. `index` : dans `Level.statues`. */
  | (Base & { kind: "dardAmorce"; index: number; dir: "g" | "d"; vol: number })
  | (Base & { kind: "dardTir"; index: number; dir: "g" | "d"; vol: number })
  /** Lot JC2 : un scorpion s'arrête et dresse sa queue. `index` : dans `Level.patrollers`. */
  | (Base & { kind: "scorpionDard"; index: number; vol: number })
  /** Lot JC2 : le personnage commence à s'enfoncer / s'arrache des sables mouvants en sautant ; il entre dans un tourbillon. */
  | (Base & { kind: "sableDebut" })
  /** Lot JM1 : une plateforme qui tombe se met à trembler (on vient de s'y poser) / lâche. `index` : dans `Level.platforms`. Position : le milieu de son dessus. */
  | (Base & { kind: "chuteSecoue"; index: number })
  | (Base & { kind: "chuteLache"; index: number })
  /** Lot JM1 : un ascenseur part (on vient de monter dessus) / arrive en haut de son trajet. `index` : dans `Level.platforms`. Position : le milieu de son dessus. */
  | (Base & { kind: "ascenseurPart"; index: number })
  | (Base & { kind: "ascenseurArrive"; index: number })
  /** Lot JM2 : le personnage traverse un portique `U` (la gravité s'inverse) / `D` (elle se rétablit). Position : le centre du personnage. */
  | (Base & { kind: "graviteInverse" })
  | (Base & { kind: "graviteRetablie" })
  /** Lot JM2 : la glisse murale commence / finit contre un mur accrocheur `W` (glisse lente). `side` : le côté du mur (−1 gauche, 1 droite). */
  | (Base & { kind: "accrocheDebut"; side: number })
  | (Base & { kind: "accrocheFin" })
  | (Base & { kind: "sableSort" })
  | (Base & { kind: "tourbillonEntre" })
  /** Lot 26 : un pont s'allume (ou se rallume) : le personnage vient de se poser sur son interrupteur. `index` : dans `Level.bridges`. Position : le haut de l'interrupteur. */
  | (Base & { kind: "pontAllume"; index: number })
  /**
   * Lot 23 : un champignon rebondit. `index` : dans `Level.mushrooms` ; `dir` : son orientation (`MUSHROOM_UP` …) ; `boost` : rebond renforcé (saut tenu au contact).
   * Position : le centre de son chapeau.
   */
  | (Base & { kind: "champignon"; index: number; dir: number; boost: boolean })
  /** Position : le centre du bloc friable. */
  | (Base & { kind: "friableCraque"; index: number })
  | (Base & { kind: "friableTombe"; index: number })
  /** Lot 8b : demi-tour au sol à vitesse. `side` : sens du mouvement avant le demi-tour (la poussière part devant) ; `speed` : tuiles/s. */
  | (Base & { kind: "derapage"; side: number; speed: number; ice: boolean })
  /** Lot 11 : le personnage se pose sur un tapis roulant / le quitte. `side` : sens du tapis (−1 gauche, 1 droite). Position : les pieds. */
  | (Base & { kind: "tapisDebut"; side: number })
  | (Base & { kind: "tapisFin"; side: number })
  /** Lot 11 : le personnage se pose sur la glace / la quitte. */
  | (Base & { kind: "glaceDebut" })
  | (Base & { kind: "glaceFin" })
  /** Lot 11 : freinage sur la glace. `side` : sens du mouvement, `speed` : tuiles/s. */
  | (Base & { kind: "glaceFrein"; side: number; speed: number })
  /** Lot 12 : blocs clignotants d'une section. `count` : nombre de blocs ; position : leur centre. `blocVacille` : ils vont s'éteindre (0,25 s avant). */
  | (Base & { kind: "blocVacille"; section: number; count: number })
  | (Base & { kind: "blocApparait"; section: number; count: number })
  | (Base & { kind: "blocDisparait"; section: number; count: number })
  /** Lot 12 : les blocs alternés s'inversent (un saut est parti) : `alt` = le jeu solide maintenant (0 : A, 1 : B) ; `reset` : remise à A par un point de passage (position : le fanion). */
  | (Base & { kind: "bascule"; alt: number; reset: boolean })
  /** Lot 12 : un temps du cycle de la section de nuit courante (4 par cycle ; `accent` sur les deux bascules). */
  | (Base & { kind: "metronome"; accent: boolean; beat: number })
  /** Lot 13 : le personnage est poussé par une zone de vent / ne l'est plus. `zone` : indice dans `Level.winds` ; `dir` : son sens. */
  | (Base & { kind: "ventDebut"; zone: number; dir: "haut" | "gauche" | "droite" })
  | (Base & { kind: "ventFin"; zone: number; dir: "haut" | "gauche" | "droite" })
  /** Lot 13 : une rafale de la section courante part (position : le centre de la zone). */
  | (Base & { kind: "rafale"; zone: number; dir: "haut" | "gauche" | "droite" })
  /** Lot JCG9 : une étoile de campagne est ramassée. `index` : dans `Level.stars` ; `count` : les étoiles prises dans cette partie, celle-ci comprise (1 à 3 : la hauteur du carillon monte). Position : le centre de l'étoile. */
  | (Base & { kind: "etoile"; index: number; count: number })
  /** Médaille obtenue à l'arrivée sur le niveau du jour (le jeu la pousse : la simulation ne connaît pas les médailles). */
  | (Base & { kind: "medaille"; medal: JumpMedal });

export type GameEventKind = GameEvent["kind"];

/** Tous les noms d'événements (ordre de la documentation). */
export const EVENT_KINDS: readonly GameEventKind[] = [
  "saut",
  "sautMural",
  "atterrissage",
  "pas",
  "glisseDebut",
  "glisseFin",
  "mort",
  "reapparition",
  "pointDePassage",
  "arrivee",
  "ressort",
  "champignon",
  "stalactiteTremble",
  "stalactiteCasse",
  "pontAllume",
  "canonAmorce",
  "canonTir",
  "ennemiEcrase",
  "piqueAmorce",
  "bondAmorce",
  "rocherAmorce",
  "rocherLache",
  "chaineCraque",
  "chaineTombe",
  "dardAmorce",
  "dardTir",
  "scorpionDard",
  "sableDebut",
  "sableSort",
  "tourbillonEntre",
  "friableCraque",
  "friableTombe",
  "medaille",
  "etoile",
  "derapage",
  "tapisDebut",
  "tapisFin",
  "glaceDebut",
  "glaceFin",
  "glaceFrein",
  "blocVacille",
  "blocApparait",
  "blocDisparait",
  "bascule",
  "metronome",
  "ventDebut",
  "ventFin",
  "rafale",
  "chuteSecoue",
  "chuteLache",
  "ascenseurPart",
  "ascenseurArrive",
  "graviteInverse",
  "graviteRetablie",
  "accrocheDebut",
  "accrocheFin",
];

/** Distance au sol entre deux bruits de pas (tuiles) : à pleine course (11 tuiles/s), un peu plus de 7 pas par seconde. */
// Lot DA2 : la distance entre deux pas est celle du cycle des pieds du personnage (`@cdj/visuels/plateformes`).
export { STRIDE_TILES };
const STRIDE = STRIDE_TILES * UNITS_PER_TILE;
/** « Pleine vitesse » : au moins cette part de la vitesse de course (poussière de course, traînée). */
export const FULL_SPEED = 0.92;

/** Lot 11 : le freinage sur la glace compte à partir de cette part de la vitesse de course, et donne un événement par `ICE_STRIDE_TILES` parcourues. */
export const ICE_BRAKE_SPEED = 0.35;
export const ICE_STRIDE_TILES = 1;
const ICE_STRIDE = ICE_STRIDE_TILES * UNITS_PER_TILE;

/** Lot 8b : un demi-tour au sol dérape à partir de cette part de la vitesse de course. */
export const SKID_SPEED = 0.6;

/** Commandes du pas joué et du pas d'avant (bits `INPUT_*`) : seul le dérapage s'en sert. */
export interface EventInputs {
  bits: number;
  prevBits: number;
}

const dirOf = (bits: number) => (bits & INPUT_RIGHT ? 1 : 0) - (bits & INPUT_LEFT ? 1 : 0);

const T = UNITS_PER_TILE;
const CAUSES: Record<number, DeathCauseName> = { [DEATH_SPIKE]: "pic", [DEATH_SAW]: "scie", [DEATH_FALL]: "chute", [DEATH_PRESS]: "presse", [DEATH_STALACTITE]: "stalactite", [DEATH_LASER]: "laser", [DEATH_BALL]: "boulet", [DEATH_ENEMY]: "ennemi", [DEATH_DART]: "dard", [DEATH_SCORPION]: "scorpion", [DEATH_SAND]: "sable", [DEATH_FLYER]: "volant", [DEATH_HOPPER]: "sauteur", [DEATH_SPIKY]: "epineux", [DEATH_BOULDER]: "rocher" };

export function causeName(cause: number): DeathCauseName {
  return CAUSES[cause] ?? "pic";
}

/** Sens du tapis qu'est une tuile (−1 gauche, 1 droite), 0 pour toute autre. */
const beltSide = (tile: number): number => (tile === TILE_BELT_LEFT ? -1 : tile === TILE_BELT_RIGHT ? 1 : 0);

const centerX = (p: Readonly<PlayerState>) => (p.x + PLAYER_WIDTH / 2) / T;
const centerY = (p: Readonly<PlayerState>) => (p.y + PLAYER_HEIGHT / 2) / T;
const feetY = (p: Readonly<PlayerState>) => (p.y + PLAYER_HEIGHT) / T;

/** Lot JM2 : le niveau a-t-il un mur accrocheur ? (lu une fois par niveau : l'événement n'a rien à chercher sans `W`) */
const gripLevels = new WeakMap<object, boolean>();
function hasGrip(level: Level): boolean {
  let v = gripLevels.get(level);
  if (v === undefined) {
    v = level.tiles.includes(TILE_GRIP);
    gripLevels.set(level, v);
  }
  return v;
}

/** Lot 24 : les stalactites déclenchées ou brisées entre deux états successifs (vide pour un niveau sans stalactite). */
function stalactiteEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource): GameEvent[] {
  const out: GameEvent[] = [];
  if (level.stalactites.length === 0 || !prev.stalactites || !cur.stalactites) return out;
  for (let i = 0; i < level.stalactites.length; i++) {
    const was = prev.stalactites[i]!;
    const now = cur.stalactites[i]!;
    const s = level.stalactites[i]!;
    if (was === 0 && now > 0) out.push({ tick, source, kind: "stalactiteTremble", index: i, x: s.col + 0.5, y: s.row + 1 });
    else if (was > 0 && now === -1) out.push({ tick, source, kind: "stalactiteCasse", index: i, x: s.col + 0.5, y: Math.max(stalactiteFloorRow(level, s), s.row + 2) });
  }
  return out;
}

/**
 * Lot JM1 : les plateformes à état (qui tombent, ascenseurs) qui changent d'étape entre deux états successifs (vide pour un niveau sans elles) : le compteur (`AttemptState.mobiles`) passe de 0 à 1 (on
 * vient de monter : `chuteSecoue`, `ascenseurPart`), une chute dépasse son délai (`chuteLache`), un ascenseur finit son trajet (`ascenseurArrive` : `go + 1`, le pas où il est en haut).
 */
function mobileEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource): GameEvent[] {
  const out: GameEvent[] = [];
  if (!cur.mobiles) return out;
  for (let i = 0; i < level.platforms.length; i++) {
    const p = level.platforms[i]!;
    if (!isEventPlatform(p)) continue;
    const before = prev.mobiles?.[i] ?? 0;
    const now = cur.mobiles[i] ?? 0;
    if (before === now) continue;
    const at = platformAt(level, cur.sections, cur.time, i, cur.mobiles);
    const pos = { tick, source, x: at.x / T + p.width / 2, y: at.y / T };
    if (p.kind === "chute") {
      if (before === 0 && now === 1) out.push({ ...pos, kind: "chuteSecoue", index: i });
      else if (before <= p.delay! && now > p.delay!) out.push({ ...pos, kind: "chuteLache", index: i });
    } else if (before === 0 && now === 1) out.push({ ...pos, kind: "ascenseurPart", index: i });
    else if (before === p.go! && now === p.go! + 1) out.push({ ...pos, kind: "ascenseurArrive", index: i });
  }
  return out;
}

/** Lot 26 : les ponts allumés (ou rallumés) entre deux états successifs (vide pour un niveau sans pont) : l'âge passe à 1. */
function bridgeEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource): GameEvent[] {
  const out: GameEvent[] = [];
  if (level.bridges.length === 0 || !cur.bridges) return out;
  for (let i = 0; i < level.bridges.length; i++) {
    if (cur.bridges[i] === 1 && prev.bridges?.[i] !== 1) {
      const b = level.bridges[i]!;
      out.push({ tick, source, kind: "pontAllume", index: i, x: b.switchCol + 0.5, y: b.switchRow });
    }
  }
  return out;
}

/**
 * Lot JC1 : les canons qui commencent leur avertissement ou qui tirent, et les patrouilleurs écrasés, entre deux états successifs (vide pour un niveau sans eux). Le chrono doit avoir avancé de 1
 * (sinon : reprise, saut du chrono, rien à comparer).
 */
function cannonEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource, player: Readonly<PlayerState>): GameEvent[] {
  const out: GameEvent[] = [];
  if (level.cannons.length > 0 && cur.time - prev.time === 1) {
    for (let i = 0; i < level.cannons.length; i++) {
      const c = level.cannons[i]!;
      const before = cannonQ(c, sectionClock(level, prev.sections, prev.time, c.section));
      const after = cannonQ(c, sectionClock(level, cur.sections, cur.time, c.section));
      const kind = after === 0 && before !== 0 ? "canonTir" : after === c.cycle - CANNON_WARN && before !== after ? "canonAmorce" : null;
      if (kind === null) continue;
      const at = mouth(c);
      const distance = Math.hypot(at.x - centerX(player), at.y - centerY(player));
      if (distance > CANNON_SIGHT) continue;
      out.push({ tick, source, kind, index: i, dir: c.dir, vol: cannonVolume(distance), x: at.x, y: at.y });
    }
  }
  if (prev.enemies && cur.enemies) {
    for (let i = 0; i < level.patrollers.length; i++) {
      if (prev.enemies[i] !== ENEMY_ALIVE || cur.enemies[i] !== ENEMY_STOMPED) continue;
      const b = enemyAt(level, cur.sections, cur.time, i);
      out.push({ tick, source, kind: "ennemiEcrase", index: i, boost: player.held === 1, x: (b.x + b.w / 2) / T, y: b.y / T });
    }
  }
  return out;
}

/** Lot JM3 : les annonces des volants piqueurs, des sauteurs et des trappes à boulet, et les sols en chaîne, entre deux états successifs (vide pour un niveau sans eux). */
function beastEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource, player: Readonly<PlayerState>): GameEvent[] {
  const out: GameEvent[] = [];
  const near = (x: number, y: number): number => {
    const distance = Math.hypot(x - centerX(player), y - centerY(player));
    return distance > CANNON_SIGHT ? -1 : cannonVolume(distance);
  };
  if (cur.time - prev.time === 1) {
    for (let i = 0; i < level.patrollers.length; i++) {
      const p = level.patrollers[i]!;
      if ((p.kind !== "pique" && p.kind !== "sauteur") || (cur.enemies && cur.enemies[i] !== ENEMY_ALIVE)) continue;
      const q = cycleAt(p, sectionClock(level, cur.sections, cur.time, p.section));
      if (q !== p.cycle - HAZARD_WARN_TICKS || q === cycleAt(p, sectionClock(level, prev.sections, prev.time, p.section))) continue;
      const b = enemyAt(level, cur.sections, cur.time, i);
      const x = (b.x + b.w / 2) / T;
      const y = (b.y + b.h / 2) / T;
      const vol = near(x, y);
      if (vol >= 0) out.push({ tick, source, kind: p.kind === "pique" ? "piqueAmorce" : "bondAmorce", index: i, vol, x, y });
    }
    for (let i = 0; i < level.boulders.length; i++) {
      const b = level.boulders[i]!;
      const before = cycleAt(b, sectionClock(level, prev.sections, prev.time, b.section));
      const after = cycleAt(b, sectionClock(level, cur.sections, cur.time, b.section));
      const kind = after === 0 && before !== 0 ? "rocherLache" : after === b.cycle - HAZARD_WARN_TICKS && before !== after ? "rocherAmorce" : null;
      if (kind === null) continue;
      const vol = near(b.col + 0.5, b.row + 0.5);
      if (vol >= 0) out.push({ tick, source, kind, index: i, vol, x: b.col + 0.5, y: b.row + 0.5 });
    }
  }
  if (cur.chains) {
    for (let i = 0; i < level.chains.length; i++) {
      const age = cur.chains[i]!;
      const was = prev.chains?.[i] ?? 0;
      if (age === was || age === 0) continue;
      const tiles = level.chains[i]!.tiles;
      if (was === 0) out.push({ tick, source, kind: "chaineCraque", index: i, x: tiles[0]!.col + 0.5, y: tiles[0]!.row });
      const k = age - CHAIN_DELAY;
      if (k >= 0 && k % CHAIN_STEP === 0 && k / CHAIN_STEP < tiles.length) {
        const cell = tiles[k / CHAIN_STEP]!;
        out.push({ tick, source, kind: "chaineTombe", index: i, tile: k / CHAIN_STEP, x: cell.col + 0.5, y: cell.row + 0.5 });
      }
    }
  }
  return out;
}

/** Un saut a-t-il eu lieu pendant ce pas ? (voir l'en-tête) */
export function jumpedBetween(prev: Readonly<PlayerState>, cur: Readonly<PlayerState>, params: Readonly<JumpParams>, spring: boolean): boolean {
  if (spring) return false;
  const pressed = cur.held === 1 && prev.held === 0;
  if (!pressed && prev.buffer === 0) return false;
  if (cur.buffer === 0 && (pressed ? params.jumpBuffer > 0 : prev.buffer > 1)) return true;
  return cur.vy < prev.vy && cur.vy < 0;
}

/** Lot JCG9 : les étoiles dont le bit passe de 0 à 1 entre deux états (bit `id − 1`, au plus quelques-unes par pas), lues dans `AttemptState.stars` ; la réapparition et un nouvel essai ne font que garder ou effacer, jamais ramasser. */
export function starEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource): GameEvent[] {
  const before = prev.stars ?? 0;
  const now = cur.stars ?? 0;
  const gained = now & ~before;
  if (gained === 0) return [];
  const bit = (k: number): number => 1 << (level.stars[k]!.id - 1);
  let count = 0;
  for (let k = 0; k < level.stars.length; k++) if (before & bit(k)) count++;
  const out: GameEvent[] = [];
  for (let k = 0; k < level.stars.length; k++) {
    if (!(gained & bit(k))) continue;
    const star = level.stars[k]!;
    out.push({ tick, source, kind: "etoile", index: k, count: ++count, x: star.col + 0.5, y: star.row + 0.5 });
  }
  return out;
}

/**
 * Événements survenus entre deux états successifs d'un essai (`prev` → `cur`, un pas de `stepAttempt`). Pure : ne modifie rien.
 * `tick` et `source` sont recopiés dans chaque événement. Un « recommencer » n'est pas un pas : le jeu ne compare pas à travers lui.
 */
export function eventsBetween(
  prev: Readonly<AttemptState>,
  cur: Readonly<AttemptState>,
  level: Level,
  params: Readonly<JumpParams>,
  tick = 0,
  source: EventSource = "jeu",
  inputs?: Readonly<EventInputs>,
): GameEvent[] {
  const out: GameEvent[] = [];
  if (prev === cur) return out;
  const p = prev.player;
  const c = cur.player;
  // Lot JM2 : à l'envers, le personnage est lu dans le repère miroir (`pm`, `cm` : il y tombe vers le bas) ; `p` et `c` restent ceux du monde (positions, champignons, canons, plateformes).
  const inv = flipOf(cur);
  const pm = inv ? mirrorPlayer(level, p) : p;
  const cm = inv ? mirrorPlayer(level, c) : c;
  const at = (s: Readonly<PlayerState>) => (inv ? { tick, source, x: centerX(s), y: centerY(s), flip: true } : { tick, source, x: centerX(s), y: centerY(s) });
  // Les pieds, dans le monde : le bas de la boîte, ou son haut quand on marche au plafond.
  const feet = (s: Readonly<PlayerState>) => (inv ? s.y / T : feetY(s));

  // Lot 27 : la reprise volontaire au dernier point de passage (quatrième bit de la commande) : le personnage est reposé sur le point, comme après une mort — rien d'autre à comparer.
  if (inputs && isResume(level, prev, inputs.bits)) return [{ ...at(c), kind: "reapparition", checkpoint: true }];

  // Réapparition : depuis la mort, au départ (nouvel essai) ou sur un point de passage. Rien d'autre à comparer (le personnage a sauté).
  if (prev.status === ATTEMPT_DEAD) {
    if (cur.status !== ATTEMPT_DEAD) out.push({ ...at(c), kind: "reapparition", checkpoint: cur.status !== ATTEMPT_READY });
    // Lot 24 : la stalactite qui vient de tuer continue de tomber pendant l'attente de la reprise : elle se brise à l'écran.
    else out.push(...stalactiteEvents(level, prev, cur, tick, source));
    return out;
  }
  if (cur.status === ATTEMPT_READY || prev.status === ATTEMPT_FINISHED) return out; // le monde attend (ou la course est finie)

  const spring = cur.springCell >= 0 && (cur.springTime !== prev.springTime || cur.springCell !== prev.springCell);
  // Lot JM2 : la bascule d'un portique (la gravité change entre les deux états).
  if (prev.gravity !== undefined && cur.gravity !== undefined && prev.gravity !== cur.gravity) out.push({ ...at(c), kind: inv ? "graviteInverse" : "graviteRetablie" });
  if (jumpedBetween(pm, cm, params, spring)) {
    const ground = pm.ground === 1 || pm.air <= params.coyote;
    if (ground) out.push({ ...at(c), kind: "saut", x: centerX(c), y: feet(p) });
    else out.push({ ...at(c), kind: "sautMural", side: cm.vx > 0 ? -1 : cm.vx < 0 ? 1 : pm.wallSide || 1 });
  }
  if (spring) {
    const col = cur.springCell % level.width;
    const row = (cur.springCell - col) / level.width;
    out.push({ tick, source, kind: "ressort", x: col + 0.5, y: row });
  }
  // Lot 23 : un champignon rebondit (rien pour un niveau sans champignon).
  const bounce = mushroomHit(level, p, c);
  if (bounce >= 0) {
    const m = level.mushrooms[bounce]!;
    const pad = mushroomPad(m);
    out.push({ tick, source, kind: "champignon", index: bounce, dir: m.dir, boost: c.held === 1, x: (pad.x + pad.w / 2) / T, y: (pad.y + pad.h / 2) / T });
  }
  out.push(...stalactiteEvents(level, prev, cur, tick, source));
  out.push(...bridgeEvents(level, prev, cur, tick, source));
  // Lot JM1 : plateformes qui tombent et ascenseurs (rien pour un niveau sans eux).
  if (cur.mobiles) out.push(...mobileEvents(level, prev, cur, tick, source));
  // Lot JCG9 : une étoile de campagne ramassée à ce pas (rien pour un niveau sans étoile).
  if (level.stars.length > 0) out.push(...starEvents(level, prev, cur, tick, source));
  // Lot JC1 : canons (amorce, tir) et patrouilleurs écrasés (rien pour un niveau sans eux).
  if (level.cannons.length > 0 || level.patrollers.length > 0) out.push(...cannonEvents(level, prev, cur, tick, source, c));
  if (level.patrollers.length > 0 || level.boulders.length > 0 || level.chains.length > 0) out.push(...beastEvents(level, prev, cur, tick, source, c));
  // Lot JC2 : salves, queue du scorpion, sables, tourbillons (rien pour un niveau sans eux).
  if (hasDesertEvents(level)) out.push(...desertEvents(level, prev, cur, tick, source, c));
  if (pm.ground === 0 && cm.ground === 1) {
    const fall = Math.max(0, pm.vy);
    const intensity = Math.min(1, params.fallSpeed > 0 ? fall / params.fallSpeed : 0);
    out.push({ ...at(c), kind: "atterrissage", y: feet(c), intensity });
  }
  if (pm.ground === 1 && cm.ground === 1 && cm.vx !== 0) {
    const a = Math.floor((pm.x + PLAYER_WIDTH / 2) / STRIDE);
    const b = Math.floor((cm.x + PLAYER_WIDTH / 2) / STRIDE);
    if (a !== b) {
      const speed = (Math.abs(cm.vx) * TICK_RATE) / T;
      out.push({ ...at(c), kind: "pas", y: feet(c), speed, cadence: speed / STRIDE_TILES, full: Math.abs(cm.vx) >= params.runSpeed * FULL_SPEED });
    }
  }
  const ends = cur.status === ATTEMPT_DEAD || cur.status === ATTEMPT_FINISHED;
  // Lot 11 : la surface sous les pieds, avant et après le pas (0 en l'air) ; la fin d'un essai ferme l'état.
  const grid = inv ? { width: level.width, height: level.height, tiles: level.tiles, flip: 1 } : level;
  const under = (s: Readonly<PlayerState>): number => (s.ground === 1 ? groundTile(grid, s.x, s.y) : 0);
  const before = under(pm);
  const after = ends ? 0 : under(cm);
  if (inputs && pm.ground === 1 && cm.ground === 1 && pm.vx !== 0) {
    const moving = pm.vx > 0 ? 1 : -1;
    const dir = dirOf(inputs.bits);
    if (dir === -moving && dirOf(inputs.prevBits) !== dir && Math.abs(pm.vx) >= params.runSpeed * SKID_SPEED) {
      out.push({ ...at(c), kind: "derapage", y: feet(c), side: moving, speed: (Math.abs(pm.vx) * TICK_RATE) / T, ice: before === TILE_ICE && after === TILE_ICE });
    }
  }
  const beltBefore = beltSide(before);
  const beltAfter = beltSide(after);
  if (beltBefore !== beltAfter) {
    if (beltBefore !== 0) out.push({ ...at(c), kind: "tapisFin", y: feet(p), side: beltBefore });
    if (beltAfter !== 0) out.push({ ...at(c), kind: "tapisDebut", y: feet(c), side: beltAfter });
  }
  if ((before === TILE_ICE) !== (after === TILE_ICE)) out.push({ ...at(c), kind: before === TILE_ICE ? "glaceFin" : "glaceDebut", y: feet(before === TILE_ICE ? p : c) });
  if (before === TILE_ICE && after === TILE_ICE && Math.abs(pm.vx) >= params.runSpeed * ICE_BRAKE_SPEED && Math.abs(cm.vx) < Math.abs(pm.vx)) {
    const a = Math.floor((pm.x + PLAYER_WIDTH / 2) / ICE_STRIDE);
    const b = Math.floor((cm.x + PLAYER_WIDTH / 2) / ICE_STRIDE);
    if (a !== b) out.push({ ...at(c), kind: "glaceFrein", y: feet(c), side: pm.vx > 0 ? 1 : -1, speed: (Math.abs(pm.vx) * TICK_RATE) / T });
  }
  if (pm.slide === 0 && cm.slide !== 0 && !ends) out.push({ ...at(c), kind: "glisseDebut", side: cm.slide });
  else if (pm.slide !== 0 && (cm.slide === 0 || ends)) out.push({ ...at(c), kind: "glisseFin" });
  // Lot JM2 : la glisse contre un mur accrocheur (la glisse lente) : on l'annonce à part de la glisse ordinaire (qui, elle, a toujours son événement).
  if (hasGrip(level)) {
    const before = pm.slide !== 0 && gripContact(level, pm, pm.slide, inv);
    const now = !ends && cm.slide !== 0 && gripContact(level, cm, cm.slide, inv);
    if (!before && now) out.push({ ...at(c), kind: "accrocheDebut", side: cm.slide });
    else if (before && !now) out.push({ ...at(c), kind: "accrocheFin" });
  }

  if (cur.crumbles !== prev.crumbles) {
    for (let i = 0; i < cur.crumbles.length; i++) {
      const a = prev.crumbles[i]!;
      const b = cur.crumbles[i]!;
      if (a === b) continue;
      const cell = level.crumbles[i]!;
      if (a === CRUMBLE_INTACT && b > 0) out.push({ tick, source, kind: "friableCraque", index: i, x: cell.col + 0.5, y: cell.row + 0.5 });
      else if (b === CRUMBLE_GONE && a !== CRUMBLE_GONE) out.push({ tick, source, kind: "friableTombe", index: i, x: cell.col + 0.5, y: cell.row + 0.5 });
    }
  }
  // Lot 12 : blocs clignotants et alternés (rien pour un niveau sans eux).
  if (level.blinks.length > 0 || level.alts.length > 0) out.push(...blockEvents(prev, cur, level, tick, source, at(c)));
  // Lot 13 : courants d'air (rien pour un niveau sans vent).
  if (level.winds.length > 0) out.push(...windEvents(prev, cur, level, tick, source, at(c)));
  if (cur.status === ATTEMPT_DEAD) {
    out.push({ tick, source, kind: "mort", cause: causeName(cur.deathCause), x: cur.deathX / T, y: cur.deathY / T });
  } else if (cur.status === ATTEMPT_FINISHED) {
    out.push({ ...at(c), kind: "arrivee" });
  } else if (cur.checkpoint !== prev.checkpoint && cur.checkpoint >= 0) {
    const cell = level.checkpoints[cur.checkpoint]!;
    out.push({ tick, source, kind: "pointDePassage", index: cur.checkpoint, x: cell.col + 0.5, y: cell.row + 1 });
  }
  return out;
}

// ——— Le carnage : seulement les morts et les arrivées des autres vies, avec un débit plafonné ———

/** Fenêtre du débit (pas : 100 ms). */
export const CARNAGE_WINDOW_TICKS = 12;
/** Au plus ce nombre d'événements d'autres vies par fenêtre (les suivants sont écartés). */
export const CARNAGE_EVENTS_PER_WINDOW = 6;

/** Filtre des événements des vies du carnage : seulement `mort` et `arrivee`, au plus `max` par fenêtre de `window` pas. */
export class CarnageFilter {
  private start = -Infinity;
  private count = 0;
  /** Écartés depuis le départ (mesure). */
  dropped = 0;

  constructor(
    readonly max = CARNAGE_EVENTS_PER_WINDOW,
    readonly window = CARNAGE_WINDOW_TICKS,
  ) {}

  /** Garde-t-on cet événement d'une autre vie ? */
  admit(e: GameEvent): boolean {
    if (e.kind !== "mort" && e.kind !== "arrivee") return false;
    if (e.tick >= this.start + this.window) {
      this.start = e.tick;
      this.count = 0;
    }
    if (this.count >= this.max) {
      this.dropped++;
      return false;
    }
    this.count++;
    return true;
  }

  reset(): void {
    this.start = -Infinity;
    this.count = 0;
    this.dropped = 0;
  }
}

/** Les derniers événements (`?debug` : `__jump.events`). */
export class EventLog {
  private readonly items: GameEvent[] = [];
  total = 0;
  constructor(readonly size = 200) {}
  push(e: GameEvent): void {
    this.items.push(e);
    this.total++;
    if (this.items.length > this.size) this.items.shift();
  }
  list(): GameEvent[] {
    return this.items.map((e) => ({ ...e }));
  }
  clear(): void {
    this.items.length = 0;
  }
}
