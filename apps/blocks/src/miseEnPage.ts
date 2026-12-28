import { COLONNES, TAILLE_SERIE } from "@cdj/blocks-sim";

// La MISE EN PAGE de la scène (pure, testée) — lot UI4-B (référence : `docs/blocks/maquettes/avant-apres-blocks.jpg`). **La grille est la vedette** et ne bouge jamais pendant la partie. Trois dispositions :
//   · **portrait** : la plaque du score et du combo en haut à gauche, les boutons du kit en haut à droite, la grille sur toute la largeur, la place de l'annonce, puis en bas le plateau des trois pièces, côte à côte ;
//   · **large** (500 px de haut ou plus) : la plaque au-dessus de la grille, centrée, l'annonce dessous, le plateau à droite en colonne ; les boutons en haut à gauche ;
//   · **couché bas** (téléphone) : les boutons, la plaque et l'annonce dans une colonne à gauche, la grille sur toute la hauteur, le plateau à droite.
// **Le plateau des trois pièces (lot B8)** : trois emplacements de la même taille, chacun une grande cible tactile, et les trois pièces à UNE MÊME ÉCHELLE FIXE — `PART_PLATEAU` des cases de la grille, jamais ajustée à la pièce (règle de B7) :
// un domino paraît petit, un 3 × 3 gros. Si le plateau ne tient pas, c'est la grille qui rapetisse, jamais les pièces. Saisie : la pièce grossit à la taille des cases de la grille (`cote`) et reste sous le doigt.
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Disposition {
  portrait: boolean;
  /** Le côté d'une case de la grille, en pixels. */
  cote: number;
  grille: Rect;
  /** Le plateau des trois pièces (sa carte, étiquette comprise). */
  plateau: Rect;
  /** Les trois emplacements, de gauche à droite (portrait) ou de haut en bas (paysage) : on prend la pièce n'importe où dans son emplacement. */
  emplacements: readonly [Rect, Rect, Rect];
  /** Les plaques du score et du combo. */
  score: Rect;
  combo: Rect;
  /** La ligne d'aide (avant la première pose). */
  aide: Rect;
  /** Là où le kit pose son bouton (la pause) : rien d'autre n'y est dessiné. */
  boutons: Rect;
  /** Le côté d'une case d'une pièce au repos dans son emplacement : `PART_PLATEAU` × `cote`, le même pour toutes les pièces et tous les emplacements. */
  coteMain: number;
  /** Le centre où une pièce est posée dans chaque emplacement. */
  centresMain: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
}

export const MARGE = 8;
export const BOUTON = 44;
/** La hauteur de la plaque du score et du combo. */
export const HAUTEUR_PLAQUE = 44;
/** La place gardée sous la grille pour l'annonce (« Aimant à la prochaine série »), sur deux lignes au plus. */
export const HAUTEUR_ANNONCE = 44;
/** Les boutons du kit (plein écran, pause), groupés. */
const LARGEUR_BOUTONS = 2 * BOUTON + MARGE;
const ECART = 14;
const ECART_PORTRAIT = 8;
/** Lot B8 — les pièces au repos : leur part de la taille des cases de la grille, fixe, la même pour les 40 pièces. 0,46 est le plus grand pas de 0,01 pour lequel, au téléphone en portrait, trois emplacements de la barre de 5 tiennent côte à côte sous une grille de 90 % de la largeur. */
export const PART_PLATEAU = 0.46;
/** Le vide autour de la plus grande pièce, dans son emplacement. */
const PAD_EMPLACEMENT = 4;
/** L'écart entre deux emplacements. */
const ECART_EMPLACEMENT = 6;
/** La marge de la carte du plateau, autour des emplacements (la référence : la carte respire). */
const MARGE_CARTE = 8;
/** En dessous de cette hauteur utile, un écran couché range la plaque et l'annonce à gauche de la grille. */
const HAUTEUR_COUCHE_BAS = 500;
/** La colonne de gauche d'un écran couché bas. */
const COLONNE_MIN = 180;
/** La plus longue pièce du catalogue : la barre de 5 (1 × 5 ou 5 × 1). Les autres tiennent dans 3 × 3, 4 × 1 ou 3 × 2. */
export const LONGUEUR_MAX = 5;

