import { parseTrack, type Track } from "./track";

/**
 * Lot TCG3 — le circuit du tutoriel d'arrivée, écrit à la main (notation de `parseTrack`, comme `TEST_TRACK_SPEC`). Un fichier **léger** (il n'importe que `track`) :
 * le module du tutoriel du jeu le charge à la demande sans tirer le générateur. 31 blocs, ≈ 1 km : une longue ligne droite pour accélérer (0 à 4), un virage
 * large (5), le premier point de passage (7), un virage serré (10), une plaque turbo (13) suivie de quatre droites, **l'épingle à freiner** (deux virages
 * serrés à droite, 18 et 19), le deuxième point de passage (20), un petit saut (tremplin 23, réception dans l'axe), un virage large (26), le troisième
 * point de passage (28), l'arrivée (30). Le pilote automatique le finit en ≈ 26,7 s (`test/tutoriel.test.ts`) : 40 à 60 s pour un débutant.
 * **Jamais classé** : ni envoyé, ni enregistré, ni compté pour une médaille ; la physique n'a pas changé (golden et `SIM_VERSION` identiques).
 */
export const TUTORIEL_SPEC = "S@start S S S S R2 S S@cp S S L S S P S S S S R R S@cp S S J S S L2 S S@cp S S@finish";

/** Identifiant du circuit du tutoriel (jamais un identifiant de jour : rien ne le confond avec un circuit classé). */
export const TUTORIEL_ID = "tutoriel";

/**
 * Les repères du tutoriel, en indices de blocs de `TUTORIEL_SPEC` : le jeu y accroche ses consignes (la position de la voiture sur le circuit). Un test vérifie
 * qu'ils désignent bien ces blocs (le virage, la plaque, l'épingle, les points de passage).
 */
export const TUTORIEL_REPERES = Object.freeze({ virage: 5, pc1: 7, plaque: 13, epingle: 18, pc2: 20, saut: 23, pc3: 28, arrivee: 30 });

export function createTutorielTrack(): Track {
  return parseTrack(TUTORIEL_ID, TUTORIEL_SPEC);
}
