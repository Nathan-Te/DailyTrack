import {
  DEFAULT_JUMP_PARAMS,
  INPUT_RIGHT,
  MODULES,
  MODULE_ENTRIES,
  buildModule,
  decodeReplay,
  initialAttempt,
  mutationLabel,
  moduleSolutions,
  stepAttempt,
  UNITS_PER_TILE,
  JUMP_THEME_NAMES,
  JUMP_SIM_VERSION,
  MECHANIC_THEMES,
  assemble,
  parseLevel,
  variantExigence,
  withSingleClock,
  variantTheme,
  type DailyPiece,
  type JumpReplay,
  type JumpThemeName,
  type Level,
  type ModuleEntry,
  type ModuleTag,
} from "@cdj/jump-sim";

// Le catalogue des morceaux vu par le jeu (lot 4), **logique pure** (testée sans DOM) : l'ordre de la galerie, le morceau suivant, la
// solution à regarder et le temps de référence affiché à l'arrivée.

/** Lot 21 : `buildModule` passe par ce fichier (chargé à la demande par `main.ts`), pour que la page du niveau du jour n'importe pas le catalogue. */
export { buildModule };

/** Colonnes du couloir de lancement ajoutées devant le palier d'entrée quand on joue un morceau en élan. */
export const LAUNCH_TILES = 5;

export const TAG_LABELS: Record<ModuleTag, string> = {
  mural: "mural",
  precision: "précision",
  vertical: "vertical",
  scie: "scie",
  friable: "friable",
  ressort: "ressort",
  respiration: "respiration",
  tapis: "tapis roulant",
  glace: "glace",
  clignotant: "clignotant",
  alterne: "alterné",
  vent: "vent",
  plateforme: "plateforme mobile",
  mobile: "plateforme cercle, chute ou ascenseur",
  presse: "presse",
  laser: "laser",
  pont: "pont",
  champignon: "champignon",
  stalactite: "stalactite",
  canon: "canon",
  ennemi: "ennemi",
  sable: "sables mouvants",
  tourbillon: "tourbillon",
  dard: "totem à boules de feu",
  scorpion: "scorpion",
  gravite: "gravité inversée",
  accroche: "mur accrocheur",
  volant: "ennemi volant",
  sauteur: "ennemi sauteur",
  epineux: "ennemi épineux",
  rocher: "boulet qui roule",
  chaine: "sol qui s'effondre",
};

/**
 * Le thème d'une variante (lot 11) : celui de son morceau (`theme:`) ou de sa mutation de surface (`+surface:…`), null pour un morceau de tous
 * les thèmes. C'est le thème dans lequel la galerie l'ouvre (`&theme=`) : un morceau de mécanique se joue dans son décor.
 */
export function moduleTheme(id: string, variant: number): JumpThemeName | null {
  const def = MODULES.find((m) => m.id === id);
  return def ? variantTheme(def, variant) : null;
}

export interface VariantInfo {
  index: number;
  /** Paramètres de la variante (« haut=3 large=2 »), vide s'il n'y en a pas. */
  label: string;
  /** Mutateurs de la variante (lot 7), écrits comme dans le fichier (« +plafond:pics +denivele:2 »), vide sans mutateur. */
  mutations: string;
  /** Lot 11 : le thème auquel la variante est réservée (null : tous). */
  theme: JumpThemeName | null;
  exigence: number;
  /** Durées des solutions (pas), à l'arrêt et en élan ; null : pas de solution stockée pour cette version. */
  ticks: Record<ModuleEntry, number | null>;
}

export interface ModuleInfo {
  id: string;
  intention: string;
  tags: readonly ModuleTag[];
  /** Lot 11 : le thème du morceau (`theme:`), null s'il est de tous les thèmes (certaines de ses variantes peuvent l'être d'un thème : `variants[].theme`). */
  theme: JumpThemeName | null;
  /** Famille (lot 7) et enchaînement long. */
  family: string;
  long: boolean;
  variants: VariantInfo[];
  /** Exigence la plus basse et la plus haute de ses variantes. */
  min: number;
  max: number;
}

function infoOf(id: string): ModuleInfo {
  const def = MODULES.find((m) => m.id === id)!;
  const variants = def.variants.map((values, index) => {
    const s = moduleSolutions(id, index);
    const ticks = Object.fromEntries(MODULE_ENTRIES.map((e) => [e, s?.[e]?.ticks ?? null])) as Record<ModuleEntry, number | null>;
    return { index, label: Object.entries(values).map(([k, v]) => `${k}=${v}`).join(" "), mutations: mutationLabel(def.mutations[index]!), theme: variantTheme(def, index), exigence: variantExigence(s), ticks };
  });
  const ex = variants.map((v) => v.exigence);
  return { id, intention: def.intention, tags: def.tags, theme: def.theme, family: def.family, long: def.long, variants, min: Math.min(...ex), max: Math.max(...ex) };
}

