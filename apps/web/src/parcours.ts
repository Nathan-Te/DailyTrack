// Lot PDJ1 — **l'option `parcoursDailyTrack`** : le parcours de Daily Track (tutoriel au premier passage, menu à grandes tuiles, campagne de 50 circuits, Garage enrichi) sur Du Jour,
// **en recette d'abord**. Une seule option les commande toutes : active quand le site est construit **sans** `VITE_PRODUCTION` (la recette, les aperçus de PR, le serveur de développement,
// les tests), **coupée en production** (`isRestricted`, `access.ts` : `VITE_PRODUCTION=1`, ou `?prod` aux essais — comme tout ce qui est restreint, l'adresse ne peut que la couper).
// Le build CrazyGames a ses propres options (`VITE_MENU_PRINCIPAL`…) : il garde son menu, pas celui de Du Jour. Règle écrite dans `docs/track/parcours-du-jour-lot-pdj1.md` ; test : `test/parcours.test.ts`.
// Fichier minuscule du premier chargement (le reste du parcours — textes, joueur nouveau, copie de la campagne — est dans `menu/parcoursDuJour.ts`, chargé seulement sous l'option) : en production (`VITE_PRODUCTION=1`), la fonction rend `false` sans rien lire d'autre, et rien du parcours n'est chargé.
import { isRestricted } from "./access";

export function parcoursDailyTrack(search: string, buildFlag: string | undefined = import.meta.env.VITE_PRODUCTION as string | undefined, menuCrazyGames: string | undefined = import.meta.env.VITE_MENU_PRINCIPAL as string | undefined): boolean {
  // `?parcours=0` coupe le parcours seul (les essais et les specs qui veulent l'ancien accueil sans perdre les options d'essai que `?prod` retire) ; comme `?prod`, il ne peut que couper.
  return !isRestricted(search, buildFlag) && menuCrazyGames !== "1" && new URLSearchParams(search).get("parcours") !== "0";
}
