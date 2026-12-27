# Lot DA3 (plateforme) — Tower et Blocks changent d'allure : des blocs-jouets

Branche `claude/cool-hamilton-ajvdjv-plateforme` (le prompt demande `plateforme` dans le nom ; la session ne donnait que `claude/cool-hamilton-ajvdjv`). PR brouillon.

## Essayer (aperçu de la PR)
1. Accueil (nouvelles illustrations, de jour et de nuit) : https://playdujour-recette--pr-469-jtawvcsz.web.app/
2. Tower Port : https://playdujour-recette--pr-469-jtawvcsz.web.app/tower/?debug&scenario=essai&theme=port · Nuit : https://playdujour-recette--pr-469-jtawvcsz.web.app/tower/?debug&scenario=essai&theme=nuit
3. Tower, la rafale : https://playdujour-recette--pr-469-jtawvcsz.web.app/tower/?debug&scenario=large&theme=port
4. Blocks Port : https://playdujour-recette--pr-469-jtawvcsz.web.app/blocks/?debug&theme=port · la chaîne : https://playdujour-recette--pr-469-jtawvcsz.web.app/blocks/?debug&scenario=chaine
Partout : le bouton **« Avant / Après »** ; « Copier » donne les images par seconde et le palier.
Ces liens n'ont pas été ouverts par l'agent (hôte refusé par son réseau). Si un jeu dit « Bientôt » ou manque à l'accueil, l'ouvrir dans `/admin/` › Jeux de la recette.

## Ce qui est fait
- **Illustrations** : les quatre fichiers du zip, mêmes noms. Elles partent à la prochaine mise en production. Accueil vérifié en clair et en nuit, ordinateur et téléphone (publication simulée) : titre, étoile et « Jouer » lisibles.
- **Module commun** (`@cdj/visuels/jouets`) : une description, un peintre Canvas 2D ; Blocks le copie, Tower s'en sert comme texture : la même image. L'ancien style reste.
- **Tower** : pièces, plateforme, fantôme, visée, six effets, rafales ; décors Port et Nuit. La forme dessinée suit les boîtes de Rapier (testé : 7 pièces × 4 quarts de tour × 3 tailles).
- **Blocks** : pièces, grille creusée, trois pièces, pièce tenue, aperçu, cinq symboles (collés aussi), éclats et lumière brève ; décors Port et Nuit.
- **Production inchangée, illustrations mises à part** : `JOUETS_EN_PRODUCTION = false` ; `jouetsProduction.test.ts` (Tower et Blocks) construit avec `VITE_PRODUCTION=1` et vérifie qu'aucun fichier ne charge le style. Le morceau `jouets-*.js` est quand même produit, jamais demandé.
- Simulations, rediffusions, golden, jours figés, scores : aucun fichier touché.

## Planches
![Tower](lot-DA3/tower-avant-apres.jpg)
![Blocks](lot-DA3/blocks-avant-apres.jpg)
![Tower, six thèmes](lot-DA3/tower-six-themes.jpg)
![Blocks, six thèmes](lot-DA3/blocks-six-themes.jpg)

## Contrastes mesurés (le pire cas ; ΔE CIE76, daltonisme simulé par Machado)
| thème | familles : normal / protan / deutan | Tower : ciel ΔE · contraste | Blocks : case · plateau · plaque (ΔE) | bord sur plaque |
|---|---|---|---|---|
| port | 37,4 / 12,0 / 12,1 | **17,1** · **1,7** | 25,9 · 33,6 · 44,2 | 3,4 |
| chantier | 30,3 / 12,1 / 13,9 | 63,0 · 3,2 | 28,5 · 34,5 · 52,1 | 3,7 |
| canyon | 37,4 / 12,0 / 12,1 | 56,3 · 3,0 | 35,9 · 40,8 · 44,9 | 3,3 |
| banquise | 30,3 / 12,1 / 13,9 | 70,7 · 3,4 | 25,7 · 30,5 · 51,9 | 3,8 |
| jungle | 37,4 / 12,0 / 12,1 | 30,0 · 2,0 | 23,8 · 32,2 · 43,6 | 3,3 |
| nuit | 29,5 / 11,7 / 11,7 (Tower : 12,5 / 11,7) | 33,7 · 2,3 | 37,8 · 48,8 · 34,8 | 2,8 |
Violet et bleu étaient presque confondus pour un daltonien (ΔE 3 à 5) : couleurs retouchées. Le plus juste : le bleu sur le haut du ciel du Port, porté par son bord sombre.

## Poids (tous sous leurs plafonds)
| ligne | avant → après (o) | plafond |
|---|---|---|
| `tower.jsCss` (premier chargement) | 41 298 → 41 300 | 42 Ko |
| `tower.jeu` | 177 429 → 184 179 | 193 000 |
| `blocks.jsCss` (premier chargement) | 45 362 → 45 396 (le nom du nouveau morceau) | 47 Ko |
| `blocks.demande` | 58 925 → 66 173 | **68 Ko** (59 avant, relèvement accepté) |
Blocks ne charge toujours pas Three.js. `tower.jeu` compte désormais le morceau `jouets-*` (`mesure.mjs`).

## Ce qui reste loin des maquettes
- Une ombre portée précalculée par bloc, pas l'éclairage doux des maquettes (56 images accumulées) : les blocs sont plus plats, les nuages et collines aussi.
- Au téléphone, la caméra de Tower garde ses 19,5 m : pièces, yeux et phare sont bien plus petits que sur la maquette.
- De très petites encoches restent là où deux coins arrondis se touchent (la contrepartie des coins ronds sur la forme physique).
- **Les quatre autres thèmes gardent leur ancien décor** : nuages en escaliers, contours noirs, aplats durs (grue du chantier, cactus du canyon, manchots, feuillages) jurent avec les blocs. Lot suivant.
- Interface non touchée (hors périmètre) : les plaques à contour noir et ombre nette contrastent avec les blocs.
- `avant-apres-tower.jpg` et `avant-apres-blocks.jpg`, annoncés comme références principales, **n'étaient pas dans le zip** : travail fait sur les deux maquettes, les illustrations et la recette Three.js.

## Vérifié, non vérifié
- Vérifié : Vitest des deux jeux et des visuels, budgets, captures, « Réduire les animations » (nuages, particules, regard et secousses arrêtés par les mêmes réglages qu'avant).
- **Non vérifié : 60 images par seconde sur un téléphone** (Chromium sans carte graphique : chiffres sans valeur), un iPhone, Firefox, WebKit. Palier simple : « léger » ou « complet », affiché par « Copier ».
- `npm run typecheck` échoue ici sur 4 erreurs déjà présentes sans le lot (`curseurs.ts`, `apiTower.test.ts`, `sons.test.ts` de Tower).

## CI
Sur `5eb77c3`, un seul rouge, hors du lot : « jeu fictif (3/3) », `apps/api/test/api.test.ts` « rejouer une course coûte quelques dizaines de millisecondes » (libSQL, 157 ms pour moins de 150, serveur de Track non touché) ; relancé une fois par le commit suivant. Sur `5333570`, celui-là est repassé ; un autre rouge, hors du lot aussi : `unit (1/4)`, `apps/api/test/smokeLecture.test.ts`, préparation au-delà de 10 s (passe en local, 12 sur 12) ; relancé une fois. Les échecs du tout premier passage étaient du lot et sont corrigés.

## Pour les joueurs
- [Du Jour] Tower et Blocks ont de nouvelles illustrations sur l'accueil. // Tower and Blocks get new artwork on the home page.
