import { HALF_PI, PI, cos, sin } from "./math";

// Un circuit est une suite de blocs posés sur une grille de cellules CELL × CELL. Chaque bloc est décrit
// dans un repère « canonique » (p, q) : q = avance le long du bloc (0 = entrée, CELL = sortie),
// p = côté gauche (CELL/2 = axe de la route). Le bloc est ensuite tourné selon son cap.
// Aucune trigonométrie sur les cellules : les rotations sont des quarts de tour, donc exactes.

export const CELL = 32; // mètres
/** Largeur de la route étroite (la largeur d'origine) ; la route des anciens circuits écrits à la main. */
export const ROAD_WIDTH = 14;
export const HALF_ROAD = ROAD_WIDTH / 2;
/**
 * Les trois largeurs de route (lot 12), en mètres, dans une cellule de 32 m. Attribut de bloc (`S/n`, `S/e>l`…) :
 * `e` étroite, `n` normale, `l` large. Un bloc sans largeur garde celle du bloc précédent (14 m au départ).
 */
export const ROAD_WIDTHS = { e: 14, n: 20, l: 26 } as const;
export type WidthLetter = keyof typeof ROAD_WIDTHS;
/** La plus large des routes : toujours dans la cellule (26 < 32), et la limite d'un virage serré (rayon intérieur 3 m). */
export const MAX_ROAD_WIDTH = ROAD_WIDTHS.l;
export const WALL_HEIGHT = 1.4; // les rebords arrêtent la voiture sous cette hauteur
export const SLOPE_RISE = 4; // dénivelé d'un bloc de pente
export const BUMP_HEIGHT = 1;
export const BUMP_HALF_LENGTH = 8;
export const JUMP_RISE = 3; // hauteur du tremplin
export const JUMP_LIP = 12; // position du bord du tremplin (le sol retombe d'un coup après)
/** Un niveau de relief, en mètres : montées et descentes se comptent en niveaux (lot 17). */
export const LEVEL = SLOPE_RISE;
/** Rampe de saut (bloc K) : plate jusqu'à cette abscisse, puis monte de `LEVEL` sur le reste de la cellule (pente 0,25, comme le tremplin J). */
export const KICK_START = 16;
/**
 * Cuves (lot 18) : un côté de la route se relève en quart de cercle (rayon `CUVE_RATIO` × demi-largeur) puis en paroi verticale
 * (`CUVE_LIP` m de plus), la route gardant sa largeur. La paroi monte en rampe depuis l'entrée et la sortie d'une cuve (`CUVE_RAMP` m
 * sur une droite, `CUVE_RAMP_ARC` de l'arc dans un virage), sauf si le bloc voisin la prolonge.
 */
export const CUVE_LEFT = 1;
export const CUVE_RIGHT = 2;
export const CUVE_RATIO = 0.65;
export const CUVE_LIP = 8;
export const CUVE_RAMP = 16;
/** Dans un virage, la rampe est une fraction de l'arc (la paroi monte sur ce tiers de chaque bout) : elle s'allonge avec la taille du virage. */
export const CUVE_RAMP_ARC = 0.3;
export const BOOST_HALF_WIDTH = 3.5;
export const BOOST_HALF_LENGTH = 4;
/** Profondeur sous la route la plus basse à partir de laquelle la voiture est perdue (m). */
export const FALL_DEPTH = 4;
/** Hauteur « sans sol » : le vide. */
export const NO_GROUND = -1e9;
/**
 * Bas-côtés (lot 21) : sur un bloc qui en a, la bande de revêtement du thème (herbe, terre et gravier, neige poudreuse) va du bord de
 * la route jusqu'à `SHOULDER_EDGE` m de l'axe (1 m avant le bord de la cellule), où un rebord ordinaire arrête la voiture. Sa largeur
 * dépend donc de la route : 8 m de chaque côté sur 14 m, 5 m sur 20 m, 2 m sur 26 m.
 */
export const SHOULDER_EDGE = CELL / 2 - 1;
/** Vibreurs (lot 21) : bandes de cette largeur (m) au bord intérieur et extérieur de la route dans un virage sur route ; même adhérence que la route. */
export const KERB_WIDTH = 1.5;
/**
 * Route bosselée (lot 21, modificateur `u`) : une « tôle ondulée » en travers de la route, des bosses de `RIPPLE_HEIGHT` m tous les
 * `RIPPLE_LENGTH` m, qui s'effacent sur la première et la dernière période du bloc (aucune marche avec le voisin).
 */
export const RIPPLE_HEIGHT = 0.15;
export const RIPPLE_LENGTH = 6;
/**
 * Lot 57 — la grammaire des sauts et des transitions. Dévers d'une droite (`S/i` : la route penche vers la gauche, `S/j` : vers la droite) :
 * pente en travers ; il naît et meurt sur un bloc (lissage cubique), jamais d'un coup. Virage en pente (`L2/+`, `R3/--`) : le virage monte
 * (descend) d'un niveau par signe, en lissage cubique de l'arc (pente nulle à l'entrée et à la sortie). Virage-tremplin (`L2/k`) : les
 * `CURVE_KICK` derniers mètres de l'arc montent d'un niveau (pente ≈ 0,25 sur l'axe, comme `K`).
 */
export const TILT_SLOPE = 0.25;
export const CURVE_KICK = 16;
/**
 * Lot 58 — des blocs plus complexes (inspirés de Trackmania pour les idées, jamais pour les fichiers ni les noms). Blocs à effet (`Ed`, `Ef`,
 * `Er`, `Ex`, `E0`) : une bande en travers de la route, de `FX_HALF_LENGTH` m de demi-longueur, comme le moteur coupé ; l'état est dans la
 * voiture (`CarState.fx`). Route bombée (`/a`) : la chaussée s'arrondit, sa pente au bord vaut `CROWN_SLOPE` (sans rebords). Virage très relevé
 * (`/f`, virage ample seulement : sur un large, le relevé monte de 10 m en 37 m d'arc et la voiture décolle hors de l'axe) : pente
 * `BANK_SLOPE_STEEP` (45°).
 */
export const FX_HALF_LENGTH = 2;
export const FX_NO_STEER = 1;
export const FX_NO_BRAKE = 2;
export const FX_CRUISE = 3;
export const FX_FRAGILE = 4;
export const FX_RESET = 5;
/** État seulement (jamais une bande) : la voiture fragile s'est cassée ; la course la renvoie au point de contrôle. */
export const FX_BROKEN = 6;
/**
 * Lot TM1 — les plaques spéciales. **Glissante** (`Eg`) : l'adhérence chute jusqu'au prochain point de contrôle ou à la plaque verte (`E0`), même sur la route ; son état
 * dure donc `FX_JUSQUAU_POINT` (pas restants négatifs : pas de compte à rebours). **Rebond** (`Eb`) : une impulsion vers le haut, sans état (un instant, pas une durée) ; elle ne
 * remplace donc pas l'effet en cours. Aucun ancien circuit n'en a : ni la physique ni les rediffusions d'avant ne changent (`SIM_VERSION` 14, règle du lot 48).
 */
export const FX_SLIPPERY = 7;
export const FX_BOUNCE = 8;
/** Valeur de `CarState.fxTicks` d'un effet qui dure jusqu'au prochain point de contrôle (ou jusqu'à `E0`) : jamais décomptée. */
export const FX_JUSQUAU_POINT = -1;
/** Lettres des blocs à effet : direction bloquée, freins coupés, régulateur, fragile, remise à zéro ; lot TM1 : glissante, rebond. */
export const EFFECT_LETTERS: Record<string, number> = { Ed: FX_NO_STEER, Ef: FX_NO_BRAKE, Er: FX_CRUISE, Ex: FX_FRAGILE, E0: FX_RESET, Eg: FX_SLIPPERY, Eb: FX_BOUNCE };
/**
 * Lot TM2 — **les obstacles animés** (`Ob` barrière, `Op` pistons, `Oc` portes coulissantes, `Ol` pont-levis) : un bloc droit à plat dont l'obstacle suit l'horloge du circuit
 * (`CarState.tick`, qui ne s'arrête pas à une reprise). `Ob/350` : le rythme (1 vif, 2 moyen, 3 lent), le décalage (0 à 9 dixièmes de période) puis **le côté du passage libre** (0 à gauche,
 * 1 à droite : **un obstacle ne barre jamais toute la route**, un côté reste toujours ouvert, voir `obstacles.ts`). Le mouvement, la collision et le
 * pilote sont dans `obstacles.ts` ; aucun ancien circuit n'en a (`SIM_VERSION` reste 14, règle du lot 48).
 */
