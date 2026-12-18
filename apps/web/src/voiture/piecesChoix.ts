// Lot TCG11b — **les pièces du Garage côté appareil** : ce qu'on a gagné, ce qu'on a équipé, ce qu'on a déjà vu. Tout vit dans la clé `cdj:track:garage` (donnée de jeu, déjà gardée par la sauvegarde du
// compte de CrazyGames), à côté du choix de voiture : `pieces` (les pièces équipées), `piecesGagnees` (la dernière liste du serveur), `piecesVues` (la pastille « Nouveau »). Les règles
// (catalogue, déblocages, vérification) sont dans `@cdj/sim` (`garage.ts`, `garageCrazyGames.ts`) ; **le serveur recalcule et vérifie** (`PUT /api/garage`), cet appareil n'en est que la copie.
//
// Gagnées = le serveur de Du Jour (`noterPiecesGagnees`) **ou** la campagne lue sur l'appareil (`regle.r.progres`, comme les voitures du lot PDJ1) ; sur CrazyGames (règle sans `fusion`) : la campagne seule.
// Une pièce équipée qui n'est plus gagnée (changement de règle, appareil neuf) retombe sur celle de départ à la lecture : le jeu ne montre jamais une pièce qu'on n'a pas.
// Chargé **à la demande** (le Garage, le rendu des pièces, l'arrivée) : jamais dans le premier chargement.
import { CATEGORIES_PIECES, EMPLACEMENTS_PIECES, PIECES, PIECES_PAR_DEFAUT, clePiece, estDeDepart, memesPieces, pieceDeCle, piecesAutorisees, piecesCampagne, piecesLues, type CategoriePiece, type PiecesEquipees } from "@cdj/sim";
import { gameStorage } from "../storage";
import { choisirVoiture, ecrire, lire, lireChoix, regle, voitureChoisie, type ChoixVoiture } from "./choix";
import { MOTIFS, PALETTE } from "./livree";

type Lecture = () => Pick<Storage, "getItem">;
type Ecriture = () => Pick<Storage, "getItem" | "setItem">;

/** Les clés de pièces connues d'une liste lue (le reste est ignoré). */
const cles = (brut: unknown): string[] => (Array.isArray(brut) ? brut.filter((c): c is string => typeof c === "string" && pieceDeCle(c) !== null) : []);

/** Toutes les pièces à gagner (la table du Garage) : celles que montre la recette d'un joueur qui a tout (`?api=demo` avec `?debug&ouverte`). */
export const TOUTES_LES_CLES: readonly string[] = CATEGORIES_PIECES.flatMap((c) => PIECES[c].filter((id) => !estDeDepart(c, id)).map((id) => clePiece(c, id)));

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
  if (p.cat !== "sticker") return equiperPieces({ [champDe(p.cat)]: p.id }, stockage);
  const actuelles = piecesEquipees(stockage);
  return equiperPieces(actuelles.stickerP === PIECES_PAR_DEFAUT.stickerP ? { stickerP: p.id } : actuelles.stickerM === PIECES_PAR_DEFAUT.stickerM ? { stickerM: p.id } : { stickerP: p.id }, stockage);
}

/** Le champ de `PiecesEquipees` que remplit une pièce de cette catégorie (le premier : les autocollants vont sur la portière, les tailles sur celle des autocollants). */
export const champDe = (cat: CategoriePiece): keyof typeof EMPLACEMENTS_PIECES => (Object.keys(EMPLACEMENTS_PIECES) as (keyof typeof EMPLACEMENTS_PIECES)[]).find((c) => EMPLACEMENTS_PIECES[c] === cat)!;

// --- Les trois configurations gardées et le hasard (lot TCG11c) ------------------------------------------------------------------------------

export const NB_CONFIGURATIONS = 3;

/** Une configuration gardée : les pièces, et la couleur, le motif et sa teinte de la voiture (jamais la voiture elle-même). */
export interface Configuration {
  pieces: PiecesEquipees;
  couleur: number;
  motif: ChoixVoiture["motif"];
  teinteMotif: number;
}

const gardees = (stockage: Lecture): unknown[] => {
  const brut = lire(stockage).configs;
  return Array.isArray(brut) ? brut : [];
};

function configurationLue(brut: unknown): Configuration | null {
  if (!brut || typeof brut !== "object") return null;
  const o = brut as Record<string, unknown>;
  const c = lireChoix({ ...o, id: voitureChoisie().id });
  return c ? { pieces: piecesLues(o.pieces), couleur: c.couleur, motif: c.motif, teinteMotif: c.teinteMotif } : null;
}

export const configurations = (stockage: Lecture = gameStorage): (Configuration | null)[] => Array.from({ length: NB_CONFIGURATIONS }, (_, i) => configurationLue(gardees(stockage)[i]));

/** Garde la voiture telle qu'elle est dans la case `i`. */
export function garderConfiguration(i: number, stockage: Ecriture = gameStorage): boolean {
  const c = voitureChoisie(stockage);
  const liste = Array.from({ length: NB_CONFIGURATIONS }, (_, k) => gardees(stockage)[k] ?? null);
  liste[i] = { pieces: piecesEquipees(stockage), couleur: c.couleur, motif: c.motif, teinteMotif: c.teinteMotif };
  return ecrire(stockage, { configs: liste });
}

/** Reprend la configuration de la case `i` sur la voiture choisie (les pièces passent par les droits : une pièce qu'on n'a plus reste celle de départ). */
export function reprendreConfiguration(i: number, stockage: Ecriture = gameStorage): boolean {
  const k = configurations(stockage)[i];
  if (!k) return false;
  choisirVoiture({ id: voitureChoisie(stockage).id, couleur: k.couleur, motif: k.motif, teinteMotif: k.teinteMotif }, stockage);
  equiperPieces(k.pieces, stockage);
  return true;
}

/** « Au hasard » : une voiture tirée parmi ce qu'on a (le klaxon reste le sien). `alea` : un tirage de 0 à 1. */
export function auHasard(alea: () => number = Math.random, stockage: Ecriture = gameStorage): void {
  const gagnees = piecesGagnees(stockage);
  const tire = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(alea() * l.length))]!;
  const maj: Record<string, string | number> = {};
  for (const champ of Object.keys(EMPLACEMENTS_PIECES) as (keyof typeof EMPLACEMENTS_PIECES)[]) {
    if (champ === "klaxon") continue;
    const cat = EMPLACEMENTS_PIECES[champ];
    maj[champ] = tire(PIECES[cat].filter((id) => estDeDepart(cat, id) || gagnees.has(clePiece(cat, id))));
  }
  // Pas des autocollants partout à la fois.
  for (const champ of ["stickerM", "stickerC", "stickerT", "stickerA"]) if (alea() < 0.75) maj[champ] = PIECES_PAR_DEFAUT.stickerP;
  maj.numero = Math.floor(alea() * 100);
  let couleur = Math.floor(alea() * PALETTE.length);
  const rang = PALETTE.findIndex((c) => c.id === maj.peinture);
  if (rang >= 0) couleur = rang;
  if (rang >= 0 || alea() < 0.3) maj.peinture = PIECES_PAR_DEFAUT.peinture;
  choisirVoiture({ id: voitureChoisie(stockage).id, couleur, motif: tire(MOTIFS), teinteMotif: 0 }, stockage);
  equiperPieces(maj as Partial<PiecesEquipees>, stockage);
}

export { PIECES_PAR_DEFAUT };
