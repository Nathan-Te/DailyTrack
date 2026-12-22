import { GRAMMAIRE_LOT57, REMPLACANTS_LOT57B } from "./grammaire";
import { reach, transition } from "./figuresOutils";
import { FIGURES_TC1 } from "./figuresTechniques";
import { FIGURES_VOLCAN } from "./figuresVolcan";
import { FIGURES_LAGON } from "./figuresLagon";
import { FIGURES_PLAQUES, FIGURES_PLAQUES_DUO } from "./figuresPlaques";
import { FIGURES_OBSTACLES } from "./figuresObstacles";
import { FIGURES_MURS } from "./figuresMurs";
import { exitDelta, parseTokenLu, type BlockSurface, type WidthLetter } from "./track";

// Lot 57b : `transition` et `reach` vivent dans `figuresOutils.ts` (la grammaire des sauts les lit, et `figures.ts` lit la grammaire : pas d'import circulaire).
export { reach, transition };

// Bibliothèque de figures (lot 20). Une figure est une courte suite de blocs avec une intention, un nom et une catégorie ;
// le générateur (generator.ts) assemble 5 à 7 figures par circuit, jamais deux fois la même. Chaque figure a des variantes :
// miroir (gauche / droite, tiré à la pose), largeur de la route (la figure s'y adapte), revêtement, niveau, longueur.
//
// Règles d'écriture d'une figure (elle se valide par le pilote — `figures.test.ts` — et par `npm run measure:generator`) :
// - elle commence par une ligne droite (de quoi se placer) et garde derrière elle assez de lignes droites pour freiner avant la
//   suivante : 2 derrière une plaque (`PAD_RUNOUT`), 5 derrière un super turbo (`TURBO_RUNOUT`), 3 derrière un saut court, 5 derrière
//   un saut long ou une cuve ;
// - un virage serré (1 cellule) ne se pose que sur une route étroite ou normale (la figure se rétrécit d'elle-même si besoin),
//   et jamais deux de suite ;
// - `build` renvoie `null` quand la variante demandée est impossible (largeur incompatible…) : le générateur en essaie une autre.

export type FigureCategory = "technique" | "saut" | "rapide" | "combo" | "cuve" | "relief";
export const FIGURE_CATEGORIES: readonly FigureCategory[] = ["technique", "saut", "rapide", "combo", "cuve", "relief"];

export interface FigureContext {
  /** Sens des virages de la figure : `L` est le premier virage, `R` l'autre (échangés par le miroir). */
  L: "L" | "R";
  R: "L" | "R";
  /** Mur latéral du même côté que `L` (« ML » si `L` est à gauche). */
  wall: "ML" | "MR";
  /** Largeur de la route à l'entrée de la figure. */
  width: WidthLetter;
  /** Numéro de variante, de 0 à `variants - 1`. */
  variant: number;
  /**
   * Lot 57b (v23) : le thème où la figure se pose (absent pour un essai, un scénario ou une mesure : toutes les variantes sont permises). Une variante qui n'a pas sa place dans
   * ce thème — l'herbe de course n'est qu'à la Campagne (lot 48), la glace qu'à la Banquise et au Col alpin — renvoie `null` : le générateur en essaie une autre.
   */
  theme?: string;
}

export interface Figure {
  /** Nom court, sans espace : celui de `?scenario=figure&f=…`. */
  name: string;
  label: string;
  category: FigureCategory;
  variants: number;
  /** Contient un vrai saut (vide), une cuve, un moteur coupé : plafonds de composition. */
  jump?: boolean;
  cuve?: boolean;
  cut?: boolean;
  /** Contient un super turbo / un virage relevé : le thème règle leur fréquence (`turboChance`, `bankChance`). */
  turbo?: boolean;
  banked?: boolean;
  /** Fait du dénivelé : le circuit en exige au moins une (et son premier relief fait au moins `MIN_RELIEF`), voir generator.ts. */
  relief?: boolean;
  /** Finit par un freinage franc : le virage suit un élan de plus de 60 m/s (plaque, super turbo, descente). Le circuit en exige deux (generator.ts). */
  braking?: boolean;
  /** Secondes hors plein gaz par passage, mesurées dans les circuits du jour (`npm run measure:generator`, § rythme par figure) : sert à préférer, à durée égale, les circuits où l'on lâche le gaz. */
  off: number;
  /** Poids de tirage (10 par défaut) : une figure qu'on veut moins souvent, ou qui ne sert que de complément. */
  weight?: number;
  /** Figure propre à des thèmes (lot 22) : elle ne sort que chez eux. */
  only?: readonly string[];
  /** Première version du générateur qui la tire (lot 48) : un générateur plus ancien ne la connaît pas (ses circuits ne changent pas). */
  since?: number;
  /**
   * Lot 58 (v22) : une famille de blocs nouveaux (bloc à effet, route bombée, virage relevé à 45°, tube de glace, mur roulable) — le générateur la pose telle
   * qu'elle est écrite (ni traits du biome, ni revêtement, ni bosses, ni rebords retirés, ni pente : ses blocs sont protégés).
   */
  bloc?: boolean;
  /**
   * Lot TM5 (v27) : une figure à mur (`WL` / `WR`, `/w`). Protégée comme une famille de blocs nouveaux (un mur n'a ni revêtement, ni bosses, ni bas-côté, ni pente, et ses voisins sont des droites
   * ordinaires) ; tirée au poids les autres jours (rarement), exigée les jours « murs ».
   */
  mur?: boolean;
  /**
   * Lot 57b (v23) : un saut ou une transition de la grammaire (grammaire.ts). Protégée comme une famille de blocs nouveaux (ni traits du biome, ni revêtement, ni bosses,
   * ni rebords retirés, ni pente) ; tirée par son tour (`Theme.figures.sauts` / `.transitions`), jamais au poids.
   */
  grammaire?: boolean;
  /** Lot 57b : le nombre de gestes que la figure demande en plus (approche, appel, vol, réception, sortie ; une transition : 1 ou 2) — le budget de technicité d'un circuit les additionne. */
  technicite?: number;
  /** Lot 57b : tous les blocs de la figure sont protégés des retouches du circuit fini (comme une famille du lot 58), pas seulement ses blocs spéciaux. */
  blindee?: boolean;
  /** Lot TC1 (v24) : une séquence technique (figuresTechniques.ts) — l'étiquette `enchainement` des poids de la v24. */
  enchainement?: boolean;
  build(c: FigureContext): string[] | null;
}

