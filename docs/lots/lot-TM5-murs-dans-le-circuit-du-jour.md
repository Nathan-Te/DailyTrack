# Lot TM5 (Track) — les murs dans le circuit du jour

Les murs sont la **cinquième mécanique du tirage du jour** (générateur v27 ; la v26 reste identique au bit près, comparée sur 270 jours ; `SIM_VERSION` reste 14). Règle : `docs/regles/web/murs-lot-tm4.md`.

## Ce qui change
- **Figures** : virage relevé en mur, mur pour contourner un vide, mur entre deux sauts. Au moins deux moments de mur les jours « murs » ; un mur de temps en temps sinon.
- **Vitesse** : panneau bleu « 80 » (50 en mph) avant chaque mur. Pas d'indication au HUD.
- **Jeu** : « Aujourd'hui : murs », piliers sous la route couchée, miniatures (mur en bleu), Salon et robots. Le ruban reste chargé à la demande.

## Mesure : 270 jours depuis le 01/03/2027
| mécanique du jour | jours avec ses 2 moments |
|---|---|
| plaques | 51/54 (94 %) |
| obstacles | **46/53 (87 %)** — v26 : 81 % |
| grands sauts | 49/54 (91 %) |
| techniques | 52/55 (95 %) |
| murs | 54/54 (100 %) |

- Circuits avec au moins un mur : 68/270 (25 %) ; hors jours « murs » : 14/216 (6 %).
- Durée d'auteur : 41,1 s en moyenne (32 à 44). Génération : 488 ms en moyenne, 5,9 s au pire (v26 : 474 ms, 3,3 s), sur la machine de l'agent.

## Pour tester (aperçu de la PR)
- Jour « murs » : `/track/?seed=2027-03-09` (rallye)
- Autres dates : `/track/?seed=2027-03-22` (murs, de nuit) · `/track/?seed=2027-03-11` (techniques, sans mur)
- Salon d'essai à murs : `/track/?mode=salon&api=demo&debug&salonAt=1804594800000`

![Le panneau avant un mur](lot-TM5/panneau.png)
![Sur le mur](lot-TM5/mur.png)
![Miniature 3D et tracé 2D](lot-TM5/miniatures.png)

## Décisions pour Nathan
1. **Obstacles à 87 %** (cible 90 %). Au Stade, à la Nuit et au Rallye, deux obstacles et les figures obligatoires du thème dépassent 44 s. Deux leviers : laisser ces jours monter à 46 s, ou retirer le saut et la paroi obligatoires du Stade et de la Nuit ces jours-là (91 % mesuré, mais leur identité s'y perd).
2. **Un jour « murs » n'exige plus de portion rapide** (pointe à 55 m/s) : avec l'exigence, 68 % de ces jours avaient leurs murs. Deux tests le disent maintenant.
3. **Budgets à valider** (`budgets.md`) : `track.miniatures` 46 → 54 Ko (51 062 o), `track.salon` 48 → 56 Ko (53 288 o) : les fils de travail portent le moteur des murs. `track.jsCss` 318 487 o sous les 320 Ko acceptés ; `track.horsThree` 170 899 o pour 171 Ko (101 o de marge).
4. **Jours à obstacles et à grands sauts allégés** en v27 (une technique de moins, pas de favorite du thème) : ils changent par rapport à la v26.
5. Au passage v26 → v27, la même mécanique peut tomber deux jours de suite, une fois.

## Tests modifiés (à relire)
- Jours « murs » exemptés des exigences de portion rapide et de pointe à 62,4 m/s (`generator.test.ts`, `nouveauxThemes.test.ts`) ; règle de bas-côté du freinage : les murs sont sautés.
- Col alpin : échantillon de 8 à 16 circuits, mêmes proportions (sur 80 jours au Col, v26 → v27 : section au-dessus du vide 68 % → 74 %, grosse descente 70 % → 49 %, toujours au-dessus du tiers exigé).
- Golden du jour et banc de réponses de Track régénérés pour la v27.

## Non vérifié
Ressenti et lisibilité sur un vrai téléphone ; la distance de lecture du panneau en course ; les dix thèmes un par un (vus : rallye, banquise, nuit, volcan, lagon). Les robots les plus prudents tombent encore sur certains circuits, aux sauts (observé sur quatre essais), pas sur les murs.

## Pour les joueurs
- [Track] Les murs arrivent dans le circuit du jour : certains jours, on roule à la verticale. // Walls arrive in the daily track: some days, you drive sideways up the wall.
