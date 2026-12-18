import type { NiveauCampagne } from "./daily";
import { ATTEMPT_FINISHED, ATTEMPT_RUNNING, type AttemptState } from "./attempt";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION_MAX, SECTION_CLOCK_VERSION, STARS_PER_LEVEL } from "./constants";
import { decodeAscii, encodeAscii } from "./frozen";
import type { JumpMedals } from "./jours";
import { parseLevel } from "./level";
import type { Palier } from "./modules";
import { DEFAULT_JUMP_PARAMS, INPUT_RESPAWN } from "./player";
import { ReplayRunner, decodeReplay, encodeReplay, fromRuns, replayAttempt, type JumpReplay } from "./replay";
import { textHash } from "./texthash";
import { JUMP_THEME_NAMES, type JumpThemeName } from "./themes";
import type { SlowRoute } from "./voies";
import type { DailyExigence, DailyPiece } from "./daily";

// Lot JCG6 — **la campagne de Daily Jump : 48 niveaux figés** (6 mondes × 8 niveaux, un monde par thème) **et les fantômes de leurs médailles**. Règles : `docs/jump/campagne-lot-jcg6.md`.
//
// Trois fichiers JSON dans `src/`, **chargés à la demande** (`import()`), jamais au premier chargement du jeu ; ce module est léger (il n'importe ni le catalogue des morceaux ni le générateur) et
// **n'est pas réexporté par `index.ts`** : le jeu l'importe par son chemin (`@cdj/jump-sim/src/campagne`).
//   - `campagne-jump.json` : **le registre** (léger : 48 entrées, ≈ 18 Ko) — par niveau, ce qui le **désigne** : versions, recette (les morceaux et variantes que l'outil a assemblés), empreinte du
//     texte, temps de l'auteur et **seuils des médailles figés**. Le panneau de la campagne ne lit que lui.
//   - `campagne-niveaux/monde-<n>.json` : **les niveaux figés** d'un monde — la grille telle qu'elle est jouée (codée par rangée), son bloc annexe et la preuve de l'auteur, comme un jour figé
//     (`frozen.ts`). **Rien n'est reconstruit** : un changement des morceaux, de la solution des morceaux ou du générateur ne touche jamais un niveau de la campagne.
//   - `campagne-fantomes/monde-<n>.json` : les rediffusions des fantômes **Or, Argent et Bronze** (de vraies parties du joueur fictif, `demoAttempts`, avec leurs fautes et leurs reprises). Le fantôme
//     **Diamant** est la preuve de l'auteur, déjà dans le niveau figé.
// **La preuve de l'auteur est publique, par choix**, pour la campagne : elle sert de fantôme (la règle « la preuve ne quitte jamais le serveur » vaut pour les jours).

export const CAMPAGNE_FORMAT = 1;
/** Les six mondes, dans l'ordre de la campagne : la difficulté monte de l'un à l'autre (lot JCG8 : le Désert est le sixième). */
export const MONDES_CAMPAGNE: readonly JumpThemeName[] = ["foret", "glace", "usine", "nuit", "neon", "desert"];
export const NIVEAUX_PAR_MONDE = 8;
export const NIVEAUX_CAMPAGNE = MONDES_CAMPAGNE.length * NIVEAUX_PAR_MONDE;

// ——— Lot JCG9 : les étoiles (v17) ———
/** Trois étoiles par niveau (`STARS_PER_LEVEL`) : 24 par monde, 144 pour la campagne. Un **masque** d'étoiles est un entier de trois bits (le bit `n − 1` pour l'étoile `n`), celui de `AttemptState.stars`. */
export const ETOILES_PAR_NIVEAU = STARS_PER_LEVEL;
export const ETOILES_PAR_MONDE = 8 * STARS_PER_LEVEL;
export const ETOILES_CAMPAGNE = MONDES_CAMPAGNE.length * ETOILES_PAR_MONDE;
export const MASQUE_ETOILES = (1 << STARS_PER_LEVEL) - 1;
/** Un masque lu d'ailleurs (stockage, corps d'une requête) : un entier de 0 à 7, sinon 0. */
export const masqueValide = (m: unknown): number => (typeof m === "number" && Number.isInteger(m) && m >= 0 && m <= MASQUE_ETOILES ? m : 0);
/** Le nombre d'étoiles d'un masque. */
export const nombreEtoiles = (m: number): number => ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1));
/** Les étoiles que la partie rejouée a ramassées (le masque de son état final ; 0 pour un niveau sans étoile). */
export const etoilesDeLaPartie = (final: Readonly<Pick<AttemptState, "stars">>): number => (final.stars ?? 0) & MASQUE_ETOILES;

