# Passation — Jump (`jump`)

> À coller dans une nouvelle conversation d'orchestration de Jump, avec `docs/jump/seed-dailyjump.md` et `docs/jump/synthese.md` (§ 9 décisions de Nathan, § 10 dettes et questions ouvertes). Règles : `CLAUDE.md`, `apps/jump/CLAUDE.md`, `packages/jump-sim/CLAUDE.md`. Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Jump (jour ; fiche `on`, premier jour 2026-10-16) ; dernier README de lot : le lot 33 (06/11), incident : le niveau du jour changé par une mise en production, réparé et gardé par des garde-fous (`docs/jump/lots/lot-33-incident.md`).
- L'état d'ensemble est dans `docs/jump/synthese.md` ; ses lots sont dans `docs/jump/lots/`.
- Lot JCG3 (14/12) : Daily Jump plus punchy (départ, saut, morceau, record, arrivée au ralenti, mort lisible), panneau `?debug&fx`, « Réduire les effets », build CrazyGames aligné sur Track (Échap jamais une touche, un seul toucher, classement vide) : `docs/jump/lots/lot-jcg3-sensations.md`, règles `docs/jump/sensations-lot-jcg3.md`.
- Lot JCG4 (14/12) : le tutoriel d'arrivée (`?tutoriel` : niveau fixe de 13,8 s, consignes par la position, ni classé ni envoyé ; lancé seul au build CrazyGames et au premier passage d'un joueur neuf sur Du Jour ; « Passer » = K / B / bouton) : `docs/jump/lots/lot-jcg4-tutoriel.md`, règles `docs/jump/tutoriel-lot-jcg4.md`.
- Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.

## Prochain lot
La retouche « b » des valeurs par défaut des sensations (JSON du panneau `?debug&fx`) ; à compléter par la conversation du jeu.

## Décisions en attente
- Lot JCG3 : exclure les morceaux `sensations-*` de la mesure du premier chargement (ligne `jump.sensations` ≈ 8 Ko) ou relever `jump.jsCss` de 402 à 416 Ko (mesuré : 396 151 o, marge 5 849 o) ; valeurs par défaut des effets à confirmer.
- Lot JCG4 : premier chargement `jump.jsCss` mesuré 398 520 o (marge 3 480 o sur 402 000) ; le morceau du tutoriel est nommé `course-tutoriel` pour sortir de la mesure (préfixe `course-` déjà « à la demande ») — un préfixe `tutoriel-` (et `sensations-`) dans `scripts/budgets.mjs` est à faire par un lot de la plateforme ; le tutoriel au premier passage sur Du Jour remplace l'ouverture automatique de « Comment jouer » pour un joueur neuf.
- à compléter par la conversation du jeu (les décisions du § 6 du lot 33 n'ont pas été reprises ici : à relire).
