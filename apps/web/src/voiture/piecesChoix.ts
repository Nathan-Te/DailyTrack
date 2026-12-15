// Lot TCG11b — **les pièces du Garage côté appareil** : ce qu'on a gagné, ce qu'on a équipé, ce qu'on a déjà vu. Tout vit dans la clé `cdj:track:garage` (donnée de jeu, déjà gardée par la sauvegarde du
// compte de CrazyGames), à côté du choix de voiture : `pieces` (les pièces équipées), `piecesGagnees` (la dernière liste du serveur), `piecesVues` (la pastille « Nouveau »). Les règles
// (catalogue, déblocages, vérification) sont dans `@cdj/sim` (`garage.ts`, `garageCrazyGames.ts`) ; **le serveur recalcule et vérifie** (`PUT /api/garage`), cet appareil n'en est que la copie.
//
// Gagnées = le serveur de Du Jour (`noterPiecesGagnees`) **ou** la campagne lue sur l'appareil (`regle.r.progres`, comme les voitures du lot PDJ1) ; sur CrazyGames (règle sans `fusion`) : la campagne seule.
// Une pièce équipée qui n'est plus gagnée (changement de règle, appareil neuf) retombe sur celle de départ à la lecture : le jeu ne montre jamais une pièce qu'on n'a pas.
// Chargé **à la demande** (le Garage, le rendu des pièces, l'arrivée) : jamais dans le premier chargement.
import { CATEGORIES_PIECES, PIECES, PIECES_PAR_DEFAUT, clePiece, memesPieces, pieceDeCle, piecesAutorisees, piecesCampagne, type PiecesEquipees } from "@cdj/sim";
import { gameStorage } from "../storage";
import { ecrire, lire, regle, voitureChoisie } from "./choix";

type Lecture = () => Pick<Storage, "getItem">;
type Ecriture = () => Pick<Storage, "getItem" | "setItem">;

/** Les clés de pièces connues d'une liste lue (le reste est ignoré). */
const cles = (brut: unknown): string[] => (Array.isArray(brut) ? brut.filter((c): c is string => typeof c === "string" && pieceDeCle(c) !== null) : []);

/** Toutes les pièces à gagner (la table du Garage) : celles que montre la recette d'un joueur qui a tout (`?api=demo` avec `?debug&ouverte`). */
export const TOUTES_LES_CLES: readonly string[] = CATEGORIES_PIECES.flatMap((c) => PIECES[c].slice(1).map((id) => clePiece(c, id)));

/** Les pièces gagnées : ce que le serveur a dit (Du Jour) plus ce que la campagne donne ; la campagne seule sous la règle de CrazyGames. Les pièces de départ ne sont pas dedans. */
export function piecesGagnees(stockage: Lecture = gameStorage): Set<string> {
  const r = regle.r;
  const campagne = r ? piecesCampagne(r.progres(stockage())) : [];
  if (r && !r.fusion) return new Set(campagne);
  return new Set([...cles(lire(stockage).piecesGagnees), ...campagne]);
}

/** Les pièces équipées sur cet appareil : celles de départ si rien n'est gardé ; une pièce non gagnée retombe sur celle de départ de son emplacement. */
export function piecesEquipees(stockage: Lecture = gameStorage): PiecesEquipees {
  return piecesAutorisees(lire(stockage).pieces, piecesGagnees(stockage));
}

/** Équipe des pièces (le Garage) ; une pièce non gagnée n'est pas écrite. Vrai si quelque chose a changé. */
export function equiperPieces(maj: Partial<PiecesEquipees>, stockage: Ecriture = gameStorage): boolean {
  const avant = piecesEquipees(stockage);
  const apres = piecesAutorisees({ ...avant, ...maj }, piecesGagnees(stockage));
  if (memesPieces(avant, apres)) return false;
  // Le choix de voiture est écrit avec elles (même celui par défaut) : sans lui, le choix local n'est pas « lisible » et rien ne partirait au serveur.
  const c = voitureChoisie(stockage);
  return ecrire(stockage, { pieces: apres, id: c.id, couleur: c.couleur, motif: c.motif, teinteMotif: c.teinteMotif });
}

/** Note la réponse du serveur (les pièces gagnées) : elle remplace la précédente. Sous la règle de CrazyGames (la campagne seule), rien. */
export function noterPiecesGagnees(gagnees: readonly string[], stockage: Ecriture = gameStorage): void {
  if (regle.r && !regle.r.fusion) return;
  const liste = cles(gagnees);
  if (JSON.stringify(liste) !== JSON.stringify(cles(lire(stockage).piecesGagnees))) ecrire(stockage, { piecesGagnees: liste });
}

/** Les pièces gagnées pas encore vues au Garage (la pastille « Nouveau »). */
export function piecesNouvelles(stockage: Lecture = gameStorage): string[] {
  const vues = new Set(cles(lire(stockage).piecesVues));
  return [...piecesGagnees(stockage)].filter((c) => !vues.has(c));
}

/** Le Garage a montré ces pièces : elles ne sont plus nouvelles. */
export function marquerPiecesVues(vues: readonly string[], stockage: Ecriture = gameStorage): void {
  const deja = cles(lire(stockage).piecesVues);
  const tout = [...new Set([...deja, ...cles(vues)])];
  if (tout.length !== deja.length) ecrire(stockage, { piecesVues: tout });
}

/** Ce que le serveur a gardé (ou ce que l'appareil a reçu) : les pièces équipées lues champ par champ ; `null` : rien n'est gardé sur l'appareil (jamais équipé). */
export const piecesGardees = (stockage: Lecture = gameStorage): boolean => lire(stockage).pieces !== undefined;

/** Équipe une pièce par sa clé (`flammes:violette`) : à l'emplacement de sa catégorie ; un autocollant va sur le premier emplacement libre (portière, sinon malle ; les deux pris : la portière). Vrai si elle a été équipée. */
export function equiperCle(cle: string, stockage: Ecriture = gameStorage): boolean {
  const p = pieceDeCle(cle);
  if (!p || !piecesGagnees(stockage).has(cle)) return false;
  if (p.cat !== "sticker") return equiperPieces({ [p.cat]: p.id }, stockage);
  const actuelles = piecesEquipees(stockage);
  return equiperPieces(actuelles.stickerP === PIECES_PAR_DEFAUT.stickerP ? { stickerP: p.id } : actuelles.stickerM === PIECES_PAR_DEFAUT.stickerM ? { stickerM: p.id } : { stickerP: p.id }, stockage);
}

export { PIECES_PAR_DEFAUT };