// --- Outils de notation -----------------------------------------------------------------------

/** Ajoute un modificateur (`g`, `t`, `h`, `b`) à un bloc de la notation, avant son repère éventuel. */
export function withMod(token: string, mod: string): string {
  if (!mod) return token;
  const [body, mark] = token.split("@");
  const next = body!.includes("/") ? body + mod : `${body}/${mod}`;
  return mark === undefined ? next : `${next}@${mark}`;
}

/** Largeur de la route à la fin d'une suite de blocs (les seuls blocs qui écrivent une largeur sont les transitions). */
export function widthAfter(tokens: readonly string[], width: WidthLetter): WidthLetter {
  let w = width;
  for (const t of tokens) {
    const m = /\/[^@]*?[enl]>([enl])/.exec(t);
    if (m) w = m[1] as WidthLetter;
  }
  return w;
}

const SURFACE_MOD: Record<BlockSurface, string> = { road: "", dirt: "t", ice: "g", grass: "h", sand: "s", turf: "z", sled: "q" };
export const surfaceMod = (s: BlockSurface) => SURFACE_MOD[s];
const on = (tokens: string[], mod: string) => tokens.map((t) => withMod(t, mod));
const rep = (token: string, n: number) => Array<string>(n).fill(token);

/** Lignes droites obligatoires après une plaque (poussée 30 m/s² pendant 0,9 s contre un frein de 40) : voir lot 7b. */
export const PAD_RUNOUT = 2;
/** Idem derrière un super turbo (poussée 42 m/s² pendant 1,5 s, jusqu'à 68 m/s). */
export const TURBO_RUNOUT = 5;
/** Lignes droites derrière un dos d'âne (la caisse décolle, le frein ne sert plus). */
export const CREST_RUNOUT = 3;
/** Lignes droites derrière une cuve : on en sort à plus de 55 m/s (retouche 18b). */
export const CUVE_RUNOUT = 4;
const JUMP_LANDING = 3;
const JUMP_LANDING_LONG = 5;

/**
 * Virage large derrière un saut ou une cuve (lot 20) : on les quitte à plus de 55 m/s, et sans virage ces figures se prendraient à plein
 * gaz du début à la fin. Il force un vrai freinage (mesuré : 1 à 2 s hors plein gaz au lieu de 0,2 s).
 */
const turned = (c: FigureContext): string[] => [`${c.L}2`, "S"];

const crest = (up: string, down: string) => [up, down, ...rep("S", CREST_RUNOUT)];

/**
 * Reliefs (lot 17), du plus doux au plus raide. `U` / `D` : un niveau (4 m) sur une cellule ; `U2` / `D2` et `U3` / `D3` : deux et trois
 * niveaux (pente 0,25 et 0,375). Un dos d'âne (`U2 D2`) fait décoller à haute vitesse : trois lignes droites derrière lui pour atterrir.
 */
export const HILLS_GENTLE: readonly (readonly string[])[] = [
  ["U", "U", "S", "D", "D"], // montée de deux niveaux, crête, descente
  ["U", "S", "D"],
  ["D", "S", "U"], // creux
  ["D", "D", "S", "U", "U"],
  ["U", "U", "U", "S", "D", "D", "D"], // trois niveaux, long
];
export const HILLS_STEEP: readonly (readonly string[])[] = [
  ["U2", "S", "D2"],
  ["U3", "S", "D3"],
  ["U2", "S", "D", "D", "D"], // montée raide, longue descente (rend un niveau de moins)
  ["U", "U", "S", "D2", "D"],
  ["D2", "S", "U2"],
  crest("U2", "D2"),
  crest("U3", "D3"),
  ["U3", "S", "D2", "D"],
  ["U2", "S", "S", "S", "D2"], // plateau surélevé : de la place pour une section sans rebords
  ["U3", "S", "S", "S", "D3"],
];

/** Hauteurs extrêmes atteintes par une suite de blocs partie de 0 (m), et son dénivelé net. */
export function extent(seg: readonly string[]): { hi: number; lo: number; net: number } {
  let y = 0;
  let hi = 0;
  let lo = 0;
  for (const t of seg) {
    const p = parseTokenLu(t);
    y += exitDelta(p.kind, p.rise);
    if (y > hi) hi = y;
    if (y < lo) lo = y;
  }
  return { hi, lo, net: y };
}
/** Dénivelé d'un relief (m) : sa hauteur la plus haute moins la plus basse. */
export const hillRise = (seg: readonly string[]): number => {
  const e = extent(seg);
  return e.hi - e.lo;
};

// --- Sauts (lot 17) ---------------------------------------------------------------------------

/**
 * Sauts : rampe `K`, vide `G` (32 m par cellule), réception. La voiture doit atteindre une vitesse minimale au bord de la rampe (voir
 * `jumpMinSpeed`, jump.ts), faute de quoi elle tombe ; les sauts longs partent d'une plaque (66 m/s) ou d'un super turbo (88 m/s).
 * - court : de la rampe au vide, atterrissage un niveau plus bas (fenêtre ≥ 33 m/s) ;
 * - plat : vide au niveau de la rampe, réception en descente, après une plaque (≥ 40 m/s) ;
 * - long : deux cellules de vide après un super turbo (≥ 58 m/s) ;
 * - long bas : deux cellules, atterrissage plus bas, après une plaque (≥ 52 m/s) ;
 * - haut : le bord d'en face est un niveau plus haut, après un super turbo (≥ 54 m/s).
 */
export type JumpKind = "short" | "flat" | "long" | "longDown" | "up";
export const JUMP_KINDS: readonly JumpKind[] = ["short", "flat", "long", "longDown", "up"];

/** Rampe, vide et réception d'un saut, sans la ligne droite d'élan ni le dégagement : `[élan, rampe + vide + réception]`. */
function jumpParts(kind: JumpKind, mod = ""): { run: string[]; air: string[] } {
  const s = (t: string) => withMod(t, mod);
  switch (kind) {
    case "short":
      return { run: ["S", "S", "S"].map(s), air: [s("K"), "GD"] };
    case "flat":
      return { run: [s("S"), "P", s("S")], air: [s("K"), "G", s("D")] };
    case "long":
      return { run: ["S", "T", "S", "S"], air: ["K", "G", "G", s("D")] };
    case "longDown":
      return { run: ["S", "P", "S"], air: ["K", "G", "GD", s("D")] };
    case "up":
      return { run: ["S", "T", "S", "S"], air: ["K", "GU"] };
  }
}
const landing = (kind: JumpKind) => (kind === "short" || kind === "flat" ? JUMP_LANDING : kind === "longDown" ? JUMP_LANDING_LONG - 1 : JUMP_LANDING_LONG);

