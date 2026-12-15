import type { EcranManette, OptionsManette } from "@cdj/ui/src/manette";

export { demarrerManette } from "@cdj/ui/src/manette"; // le moteur voyage avec les déclarations : un seul `import()` au premier chargement

// Lot M1 (plateforme) : les menus de Jump se pilotent à la manette (`packages/ui/src/manette.ts`, la seule logique de la plateforme, chargée à la première manette).
// **Chaque écran déclare ici son action principale** (où le focus se pose à son ouverture) et, si besoin, ce que B active : une ligne par écran. Un écran qui n'est pas
// listé se pilote quand même (le focus part du premier élément) ; un nouvel écran s'ajoute ici (`test/manette.test.ts` vérifie que les éléments nommés existent).
export const ECRANS_MANETTE: readonly EcranManette[] = [
  { ecran: "#home", principal: "#home-play" }, // l'accueil : JOUER / CONTINUER / REJOUER ; B ne quitte pas le jeu
  { ecran: "#menu-principal", principal: "#menu-jour" }, // lot JCG5 : le menu principal (CrazyGames, Du Jour en recette) : « Défi du jour » ; B ne quitte pas le jeu
  { ecran: "#campagne-panneau", principal: "#campagne-jouer", retour: "#campagne-retour" }, // lot JCG6 : le panneau de la campagne (menu) : A joue le niveau choisi, B revient au menu
  { ecran: "#campagne-arrivee", principal: "#campagne-next", retour: "#campagne-menu" }, // lot JCG6 : l'arrivée d'un niveau de campagne : A mène au suivant, B au menu
  { ecran: "#campagne-classement", principal: ".dj-barre-jeu__retour", retour: ".dj-barre-jeu__retour" }, // lot PJ1 : le classement d'un niveau de la campagne ; B : revenir au panneau ou à l'arrivée
  { ecran: "#look", principal: "#look-equiper", retour: "#look-retour" }, // lot JCG7 : l'écran Look : A équipe l'objet choisi, B revient au menu
  { ecran: '#help [role="dialog"]', principal: "#help-close", retour: "#help-close" }, // « Comment jouer »
  { ecran: '#menu [role="dialog"]', principal: "#menu-resume", retour: "#menu-resume" }, // la pause : REPRENDRE
  { ecran: "#tutoriel-fin", principal: "#tutoriel-fin-jour" }, // lot JCG4 : la fin du tutoriel : A mène au niveau du jour (le tutoriel lui-même se joue : B passe)
  { ecran: "#arrival", principal: "#arrival-replay", retour: "#arrival-home" }, // l'arrivée : REJOUER ; B : l'accueil du jeu
  { ecran: "#finish", principal: "#finish-restart" }, // le bandeau d'arrivée d'un morceau ou d'un scénario
  { ecran: "#carnage", principal: "#carnage-pause", retour: "#carnage-close" }, // le carnage : la lecture ; B le ferme
  { ecran: "#leaderboard", principal: ".dj-barre-jeu__retour" }, // le classement du jour
  { ecran: ".dj-feuille", principal: ".dj-feuille__principal, .dj-feuille__fermer", retour: ".dj-feuille__fermer" }, // lot F2 : la feuille d'un joueur (classement) : A valide « Ajouter en ami » / « Retirer », B ferme ; la même ligne que `ECRAN_MANETTE_FEUILLE` de `@cdj/ui/src/amis` (testée égale : elle n'est pas importée ici, ce qui ramènerait les composants des amis dans le menu à la manette)
  { ecran: "#archives", principal: ".etiquette a[href], .etiquette button" }, // les archives : le premier jour
  { ecran: "#settings", principal: ".etiquette button, .etiquette input" }, // les réglages
  { ecran: ".dj-retour", principal: ".dj-retour__texte", retour: ".dj-retour__fermer" }, // lot C1 : « Un bug ? Une idée ? » (pause, Réglages) ; la même ligne que `ECRAN_MANETTE_RETOUR` de `@cdj/ui/src/retours` (testée égale : elle n'est pas importée ici, ce qui ramènerait le dialogue dans le menu à la manette)
];

/** Ce que le menu à la manette lit (chargé avec lui, à la première manette). La barre du carnage n'est pas un dialogue : elle se pilote comme un écran tant qu'elle est visible. */
export const OPTIONS_MANETTE: OptionsManette = { ecrans: ECRANS_MANETTE, surimpressions: ["#carnage"] };
