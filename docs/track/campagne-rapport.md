# La campagne de Track : le choix des 50 circuits (lots TCG4 et TCG11)

> Produit par `npm run campagne:choisir -w @cdj/sim` (générateur v28, simulation v14). Registre : `packages/sim/src/campagne-track.json`. Règles : `docs/track/campagne-lot-tcg4.md`.

## La mesure
Difficulté = technicité des figures (`technicite.ts`) + 1,5 × figures exigeantes + 0,5 × freinages du pilote + 1 × coups de frein en l'air + 0,5 × virages serrés + 0,3 × blocs exposés à la chute + 0,3 × blocs glissants + 4 × crans d'adhérence + 1 par 10 s du pilote + 2 × obstacles + 2 × sections de mur + 1 × plaques + 3 × loopings.

## L'ordre des thèmes (16 graines par thème, au format de la coupe 5)

| thème | circuits | difficulté | technicité | figures exigeantes | freinages | pilote (s) |
|---|---|---|---|---|---|---|
| stade | 16 | 21.9 | 2.9 | 4.1 | 4.8 | 44.8 |
| campagne | 16 | 22.2 | 1.8 | 5.1 | 5.8 | 45.7 |
| rallye | 16 | 23.1 | 2.1 | 4.4 | 5.9 | 45.0 |
| ville | 8 | 24.1 | 1.6 | 5.0 | 6.9 | 43.7 |
| canyon | 15 | 25.0 | 2.5 | 4.5 | 5.5 | 43.7 |
| banquise | 16 | 26.4 | 2.3 | 4.1 | 6.5 | 46.3 |
| lagon | 14 | 26.9 | 2.6 | 4.8 | 5.6 | 45.9 |
| nuit | 15 | 27.1 | 3.1 | 4.7 | 4.4 | 45.9 |
| volcan | 15 | 27.8 | 2.7 | 4.8 | 5.3 | 44.9 |
| col | 16 | 28.0 | 3.2 | 3.2 | 5.5 | 45.3 |

Ordre retenu : stade → campagne → rallye → ville → canyon → banquise → lagon → nuit → volcan → col (du plus doux au plus dur).

## Les 50 circuits

