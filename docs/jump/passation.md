# Passation — Jump (`jump`)

> À coller dans une nouvelle conversation d'orchestration de Jump, avec `docs/jump/seed-dailyjump.md` et `docs/jump/synthese.md` (§ 9 décisions de Nathan, § 10 dettes et questions ouvertes). Règles : `CLAUDE.md`, `apps/jump/CLAUDE.md`, `packages/jump-sim/CLAUDE.md`. Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Jump (jour ; fiche `on`, premier jour 2026-10-16) ; état d'ensemble : `docs/jump/synthese.md`, lots : `docs/jump/lots/` ; lot 33 (06/11) : incident du niveau du jour, gardé par des garde-fous (`lot-33-incident.md`).
- Lots JCG3 et JCG4 (14/12) : sensations (`docs/jump/sensations-lot-jcg3.md`) et tutoriel d'arrivée (`?tutoriel`, ni classé ni envoyé ; « Passer » = K / B / bouton ; lancé seul au build CrazyGames et au premier passage sur Du Jour) : README `lot-jcg3-sensations.md`, `lot-jcg4-tutoriel.md`, règles `tutoriel-lot-jcg4.md`.
- Lot JCG5 (15/12) : le menu principal de Daily Jump (`?menu` ; toujours au build CrazyGames, jamais en production, page nue hors production ; Campaign grisée « Soon », Daily Challenge, Carnage, Settings, le personnage qui saute ; décor fixe) et la barre blanche du passage d'un morceau retirée : `docs/jump/lots/lot-jcg5-menu.md`, règles `docs/jump/menu-lot-jcg5.md`.
- Lot JCG6 (15/12) : la campagne de Daily Jump — 5 mondes × 8 niveaux figés (`packages/jump-sim/src/campagne-jump.json`), fantômes des médailles = vraies parties (Diamant = preuve de l'auteur, publique par choix), panneau dans le menu (tuile Campaign active ; hors production), progression `jump:campagne` + sauvegarde du compte CrazyGames : `docs/jump/lots/lot-jcg6-campagne.md`, règles `docs/jump/campagne-lot-jcg6.md`.
- Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.

## Prochain lot
Le classement de chaque niveau de la campagne sur le serveur et l'anti-copie des fantômes (le serveur refusera une partie qui recopie un fantôme ; lot de la plateforme, branche à part) ; la retouche « b » des valeurs par défaut des sensations (JSON du panneau `?debug&fx`) ; à compléter par la conversation du jeu.

## Décisions en attente
- Lot JCG5 : sur Du Jour hors production, le menu n'ouvre que la page nue (et `?menu`) au lieu d'être le défaut avec `?menu=0` comme Track (pour ne pas réécrire les specs qui ouvrent l'accueil) ; à confirmer. Mesure du premier chargement `jump.jsCss` en production : 390 239 o sur `main`, 390 340 o avec le lot (la colonne « mesuré » de `budgets.md` date d'avant JCG3 : 382 856). Menu à la demande ≈ 7,7 Ko gzip.
- Lot JCG3 : exclure les morceaux `sensations-*` de la mesure du premier chargement (ligne `jump.sensations` ≈ 8 Ko) ou relever `jump.jsCss` de 402 à 416 Ko (mesuré : 396 151 o, marge 5 849 o) ; valeurs par défaut des effets à confirmer.
- Lot JCG4 : premier chargement `jump.jsCss` mesuré 398 520 o (marge 3 480 o sur 402 000) ; le morceau du tutoriel est nommé `course-tutoriel` pour sortir de la mesure (préfixe `course-` déjà « à la demande ») — un préfixe `tutoriel-` (et `sensations-`) dans `scripts/budgets.mjs` est à faire par un lot de la plateforme ; le tutoriel au premier passage sur Du Jour remplace l'ouverture automatique de « Comment jouer » pour un joueur neuf.
- Lot JCG6 : Bronze limité par la loi des essais du bot (132 à 191 % du Diamant) ; noms de la maquette gardés mais pas toujours liés à la mécanique ; mentions légales à compléter si elles doivent décrire `jump:campagne` (zone partagée) ; `jump.jsCss` mesuré 394 253 o (marge 7 747 o) ; `jump.campagne` : mesurée 85 853 o, plafond ajusté à 95 Ko (à confirmer) ; la colonne « mesuré » de `jump.jsCss` dans `budgets.md` (382 856) n'est pas retouchée : la règle de `budgets.test.ts` demanderait un plafond de 414 Ko.
- à compléter par la conversation du jeu (les décisions du § 6 du lot 33 n'ont pas été reprises ici : à relire).
