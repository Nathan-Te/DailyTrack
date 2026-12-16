// Lot JCG5 — les textes du menu principal de Jump (français), **communs à Du Jour et à CrazyGames** : chargés avec son module (`menu/course-menu.ts`, à la demande : `ajouterTextes`), pas dans le premier chargement.
// Ceux qui ne servent qu'à Du Jour (le nom du site, le classement) sont dans `catalogue.menu.dujour.fr.ts`. L'anglais : `catalogue.menu.en.ts`. Les textes du jeu que le menu renomme (« Accueil de Jump » → « Menu ») sont dans `menu/menuLogique.ts` (`RENOMMES`).

export const fr = {
  "menu.aria": "Menu principal de Daily Jump",
  "menu.titre": "Daily Jump",
  "menu.heros.nom": "Jumpy",
  "menu.heros.aide": "Touche-moi pour sauter",
  "menu.heros.aria": "Jumpy : touche pour le faire sauter",
  "menu.campagne": "Campagne",
  "menu.campagne.etat": "Monde {monde} · niveau {niveau}/8",
  "menu.campagne.fini": "Terminée · {n} / 40",
  "menu.campagne.debut": "5 mondes · 40 niveaux",
  "menu.jour": "Défi du jour",
  "menu.carnage": "Carnage",
  "menu.carnage.etat": { one: "{total} mort aujourd'hui", other: "{total} morts aujourd'hui" },
  "menu.carnage.verrou": "Après ton arrivée du jour",
  "menu.retour": "Menu",
  "menu.pret": "Direction le menu !",
};
