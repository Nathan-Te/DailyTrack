# Lot TM1 (Track) — Les plaques spéciales (générateur v25)

Premier des trois lots de nouvelles mécaniques (plaques, obstacles animés, loopings et murs). Règle entière : `docs/regles/web/plaques-speciales-lot-tm1.md` (court renvoi dans `packages/sim/CLAUDE.md`).

## Pour les joueurs
- [Track] Nouvelles plaques : moteur coupé, sans direction, glissante, rebond. // New pads: engine off, no steering, slippery, bounce.

## À savoir d'abord (écarts avec le prompt)
- **Plusieurs plaques existaient déjà** (lots 8 et 58) : turbo, super turbo, moteur coupé, direction bloquée, freins coupés, régulateur, fragile, remise à zéro. Le lot **ajoute la glissante et le rebond**, rend la fin d'effet **verte** (elle était crème) et pose les anciennes plaques dans des figures neuves.
- **`SIM_VERSION` reste 14** (le prompt demandait une nouvelle version de la simulation). `replay.ts` refuse toute rediffusion d'une autre version : la monter invaliderait **toutes** les rediffusions passées, ce que le prompt interdit aussi. Les codes `Eg` / `Eb` ne sont lus par aucun circuit d'avant (règle du lot 48 et du lot 58). **`GENERATOR_VERSION` passe de 24 à 25.** À toi de trancher si tu voulais autre chose.
- Date de la v25 : un jour **sans résultat** prend la dernière version. Sur l'aperçu de la PR, tout jour après le 06/12/2026 (fin du registre) est en v25, p. ex. `?seed=2026-12-21` ; **en production, le premier jour v25 est celui que fixera « Mettre en production »**.

