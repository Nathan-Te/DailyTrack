// Lot TCG11b — **les pièces du Garage, règle de la campagne** (et celle de Du Jour qui s'y ajoute) : fichier à part (et non la suite de `garageCrazyGames.ts`) : le menu y importe les
// voitures de la campagne, pas les pièces ; ce fichier est chargé à la demande (Garage, arrivée, synchronisation) et n'alourdit ni le premier chargement ni le menu (budgets).
import type { ProgresCampagne } from "./garageCrazyGames";
import type { ProgresGarage } from "./garage";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart, type CategoriePiece } from "./pieces";
import { piecesDuJour } from "./piecesDuJour";

/**
 * Les circuits d'une coupe (la valeur de `CIRCUITS_PAR_COUPE`, `campagne.ts`, qu'un test compare) : écrite ici pour que ce fichier, chargé à la demande, n'importe pas le module de la campagne
 * (l'empaqueteur découpait sinon le décor de la Campagne et sa logique autrement : budgets de Track).
 */
const CIRCUITS_PAR_COUPE = 5;

// --- Les pièces du Garage, règle de la campagne (lot TCG11b) -------------------------------------------------------------------------------------------
// Les pièces (`PIECES`, pieces.ts) se gagnent **sur CrazyGames par la campagne seule** (circuits finis, coupes, Diamants) ; **sur Du Jour, la règle de Du Jour (`DEBLOCAGES_PIECES`, piecesDuJour.ts) ou celle de la
// campagne : l'une ou l'autre suffit**, comme pour les voitures (lot PDJ1). Rien ne se reverrouille : la progression de la campagne ne recule jamais et la plus longue série non plus.

/** Comment une pièce se gagne dans la campagne : `defaut` (celle de départ), `circuits` (`nombre` circuits finis, toutes coupes confondues), `coupe` (finir la coupe `n`), `diamants` (`nombre` Diamants). */
export type DeblocagePieceCampagne = { type: "defaut" } | { type: "circuits"; nombre: number } | { type: "coupe"; coupe: number } | { type: "diamants"; nombre: number };

const dep: DeblocagePieceCampagne = { type: "defaut" };
const circuits = (nombre: number): DeblocagePieceCampagne => ({ type: "circuits", nombre });
const coupe = (n: number): DeblocagePieceCampagne => ({ type: "coupe", coupe: n });
const diamants = (nombre: number): DeblocagePieceCampagne => ({ type: "diamants", nombre });
const offertes = (ids: readonly string[]): Record<string, DeblocagePieceCampagne> => Object.fromEntries(ids.map((id) => [id, dep]));