/** Les tailles de la plaque : le score (jamais sous `VALEUR_MIN`) et le mot « Combo » (jamais sous 12 px). */
export const VALEUR_MIN = 18;
export const metriquesPlaque = (h: number): { etiquette: number; valeur: number; pad: number } => ({ etiquette: Math.max(12, Math.round(h * 0.3)), valeur: Math.max(20, Math.round(h * 0.45)), pad: Math.max(9, Math.round(h * 0.25)) });

/** Le côté d'un emplacement (un carré) : la plus grande pièce (5 de long) à l'échelle du plateau, et son vide. */
const tailleEmplacement = (cote: number): number => Math.ceil(LONGUEUR_MAX * PART_PLATEAU * cote) + 2 * PAD_EMPLACEMENT;

function finir(estPortrait: boolean, cote: number, grille: Rect, plateau: Rect, emplacements: [Rect, Rect, Rect], score: Rect, combo: Rect, aide: Rect, boutons: Rect): Disposition {
  const centre = (r: Rect): { x: number; y: number } => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  return {
    portrait: estPortrait,
    cote,
    grille,
    plateau,
    emplacements,
    score,
    combo,
    aide,
    boutons,
    coteMain: PART_PLATEAU * cote,
    centresMain: [centre(emplacements[0]), centre(emplacements[1]), centre(emplacements[2])],
  };
}

const hauteurColonne = (s: number): number => TAILLE_SERIE * s + (TAILLE_SERIE - 1) * ECART_EMPLACEMENT + 2 * MARGE_CARTE;

/** La plaque d'un seul tenant, coupée en deux rectangles : le score (la moitié) puis le combo. */
function plaques(x: number, y: number, w: number): [Rect, Rect] {
  const moitie = Math.floor(w / 2);
  return [{ x, y, w: moitie, h: HAUTEUR_PLAQUE }, { x: x + moitie, y, w: w - moitie, h: HAUTEUR_PLAQUE }];
}

/** Le plateau en colonne et ses trois emplacements. */
function colonne(x: number, y: number, s: number): [Rect, [Rect, Rect, Rect]] {
  const emp = (k: number): Rect => ({ x: x + MARGE_CARTE, y: y + MARGE_CARTE + k * (s + ECART_EMPLACEMENT), w: s, h: s });
  return [{ x, y, w: s + 2 * MARGE_CARTE, h: hauteurColonne(s) }, [emp(0), emp(1), emp(2)]];
}

function paysage(largeur: number, hauteur: number): Disposition {
  const bas = hauteur < HAUTEUR_COUCHE_BAS;
  const boutons: Rect = { x: 0, y: 0, w: LARGEUR_BOUTONS, h: BOUTON };
  const autour = HAUTEUR_PLAQUE + HAUTEUR_ANNONCE + 2 * ECART_PORTRAIT;
  let cote = Math.max(1, Math.floor((hauteur - (bas ? 0 : autour)) / COLONNES));
  // Le côté d'une case est le plus grand pour lequel tout tient : la colonne de gauche (couché bas), la grille, le plateau à droite.
  for (; cote > 1; cote--) {
    const s = tailleEmplacement(cote);
    const gauche = bas ? COLONNE_MIN + ECART : 0;
    if (gauche + cote * COLONNES + ECART + s + 2 * MARGE_CARTE <= largeur && hauteurColonne(s) <= hauteur) break;
  }
  const g = cote * COLONNES;
  const s = tailleEmplacement(cote);
  const colD = s + 2 * MARGE_CARTE;
  const colG = bas ? Math.min(240, Math.max(COLONNE_MIN, largeur - g - colD - 2 * ECART)) : 0;
  // La grille est centrée ; si une colonne ne tient pas ainsi, elle se décale.
  const xMin = bas ? colG + ECART : 0;
  const gx = Math.max(xMin, Math.min(largeur - colD - ECART - g, Math.floor((largeur - g) / 2)));
  const gy = bas ? Math.floor((hauteur - g) / 2) : Math.floor((hauteur - g - autour) / 2) + HAUTEUR_PLAQUE + ECART_PORTRAIT;
  const grille: Rect = { x: gx, y: gy, w: g, h: g };
  const hCol = hauteurColonne(s);
  const [plateau, emplacements] = colonne(gx + g + ECART, Math.max(0, Math.min(hauteur - hCol, Math.round(gy - (hCol - g) / 2))), s);
  const wp = bas ? colG : Math.min(280, g);
  const xp = bas ? gx - ECART - colG : gx + Math.floor((g - wp) / 2);
  const yp = bas ? BOUTON + ECART_PORTRAIT : gy - ECART_PORTRAIT - HAUTEUR_PLAQUE;
  const [score, combo] = plaques(xp, yp, wp);
  const yA = bas ? yp + HAUTEUR_PLAQUE + ECART_PORTRAIT : gy + g + ECART_PORTRAIT;
  const aide: Rect = bas ? { x: xp, y: yA, w: colG, h: Math.max(0, gy + g - yA) } : { x: gx, y: yA, w: g, h: HAUTEUR_ANNONCE };
  return finir(false, cote, grille, plateau, emplacements, score, combo, aide, boutons);
}

