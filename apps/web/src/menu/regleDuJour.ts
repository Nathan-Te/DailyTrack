import { nouvellesVoituresCrazyGames, voituresGagneesParLaCampagne, type IdVoiture, type ProgresCampagne } from "@cdj/sim";
import { VOITURES } from "../voiture/catalogue";
import { lire } from "../voiture/choix";
import { creerRegle, type RegleDeblocages } from "./regleCrazyGames";

// Lot PDJ1 — **la règle du Garage de Du Jour avec la campagne** : le Garage garde ses règles (`DEBLOCAGES`, jours joués et médailles, lues du serveur) et **les coupes finies débloquent aussi
// les voitures de la table CrazyGames** (`DEBLOCAGES_CRAZYGAMES`), « selon ce qui vient en premier ». Ne comptent que les voitures **gagnées** dans la campagne (une coupe finie, des Diamants) :
// la GT, offerte d'office sur CrazyGames, reste à 10 jours joués ici. Posée dans `choix.ts` (`regle.r`, `fusion: true`) : l'union ne recule jamais (la progression de la campagne ne recule pas :
// le meilleur temps d'un circuit ne s'efface pas, et la copie du serveur ne fait que s'améliorer). Le serveur applique la même union à la voiture d'une course et au choix du Garage (`cdj.ts`).

export function creerRegleDuJour(relire: () => void = () => undefined): RegleDeblocages & { relire: () => void } {
  const r = creerRegle(relire);
  const gagnees = (p: ProgresCampagne): IdVoiture[] => voituresGagneesParLaCampagne(p);
  return Object.assign(r, {
    fusion: true,
    // L'union : ce que le serveur a débloqué (gardé par `noterDeblocages`) et ce que la campagne a gagné. Rien n'est retiré.
    debloquees: (s: Pick<Storage, "getItem">) => {
      const serveur: unknown = lire(() => s).debloquees;
      return [...VOITURES.map((v) => v.id).filter((id) => Array.isArray(serveur) && serveur.includes(id)), ...gagnees(r.progres(s))];
    },
    nouvelles: (avant: ProgresCampagne, apres: ProgresCampagne): IdVoiture[] => {
      const nouvelles = nouvellesVoituresCrazyGames(avant, apres);
      const deja = new Set(gagnees(apres));
      return nouvelles.filter((id) => deja.has(id)); // la GT et la civile ne sont jamais « nouvelles » : elles ne se gagnent pas dans la campagne
    },
  });
}
