// Lots TCG11b et TCG11c — **les pièces du Garage** : le catalogue et l'équipement lu avec méfiance. Un fichier à part (et non la suite de `garage.ts`) : le jeu le charge **à la demande** (Garage,
// arrivée, synchronisation), et le premier chargement de Track n'en porte pas la table (budgets). Les règles de déblocage sont à côté (`piecesDuJour.ts`, `piecesCampagne.ts`). Il n'importe rien.
// --- Les pièces du Garage (lot TCG11b) ------------------------------------------------------------------------------------------------------------
// Des pièces **cosmétiques** en plus de la voiture, de la couleur et du motif (qui ne changent pas : rien n'est reverrouillé) : **80 à gagner**, et d'autres offertes dès la première minute. Tout se
// gagne en jouant, rien ne s'achète. **Une donnée à part**, comme la voiture : jamais dans la rediffusion ni dans la simulation (golden et rediffusions ne bougent pas).

/**
 * Les catégories de pièces, dans l'ordre où elles sont rangées : celles du lot TCG11b (flammes, plaque, traînée, autocollants, jantes, klaxon), puis celles du lot TCG11c (peinture, finition, deux tons,
 * grandes livrées, emplacement et taille du numéro et des autocollants, police, forme et finition des jantes, kit de carrosserie).
 */
export const CATEGORIES_PIECES = ["flammes", "plaque", "trainee", "sticker", "jantes", "klaxon", "peinture", "finition", "deuxTons", "livree", "zone", "taille", "police", "roue", "janteFini", "aileron", "lame", "jupes", "capot", "echappement", "neon", "neonMode", "fumee", "flammeStyle", "arrivee"] as const;
export type CategoriePiece = (typeof CATEGORIES_PIECES)[number];

/** Les couleurs de peinture du lot TCG11c : les huit de la voiture (offertes, comme avant) puis les nouvelles ; `voiture` : « la couleur choisie pour la voiture » (ou « automatique » pour une seconde teinte). */
export const COULEURS_PIECES = ["voiture", "orange", "grenat", "fuchsia", "glycine", "petrole", "lagon", "olive", "poudre", "blanc", "noir", "rouge", "cobalt", "jaune", "sapin", "argent", "graphite", "bordeaux", "violet", "turquoise", "rose", "citron", "corail", "bleunuit", "or"] as const;

/** Les pièces de chaque catégorie, dans l'ordre du Garage ; **la première est celle de départ**, et d'autres peuvent être offertes (règle `defaut` : `estDeDepart`). */
export const PIECES: Readonly<Record<CategoriePiece, readonly string[]>> = {
  flammes: ["orange", "bleue", "verte", "violette", "rose", "blanche", "arc", "doree", "cyan", "lime"],
  plaque: ["blanche", "noire", "degrade", "damier"],
  // Lot TCG11d : `eclairs` et `arcenciel` s'ajoutent ; les autres gardent leur identifiant et leur règle (les traînées déjà gagnées le restent ; le ruban est refait, c'est la même pièce).
  trainee: ["aucune", "etincelles", "ruban", "fumee", "filantes", "eclairs", "arcenciel"],
  sticker: ["aucun", "etoile", "eclair", "flamme", "nuage", "visage", "soleil", "lune", "fleur", "poisson", "couronne", "coeur", "crane", "trefle", "diamant", "fusee", "cible", "ancre", "piment"],
  jantes: ["argent", "noir", "bronze", "blanc", "assortie", "lagon", "or"],
  klaxon: ["duo", "fanfare", "cloche", "coucou", "gamme", "clown"],
  peinture: COULEURS_PIECES,
  finition: ["brillant", "mat", "metal", "nacre", "chrome"],
  deuxTons: ["aucun", "toit", "capot", "bas"],
  livree: ["aucune", "flammes", "damier", "degrade", "rallye", "camouflage", "eclaboussures", "tigre", "circuit", "pixels", "vagues", "eclairs", "vitesse"],
  zone: ["plaques", "portieres", "capot", "toit", "aileron"],
  taille: ["petit", "moyen", "grand"],
  police: ["classique", "carree", "pochoir"],
  roue: ["origine", "cinq", "branches", "multi", "turbine", "disque", "etoile", "nervures"],
  janteFini: ["origine", "mat", "chrome", "satine"],
  aileron: ["origine", "aucun", "becquet", "gt", "haut"],
  lame: ["origine", "lame"],
  jupes: ["origine", "jupes"],
  capot: ["origine", "prises"],
  echappement: ["origine", "double", "quad"],
  // Lot TCG11d — les effets : les néons sous caisse (dix couleurs dont l'arc-en-ciel, et leur mode), la fumée de pneus (dix couleurs et la classique), la forme des flammes, l'effet d'arrivée.
  neon: ["aucun", "violet", "cyan", "bleu", "vert", "rose", "jaune", "orange", "rouge", "blanc", "arc"],
  neonMode: ["fixe", "pulse"],
  fumee: ["classique", "rose", "bleue", "verte", "violette", "jaune", "orange", "rouge", "cyan", "blanche", "arc"],
  flammeStyle: ["goutte", "jet", "torche", "comete", "plume"],
  arrivee: ["classique", "confettis", "feu", "eclair"],
};

