import { dailyBlocks, type Contenu } from "../generateur";
import { pieceParNom } from "../pieces";
import { caseDe, numeroDeFamille, type Special } from "./regles";
import type { Famille } from "../pieces";

// `?scenario=chaine` (lot B9) : le domino posé dans le trou de la ligne du bas déclenche toute la chaîne — étoile, bombe, peinture, aimant, une ligne qui se remplit en tombant, éclair. Il n'est pas dans `nomsScenarios.ts` (le premier
// chargement du jeu, production comprise) : c'est un scénario des règles d'essai seulement.
export const NOM_CHAINE = "chaine";
const LETTRES: Record<string, Famille> = { P: "petite", B: "barre", C: "carre", O: "coin", L: "l", G: "grandL", T: "tsz", R: "rectangle" };
const ART = ["........", "........", "...G....", "..OGGG..", "RR..T.G.", "RR.TTTG.", "O.OG..CC", "OOBBLL.."];
const SYMBOLES: Record<number, Special> = { [7 * 8 + 2]: "bombe", [7 * 8 + 5]: "etoile", [6 * 8 + 3]: "peinture", [4 * 8 + 6]: "aimant", [5 * 8 + 4]: "eclair" };
export const DEPART_CHAINE: readonly number[] = ART.flatMap((l, i) => [...l].map((ch, c) => (ch === "." ? 0 : caseDe(numeroDeFamille(LETTRES[ch]!), SYMBOLES[i * 8 + c] ?? null))));

export function contenuDeChaine(): Contenu {
  const jour0 = dailyBlocks(0);
  return { jour: 0, g: jour0.g, graine: jour0.graine, scenario: NOM_CHAINE, imposees: [["domino-0", "carre2-0", "l-0"].map((n) => pieceParNom(n).id)] };
}