/** La place d'un niveau : `monde` 0 à 5, `niveau` 0 à 7 (affichée « 1-1 » à « 6-8 »). */
export interface PlaceCampagne {
  monde: number;
  niveau: number;
}

/** « 2-4 » : l'identifiant d'adresse et de classement d'un niveau (le monde et le niveau, depuis 1). */
export const placeId = (p: PlaceCampagne): string => `${p.monde + 1}-${p.niveau + 1}`;

export function parsePlace(texte: string | null | undefined): PlaceCampagne | null {
  const m = /^([1-6])-([1-8])$/.exec(texte ?? "");
  return m ? { monde: Number(m[1]) - 1, niveau: Number(m[2]) - 1 } : null;
}

/** L'indice du niveau dans la campagne (0 à 47), et la place de cet indice. */
export const indiceCampagne = (p: PlaceCampagne): number => p.monde * NIVEAUX_PAR_MONDE + p.niveau;
export const placeDeIndice = (i: number): PlaceCampagne => ({ monde: Math.floor(i / NIVEAUX_PAR_MONDE), niveau: i % NIVEAUX_PAR_MONDE });

/** L'identifiant de la rediffusion (et de la mémoire) d'un niveau : `campagne-2-4` (`LEVEL_ID_PATTERN`). */
export const idCampagne = (p: PlaceCampagne): string => `campagne-${placeId(p)}`;

/** Le niveau qui vient après (le suivant du monde, ou le premier du monde suivant), ou `null` après le dernier. */
export function placeSuivante(p: PlaceCampagne): PlaceCampagne | null {
  const i = indiceCampagne(p) + 1;
  return i < NIVEAUX_CAMPAGNE ? placeDeIndice(i) : null;
}

// ——— Les fichiers ———

/** Ce que l'outil a mesuré d'un niveau (le jeu ne le lit pas : rapport et README). */
export interface MesureNiveau {
  /** Nombre de morceaux, hauteur, exigence moyenne (dixièmes de point, pondérée par la durée), difficulté composite (voir `campagne:choisir`). */
  morceaux: number;
  hauteur: number;
  exigence: number;
  difficulte: number;
  /** Morts moyennes du joueur fictif par essai fini (`campagne:fantomes`), et sur combien d'essais. */
  morts: number;
  essais: number;
}

export interface EntreeRegistre {
  simVersion: number;
  generatorVersion: number;
  /** Les morceaux assemblés, dans l'ordre : `[identifiant, variante]` — de quoi **refaire** l'outil, jamais de quoi reconstruire le niveau (la grille figée fait foi). */
  recette: [string, number][];
  /** Empreinte FNV-1a du texte du niveau figé (`textHash`). */
  hash: string;
  /** Temps de l'auteur (la preuve), en pas. */
  auteur: number;
  /** **Les seuils figés** : les temps des quatre fantômes, au pas près (Diamant = la preuve). Strictement croissants. */
  medailles: JumpMedals;
  mesure: MesureNiveau;
}

export interface MondeRegistre {
  theme: JumpThemeName;
  niveaux: EntreeRegistre[];
}

export interface RegistreCampagne {
  format: number;
  mondes: MondeRegistre[];
}

/** Le niveau figé d'un monde (`campagne-niveaux/monde-<n>.json`) : la grille jouée, la preuve, ce que le jeu affiche du niveau. */
export interface NiveauFigeCampagne {
  grille: string[];
  annexe: string[];
  /** La preuve de l'auteur (base64url) : le fantôme Diamant. */
  preuve: string;
  morceaux: DailyPiece[];
  paliers: Palier[];
  palierTicks: number[];
  longestRun: number;
  exigence: DailyExigence;
  voies?: SlowRoute[];
  lent?: number;
}

export interface NiveauxDuMonde {
  format: number;
  niveaux: NiveauFigeCampagne[];
}

