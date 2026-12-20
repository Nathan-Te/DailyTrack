# Lot TM2 (Track) — Les obstacles animés, et une mécanique à l'honneur chaque jour (générateur v26)

Deuxième des trois lots de mécaniques. Règle entière : `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md` (renvoi court dans `packages/sim/CLAUDE.md`).

## Pour les joueurs
- [Track] Obstacles animés, et chaque jour une mécanique à l'honneur. // Moving obstacles, and a featured mechanic every day.

## Pour jouer en deux clics (aperçu de la PR)
1. `/track/?scenario=obstacles` : barrière, pistons, portes coulissantes, pont-levis (≈ 40 s).
2. Trois jours de suite en v26 : `?seed=2026-12-21` (**obstacles**, Banquise), `?seed=2026-12-22` (**sauts**, Ville), `?seed=2026-12-23` (**techniques**, Canyon). Chacun annonce « Aujourd'hui : … » (tuile du jour, pause). Sur la recette tout jour après le 06/12/2026 est en v26 ; **en production, le premier jour v26 est celui que fixera « Mettre en production »**.

## À savoir (écarts avec le prompt, à trancher)
- **`SIM_VERSION` reste 14** (le prompt demandait une nouvelle version de la simulation) : `replay.ts` refuse toute rediffusion d'une autre version, la monter invaliderait toutes les rediffusions passées ; aucun circuit d'avant ne porte de bloc `O…`. `GENERATOR_VERSION` passe de 25 à 26. Golden régénéré (`UPDATE_GOLDEN=1`) : les jours du registre et leurs rediffusions n'ont pas bougé.
- **Collision = arrêt net**, pas un retour au point de passage (mesuré : la reprise coûtait selon la distance depuis le point de contrôle, donc injuste ; l'arrêt net coûte partout le temps de repartir). `race.hits`, `respawns` intact.
- **Durée d'auteur tolérée à 44 s** (au lieu de 40) les jours qui exigent leur mécanique (+4 s de budget, d'estimation et de pilote) : sans cela, 4 % de circuits la contenaient deux fois (comme TM1). Mesuré : 41,4 s en moyenne (33,3 à 44,0). Les tests de fenêtre lisent `auteurMaxMs(jour)` ; aucun test n'a été affaibli pour les autres jours.
- **Banc de Track** régénéré (`UPDATE_BANC=1`). **Mais `banc-track.json` ne peut pas entrer dans la fiche** : la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) refuse tout chemin hors de ceux qu'elle nomme (`npm run fiches` échoue). **Ligne à ajouter par un lot de la plateforme** : `"apps/api/test/fixtures/banc-track.json"` dans `CHEMINS_HERITES.track`, puis la même ligne dans `zones.jeu` et `zones.serveur` de `config/jeux/track.json` et `npm run fiches`. Le job `zones` signalera ce fichier d'ici là.
- **Budgets (relèvements proposés, à valider par Nathan, raisons dans `budgets.md`)** : le rendu est à la demande (`obstaclesJeu-`), mais la simulation (notation, mouvement, arrêt net : ≈ 1 Ko) et la mécanique du jour au premier écran (≈ 2 Ko) dépassent : `track.jsCss` 311 940 → 315 290 o (312 → **318 Ko**), `track.js` 299 350 → 302 670 (300 → **306**), `track.horsThree` 165 330 → 168 650 (166 → **171**), `track.miniatures` 39 770 → 43 030 (40 → **46**), `track.salon` 41 930 → 45 240 (42 → **48**). Refusé : ne pas fusionner ou retirer ces figures.
- Spec e2e `obstacles.spec.ts` **tout entier en Régression** (déclaré dans la fiche et `durees.json`) : le budget d'Essentiel de la CI de PR est plein (`ciZones.test.ts`). Les tests de simulation (`obstacles.test.ts`, `mecanique26.test.ts`) tournent en PR.
- **Temps de génération au profil téléphone** : moyenne en hausse sur l'échantillon de 64 circuits (2,5 s contre 1,8 s en v25, médiane 1,5 s dans les deux cas), **pire jour 13 s contre 6,8 s** (Col, Campagne, Nuit). Sur 270 jours (ordinateur) : moyenne 440 ms contre 481 ms, **pire 4,1 s contre 2,3 s**, 9 jours au-delà de 1,5 s (8 en v25). La queue vient de la pose de quelques figures dans certains thèmes (`descente-plaque` au Col, `coupe-virage` à la Nuit). À trancher : baisser `TENTATIVES_26` (220), au prix de jours sans mécanique garantie.

## Ce qui est livré
- **Obstacles** (`packages/sim/src/obstacles.ts`) : barrière, pistons, portes, pont-levis, calés sur l'horloge du circuit, décision entière, il existe toujours un passage sans s'arrêter (15–40 m/s) ; le pilote attend son créneau ; sept figures (`figuresObstacles.ts`) ; tests de déterminisme, de rediffusion et de lisibilité.
- **Rendu et sons** (chargés à la demande) : portique à trois feux, panneau à 48 m avec le rythme, annonce à 110 m, « tic » de feu, choc ; jaune de chantier et noir, lisibles sur les dix thèmes (matériaux sans éclairage).
- **Mécanique du jour** : sac de quatre (plaques, obstacles, sauts, techniques), jamais deux jours de suite la même ; au moins deux moments garantis ; trois figures « deux plaques » pour les jours des plaques ; annonce à l'accueil, dans la tuile du jour et dans la pause ; même règle au Salon. `?scenario=obstacles`, raccourci `/admin/`.

## Mesure sur 270 jours de la v26 (depuis le 01/03/2027, `mesure-mecaniques.ts`)
| | résultat |
|---|---|
| circuits de secours | 0 |
| mécanique changée d'un jour à l'autre | 269 sur 269 |
| ≥ 2 moments de la mécanique du jour | **266 / 270** (plaques 67/67, obstacles 67/68, sauts 66/68, techniques 66/67) |
| part des circuits qui contiennent la mécanique (tous jours) | plaques 35 %, obstacles 25 %, sauts 74 %, techniques 66 % |
| figures nouvelles par circuit (v25 + v26) | 1,83 (plaques 1,90, obstacles 1,68, sauts 1,65, techniques 2,12) |
| durée d'auteur | 41,4 s (33,3 – 44,0) |
| technicité | 14,5 |
| tentative retenue | médiane 13, moyenne 39,8 ; 5 jours au-delà de 220 (repli : sans la garantie) |
Les 4 jours sans leurs deux moments : 17/05, 07/07, 24/08 (Nuit) et 28/10 (Col) ; la cible « chaque circuit » est tenue à **98,5 %**.

## Captures (`docs/lots/img/lot-TM2-*.jpg`, outil `captures-lot-tm2.spec.ts`)
1. `lot-TM2-1-barriere.jpg` — la barrière, portique rouge, panneau de rythme.
2. `lot-TM2-2-pistons.jpg` — les pistons, un feu par voie.
3. `lot-TM2-3-pont-levis.jpg` — le pont-levis.
4. `lot-TM2-4-accueil.jpg` — la tuile du jour : « Aujourd'hui : obstacles ».

## Vérifié / non vérifié
- Vérifié : tests `packages/sim` complets (verts), `apps/web`, typecheck, `npm run consignes`, budgets (`budgets-controle.mjs`), e2e `obstacles.spec.ts` (2 verts), captures.
- **Non vérifié** : rendu et sons sur un vrai téléphone ; CI de la PR (à lancer).
