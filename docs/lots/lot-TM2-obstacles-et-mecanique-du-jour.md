# Lot TM2 (Track) — Les obstacles animés, et une mécanique à l'honneur chaque jour (générateur v26)

Deuxième des trois lots de mécaniques. Règle entière : `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md` (renvoi court dans `packages/sim/CLAUDE.md`).

## Pour les joueurs
- [Track] Obstacles animés, et chaque jour une mécanique à l'honneur. // Moving obstacles, and a featured mechanic every day.

## Pour jouer en deux clics (aperçu de la PR)
1. `/track/?scenario=obstacles` : quatre obstacles de suite, pour les voir (≈ 40 s) ; en vrai, deux au plus, loin l'un de l'autre.
2. Trois jours de suite en v26 : `?seed=2026-12-21` (**obstacles**, Banquise), `?seed=2026-12-22` (**sauts**, Ville), `?seed=2026-12-23` (**techniques**, Canyon). Chacun annonce « Aujourd'hui : … » (tuile du jour, pause). Sur la recette tout jour après le 06/12/2026 est en v26 ; **en production, le premier jour v26 est celui que fixera « Mettre en production »**.

## Retours de Nathan sur l'aperçu (pris en compte)
- **Plus de texte en grand à l'approche** d'un obstacle (il cachait l'écran sur téléphone) : restent les feux, le « tic », le panneau du bord de route et « Obstacle ! On repart » au choc (laissé : petit, 1,6 s ; à retirer aussi si tu veux).
- **Deux obstacles au plus par circuit, à 12 blocs (≈ 380 m) l'un de l'autre au moins** (`fauteObstacles`, à la pose et sur le circuit fini) ; la figure « Deux obstacles » est retirée.
- **Un obstacle ne barre jamais toute la route** : 60 % de la largeur au plus (pistons : 2 voies sur 3, portes : un seul vantail), le reste est un **passage libre permanent**, du côté intérieur du virage qui suit (la bonne trajectoire) ; le créneau du rythme sert à couper par la part barrée. Notation `Ob/350` (rythme, décalage, côté libre). Test « un passage libre, toujours » (4 obstacles, 3 largeurs, 2 côtés). **`?scenario=obstacles` garde ses quatre obstacles de suite : une vitrine de test, pas un circuit du jour.**
- Coût : les jours d'obstacles n'exigent plus la figure `requireAlso` du thème (+4 s d'estimation, une figure de moins au minimum) et le repli de la v26 reprend **toute la recherche de la v25** (la v23 ne connaît pas les figures du Lagon : un Lagon imposé un jour d'obstacles n'avait aucun circuit) ; `attempt` ≥ `TENTATIVES_26` = repli. **Une session du Salon n'exige sa mécanique que 60 tentatives** (`TENTATIVES_SALON`) : à 150, une session d'obstacles qui échoue coûtait 3 s (1,3 s à 60), et le test du Salon (5 s) cassait. L'identité du thème (`require`) reste exigée les jours d'obstacles (sans elle, le Rallye perdait son épingle).

## À savoir (écarts avec le prompt, à trancher)
- **`SIM_VERSION` reste 14** (le prompt demandait une nouvelle version de la simulation) : `replay.ts` refuse toute rediffusion d'une autre version, la monter invaliderait toutes les rediffusions passées ; aucun circuit d'avant ne porte de bloc `O…`. `GENERATOR_VERSION` passe de 25 à 26. Golden régénéré (`UPDATE_GOLDEN=1`) : les jours du registre et leurs rediffusions n'ont pas bougé.
- **Collision = arrêt net**, pas un retour au point de passage (mesuré : la reprise coûtait selon la distance depuis le point de contrôle, donc injuste ; l'arrêt net coûte partout le temps de repartir). `race.hits`, `respawns` intact.
- **Durée d'auteur tolérée à 44 s** (au lieu de 40) les jours qui exigent leur mécanique (+4 s de budget, d'estimation et de pilote) : sans cela, 4 % des circuits la contenaient deux fois (comme TM1). Mesuré : 41,4 s en moyenne (33,3 à 44,0). Les tests de fenêtre lisent `auteurMaxMs(jour)` ; aucun test n'a été affaibli pour les autres jours.
- **Banc de Track** régénéré (`UPDATE_BANC=1`). **Mais `banc-track.json` ne peut pas entrer dans la fiche** : la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) refuse tout chemin hors de ceux qu'elle nomme (`npm run fiches` échoue). **Ligne à ajouter par un lot de la plateforme** : `"apps/api/test/fixtures/banc-track.json"` dans `CHEMINS_HERITES.track`, puis la même ligne dans `zones.jeu` et `zones.serveur` de `config/jeux/track.json` et `npm run fiches`. Le job `zones` signalera ce fichier d'ici là.
- **Budgets (relèvements proposés, à valider par Nathan, raisons dans `budgets.md`)** : le rendu est à la demande (`obstaclesJeu-`), mais la simulation (notation, mouvement, arrêt net : ≈ 1 Ko) et la mécanique du jour au premier écran (≈ 2 Ko) dépassent : `track.jsCss` 311 940 → 315 290 o (312 → **318 Ko**), `track.js` 299 350 → 302 670 (300 → **306**), `track.horsThree` 165 330 → 168 650 (166 → **171**), `track.miniatures` 39 770 → 43 030 (40 → **46**), `track.salon` 41 930 → 45 240 (42 → **48**). Refusé : ne pas fusionner ou retirer ces figures.
- Spec e2e `obstacles.spec.ts` **tout entier en Régression** (déclaré dans la fiche et `durees.json`) : le budget d'Essentiel de la CI de PR est plein (`ciZones.test.ts`). Les tests de simulation (`obstacles.test.ts`, `mecanique26.test.ts`) tournent en PR.
- **Temps de génération** : la CI a trouvé la queue (test du Salon, pire de 16 sessions : 1,07 s sur `main`, 1,9 à 3,8 s en v26, 5,9 s sous la charge de la CI). Cause : les jours qui épuisent les 220 tentatives de la mécanique. **`TENTATIVES_26` ramenée de 220 à 150** (mesuré : pire jour 4,9 s → 2,4 s) au prix de la garantie : **98,5 % → 91,1 %** avec les règles ci-dessus. Profil téléphone mesuré avant la baisse : médiane inchangée (1,5 s), pire jour 13 s contre 6,8 s en v25 ; non remesuré après. À trancher : 150 ou une autre limite, ou corriger les poses qui échouent (`descente-plaque` au Col, `coupe-virage` à la Nuit).

## Ce qui est livré
- **Obstacles** (`packages/sim/src/obstacles.ts`) : barrière, pistons, portes, pont-levis, calés sur l'horloge du circuit, décision entière, un passage libre toujours, et un rythme qui passe sans s'arrêter (15–40 m/s) ; le pilote attend son créneau ; six figures (`figuresObstacles.ts`) ; tests de déterminisme, de rediffusion et de lisibilité.
- **Rendu et sons** (chargés à la demande) : portique à trois feux, panneau à 48 m avec le rythme, « tic » de feu, choc (aucun texte à l'approche) ; jaune de chantier et noir, lisibles sur les dix thèmes (matériaux sans éclairage).
- **Mécanique du jour** : sac de quatre (plaques, obstacles, sauts, techniques), jamais deux jours de suite la même ; au moins deux moments garantis ; trois figures « deux plaques » pour les jours des plaques ; annonce à l'accueil, dans la tuile du jour et dans la pause ; même règle au Salon. `?scenario=obstacles`, raccourci `/admin/`.

## Mesure sur 270 jours de la v26 (depuis le 01/03/2027, `mesure-mecaniques.ts`)
| | résultat |
|---|---|
| circuits de secours | 0 |
| mécanique changée d'un jour à l'autre | 269 sur 269 |
| ≥ 2 moments de la mécanique du jour | **246 / 270 (91,1 %)** (plaques 65/67, obstacles 55/68, sauts 61/68, techniques 65/67) |
| part des circuits qui contiennent la mécanique (tous jours) | plaques 36 %, obstacles 20 %, sauts 75 %, techniques 60 % |
| figures nouvelles par circuit (v25 + v26) | 1,94 (plaques 1,88, obstacles 2,04, sauts 1,71, techniques 2,12) |
| durée d'auteur | 41,2 s (33,3 – 43,9) |
| technicité | 14,5 |
| tentative retenue | médiane 13, moyenne 51,9 ; 52 jours au-delà de 120, 24 retombent sur le repli sans la garantie |
| génération (ordinateur) | moyenne 377 ms, pire 2,6 s |
Les 24 jours sans leurs deux moments retombent sur le repli (v25, sans la mécanique) ; la cible « chaque circuit » est tenue à **91,1 %** (obstacles : 81 % de leurs jours). La pause ne l'annonce pas ces jours-là ; l'accueil, qui annonce sans générer, l'annonce encore.

## Captures (`docs/lots/img/lot-TM2-*.jpg`, outil `captures-lot-tm2.spec.ts`)
1. `lot-TM2-1-barriere.jpg` — la barrière, portique rouge, panneau de rythme.
2. `lot-TM2-2-pistons.jpg` — les pistons : deux voies, la troisième libre.
3. `lot-TM2-3-pont-levis.jpg` — le pont-levis.
4. `lot-TM2-4-accueil.jpg` — la tuile du jour : « Aujourd'hui : obstacles ».

## Vérifié / non vérifié
- Vérifié : tests `packages/sim` complets, `apps/web`, typecheck, `npm run consignes`, budgets (`budgets-controle.mjs`), e2e `obstacles.spec.ts`, captures refaites (voir la PR pour le détail du dernier passage).
- **Non vérifié** : rendu et sons sur un vrai téléphone ; CI de la PR (à lancer).