export type ObstacleKind = "barriere" | "pistons" | "portes" | "levis";
export const OBSTACLE_LETTERS: Record<string, ObstacleKind> = { Ob: "barriere", Op: "pistons", Oc: "portes", Ol: "levis" };
export interface ObstacleSpec {
  kind: ObstacleKind;
  /** 1 vif, 2 moyen, 3 lent. */
  rythme: 1 | 2 | 3;
  /** Décalage de l'horloge, en dixièmes de période (0 à 9). */
  phase: number;
  /** Côté du passage libre en permanence : 0 à gauche, 1 à droite (le reste de la largeur est barré, par moments, par l'obstacle). */
  libre: 0 | 1;
}
export const CROWN_SLOPE = 0.4;
export const BANK_SLOPE_STEEP = 1;
/**
 * Lot TM4 — **les murs** : la route bascule de 90° (le mur), la voiture y roule sur le modèle du ruban (`murs.ts`, à la demande) au lieu de `stepCar`. `WL` / `WR` : une cellule droite de
 * mur à gauche / à droite ; **trois cellules au moins de suite** (rampe qui monte, tenue, rampe qui redescend : chaque rampe fait une cellule). `L2/w`, `R2/w`, `L3/w`, `R3/w` : un virage large
 * ou ample **relevé en mur du côté extérieur** (rampe sur 30 % de l'arc de chaque côté). **Le marqueur de modèle est le circuit** : la rediffusion ne change pas (voir `docs/regles/web/murs-lot-tm4.md`).
 */
export const MUR_LETTERS: Record<string, 1 | -1> = { WL: 1, WR: -1 };
/**
 * Lot TCG11 — **les loopings posés à la main** (campagne) : `QL` / `QR`, une cellule de section de looping dont la sortie se décale vers la gauche / la droite.
 * La section fait **exactement `LOOPING_CELLULES` cellules** de large `LOOPING_LARGEUR` m (`/e`), roulées sur le ruban de l'essai TM3 (`murs.ts`) : la voiture entre décalée
 * d'un côté et ressort sur l'axe. **Une plaque (`P`) est obligatoire** dans les trois blocs d'avant, sans point de passage entre elle et la section.
 */
export const LOOPING_LETTERS: Record<string, 1 | -1> = { QL: 1, QR: -1 };
export const LOOPING_CELLULES = 5;
export const LOOPING_LARGEUR = 14;
/** Rayon (m) de la boucle : celui de l'essai TM3 (37,7 m de haut). */
export const LOOPING_RAYON = 18;
/** Longueur (m) de chaque rampe d'un mur droit (une cellule) ; la rampe d'un virage est `MUR_RAMPE_ARC` de l'arc. */
export const MUR_RAMPE = CELL;
export const MUR_RAMPE_ARC = 0.3;
/** Sous la voiture, le sol d'une cellule de mur ne tient que sur ce porche (m) de l'entrée et de la sortie de la section : les roues avant (ou arrière) y sont encore au moment du passage au ruban. */
export const MUR_PORCHE = 1.8;

export type BlockKind = "straight" | "curveL" | "curveR" | "wideL" | "wideR" | "grandL" | "grandR" | "up" | "down" | "bump" | "jump" | "kick" | "gap" | "boost" | "turbo" | "cut";

/**
 * Revêtement d'un bloc (attribut du bloc, pas un bloc) : `road` est la référence. Le comportement de chaque revêtement
 * est dans `SURFACES` (world.ts). Ajouter un revêtement = `SIM_VERSION` +1.
 */
export type SurfaceKind = "road" | "dirt" | "ice" | "grass" | "sand" | "gravel" | "snow" | "kerb" | "turf" | "sled";
/**
 * Revêtements d'un bloc (attribut `S/t`…) ; `gravel` et `snow` ne sont que des bas-côtés, `kerb` le vibreur d'un virage. Le sable (lot 22) est les deux.
 * `turf` (lot 48, `S/z`) : l'herbe de course, une piste en herbe rapide où l'on glisse (jamais un bas-côté : l'herbe hors piste reste `grass`).
 */
export type BlockSurface = "road" | "dirt" | "ice" | "grass" | "sand" | "turf" | "sled";
/** Revêtement d'un bas-côté (lot 21) : herbe, terre et gravier, neige poudreuse ; sable (lot 22). */
export type ShoulderKind = "grass" | "gravel" | "snow" | "sand";
/**
 * Bord de la route (lot 21), attribut chaîné comme la largeur (`~h`, `~t`, `~p`, `~v`, `~r`) : un bas-côté (`ShoulderKind`), le vide
 * (`void` : sans rebords, comme le modificateur `o`) ou les rebords (`wall`, le défaut).
 */
export type EdgeKind = ShoulderKind | "void" | "wall";
/** Lettre de chaque bord dans la notation (`S/~h` : bas-côtés d'herbe à partir de ce bloc). */
export const EDGE_LETTERS: Record<string, EdgeKind> = { h: "grass", t: "gravel", p: "snow", s: "sand", v: "void", r: "wall" };
/** Lettre de chaque revêtement dans la notation texte (`S/t` : droite sur terre). */
export const SURFACE_LETTERS: Record<string, BlockSurface> = { t: "dirt", g: "ice", h: "grass", s: "sand", z: "turf", q: "sled" };
export type Mark = "start" | "checkpoint" | "finish";
export type Dir = 0 | 1 | 2 | 3;

export interface Block {
  index: number;
  /** Cellule d'entrée du bloc (un virage large occupe aussi des cellules voisines : voir `blockCells`). */
  cx: number;
  cz: number;
  /** Cap d'entrée : 0 = +z, 1 = +x, 2 = −z, 3 = −x (quart de tour vers la gauche à chaque pas). */
  dir: Dir;
  kind: BlockKind;
  /** Hauteur de la route à l'entrée du bloc. */
  y0: number;
  /** Dénivelé du bloc, de son entrée à sa sortie (m) : `LEVEL` × niveaux pour une montée ou une descente (lot 17), celui du vide pour un `gap`. */
  rise: number;
  /** Sans rebords (modificateur `o`, ou bord `~v`) : la voiture peut quitter la route par le côté et tomber. */
  open: boolean;
  /** Bas-côtés (lot 21) : bande de ce revêtement de chaque côté de la route, jusqu'à `SHOULDER_EDGE` ; `null` = rebords ou vide. */
  shoulder: ShoulderKind | null;
  /** Route bosselée (lot 21, modificateur `u`) : tôle ondulée en travers (voir `rippleAt`). */
  bumpy: boolean;
  mark?: Mark;
  /** Revêtement du bloc. */
  surface: BlockSurface;
  /** Virage relevé : la route s'incline vers l'extérieur (voir `bankAt`). */
  banked: boolean;
  /** Largeur de la route (m) à l'entrée et à la sortie du bloc ; différentes seulement sur un bloc de transition. */
  w0: number;
  w1: number;
  /** Cuve (lot 18) : côtés où la paroi monte jusqu'à la verticale, en bits (`CUVE_LEFT` | `CUVE_RIGHT`) ; 0 = pas de cuve. */
  cuve: number;
  /** Côtés dont la paroi continue celle du bloc précédent / se prolonge dans le suivant (pas de rampe de ce côté-là). */
  cuveIn: number;
  cuveOut: number;
  /**
   * Lot 57 (absents des blocs d'avant : leurs objets ne changent pas) — dévers d'une droite (`/i`, `/j`) : pente en travers à la sortie du
   * bloc (positive = le bord gauche plus haut) et à son entrée (`tilt0`, la sortie du bloc précédent) ; la route passe de l'une à l'autre en
   * lissage cubique (voir `liftAt`).
   */
  tilt?: number;
  tilt0?: number;
  /** Lot 57 — virage-tremplin (`/k`) : la fin du virage monte d'un niveau sur `CURVE_KICK` m, comme une rampe `K` ; on décolle en tournant. */
  ramp?: true;
  /** Lot 58 — bloc à effet (sur une droite : `Ed`, `Ef`…) : le code de l'effet (`FX_NO_STEER`…). */
  fx?: number;
  /** Lot 58 — route bombée (`/a`) : pente au bord à la sortie du bloc et à son entrée (chaînée comme le dévers). */
  crown?: number;
  crown0?: number;
  /** Lot 58 — virage très relevé (`/f`) : pente `BANK_SLOPE_STEEP` au lieu de celle du virage. */
  steep?: true;
  /** Lot 58b — mur roulable (`ML/m`, `MR/m`) : un mur latéral sans fond — on roule sur la paroi, ou l'on tombe. */
  floorless?: true;
  /** Lot TM2 — obstacle animé de ce bloc (`Ob`, `Op`, `Oc`, `Ol`) ; absent partout ailleurs. */
  obstacle?: ObstacleSpec;
  /** Lot TM4 — bloc de mur (`WL`, `WR`, `L2/w`…) : la route y est le ruban d'une section (`Track.murs`), pas le champ de hauteurs. */
  mur?: MurBloc;
}

