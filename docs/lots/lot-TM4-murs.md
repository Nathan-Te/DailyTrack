# Lot TM4 (Track) — Les murs : le modèle de ruban passe en production

Règle et détail : [docs/regles/web/murs-lot-tm4.md](../regles/web/murs-lot-tm4.md) (section « Deux modèles de roulage » de `packages/sim/CLAUDE.md`). Lot Track, en parallèle de JM2. **Décision de Nathan : murs partout, loopings dans la campagne.**

## Pour les joueurs
rien

## Pour jouer en deux clics (aperçu de la PR)
`/track/?scenario=murs` : un circuit d'essai à plusieurs murs (droits, virages relevés, entre deux sauts). Prendre chaque mur vite, puis un trop lentement (sous ≈ 22 m/s la voiture glisse, décroche et retombe : une reprise). À l'arrivée, la ligne « Temps accepté par le serveur » dit que le serveur a rejoué la course.

## Ce qui est livré
- **Murs = blocs de la grille** (`WL`, `WR`, `L2/w`…) ; la voiture passe de la route au ruban et revient sans à-coup (< 0,12 m, < 0,6 m/s par pas) ; le mur tient dès 21 m/s tenus au pied (glisse et retombe à 20 et en dessous). **Retour de Nathan** : le premier modèle (bicyclette sans glisse) sortait le joueur de la conduite de Track ; le ruban roule désormais avec **les pneus, le dérapage et le moteur du jeu** (`substepShell` posé sur le ruban), et le même braquage tourne comme sur la route à 15 % près. **Second retour** (« trop glissante, légère ») : la pesanteur revient quand la voiture monte ou descend vite sur le mur, comme sur une paroi de cuve : le mur a du poids. **Troisième retour** (« encore plus lourd » ; « les murs laissent tomber la voiture ») : les bords d'un mur sont des rebords (le bord haut toujours, le bas tant que la voiture est collée : plus de chute en tenant le volant), la pesanteur revient dès 2 m/s de vitesse verticale, la caisse plonge et se lève (tangage), l'inertie de lacet est 15 % plus grande. **Le looping garde le modèle de l'essai** (l'appliquer casse trois mesures du prototype : à régler au lot de la campagne).
- **Serveur** : `apps/api/src/cdj.ts` installe le moteur et rejoue ; `POST /api/essai-murs` rejoue le circuit d'essai.
- **Pilote** : `volantRuban` fusionné à `autopilot.ts` ; l'essai et chaque figure sont finis sans reprise (`packages/sim/test/murs.test.ts`).
- **Figures** `mur-virage`, `mur-vide`, `mur-entre-sauts` (`figuresMurs.ts`), validées par le pilote, **hors du générateur**.
- **Rendu** : route couchée, vibreurs, parapets, caméra ≈ 51°, décor sans faute de pose sur 4 palettes, roues de la télémétrie dans le plan du mur (traces, fumée, néons).
- **Retrait** du circuit tiré d'une graine du prototype TM3 (`circuitDeGraine`) ; `?scenario=looping` reste.

## Le marqueur de modèle : le circuit lui-même
`SIM_VERSION` reste 14, la rediffusion est inchangée. (1) Elle ne contient que des commandes ; le serveur reconstruit le circuit depuis `trackId`. (2) Aucun circuit d'avant n'a de bloc de mur : jours figés, rediffusions et golden passés sont inchangés (bancs, `replay`, `ghost` : voir la CI). (3) Une nouvelle version invaliderait toutes les rediffusions. Contrepartie : dès qu'un jour à murs sera servi, changer la physique des murs montera la version. Le test « version de simulation » n'est donc pas modifié.

## Coût du rejeu (mesuré, Node)
| circuit | pas | temps | par pas |
|---|---|---|---|
| `essai-murs` (murs, modèle dynamique) | 4 746 | ≈ 18,8 ms | **3,96 µs** |
| circuit droit sans mur | 2 705 | ≈ 13,6 ms | 5,03 µs |
Un mur ne coûte pas plus qu'une route ; un circuit sans mur ne touche pas au moteur (`race.murs === null`).

## Premier chargement
`track.jsCss` : 316 539 o sur `main`, **318 101 o** après le lot (+1 562 o : notation des murs et prise sur la course). Le ruban, le rendu et les textes de l'essai sont à la demande. **Relèvement proposé 318 → 320 Ko** (`budgets.md`), à valider par Nathan ; refusé : ne pas fusionner, ou charger l'analyse du circuit à la demande.

## Captures (extraits de la séquence d'une entrée de mur, `docs/lots/img/`)
![1](img/lot-TM4-murs-02.png) ![2](img/lot-TM4-murs-05.png) ![3](img/lot-TM4-murs-08.png) ![4](img/lot-TM4-murs-11.png)

## Écarts et décisions pour Nathan
- **Pas de classement des murs** : la route d'essai rejoue sans rien stocker (un classement demande table, remise à zéro, effacement, mentions légales : lot du classement).
- « Mur pour contourner un vide » : mur long (4 ou 6 cellules) dont l'empreinte est du vide.
- Pas de plaque ni d'obstacle sur un mur ; `turbo`, `fx`, `cut` figés pendant un mur.
- Non vérifié : ressenti sur un vrai téléphone ; miniatures de circuits à murs (sans mur).
