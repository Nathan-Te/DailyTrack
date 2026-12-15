# Lot PDJ1 — Le parcours de Daily Track sur Du Jour, en recette d'abord

Branche `claude/great-ritchie-bzqeou` (nom en `plateforme`), PR brouillon [#408](https://github.com/Nathan-Te/DailyTrack/pull/408). Règles : `docs/track/parcours-du-jour-lot-pdj1.md`.

## Ce que fait le lot
1. **L'option `parcoursDailyTrack`** (`apps/web/src/parcours.ts`) : allumée quand le site est construit **sans** `VITE_PRODUCTION` (recette, aperçus, dev, e2e), coupée en production (`isRestricted`) ; `?prod` et `?parcours=0` ne peuvent que la couper ; le build CrazyGames garde son menu. Elle commande tout le reste : menu, tutoriel, campagne, Garage enrichi.
2. **Le menu de Du Jour** (variante `dujour` de `menu/menu.ts`) remplace l'accueil de Track : « Circuit du jour » en grande tuile, puis Campagne, Salon, Garage, Réglages ; pas d'Éditeur. Restent accessibles : « ‹ DU JOUR », Classement, Jours passés, « Comment jouer », Profil, partage, message en direct. Textes `fr` et `en`, nom « Track ».
3. **Tutoriel** au premier passage d'un joueur nouveau (aucun `cdj:best:*`), passé d'un geste, ensuite dans « Comment jouer ».
4. **Campagne** : progression lue sur le serveur (`GET /api/campagne/me`, PCG2) et copie sur l'appareil (`cdj:campagne:serveur`, donnée de jeu effacée au « Nouveau départ », ne rétrécit jamais) ; hors journée, cumul et série.
5. **Garage fusionné** : les règles de Du Jour (`DEBLOCAGES`) **plus** les voitures des coupes finies (`coupe`, `diamants`) ; rien ne se reverrouille (serveur : `cdj.ts`, client : `regleDuJour.ts`).
6. **Mentions légales** (fr + en) : la clé `cdj:campagne:serveur` et son usage nommés ; les temps et rediffusions de la campagne l'étaient déjà (PCG2) ; test ajouté.
7. **Restes de JCG3** : `mesureJump` sort les morceaux `sensations-*` de `jump.jsCss` → ligne `jump.sensations` (demande, 10 Ko, mesure 8 004 o) ; `crazygames.md` : « Échap n'est jamais une touche du jeu » vaut aussi pour Jump.

## Captures (recette)
| | |
|---|---|
| ![menu ordinateur](lot-PDJ1-parcours-du-jour/menu-ordinateur.jpg) | ![menu téléphone](lot-PDJ1-parcours-du-jour/menu-telephone.jpg) |
| ![campagne](lot-PDJ1-parcours-du-jour/campagne.jpg) | ![garage](lot-PDJ1-parcours-du-jour/garage.jpg) |

## Vérifié
- `npm run typecheck`, `npm run consignes`, `npm run fiches -- --verifier`, `npm run traductions`, `npm run tableau` : verts.
- Vitest (sqlite) `apps/web/test`, `apps/portail/test`, `packages/ui`, `packages/core`, `packages/sim/test/garage*` : verts ; API (sqlite + libsql) bancs, garage, campagne : verts (+ `garageCampagne.test.ts`, 4 tests). `parcours.test.ts` : 12 tests (matrice de l'option, `main.ts` écrit l'option en littéral pour que Vite la plie, tests de la copie serveur et du Garage).
- e2e local (Chromium) : `parcours.spec.ts` 8/8 (59 s) ; les specs d'accueil et d'options d'essai (accueil, accessibilité, domaine, garage, langue, menu, voiture…) verts avec `?parcours=0` ajouté à leurs adresses par `e2e/fixtures.ts` (le build des e2e est « recette »). Ces specs gardent donc l'accueil d'avant ; `parcours.spec.ts` couvre la recette, dont un test **production** (`?prod` : ni menu, ni tutoriel, aucun de leurs morceaux demandé).
- Régression : 3 tests de `parcours.spec.ts` (anglais, circuit du jour, serveur + Garage) sont `@regression` : l'Essentiel d'une PR large (960 s sur 1 000) n'avait pas la place d'un spec de 59 s ; 36 s restent en Essentiel (`durees.json`, déclaré dans `config/jeux/track.json`).

## Non vérifié ou à savoir
- **`qualite.spec.ts` « palier 2 … nuit » échoue en local, aussi sur `main` sans mes changements** (35 appels de rendu contre 38 : rendu logiciel du conteneur) ; hors de ma zone, non corrigé. Les autres specs de qualité passent.
- **La production n'est pas identique octet pour octet** : l'option est pliée par Vite (`VITE_PRODUCTION=1`), le comportement est celui d'aujourd'hui, mais les modules à la demande partagés changent (`menu.js/css`, `garage.js`, `campagneLogique.js`…, +6,7 Ko au total, `main.js` +58 o ; mesuré sur `vite build` de `main` contre la branche). Aucun de ces fichiers ne se charge sans l'option.
- **Budgets** : en recette, `track.horsThree` passe de 158 996 à 159 205 o (+209 o, plafond 159 Ko) : **le lot propose 160 Ko** (ligne « Relèvements » de `budgets.md`) — **à confirmer par Nathan** ; refusé, il faut retirer ~0,2 Ko du premier chargement. `track.menu` 7,81 / 8 Ko.
- Limites : le Garage de Du Jour garde la GT à 10 jours joués ; les temps de campagne faits hors ligne ne sont pas renvoyés ; un appareil sans temps local mais avec un compte existant revoit le tutoriel une fois.
- CI de la PR : voir le dernier commentaire / la PR.

## Scénario pour Nathan (2 clics)
Lien d'aperçu de la PR → `/track/` en fenêtre privée : tutoriel (passer d'un geste) → menu. « Circuit du jour » (course), « Campagne » → 1-1 jusqu'à l'arrivée, puis « ‹ DU JOUR » ramène au portail. Même chose sur la recette après fusion. Production : rien ne change.

## Pour les joueurs
rien

## Consignes et suite
`docs/track/parcours-du-jour-lot-pdj1.md` (nouveau) ; `apps/web/CLAUDE.md` : un renvoi ; passations de Track et de la plateforme et `docs/tableau.md` à jour. Lot suivant : passer le parcours en production (à la demande de Nathan).