/** Lot TM4 — ce qu'un bloc sait de son mur. `cote` : 1 mur à gauche, −1 à droite ; `section` : l'indice dans `Track.murs`. */
export interface MurBloc {
  cote: 1 | -1;
  virage: boolean;
  /** Lot TCG11 : un bloc de looping (`QL`, `QR`). */
  boucle?: true;
  section: number;
  premier: boolean;
  dernier: boolean;
}

/**
 * Lot TM4 — une section de mur : les données pures dont le modèle du ruban (`murs.ts`, chargé à la demande) construit la route. Le point d'entrée est sur l'axe, au bord du premier bloc ; le cap est celui de ce bloc.
 * `roulis` suit la convention du ruban (positif : le côté droit monte, le mur est à droite de la voiture). Rien de lourd ici : la table se construit à la demande.
 */
export interface SectionMur {
  de: number;
  a: number;
  dir: Dir;
  x: number;
  y: number;
  z: number;
  largeur: number;
  /** Longueur de l'axe (m) et angle total du virage (rad, positif à gauche ; 0 sur une droite). */
  l: number;
  virage: number;
  roulis: number;
  /** Rayon de l'axe d'un virage (m), 0 sur une droite. */
  rayon: number;
  montee: number;
  descente: number;
  /** Lot TCG11 : un looping ; 1 : la boucle se décale vers la gauche, −1 vers la droite. */
  boucle?: 1 | -1;
}

export interface Gate {
  kind: "checkpoint" | "finish";
  block: number;
  x: number;
  z: number;
  y: number;
  /** Direction de passage (vecteur unitaire). */
  fx: number;
  fz: number;
  yaw: number;
  /** Demi-largeur de la route à la porte (m). */
  halfWidth: number;
}

export interface Spawn {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Track {
  id: string;
  blocks: Block[];
  cells: Map<number, Block>;
  gates: Gate[];
  spawn: Spawn;
  /** Au-dessous de cette hauteur, la voiture est perdue (retour au dernier point de contrôle) ; le rendu y pose son sol lointain. */
  voidY: number;
  /**
   * Lot 58 : sur un circuit avec un virage très relevé (`/f`), dont le bord intérieur descend sous la route, la hauteur où la voiture est perdue (plus bas
   * que `voidY`, qui reste celle du rendu : le sol lointain et le décor ne bougent pas). Absente partout ailleurs.
   */
  fallY?: number;
  /** Lot TM4 : les sections de mur du circuit (absent pour tout circuit d'avant). */
  murs?: SectionMur[];
}

/** Lettre → type de bloc, dans la notation texte des circuits. */
export const BLOCK_LETTERS: Record<string, BlockKind> = {
  S: "straight",
  L: "curveL",
  R: "curveR",
  L2: "wideL",
  R2: "wideR",
  L3: "grandL",
  R3: "grandR",
  U: "up",
  D: "down",
  B: "bump",
  J: "jump",
  K: "kick",
  G: "gap",
  P: "boost",
  T: "turbo",
  C: "cut",
};
/**
 * Blocs de relief plus marqués (lot 17), `lettre → (type, dénivelé en m)` : `U2` / `U3` montent de 2 / 3 niveaux (8 / 12 m) sur
 * une cellule, `D2` / `D3` descendent d'autant. `GU` / `GD` / `GD2` sont un vide (`G`) dont l'autre bord est 1 niveau plus haut,
 * 1 niveau plus bas, 2 niveaux plus bas : le « saut avec changement de niveau ».
 */
export const RISE_LETTERS: Record<string, { kind: BlockKind; rise: number }> = {
  U2: { kind: "up", rise: 2 * SLOPE_RISE },
  U3: { kind: "up", rise: 3 * SLOPE_RISE },
  D2: { kind: "down", rise: -2 * SLOPE_RISE },
  D3: { kind: "down", rise: -3 * SLOPE_RISE },
  GU: { kind: "gap", rise: SLOPE_RISE },
  GD: { kind: "gap", rise: -SLOPE_RISE },
  GD2: { kind: "gap", rise: -2 * SLOPE_RISE },
};
/** Blocs de cuve (lot 18), `lettre → côtés` : `V` cuve droite (demi-tube, parois des deux côtés), `ML` / `MR` mur latéral à gauche / à droite. Un virage prend `/c` (son mur extérieur). */
export const CUVE_LETTERS: Record<string, number> = { V: CUVE_LEFT | CUVE_RIGHT, ML: CUVE_LEFT, MR: CUVE_RIGHT };
const MARKS: Record<string, Mark> = { start: "start", cp: "checkpoint", finish: "finish" };

const DIR_X = [0, 1, 0, -1] as const;
const DIR_Z = [1, 0, -1, 0] as const;
const DIR_YAW = [0, HALF_PI, PI, -HALF_PI] as const;

export const isCurve = (k: BlockKind) => k === "curveL" || k === "curveR" || k === "wideL" || k === "wideR" || k === "grandL" || k === "grandR";
/** Virage large ou ample (2 ou 3 cellules de côté) : tout ce qui n'est pas le virage serré d'une cellule. */
export const isWide = (k: BlockKind) => k === "wideL" || k === "wideR" || k === "grandL" || k === "grandR";
export const turnsLeft = (k: BlockKind) => k === "curveL" || k === "wideL" || k === "grandL";
/** Côté d'un virage, en cellules : 1 serré, 2 large (L2 / R2), 3 ample (L3 / R3). */
export const curveSize = (k: BlockKind): 1 | 2 | 3 => (k === "curveL" || k === "curveR" ? 1 : k === "wideL" || k === "wideR" ? 2 : 3);

/** Rayon de l'axe d'un virage large (2 × 2 cellules). */
export const WIDE_RADIUS = CELL + CELL / 2;

/**
 * Géométrie d'un virage dans le repère du bloc : arc de rayon `r` centré en (`cp`, q = 0).
 * Virage serré : rayon CELL/2, centré sur un coin de la cellule. Virage large : rayon 1,5 CELL, il déborde
 * sur la colonne voisine (à gauche ou à droite) et sur la rangée suivante. Virage ample : rayon 2,5 CELL, 3 × 3 cellules.
 */
export function curveCenter(k: BlockKind): { cp: number; r: number } {
  const r = CELL * (curveSize(k) - 0.5);
  return { cp: turnsLeft(k) ? CELL / 2 + r : CELL / 2 - r, r };
}

/**
 * Cellules occupées par un bloc posé en (cx, cz) avec le cap `dir`, et la cellule (et le cap) du bloc suivant.
 * Un virage de côté n occupe n × n cellules, sauf la cellule du coin intérieur d'un virage ample, que la route
 * (rayon 67 à 93 m du coin) n'atteint jamais.
 */
export function blockCells(cx: number, cz: number, dir: Dir, kind: BlockKind): { cells: [number, number][]; next: { cx: number; cz: number; dir: Dir } } {
  const left = ((dir + 1) & 3) as Dir;
  // (i, j) : décalage canonique en cellules, i vers la gauche, j vers l'avant.
  const at = (i: number, j: number): [number, number] => [cx + i * DIR_X[left] + j * DIR_X[dir], cz + i * DIR_Z[left] + j * DIR_Z[dir]];
  if (!isCurve(kind)) return { cells: [at(0, 0)], next: (([x, z]) => ({ cx: x, cz: z, dir }))(at(0, 1)) };
  const n = curveSize(kind);
  const s = turnsLeft(kind) ? 1 : -1;
  const cells: [number, number][] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (n === 3 && i === 2 && j === 0) continue;
      cells.push(at(i * s, j));
    }
  }
  const exit = at(n * s, n - 1);
  return { cells, next: { cx: exit[0], cz: exit[1], dir: (turnsLeft(kind) ? left : (dir + 3) & 3) as Dir } };
}

export function cellKey(cx: number, cz: number): number {
  return (cx + 1024) * 4096 + (cz + 1024);
}

// --- Repère du bloc ---------------------------------------------------------------------------

/** Coordonnée latérale canonique (p) d'un point (u, v) local à la cellule. */
export function canonP(dir: Dir, u: number, v: number): number {
  return dir === 0 ? u : dir === 1 ? CELL - v : dir === 2 ? CELL - u : v;
}

/** Coordonnée d'avance canonique (q) d'un point (u, v) local à la cellule. */
export function canonQ(dir: Dir, u: number, v: number): number {
  return dir === 0 ? v : dir === 1 ? u : dir === 2 ? CELL - v : CELL - u;
}

/** Point du monde correspondant à (p, q) dans le repère du bloc. */
export function blockPoint(b: Block, p: number, q: number, out: { x: number; z: number }): void {
  const d = b.dir;
  const u = d === 0 ? p : d === 1 ? q : d === 2 ? CELL - p : CELL - q;
  const v = d === 0 ? q : d === 1 ? CELL - p : d === 2 ? CELL - q : p;
  out.x = b.cx * CELL + u;
  out.z = b.cz * CELL + v;
}

