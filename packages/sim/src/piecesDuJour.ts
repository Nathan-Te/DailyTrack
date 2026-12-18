// Lots TCG11b et TCG11c — **la règle de Du Jour des pièces** : la table (une ligne par pièce), la progression et ce qu'elle donne. Un fichier à part de `pieces.ts` : seuls les écrans des pièces et le
// serveur la lisent. Celle de la campagne (CrazyGames, et Du Jour « ou » la campagne, comme pour les voitures au lot PDJ1) est dans `piecesCampagne.ts`. La table de TCG11b est celle de la maquette
// (`docs/track/maquettes/personnalisation.html`, lot MQ2).
import type { ProgresGarage } from "./garage";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart, type CategoriePiece } from "./pieces";

/** Comment une pièce se gagne sur Du Jour : `defaut` (celle de départ) ou un seuil de la progression du jour (jours joués, circuits du jour à l'or, à la médaille d'auteur, plus longue série). */
export type DeblocagePiece = { type: "defaut" } | { type: "jours" | "or" | "auteur" | "serie"; nombre: number };

const dep: DeblocagePiece = { type: "defaut" };
const jours = (nombre: number): DeblocagePiece => ({ type: "jours", nombre });
const ors = (nombre: number): DeblocagePiece => ({ type: "or", nombre });
const auteurs = (nombre: number): DeblocagePiece => ({ type: "auteur", nombre });
const series = (nombre: number): DeblocagePiece => ({ type: "serie", nombre });
const offertes = (ids: readonly string[]): Record<string, DeblocagePiece> => Object.fromEntries(ids.map((id) => [id, dep]));

/**
 * **La table de Du Jour (décision de Nathan, lot TCG11b, d'après la maquette MQ2)** : une ligne par pièce. Les séries (7, 14, 21 et 30 jours d'affilée) sont une règle neuve du Garage. Du Jour :
 * cette règle **ou** celle de la campagne (`garageCrazyGames.ts`) suffit. Une ligne à changer pour ajuster une règle — **jamais vers le haut pour une pièce déjà donnée** (rien ne se reverrouille :
 * le serveur ne retire pas, mais une pièce équipée qu'une règle ne donne plus serait refusée à l'enregistrement).
 */
export const DEBLOCAGES_PIECES: Readonly<Record<CategoriePiece, Readonly<Record<string, DeblocagePiece>>>> = {
  flammes: { orange: dep, bleue: jours(4), verte: jours(9), violette: jours(18), rose: jours(25), blanche: ors(8), arc: series(14), doree: ors(10), cyan: jours(14), lime: jours(32) },
  plaque: { blanche: dep, noire: jours(12), degrade: jours(28), damier: series(30) },
  trainee: { aucune: dep, etincelles: jours(6), ruban: series(7), fumee: jours(22), filantes: auteurs(1), eclairs: jours(27), arcenciel: series(21) },
  sticker: { ...offertes(["aucun", "etoile", "eclair", "flamme"]), nuage: jours(13), visage: jours(15), soleil: ors(3), lune: jours(24), fleur: jours(26), poisson: jours(35), couronne: auteurs(5), coeur: jours(17), crane: ors(12), trefle: jours(31), diamant: auteurs(8), fusee: jours(42), cible: jours(47), ancre: jours(52), piment: jours(55) },
  jantes: { argent: dep, noir: jours(1), bronze: jours(8), blanc: jours(16), assortie: ors(4), lagon: jours(20), or: auteurs(2) },
  klaxon: { duo: dep, fanfare: jours(10), cloche: ors(5), coucou: jours(19), gamme: series(21), clown: jours(45) },
  peinture: { ...offertes(["voiture", "orange", "grenat", "fuchsia", "glycine", "petrole", "lagon", "olive", "poudre", "blanc", "noir", "rouge", "cobalt", "jaune", "sapin"]), argent: jours(7), graphite: jours(14), bordeaux: jours(21), violet: ors(6), turquoise: jours(29), rose: jours(33), citron: jours(38), corail: jours(40), bleunuit: series(7), or: auteurs(3) },
  finition: { ...offertes(["brillant", "mat"]), metal: jours(10), nacre: ors(7), chrome: auteurs(4) },
  deuxTons: offertes(PIECES.deuxTons),
  livree: { ...offertes(["aucune", "flammes", "damier", "degrade", "rallye"]), camouflage: jours(9), eclaboussures: jours(17), tigre: jours(23), circuit: ors(9), pixels: jours(27), vagues: jours(15), eclairs: series(14), vitesse: jours(36) },
  zone: offertes(PIECES.zone),
  taille: offertes(PIECES.taille),
  police: { ...offertes(["classique", "carree"]), pochoir: jours(13) },
  roue: { ...offertes(["origine", "cinq", "branches"]), multi: jours(7), turbine: jours(19), disque: ors(11), etoile: series(14), nervures: series(30) },
  janteFini: { ...offertes(["origine", "mat"]), chrome: auteurs(10), satine: jours(30) },
  aileron: { ...offertes(["origine", "aucun", "becquet", "gt"]), haut: ors(15) },
  lame: { ...offertes(["origine"]), lame: jours(9) },
  jupes: { ...offertes(["origine"]), jupes: jours(12) },
  capot: { ...offertes(["origine"]), prises: jours(16) },
  echappement: { ...offertes(["origine"]), double: jours(8), quad: series(21) },
  // Lot TCG11d : les effets (quelques-uns offerts dès le départ : le scénario d'essai s'y joue sur un aperçu neuf).
  neon: { ...offertes(["aucun", "violet", "cyan"]), bleu: jours(5), vert: jours(11), rose: jours(20), jaune: jours(26), orange: ors(5), rouge: jours(33), blanc: ors(13), arc: series(21) },
  neonMode: offertes(PIECES.neonMode),
  fumee: { ...offertes(["classique", "rose"]), bleue: jours(3), verte: jours(8), violette: jours(16), jaune: jours(21), orange: ors(7), rouge: jours(30), cyan: jours(37), blanche: ors(14), arc: series(14) },
  flammeStyle: { ...offertes(["goutte", "jet"]), torche: jours(13), comete: ors(9), plume: jours(40) },
  arrivee: { ...offertes(["classique", "confettis"]), feu: jours(19), eclair: ors(10) },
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
  for (const cat of CATEGORIES_PIECES) for (const id of PIECES[cat]) if (!estDeDepart(cat, id) && pieceDebloquee(DEBLOCAGES_PIECES[cat][id]!, p)) gagnees.push(clePiece(cat, id));
  return gagnees;
}

/** Les pièces de `apres` qui ne sont pas dans `avant` (une course vient de les débloquer), dans l'ordre du Garage. */
export const nouvellesPieces = (avant: readonly string[], apres: readonly string[]): string[] => {
  const deja = new Set(avant);
  return apres.filter((c) => !deja.has(c));
};