## Les plaques
| plaque | effet | fin | couleur |
|---|---|---|---|
| **glissante** `Eg` | adhérence latérale × 0,35, motricité et freinage × 0,55, même sur la route | plaque verte, point de passage, arrivée | bleu glace, zigzag |
| **rebond** `Eb` | un instant : la voiture monte à ≈ 2,1 m, 0,8 s de vol, ≈ 35 m franchis (quelle que soit la vitesse) | immédiate | jaune, deux arches |
| **fin d'effet** `E0` | éteint l'effet en cours (existait) | — | **vert** (avant : crème) |
| moteur coupé `C`, direction bloquée `Ed` | inchangés (la direction reste à 1,5 s : des circuits publiés l'utilisent) | — | — |
- **Durée, tranchée** : la glissante dure **jusqu'au point de passage ou à la plaque verte** (une zone qu'on voit commencer et finir, que le pilote d'auteur sait prévoir) ; pas de durée fixe (voir la fiche). Le rebond ne franchit **pas** un vide (grille de 32 m : il faudrait > 47 m/s) : il fait passer une marche ou une descente.
- **Lisibilité** : portique de la couleur de la plaque avec son nom, icône peinte sur la bande, annonce au centre (« Route glissante : lever le pied ! », « Rebond ! »), HUD « Glissante jusqu'au point de passage » ; sur la voiture : étincelles bleu pâle (glissante), fumée qui tousse (moteur coupé), éclat jaune et secousse (rebond) ; deux sons (`rebond`, `glisse`). Chaque figure commence par deux droites : jamais de plaque cachée après un virage ou un point de passage.
- Une ligne dans « Comment jouer » (`aide.point.but`, fr + en). Quatre figures aussi dans le catalogue (`figures.plaque*`).

## Les figures (une famille de blocs par circuit, au tour de chaque thème : `BLOCS_V25`)
`plaque-glissante` (Stade, Nuit, Ville, Col), `plaque-rebond` (7 thèmes), `plaque-moteur-descente` (moteur coupé jusqu'à la plaque verte, après une descente : Stade, Canyon, Rallye, Col, Campagne), `plaque-direction-saut` (direction bloquée sur la droite qui mène à un saut : Stade, Rallye, Canyon, Campagne, Nuit). Toutes validées par le pilote (chaque variante, deux sens, trois largeurs, aucune reprise) et par les règles d'équité (`fauteEffets` : rien de dangereux dans les 3 blocs après un rebond, pas de virage serré sous la glissante, effet toujours éteint avant l'arrivée). **Au plus une plaque spéciale par circuit** mesuré (le plafond de 3 est tenu par construction) ; certains jours aucune.

## Mesure du générateur (270 jours depuis le 01/03/2027, v24 contre v25)
| | v24 | v25 |
|---|---|---|
| circuits de secours / hors fenêtre 30–40 s | 0 / 0 | 0 / 0 |
| durée d'auteur moyenne | 38,0 s | 37,9 s |
| tentatives moyennes | 53,3 | 54,7 |
| circuits avec **une plaque** (anciennes et nouvelles) | 20 % | 29 % |
| circuits avec **une plaque nouvelle** (figures TM1) | 0 % | **13 %** (Canyon 29, Campagne 27, Col 27, Stade 9, Ville 9, Rallye et Nuit 0) |
| circuits sans aucune plaque | 80 % | 71 % |
| génération, moyenne / pire (ordinateur) | 251 ms / 1,0 s | 266 ms / 1,8 s |
| génération au profil téléphone ×4 (32 circuits) | 847 ms / 2,7 s | 812 ms / 3,0 s |
**Limite honnête : seuls 13 % des circuits reçoivent une plaque nouvelle.** Le budget de durée du générateur (30–40 s) refuse la plupart des tours qui exigent une figure de plus (mesuré : 1 tour sur 25 livre la glissante, 1 sur 31 le moteur coupé ; les familles du lot 58 sont aussi à 1 sur 10 à 1 sur 17). Corrigé en cours de lot : le rebond était refusé à chaque fois (0 sur 46) parce qu'il se déclarait « relief » alors qu'une marche d'un niveau ne fait pas le dénivelé exigé ; il passe à 13 sur 46. **Monter la présence est un réglage du générateur (durée des figures, tentatives exigées), à décider avec toi.**

## Vérifié / non vérifié
- Vérifié : tests de `packages/sim` (986, dont `plaques.test.ts`, `plaques25.test.ts`), `apps/web` (dont couleurs ΔE > 12), `apps/portail` ; golden des anciennes versions et rediffusions de référence inchangés, golden quotidien régénéré pour la v25 seule ; budgets (voir ci-dessous) ; `npm run consignes`, `fiches`, `traductions`, `tableau`.
- **Non vérifié** : un vrai téléphone (étincelles, fumée, sons) ; « tout est lisible sur les 10 thèmes » : contrôlé par les ΔE des couleurs et les figures sur 8 thèmes, pas à l'œil sur chacun ; un test de rebond par-dessus une barrière (la figure existe, pas de décor de barrière dédié).
- **Budget** : `track.salon` dépasse son plafond (42,05 contre 42 Ko : le Salon tire le même générateur) ; **relèvement 42 → 43 Ko proposé, à valider par toi** (`budgets.md`, ligne « Relèvements »). `track.jsCss` : 311,94 / 312 Ko (marge 58 o : tout nouveau code du premier chargement le dépasserait).
- Test de la PR : `apps/web/test/salonRobots.test.ts` — la session d'essai passe de 2 970 011 à 2 970 012 (sur l'ancienne, deux robots finissaient au même temps avec la v25 ; l'assertion de cinq temps différents ne change pas).

## Captures (`apps/web/e2e/captures-lot-tm1.spec.ts`, `CAPTURES=1`)
`img/lot-TM1-1-glissante.jpg` (le portique GLISSANTE devant), `lot-TM1-2-rebond.jpg` (la voiture en l'air, son ombre au sol), `lot-TM1-3-moteur-coupe.jpg` (le moteur coupé d'avant : pas de portique, inchangé), `lot-TM1-4-direction-bloquee.jpg` (portique « direction bloquée »).

## Pour tester (2 clics)
Sur l'aperçu de la PR : `/track/?scenario=plaques` (59 s : deux glissantes, rebond, moteur coupé avant une descente, direction bloquée avant un saut), puis `/track/?seed=2026-12-21`.
