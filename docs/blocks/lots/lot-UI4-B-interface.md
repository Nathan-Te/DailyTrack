# Lot UI4-B (plateforme) — Blocks : la nouvelle interface, et le kit prêt pour les jeux suivants

**Aperçu** : le lien est posé en commentaire par la CI sur la PR ; ajoute `blocks/?debug` à la fin.
**Essai en deux clics** : ouvrir `…/blocks/?debug&scenario=blocage`, toucher « Jouer » : l'arrivée tout de suite. Puis `…/blocks/?debug&scenario=combo` pour les combos, la pause, les réglages, le classement. Refaire au téléphone, et dans l'autre ambiance (bouton lune ou soleil du portail).

## Livré
- **Kit** : variante douce activée par le jeu (`data-dj-doux`, `jeu-doux.css`, option `doux`) ; accueil, « Comment jouer », réglages, commandes, pause, arrivée, classement, messages.
- **Blocks** : jetons (action `#2A6FB0`, Rubik Mono One aux titres et chiffres), ambiances claire et nuit.
- **Partie** : une plaque sombre (score, combo, deux points), boutons groupés, annonce compacte, plateau clair sans cases.
- **Arrivée** : grille finale en vue, médaille et score d'abord, « Encore n points pour le Bronze », étiquettes, « Rejouer » seule action forte, un toucher passe l'animation.
- **Ménage** : `blocks.css` supprimé ; `apps/blocks/test/habillage.test.ts` empêche son retour.
- **Les six autres jeux du kit** : leurs feuilles construites sont identiques à l'octet près à celles d'avant (cibles 11/11, rush 12/12, gravity 13/13, pinball 13/13, vertige 11/11, pile poil 13/13). Leur premier chargement ne bouge que de quelques octets (`rush.jsCss` : 45 954 o pour 46 000) ; seul leur morceau de partie, à la demande, grossit d'environ 0,2 Ko.

## Taille de la grille (côté d'une case, en pixels, zone utile)
| écran | avant | après |
|---|---|---|
| 360 × 640 | 42 | 43 |
| 375 × 553 | 35 | 38 |
| 390 × 844 | 46 | 47 |
| 430 × 932 | 51 | 52 |
| 667 × 375 (couché) | 35 | 40 |
| 844 × 390 (couché) | 37 | 46 |
| 768 × 1024 | 80 | 84 |
| 1366 × 768 | 75 | 81 |
| 1920 × 1080 | 106 | 120 |

Au téléphone debout le gain est petit (la largeur limite) ; il est net couché et sur petit écran.