/** Les morceaux dans l'ordre de la galerie : du plus facile au plus exigeant (exigence de la variante la plus facile, puis la plus dure), puis par id. */
export function galleryOrder(): ModuleInfo[] {
  return MODULES.map((m) => infoOf(m.id)).sort((a, b) => a.min - b.min || a.max - b.max || (a.id < b.id ? -1 : 1));
}

/** Lot 11 : le filtre par thème de la galerie : un thème, ou `sans` (« sans mécanique »), ou tous (null). */
export const THEME_FILTERS = [...JUMP_THEME_NAMES, "sans"] as const;
export type ThemeFilter = (typeof THEME_FILTERS)[number];

/** Filtre de la galerie (lot 7) : une étiquette, une famille et (lot 11) un thème, ou toutes (null). */
export interface GalleryFilter {
  tag: ModuleTag | null;
  family: string | null;
  theme?: ThemeFilter | null;
}

/**
 * Le morceau a-t-il une variante pour ce thème ? Un thème à mécanique (depuis le lot 13, les cinq) : les variantes qui lui sont réservées (la
 * mécanique) ; `sans` : les variantes de tous les thèmes (celles que tout niveau peut tirer).
 */
export function matchesTheme(m: ModuleInfo, theme: ThemeFilter | null): boolean {
  if (theme === null) return true;
  // Lot 12 : usine, glace, nuit et néon ont chacun leur mécanique : ne restent que leurs morceaux (et variantes mutées) ; lot 13 : la forêt aussi
  // (courants d'air) ; « sans » : ceux de tous les thèmes.
  if ((MECHANIC_THEMES as readonly string[]).includes(theme)) return m.variants.some((v) => v.theme === theme);
  return m.variants.some((v) => v.theme === null);
}

/** Le morceau passe-t-il le filtre ? */
export function matchesFilter(m: ModuleInfo, f: GalleryFilter): boolean {
  return (f.tag === null || m.tags.includes(f.tag)) && (f.family === null || m.family === f.family) && matchesTheme(m, f.theme ?? null);
}

/** Les familles du catalogue, dans l'ordre alphabétique, avec leur nombre de morceaux. */
export function galleryFamilies(order: readonly ModuleInfo[]): { family: string; count: number }[] {
  const n = new Map<string, number>();
  for (const m of order) n.set(m.family, (n.get(m.family) ?? 0) + 1);
  return [...n].map(([family, count]) => ({ family, count })).sort((a, b) => (a.family < b.family ? -1 : 1));
}

/** Le morceau qui suit `id` dans la galerie (le premier après le dernier). */
export function nextModule(id: string): string {
  const order = galleryOrder();
  const k = order.findIndex((m) => m.id === id);
  return order[(k + 1) % order.length]!.id;
}

/** La solution stockée d'un morceau (variante, entrée), en rediffusion ; null s'il n'y en a pas pour cette version. */
export function solutionReplay(id: string, variant: number, entry: ModuleEntry): JumpReplay | null {
  const code = moduleSolutions(id, variant)?.[entry]?.code;
  if (!code) return null;
  try {
    return decodeReplay(code);
  } catch {
    return null;
  }
}

/**
 * Pas pour courir le couloir de lancement (départ à l'arrêt, droite tenue) jusqu'à l'endroit où part la solution en élan : ce que le temps
 * de référence ajoute quand on joue un morceau en élan (la solution, elle, part déjà lancée).
 */
export function launchTicks(id: string, variant: number): number {
  const run = buildModule(id, variant, { lancement: LAUNCH_TILES });
  const plain = buildModule(id, variant);
  // Dans le niveau à couloir, le départ du morceau sans couloir est `LAUNCH_TILES` colonnes plus loin, à la même place dans sa tuile.
  const target = initialAttempt(plain.level).player.x + LAUNCH_TILES * UNITS_PER_TILE;
  let s = initialAttempt(run.level);
  let t = 0;
  while (t < 600 && s.player.x < target) {
    s = stepAttempt(s, INPUT_RIGHT, run.level, DEFAULT_JUMP_PARAMS);
    t++;
  }
  return t;
}

