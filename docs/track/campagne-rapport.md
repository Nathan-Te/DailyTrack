# La campagne de Track : le choix des 40 circuits (lot TCG4)

> Produit par `npm run campagne:choisir -w @cdj/sim` (générateur v23, simulation v14). Registre : `packages/sim/src/campagne-track.json`. Règles : `docs/track/campagne-lot-tcg4.md`.

## La mesure
Difficulté = technicité des figures (`technicite.ts`) + 1,5 × figures exigeantes (technique, saut, cuve, combinaison, blocs à effet, grammaire) + 0,5 × freinages du pilote + 1 × coups de frein en l'air + 0,5 × virages serrés + 0,3 × blocs exposés à la chute (sans rebords, vide, mur sans fond) + 0,3 × blocs glissants (glace) + 4 × crans d'adhérence que le pilote a dû baisser + 1 par 10 s du pilote.

## L'ordre des thèmes (40 graines par thème, au format de la coupe 4)

| thème | circuits | difficulté | technicité | figures exigeantes | freinages | pilote (s) |
|---|---|---|---|---|---|---|
| campagne | 40 | 22.3 | 3.0 | 5.0 | 5.1 | 44.1 |
| stade | 40 | 22.8 | 3.3 | 4.3 | 4.3 | 43.4 |
| rallye | 40 | 23.4 | 3.1 | 4.7 | 4.9 | 45.6 |
| nuit | 40 | 23.9 | 2.8 | 4.8 | 4.0 | 45.7 |
| ville | 40 | 24.5 | 2.6 | 5.1 | 6.7 | 44.6 |
| banquise | 40 | 25.6 | 3.5 | 4.5 | 6.0 | 45.0 |
| canyon | 40 | 26.4 | 3.9 | 5.1 | 4.1 | 43.7 |
| col | 40 | 28.3 | 3.5 | 3.6 | 5.5 | 44.5 |

Ordre retenu : campagne → stade → rallye → nuit → ville → banquise → canyon → col (du plus doux au plus dur).

## Les 40 circuits (48 graines par coupe ; cinq pris à des quantiles de difficulté qui montent)

| circuit | thème | échelle | pilote (s) | Diamant (s) | technicité | figures | difficulté | graine |
|---|---|---|---|---|---|---|---|---|
| 1-1 | campagne | 0.8 | 31.8 | 29.3 | 0 | 4 | 11.2 | 15 |
| 1-2 | campagne | 0.8 | 32.3 | 29.8 | 0 | 4 | 13.2 | 10 |
| 1-3 | campagne | 0.8 | 33.8 | 31.1 | 1 | 5 | 15.2 | 45 |
| 1-4 | campagne | 0.8 | 33.9 | 31.2 | 2 | 5 | 15.7 | 9 |
| 1-5 | campagne | 0.8 | 33.4 | 30.7 | 1 | 5 | 16.6 | 38 |
| 2-1 | stade | 0.95 | 37.1 | 34.1 | 0 | 6 | 15.3 | 100015 |
| 2-2 | stade | 0.95 | 37.5 | 34.5 | 1 | 5 | 17.3 | 100000 |
| 2-3 | stade | 0.95 | 35.5 | 32.7 | 3 | 5 | 19.1 | 100018 |
| 2-4 | stade | 0.95 | 34.5 | 31.7 | 4 | 5 | 20.4 | 100037 |
| 2-5 | stade | 0.95 | 37.8 | 34.8 | 5 | 5 | 24.8 | 100007 |
| 3-1 | rallye | 1.1 | 42.7 | 39.3 | 1 | 6 | 18.4 | 200027 |
| 3-2 | rallye | 1.1 | 42.4 | 39.0 | 2 | 6 | 20.5 | 200028 |
| 3-3 | rallye | 1.1 | 42.0 | 38.6 | 3 | 6 | 21.3 | 200003 |
| 3-4 | rallye | 1.1 | 42.9 | 39.5 | 3 | 6 | 22.9 | 200019 |
| 3-5 | rallye | 1.1 | 40.7 | 37.4 | 5 | 6 | 24.7 | 200012 |
| 4-1 | nuit | 1.25 | 46.9 | 43.1 | 2 | 6 | 20.8 | 300023 |
| 4-2 | nuit | 1.25 | 45.6 | 41.9 | 4 | 6 | 23.5 | 300015 |
| 4-3 | nuit | 1.25 | 46.5 | 42.8 | 4 | 6 | 24.9 | 300000 |
| 4-4 | nuit | 1.25 | 42.5 | 39.1 | 4 | 6 | 25.8 | 300027 |
| 4-5 | nuit | 1.25 | 47.9 | 44.1 | 5 | 6 | 29.2 | 300003 |
| 5-1 | ville | 1.4 | 49.8 | 45.9 | 1 | 7 | 24.8 | 400003 |
| 5-2 | ville | 1.4 | 51.3 | 47.2 | 3 | 7 | 26.9 | 400037 |
| 5-3 | ville | 1.4 | 52.1 | 47.9 | 3 | 7 | 28 | 400042 |
| 5-4 | ville | 1.4 | 50.6 | 46.5 | 4 | 8 | 29.4 | 400012 |
| 5-5 | ville | 1.4 | 52.1 | 48.0 | 3 | 7 | 32 | 400032 |
| 6-1 | banquise | 1.55 | 55.1 | 50.6 | 3 | 8 | 28.5 | 500019 |
| 6-2 | banquise | 1.55 | 53.8 | 49.5 | 3 | 8 | 29.7 | 500021 |
| 6-3 | banquise | 1.55 | 55.1 | 50.7 | 5 | 8 | 30.6 | 500001 |
| 6-4 | banquise | 1.55 | 52.2 | 48.0 | 3 | 8 | 31.6 | 500016 |
| 6-5 | banquise | 1.55 | 57.5 | 52.9 | 5 | 8 | 34.8 | 500020 |
| 7-1 | canyon | 1.7 | 54.2 | 49.9 | 4 | 9 | 33.3 | 600021 |
| 7-2 | canyon | 1.7 | 59.4 | 54.6 | 3 | 9 | 34.7 | 600032 |
| 7-3 | canyon | 1.7 | 56.8 | 52.3 | 5 | 9 | 35.6 | 600011 |
| 7-4 | canyon | 1.7 | 57.5 | 52.9 | 6 | 9 | 36.8 | 600047 |
| 7-5 | canyon | 1.7 | 62.4 | 57.4 | 6 | 9 | 39.8 | 600035 |
| 8-1 | col | 1.85 | 59.4 | 54.7 | 4 | 9 | 34 | 700022 |
| 8-2 | col | 1.85 | 65.2 | 60.0 | 4 | 9 | 37.2 | 700031 |
| 8-3 | col | 1.85 | 66.3 | 61.0 | 4 | 9 | 39.9 | 700011 |
| 8-4 | col | 1.85 | 64.8 | 59.6 | 2 | 9 | 43.5 | 700030 |
| 8-5 | col | 1.85 | 64.7 | 59.5 | 5 | 9 | 52.8 | 700017 |

Durée de l'outil : 214 s.