/** Vecteur canonique (np, nq) → vecteur du monde (x, z). */
export function canonVecToWorld(dir: Dir, np: number, nq: number, out: { x: number; z: number }): void {
  if (dir === 0) {
    out.x = np;
    out.z = nq;
  } else if (dir === 1) {
    out.x = nq;
    out.z = -np;
  } else if (dir === 2) {
    out.x = -np;
    out.z = -nq;
  } else {
    out.x = -nq;
    out.z = np;
  }
}

export const dirX = (d: Dir): number => DIR_X[d];
export const dirZ = (d: Dir): number => DIR_Z[d];

// --- Hauteurs ---------------------------------------------------------------------------------

/** Hauteur de la route au point d'avance q du bloc. */
export function blockHeight(b: Block, q: number): number {
  const qq = q < 0 ? 0 : q > CELL ? CELL : q;
  switch (b.kind) {
    case "up":
    case "down":
    case "gap": // pas de sol : la droite qui relie les deux bords sert à la caméra et aux vues d'ensemble
      return b.y0 + (b.rise * qq) / CELL;
    case "bump": {
      const t = (qq - CELL / 2) / BUMP_HALF_LENGTH;
      if (t <= -1 || t >= 1) return b.y0;
      const u = 1 - t * t;
      return b.y0 + BUMP_HEIGHT * u * u;
    }
    case "jump":
      return qq < JUMP_LIP ? b.y0 + (JUMP_RISE * qq) / JUMP_LIP : b.y0;
    case "kick":
      return qq > KICK_START ? b.y0 + (b.rise * (qq - KICK_START)) / (CELL - KICK_START) : b.y0;
    default:
      return b.y0;
  }
}

/** Pente de la route (dh/dq) au point d'avance q du bloc. */
export function blockSlope(b: Block, q: number): number {
  const qq = q < 0 ? 0 : q > CELL ? CELL : q;
  switch (b.kind) {
    case "up":
    case "down":
    case "gap":
      return b.rise / CELL;
    case "bump": {
      const t = (qq - CELL / 2) / BUMP_HALF_LENGTH;
      if (t <= -1 || t >= 1) return 0;
      return (-4 * BUMP_HEIGHT * (1 - t * t) * t) / BUMP_HALF_LENGTH;
    }
    case "jump":
      return qq < JUMP_LIP ? JUMP_RISE / JUMP_LIP : 0;
    case "kick":
      return qq > KICK_START ? b.rise / (CELL - KICK_START) : 0;
    default:
      return 0;
  }
}

/**
 * Dénivelé d'un bloc, de son entrée à sa sortie : celui qu'on lui a écrit (`rise`, pour `U2`, `GD`…), sinon celui de son type
 * (une montée ou une rampe de saut : un niveau ; une descente : un niveau en moins ; tout le reste : plat).
 */
export function exitDelta(kind: BlockKind, rise?: number): number {
  if (rise !== undefined) return rise;
  return kind === "up" || kind === "kick" ? SLOPE_RISE : kind === "down" ? -SLOPE_RISE : 0;
}

// --- Largeurs ---------------------------------------------------------------------------------

/** Fonction de lissage d'une transition de largeur (pente nulle aux deux bouts : pas de marche, pas d'angle vif). */
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Largeur de la route (m) au point d'avance q du bloc : constante, sauf sur un bloc de transition (entre `w0` et `w1`). */
export function blockWidth(b: Block, q: number): number {
  if (b.w0 === b.w1) return b.w0;
  const t = (q < 0 ? 0 : q > CELL ? CELL : q) / CELL;
  return b.w0 + (b.w1 - b.w0) * smooth(t);
}

/** Demi-largeur de la route au point d'avance q du bloc. */
export const blockHalfWidth = (b: Block, q: number): number => blockWidth(b, q) / 2;

/** Demi-largeur d'une plaque (accélération, super turbo) : la moitié de la demi-largeur de la route au milieu du bloc (3,5 m sur 14 m). */
export const blockPadHalfWidth = (b: Block): number => blockHalfWidth(b, CELL / 2) / 2;

/** Pente des rebords d'un bloc de transition : d(demi-largeur)/dq (0 si la largeur est constante). */
export function blockHalfWidthSlope(b: Block, q: number): number {
  if (b.w0 === b.w1 || q <= 0 || q >= CELL) return 0;
  const t = q / CELL;
  return ((b.w1 - b.w0) * 6 * t * (1 - t)) / (2 * CELL);
}

// --- Route bosselée (lot 21) -----------------------------------------------------------------

export interface Ripple {
  /** Hauteur ajoutée (m) et sa pente le long du bloc (dh/dq). */
  h: number;
  dq: number;
}

/**
 * Tôle ondulée d'un bloc bosselé au point d'avance q : bosses `RIPPLE_HEIGHT` × 16 t²(1 − t)² (t = fraction de période), pente nulle en
 * creux, effacées en lissage cubique sur la première et la dernière période (hauteur et pente nulles aux bouts du bloc). Polynômes
 * seulement : déterministe partout.
 */
export function rippleAt(q: number, out: Ripple): void {
  out.h = 0;
  out.dq = 0;
  if (q <= 0 || q >= CELL) return;
  const k = Math.floor(q / RIPPLE_LENGTH);
  const t = q / RIPPLE_LENGTH - k;
  const u = t * (1 - t);
  const bump = 16 * u * u;
  const dbump = (32 * u * (1 - 2 * t)) / RIPPLE_LENGTH;
  // Enveloppe : 0 → 1 sur la première période, 1 → 0 sur la dernière.
  let env = 1;
  let denv = 0;
  if (q < RIPPLE_LENGTH) {
    const e = q / RIPPLE_LENGTH;
    env = e * e * (3 - 2 * e);
    denv = (6 * e * (1 - e)) / RIPPLE_LENGTH;
  } else if (q > CELL - RIPPLE_LENGTH) {
    const e = (CELL - q) / RIPPLE_LENGTH;
    env = e * e * (3 - 2 * e);
    denv = (-6 * e * (1 - e)) / RIPPLE_LENGTH;
  }
  out.h = RIPPLE_HEIGHT * env * bump;
  out.dq = RIPPLE_HEIGHT * (denv * bump + env * dbump);
}

// --- Bas-côtés (lot 21) -----------------------------------------------------------------------

/**
 * Étendue latérale (m, depuis l'axe) de ce qui porte la voiture à un bout du bloc (`end` = 0 entrée, 1 sortie) : `SHOULDER_EDGE` avec des
 * bas-côtés, sinon la demi-largeur de la route. Sert aux faces de bout : un bas-côté qui s'arrête contre un bloc à rebords finit par un mur.
 */
export function blockReachAt(b: Block, end: 0 | 1): number {
  if (b.shoulder) return SHOULDER_EDGE;
  return (end === 0 ? b.w0 : b.w1) / 2;
}

// --- Construction -----------------------------------------------------------------------------

export interface ParsedToken {
  kind: BlockKind;
  surface: BlockSurface;
  banked: boolean;
  mark?: Mark;
  /** Largeur écrite sur le bloc (entrée, sortie), en mètres ; absente : le bloc garde la largeur du précédent. */
  width?: { w0: number; w1: number };
  /** Dénivelé écrit sur le bloc (`U2`, `D3`, `GD`…), en mètres ; absent : celui du type (voir `exitDelta`). */
  rise?: number;
  /** Sans rebords (modificateur `o`) ; absent = avec rebords. */
  open?: true;
  /** Cuve (lot 18) : côtés de la paroi (`V`, `ML`, `MR`, ou `/c` sur un virage) ; absent = pas de cuve. */
  cuve?: number;
  /** Bord écrit sur le bloc (`~h`…, lot 21) : il vaut pour ce bloc et les suivants ; absent = celui du bloc précédent. */
  edge?: EdgeKind;
  /** Route bosselée (`u`). */
  bumpy?: true;
  /** Lot 57 : dévers (pente en travers, positive = bord gauche plus haut), virage-tremplin. */
  tilt?: number;
  ramp?: true;
  /** Lot 58 : bloc à effet, route bombée, virage très relevé ; lot 58b : mur roulable. */
  fx?: number;
  crown?: true;
  steep?: true;
  floorless?: true;
  obstacle?: ObstacleSpec;
  /** Lot TM4 : un bloc de mur (`WL`, `WR`) ou un virage relevé en mur (`/w`) ; `cote` : 1 gauche, −1 droite. */
  mur?: { cote: 1 | -1; virage: boolean; boucle?: true };
}

