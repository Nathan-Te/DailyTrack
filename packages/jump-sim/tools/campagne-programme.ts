import type { Programme } from "./campagne-composer";

// Lot JCG8 — **le programme des niveaux remplacés et du monde du Désert** (outil hors CI : `npm run campagne:choisir -w @cdj/jump-sim -- --places 1-1,1-3,…`). Une entrée par place : la difficulté composite
// visée (celle du registre : `exigence × 10 + 3 × morts + durée / 2`), la durée, **la nouveauté qu'on y découvre** (un morceau de chaque groupe `forcer`) et ses plafonds. La règle du lot : **on découvre une
// nouveauté dans un niveau facile (plafond d'exigence bas sur le morceau qui la porte), avant de la combiner** ; les canons et les patrouilleurs entrent dès la Forêt, le Désert rassemble le plus retors.
//
// Les places qui ne figurent pas ici (les 25 niveaux gardés de la campagne) ne sont jamais retouchées : leur preuve, leur empreinte et leurs fantômes restent ceux du lot JCG6.

const CANON_DOUX = ["canon-sol", "canon-gouttiere"];
const ENNEMI_DOUX = ["ennemi-pont", "ennemi-promenade"];

/** `plafondForces` (de `Programme`) : exigence maximale du morceau qui porte la nouveauté (un niveau où l'on découvre est doux, même si le reste du niveau est à la mesure de sa place). */
export type ProgrammeJcg8 = Programme;

const P = (p: ProgrammeJcg8): ProgrammeJcg8 => p;

