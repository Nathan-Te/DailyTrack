// Lot T1 — la simulation de jeu de Tower. `lab/` (lot T0) garde le banc d'essai et le moteur A de repli ; ce paquet n'exporte que la partie.
// Lot T2 — la rediffusion, le contenu du jour (générateur versionné), les paliers et les jours figés.
export {
  COMMANDE,
  COMMANDES_CONNUES,
  COMMANDES_CONNUES_V4,
  commandesDeLaVersion,
  DEMI_CASE_8,
  DISTANCE_SOUDURE,
  FIGEE_TICKS,
  FROTTEMENT_GLISSANT,
  GENERATEUR_RAFALES,
  SIM_RAFALES,
  simDuContenu,
  MARGE_CONTACT,
  PHYSIQUE,
  REGLAGES_DEFAUT,
  STABILISATION_MAX_TICKS,
  TICKS_PAR_SECONDE,
  TOWER_SIM_VERSION,
  type Reglages,
  VERSIONS_SIM_JOUABLES,
  VENT_PAS8_V5,
  VENT_PERIODE_TICKS,
  VENT_PERIODE_TICKS_V5,
} from "./constantes";
export { PHYSIQUE_REGLEE_DEFAUT, PHYSIQUE_REGLEE_V4, physiqueDeLaVersion, physiqueEstDEssai, physiqueResolue, type ReglagesPhysique } from "./physique";
// Lot T8 : les réglages de la simulation 5 (pose douce, repos, tolérance, taquet).
export { PARAMS_STABILITE, type ParamsStabilite, paramsResolus } from "./stabilite";
// Lot T10 : les rafales (simulation 6).
export { forceDeRafale, PARAMS_RAFALES, type ParamsRafales, problemeRafales, type Rafale, rafalesResolues, ticksDeRafale } from "./rafales";
export { numeroTower, PREMIER_JOUR_TOWER } from "./calendrier";
export { empreinteContenu, empreinteVue } from "./empreinte";
export { type Contenu, dailyTower, dateDuContenu, ErreurGenerateur, GENERATEUR_TIRAGE, type ThemeTower, TOWER_GENERATOR_VERSION, VERSIONS_GENERATEUR } from "./generateur";
export { aDoublon, aEcartMaximal, NB_PIECES, PLATEFORME_BORNES, PLATEFORME_DEMI8_CHOIX, suiteParSacs, tirerPaliers } from "./generateur/v1";
export { DUREE_EFFET, EFFETS, type Effet, estBonus, PALIERS_METRES, PALIERS_METRES_V3, type Palier, problemePaliers, type Taille } from "./paliers";
export { figerJour, FORMAT_JOUR_FIGE, type JourFige, type JourLu, jsonJourFige, lireJour, lireJourFige } from "./jours";
// Lot T3 — les médailles et les thèmes. Le bot (`@cdj/tower-sim/bot`) n'est pas réexporté ici : il se charge à la demande.
export {
  aireDuJour,
  COEFFICIENT_GEOMETRIQUE_PCT,
  COEFFICIENT_GEOMETRIQUE_V4_PCT,
  diamantDe,
  estimationGeometrique,
  type Medailles,
  medailleObtenue,
  medailleVisee,
  medaillesDe,
  seuilsDuJour,
  MEDAILLES_VERSION,
  type NomMedaille,
  NOMS_MEDAILLES,
  PLAFOND_DIAMANT_MM,
  POURCENTAGES_MEDAILLES,
} from "./medailles";
// Lot T3b — le tirage du contenu du jour : la plage du Diamant, le nombre d'essais, la règle de choix.
export { choisirTirage, dansLaPlage, ecartALaPlage, type Essai, PLAGE_DIAMANT_MM, PLAGE_DIAMANT_V3_MM, TIRAGES_MAX } from "./tirage";
export { REGLES_THEMES, THEMES_TOWER, themeDuJour } from "./themes";
export { type EtatPiece, Partie, type PieceDepart, type Phase, type Resultat, type Scenario, type Visee, type VuePartie, type VuePiece, type VueRafale } from "./partie";
// Lot T6 : la grille de la pièce active (boîte englobante, pivot) et les paramètres de contact de la version 4.
export { cadreDe, type Cadre, departGauche8, PAS_GRILLE_8, pivoter } from "./grille";
export { CONTACT_V3, CONTACT_V4, DECALAGES_SECOURS, MARGE_LATERALE, type ParamsContact, ROTATION_SECOURS } from "./contact";
// Le chargeur de Rapier (`@cdj/tower-sim/rapier`) n'est pas réexporté ici : le jeu le charge à la demande (un import dynamique), hors du premier chargement.
export type { Rapier } from "./rapier";
export {
  BORNES_REGLAGES,
  type CodeRefusTower,
  decoderRediffusion,
  encoderRediffusion,
  enregistrer,
  ErreurRediffusion,
  FORMAT_REDIFFUSION,
  idDuContenu,
  type IdContenu,
  MAX_TICKS_JEU,
  MAX_TICKS_REJEU,
  type Plage,
  type Rediffusion,
  type Rejeu,
  rejouer,
  rejouerComplet,
  rejouerParTranches,
  reglagesValides,
  ticksRediffusion,
  TRANCHE_TICKS,
} from "./rediffusion";
export { boitesE, type Echelles } from "./echelles";
export { boites, etenduePiece, sinCos, sommetPiece } from "./sommet";
export { PIECE_KINDS, type PieceKind } from "../lab/interface";
export { SCENARIO_ESSAI } from "../scenarios/essai";
export { SCENARIO_ALIGNEMENT } from "../scenarios/alignement";
export { DEPART_EMBOITEMENT, SCENARIO_EMBOITEMENT } from "../scenarios/emboitement";
import { SCENARIO_ALIGNEMENT as ALIGNEMENT } from "../scenarios/alignement";
import { SCENARIO_EMBOITEMENT as EMBOITEMENT } from "../scenarios/emboitement";
import { SCENARIO_ESSAI as ESSAI } from "../scenarios/essai";
import { SCENARIO_LARGE as LARGE, SCENARIO_MAT as MAT } from "../scenarios/rafales";
import type { Scenario as ScenarioNomme } from "./partie";
/** Lot T6 : un scénario nommé d'une rediffusion (`essai`, `alignement`), pour les outils et les tests qui rejouent une partie de référence ; undefined s'il est inconnu. */
export const scenarioNomme = (nom: string): ScenarioNomme | undefined => [ESSAI, ALIGNEMENT, EMBOITEMENT, MAT, LARGE].find((s) => s.nom === nom);
export { HAUTEUR_TOUR_DEPART_MM, HAUTEUR_TOUR_DEPART_V3_MM, scenarioPaliers, TOUR_DEPART, TOUR_DEPART_V3 } from "../scenarios/paliers";