/** Un saut complet avec son dégagement derrière (voir les fenêtres de vitesse ci-dessus). */
export function jumpCalm(kind: JumpKind, mod = ""): string[] {
  const { run, air } = jumpParts(kind, mod);
  return [...run, ...air, ...rep(withMod("S", mod), landing(kind))];
}

// --- Cuves (lot 18) ---------------------------------------------------------------------------

export function cuveCalm(kind: "bowl" | "wall", left: boolean, run = 6): string[] {
  const block = kind === "bowl" ? "V" : left ? "ML" : "MR";
  return ["S", ...rep(block, run), ...rep("S", CUVE_RUNOUT)];
}

// --- Portions rapides (lot 15) ----------------------------------------------------------------

export type Fast = "chain" | "drop" | "bank";
export function fastCalm(kind: Fast): string[] {
  switch (kind) {
    case "chain":
      return ["S", "T", "S", "S", "T", ...rep("S", TURBO_RUNOUT)];
    case "drop":
      return ["S", "P", "D", "D", "D", "D", "D", "D", ...rep("S", PAD_RUNOUT)];
    case "bank":
      return ["S", "T", ...rep("S", TURBO_RUNOUT)];
  }
}

// --- La bibliothèque --------------------------------------------------------------------------

/** Rétrécit si besoin pour qu'un virage serré tienne (la route large n'en porte pas), puis renvoie les blocs de transition. */
const toTight = (w: WidthLetter): string[] => (w === "l" ? reach("l", "n") : []);

