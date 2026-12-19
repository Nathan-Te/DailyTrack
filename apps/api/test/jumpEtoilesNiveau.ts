import { parseLevel, type Level } from "@cdj/jump-sim";

// Lot JCG9 : un niveau de campagne factice en simulation v17, pour tester les étoiles du serveur sans dépendre des 48 vrais niveaux (le vrai 1-1 est testé à part, avec les preuves du solveur).
// Une salle plate de 30 colonnes, départ à gauche, arrivée à droite ; deux étoiles au sol (1 et 2, ramassées en courant), une étoile en l'air (3, il faut sauter).

export const NIVEAU_FACTICE = "1-1";
export const ETOILES_FACTICES = [{ n: 1, col: 8, rangee: 10 }, { n: 2, col: 15, rangee: 10 }, { n: 3, col: 22, rangee: 7 }];
export const MEDAILLES_FACTICES = { author: 250, gold: 300, silver: 400, bronze: 600 };

export function niveauFactice(): Level {
  const r: string[] = [];
  for (let k = 0; k < 12; k++) r.push("#" + ".".repeat(28) + "#");
  r[0] = "#".repeat(30);
  r[10] = "#S" + ".".repeat(26) + "F#";
  r[11] = "#".repeat(30);
  const annexe = ["version 17", "section salle 0-29", ...ETOILES_FACTICES.map((e) => `etoile ${e.n} ${e.col},${e.rangee}`)];
  return parseLevel(r.join("\n") + "\n\n" + annexe.join("\n") + "\n");
}
