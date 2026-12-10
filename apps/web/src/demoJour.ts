import { PREMIER_JOUR } from "@cdj/sim";

// Lot TCG4 : le jour figé du mode démo, à part du client de démonstration (`demo.ts`) — le jeu n'a besoin que de lui au premier chargement ; le client, lui,
// n'est chargé qu'avec `?api=demo` (`online.ts`, `archiveExtras.ts` : `import()`).

/** Nombre de jours d'historique du jeu de données (le script en fabrique autant). */
export const DEMO_DAYS = 14;
/** « Aujourd'hui » du mode démo : le lendemain du dernier jour de l'historique (figé, pour des archives stables). */
export const DEMO_TODAY = PREMIER_JOUR + DEMO_DAYS;