/** La clé d'une pièce dans les listes échangées avec le serveur : `flammes:violette`, `sticker:etoile`. */
export const clePiece = (cat: CategoriePiece, id: string): string => `${cat}:${id}`;

/** Une pièce lue d'une clé (`flammes:violette`), ou `null` si elle n'existe pas. */
export function pieceDeCle(cle: unknown): { cat: CategoriePiece; id: string } | null {
  if (typeof cle !== "string") return null;
  const i = cle.indexOf(":");
  if (i < 0) return null;
  const cat = cle.slice(0, i);
  const id = cle.slice(i + 1);
  return (CATEGORIES_PIECES as readonly string[]).includes(cat) && PIECES[cat as CategoriePiece].includes(id) ? { cat: cat as CategoriePiece, id } : null;
}

/**
 * Combien de pièces d'une catégorie sont **offertes** (les premières de sa liste) : un quand elle n'est pas là, la seule pièce de départ. La règle est ici et non dans les tables de déblocage, que le Garage et la
 * synchronisation n'ont pas à charger (budgets) ; les deux tables (`piecesDuJour.ts`, `piecesCampagne.ts`) disent la même chose (vérifié par `garagePieces.test.ts`).
 */
const OFFERTES: Readonly<Partial<Record<CategoriePiece, number>>> = { peinture: 15, finition: 2, deuxTons: 4, livree: 5, sticker: 4, zone: 5, taille: 3, police: 2, roue: 3, janteFini: 2, aileron: 4, neon: 3, neonMode: 2, fumee: 2, flammeStyle: 2, arrivee: 2 };

/** Une pièce offerte : toujours là, jamais comptée ni vérifiée. */
export const estDeDepart = (cat: CategoriePiece, id: string): boolean => {
  const i = PIECES[cat].indexOf(id);
  return i >= 0 && i < (OFFERTES[cat] ?? 1);
};

/** Le nombre de pièces à gagner (hors celles qui sont offertes) : 100 depuis le lot TCG11d. */
export const TOTAL_PIECES = CATEGORIES_PIECES.reduce((n, c) => n + PIECES[c].length - (OFFERTES[c] ?? 1), 0);

/**
 * Ce que le joueur a équipé : une pièce par emplacement et le numéro (00 à 99, libre ; `null` : aucun). `peinture` / `couleur2` / `teinte1` / `teinte2` sont des couleurs (`voiture` : celle de la voiture, ou
 * automatique) ; les autocollants ont cinq emplacements (portière, malle, capot, toit, aileron).
 */
export interface PiecesEquipees {
  flammes: string;
  plaque: string;
  trainee: string;
  jantes: string;
  klaxon: string;
  stickerP: string;
  stickerM: string;
  stickerC: string;
  stickerT: string;
  stickerA: string;
  autocollantTaille: string;
  peinture: string;
  finition: string;
  deuxTons: string;
  couleur2: string;
  livree: string;
  teinte1: string;
  teinte2: string;
  numeroZone: string;
  numeroTaille: string;
  police: string;
  roue: string;
  janteFini: string;
  aileron: string;
  lame: string;
  jupes: string;
  capot: string;
  echappement: string;
  neon: string;
  neonMode: string;
  fumee: string;
  flammeStyle: string;
  arrivee: string;
  numero: number | null;
}

/** Les pièces de départ : la voiture telle qu'elle était avant les pièces (flammes orange, plaque blanche, ni traînée ni autocollant ni numéro, jantes argent, klaxon duo, peinture brillante de la voiture, carrosserie d'origine). */
export const PIECES_PAR_DEFAUT: Readonly<PiecesEquipees> = Object.freeze({
  flammes: "orange",
  plaque: "blanche",
  trainee: "aucune",
  jantes: "argent",
  klaxon: "duo",
  stickerP: "aucun",
  stickerM: "aucun",
  stickerC: "aucun",
  stickerT: "aucun",
  stickerA: "aucun",
  autocollantTaille: "petit",
  peinture: "voiture",
  finition: "brillant",
  deuxTons: "aucun",
  couleur2: "voiture",
  livree: "aucune",
  teinte1: "voiture",
  teinte2: "voiture",
  numeroZone: "plaques",
  numeroTaille: "moyen",
  police: "classique",
  roue: "origine",
  janteFini: "origine",
  aileron: "origine",
  lame: "origine",
  jupes: "origine",
  capot: "origine",
  echappement: "origine",
  neon: "aucun",
  neonMode: "fixe",
  fumee: "classique",
  flammeStyle: "goutte",
  arrivee: "classique",
  numero: null,
});

