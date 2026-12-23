/** Fréquence de simulation, en pas par seconde. */
export const TICK_RATE = 120;

/** Durée d'un pas de simulation, en secondes. */
export const DT = 1 / TICK_RATE;

/** Convertit un nombre de pas en millisecondes entières (le chrono est exact, sans flottants cumulés). */
export function ticksToMs(ticks: number): number {
  return Math.round((ticks * 1000) / TICK_RATE);
}

/**
 * Version de la simulation. À incrémenter dès que la physique, un bloc ou le circuit d'essai change le
 * résultat d'une course : les rediffusions enregistrées avec une autre version ne sont plus rejouables
 * (le fantôme est alors ignoré, et le serveur les refuse).
 * Lot 48 : **une surface nouvelle qu'aucun ancien circuit n'utilise** (l'herbe de course, `S/z`) **ne la change pas** — elle ne touche le
 * résultat d'aucune course enregistrée, et l'incrémenter rendrait injouables toutes les rediffusions gardées (classements, « revoir le
 * meilleur tour »). Un ancien paramètre changé, lui, l'incrémente toujours.
 */
export const SIM_VERSION = 14;

/**
 * Version du générateur de circuits du jour. À incrémenter dès que le circuit d'une date change
 * (règles de construction, pilote de validation, fenêtre de durée) : elle fait partie de l'identifiant du circuit,
 * donc les records et rediffusions d'un autre générateur ne se mélangent pas.
 * Lot R11 : **la dernière version**, celle des jours que le registre (`jours-track.json`, `generatorVersionOf`, dailyId.ts) ne nomme pas : les jours à partir du jour de
 * bascule de la prochaine mise en production, et le Salon. **Changer le générateur = monter ce numéro, jamais écrire une date** : un jour déjà servi garde la version
 * que le registre note (écrit par « Mettre en production »), et l'ancienne version reste dans le code tant qu'un jour du registre s'en sert. Historique : 15 (jusqu'au
 * 27/10/2026), 16 (freinage possible après un boost, lot 34), 17 (herbe de course, lot 48), 18 (identité des thèmes, lot 49 ; la v17 n'a servi aucun jour), 19 (médailles assouplies du lot G1 de la plateforme : les circuits sont ceux de la v18, seuls leurs
 * seuils changent, `GENERATOR_MEDAILLES_G1` de medals.ts), 20 (lot V1 de la plateforme : le sac de thèmes, jamais deux jours de suite le même thème ; les circuits ne changent que par leur
 * thème : `GENERATOR_SAC_THEMES`, dailyId.ts), 21 (variété : rythmes et fiches de biomes, lot V2), 22 (blocs plus complexes, lot 58), 23 (les sauts et les transitions de la grammaire du lot 57, lot 57b : `GENERATOR_GRAMMAIRE`, grammaire.ts), 24 (les séquences techniques du lot TC1 : figures, transitions
 * courtes, plafond des sauts longs, rythmes ; `GENERATOR_TECHNIQUES`, rythmes.ts), 25 (les plaques spéciales du lot TM1 : glissante, rebond, moteur coupé avant une descente, direction bloquée avant un
 * saut ; `GENERATOR_PLAQUES`, rythmes.ts — `SIM_VERSION` reste 14 : aucun ancien circuit n'a ces plaques, la règle du lot 48 vaut ici), 26 (les obstacles animés et la mécanique du jour du lot TM2 : `GENERATOR_MECANIQUES`, rythmes.ts — `SIM_VERSION` reste 14 : aucun ancien circuit n'a d'obstacle), 27 (les murs dans le sac de la mécanique du jour, lot TM5 : `GENERATOR_MURS`, rythmes.ts — `SIM_VERSION` reste 14 : aucun ancien circuit n'a de mur), 28 (lot TCG11 : Volcan et Lagon dans la rotation, 46 s les jours « obstacles » du Stade, de la Nuit et du Rallye ; `GENERATOR_DIX_THEMES`, rythmes.ts).
 */
export const GENERATOR_VERSION = 28;