/**
 * Un bloc de la notation texte : `LETTRE[/modificateurs][@repère]`. Modificateurs : `t` terre, `g` glace, `h` herbe, `s` sable,
 * `z` herbe de course (lot 48 ; un seul revêtement), `b` virage relevé (virages seulement), et la largeur de la route : `e` étroite (14 m),
 * `n` normale (20 m), `l` large (26 m), ou `a>b` pour un bloc de transition (`n>l` : de la normale à la large, en un bloc
 * droit). Exemples : `S/g`, `L2/b`, `R/tb`, `S/h@cp`, `S/n`, `S/e>l`, `L3/lb`.
 */
export function parseToken(token: string, index = 0): ParsedToken {
  const [body = "", markName] = token.split("@");
  const [letter = "", mods = ""] = body.split("/");
  const shaped = RISE_LETTERS[letter];
  const cuveSides = CUVE_LETTERS[letter];
  const fx = EFFECT_LETTERS[letter];
  const obstacleKind = OBSTACLE_LETTERS[letter];
  const murCote = MUR_LETTERS[letter];
  const loopingCote = LOOPING_LETTERS[letter];
  const kind: BlockKind | undefined = shaped ? shaped.kind : cuveSides || fx || obstacleKind || murCote || loopingCote ? "straight" : BLOCK_LETTERS[letter];
  if (!kind) throw new Error(`Bloc inconnu « ${token} » (position ${index})`);
  let mark: Mark | undefined;
  if (markName !== undefined) {
    mark = MARKS[markName];
    if (!mark) throw new Error(`Repère inconnu « ${token} » (position ${index})`);
  }
  let surface: BlockSurface = "road";
  let banked = false;
  let edge: EdgeKind | undefined;
  let bumpy = false;
  let width: { w0: number; w1: number } | undefined;
  let open = false;
  let outerWall = false;
  let tilt = 0;
  let ramp = false;
  let climb = 0;
  let crown = false;
  let steep = false;
  let floorless = false;
  let virageMur = false;
  const digits: number[] = [];
  for (const m of mods.match(/[enl]>[enl]|~.|./g) ?? []) {
    if (m >= "0" && m <= "9") {
      if (!obstacleKind || digits.length >= 3) throw new Error(`Modificateur inconnu « ${m} » dans « ${token} » (position ${index})`);
      digits.push(m.charCodeAt(0) - 48);
    } else if (m === "i" || m === "j") {
      if (tilt) throw new Error(`Deux dévers : ${token}`);
      tilt = m === "i" ? -TILT_SLOPE : TILT_SLOPE;
    } else if (m === "k") ramp = true;
    else if (m === "a") crown = true;
    else if (m === "f") steep = banked = true;
    else if (m === "m") floorless = true;
    else if (m === "w") virageMur = true;
    else if (m === "+") climb += SLOPE_RISE;
    else if (m === "-") climb -= SLOPE_RISE;
    else if (m[0] === "~") {
      const e = EDGE_LETTERS[m[1] ?? ""];
      if (!e) throw new Error(`Bord inconnu « ${m} » dans « ${token} » (position ${index}) : ~h herbe, ~t terre et gravier, ~p neige poudreuse, ~s sable, ~v vide, ~r rebords`);
      if (edge) throw new Error(`Deux bords sur « ${token} » (position ${index})`);
      edge = e;
    } else if (m === "u") bumpy = true;
    else if (m === "b") banked = true;
    else if (m === "o") open = true;
    else if (m === "c") outerWall = true;
    else if (SURFACE_LETTERS[m]) {
      if (surface !== "road") throw new Error(`Deux revêtements sur « ${token} » (position ${index})`);
      surface = SURFACE_LETTERS[m]!;
    } else if (m in ROAD_WIDTHS || (m.length === 3 && m[1] === ">")) {
      if (width) throw new Error(`Deux largeurs sur « ${token} » (position ${index})`);
      const w0 = ROAD_WIDTHS[m[0] as WidthLetter];
      const w1 = ROAD_WIDTHS[m[m.length - 1] as WidthLetter];
      if (w0 !== w1 && isCurve(kind)) throw new Error(`Un virage garde sa largeur : pas de transition sur « ${token} » (position ${index})`);
      width = { w0, w1 };
    } else throw new Error(`Modificateur inconnu « ${m} » dans « ${token} » (position ${index})`);
  }
  if (banked && !isCurve(kind)) throw new Error(`Seul un virage peut être relevé (${token})`);
  if (bumpy && !RIPPLE_KINDS.has(kind)) throw new Error(`Seule une droite (S, U, D, P, T, C) peut être bosselée (${token})`);
  if (open && kind === "gap") throw new Error(`Un vide n'a pas de rebords à ouvrir (${token})`);
  if (outerWall && !isCurve(kind)) throw new Error(`Seul un virage prend un mur extérieur « /c » (${token}) : pour une droite, V, ML ou MR`);
  // Lot 57 : un dévers sur une droite seulement (un virage se relève) ; /+, /-, /k sur un virage seulement, sans cuve, et /k ni relevé ni en pente.
  if ((tilt && (isCurve(kind) || kind === "gap" || kind === "jump" || cuveSides)) || ((ramp || climb) && (!isCurve(kind) || outerWall)) || (ramp && (climb || banked))) throw new Error(`Bloc impossible : ${token}`);
  // Lot 58 : la route bombée n'a ni rebords, ni dévers, ni relevé, ni cuve, ni pente de virage, ni tôle ondulée, ni transition de largeur ; le relevé fort
  // va aux virages large et ample.
  if ((crown && (tilt || ramp || climb || banked || cuveSides || outerWall || bumpy || kind === "gap" || kind === "jump" || kind === "kick" || (width && width.w0 !== width.w1))) || (steep && (!isCurve(kind) || curveSize(kind) !== 3 || outerWall))) throw new Error(`Bloc impossible : ${token}`);
  // Lot 58b : un mur roulable est un mur latéral (`ML`, `MR`) sans fond, ni repère.
  if (floorless && (cuveSides !== CUVE_LEFT && cuveSides !== CUVE_RIGHT)) throw new Error(`Bloc impossible : ${token}`);
  // Lot TM2 : un obstacle se pose sur une droite à plat, sans repère, sans rebords retirés, sans bosses ni dévers.
  if (obstacleKind && (mark || open || bumpy || tilt || crown || (width && width.w0 !== width.w1))) throw new Error(`Bloc impossible : ${token}`);
  if (obstacleKind && ((digits[0] ?? 2) < 1 || (digits[0] ?? 2) > 3)) throw new Error(`Rythme d'obstacle inconnu (1, 2 ou 3) : ${token}`);
  if (obstacleKind && (digits[2] ?? 0) > 1) throw new Error(`Côté libre d'obstacle inconnu (0 gauche, 1 droite) : ${token}`);
  // Lot TM4 : un mur (`WL`, `WR`, ou `/w` sur un virage large ou ample) n'a ni revêtement, ni bord, ni dénivelé, ni effet : seule la largeur se choisit.
  if (virageMur && (!isCurve(kind) || curveSize(kind) < 2)) throw new Error(`« /w » : virage L2 R2 L3 R3 seulement (${token})`);
  if ((murCote || virageMur || loopingCote) && (surface !== "road" || bumpy || banked || open || mark || tilt || ramp || climb || crown || steep || floorless || outerWall || edge || cuveSides || fx || shaped || (width && width.w0 !== width.w1))) throw new Error(`Bloc impossible : ${token}`);
  let cuve = cuveSides ?? 0;
  if (outerWall) cuve = turnsLeft(kind) ? CUVE_RIGHT : CUVE_LEFT; // le mur est du côté opposé au centre du virage
  if (cuve) {
    if (banked) throw new Error(`Une cuve n'est pas un virage relevé (${token})`);
    if (open) throw new Error(`Une cuve a ses parois : pas de « o » (${token})`);
    if (mark) throw new Error(`Pas de repère sur une cuve (${token})`);
    if (width && width.w0 !== width.w1) throw new Error(`Pas de transition de largeur sur une cuve (${token})`);
  }
  return {
    kind, surface, banked, ...(mark ? { mark } : {}), ...(width ? { width } : {}), ...(shaped ? { rise: shaped.rise } : {}), ...(open ? { open: true as const } : {}), ...(cuve ? { cuve } : {}),
    ...(edge ? { edge } : {}), ...(bumpy ? { bumpy: true as const } : {}),
    ...(tilt ? { tilt } : {}), ...(ramp ? { ramp: true as const, rise: SLOPE_RISE } : {}), ...(climb ? { rise: climb } : {}),
    ...(fx ? { fx } : {}), ...(crown ? { crown: true as const, open: true as const } : {}), ...(steep ? { steep: true as const } : {}), ...(floorless ? { floorless: true as const } : {}),
    ...(obstacleKind ? { obstacle: { kind: obstacleKind, rythme: (digits[0] ?? 2) as 1 | 2 | 3, phase: digits[1] ?? 0, libre: (digits[2] ?? 0) === 1 ? 1 : 0 } } : {}),
    // Lot TM4 : le mur d'un virage est du côté extérieur (comme `/c`) : à droite d'un virage à gauche.
    ...(loopingCote ? { mur: { cote: loopingCote, virage: false, boucle: true as const } } : murCote ? { mur: { cote: murCote, virage: false } } : virageMur ? { mur: { cote: (turnsLeft(kind) ? -1 : 1) as 1 | -1, virage: true } } : {}),
  };
}

