// Lot TCG11b — **les pièces du Garage** (flammes, plaque, traînée, autocollants, jantes, klaxon) : le catalogue, la règle de Du Jour, l'équipement lu avec méfiance. Un fichier à part
// (et non la suite de `garage.ts`) : le jeu le charge **à la demande** (Garage, arrivée, synchronisation), et le premier chargement de Track n'en porte pas la table (budgets).
// Fichier léger (lot 36) : il n'importe que `garage.ts`.
import type { ProgresGarage } from "./garage";

// --- Les pièces du Garage (lot TCG11b) ------------------------------------------------------------------------------------------------------------
// Six catégories de pièces **cosmétiques** en plus de la voiture, de la couleur et du motif (qui ne changent pas : rien n'est reverrouillé) : les flammes du turbo (6 couleurs à
// gagner), la plaque (3), la traînée (4), les autocollants (10, sur deux emplacements : portière et malle ; le numéro 00 à 99 est libre), les jantes (6, couleur et finition) et
// le klaxon de victoire (5) : **34 pièces à gagner**, plus celle de départ de chaque catégorie. Tout se gagne en jouant, rien ne s'achète. **Une donnée à part**, comme la voiture : jamais
// dans la rediffusion ni dans la simulation (golden et rediffusions ne bougent pas). La règle de Du Jour est ici (`DEBLOCAGES_PIECES`) ; celle de la campagne (CrazyGames, et Du Jour « ou »
// la campagne, comme pour les voitures au lot PDJ1) est dans `garageCrazyGames.ts`. La table est celle de la maquette (`docs/track/maquettes/personnalisation.html`, lot MQ2).

/** Les catégories de pièces, dans l'ordre où le Garage les montre (celui des lots : flammes, plaque, traînée d'abord ; le klaxon en dernier). */
export const CATEGORIES_PIECES = ["flammes", "plaque", "trainee", "sticker", "jantes", "klaxon"] as const;
export type CategoriePiece = (typeof CATEGORIES_PIECES)[number];

/** Les pièces de chaque catégorie, dans l'ordre du Garage ; **la première est celle de départ** (offerte, toujours là). */
export const PIECES: Readonly<Record<CategoriePiece, readonly string[]>> = {
  flammes: ["orange", "bleue", "verte", "violette", "rose", "blanche", "arc"],
  plaque: ["blanche", "noire", "degrade", "damier"],
  trainee: ["aucune", "etincelles", "ruban", "fumee", "filantes"],
  sticker: ["aucun", "etoile", "eclair", "flamme", "nuage", "visage", "soleil", "lune", "fleur", "poisson", "couronne"],
  jantes: ["argent", "noir", "bronze", "blanc", "assortie", "lagon", "or"],
  klaxon: ["duo", "fanfare", "cloche", "coucou", "gamme", "clown"],
};

/** Le nombre de pièces à gagner (hors celles de départ) : 34. */
export const TOTAL_PIECES = CATEGORIES_PIECES.reduce((n, c) => n + PIECES[c].length - 1, 0);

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

/** Comment une pièce se gagne sur Du Jour : `defaut` (celle de départ) ou un seuil de la progression du jour (jours joués, circuits du jour à l'or, à la médaille d'auteur, plus longue série). */
export type DeblocagePiece = { type: "defaut" } | { type: "jours" | "or" | "auteur" | "serie"; nombre: number };

const dep: DeblocagePiece = { type: "defaut" };
const jours = (nombre: number): DeblocagePiece => ({ type: "jours", nombre });
const ors = (nombre: number): DeblocagePiece => ({ type: "or", nombre });
const auteurs = (nombre: number): DeblocagePiece => ({ type: "auteur", nombre });
const series = (nombre: number): DeblocagePiece => ({ type: "serie", nombre });

/**
 * **La table de Du Jour (décision de Nathan, lot TCG11b, d'après la maquette MQ2)** : une ligne par pièce. Les séries (7, 14, 21 et 30 jours d'affilée) sont une règle neuve du Garage. Du Jour :
 * cette règle **ou** celle de la campagne (`garageCrazyGames.ts`) suffit. Une ligne à changer pour ajuster une règle — **jamais vers le haut pour une pièce déjà donnée** (rien ne se reverrouille :
 * le serveur ne retire pas, mais une pièce équipée qu'une règle ne donne plus serait refusée à l'enregistrement).
 */