/** La partie d'un joueur fictif qui sert de fantôme (et dont le temps est le seuil de sa médaille). */
export interface FantomeMedaille {
  /** La rediffusion encodée (`encodeReplay`). */
  code: string;
  /** Son temps à l'arrivée, en pas : le seuil de la médaille. */
  ticks: number;
  /** Ses morts avant l'arrivée (ses fautes et ses reprises sont dans la rediffusion). */
  morts: number;
  /** La graine du joueur fictif et l'indice de l'essai (pour refaire la recherche). */
  graine: number;
  essai: number;
}

export interface FantomesNiveau {
  or: FantomeMedaille;
  argent: FantomeMedaille;
  bronze: FantomeMedaille;
}

export interface FantomesDuMonde {
  format: number;
  niveaux: FantomesNiveau[];
}

const MONDES_NIVEAUX: readonly (() => Promise<{ default: unknown }>)[] = [
  () => import("./campagne-niveaux/monde-1.json"),
  () => import("./campagne-niveaux/monde-2.json"),
  () => import("./campagne-niveaux/monde-3.json"),
  () => import("./campagne-niveaux/monde-4.json"),
  () => import("./campagne-niveaux/monde-5.json"),
  () => import("./campagne-niveaux/monde-6.json"),
];

const MONDES_FANTOMES: readonly (() => Promise<{ default: unknown }>)[] = [
  () => import("./campagne-fantomes/monde-1.json"),
  () => import("./campagne-fantomes/monde-2.json"),
  () => import("./campagne-fantomes/monde-3.json"),
  () => import("./campagne-fantomes/monde-4.json"),
  () => import("./campagne-fantomes/monde-5.json"),
  () => import("./campagne-fantomes/monde-6.json"),
];

/** Le registre, chargé à la demande. */
export async function chargerRegistre(): Promise<RegistreCampagne> {
  return (await import("./campagne-jump.json")).default as unknown as RegistreCampagne;
}

/** Les niveaux figés d'un monde (0 à 5), chargés à la demande ; `null` hors de la campagne. */
export async function chargerNiveauxDuMonde(monde: number): Promise<NiveauxDuMonde | null> {
  const charger = MONDES_NIVEAUX[monde];
  return charger ? ((await charger()).default as unknown as NiveauxDuMonde) : null;
}

/** Les fantômes d'un monde (0 à 5), chargés à la demande ; `null` hors de la campagne. */
export async function chargerFantomesDuMonde(monde: number): Promise<FantomesDuMonde | null> {
  const charger = MONDES_FANTOMES[monde];
  return charger ? ((await charger()).default as unknown as FantomesDuMonde) : null;
}

// ——— Figer ———

/** Le niveau figé d'un niveau assemblé par le générateur (l'outil `campagne:choisir`). */
export function figerNiveauCampagne(d: NiveauCampagne): NiveauFigeCampagne {
  const { grille, annexe } = encodeAscii(d.ascii);
  return {
    grille,
    annexe,
    preuve: d.code,
    morceaux: d.pieces.map((p) => ({ ...p, tags: [...p.tags] })),
    paliers: d.paliers.map((p) => ({ ...p })),
    palierTicks: [...d.palierTicks],
    longestRun: d.longestRun,
    exigence: { sum: d.exigence.sum, rate: d.exigence.rate, thirds: [...d.exigence.thirds] as [number, number, number] },
    ...(d.slowRoutes.length > 0 ? { voies: d.slowRoutes.map((r) => ({ ...r, ledges: r.ledges.map((l) => ({ ...l })) })), lent: d.slowTicks } : {}),
  };
}

// ——— Dégeler ———

const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");

/** Les seuils d'une campagne : des entiers **strictement** croissants (Diamant < Or < Argent < Bronze). */
export function seuilsValides(m: JumpMedals): boolean {
  return isInt(m.author) && isInt(m.gold) && isInt(m.silver) && isInt(m.bronze) && m.author > 0 && m.author < m.gold && m.gold < m.silver && m.silver < m.bronze;
}

/**
 * Le niveau d'une place d'après le registre et le fichier du monde, ou la raison du refus. **Rien n'est cru sur parole** (comme `thawLevel` d'un jour figé) : versions (la physique que ce code joue),
 * empreinte du texte, seuils, puis **la preuve est rejouée** (arrivée sans mort au temps de l'auteur : le niveau se finit) et doit être sous sa forme canonique.
 */
