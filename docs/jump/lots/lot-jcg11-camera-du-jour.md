# Lot JCG11 (Jump) — une caméra qui anticipe aussi dans le niveau du jour

Règle : `apps/jump/CLAUDE.md`, « Caméra du niveau du jour (lot JCG11) » ; fiche : `docs/jump/camera-jour-lot-jcg11.md`.

> **Dépendance** : la PR #429 (JCG10) n'est pas fusionnée (brouillon, conflit sur `docs/tableau.md`). Je ne peux pas la fusionner : **la branche de JCG10 est fusionnée dans celle-ci** (commit de fusion `7b89a22`, seul conflit : `docs/tableau.md`, régénéré). La PR montre donc aussi le diff de JCG10 tant que #429 n'est pas fusionnée ; fusionner #429 d'abord.

## Ce qui change
- **`VueGeometrie`** (`packages/jump-sim/src/vueGeometrie.ts`) : en l'air seulement, toutes les 4 pas, on rejoue le personnage sur **1,5 s** avec la vraie physique (continuer, grimper de mur en mur, lâcher la direction), on note le plus haut, le plus bas et la fin du saut ; le cadre commun (`vueCadre.ts`, extrait de la campagne sans le changer) élargit l'image seulement si cela sort de l'image normale (jusqu'à ×2,5, en douceur). Entrées : grille + état de la partie. **Aucune lecture de la preuve** : `test/vueGeometrie.test.ts` (les imports et le texte de `vueGeometrie.ts` / `vueCadre.ts` ne touchent ni rediffusion, ni jour figé, ni générateur) ; son type n'accepte que grille, état et réglages. Pas de test qui lise `main.ts` : il ferait entrer ce test dans le calcul « moins d'une minute » des PR de Jump (`ciZones.test.ts`, déjà à 65 s sur 65).
- Présentation seule : simulation, rediffusions, golden et jours figés inchangés. 0,23 ms par estimation. `?debug` : `__jump.geometrie(false)` rend l'ancienne caméra.
- **La campagne garde le trajet de la preuve** (JCG10) : il connaît l'intention, la grille non.
- Outils (hors CI) : `npm run jour:aveugles` et `jour:commandes` (`-w @cdj/jump-sim`).

## Mesure : 400 niveaux du jour par thème, avant → après
Saut à l'aveugle = l'arrivée n'est pas dans l'image (marge 0,5 tuile), vue à l'instant indiqué après le décollage.

| thème | au décollage | 0,25 s | 0,5 s |
|---|---|---|---|
| forêt | 1186 → 818 | 960 → 172 | 631 → **9** |
| usine | 858 → 658 | 708 → 109 | 534 → **10** |
| glace | 1196 → 931 | 1020 → 202 | 751 → **21** |
| nuit | 903 → 599 | 709 → 120 | 455 → **16** |
| néon | 872 → 639 | 704 → 110 | 488 → **12** |
| désert | 924 → 711 | 722 → 116 | 527 → **19** |

**La cible « zéro » n'est pas atteinte** (au décollage, 83 à 93 % des niveaux gardent un saut ; à 0,25 s, 25 à 42 % ; à 0,5 s, 2 à 5 %). Pourquoi : sans la preuve, la caméra ne sait pas **où le joueur veut aller** avant qu'il saute. Au sol elle ne bouge pas (on ne devine pas une décision) : le saut volontaire vers une arrivée lointaine est cadré dès que le personnage est parti, pas avant. Reste à 0,25 s : surtout les très grandes chutes (≥ 15 tuiles) où le retard du suivi (8/s) laisse l'arrivée à moins de 3 tuiles du bord, et quelques arrivées proches. À 0,5 s : ce qui reste est le même genre de cas. La campagne, elle, reste à zéro au décollage (trajet de la preuve).

## Confort (part du temps où l'image est élargie ; max ×2,49)
| thème | > ×1,2 | > ×1,5 | > ×2 |
|---|---|---|---|
| forêt | 34 % | 13 % | 1,9 % |
| usine | 28 % | 9,7 % | 1,3 % |
| glace | 31 % | 9,8 % | 1,4 % |
| nuit | 27 % | 8,7 % | 1,2 % |
| néon | 26 % | 8,6 % | 1,2 % |
| désert | 28 % | 8,9 % | 1,3 % |

Avec le trajet de la preuve (12 niveaux) : 15 à 26 % au-delà de ×1,2. La caméra de la grille élargit donc **un peu plus** (+9 points), surtout pour couvrir les montées que le joueur peut tenter. Adoucie par un rythme d'estimation de 30 Hz, un seuil de décalage (2,5 tuiles) qui évite de bouger l'image sur les sauts ordinaires, et le retour lent d'avant (`zoomRetour`). **À valider sur téléphone** : si trop, l'option est de raccourcir l'horizon à 1 s (moins de zoom, plus de sauts à 0,25 s).

## Captures (844 × 390, 0,25 s après le décollage d'un ancien saut à l'aveugle ; `docs/jump/lots/img/`)
| cas | avant | après |
|---|---|---|
| chute, forêt (05/01/2027) | `jcg11-chute-foret-avant.png` | `jcg11-chute-foret-apres.png` |
| chute, glace (07/01/2027) | `jcg11-chute-glace-avant.png` | `jcg11-chute-glace-apres.png` |
| montée, usine (09/01/2027) | `jcg11-montee-usine-avant.png` | `jcg11-montee-usine-apres.png` |
Faites avec `captures-lot-jcg11.spec.ts` (outil, `CAPTURES=1`). La forêt montre l'effet (zoom ×1,34 : le sol et le puits en dessous) ; sur la glace et l'usine l'image se décale surtout de quelques tuiles (zoom ×1,03 et ×1,00) : l'arrivée est dans l'image, l'élargissement vient plus tard dans le saut.

## Budget
`jump.jsCss` : 413 577 o pour 414 Ko (avant : 412 647 ; **marge 423 o**, + 930 o). Aucun relèvement, mais la marge est mince : le prochain lot de Jump devra retirer ailleurs ou demander un relèvement (+4 Ko suffit).

## Scénario pour Nathan
Sur l'aperçu de la PR : `/jump/`, niveau du jour, puis `/jump/?seed=2027-01-05&theme=foret` et `/jump/?seed=2027-01-07&theme=glace` (aperçu seulement) : laissez-vous tomber dans les grands puits, on voit où l'on retombe.

## Pour les joueurs
- [Jump] La caméra montre où vous allez retomber pendant les grandes chutes et les grandes montées. // The camera now shows where you'll land during big falls and climbs.
