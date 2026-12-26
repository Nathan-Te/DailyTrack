import { existsSync, readFileSync } from "node:fs";
import { formatDay, mixSeed, Rng } from "@cdj/core";
import { parisDay } from "@cdj/clock";
import { actionDe, COLONNES, type Contenu, dailyBlocks, enregistrer, LIGNES, lireJourFige, Partie, scoreParColonnes, TAILLE_SERIE } from "@cdj/blocks-sim";
import { coupGlouton } from "@cdj/blocks-sim/glouton";
import type { ModuleEssais } from "./essais";

// Le module d'essais de « Blocks » (voir `essais.ts`). La variante 0 est le bot moyen du paquet (`@cdj/blocks-sim/glouton` : trois pièces, un emplacement par pose) ; une variante n > 0 joue au hasard (graine = n) : la première pose est une position légale
// autre que la meilleure, puis, avec une probabilité de min(60, 4 × n) %, une position légale quelconque (n'importe quel emplacement) au lieu de la meilleure. Un entier quelconque donne une partie différente (le smoke tire le sien : la recette garde les
// parties des passages d'avant). Toute partie est jouée jusqu'à sa fin (le serveur refuse une partie inachevée).
// **Le jour réel d'aujourd'hui, s'il est figé dans ce dépôt, se joue avec le tirage de son fichier** (lot B10) : `/info` n'annonce que la version courante, alors que le serveur sert le fichier ; sans cela, l'essai de la mise en production
// serait refusé (409 `version`) tant que les jours figés sous l'ancienne version ne sont pas passés. Une autre date (un test, une base d'essai) garde la version annoncée.
export function contenuDEssai(jour: number, g: number, dossiers = ["apps/blocks/public/jours", "../blocks/public/jours"], aujourdhui = parisDay(Date.now())): Contenu {
  const fichier = jour === aujourdhui ? dossiers.map((d) => `${d}/${formatDay(jour)}.json`).find((f) => existsSync(f)) : undefined;
  return (fichier && lireJourFige(JSON.parse(readFileSync(fichier, "utf8")) as unknown)) || dailyBlocks(jour, g);
}

export const ESSAIS_BLOCKS: ModuleEssais = {
  variantes: 12,
  partie(jour, versions, variante) {
    const contenu = contenuDEssai(jour, versions.generatorVersion);
    const rng = new Rng(mixSeed(variante, 0xe55a1));
    const partie = new Partie(contenu);
    const actions: number[] = [];
    while (!partie.finie) {
      let choix = coupGlouton(partie)!;
      // Une variante > 0 s'écarte du bot dès la première pose (sinon deux variantes pourraient donner la même partie, que le serveur refuse comme copie), puis de temps en temps.
      if (variante > 0 && (actions.length === 0 || rng.chance(Math.min(60, 4 * variante)))) {
        const legales: { emplacement: number; col: number; ligne: number }[] = [];
        for (let emplacement = 0; emplacement < TAILLE_SERIE; emplacement++) for (let ligne = 0; ligne < LIGNES; ligne++) for (let col = 0; col < COLONNES; col++) if (partie.legale(emplacement, col, ligne) && !(actions.length === 0 && emplacement === choix.emplacement && col === choix.col && ligne === choix.ligne)) legales.push({ emplacement, col, ligne });
        if (legales.length > 0) choix = rng.pick(legales);
      }
      partie.poser(choix.emplacement, choix.col, choix.ligne);
      actions.push(actionDe(choix.emplacement, choix.col, choix.ligne));
    }
    return { rediffusion: enregistrer(contenu, actions), attendu: scoreParColonnes(partie.resultat()!) };
  },
};
