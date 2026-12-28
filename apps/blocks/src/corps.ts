import { BLOCKS_GENERATOR_VERSION, dailyBlocks, lireJourFige, rejouer, seuilsDuJour, type Contenu, type Seuils } from "@cdj/blocks-sim";

import { formatDay } from "@cdj/core";
import { dateDemandable, lireFichierDeJour } from "@cdj/kit/jour";
import { BUILD_RESTRICTED } from "@cdj/kit/stockage";
import type { OptionsPartie, PartieDuJeu } from "@cdj/kit/jeu/types";
import type { ThemeBlocks } from "@cdj/blocks-sim";
import { chargerPalette, poserPalette } from "./couleurs";
import { chargerDecorTheme, poserDecor } from "./decors/index";
import { JOUETS_EN_PRODUCTION } from "@cdj/visuels/jouets";
import { poserStyle } from "./styleCourant";
import { DEFINITION } from "./definition";
import { nouvellePartieBlocks as scene } from "./scene";

/** Les essais locaux (scénarios, bot à l'écran, résultat d'exemple, porte des tests), chargés seulement si l'adresse en demande un. */
const enDebug = (): boolean => !BUILD_RESTRICTED && new URLSearchParams(location.search).has("debug");
const chargerEssais = () => import("./tune-essais");
let essais: Awaited<ReturnType<typeof chargerEssais>> | null = null;

/** Pour la page de vérification (`verify.ts`) : la simulation du corps du jeu, rien de plus. */
export { chargerEssais, dailyBlocks, rejouer };

// LE CORPS du jeu (chargé à la demande : `definition.ts` l'importe par `import()` au premier appel de `contenuDuJour`, que l'accueil lance dès son premier dessin, donc avant JOUER) : le tirage de la suite,
// la scène et les blocs communs. Il n'est pas dans le premier chargement (ligne de budget `blocks.jsCss`, préfixe `corps-` de `budget.aLaDemande` de la fiche).

/**
 * Une partie : la scène, avec le bot Diamant si l'adresse le demande (`&bot`, essai local : jamais en production). Lot B4 — `?scenario=partage` : la
 * partie finit tout de suite sur un résultat d'exemple. Deux essais locaux, jamais classés.
 */
export function nouvellePartieBlocks(contenu: Contenu, hote: HTMLElement, o: OptionsPartie): PartieDuJeu {
  if (import.meta.env.VITE_PRODUCTION === "1" || !essais) return scene(contenu, hote, o);
  return scene(contenu, hote, o, essais.optionsDEssai(contenu));
}

declare const __JOURS_FIGES__: readonly string[] | undefined;
const JOURS_FIGES: readonly string[] = typeof __JOURS_FIGES__ === "undefined" ? [] : __JOURS_FIGES__;

/** Le contenu d'un jour : un scénario d'essai ou un tirage réglé si l'adresse le demande (jamais en production), sinon le fichier figé s'il existe (`jours/AAAA-MM-JJ.json`) et se relit, sinon le générateur courant. */
export async function contenuDuJour(jour: number, base: string, theme: string): Promise<Contenu> {
  // La palette et le décor du thème (celui du jour, ou `?theme=` : le kit le donne) sont prêts avant la scène ; un décor qui ne charge pas laisse le ciel en aplat.
  const [palette, decor] = await Promise.all([chargerPalette(theme), chargerDecorTheme(theme as ThemeBlocks).catch(() => null)]);
  poserPalette(palette);
  poserDecor(decor);
  // Lot DA3 : le style « jouets », sur la recette et les aperçus seulement tant que Nathan n'a pas allumé `JOUETS_EN_PRODUCTION` (`import.meta.env.VITE_PRODUCTION` en clair : la construction de production retire le chargement).
  if (import.meta.env.VITE_PRODUCTION !== "1" || JOUETS_EN_PRODUCTION) poserStyle(await import("./jouets").then((m) => m.chargerStyle(theme), () => null));
  const contenu = await contenuSansPalette(jour, base);
  return contenu;
}

async function contenuSansPalette(jour: number, base: string): Promise<Contenu> {
  // `import.meta.env.VITE_PRODUCTION` est écrit en clair : la construction de production retire le bloc.
  if (import.meta.env.VITE_PRODUCTION !== "1" && (enDebug() || !DEFINITION.classable!(location.search))) {
    essais = await chargerEssais();
    const contenu = essais.contenuDEssai(jour);
    if (contenu) return contenu;
  }
  const date = formatDay(jour);
  if (dateDemandable(date, import.meta.env.VITE_PRODUCTION === "1", JOURS_FIGES)) {
    try {
      const lu = lireJourFige(await lireFichierDeJour("jours", date, base, 20000));
      if (lu) return lu;
    } catch {
      /* absent ou abîmé : le générateur */
    }
  }
  return dailyBlocks(jour, BLOCKS_GENERATOR_VERSION);
}

/** Les seuils des médailles d'un jour (**ceux du fichier de jour s'il y en a un : un jour figé fige ses seuils**), sinon les constantes de cette version des règles (lot B8b : plus aucun bot à appeler). */
export const seuilsDeBlocks = (contenu: Contenu): Seuils => seuilsDuJour(contenu);
