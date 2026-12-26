// Lot T3 — les constantes du bot de l'auteur. Tout est ENTIER (la note est en millimètres) ou une vitesse en huitièmes de m/s : le bot n'a ni hasard ni horloge, deux passages donnent la
// même preuve. Toute modification qui change une preuve monte `TOWER_GENERATOR_VERSION` (docs/tower/consignes.md, « Le bot »).

/** Lot T10 : les poses essayées pour de vrai, au plus, par pièce (les meilleures de la note géométrique, `surface.ts`). */
export const ESSAIS_PAR_PIECE = 6;
/** Lot T10 : l'épreuve d'une pose est une rafale de cette force : la prochaine, plus un quart (la tour montera encore d'ici là), et au moins `EPREUVE_MIN` ‰ de la pesanteur. */
export const EPREUVE_MARGE_PCT = 125;
export const EPREUVE_MIN = 20;

/** Une tour est « calme » quand aucune pièce libre non endormie ne dépasse `CALME_VITESSE` m/s (jamais avant `CALME_MIN_TICKS` ticks après le lâcher). */
export const CALME_VITESSE = 0.05;
export const CALME_MIN_TICKS = 28;
/** Un coup est jugé calme au plus tard à ce tick après le lâcher. */
export const CALME_MAX_TICKS = 100;
/**
 * **La zone visible.** La caméra de Tower ne montre que `VUE_COURTE − MARGE_HAUT` = 19,5 − 13 = 6,5 m sous le sommet de la tour (paysage, `apps/tower/src/scene.ts` ; en portrait elle montre
 * davantage). Le bot joue comme un joueur : **une pièce qui se pose plus bas que cela (au pied de la tour, sur la plateforme, hors de l'écran) est un coup interdit** ; jeter une pièce à
 * la mer n'existe pas non plus. Écrite ici, car la simulation ne lit pas le jeu : un test la compare à la caméra (`apps/tower/test/`).
 */
export const PROFONDEUR_VISIBLE_MM = 6_500;

/**
 * Un jour dont le réglage ordinaire donne moins que `SATISFAIT_MM` (35 m, lot T10 : un Diamant exceptionnel est la meilleure de trois façons de bâtir) est repris avec les variantes de `VARIANTES_BOT` ; le total de
 * ticks de calcul est plafonné par `BUDGET_TICKS` (600 000 : une journée en 90 s au plus sur un cœur, mesuré — c'est un nombre de ticks, jamais une durée lue sur une horloge).
 */
export const SATISFAIT_MM = 35_000;
export const BUDGET_TICKS = 600_000;