const jetonsLus = new Map<string, ParsedToken>();
/** Lot 57b : `parseToken` mis en cache pour les outils du générateur, qui relisent des milliers de fois les mêmes jetons (l'objet rendu est lu, jamais modifié). */
export function parseTokenLu(token: string): ParsedToken {
  let p = jetonsLus.get(token);
  if (!p) {
    p = parseToken(token);
    if (jetonsLus.size > 4000) jetonsLus.clear();
    jetonsLus.set(token, p);
  }
  return p;
}

/** Blocs qui peuvent être bosselés : les droites, pentes et blocs à effet (pas les virages, bosses, sauts ni cuves). */
const RIPPLE_KINDS: ReadonlySet<BlockKind> = new Set<BlockKind>(["straight", "up", "down", "boost", "turbo", "cut"]);

/**
 * Bord effectif d'un bloc dont la chaîne demande `edge` : un bloc qui ne peut pas porter de bas-côté garde ses rebords sans casser la
 * chaîne — départ et arrivée, cuve, virage relevé, vide, rampe de saut, tremplin, montée (on y calerait : la poussée ne vaut pas le
 * roulement d'un bas-côté plus la pente). Le vide (`void`) se pose sur les mêmes blocs que le modificateur `o`, sauf montée permise.
 */
function effectiveEdge(edge: EdgeKind, kind: BlockKind, cuve: number, banked: boolean, mark: Mark | undefined, rise: number): EdgeKind {
  if (edge === "wall") return edge;
  if (mark === "start" || mark === "finish" || cuve || kind === "gap" || kind === "kick" || kind === "jump") return "wall";
  if (edge === "void") return edge;
  if (banked || kind === "up" || (kind === "down" && rise < -2 * SLOPE_RISE)) return "wall";
  return edge;
}

// --- Virages relevés --------------------------------------------------------------------------

/** Pente du relevé, de l'axe vers l'extérieur : virage serré (rayon 16 m) et virage large (rayon 48 m). */
export const BANK_SLOPE_TIGHT = 0.3;
export const BANK_SLOPE_WIDE = 0.22;
/**
 * Le relevé monte progressivement depuis l'entrée et la sortie du virage, sur cette fraction de l'arc (comme `CUVE_RAMP_ARC` pour les
 * cuves) : la rampe s'allonge avec le virage. 0,5 = le relevé n'est complet qu'au milieu du virage.
 */
export const BANK_RAMP_ARC = 0.5;

export interface BankSample {
  /** Hauteur ajoutée par le relevé. */
  h: number;
  /** Gradient dans le repère canonique (p, q). */
  gp: number;
  gq: number;
}

/**
 * Part du relevé (0 → 1) à la fraction `t` de l'arc (0 à l'entrée, 1 à la sortie) : un profil quintique (« smootherstep ») de chaque bout,
 * dont la pente **et** la courbure sont nulles aux deux extrémités — la route ne fait ni marche ni tremplin. Écrit dans `d` la dérivée
 * par rapport à `t`.
 */
export function bankFactor(t: number, d?: { v: number }): number {
  const w = t < 0.5 ? t : 1 - t;
  const x = w / BANK_RAMP_ARC;
  if (x >= 1) {
    if (d) d.v = 0;
    return 1;
  }
  if (d) d.v = ((30 * x * x * (x - 1) * (x - 1)) / BANK_RAMP_ARC) * (t < 0.5 ? 1 : -1);
  return x * x * x * (x * (6 * x - 15) + 10);
}

const bankD = { v: 0 };

/** Pente du relevé d'un virage relevé : serré, large, ou très relevé (lot 58). */
export const bankSlope = (b: Block): number => (b.steep ? BANK_SLOPE_STEEP : isWide(b.kind) ? BANK_SLOPE_WIDE : BANK_SLOPE_TIGHT);

/**
 * Relevé d'un virage au point canonique (p, q) : la route monte vers l'extérieur de `pente × part × (r − rayon de l'axe)`. La part
 * (`bankFactor`) ne dépend que de l'angle, par la fraction d'arc t = q / (q + |dp|) : le relevé naît et meurt en douceur, à l'entrée
 * comme à la sortie (la hauteur redevient celle de la route plate aux bords du bloc).
 */
export function bankAt(b: Block, p: number, q: number, out: BankSample): void {
  out.h = 0;
  out.gp = 0;
  out.gq = 0;
  if (!b.banked) return;
  const { cp, r: R } = curveCenter(b.kind);
  const dp = p - cp;
  const r = Math.sqrt(dp * dp + q * q);
  if (r < 1e-6 || q < 0) return;
  const slope = bankSlope(b);
  const adp = dp < 0 ? -dp : dp;
  const sum = q + adp;
  const f = bankFactor(q / sum, bankD);
  const off = r - R;
  // t = q / (q + |dp|) : dt/dq = |dp| / somme², dt/dp = −q / somme² × signe(dp)
  const dtq = adp / (sum * sum);
  const dtp = (dp < 0 ? 1 : -1) * (q / (sum * sum));
  out.h = slope * f * off;
  out.gp = slope * ((f * dp) / r + off * bankD.v * dtp);
  out.gq = slope * ((f * q) / r + off * bankD.v * dtq);
}

// --- Dévers, virages en pente, virages-tremplins (lot 57) --------------------------------------

/** Ce qu'un bloc du lot 57 ajoute à la hauteur de la route (`blockHeight`, relevé et tôle ondulée compris ailleurs) : hauteur et gradient (p, q). */
export interface Lift {
  h: number;
  gp: number;
  gq: number;
}

/** Vrai si le bloc a une géométrie du lot 57 (dévers, virage en pente ou virage-tremplin) : les autres n'appellent jamais `liftAt`. */
export const hasLift = (b: Block): boolean => b.tilt !== undefined || b.crown !== undefined || (isCurve(b.kind) && b.rise !== 0);

/**
 * Hauteur ajoutée par la géométrie du lot 57 au point canonique (p, q) — zéro pour tout autre bloc :
 * - dévers d'une droite : `pente(q) × (p − axe)`, la pente allant de `tilt0` (entrée) à `tilt` (sortie) en lissage cubique ;
 * - virage en pente : `rise × S(t)`, t = q / (q + |dp|) la fraction d'arc du relevé (`bankAt`), S le lissage cubique (pente nulle aux bouts) ;
 * - virage-tremplin : `LEVEL × (1 − d / CURVE_KICK)` sur les `CURVE_KICK` derniers mètres, d = R × |dp| / r ≈ la distance au bord le long de l'axe.
 * Polynômes et racines carrées seulement : déterministe partout.
 */
export function liftAt(b: Block, p: number, q: number, out: Lift): void {
  out.h = 0;
  out.gp = 0;
  out.gq = 0;
  if (b.crown !== undefined) {
    // Lot 58 — route bombée : h = −k × e² ÷ (2 hw), e l'écart à l'axe (r − R dans un virage), k la pente au bord (lissage cubique d'un bloc à l'autre).
    const hw = b.w0 / 2;
    const c0 = b.crown0 ?? 0;
    let k = b.crown;
    let dk = 0;
    if (c0 !== k) {
      const x = q <= 0 ? 0 : q >= CELL ? 1 : q / CELL;
      dk = q <= 0 || q >= CELL ? 0 : ((k - c0) * 6 * x * (1 - x)) / CELL;
      k = c0 + (k - c0) * x * x * (3 - 2 * x);
    }
    let e = p - CELL / 2;
    let ep = 1;
    let eq = 0;
    if (isCurve(b.kind)) {
      const { cp, r: R } = curveCenter(b.kind);
      const dp = p - cp;
      const r = Math.sqrt(dp * dp + q * q);
      if (r < 1e-6 || q < 0) return;
      // L'écart compte vers l'extérieur d'un virage à droite comme à gauche : seule sa valeur au carré sert.
      e = r - R;
      ep = dp / r;
      eq = q / r;
    }
    out.h = (-k * e * e) / (2 * hw);
    out.gp = (-k * e * ep) / hw;
    out.gq = (-k * e * eq) / hw - (dk * e * e) / (2 * hw);
    return;
  }
  if (b.tilt !== undefined) {
    const lat = p - CELL / 2;
    const t0 = b.tilt0 ?? 0;
    const t1 = b.tilt;
    if (t0 === t1) {
      out.h = t1 * lat;
      out.gp = t1;
      return;
    }
    const x = q <= 0 ? 0 : q >= CELL ? 1 : q / CELL;
    const k = t0 + (t1 - t0) * x * x * (3 - 2 * x);
    out.h = k * lat;
    out.gp = k;
    out.gq = q <= 0 || q >= CELL ? 0 : ((t1 - t0) * 6 * x * (1 - x) * lat) / CELL;
    return;
  }
  if (!isCurve(b.kind) || b.rise === 0 || q < 0) return;
  const { cp, r: R } = curveCenter(b.kind);
  const dp = p - cp;
  const adp = dp < 0 ? -dp : dp;
  const sgn = dp < 0 ? -1 : 1;
  if (b.ramp) {
    const r = Math.sqrt(dp * dp + q * q);
    if (r < 1e-6) return;
    const d = (R * adp) / r;
    if (d >= CURVE_KICK) return;
    const k = b.rise / CURVE_KICK;
    out.h = b.rise - k * d;
    // ∂d/∂p = R·signe(dp)·q² / r³, ∂d/∂q = −R·|dp|·q / r³
    const r3 = r * r * r;
    out.gp = (-k * R * sgn * q * q) / r3;
    out.gq = (k * R * adp * q) / r3;
    return;
  }
  const sum = q + adp;
  if (sum < 1e-9) return;
  const t = q / sum;
  const ds = 6 * t * (1 - t) * b.rise;
  out.h = b.rise * t * t * (3 - 2 * t);
  out.gq = (ds * adp) / (sum * sum);
  out.gp = (-ds * sgn * q) / (sum * sum);
}