export const FIGURES: readonly Figure[] = [
  // --- Techniques ---
  {
    name: "s-serre-large",
    label: "S serré-large",
    category: "technique",
    off: 0.8,
    variants: 2,
    build: (c) => [...toTight(c.width), "S", ...(c.variant === 0 ? [c.L, `${c.R}2`] : [`${c.L}2`, c.R]), "S"],
  },
  {
    name: "pincement",
    label: "Rétrécissement et virage",
    category: "technique",
    off: 1.3,
    variants: 2,
    build: (c) => (c.width === "e" ? null : ["S", ...reach(c.width, "e"), ...rep("S", c.variant), c.L, "S"]),
  },
  {
    name: "releve-contre",
    label: "Relevé puis plat inverse",
    category: "technique",
    off: 0.4,
    variants: 3,
    banked: true,
    build: (c) => ["S", ...[[`${c.L}2/b`, `${c.R}2`], [`${c.L}2/b`, `${c.R}2`, `${c.L}2`], [`${c.L}3/b`, `${c.R}2`]][c.variant]!, "S"],
  },
  {
    name: "epingle-terre",
    label: "Épingle large sur terre",
    category: "technique",
    off: 0.6,
    variants: 3,
    build: (c) => ["S/t", "S/t", ...on([[`${c.L}2`, `${c.L}2`], [`${c.L}3`, `${c.L}2`], [`${c.L}2`, `${c.L}3`]][c.variant]!, "t"), "S/t", "S"],
  },
  {
    name: "slalom-glace",
    label: "Slalom de glace",
    category: "technique",
    off: 4.2,
    variants: 2,
    build: (c) => ["S/g", ...on([`${c.L}2`, `${c.R}2`, ...(c.variant === 1 ? [`${c.L}2`] : [])], "g"), "S/g", "S"],
  },
  {
    name: "coupe-virage",
    label: "Moteur coupé avant un virage",
    category: "technique",
    off: 2.0,
    variants: 2,
    cut: true,
    build: (c) => ["S", "S", "C", "S", "S", ...(c.variant === 0 ? [`${c.L}2`] : [`${c.L}2`, `${c.R}2`]), "S"],
  },
  {
    name: "changement-revetement",
    label: "Changement de revêtement",
    category: "technique",
    off: 0.7,
    variants: 2,
    build: (c) => (c.variant === 0 ? ["S", `${c.L}2`, withMod(`${c.R}2`, "t"), "S/t", "S"] : ["S/t", "S/t", withMod(`${c.L}2`, "t"), `${c.R}2`, "S"]),
  },
  {
    name: "virage-descente",
    label: "Virage en descente",
    category: "technique",
    off: 0.9,
    variants: 3,
    relief: true,
    build: (c) => (c.variant === 0 ? ["S", "D", "D", `${c.L}2`, "S", "U", "U"] : c.variant === 1 ? ["S", "D", "D", "D", `${c.L}2`, "S", "U", "U", "U"] : ["S", "D", `${c.L}2`, "S", "U"]),
  },
  {
    name: "virage-aveugle",
    label: "Virage aveugle en haut d'une montée",
    category: "technique",
    off: 0.5,
    variants: 3,
    relief: true,
    build: (c) => (c.variant === 0 ? ["S", "U", "U", "S", `${c.L}2`, "D", "D", "S"] : c.variant === 1 ? ["S", "U2", "S", `${c.L}2`, "D2", "S"] : ["S", "U", "U", "U", `${c.L}2`, "D", "D", "D", "S"]),
  },
  {
    name: "crete-virage",
    label: "Crête puis virage",
    category: "technique",
    off: 0.4,
    variants: 2,
    relief: true,
    build: (c) => (c.variant === 0 ? ["S", ...crest("U2", "D2"), `${c.L}2`, "S"] : ["S", ...crest("U3", "D3"), `${c.L}2`, "S"]),
  },
  {
    name: "esse-relevee",
    label: "S relevé",
    category: "technique",
    off: 0.7,
    variants: 3,
    banked: true,
    build: (c) => ["S", ...(c.variant === 0 ? [`${c.L}2/b`, `${c.R}2/b`] : c.variant === 1 ? [`${c.L}2/b`, `${c.R}2`] : [`${c.L}2/b`, `${c.R}2/b`, `${c.L}2/b`]), "S"],
  },
  {
    name: "demi-tour-large",
    label: "Demi-tour large",
    category: "technique",
    off: 0.2,
    variants: 2,
    build: (c) => ["S", ...(c.variant === 0 ? [`${c.L}2`, `${c.L}2`] : [`${c.L}2`, `${c.L}2`, `${c.R}2`]), "S"],
  },
  {
    name: "etranglement-terre",
    label: "Étranglement et virage sur terre",
    category: "technique",
    off: 1.3,
    variants: 2,
    build: (c) => ["S/t", ...on(reach(c.width, "e"), "t"), ...rep("S/t", c.variant === 0 ? 1 : 2), `${c.L}/t`, "S"],
  },
  {
    name: "chicane-glace",
    label: "Chicane sur la glace",
    category: "technique",
    off: 5.1,
    variants: 2,
    build: (c) => ["S/g", ...(c.variant === 0 ? [`${c.L}2/g`, `${c.R}2/g`] : [`${c.L}2/g`, `${c.R}2/g`, `${c.L}2/g`]), "S/g", "S"],
  },
  {
    name: "freinage-epingle",
    label: "Gros freinage",
    category: "technique",
    off: 1.7,
    variants: 2,
    build: (c) => [...toTight(c.width), "S", ...(c.variant === 0 ? ["S", "S", "S"] : ["P", "S", "S", "S"]), c.L, "S"],
  },
  {
    name: "slalom-route",
    label: "Slalom",
    category: "technique",
    off: 0.8,
    variants: 3,
    banked: true,
    build: (c) => ["S", ...(c.variant === 0 ? [`${c.L}2`, `${c.R}2`, `${c.L}2`] : c.variant === 1 ? [`${c.L}2`, `${c.R}2`, `${c.L}2`, `${c.R}2`] : [`${c.L}2/b`, `${c.R}2/b`, `${c.L}2/b`]), "S"],
  },
  {
    name: "plaque-epingle",
    label: "Plaque puis épingle",
    category: "technique",
    off: 1.9,
    variants: 2,
    braking: true,
    build: (c) => [...toTight(c.width), "S", "P", ...rep("S", c.variant === 0 ? 3 : 4), c.L, "S"],
  },

  // --- Figures propres aux nouveaux thèmes (lot 22) ---
  {
    name: "paroi-long-saut",
    label: "Paroi rocheuse et long saut",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    cuve: true,
    only: ["canyon"],
    build: (c) => {
      const kind: JumpKind = c.variant === 0 ? "longDown" : "long";
      const { run, air } = jumpParts(kind);
      return ["S", ...rep(c.wall, 3), ...run, ...air, ...rep("S", landing(kind))];
    },
  },
  {
    name: "lacets",
    label: "Descente en lacets",
    category: "relief",
    off: 1.6,
    variants: 4,
    relief: true,
    only: ["col"],
    build: (c) =>
      c.variant === 3
        ? ["S", "U", `${c.L}2`, "U", `${c.R}2`, "U", `${c.L}2`, "S"] // la même route, prise en montée : rend de la hauteur quand le circuit est déjà bas
        : c.variant === 0
        ? ["S", "D", `${c.L}2`, "D", `${c.R}2`, "D", `${c.L}2`, "S"]
        : c.variant === 1
          ? ["S", "D", "D", `${c.L}2`, `${c.L}2`, "D", "D", `${c.R}2`, `${c.R}2`, "S"]
          : ["S", "D2", "S", `${c.L}2`, `${c.L}2`, "D", "S"],
  },
  {
    name: "chicane-angles",
    label: "Chicane d'angles droits",
    category: "technique",
    off: 2.0,
    variants: 2,
    only: ["ville"],
    build: (c) => [...toTight(c.width), "S", c.L, "S", c.R, ...(c.variant === 0 ? [] : ["S", c.L]), "S"],
  },
  {
    name: "u-urbain",
    label: "Demi-tour urbain",
    category: "technique",
    off: 1.6,
    variants: 2,
    only: ["ville"],
    build: (c) => [...toTight(c.width), "S", ...(c.variant === 0 ? ["S", c.L, "S", c.L] : [c.L, "S", "S", c.L]), "S"],
  },
  // Lot 48 : l'herbe de course (`/z`), propres à la Campagne et au générateur v17 (`since`).
  {
    name: "ample-herbe",
    label: "Virage ample en herbe",
    category: "technique",
    off: 0.3,
    variants: 2,
    only: ["campagne"],
    since: 17,
    build: (c) => (c.variant === 0 ? ["S/z", `${c.L}3/z`, "S/z", "S"] : ["S/z", "S/z", `${c.L}3/z`, `${c.R}2/z`, "S/z", "S"]),
  },
  {
    name: "chicane-herbe",
    label: "Chicane herbe-route",
    category: "technique",
    off: 0.6,
    variants: 2,
    only: ["campagne"],
    since: 17,
    build: (c) => (c.variant === 0 ? ["S", `${c.L}2`, `${c.R}2/z`, "S/z", "S"] : ["S/z", `${c.L}2/z`, `${c.R}2`, "S", "S"]),
  },
  {
    name: "droite-herbe",
    label: "Ligne droite d'herbe",
    category: "technique",
    off: 0.5,
    variants: 2,
    only: ["campagne"],
    since: 17,
    build: (c) => ["S", `${c.L}2`, ...rep("S/z", 3 + c.variant), c.variant === 0 ? `${c.R}2` : `${c.L}2`, "S"],
  },

  // Lot 49 : les nouveautés (générateur v18, `since`). Des sauts sans plaque devant (l'élan compte), une réception dans un virage, et des figures
  // propres à un thème (bosses de terre, rues en escalier, route sans rebords, dévers, falaise). Chacune a son scénario (`?scenario=figure-<nom>`).
  {
    name: "saut-sortie-virage",
    label: "Saut à l'élan, en sortie de virage",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    since: 18,
    // Sans plaque, on quitte la réception sous la pointe du plat (≈ 45 m/s) : pas de virage large imposé derrière (`turned` vise les sorties à plus de 55 m/s).
    build: (c) => (c.variant === 0 ? ["S", `${c.L}3`, "S", "S", "K", "GD", ...rep("S", JUMP_LANDING)] : ["S", `${c.L}2`, "S", "S", "S", "S", "K", "G", "D", ...rep("S", JUMP_LANDING)]),
  },
  {
    name: "tremplin-releve",
    label: "Tremplin en sortie de relevé",
    category: "saut",
    off: 0.6,
    variants: 2,
    jump: true,
    banked: true,
    since: 18,
    // Sans plaque, comme le saut à l'élan : pas de virage imposé derrière la réception.
    build: (c) => ["S", c.variant === 0 ? `${c.L}2/b` : `${c.L}3/b`, "K", "GD", ...rep("S", JUMP_LANDING)],
  },
  {
    name: "chicane-tremplin",
    label: "Chicane avant le tremplin",
    category: "saut",
    off: 1.0,
    variants: 2,
    jump: true,
    since: 18,
    build: (c) => [...toTight(c.width), "S", ...(c.variant === 0 ? [`${c.L}2`, `${c.R}2`, "S", "S"] : [c.L, `${c.R}2`, "S", "S"]), "K", "GD", ...rep("S", JUMP_LANDING)],
  },
  {
    name: "reception-virage",
    label: "Réception dans un virage",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    since: 18,
    build: (c) => ["S", "S", "S", "K", "GD", `${c.L}3`, ...(c.variant === 0 ? [] : [`${c.R}2`]), "S"],
  },
  {
    name: "saut-glace",
    label: "Saut vers la glace",
    category: "saut",
    off: 2.0,
    variants: 2,
    jump: true,
    only: ["banquise", "col"],
    since: 18,
    build: (c) => (c.variant === 0 ? ["S", "S", "S", "K", "GD", "S/g", "S/g", "S/g", "S/g", `${c.L}2/g`, "S/g", "S"] : ["S", "P", "S", "K", "G", "D/g", "S/g", "S/g", "S", `${c.L}2`, "S"]),
  },
  {
    name: "saut-falaise",
    label: "Saut de la falaise",
    category: "saut",
    off: 1.0,
    variants: 2,
    jump: true,
    only: ["canyon"],
    since: 18,
    build: (c) => ["S", "P", "S", "K", "G", "GD2", "D", "S", "S", "S", "S", c.variant === 0 ? `${c.L}2` : `${c.L}3`, "S"],
  },
  {
    name: "bosses-terre",
    label: "Bosses en série sur la terre",
    category: "technique",
    off: 0.6,
    variants: 2,
    only: ["rallye"],
    since: 18,
    build: (c) => (c.variant === 0 ? ["S/t", "B/t", "B/t", "B/t", "S/t", `${c.L}2/t`, "S"] : ["S/t", "B/t", "S/t", "B/t", "B/t", "S/t", `${c.L}2/t`, "S"]),
  },
  {
    name: "demi-tour-mixte",
    label: "Demi-tour qui change de revêtement",
    category: "technique",
    off: 0.7,
    variants: 2,
    only: ["rallye", "campagne"],
    since: 18,
    build: (c) => (c.variant === 0 ? ["S", `${c.L}2`, `${c.L}2/t`, "S/t", "S"] : ["S/t", `${c.L}2/t`, `${c.L}2`, "S", "S"]),
  },
  {
    name: "demi-tour-glace",
    label: "Demi-tour qui passe sur la glace",
    category: "technique",
    off: 2.0,
    variants: 2,
    only: ["banquise", "col"],
    since: 18,
    build: (c) => (c.variant === 0 ? ["S/g", `${c.L}2/g`, `${c.L}2`, "S", "S"] : ["S", `${c.L}2`, `${c.L}2/g`, "S/g", "S"]),
  },
  {
    name: "rues-en-escalier",
    label: "Rues en escalier",
    category: "technique",
    off: 1.4,
    variants: 2,
    relief: true,
    only: ["ville"],
    since: 18,
    build: (c) => (c.variant === 0 ? [...toTight(c.width), "S", "D", c.L, "S", "D", `${c.R}2`, "S"] : ["S", "D", `${c.L}2`, "S", "D", `${c.R}2`, "S", "D", "S"]),
  },
  {
    name: "fil-du-rasoir",
    label: "Fil du rasoir",
    category: "technique",
    off: 0.5,
    variants: 2,
    only: ["nuit"],
    since: 18,
    build: (c) => ["S", ...reach(c.width, "e"), ...(c.variant === 0 ? ["S/o", "S/o", `${c.L}2/o`, "S/o"] : ["S/o", `${c.L}2/o`, `${c.R}2/o`, "S/o"]), "S"],
  },
  {
    name: "devers-descente",
    label: "Virages relevés en descente",
    category: "technique",
    off: 0.5,
    variants: 2,
    relief: true,
    banked: true,
    only: ["col"],
    since: 18,
    build: (c) => (c.variant === 0 ? ["S", "D", `${c.L}2/b`, "D", `${c.R}2/b`, "S"] : ["S", "D2", "S", `${c.L}3/b`, "D", "S"]),
  },

  // --- Sauts ---
  {
    name: "saut-simple",
    label: "Saut",
    category: "saut",
    off: 1.0,
    variants: 5,
    jump: true,
    build: (c) => [...jumpCalm(JUMP_KINDS[c.variant]!), ...turned(c)],
  },
  {
    name: "saut-terre",
    label: "Saut sur la terre",
    category: "saut",
    off: 0.7,
    variants: 2,
    jump: true,
    build: (c) => [...toTight(c.width), ...jumpCalm(c.variant === 0 ? "short" : "flat", "t"), ...turned(c)],
  },
  {
    name: "saut-virage",
    label: "Saut et virage",
    category: "saut",
    off: 0.6,
    variants: 3,
    jump: true,
    build: (c) =>
      c.variant === 0
        ? [...jumpParts("short").run, "K", "GD", "S", "S", "S", `${c.L}2`, "S"]
        : c.variant === 1
          ? [...toTight(c.width), ...jumpParts("flat").run, "K", "G", "D", "S", "S", `${c.L}2`, "S"]
          : [...toTight(c.width), ...jumpParts("flat").run, "K", "G", "D", "S", "S", `${c.R}2`, `${c.L}2`, "S"],
  },
  {
    name: "saut-releve",
    label: "Saut vers un virage relevé",
    category: "saut",
    off: 0.6,
    variants: 2,
    jump: true,
    banked: true,
    build: (c) => [...jumpParts("flat").run, "K", "G", "D", "S", "S", c.variant === 0 ? `${c.L}2/b` : `${c.L}3/b`, "S"],
  },
  {
    name: "saut-cuve",
    label: "Saut dans une cuve",
    category: "saut",
    off: 0.1,
    weight: 2,
    variants: 2,
    jump: true,
    cuve: true,
    build: (c) => [...jumpParts("flat").run, "K", "G", "D", "S", ...rep("V", c.variant === 0 ? 5 : 6), ...rep("S", CUVE_RUNOUT)],
  },
  {
    name: "saut-etroit",
    label: "Saut vers une section étroite",
    category: "saut",
    off: 0.1,
    variants: 2,
    jump: true,
    build: (c) => {
      const run = c.variant === 0 ? jumpParts("short") : jumpParts("flat");
      return [...reach(c.width, "l"), ...run.run, ...run.air, "S", ...reach("l", "e"), "S"];
    },
  },
  {
    name: "saut-niveau-epingle",
    label: "Saut de niveau vers une épingle",
    category: "saut",
    off: 2.0,
    variants: 2,
    jump: true,
    build: (c) => [...toTight(c.width), ...jumpParts("longDown").run, "K", "GD2", "D", "S", ...(c.variant === 0 ? [`${c.L}2`, `${c.L}2`] : [`${c.L}3`, `${c.L}2`]), "S"],
  },
  {
    name: "saut-plaque",
    label: "Plaque à la réception",
    category: "saut",
    off: 1.2,
    variants: 2,
    jump: true,
    build: (c) => [...jumpParts("short").run, "K", "GD", ...(c.variant === 0 ? ["P"] : ["S", "P"]), ...rep("S", 3), ...turned(c)],
  },
  {
    name: "double-saut",
    label: "Double saut",
    category: "saut",
    off: 0.6,
    variants: 2,
    jump: true,
    build: (c) => (c.variant === 0 ? [...jumpParts("flat").run, "K", "G", "D", "S", "S", "K", "GD", ...rep("S", 3)] : [...jumpParts("longDown").run.slice(0, 3), "K", "GD", "S", "S", "S", "K", "GD", ...rep("S", 3)]).concat(turned(c)),
  },
  {
    name: "saut-paroi",
    label: "Saut en sortie de paroi",
    category: "saut",
    off: 0.1,
    variants: 2,
    jump: true,
    cuve: true,
    build: (c) => ["S", ...rep(c.wall, c.variant === 0 ? 4 : 5), "S", "K", "GD", ...rep("S", 3)],
  },

  // --- Rapides ---
  {
    name: "chaine-turbo",
    label: "Turbos enchaînés",
    category: "rapide",
    off: 2.9,
    variants: 3,
    turbo: true,
    braking: true,
    build: (c) => (c.variant === 0 ? [...fastCalm("chain"), `${c.L}2`, "S"] : c.variant === 1 ? (c.width === "e" ? null : [...toTight(c.width), ...fastCalm("chain"), c.L, "S"]) : [...fastCalm("chain"), `${c.L}2`, `${c.R}2`, "S"]),
  },
  {
    name: "descente-plaque",
    label: "Plaque en haut d'une descente",
    category: "rapide",
    off: 1.4,
    variants: 3,
    relief: true,
    braking: true,
    build: (c) => (c.variant === 0 ? [...fastCalm("drop"), `${c.L}2`, "S"] : c.variant === 1 ? ["S", "P", "D", "D", "D", "D", ...rep("S", PAD_RUNOUT), `${c.L}2`, "S"] : [...fastCalm("drop"), `${c.L}2`, `${c.R}2`, "S"]),
  },
  {
    name: "turbo-courbe",
    label: "Turbo puis grande courbe relevée",
    category: "rapide",
    off: 1.7,
    variants: 4,
    turbo: true,
    banked: true,
    build: (c) => [...fastCalm("bank"), c.variant === 0 ? `${c.L}2/b` : c.variant === 3 ? `${c.L}2` : `${c.L}3/b`, "S", ...(c.variant === 2 ? [`${c.R}3/b`, "S"] : [])],
  },
  {
    name: "plaque-virage",
    label: "Plaque puis virage",
    category: "rapide",
    off: 1.3,
    variants: 2,
    braking: true,
    build: (c) => ["S", "P", ...rep("S", PAD_RUNOUT), ...(c.variant === 0 ? [`${c.L}2`] : [`${c.L}2`, `${c.R}2`]), "S"],
  },

  // --- Combinaisons ---
  {
    name: "turbo-saut-releve",
    label: "Turbo, saut, virage relevé",
    category: "combo",
    off: 1.0,
    variants: 2,
    jump: true,
    turbo: true,
    banked: true,
    build: (c) => [...jumpParts("long").run, ...jumpParts("long").air, ...rep("S", 4), c.variant === 0 ? `${c.L}2/b` : `${c.L}3/b`, "S"],
  },
  {
    name: "descente-cuve-saut",
    label: "Descente, cuve, saut",
    category: "combo",
    off: 0.3,
    variants: 2,
    jump: true,
    cuve: true,
    build: (c) => ["S", "D", "S", ...rep("V", c.variant === 0 ? 5 : 6), "S", "K", "GD", ...rep("S", 3)],
  },
  {
    name: "turbo-epingle",
    label: "Turbo puis épingle",
    category: "combo",
    off: 2.1,
    variants: 2,
    turbo: true,
    braking: true,
    build: (c) => [...toTight(c.width), "S", "T", ...rep("S", c.variant === 0 ? TURBO_RUNOUT : TURBO_RUNOUT + 1), c.L, "S"],
  },
  {
    name: "glace-coupe-virage",
    label: "Glace, moteur coupé, virage",
    category: "combo",
    off: 4.0,
    variants: 2,
    cut: true,
    build: (c) => ["S/g", "S/g", "C", "S", "S", ...on(c.variant === 0 ? [`${c.L}2`] : [`${c.L}2`, `${c.R}2`], "g"), "S/g", "S"],
  },

  // --- Cuves ---
  {
    name: "cuve-droite",
    label: "Cuve",
    category: "cuve",
    off: 0.3,
    variants: 2,
    cuve: true,
    build: (c) => [...cuveCalm("bowl", c.L === "L", c.variant === 0 ? 6 : 5), ...turned(c)],
  },
  {
    name: "mur-lateral",
    label: "Mur latéral",
    category: "cuve",
    off: 0.3,
    variants: 2,
    cuve: true,
    build: (c) => [...cuveCalm("wall", c.L === "L", c.variant === 0 ? 6 : 5), ...turned(c)],
  },
  {
    name: "virage-cuve",
    label: "Virage en cuve",
    category: "cuve",
    off: 0.2,
    variants: 2,
    cuve: true,
    build: (c) => ["S", c.variant === 0 ? `${c.L}2/c` : `${c.L}3/c`, ...rep("S", CUVE_RUNOUT)],
  },

  // --- Reliefs ---
  {
    name: "colline-douce",
    label: "Colline",
    category: "relief",
    off: 0.2,
    weight: 3,
    variants: HILLS_GENTLE.length,
    relief: true,
    build: (c) => ["S", ...HILLS_GENTLE[c.variant]!],
  },
  {
    name: "colline-raide",
    label: "Colline raide",
    category: "relief",
    off: 0.2,
    weight: 3,
    variants: HILLS_STEEP.length,
    relief: true,
    build: (c) => ["S", ...HILLS_STEEP[c.variant]!],
  },

  // --- Lot 58 (générateur v22) : les familles gardées par Nathan, chacune dans ses thèmes (`only`). **Un bloc à effet vit dans sa figure** : la bande, ce
  // qu'on y fait sous l'effet, puis la remise à zéro (`E0`) **avant** ce qui demanderait le volant, le frein ou une réception douce — rien ne déborde sur
  // la figure suivante, jamais deux effets à la fois, jamais d'effet à l'arrivée (règles d'équité : `fauteEffets`, generator.ts). ---
  {
    name: "effet-direction",
    label: "Direction bloquée",
    category: "technique",
    off: 0.2,
    variants: 2,
    only: ["stade", "nuit", "ville"],
    since: 22,
    bloc: true,
    // Sortir aligné du virage avant le portique violet : 1,5 s volant inerte en ligne droite, la remise à zéro, puis le virage suivant.
    build: (c) => (c.variant === 0 ? ["S", `${c.L}2`, "Ed", "S", "S", "E0", `${c.R}2`, "S"] : ["S", `${c.L}3`, "Ed", "S", "S", "E0", `${c.L}2`, "S"]),
  },
  {
    name: "effet-freins",
    label: "Freins coupés",
    category: "technique",
    off: 0.8,
    variants: 2,
    only: ["stade", "canyon", "volcan", "lagon"],
    since: 22,
    bloc: true,
    // 3 s sans frein : lever le pied tôt pour un virage large (jamais un serré), puis la remise à zéro.
    build: (c) => (c.variant === 0 ? ["S", "S", "Ef", "S", "D", `${c.L}2`, "S", "E0", "S"] : ["S", "Ef", "S", "S", `${c.L}2`, `${c.R}2`, "S", "E0", "S"]),
  },
  {
    name: "effet-regulateur",
    label: "Régulateur",
    category: "technique",
    off: 0.2,
    variants: 2,
    only: ["stade", "ville"],
    since: 22,
    bloc: true,
    // 4 s à la vitesse de sortie d'un virage, gaz et frein sans effet : on ne fait que tourner (un virage de la même taille, une bosse), puis la remise à
    // zéro. La vitesse tenue est celle que le virage d'avant permet : celui d'après se passe à cette vitesse (règle d'équité, `fauteEffets`).
    build: (c) => (c.variant === 0 ? ["S", `${c.L}2`, "Er", "S", "U", "D", `${c.R}2`, "S", "E0", "S"] : ["S", `${c.L}3`, "Er", "S", `${c.R}3`, "S", "E0", "S"]),
  },
  {
    name: "effet-fragile",
    label: "Voiture fragile",
    category: "saut",
    jump: true,
    off: 0.3,
    variants: 2,
    only: ["rallye"],
    since: 22,
    bloc: true,
    // 8 s de voiture fragile : des sauts et des bosses à poser à plat (jamais une chute de deux niveaux ni un saut après une plaque), puis la remise à zéro.
    build: (c) => (c.variant === 0 ? ["S", "Ex", "S", "K", "GD", "S", "S", "E0", "S"] : ["S", "Ex", "S/u", "S/u", "J", "S", "E0", "S"]),
  },
  {
    name: "route-bombee",
    label: "Route bombée",
    category: "technique",
    off: 0.5,
    variants: 2,
    only: ["nuit", "stade", "volcan", "lagon"],
    since: 22,
    bloc: true,
    // Une chaussée arrondie sans rebords : le sommet porte, les côtés font glisser vers le vide (elle naît et meurt sur une droite).
    build: (c) => (c.variant === 0 ? ["S", "S/a", "S/a", `${c.L}2/a`, "S/a", "S/a", "S"] : ["S", "S/a", "S/a", `${c.L}3/a`, "S/a", `${c.R}2/a`, "S/a", "S"]),
  },
  {
    name: "releve-fort",
    label: "Virages relevés à 45°",
    category: "rapide",
    off: 0.1,
    variants: 2,
    banked: true,
    only: ["stade", "canyon"],
    since: 22,
    bloc: true,
    // Des amples relevés à 45° (l'ample seulement : sur un large, la voiture décolle), à fond, plaqué.
    build: (c) => (c.variant === 0 ? ["S", `${c.L}3/f`, "S", `${c.R}3/f`, "S"] : ["S", `${c.L}3/f`, `${c.R}3/f`, "S"]),
  },
  {
    name: "tube-glace",
    label: "Tube de glace",
    category: "cuve",
    cuve: true,
    off: 0.2,
    variants: 2,
    only: ["banquise"],
    since: 22,
    bloc: true,
    // Façon bobsleigh : des cuves sur la glace de piste, on monte sur la paroi extérieure des virages (court : la Banquise est déjà la plus lente des thèmes).
    build: (c) => (c.variant === 0 ? ["S", "V/q", `${c.L}2/cq`, "V/q", "S"] : ["S", `${c.L}2/cq`, `${c.R}2/cq`, "S"]),
  },
  {
    name: "mur-roulable",
    label: "Mur roulable",
    category: "cuve",
    cuve: true,
    off: 0,
    variants: 2,
    only: ["stade"],
    since: 22,
    bloc: true,
    // Un mur latéral dont le fond disparaît : monter sur la paroi (trois murs latéraux) avant le vide, la longer, redescendre.
    build: (c) => ["S", c.wall, c.wall, c.wall, ...Array<string>(c.variant === 0 ? 3 : 4).fill(`${c.wall}/m`), c.wall, c.wall, "S"],
  },
  // Lot 57b (générateur v23) : les sauts et les transitions de la grammaire (grammaire.ts) sont des figures.
  ...GRAMMAIRE_LOT57,
  ...REMPLACANTS_LOT57B,
  // Lot TC1 (générateur v24) : les séquences techniques (figuresTechniques.ts).
  ...FIGURES_TC1,
  // Lot TT1 : les figures du Volcan (figuresVolcan.ts ; `only: ["volcan"]`, thème hors rotation).
  ...FIGURES_VOLCAN,
  // Lot TT2 : les figures du Lagon (figuresLagon.ts ; `only: ["lagon"]`, thème hors rotation).
  ...FIGURES_LAGON,
  // Lot TM1 (générateur v25) : les plaques spéciales (figuresPlaques.ts).
  ...FIGURES_PLAQUES,
  ...FIGURES_PLAQUES_DUO,
  // Lot TM2 (générateur v26) : les obstacles animés (figuresObstacles.ts).
  ...FIGURES_OBSTACLES,
  // Lot TM5 (générateur v27) : les murs (figuresMurs.ts).
  ...FIGURES_MURS,
];