/** **La table de la campagne (décision de Nathan, lot TCG11b, d'après la maquette MQ2)** : une ligne par pièce. Les circuits donnent le quotidien (1 à 37 sur 40), les coupes les pièces de fin de coupe, les Diamants (5 à 25) les pièces de ceux qui ont tout fini. */
export const DEBLOCAGES_PIECES_CAMPAGNE: Readonly<Record<CategoriePiece, Readonly<Record<string, DeblocagePieceCampagne>>>> = {
  flammes: { orange: dep, bleue: circuits(5), verte: circuits(14), violette: circuits(22), rose: circuits(27), blanche: diamants(15), arc: diamants(25), doree: diamants(8), cyan: circuits(15), lime: circuits(26) },
  plaque: { blanche: dep, noire: circuits(11), degrade: coupe(7), damier: coupe(8) },
  trainee: { aucune: dep, etincelles: circuits(7), ruban: coupe(4), fumee: circuits(29), filantes: diamants(5), eclairs: circuits(23), arcenciel: diamants(14) },
  sticker: { ...offertes(["aucun", "etoile", "eclair", "flamme"]), nuage: circuits(17), visage: circuits(19), soleil: circuits(21), lune: circuits(24), fleur: circuits(31), poisson: circuits(34), couronne: diamants(20), coeur: circuits(8), crane: diamants(9), trefle: circuits(14), diamant: diamants(30), fusee: circuits(30), cible: circuits(35), ancre: coupe(4), piment: circuits(39) },
  jantes: { argent: dep, noir: circuits(1), bronze: circuits(12), blanc: circuits(16), assortie: circuits(20), lagon: coupe(5), or: diamants(10) },
  klaxon: { duo: dep, fanfare: circuits(9), cloche: coupe(2), coucou: circuits(23), gamme: coupe(6), clown: circuits(37) },
  peinture: { ...offertes(["voiture", "orange", "grenat", "fuchsia", "glycine", "petrole", "lagon", "olive", "poudre", "blanc", "noir", "rouge", "cobalt", "jaune", "sapin"]), argent: circuits(8), graphite: circuits(13), bordeaux: circuits(18), violet: circuits(25), turquoise: circuits(28), rose: circuits(32), citron: coupe(2), corail: coupe(4), bleunuit: circuits(36), or: diamants(12) },
  finition: { ...offertes(["brillant", "mat"]), metal: circuits(9), nacre: coupe(4), chrome: diamants(18) },
  deuxTons: offertes(PIECES.deuxTons),
  livree: { ...offertes(["aucune", "flammes", "damier", "degrade", "rallye"]), camouflage: circuits(11), eclaboussures: circuits(19), tigre: circuits(24), circuit: coupe(5), pixels: circuits(29), vagues: circuits(15), eclairs: circuits(33), vitesse: coupe(6) },
  zone: offertes(PIECES.zone),
  taille: offertes(PIECES.taille),
  police: { ...offertes(["classique", "carree"]), pochoir: circuits(12) },
  roue: { ...offertes(["origine", "cinq", "branches"]), multi: circuits(8), turbine: circuits(20), disque: diamants(6), etoile: circuits(28), nervures: diamants(22) },
  janteFini: { ...offertes(["origine", "mat"]), chrome: diamants(28), satine: circuits(27) },
  aileron: { ...offertes(["origine", "aucun", "becquet", "gt"]), haut: coupe(7) },
  lame: { ...offertes(["origine"]), lame: circuits(10) },
  jupes: { ...offertes(["origine"]), jupes: circuits(17) },
  capot: { ...offertes(["origine"]), prises: circuits(21) },
  echappement: { ...offertes(["origine"]), double: circuits(9), quad: coupe(8) },
  // Lot TCG11d : les effets (les mêmes pièces offertes que la table de Du Jour).
  neon: { ...offertes(["aucun", "violet", "cyan"]), bleu: circuits(6), vert: circuits(13), rose: circuits(18), jaune: circuits(25), orange: diamants(7), rouge: circuits(32), blanc: diamants(16), arc: coupe(6) },
  neonMode: offertes(PIECES.neonMode),
  fumee: { ...offertes(["classique", "rose"]), bleue: circuits(4), verte: circuits(10), violette: circuits(16), jaune: circuits(22), orange: diamants(10), rouge: circuits(30), cyan: circuits(35), blanche: diamants(12), arc: coupe(2) },
  flammeStyle: { ...offertes(["goutte", "jet"]), torche: circuits(11), comete: diamants(11), plume: coupe(5) },
  arrivee: { ...offertes(["classique", "confettis"]), feu: circuits(19), eclair: diamants(13) },
};

/** Le nombre de circuits finis dans la campagne, toutes coupes confondues (une coupe compte au plus ses 5 circuits). */
export const circuitsFinis = (p: ProgresCampagne): number => p.finis.reduce((n, f) => n + Math.min(CIRCUITS_PAR_COUPE, Math.max(0, f)), 0);

/** Où en est le joueur pour une pièce de la campagne : `fait` sur `nombre` (`null` : celle de départ). */
export function avancementPieceCampagne(d: DeblocagePieceCampagne, p: ProgresCampagne): { fait: number; nombre: number } | null {
  if (d.type === "circuits") return { fait: Math.min(d.nombre, circuitsFinis(p)), nombre: d.nombre };
  if (d.type === "coupe") return { fait: Math.min(CIRCUITS_PAR_COUPE, Math.max(0, p.finis[d.coupe - 1] ?? 0)), nombre: CIRCUITS_PAR_COUPE };
  if (d.type === "diamants") return { fait: Math.min(d.nombre, Math.max(0, p.diamants)), nombre: d.nombre };
  return null;
}

/** La pièce est-elle gagnée par la campagne ? */
export function pieceGagneeParLaCampagne(d: DeblocagePieceCampagne, p: ProgresCampagne): boolean {
  const a = avancementPieceCampagne(d, p);
  return a === null || a.fait >= a.nombre;
}

/** Les pièces **à gagner** que la campagne donne (CrazyGames : toutes celles que le joueur a), dans l'ordre du Garage. */
export function piecesCampagne(p: ProgresCampagne): string[] {
  const gagnees: string[] = [];
  for (const cat of CATEGORIES_PIECES) for (const id of PIECES[cat]) if (!estDeDepart(cat, id) && pieceGagneeParLaCampagne(DEBLOCAGES_PIECES_CAMPAGNE[cat][id]!, p)) gagnees.push(clePiece(cat, id));
  return gagnees;
}

/**
 * Les pièces gagnées **sur Du Jour** : la règle de Du Jour **ou** celle de la campagne (`campagne` : `null` tant qu'elle n'est pas lue, la règle de Du Jour seule). Dans l'ordre du Garage, sans doublon.
 */
export function piecesGagneesDuJour(p: ProgresGarage, campagne: ProgresCampagne | null): string[] {
  const duJour = new Set(piecesDuJour(p));
  const cg = new Set(campagne ? piecesCampagne(campagne) : []);
  return CATEGORIES_PIECES.flatMap((cat) => PIECES[cat].map((id) => clePiece(cat, id))).filter((c) => duJour.has(c) || cg.has(c));
}