/** Temps de référence à l'arrivée (pas) : la solution stockée, plus le couloir quand on joue en élan (`corridor`) ; null sans solution. */
export function referenceTicks(id: string, variant: number, entry: ModuleEntry, corridor = entry === "elan"): number | null {
  const s = moduleSolutions(id, variant)?.[entry];
  if (!s) return null;
  return corridor ? s.ticks + launchTicks(id, variant) : s.ticks;
}

// ——— Lot JC1 : le bac d'essai des canons (`?bac=canons`) ———

/**
 * Les onze morceaux à canons et à ennemis, **du plus simple au plus retors** : chacun dans la variante dont l'exigence mesurée (de 1 à 5) fait monter la courbe — deux à 1 (canon-sol, canon-gouttiere), deux
 * à 2 (ennemi-pont v1, canon-ennemi-ilot), deux à 3 (ennemi-promenade, canon-barrage v1), trois à 4 (canon-pluie v1, ennemi-ilots v3, canon-couloir v3), deux à 5 (canon-fosses v3, canon-croises v3).
 * Un test vérifie que l'exigence ne baisse jamais et que ce sont exactement les morceaux étiquetés `canon` ou `ennemi` du catalogue : un morceau de plus s'y ajoute (ou le test le dit).
 */
export const BAC_CANONS: readonly { id: string; variant: number }[] = [
  { id: "canon-sol", variant: 0 },
  { id: "canon-gouttiere", variant: 0 },
  { id: "ennemi-pont", variant: 1 },
  { id: "canon-ennemi-ilot", variant: 0 },
  { id: "ennemi-promenade", variant: 0 },
  { id: "canon-barrage", variant: 1 },
  { id: "canon-pluie", variant: 1 },
  { id: "ennemi-ilots", variant: 3 },
  { id: "canon-couloir", variant: 3 },
  { id: "canon-fosses", variant: 3 },
  { id: "canon-croises", variant: 3 },
];

/**
 * Lot JC2 : les quatorze morceaux du Désert, **du plus simple au plus retors** (exigences mesurées de 1 à 5) : sables, tourbillons, totems à boules de feu, scorpion, puis leurs mélanges.
 * Même règle que `BAC_CANONS` : l'exigence ne baisse jamais, et ce sont exactement les morceaux du thème `desert` du catalogue (un test le vérifie).
 */
export const BAC_DESERT: readonly { id: string; variant: number }[] = [
  { id: "desert-gue", variant: 0 },
  { id: "desert-dunes", variant: 0 },
  { id: "desert-idole", variant: 0 },
  { id: "desert-temple", variant: 0 },
  { id: "desert-arene", variant: 0 },
  { id: "desert-tombeau", variant: 0 },
  { id: "desert-nid", variant: 3 },
  { id: "desert-ilots", variant: 1 },
  { id: "desert-scorpion", variant: 0 },
  { id: "desert-relais", variant: 1 },
  { id: "desert-sanctuaire", variant: 0 },
  { id: "desert-galerie", variant: 0 },
  { id: "desert-tornade", variant: 3 },
  { id: "desert-puits", variant: 1 },
];

/**
 * Lot JM1 : les quatorze morceaux à plateformes en cercle, qui tombent ou qui montent, **du plus simple au plus retors** (exigences mesurées de 1 à 5) : manèges, dalles, ascenseurs, puis leurs
 * mélanges avec les canons, les patrouilleurs et le vent. Même règle que `BAC_CANONS` : l'exigence ne baisse jamais, et ce sont exactement les morceaux étiquetés `mobile` du catalogue (un test le vérifie).
 */
export const BAC_PLATEFORMES: readonly { id: string; variant: number }[] = [
  { id: "manege", variant: 0 },
  // Le canon tire vers le bas dans le vide du manège : il va jusqu'au bas de la grille (24 tuiles au plus) ; placé tôt, il ne voit pas le niveau grandir sous lui.
  { id: "manege-canon", variant: 2 },
  { id: "dalle-radeau", variant: 0 },
  { id: "monte-nacelle", variant: 0 },
  { id: "tour-ascenseurs", variant: 0 },
  { id: "dalles-escalier", variant: 0 },
  { id: "chute-vent", variant: 2 },
  { id: "manege-radeau", variant: 2 },
  { id: "lift-patrouilleur", variant: 0 },
  { id: "manege-montant", variant: 0 },
  { id: "monte-et-dalles", variant: 1 },
  { id: "dalles", variant: 1 },
  { id: "manege-double", variant: 2 },
  { id: "lift-travers", variant: 2 },
];

