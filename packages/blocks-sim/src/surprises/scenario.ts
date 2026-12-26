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

/** `?scenario=fusion` : le même domino, au même trou. Une étoile collée à une goutte (superétoile), une bombe collée à un éclair (superéclair), deux bombes collées plus haut (mégabombe). */
export const NOM_FUSION = "fusion";
const ART_FUSION = [".....CC.", "OO...CC.", "O.BB....", "..TT..G.", "TTT.LLG.", "RR..L.G.", "RR.BL...", "OOTBCC.."];
const SYMBOLES_FUSION: Record<number, Special> = { [7 * 8 + 1]: "etoile", [7 * 8]: "peinture", [7 * 8 + 3]: "bombe", [6 * 8 + 3]: "eclair", [2 * 8 + 2]: "bombe", [2 * 8 + 3]: "bombe" };
const depart = (art: readonly string[], symboles: Record<number, Special>): readonly number[] =>
  art.flatMap((l, i) => [...l].map((ch, c) => (ch === "." ? 0 : caseDe(numeroDeFamille(LETTRES[ch]!), symboles[i * 8 + c] ?? null))));
/** Les grilles des scénarios d'essai. */
export const DEPARTS: Readonly<Record<string, readonly number[]>> = { [NOM_CHAINE]: DEPART_CHAINE, [NOM_FUSION]: depart(ART_FUSION, SYMBOLES_FUSION) };

export function contenuDeChaine(nom: string = NOM_CHAINE): Contenu {
  const jour0 = dailyBlocks(0);
  return { jour: 0, g: jour0.g, graine: jour0.graine, scenario: nom, imposees: [["domino-0", "carre2-0", "l-0"].map((n) => pieceParNom(n).id)] };
}
/** La grille de départ d'un contenu, s'il est un scénario d'essai. */
export const departDe = (c: Contenu): { cases?: readonly number[] } => (c.scenario !== undefined && DEPARTS[c.scenario] ? { cases: DEPARTS[c.scenario]! } : {});