export function degelerNiveauCampagne(place: PlaceCampagne, entree: EntreeRegistre, figé: NiveauFigeCampagne): NiveauCampagne | string {
  if (!isInt(entree.simVersion) || !isInt(entree.generatorVersion)) return "versions illisibles";
  if (entree.simVersion < SECTION_CLOCK_VERSION || entree.simVersion > JUMP_SIM_VERSION_MAX) return `autre physique (sim v${entree.simVersion}, le jeu joue les v${SECTION_CLOCK_VERSION} à v${JUMP_SIM_VERSION_MAX})`;
  if (entree.generatorVersion < 1 || entree.generatorVersion > JUMP_GENERATOR_VERSION) return "générateur inconnu";
  if (!isStrings(figé.grille) || !isStrings(figé.annexe) || typeof figé.preuve !== "string" || typeof entree.hash !== "string" || !isInt(entree.auteur)) return "fichier incomplet";
  if (!seuilsValides(entree.medailles) || entree.medailles.author !== entree.auteur) return "seuils illisibles";
  if (!Array.isArray(figé.morceaux) || !Array.isArray(figé.paliers) || !Array.isArray(figé.palierTicks) || !isInt(figé.longestRun)) return "fichier incomplet";
  const ex = figé.exigence as Partial<DailyExigence> | undefined;
  if (!ex || !isInt(ex.sum) || !isInt(ex.rate) || !Array.isArray(ex.thirds) || ex.thirds.length !== 3) return "fichier incomplet";
  const id = idCampagne(place);
  let ascii: string;
  let level;
  let replay: JumpReplay;
  try {
    ascii = decodeAscii(figé.grille, figé.annexe);
    if (textHash(ascii) !== entree.hash) return "empreinte du niveau";
    level = parseLevel(ascii);
    replay = decodeReplay(figé.preuve);
    if (level.simVersion !== entree.simVersion) return "versions incohérentes";
  } catch (e) {
    return `illisible : ${(e as Error).message}`;
  }
  try {
    const r = replayAttempt(level, replay, id);
    if (!r.finished || r.deaths.length > 0 || r.time !== entree.auteur) return "la preuve ne se rejoue pas";
  } catch (e) {
    return `la preuve ne se rejoue pas : ${(e as Error).message}`;
  }
  if (encodeReplay(replay) !== figé.preuve) return "preuve non canonique";
  const theme = MONDES_CAMPAGNE[place.monde]!;
  return {
    id,
    theme,
    level,
    ascii,
    hash: entree.hash,
    pieces: figé.morceaux,
    paliers: figé.paliers,
    palierTicks: figé.palierTicks,
    longestRun: figé.longestRun,
    replay,
    code: figé.preuve,
    authorTicks: entree.auteur,
    medals: { ...entree.medailles },
    exigence: ex as DailyExigence,
    slowRoutes: Array.isArray(figé.voies) ? figé.voies : [],
    slowTicks: isInt(figé.lent) ? figé.lent : entree.auteur,
  };
}

/** Le thème d'un monde (0 à 5). */
export const themeDuMonde = (monde: number): JumpThemeName => MONDES_CAMPAGNE[monde] ?? JUMP_THEME_NAMES[0];

// ——— Les fantômes ———

/** Les quatre fantômes d'un niveau, du plus rapide au plus lent : la médaille, la rediffusion, le temps. */
export interface FantomeDeNiveau {
  medaille: keyof JumpMedals;
  replay: JumpReplay;
  ticks: number;
}