export const DEBLOCAGES_PIECES: Readonly<Record<CategoriePiece, Readonly<Record<string, DeblocagePiece>>>> = {
  flammes: { orange: dep, bleue: jours(4), verte: jours(9), violette: jours(18), rose: jours(25), blanche: ors(8), arc: series(14) },
  plaque: { blanche: dep, noire: jours(12), degrade: jours(28), damier: series(30) },
  trainee: { aucune: dep, etincelles: jours(6), ruban: series(7), fumee: jours(22), filantes: auteurs(1) },
  sticker: { aucun: dep, etoile: jours(1), eclair: jours(5), flamme: jours(11), nuage: jours(13), visage: jours(15), soleil: ors(3), lune: jours(24), fleur: jours(26), poisson: jours(35), couronne: auteurs(5) },
  jantes: { argent: dep, noir: jours(2), bronze: jours(8), blanc: jours(16), assortie: ors(4), lagon: jours(20), or: auteurs(2) },
  klaxon: { duo: dep, fanfare: jours(10), cloche: ors(5), coucou: jours(19), gamme: series(21), clown: jours(45) },
};

/** Où en est le joueur pour une pièce de Du Jour : `fait` sur `nombre` (`null` : celle de départ, rien à compter). */
export function avancementPiece(d: DeblocagePiece, p: ProgresGarage): { fait: number; nombre: number } | null {
  if (d.type === "defaut") return null;
  return { fait: Math.min(p[d.type] ?? 0, d.nombre), nombre: d.nombre };
}

/** La pièce est-elle gagnée par la règle de Du Jour ? */
export function pieceDebloquee(d: DeblocagePiece, p: ProgresGarage): boolean {
  const a = avancementPiece(d, p);
  return a === null || a.fait >= a.nombre;
}

/** Les pièces **à gagner** (jamais celles de départ) que la règle de Du Jour donne pour cette progression, dans l'ordre du Garage. */
export function piecesDuJour(p: ProgresGarage): string[] {
  const gagnees: string[] = [];
  for (const cat of CATEGORIES_PIECES) for (const id of PIECES[cat].slice(1)) if (pieceDebloquee(DEBLOCAGES_PIECES[cat][id]!, p)) gagnees.push(clePiece(cat, id));
  return gagnees;
}

/** Les pièces de `apres` qui ne sont pas dans `avant` (une course vient de les débloquer), dans l'ordre du Garage. */
export const nouvellesPieces = (avant: readonly string[], apres: readonly string[]): string[] => {
  const deja = new Set(avant);
  return apres.filter((c) => !deja.has(c));
};

/** Ce que le joueur a équipé : une pièce par catégorie (deux autocollants : portière et malle) et le numéro (00 à 99, libre ; `null` : aucun). */
export interface PiecesEquipees {
  flammes: string;
  plaque: string;
  trainee: string;
  jantes: string;
  klaxon: string;
  stickerP: string;
  stickerM: string;
  numero: number | null;
}

/** Les pièces de départ : rien de plus que ce qu'avait la voiture avant le lot TCG11b (flammes orange, plaque blanche, ni traînée, ni autocollant, ni numéro, jantes argent, klaxon duo). */
export const PIECES_PAR_DEFAUT: Readonly<PiecesEquipees> = Object.freeze({ flammes: "orange", plaque: "blanche", trainee: "aucune", jantes: "argent", klaxon: "duo", stickerP: "aucun", stickerM: "aucun", numero: null });

/** Les champs de `PiecesEquipees` qui sont une pièce, avec leur catégorie (les deux autocollants partagent celle des autocollants). */
export const EMPLACEMENTS_PIECES: Readonly<Record<Exclude<keyof PiecesEquipees, "numero">, CategoriePiece>> = { flammes: "flammes", plaque: "plaque", trainee: "trainee", jantes: "jantes", klaxon: "klaxon", stickerP: "sticker", stickerM: "sticker" };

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
  for (const champ of emplacements) if (p[champ] !== PIECES_PAR_DEFAUT[champ]) cles.add(clePiece(EMPLACEMENTS_PIECES[champ], p[champ]));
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
  for (const champ of emplacements) if (p[champ] !== PIECES_PAR_DEFAUT[champ] && !gagnees.has(clePiece(EMPLACEMENTS_PIECES[champ], p[champ]))) p[champ] = PIECES_PAR_DEFAUT[champ];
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