export const FIGURE_NAMES: readonly string[] = FIGURES.map((f) => f.name);
/** Les nouveautés du lot 49 (générateur v18) : la page `?scenario=figures` les liste, chacune a son scénario `?scenario=figure-<nom>`. */
export const FIGURES_LOT49: readonly string[] = FIGURES.filter((f) => f.since === 18).map((f) => f.name);
/** Lot 58 : les familles de blocs nouveaux (générateur v22). */
export const FIGURES_LOT58: readonly string[] = FIGURES.filter((f) => f.bloc && f.since === 22).map((f) => f.name);
/** Lot TM1 : les figures des plaques spéciales (générateur v25) ; chacune a son scénario `?scenario=figure-<nom>`, et `?scenario=plaques` les enchaîne. */
/** Lot TM2 : les figures des obstacles animés (générateur v26) ; chacune a son scénario `?scenario=figure-<nom>`, et `?scenario=obstacles` les enchaîne. */
export const FIGURES_OBSTACLES_NOMS: readonly string[] = FIGURES_OBSTACLES.map((f) => f.name);
export const FIGURES_PLAQUES_NOMS: readonly string[] = FIGURES_PLAQUES.map((f) => f.name);
export const FIGURES_PLAQUES_DUO_NOMS: readonly string[] = FIGURES_PLAQUES_DUO.map((f) => f.name);
/** Lot TC1 : les séquences techniques (générateur v24) ; chacune a son scénario `?scenario=figure-<nom>`, et `?scenario=techniques` les enchaîne. */
export const FIGURES_TC1_NOMS: readonly string[] = FIGURES.filter((f) => f.enchainement).map((f) => f.name);
const BY_NAME = new Map(FIGURES.map((f) => [f.name, f] as const));
export const figureByName = (name: string | null | undefined): Figure | null => (name ? (BY_NAME.get(name) ?? null) : null);