function portrait(largeur: number, hauteur: number): Disposition {
  const boutons: Rect = { x: Math.max(0, largeur - LARGEUR_BOUTONS), y: 0, w: LARGEUR_BOUTONS, h: BOUTON };
  const [score, combo] = plaques(0, 0, Math.max(120, Math.min(250, largeur - LARGEUR_BOUTONS - MARGE)));
  const largeurPlateau = (cote: number): number => TAILLE_SERIE * tailleEmplacement(cote) + (TAILLE_SERIE - 1) * ECART_EMPLACEMENT + 2 * MARGE_CARTE;
  const hauteurPlateau = (cote: number): number => tailleEmplacement(cote) + 2 * MARGE_CARTE;
  const haut = HAUTEUR_PLAQUE + ECART_PORTRAIT;
  let cote = Math.max(1, Math.floor(largeur / COLONNES));
  while (cote > 1 && (largeurPlateau(cote) > largeur || haut + cote * COLONNES + 2 * ECART_PORTRAIT + HAUTEUR_ANNONCE + hauteurPlateau(cote) > hauteur)) cote--;
  const g = cote * COLONNES;
  const grille: Rect = { x: Math.floor((largeur - g) / 2), y: haut, w: g, h: g };
  const bas = grille.y + g + ECART_PORTRAIT;
  const s = tailleEmplacement(cote);
  const hp = Math.max(1, Math.min(hauteurPlateau(cote), hauteur - bas));
  const wp = Math.min(largeur, largeurPlateau(cote));
  const plateau: Rect = { x: Math.floor((largeur - wp) / 2), y: hauteur - hp, w: wp, h: hp };
  const emp = (k: number): Rect => ({ x: plateau.x + MARGE_CARTE + k * (s + ECART_EMPLACEMENT), y: plateau.y + MARGE_CARTE, w: s, h: s });
  const aide: Rect = { x: 0, y: bas, w: largeur, h: Math.max(0, plateau.y - bas - ECART_PORTRAIT) };
  return finir(true, cote, grille, plateau, [emp(0), emp(1), emp(2)], score, combo, aide, boutons);
}

/** La partie finie : la grille seule, la plus grande possible, centrée (l'arrivée du kit se pose à côté ; le reste ne sert plus). */
export function grilleSeule(d: Disposition, largeur: number, hauteur: number): Disposition {
  const cote = Math.max(1, Math.floor(Math.min(largeur, hauteur - HAUTEUR_PLAQUE - ECART_PORTRAIT) / COLONNES));
  const g = cote * COLONNES;
  const y = Math.max(HAUTEUR_PLAQUE + ECART_PORTRAIT, Math.floor((hauteur - g) / 2));
  const wp = Math.min(250, g);
  const [score, combo] = plaques(Math.floor((largeur - wp) / 2), y - ECART_PORTRAIT - HAUTEUR_PLAQUE, wp);
  return { ...d, cote, grille: { x: Math.floor((largeur - g) / 2), y, w: g, h: g }, score, combo, aide: { x: 0, y: 0, w: 0, h: 0 } };
}

/** La disposition d'une scène de `largeur` × `hauteur` pixels (la zone utile, marges de sécurité déduites) : celle des deux qui donne la plus grande grille ; à égalité, le portrait si l'écran est plus haut que large. */
export function disposer(largeur: number, hauteur: number): Disposition {
  const p = portrait(largeur, hauteur);
  const l = paysage(largeur, hauteur);
  return p.cote > l.cote || (p.cote === l.cote && hauteur >= largeur) ? p : l;
}

export const dans = (r: Rect, x: number, y: number): boolean => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export const sechevauchent = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
