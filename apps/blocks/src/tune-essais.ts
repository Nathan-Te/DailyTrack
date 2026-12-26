import { BLOCKS_GENERATOR_VERSION, contenuDeScenario, dailyBlocks, type Contenu } from "@cdj/blocks-sim";
import { coupDuDiamant } from "@cdj/blocks-sim/diamant";
import { BUILD_RESTRICTED } from "@cdj/kit/stockage";
import { lireEssai } from "./essai";
import { appliquerExemple, exempleDePartage } from "./exemple";
import { ouvrirPorte } from "./porte";
import type { OptionsScene } from "./scene";

// LES ESSAIS LOCAUX de Blocks (lot B10 : sortis du corps du jeu) : les scénarios, le bot qui joue à l'écran, le résultat d'exemple, la porte des tests (`?debug`). Un joueur ne les charge jamais : `corps.ts` ne demande ce morceau que si l'adresse est un essai (`classable`) ou porte `?debug`,
// et la construction de production ne le demande pas du tout. Le préfixe `tune-` le tient hors des lignes de budget, comme les outils des autres jeux.
export { contenuDeScenario };

const debug = (): boolean => !BUILD_RESTRICTED && new URLSearchParams(location.search).has("debug");

/** Le scénario ou le tirage réglé que l'adresse demande, ou `null` (le jour, normalement). */
export function contenuDEssai(jour: number): Contenu | null {
  const essai = lireEssai(location.search, BUILD_RESTRICTED);
  if (essai.scenario) return contenuDeScenario(essai.scenario);
  return essai.reglage ? dailyBlocks(jour, BLOCKS_GENERATOR_VERSION, essai.reglage) : null;
}

/** Ce que la scène reçoit de plus : la porte des tests, le bot à l'écran, le résultat d'exemple. */
export function optionsDEssai(contenu: Contenu): OptionsScene {
  const essai = lireEssai(location.search, BUILD_RESTRICTED);
  return {
    porte: debug() ? ouvrirPorte : null,
    bot: essai.bot ? { ...essai.bot, coup: coupDuDiamant } : null,
    exemple: essai.mode === "partage" ? (a) => appliquerExemple(exempleDePartage(contenu, essai.exemple ?? "argent"), a) : null,
  };
}