/** Contexte d'une figure : `left` = premier virage à gauche. */
export function figureContext(left: boolean, width: WidthLetter, variant: number, theme?: string): FigureContext {
  return { L: left ? "L" : "R", R: left ? "R" : "L", wall: left ? "ML" : "MR", width, variant, ...(theme ? { theme } : {}) };
}

/** Blocs d'une figure (variante et miroir donnés) à partir d'une route de la largeur `width`, ou `null` si impossible. */
export function buildFigure(f: Figure, left: boolean, width: WidthLetter, variant: number, theme?: string): string[] | null {
  return f.build(figureContext(left, width, variant, theme));
}

const lengths = new Map<string, number>();
/** Longueur moyenne d'une figure (blocs, sans la droite d'amorce), sur ses variantes à largeur normale : sert au budget de longueur du générateur. */
export function figureLength(f: Figure): number {
  let len = lengths.get(f.name);
  if (len === undefined) {
    const all: number[] = [];
    for (let v = 0; v < f.variants; v++) {
      const body = buildFigure(f, true, "n", v);
      if (body) all.push(body.length - 1);
    }
    len = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
    lengths.set(f.name, len);
  }
  return len;
}

// --- Durée estimée ---------------------------------------------------------------------------

/**
 * Secondes que le pilote met en moyenne sur un bloc (mesuré lot 20 : `scripts/probe-rhythm.ts`) : de quoi estimer la durée d'une figure sans
 * la faire rouler. Un virage large est lent (arc de 75 m pris sous la pointe), un super turbo rapide.
 */