## Écarts avec la référence
- Le plateau et les pièces sont ceux d'aujourd'hui (le style « jouets » des captures vient de `?debug`, il reste éteint en production) ; `jouets.ts` n'est pas touché, son plateau n'est plus appelé.
- Les mots « Score » et « Tes pièces » disparaissent de la scène (le score reste lu par les lecteurs d'écran).
- Le bouton pause est dessiné (deux barres) au lieu du texte « II ».
- Au PC, l'arrivée prend le côté droit ; au téléphone debout, le bas.

## Ce qui a changé de place
La plaque du score passe au-dessus de la grille (colonne de gauche sur un téléphone couché) ; les boutons passent en haut à gauche sur un écran large ; l'annonce passe sous la grille.

## Poids
| ligne | avant | après | plafond |
|---|---|---|---|
| `blocks.jsCss` | 45 862 o | 46 738 o | 47 000 (inchangé) |
| `blocks.demande` | 71 865 o | 75 485 o | **76 000** (relevé de 72 000, accepté par Nathan pendant le lot) |

## Tests modifiés, et pourquoi
- `miseEnPage.test.ts`, `disposition.spec.ts` : nouvelles dispositions (la plaque n'est plus à gauche de la grille ; la grille n'est jamais plus petite qu'avant).
- `symboles.test.ts` : la place de l'annonce passe de 60 à 44 px ; l'assertion « la grille garde 75 % avec la bande » est retirée (il n'y a plus de bande), remplacée par la grille jamais plus petite qu'avant.
- `bot-themes.spec.ts` : les seuils se lisent dans l'échelle douce, avec leurs séparateurs de milliers.
- `packages/ui/test/doux.test.ts` : Blocks dans les jeux actifs, import de `@cdj/kit/jeu-doux` admis.
- Neufs : `habillage.test.ts`, `packages/kit/test/doux.test.ts`, `e2e/varianteDouce.ts` (axe sur chaque écran dans les deux ambiances ; importé par le spec de fumée `partie.spec.ts`, donc lancé à chaque PR de Blocks).
- `durees.json` : `partie` 20 → 17 s et `classement` 30 → 8 s, mesurées. La marge de la CI de PR large était de 4 s : un spec de plus ne tenait pas.

## Ce qui reste faible
- Rien n'a été essayé sur un vrai iPhone, ni dans Firefox ou Safari ; le plaisir de l'arrivée se juge à la main.
- L'ambiance nuit et les six thèmes n'ont pas tous été regardés à l'œil : axe et les tests de décor les couvrent.
- L'écran « Commandes » et la fenêtre « Un bug ? Une idée ? » ne sont ni capturés ni passés à axe : ils héritent du style des fenêtres, sans vérification propre.
- « Plus de place ! » garde ses cases en pointillés qui clignotent dans la grille.
- `blocks.jsCss` a 260 o de marge. Pour y tenir après la fusion d'UI4-T, Blocks charge ses seuls jetons doux (`douxJetons.blocks.css`) et non ceux de tous les jeux. `rush.jsCss` en a 46, et le job « Kit de bout en bout » (deux jeux générés en plus) en mange presque autant : le prochain ajout au code commun du kit devra d'abord libérer de la place.

## Activer Gravity, Pinball et les autres
Les gestes sont dans `docs/plateforme/variante-douce.md`, « Un jeu du kit ». Les écrans sont prêts ; il reste par jeu : ses jetons, les quatre phrases « Encore… », sa partie (scène et plaques), et **son budget** (environ 1,3 Ko au premier chargement, 3,3 Ko à la demande).

## Pour les joueurs
- [Blocks] Blocks prend la nouvelle interface, avec une grille plus grande au téléphone. // Blocks gets the new look, with a bigger grid on phones.

## Captures (`ui4-b/`, avant dans `ui4-b/avant/`)
| écran | avant (PC, téléphone) | après, PC clair et nuit | après, téléphone clair et nuit |
|---|---|---|---|
| accueil | [PC](ui4-b/avant/accueil-pc-claire.jpg) · [tél.](ui4-b/avant/accueil-tel-claire.jpg) | [clair](ui4-b/accueil-pc-claire.jpg) · [nuit](ui4-b/accueil-pc-nuit.jpg) | [clair](ui4-b/accueil-tel-claire.jpg) · [nuit](ui4-b/accueil-tel-nuit.jpg) |
| aide | [PC](ui4-b/avant/aide-pc-claire.jpg) · [tél.](ui4-b/avant/aide-tel-claire.jpg) | [clair](ui4-b/aide-pc-claire.jpg) · [nuit](ui4-b/aide-pc-nuit.jpg) | [clair](ui4-b/aide-tel-claire.jpg) · [nuit](ui4-b/aide-tel-nuit.jpg) |
| reglages | [PC](ui4-b/avant/reglages-pc-claire.jpg) · [tél.](ui4-b/avant/reglages-tel-claire.jpg) | [clair](ui4-b/reglages-pc-claire.jpg) · [nuit](ui4-b/reglages-pc-nuit.jpg) | [clair](ui4-b/reglages-tel-claire.jpg) · [nuit](ui4-b/reglages-tel-nuit.jpg) |
| partie | [PC](ui4-b/avant/partie-pc-claire.jpg) · [tél.](ui4-b/avant/partie-tel-claire.jpg) | [clair](ui4-b/partie-pc-claire.jpg) · [nuit](ui4-b/partie-pc-nuit.jpg) | [clair](ui4-b/partie-tel-claire.jpg) · [nuit](ui4-b/partie-tel-nuit.jpg) |
| pause | [PC](ui4-b/avant/pause-pc-claire.jpg) · [tél.](ui4-b/avant/pause-tel-claire.jpg) | [clair](ui4-b/pause-pc-claire.jpg) · [nuit](ui4-b/pause-pc-nuit.jpg) | [clair](ui4-b/pause-tel-claire.jpg) · [nuit](ui4-b/pause-tel-nuit.jpg) |
| arrivee | [PC](ui4-b/avant/arrivee-pc-claire.jpg) · [tél.](ui4-b/avant/arrivee-tel-claire.jpg) | [clair](ui4-b/arrivee-pc-claire.jpg) · [nuit](ui4-b/arrivee-pc-nuit.jpg) | [clair](ui4-b/arrivee-tel-claire.jpg) · [nuit](ui4-b/arrivee-tel-nuit.jpg) |
| classement | [PC](ui4-b/avant/classement-pc-claire.jpg) · [tél.](ui4-b/avant/classement-tel-claire.jpg) | [clair](ui4-b/classement-pc-claire.jpg) · [nuit](ui4-b/classement-pc-nuit.jpg) | [clair](ui4-b/classement-tel-claire.jpg) · [nuit](ui4-b/classement-tel-nuit.jpg) |