export const PROGRAMMES: Record<string, ProgrammeJcg8> = {
  // ——— Forêt : le premier contact, puis les ennemis et les canons dans des niveaux doux ———
  "1-1": P({ place: "1-1", difficulte: 20, duree: 15.5, exigenceMax: 2, mecaniques: 0, canonsMax: 0, sansMecanique: true, sansEtiquettes: ["scie", "vent", "champignon", "mural", "friable", "plateforme", "presse", "clignotant", "alterne"], nouveaute: "courir, sauter, une scie", forcer: [["scie-sol"]] }),
  "1-3": P({ place: "1-3", difficulte: 26, duree: 19.5, exigenceMax: 2, plafondForces: 1, canonsMax: 1, forcer: [ENNEMI_DOUX], nouveaute: "le patrouilleur (on l'écrase)" }),
  // Lot JCG9 : le 1-4 (refusé à la relecture : 5 sauts à l'aveugle) est remplacé, le 17ᵉ ; même difficulté et même durée, doux (exigence 2 au plus), sans canon, la forêt de vent et de champignons.
  "1-4": P({ place: "1-4", difficulte: 27, duree: 22.5, exigenceMax: 2, mecaniques: 1, canonsMax: 0, nouveaute: "la forêt : le vent et les champignons, sans saut à l'aveugle" }),
  "1-5": P({ place: "1-5", difficulte: 29, duree: 24, exigenceMax: 2, plafondForces: 1, canonsMax: 1, forcer: [CANON_DOUX], nouveaute: "le canon (le boulet est annoncé)" }),
  "1-6": P({ place: "1-6", difficulte: 31, duree: 26, exigenceMax: 3, mecaniques: 2, canonsMax: 0, nouveaute: "la forêt sans canon : vent et champignons" }),
  "1-7": P({ place: "1-7", difficulte: 33, duree: 28.5, exigenceMax: 3, canonsMax: 2, forcer: [["canon-ennemi-ilot", "canon-barrage", "canon-couloir"]], nouveaute: "un canon et un patrouilleur ensemble" }),
  // ——— Glace ———
  "2-2": P({ place: "2-2", difficulte: 28, duree: 18.5, exigenceMax: 3, plafondForces: 1, canonsMax: 1, forcer: [CANON_DOUX], nouveaute: "le canon sur la glace" }),
  "2-5": P({ place: "2-5", difficulte: 34, duree: 26, exigenceMax: 3, mecaniques: 2, canonsMax: 2, forcer: [["ennemi-ilots", "ennemi-promenade", "canon-barrage"]], nouveaute: "un patrouilleur ou un canon à passer sur le givre" }),
  // ——— Usine ———
  "3-2": P({ place: "3-2", difficulte: 35, duree: 19.5, exigenceMax: 3, plafondForces: 2, canonsMax: 1, forcer: [ENNEMI_DOUX], nouveaute: "le patrouilleur sur le tapis" }),
  "3-4": P({ place: "3-4", difficulte: 38, duree: 28.5, exigenceMax: 4, canonsMax: 2, forcer: [["canon-couloir", "canon-pluie", "canon-barrage"]], nouveaute: "un canon avec les presses" }),
  // ——— Nuit ———
  "4-3": P({ place: "4-3", difficulte: 41, duree: 23.5, exigenceMax: 4, canonsMax: 1, forcer: [["canon-fosses", "canon-pluie", "canon-gouttiere", "canon-sol"]], nouveaute: "un canon dans le noir" }),
  "4-5": P({ place: "4-5", difficulte: 44, duree: 27, exigenceMax: 4, canonsMax: 1, nouveaute: "ponts clignotants et blocs de la nuit" }),
  "4-7": P({ place: "4-7", difficulte: 50, duree: 34, exigenceMax: 4, canonsMax: 2, forcer: [["canon-croises", "canon-couloir"]], nouveaute: "des canons croisés" }),
  "4-8": P({ place: "4-8", difficulte: 53, duree: 37, exigenceMax: 4, canonsMax: 2, forcer: [["ennemi-ilots", "canon-barrage", "canon-ennemi-ilot"]], nouveaute: "la nuit, un patrouilleur et un canon" }),
  // ——— Néon ———
  "5-3": P({ place: "5-3", difficulte: 45, duree: 25, exigenceMax: 4, canonsMax: 1, forcer: [["ennemi-ilots", "ennemi-promenade", "canon-ennemi-ilot"]], nouveaute: "le patrouilleur sous les lasers" }),
  "5-6": P({ place: "5-6", difficulte: 49, duree: 34, exigenceMax: 4, canonsMax: 2, forcer: [["canon-croises", "canon-fosses"]], nouveaute: "des canons sous les lasers" }),
  "5-7": P({ place: "5-7", difficulte: 52, duree: 36, exigenceMax: 4, canonsMax: 2, forcer: [["canon-barrage", "canon-couloir"], ["ennemi-ilots", "canon-ennemi-ilot"]], nouveaute: "canon et patrouilleur, enchaînés" }),
  // ——— Désert : chaque danger se découvre dans un niveau doux, puis se combine ———
  "6-1": P({ place: "6-1", difficulte: 45, duree: 22, exigenceMax: 4, plafondForces: 1, mecaniques: 2, canonsMax: 0, forcer: [["desert-gue", "desert-dunes"]], nouveaute: "les sables mouvants" }),
  "6-2": P({ place: "6-2", difficulte: 49, duree: 25, exigenceMax: 4, plafondForces: 2, mecaniques: 2, canonsMax: 0, forcer: [["desert-idole", "desert-temple"]], nouveaute: "la statue à dards" }),
  "6-3": P({ place: "6-3", difficulte: 54, duree: 30, exigenceMax: 4, plafondForces: 2, mecaniques: 2, canonsMax: 0, forcer: [["desert-nid", "desert-arene", "desert-scorpion"]], nouveaute: "le scorpion" }),
  "6-4": P({ place: "6-4", difficulte: 51, duree: 33, exigenceMax: 5, plafondForces: 2, mecaniques: 2, canonsMax: 0, forcer: [["desert-relais", "desert-tornade", "desert-tombeau"]], nouveaute: "le tourbillon" }),
  "6-5": P({ place: "6-5", difficulte: 51, duree: 35, exigenceMax: 5, mecaniques: 2, canonsMax: 1, forcer: [["desert-ilots", "desert-scorpion", "desert-temple"], CANON_DOUX], nouveaute: "un canon sur le sable" }),
  "6-6": P({ place: "6-6", difficulte: 56, duree: 40, exigenceMax: 5, mecaniques: 2, canonsMax: 2, forcer: [["desert-sanctuaire", "desert-galerie"], ["ennemi-ilots", "canon-ennemi-ilot"]], nouveaute: "dards, tourbillon et un patrouilleur" }),
  "6-7": P({ place: "6-7", difficulte: 61, duree: 44, exigenceMax: 5, mecaniques: 3, canonsMax: 2, forcer: [["desert-tornade", "desert-puits"], ["canon-couloir", "canon-croises", "canon-fosses"]], nouveaute: "tourbillons et canons" }),
  "6-8": P({ place: "6-8", difficulte: 62, duree: 45, exigenceMax: 5, mecaniques: 3, canonsMax: 2, forcer: [["desert-galerie", "desert-puits", "desert-sanctuaire"], ["canon-croises", "canon-fosses", "canon-couloir"], ["desert-scorpion", "desert-tombeau", "desert-nid"]], nouveaute: "tout le Désert, sans répit" }),
};

/** Les places remplacées parmi les 40 niveaux du lot JCG6 (le plafond du lot JCG8 est 16) ; le reste de `PROGRAMMES` est le monde du Désert. */
export const REMPLACEES: readonly string[] = Object.keys(PROGRAMMES).filter((p) => !p.startsWith("6-"));