const KIND_SECONDS: Record<string, number> = {
  straight: 0.7, curveL: 0.9, curveR: 0.9, wideL: 1.75, wideR: 1.75, grandL: 2.7, grandR: 2.7,
  up: 0.7, down: 0.6, bump: 0.7, jump: 0.7, kick: 0.7, gap: 0.65, boost: 0.6, turbo: 0.45, cut: 0.7,
};
const SURFACE_FACTOR: Record<BlockSurface, number> = { road: 1, dirt: 1.1, ice: 1.6, grass: 1.4, sand: 1.3, turf: 1.05, sled: 1.1 };

/** Lot TM2 : secondes que le pilote perd en moyenne devant un obstacle animé (il attend son créneau ; mesuré, `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md`). */
export const ATTENTE_OBSTACLE = 0.6;
/** Durée estimée (s) d'une suite de blocs. */
export function estimateSeconds(tokens: readonly string[]): number {
  let t = 0;
  for (const token of tokens) {
    const p = parseTokenLu(token);
    t += (KIND_SECONDS[p.kind] ?? 0.7) * SURFACE_FACTOR[p.surface] + (p.obstacle ? ATTENTE_OBSTACLE : 0);
  }
  return t;
}

const seconds = new Map<string, number>();
/** Durée estimée moyenne d'une figure (s), sans sa droite d'amorce, sur ses variantes à largeur normale. */
export function figureSeconds(f: Figure): number {
  let v = seconds.get(f.name);
  if (v === undefined) {
    const all: number[] = [];
    for (let k = 0; k < f.variants; k++) {
      const body = buildFigure(f, true, "n", k);
      if (body) all.push(estimateSeconds(body.slice(1)));
    }
    v = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
    seconds.set(f.name, v);
  }
  return v;
}

const tights = new Map<string, number>();
/** Virages serrés (une cellule) de la figure sur sa variante qui en a le moins, route normale : le générateur en plafonne le total par circuit (`MAX_TIGHT`). */
export function minTightTurns(f: Figure): number {
  let n = tights.get(f.name);
  if (n === undefined) {
    n = Infinity;
    for (let v = 0; v < f.variants; v++) {
      const body = buildFigure(f, true, "n", v);
      if (body) n = Math.min(n, body.filter((t) => /^[LR](\/|$)/.test(t)).length);
    }
    n = n === Infinity ? 0 : n;
    tights.set(f.name, n);
  }
  return n;
}
