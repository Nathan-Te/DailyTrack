import { parseLevel, type Level } from "./level";
import { TUTORIEL_DONNEES } from "./tutorielDonnees";
import type { TutorielDonnees } from "./tutorielTypes";

// Lot JCG4 — le niveau du tutoriel d'arrivée de Daily Jump : un petit niveau **fixe**, assemblé à la main à partir des morceaux du catalogue, jamais classé (le tutoriel n'envoie rien, n'enregistre
// rien : `docs/jump/tutoriel-lot-jcg4.md`). **Sa source est cette liste** ; `tutorielDonnees.ts` est produit (`npm run tutoriel:jump -w @cdj/jump-sim`) et `test/tutoriel.test.ts` exige qu'il soit à jour
// et que le niveau se finisse. Fichier léger : le jeu ne tire ni le catalogue, ni le générateur, ni le solveur.

export type { TutorielDonnees };
export { TUTORIEL_DONNEES };

/** L'identifiant des rediffusions et de la mémoire de ce niveau (jamais envoyé, jamais gardé). */
export const TUTORIEL_ID = "tutoriel";

/**
 * Les morceaux, dans l'ordre, avec ce que chacun enseigne (le départ est une piste de sol plat, la voie lente est celle de la dernière portion) :
 * `petits-trous` saut · `corniches` saut maintenu (deux tuiles de haut) · `mur-seul` saut mural · `grimpe-douce` mur accrocheur (lot JM2) · `envers-decouverte` portiques de gravité (lot JM2) · `scie-sol` danger qui bouge · `grande-scie` portion dure, et sa voie lente.
 * Tous de note 1, sauf la dernière (4) : elle reçoit sa voie lente (`assemble(…, { slow: true })`).
 */
export const TUTORIEL_PIECES: readonly { id: string; variant: number }[] = [
  { id: "petits-trous", variant: 0 },
  { id: "corniches", variant: 0 },
  { id: "mur-seul", variant: 0 },
  { id: "grimpe-douce", variant: 0 },
  { id: "envers-decouverte", variant: 0 },
  { id: "scie-sol", variant: 0 },
  { id: "grande-scie", variant: 1 },
];

/** Colonnes de sol plat entre le départ et le premier morceau (en plus des deux colonnes d'un palier) : ≈ 2 s de course, de quoi lire « Cours » et « Saute » avant le premier vide. */
export const TUTORIEL_PISTE = 20;

let niveau: Level | null = null;
/** Le niveau du tutoriel (analysé à la première demande, une seule fois). */
export function tutorielLevel(): Level {
  return (niveau ??= parseLevel(TUTORIEL_DONNEES.ascii));
}