const liftTmp: Lift = { h: 0, gp: 0, gq: 0 };
/** Hauteur de la route au point (p, q) du bloc : `blockHeight` plus le lot 57 (sans relevé, cuve ni tôle ondulée). */
export function roadHeightAt(b: Block, p: number, q: number): number {
  if (!hasLift(b)) return blockHeight(b, q);
  liftAt(b, p, q, liftTmp);
  return blockHeight(b, q) + liftTmp.h;
}

/**
 * Construit un circuit à partir d'un texte : des blocs séparés par des espaces, posés l'un après l'autre
 * à partir de la cellule (0, 0), cap +z.
 *
 * Blocs : S droit · L virage à gauche · R virage à droite · L2 / R2 virage large (2 × 2 cellules) · L3 / R3 virage ample (3 × 3) · U montée · D descente · B bosse ·
 * J tremplin · P plaque d'accélération · T super turbo · C moteur coupé (jusqu'au prochain point de contrôle). Modificateurs
 * (`S/g`, `L2/b`…) : `t` terre, `g` glace, `h` herbe, `b` virage relevé, `o` sans rebords, `u` route bosselée (lot 21). Bords (lot 21,
 * chaînés comme la largeur : valent pour ce bloc et les suivants) : `~h` bas-côtés d'herbe, `~t` de terre et gravier, `~p` de neige
 * poudreuse, `~v` le vide, `~r` retour aux rebords (`S/n~h`, `L2/~t`) ; un bloc qui ne peut pas en porter garde ses rebords. Relief (lot 17) : `U2` `U3` `D2` `D3`
 * (2 ou 3 niveaux sur une cellule), `K` rampe de saut, `G` vide (`GU` `GD` `GD2` : l'autre bord plus haut ou plus bas). Repères : `@start` (premier bloc), `@cp` (point de contrôle,
 * sur un S), `@finish` (dernier bloc). Départ et arrivée sont sur des blocs S.
 */
export function parseTrack(id: string, spec: string): Track {
  const tokens = spec.trim().split(/\s+/);
  const blocks: Block[] = [];
  const cells = new Map<number, Block>();
  let cx = 0;
  let cz = 0;
  let dir: Dir = 0;
  let y = 0;
  let width: number = ROAD_WIDTH;
  let edgeChain: EdgeKind = "wall";

  tokens.forEach((token, index) => {
    const { kind, surface, banked, mark, width: written, rise, open, cuve, edge: writtenEdge, bumpy, tilt, ramp, fx, crown, steep, floorless, obstacle, mur } = parseToken(token, index);
    // Largeurs chaînées comme les hauteurs : un bloc sans largeur garde la sortie du précédent ; une largeur écrite doit
    // la prolonger exactement (seul le premier bloc la choisit), sinon la route aurait une marche.
    if (written && index > 0 && written.w0 !== width) {
      throw new Error(`Marche de largeur au bloc ${index} (« ${token} ») : la route précédente finit à ${width} m, celle-ci commence à ${written.w0} m`);
    }
    const w0 = written ? written.w0 : width;
    const w1 = written ? written.w1 : width;
    width = w1;
    if (mark && kind !== "straight") throw new Error(`Un repère n'est permis que sur un bloc S (${token})`);
    if (mark === "start" && index !== 0) throw new Error("Le départ doit être le premier bloc");
    if (mark === "finish" && index !== tokens.length - 1) throw new Error("L'arrivée doit être le dernier bloc");
    if (open && (mark === "start" || mark === "finish")) throw new Error(`Le départ et l'arrivée gardent leurs rebords (${token})`);

    const delta = exitDelta(kind, rise);
    // Bord (lot 21) : chaîné comme la largeur ; `o` met ce bloc seul sans rebords (le vide), quelle que soit la chaîne.
    if (writtenEdge) edgeChain = writtenEdge;
    const isLast = index === tokens.length - 1;
    // Lot TM2 : un obstacle garde ses rebords (on ne le contourne pas par un bas-côté ni par le vide).
    const edge = open ? "void" : mur ? "wall" : effectiveEdge(edgeChain, ramp || obstacle ? "kick" : kind, cuve ?? 0, banked, isLast ? (mark ?? "finish") : mark, delta);
    if (writtenEdge && writtenEdge !== "wall" && edge === "wall" && (mark === "start" || mark === "finish")) throw new Error(`Le départ et l'arrivée gardent leurs rebords (${token})`);
    const shoulder = edge === "grass" || edge === "gravel" || edge === "snow" || edge === "sand" ? edge : null;
    const block: Block = {
      index, cx, cz, dir, kind, y0: y, rise: delta, open: edge === "void", shoulder, bumpy: bumpy === true, surface, banked, w0, w1, cuve: cuve ?? 0, cuveIn: 0, cuveOut: 0,
      ...(mark ? { mark } : {}),
    };
    // Dévers (lot 57) : chaîné comme la largeur — il part de la sortie du bloc précédent (un vide le remet à plat) ; un virage ne commence
    // jamais penché (il a son propre relevé).
    const prevBlock = blocks[index - 1];
    const tiltIn = prevBlock && prevBlock.kind !== "gap" ? (prevBlock.tilt ?? 0) : 0;
    if (tiltIn && isCurve(kind)) throw new Error(`Dévers avant un virage : ${token}`);
    if (mur && (tiltIn || (prevBlock && prevBlock.kind !== "gap" && prevBlock.crown))) throw new Error(`Mur : ni dévers ni bombé avant (${token})`);
    if (tilt || tiltIn) {
      block.tilt = tilt ?? 0;
      block.tilt0 = tiltIn;
    }
    if (ramp) block.ramp = true;
    // Lot 58 : bloc à effet, virage très relevé ; route bombée chaînée comme le dévers (elle naît et meurt sur une droite, un virage la garde).
    if (fx) block.fx = fx;
    if (steep) block.steep = true;
    if (floorless) block.floorless = true;
    if (obstacle) block.obstacle = obstacle;
    if (mur) block.mur = { cote: mur.cote, virage: mur.virage, ...(mur.boucle ? { boucle: true as const } : {}), section: -1, premier: true, dernier: true };
    const crownIn = prevBlock && prevBlock.kind !== "gap" ? (prevBlock.crown ?? 0) : 0;
    if (crown || crownIn) {
      if (isCurve(kind) && crownIn !== (crown ? CROWN_SLOPE : 0)) throw new Error(`La route bombée naît et meurt sur une droite : ${token}`);
      block.crown = crown ? CROWN_SLOPE : 0;
      block.crown0 = crownIn;
    }
    if (cuve && (index === 0 || index === tokens.length - 1)) throw new Error(`Le départ et l'arrivée gardent leurs rebords : pas de cuve (${token})`);
    const placed = blockCells(cx, cz, dir, kind);
    for (const [x, z] of placed.cells) {
      const key = cellKey(x, z);
      if (cells.has(key)) throw new Error(`Le bloc ${index} (« ${token} ») retombe sur la cellule (${x}, ${z})`);
      cells.set(key, block);
    }
    blocks.push(block);

    y += delta;
    ({ cx, cz, dir } = placed.next);
  });

  // Cuves : une paroi continue celle du voisin de même côté et de même largeur (aucune rampe à ce bord).
  for (const b of blocks) {
    if (!b.cuve) continue;
    const prev = blocks[b.index - 1];
    const next = blocks[b.index + 1];
    if (prev && prev.w1 === b.w0) b.cuveIn = b.cuve & prev.cuve;
    if (next && next.w0 === b.w1) b.cuveOut = b.cuve & next.cuve;
  }

  const murs = construireSectionsMur(blocks);

  const first = blocks[0]!;
  const last = blocks[blocks.length - 1]!;
  if (first.mark !== "start") throw new Error("Le premier bloc doit porter @start");
  if (last.mark !== "finish") throw new Error("Le dernier bloc doit porter @finish");

  const pt = { x: 0, z: 0 };
  const gates: Gate[] = [];
  for (const b of blocks) {
    if (b.mark !== "checkpoint" && b.mark !== "finish") continue;
    blockPoint(b, CELL / 2, CELL / 2, pt);
    gates.push({
      kind: b.mark,
      block: b.index,
      x: pt.x,
      z: pt.z,
      y: blockHeight(b, CELL / 2),
      fx: DIR_X[b.dir],
      fz: DIR_Z[b.dir],
      yaw: DIR_YAW[b.dir],
      // Avec des bas-côtés, la porte couvre toute la bande : on peut passer le point de contrôle en coupant.
      halfWidth: b.shoulder ? SHOULDER_EDGE : blockHalfWidth(b, CELL / 2),
    });
  }

  blockPoint(first, CELL / 2, 8, pt);
  const spawn: Spawn = { x: pt.x, y: first.y0, z: pt.z, yaw: DIR_YAW[first.dir] };

  let minY = 0;
  let minRoad = 0;
  for (const b of blocks) {
    minY = Math.min(minY, b.y0, b.y0 + b.rise);
    if (b.steep) minRoad = Math.min(minRoad, b.y0 - (BANK_SLOPE_STEEP * b.w0) / 2);
  }
  // Lot TM4 : un mur descend sous l'axe d'une demi-largeur (le bas de la route couchée) : le sol lointain et la chute suivent (le rendu y pose son sol : le mur ne le perce pas).
  for (const m of murs) minY = Math.min(minY, m.y - m.largeur / 2);
  const track: Track = { id, blocks, cells, gates, spawn, voidY: minY - FALL_DEPTH };
  if (minRoad < minY) track.fallY = minRoad - FALL_DEPTH;
  if (murs.length > 0) track.murs = murs;
  return track;
}