| circuit | thème | pilote (s) | difficulté | exigée | mécaniques du circuit | posé | graine |
|---|---|---|---|---|---|---|---|
| 1-1 | stade | 33.4 | 12.1 |  | sauts 1 |  | 22 |
| 1-2 | stade | 31.1 | 15 | sauts | sauts 2 |  | 10019 |
| 1-3 | stade | 32.8 | 17.6 |  | sauts 1 |  | 17 |
| 1-4 | stade | 37.9 | 19.1 | techniques | sauts 1 |  | 20013 |
| 1-5 | stade | 37.6 | 21.4 | sauts | sauts 2 |  | 10013 |
| 2-1 | campagne | 36.7 | 17 | techniques | sauts 1 |  | 100016 |
| 2-2 | campagne | 36.5 | 18.9 | sauts | sauts 1 |  | 110001 |
| 2-3 | campagne | 36.9 | 19 |  | sauts 1 |  | 120001 |
| 2-4 | campagne | 40.3 | 19.5 | techniques |  |  | 100014 |
| 2-5 | campagne | 40.7 | 23.2 | sauts | sauts 2 |  | 110007 |
| 3-1 | rallye | 39.4 | 20 | plaques | sauts 2, plaques 1 |  | 200007 |
| 3-2 | rallye | 38.4 | 20.4 | sauts | sauts 2 |  | 210007 |
| 3-3 | rallye | 42.5 | 20.6 | plaques | sauts 1, plaques 2 |  | 200005 |
| 3-4 | rallye | 43.1 | 21.1 | techniques | sauts 1 |  | 220005 |
| 3-5 | rallye | 42.8 | 24.6 | plaques | sauts 1, plaques 2 |  | 200012 |
| 4-1 | ville | 40.6 | 21.6 | obstacles | obstacles 2 |  | 300020 |
| 4-2 | ville | 45.4 | 23 | plaques | plaques 2 |  | 310012 |
| 4-3 | ville | 44.8 | 24.5 | obstacles | obstacles 2 |  | 300006 |
| 4-4 | ville | 45.7 | 27.6 | techniques | plaques 1 |  | 320007 |
| 4-5 | ville | 45.0 | 30 | obstacles | obstacles 2 |  | 300017 |
| 5-1 | canyon | 44.7 | 24.4 | murs | sauts 2, murs 2 |  | 400013 |
| 5-2 | canyon | 50.0 | 25 | plaques | sauts 1, plaques 2 |  | 410016 |
| 5-3 | canyon | 47.5 | 25.3 | murs | sauts 1, murs 2 |  | 400005 |
| 5-4 | canyon | 50.1 | 28.1 | obstacles | sauts 1, plaques 1, obstacles 2 |  | 420001 |
| 5-5 | canyon | 49.6 | 28.4 | murs | sauts 2, plaques 1, murs 2 |  | 400015 |
| 6-1 | banquise | 54.1 | 25.5 | plaques | sauts 1, plaques 2 |  | 500013 |
| 6-2 | banquise | 48.8 | 27.5 | obstacles | sauts 1, obstacles 2, murs 1 |  | 510007 |
| 6-3 | banquise | 55.7 | 28.7 | murs | sauts 1, plaques 2, murs 2 |  | 520008 |
| 6-4 | banquise | 53.6 | 30.3 | techniques | sauts 1 |  | 530013 |
| 6-5 | banquise | 53.8 | 33.7 | sauts | sauts 2 |  | 540012 |
| 7-1 | lagon | 54.1 | 29.9 | murs | sauts 3, murs 2 |  | 600016 |
| 7-2 | lagon | 55.4 | 30.2 | sauts | sauts 2 |  | 610018 |
| 7-3 | lagon | 55.7 | 32 | obstacles | sauts 1, obstacles 2 |  | 620018 |
| 7-4 | lagon | 59.1 | 33.8 | plaques | sauts 2, plaques 2 |  | 630008 |
| 7-5 | lagon | 54.7 | 36.6 | murs | sauts 1, plaques 2, murs 2 |  | 600001 |
| 8-1 | nuit | 61.1 | 33.7 |  | sauts 1, plaques 3, boucles 1 | main | 700016 |
| 8-2 | nuit | 62.9 | 34.2 | murs | sauts 2, plaques 1, murs 2 |  | 710004 |
| 8-3 | nuit | 63.0 | 35.2 | obstacles | sauts 2, plaques 1, obstacles 2 |  | 720016 |
| 8-4 | nuit | 60.3 | 37.9 | techniques | sauts 2, plaques 1 |  | 730006 |
| 8-5 | nuit | 64.0 | 38.2 |  | sauts 1, plaques 2, boucles 1 | main | 700008 |
| 9-1 | volcan | 64.9 | 34.6 | plaques | sauts 1, plaques 2 |  | 800020 |
| 9-2 | volcan | 61.9 | 37.5 | obstacles | sauts 2, obstacles 2 |  | 810006 |
| 9-3 | volcan | 68.8 | 39 |  | sauts 2, boucles 1 | main | 820001 |
| 9-4 | volcan | 61.8 | 41.4 | murs | sauts 3, murs 2 |  | 830012 |
| 9-5 | volcan | 67.3 | 47.8 | sauts | sauts 2 |  | 840010 |
| 10-1 | col | 58.3 | 37.8 | murs | murs 2 |  | 900011 |
| 10-2 | col | 72.1 | 39.8 |  | sauts 1, boucles 1 | main | 910020 |
| 10-3 | col | 67.9 | 41.7 | techniques | sauts 2 |  | 920011 |
| 10-4 | col | 73.8 | 46.6 | obstacles | sauts 1, obstacles 2 |  | 930003 |
| 10-5 | col | 82.3 | 52.4 |  | plaques 1, boucles 2 | main | 910015 |

Les seuils des médailles sont les temps des fantômes : `campagne-fantomes-rapport.md`.

Durée de l'outil : 701 s.