/** Les champs de `PiecesEquipees` qui sont une pièce, avec leur catégorie (plusieurs champs partagent une catégorie : les autocollants, les couleurs, les tailles). */
export const EMPLACEMENTS_PIECES: Readonly<Record<Exclude<keyof PiecesEquipees, "numero">, CategoriePiece>> = {
  flammes: "flammes",
  plaque: "plaque",
  trainee: "trainee",
  jantes: "jantes",
  klaxon: "klaxon",
  stickerP: "sticker",
  stickerM: "sticker",
  stickerC: "sticker",
  stickerT: "sticker",
  stickerA: "sticker",
  autocollantTaille: "taille",
  peinture: "peinture",
  finition: "finition",
  deuxTons: "deuxTons",
  couleur2: "peinture",
  livree: "livree",
  teinte1: "peinture",
  teinte2: "peinture",
  numeroZone: "zone",
  numeroTaille: "taille",
  police: "police",
  roue: "roue",
  janteFini: "janteFini",
  aileron: "aileron",
  lame: "lame",
  jupes: "jupes",
  capot: "capot",
  echappement: "echappement",
  neon: "neon",
  neonMode: "neonMode",
  fumee: "fumee",
  flammeStyle: "flammeStyle",
  arrivee: "arrivee",
};

const emplacements = Object.keys(EMPLACEMENTS_PIECES) as (keyof typeof EMPLACEMENTS_PIECES)[];

/** Le numéro d'une donnée quelconque : un entier de 0 à 99, sinon `null`. */
export const numeroLu = (brut: unknown): number | null => (typeof brut === "number" && Number.isInteger(brut) && brut >= 0 && brut <= 99 ? brut : null);

/** Les pièces équipées lues d'une donnée quelconque (corps d'une requête, base, navigateur) : **champ par champ**, ce qui est illisible ou inconnu retombe sur la pièce de départ (jamais d'erreur). */
export function piecesLues(brut: unknown): PiecesEquipees {
  const p: PiecesEquipees = { ...PIECES_PAR_DEFAUT };
  if (!brut || typeof brut !== "object" || Array.isArray(brut)) return p;
  const o = brut as Record<string, unknown>;
  for (const champ of emplacements) {
    const v = o[champ];
    if (typeof v === "string" && PIECES[EMPLACEMENTS_PIECES[champ]].includes(v)) p[champ] = v;
  }
  p.numero = numeroLu(o.numero);
  return p;
}

/** Ces pièces sont-elles toutes celles de départ ? */
export const piecesDeDepart = (p: PiecesEquipees): boolean => p.numero === null && emplacements.every((c) => p[c] === PIECES_PAR_DEFAUT[c]);

/** Les clés des pièces **à gagner** que ces pièces équipent (une clé une fois, même posée sur deux emplacements) : ce que le serveur vérifie. */
export function clesEquipees(p: PiecesEquipees): string[] {
  const cles = new Set<string>();
  for (const champ of emplacements) if (!estDeDepart(EMPLACEMENTS_PIECES[champ], p[champ])) cles.add(clePiece(EMPLACEMENTS_PIECES[champ], p[champ]));
  return [...cles];
}

/** Les pièces équipées qui ne sont pas gagnées (`gagnees` : les clés à gagner que le joueur a). */
export const piecesNonGagnees = (p: PiecesEquipees, gagnees: ReadonlySet<string>): string[] => clesEquipees(p).filter((c) => !gagnees.has(c));

/**
 * Les pièces qu'un joueur a le droit de garder : celles qu'il annonce **si elles sont gagnées** (`ouvert` : tout est gagné, le joueur de démonstration de la recette) ; chaque pièce non gagnée retombe
 * sur celle de départ de son emplacement. Le numéro est libre.
 */
export function piecesAutorisees(brut: unknown, gagnees: ReadonlySet<string>, ouvert = false): PiecesEquipees {
  const p = piecesLues(brut);
  if (ouvert) return p;
  for (const champ of emplacements) if (!estDeDepart(EMPLACEMENTS_PIECES[champ], p[champ]) && !gagnees.has(clePiece(EMPLACEMENTS_PIECES[champ], p[champ]))) p[champ] = PIECES_PAR_DEFAUT[champ];
  return p;
}

/** Les pièces gardées en base : `NULL` pour celles de départ, sinon le JSON des seuls champs qui ne sont pas de départ (`{"flammes":"bleue","numero":7}`). */
export function coderPieces(p: PiecesEquipees): string | null {
  if (piecesDeDepart(p)) return null;
  const o: Record<string, string | number> = {};
  for (const champ of emplacements) if (p[champ] !== PIECES_PAR_DEFAUT[champ]) o[champ] = p[champ];
  if (p.numero !== null) o.numero = p.numero;
  return JSON.stringify(o);
}

/** Les pièces lues en base : `NULL` ou une valeur abîmée donnent celles de départ. */
export function decoderPieces(code: string | null | undefined): PiecesEquipees {
  if (typeof code !== "string") return { ...PIECES_PAR_DEFAUT };
  try {
    return piecesLues(JSON.parse(code) as unknown);
  } catch {
    return { ...PIECES_PAR_DEFAUT };
  }
}

/** Deux jeux de pièces sont-ils les mêmes ? */
export const memesPieces = (a: PiecesEquipees, b: PiecesEquipees): boolean => a.numero === b.numero && emplacements.every((c) => a[c] === b[c]);
