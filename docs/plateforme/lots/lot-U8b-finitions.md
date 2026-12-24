# Lot U8b (plateforme) — finitions du portail après U8

## Ce qui change
1. **Arcade** : boutons « Jouer » neutres (la variante U8 des composants passait devant la feuille des cartes) ; test dans les deux ambiances (`portail-jour.spec.ts`).
2. **Compteur** : « 1 fini sur 1 épinglé » et « Tes jeux épinglés sont finis » quand tout n'est pas épinglé (fr, en) ; règle inchangée ; charte à jour.
3. **Partage** sans la phrase « Journée terminée » : une ligne, sans cadre.
4. **Pastilles du podium** : la couleur grise du rang d'une ligne les gagnait. Contraste 1, 2, 3 : avant 2,9 / 2,9 / 2,0 en clair et 1,3 / 1,3 / 1,9 de nuit ; après 7,1 / 6,9 / 4,7 (les deux ambiances).
5. **Fenêtres** : feuille d'un joueur (voile sombre du socle au lieu de rayures transparentes, boutons du nouveau style), « Un bug ? Une idée ? » (boutons), bandeau « Important » (texte illisible de nuit). Ajoutées à `npm run relecture`.
6. **Recette** : `recette:seed` efface les temps et étoiles de la campagne de Jump des niveaux changés (`jump_campaign_runs`). Au premier passage, aucun marqueur : les 48 niveaux sont effacés. Jamais en production (testé).
7. Illustrations : aucune jointe, les provisoires restent.

## Non vérifié
- Un vrai iPhone, la manette.
- L'effacement sur la vraie base de recette : il aura lieu au prochain remplissage (workflow), non lancé par le lot.
- Le podium des classements **dans les jeux** (`@cdj/ui`) a probablement le même défaut de pastilles : hors périmètre, à traiter par un lot.

## Rouge déjà présent sur `main`
« Kit de bout en bout » : `consignes.test.ts`, « track : 56005 jetons chargés tout seuls » (plafond 56 000), même message et même chiffre sur la CI de `main` (run 51475463725, d86dcd77). Les autres jobs de la PR sont verts (run 51484250535, hors `test`, qui reprend ce verdict). Hors de la zone du lot : non corrigé, à trancher.

## Scénario de test
1. Ouvrir l'aperçu : boutons de l'arcade et compteur, puis la lune.
2. « Classements », toucher un joueur.

## Pour les joueurs
rien

## Captures
| accueil, claire | accueil, nuit | podium | feuille, nuit |
|---|---|---|---|
| ![](img/u8b-accueil-claire.jpg) | ![](img/u8b-accueil-nuit.jpg) | ![](img/u8b-podium-claire.jpg) | ![](img/u8b-feuille-nuit.jpg) |
