# Lot JCG10 (Jump) — un Désert sans saut à l'aveugle

Branche `claude/hopeful-goodall-191rwz`, PR brouillon. **Pour les joueurs : rien** (la campagne n'est pas en production ; le niveau du jour garde sa caméra). Règles : `docs/jump/campagne-lot-jcg6.md` (« Zéro saut à l'aveugle »).

## Diagnostic (chiffré : `npm run desert:aveugles -w @cdj/jump-sim`, 400 compositions du Désert)
- **Ce n'est pas le Désert.** 93 % des compositions ont au moins un saut à l'aveugle (1 068 sauts) ; les morceaux du Désert y comptent peu (`desert-tombeau` : 29 sauts « devant », `desert-puits` : 3). Les coupables sont les morceaux **verticaux de tous les mondes** : chutes (`puits-descente`, `plongeon`, `descente-scies`, `chute-pics`, `puits`) et montées (`cheminee*`, `mur-seul`, `ressorts-escalier`, `tour-mobile`…) dont la retombée sort d'une image de téléphone (13 tuiles) au décollage.
- **Cause physique** : une image de 13 tuiles ne montre pas une chute ou une montée de plus de ~10 tuiles. Sur les 48 niveaux, avec l'ancienne caméra : **79 sauts à l'aveugle dans 36 niveaux** (54 vers le bas, 24 vers le haut, 1 devant) ; seulement 12 niveaux propres. Hauteur : 21 sauts de 3 tuiles ou moins (retard de la caméra), 14 de 4 à 10, 19 de 11 à 17, 6 de 18 et plus. **Le reste de la campagne n'était donc pas à zéro** : la reprise de niveaux ne pouvait pas suffire (le tirage `--zero-aveugle` se battait contre la hauteur des morceaux).
- Corriger les morceaux aurait changé presque tout le catalogue (jours à venir, solveur, golden) : écarté.

## Correction : une caméra qui regarde où l'on va retomber
- **Dans la campagne**, le trajet de la preuve de l'auteur (déjà chargé pour le fantôme Diamant) dit où l'on va : l'image montre les 1,75 s à venir, **s'élargit seulement quand le trajet sort de l'image normale** (jusqu'à ×2,5), garde le personnage dans l'image et sous la bande des plaques du haut. `packages/jump-sim/src/vueAnticipee.ts` (une définition), `apps/jump/src/camera.ts` (`zoom`, `cible`), copie de la relecture gardée par `campagneCamera.test.ts`. Rien n'entre dans la simulation : parties, rediffusions, golden et jours figés **identiques**.
- **Coût visuel mesuré (48 niveaux)** : image élargie de plus de 1,2× pendant 18 % du temps, plus de 1,5× pendant 8 %, plus de 2× pendant 0,7 % (max 2,4×). Le niveau du jour n'a pas de trajet guide : **caméra inchangée** (donc aucune capture des autres thèmes à comparer ; les captures du jour sont identiques par construction).

## Les cinq niveaux : avant → après (planches refaites : `docs/jump/relecture-campagne/`)
| niveau | sauts à l'aveugle | dangers surgis | reprises tendues | difficulté |
|---|---|---|---|---|
| 6-1 | 1 → **0** | 1 → 0 | 1 → 1 | 44 → 44 |
| 6-5 | 1 → **0** | 1 → 1 | 2 → 2 | 50 → 50 |
| 6-6 | 2 → **0** | 2 → 2 | 0 → 0 | 56 → 56 |
| 6-7 | 2 → **0** | 1 → 0 | 2 → 2 | 61 → 61 |
| 6-8 | 3 → **0** | 0 → 0 | 2 → 2 | 62 → 62 |

**Décision à signaler : aucun niveau n'est tiré à nouveau.** La caméra seule amène les 48 niveaux à zéro ; recomposer 6-1 et 6-5 à 6-8 n'aurait rien apporté et aurait refait leurs fantômes, étoiles et vignettes. La courbe (56, 61, 62) et les médailles sont donc exactement celles de JCG9. Si Nathan préfère quand même un nouveau tirage, `campagne:choisir -- --zero-aveugle` reste disponible. 6-6 garde 2 dangers surgis (⚠, comme avant).

## Livré
- Test « prêt à figer » renforcé : **zéro saut à l'aveugle sur les 48 niveaux** (`campagnePretAFiger.test.ts`, +5 s) ; courbe et médailles tenues ; critère de la relecture passé de « au plus 2 » à « 0 ». Dangers surgis sur les 48 niveaux : 27 → 13.
- Compteur d'étoiles (haut gauche) gardé : marges `env(safe-area-inset-*)` (`campagne.css`), sous la bande des plaques, jamais sur la zone que la caméra réserve au personnage.
- **Budget** : `jump.jsCss` 412 647 o pour 414 Ko (JCG9 : 412 415 o) : **marge 1,3 Ko, aucun relèvement demandé** ; `jump.campagne` 113 445 o pour 121 Ko. Le trajet (`routeDe`, `vueRoute`) est dans le morceau à la demande de la campagne.

## Captures (la preuve de l'auteur jouée, au décollage d'un ancien saut à l'aveugle)
![6-6](img/jcg10-6-6-2833.png) ![6-8 montée](img/jcg10-6-8-1005.png) ![6-8 chute](img/jcg10-6-8-3226.png)

## À essayer (2 clics)
Lien d'aperçu de la PR : `/jump/?menu&debug&ouverte` → 6-6, 6-7, 6-8 : on voit toujours où l'on va retomber. Surveiller : l'image s'élargit-elle trop souvent, ou trop brusquement, sur téléphone ?