/** Les fantômes d'un niveau : Diamant (la preuve de l'auteur) puis Or, Argent, Bronze ; **vérifiés** (rejoués : arrivée au temps annoncé). Refuse (texte) un fichier qui ment. */
export function fantomesDuNiveau(place: PlaceCampagne, niveau: NiveauCampagne, f: FantomesNiveau): FantomeDeNiveau[] | string {
  const out: FantomeDeNiveau[] = [{ medaille: "author", replay: niveau.replay, ticks: niveau.authorTicks }];
  const parMedaille: [keyof JumpMedals, FantomeMedaille][] = [
    ["gold", f.or],
    ["silver", f.argent],
    ["bronze", f.bronze],
  ];
  for (const [medaille, g] of parMedaille) {
    if (!g || typeof g.code !== "string" || !isInt(g.ticks)) return "fantôme illisible";
    if (g.ticks !== niveau.medals[medaille]) return `fantôme ${medaille} : un autre temps que le seuil`;
    let replay: JumpReplay;
    try {
      replay = decodeReplay(g.code);
      const r = replayAttempt(niveau.level, replay, idCampagne(place));
      if (!r.finished || r.time !== g.ticks) return `fantôme ${medaille} : il ne se rejoue pas`;
    } catch (e) {
      return `fantôme ${medaille} : ${(e as Error).message}`;
    }
    out.push({ medaille, replay, ticks: g.ticks });
  }
  return out;
}

/**
 * Le plus grand déplacement d'un pas (en unités) d'un fantôme rejoué par la simulation, au même pas que le joueur (`ReplayRunner` : 120 Hz, réglages par défaut). **Un fantôme ne peut pas aller plus
 * vite que le jeu ne le permet** : il est rejoué par la simulation elle-même, et aucun pas ne dépasse `MAX_SPEED` ; le test de la campagne le vérifie sur les 160 fantômes. Les **reprises** (la commande
 * de reprise, quatrième bit : le personnage revient sur son dernier point de passage, ce n'est pas un déplacement) ne comptent pas dans les plus grands pas, mais dans `reprises`.
 */
export function plusGrandPas(niveau: Pick<NiveauCampagne, "level">, replay: JumpReplay): { x: number; y: number; arrivee: boolean; pas: number; reprises: number } {
  const r = new ReplayRunner(niveau.level, replay);
  const commandes = fromRuns(replay.runs);
  let x = 0;
  let y = 0;
  let reprises = 0;
  while (r.step()) {
    if (r.prev.status !== ATTEMPT_RUNNING || r.state.status !== ATTEMPT_RUNNING && r.state.status !== ATTEMPT_FINISHED) continue;
    if (((commandes[r.tick - 1] ?? 0) & INPUT_RESPAWN) !== 0 && r.state.checkpoint === r.prev.checkpoint && Math.abs(r.state.player.x - r.prev.player.x) + Math.abs(r.state.player.y - r.prev.player.y) > 0) {
      reprises++;
      continue;
    }
    x = Math.max(x, Math.abs(r.state.player.x - r.prev.player.x));
    y = Math.max(y, Math.abs(r.state.player.y - r.prev.player.y));
  }
  return { x, y, arrivee: r.state.status === ATTEMPT_FINISHED, pas: r.tick, reprises };
}

/** La vitesse de course du jeu (unités par pas) : la borne d'un fantôme sur le plat, au départ. */
export const VITESSE_DE_COURSE = DEFAULT_JUMP_PARAMS.runSpeed;

// ——— Ouvrir un niveau (le jeu et les tests) ———

export interface NiveauOuvert {
  niveau: NiveauCampagne;
  /** Les quatre fantômes (Diamant, Or, Argent, Bronze), vérifiés. */
  fantomes: FantomeDeNiveau[];
}

/** Ouvre un niveau de la campagne : registre, fichier de son monde, dégel (la preuve est rejouée), fantômes vérifiés ; sinon la raison du refus. Chargement à la demande (trois `import()`). */
export async function ouvrirNiveauCampagne(place: PlaceCampagne): Promise<NiveauOuvert | string> {
  const [registre, niveaux, fantomes] = await Promise.all([chargerRegistre(), chargerNiveauxDuMonde(place.monde), chargerFantomesDuMonde(place.monde)]);
  const entree = registre.mondes[place.monde]?.niveaux[place.niveau];
  const figé = niveaux?.niveaux[place.niveau];
  const f = fantomes?.niveaux[place.niveau];
  if (!entree || !figé || !f) return "niveau inconnu";
  const niveau = degelerNiveauCampagne(place, entree, figé);
  if (typeof niveau === "string") return niveau;
  const quatre = fantomesDuNiveau(place, niveau, f);
  if (typeof quatre === "string") return quatre;
  return { niveau, fantomes: quatre };
}