/**
 * Lot JM2 : les quinze morceaux du **mur accrocheur** (étiquette `accroche`) et de l'**inversion de gravité** (étiquette `gravite`), **découverte d'abord** : le morceau où l'on découvre la gravité (`envers-decouverte`), puis celui où
 * l'on découvre le mur marqué (`grimpe-douce`), puis du plus simple au plus retors (exigences mesurées de 1 à 5 ; l'exigence ne baisse plus après les deux morceaux de découverte). Ce sont exactement les morceaux étiquetés
 * `gravite` ou `accroche` du catalogue (un test le vérifie). Le canon est placé tôt : sa ligne de tir va jusqu'au bas de la grille (24 tuiles au plus), et un niveau qui grandit sous lui la refuserait.
 */
export const BAC_GRAVITE: readonly { id: string; variant: number }[] = [
  { id: "envers-decouverte", variant: 0 },
  { id: "grimpe-douce", variant: 0 },
  { id: "envers-canon", variant: 0 },
  { id: "envers-pics", variant: 0 },
  { id: "envers-fosses", variant: 0 },
  { id: "envers-vent", variant: 0 },
  { id: "envers-radeau", variant: 0 },
  { id: "grimpe-alternee", variant: 2 },
  { id: "grimpe-pics", variant: 0 },
  { id: "envers-alternance", variant: 0 },
  { id: "grimpe-haute", variant: 1 },
  { id: "envers-scie", variant: 2 },
  { id: "descente-accroche", variant: 0 },
  { id: "envers-chute", variant: 0 },
  { id: "grimpe-scie", variant: 0 },
];

/**
 * Lot JM3 : les seize morceaux des **ennemis et dangers nouveaux** (étiquettes `volant`, `sauteur`, `epineux`, `rocher`, `chaine`), **les cinq découvertes d'abord**, puis du plus simple au plus retors
 * (exigences mesurées de 1 à 5 ; un test le vérifie, et que ce sont exactement les morceaux étiquetés ainsi).
 */
export const BAC_ENNEMIS: readonly { id: string; variant: number }[] = [
  { id: "volant-decouverte", variant: 0 },
  { id: "sauteur-decouverte", variant: 0 },
  { id: "epineux-decouverte", variant: 1 },
  { id: "rocher-decouverte", variant: 0 },
  { id: "chaine-decouverte", variant: 0 },
  { id: "sauteur-couloir", variant: 0 },
  { id: "chaine-canon", variant: 0 },
  { id: "volant-pique", variant: 0 },
  { id: "sauteur-plafond", variant: 2 },
  { id: "epineux-ilots", variant: 2 },
  { id: "chaine-escalier", variant: 1 },
  { id: "rocher-nacelle", variant: 0 },
  { id: "bestiaire", variant: 1 },
  { id: "volant-cheminee", variant: 1 },
  { id: "volant-fosse", variant: 2 },
  { id: "rocher-marches", variant: 0 },
];

/** Les bacs d'essai connus, par nom (`?bac=`). */
export type BacName = "canons" | "desert" | "plateformes" | "gravite" | "ennemis";
export const BACS: Readonly<Record<BacName, readonly { id: string; variant: number }[]>> = { canons: BAC_CANONS, desert: BAC_DESERT, plateformes: BAC_PLATEFORMES, gravite: BAC_GRAVITE, ennemis: BAC_ENNEMIS };

/** Un bac assemblé : son niveau (points de passage entre les morceaux), son identifiant (clé de la mémoire) et ses morceaux (colonnes, exigence). */
export interface BuiltBac {
  level: Level;
  levelId: string;
  pieces: DailyPiece[];
  /** Le thème du bac quand `?theme=` n'en donne pas (lot JC2 : celui du Désert est le Désert). */
  theme: "desert" | null;
}

/**
 * Le bac `name` : les morceaux de `BACS[name]` assemblés comme ceux du niveau du jour (`assemble`, version courante de la simulation, sans voie lente) : un départ, un point de passage
 * entre deux morceaux, l'arrivée au bout. **Une seule horloge** (`withSingleClock`, la version courante) et la phase 0 pour chaque section : les cycles partent avec le chrono, sans attendre le joueur
 * (chaque morceau se passe à toute phase, en attendant au plus 12 s : c'est la preuve du solveur). Aucun thème : la peau est celle de `?theme=` ou du jour.
 */
export function buildBac(name: BacName): BuiltBac {
  const a = assemble(BACS[name], { simVersion: JUMP_SIM_VERSION });
  const level = parseLevel(withSingleClock(a.ascii, a.level.sections.map(() => 0), JUMP_SIM_VERSION));
  return { level, levelId: `bac-${name}`, pieces: a.pieces, theme: name === "desert" ? "desert" : null };
}