// --- Murs (lot TM4) ---------------------------------------------------------------------------

/** Les blocs de mur de suite forment des sections : une droite de 3 cellules au moins, ou un virage seul. Remplit `Block.mur` et rend les sections (données pures). */
function construireSectionsMur(blocks: Block[]): SectionMur[] {
  const murs: SectionMur[] = [];
  const pt = { x: 0, z: 0 };
  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i]!;
    if (!b.mur) {
      i++;
      continue;
    }
    let j = i;
    if (!b.mur.virage) while (blocks[j + 1]?.mur && !blocks[j + 1]!.mur!.virage && blocks[j + 1]!.mur!.boucle === b.mur.boucle && blocks[j + 1]!.mur!.cote === b.mur.cote) j++;
    const n = j - i + 1;
    if (b.mur.boucle) {
      if (n !== LOOPING_CELLULES || b.w0 !== LOOPING_LARGEUR) throw new Error(`Looping : ${LOOPING_CELLULES} cellules de ${LOOPING_LARGEUR} m exactement (bloc ${i})`);
      verifierPlaqueAvantLooping(blocks, i);
    } else if (!b.mur.virage && n < 3) throw new Error(`Mur : 3 cellules au moins (bloc ${i})`);
    const prev = blocks[i - 1];
    const next = blocks[j + 1];
    if (!prev || !next) throw new Error(`Mur : ni début ni fin de circuit (bloc ${i})`);
    for (const v of [prev, next]) {
      if (v.kind === "gap" || v.kind === "jump" || v.kind === "kick" || v.kind === "bump" || v.cuve || v.floorless || v.obstacle || v.fx !== undefined) throw new Error(`Mur : voisin impossible (bloc ${i})`);
    }
    for (let k = i; k <= j; k++) {
      const c = blocks[k]!;
      if (c.w0 !== b.w0 || c.w1 !== b.w0) throw new Error(`Mur : largeur fixe (bloc ${k})`);
      if (c.mark) throw new Error(`Mur : aucun repère (bloc ${k})`);
      c.mur!.section = murs.length;
      c.mur!.premier = k === i;
      c.mur!.dernier = k === j;
    }
    blockPoint(b, CELL / 2, 0, pt);
    const roulis = b.mur.boucle ? 0 : b.mur.virage ? (turnsLeft(b.kind) ? HALF_PI : -HALF_PI) : b.mur.cote === 1 ? -HALF_PI : HALF_PI;
    if (b.mur.boucle) {
      murs.push({ de: i, a: j, dir: b.dir, x: pt.x, y: b.y0, z: pt.z, largeur: b.w0, l: n * CELL, virage: 0, roulis: 0, rayon: LOOPING_RAYON, montee: 0, descente: 0, boucle: b.mur.cote });
    } else if (b.mur.virage) {
      const r = curveCenter(b.kind).r;
      const l = r * HALF_PI;
      murs.push({ de: i, a: j, dir: b.dir, x: pt.x, y: b.y0, z: pt.z, largeur: b.w0, l, virage: turnsLeft(b.kind) ? HALF_PI : -HALF_PI, roulis, rayon: r, montee: l * MUR_RAMPE_ARC, descente: l * MUR_RAMPE_ARC });
    } else murs.push({ de: i, a: j, dir: b.dir, x: pt.x, y: b.y0, z: pt.z, largeur: b.w0, l: n * CELL, virage: 0, roulis, rayon: 0, montee: MUR_RAMPE, descente: MUR_RAMPE });
    i = j + 1;
  }
  return murs;
}

/** Lot TCG11 — la plaque obligatoire avant un looping : un bloc `P` dans les trois blocs d'avant, rien que des droites jusqu'à la section, aucun point de passage après elle. */
function verifierPlaqueAvantLooping(blocks: Block[], de: number): void {
  for (let k = de - 1; k >= 0 && k >= de - 3; k--) {
    const b = blocks[k]!;
    if (b.kind === "boost" && !b.mark) return;
    if (b.kind !== "straight" || b.mark || b.mur) break;
  }
  throw new Error(`Looping : une plaque (P) est obligatoire juste avant (bloc ${de})`);
}

/**
 * Lot TM4 — vrai si (p, q), point d'un bloc de mur, est sur le **porche** de la section : les `MUR_PORCHE` premiers mètres de son premier bloc ou derniers de son dernier. Le sol y est la route plate :
 * les roues avant (ou arrière) de la voiture y sont encore au moment où elle passe du champ de hauteurs au ruban (et inversement), sans quoi elle perdrait son appui avant le passage.
 */
export function surLePorche(b: Block, p: number, q: number): boolean {
  const m = b.mur;
  if (!m) return false;
  if (m.premier && q < MUR_PORCHE) return true;
  if (!m.dernier) return false;
  if (!isCurve(b.kind)) return q > CELL - MUR_PORCHE;
  const { cp, r } = curveCenter(b.kind);
  const dp = p - cp;
  return (dp < 0 ? -dp : dp) < MUR_PORCHE && q > r / 2;
}

// --- Ligne médiane ----------------------------------------------------------------------------

export interface Centerline {
  x: number[];
  z: number[];
  y: number[];
  /** Indice du bloc auquel appartient chaque point. */
  block: number[];
}

const CURVE_STEPS = 8;

/** Ligne médiane de la route, du départ à l'arrivée (utilisée par les pilotes automatiques et l'affichage). */
export function trackCenterline(track: Track): Centerline {
  const out: Centerline = { x: [], z: [], y: [], block: [] };
  const pt = { x: 0, z: 0 };
  const push = (b: Block, p: number, q: number) => {
    blockPoint(b, p, q, pt);
    out.x.push(pt.x);
    out.z.push(pt.z);
    out.y.push(roadHeightAt(b, p, q));
    out.block.push(b.index);
  };
  for (const b of track.blocks) {
    if (isCurve(b.kind)) {
      const { cp, r } = curveCenter(b.kind);
      const side = turnsLeft(b.kind) ? -1 : 1;
      const steps = CURVE_STEPS * (curveSize(b.kind) === 1 ? 1 : 3 * (curveSize(b.kind) - 1));
      for (let i = 0; i <= steps; i++) {
        const a = (HALF_PI * i) / steps; // 0 → π/2
        push(b, cp + side * r * cos(a), r * sin(a));
      }
    } else {
      const steps = b.kind === "bump" || b.kind === "jump" || b.kind === "kick" ? 8 : 2;
      for (let i = 0; i <= steps; i++) push(b, CELL / 2, (CELL * i) / steps);
    }
  }
  return out;
}
