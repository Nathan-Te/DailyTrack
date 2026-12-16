# Lot TCG2 (Track) — Un bord de route vivant et des décors pleins

Suite de TCG1 (quête « dopamine » de CrazyGames). **Présentation seule** : `packages/sim`, golden, `SIM_VERSION` et `GENERATOR_VERSION` intacts ; rien n'est ajouté à la collision ; la voiture est lue, jamais écrite. Règle : `docs/regles/web/sensations-de-course-lot-tcg1.md`, « Bord de route vivant (TCG2) ».

## Essayer (2 clics)
Sur l'aperçu de la PR, ouvrir `/track/?debug&fx&theme=canyon` → « Courir », un tour. Recommencer avec `theme=ville` et `theme=nuit` (étincelles au lieu de confettis). Bouger les trois nouveaux curseurs (« Bord de route », « Densité du bord », « Clignotements »), puis **« Copier les réglages »** et coller le JSON dans la conversation de la plateforme (il rejoint la retouche TCG1b). Le bord de route est un pas des **paliers 2 et 3** : sur un appareil au palier 1, ajouter `&palier=3`.

## Avant / après (même point de vue que TCG0 : la GT pied au plancher, même jour, palier 3, qualité 2)
| | |
|---|---|
| Canyon | ![](img/tcg2-canyon.jpg) |
| Ville | ![](img/tcg2-ville.jpg) |
| Stade | ![](img/tcg2-stade.jpg) |
| Banquise | ![](img/tcg2-banquise.jpg) |
| Rallye | ![](img/tcg2-rallye.jpg) |
| Campagne | ![](img/tcg2-campagne.jpg) |
| Col | ![](img/tcg2-col.jpg) |
| Nuit | ![](img/tcg2-nuit.jpg) |

Outil : `apps/web/e2e/captures-lot-tcg2.mjs` (en-tête : avant = une construction de `main` servie à part ; `PLANCHES=1` compose). **Correction de l'outil** : TCG0 laissait la course rouler en temps réel pendant les dernières images ; sur un rendu logiciel lent le point de vue dérivait d'une construction à l'autre. Les images se dessinent maintenant en pas à pas : avant et après sont au même endroit, à l'image près.

**Ce que ces vues montrent, mesuré** : à la caméra de poursuite, le décor (talus, recettes, remplissage) et les silhouettes de l'horizon ne couvrent que ≈ 12 % de l'image (mesuré en peignant leur matériau en magenta) ; le reste est la route, les rebords, les portiques et le ciel, qui **gardent leurs aplats** (règle du lot 44). Le talus est sous la route, caché par les rebords. D'où l'outil `mesure-aplats-tcg2.mjs` (part des tuiles de 16 px presque unies, deux tiers du bas) qui bouge peu : Canyon 68 → 66 %, Ville 64 → 62 %, Rallye 59 → 58 %, Campagne 52 → 51 %, Stade 65 → 66 %, Banquise, Col et Nuit inchangés. Le bord de route n'est pas dans ces vues (départ, ligne droite) : il se juge en jouant.

## Ce qui est ajouté, et le rôle de chaque élément (`ROLES`, `decorPose.ts`)
| élément | rôle | où | réaction à la voiture |
|---|---|---|---|
| `chevron` : six panneaux à chevrons jaunes | signaler | rebord extérieur des virages serrés (`curveL`/`curveR`), au bout du bas-côté s'il y en a un | s'allument de 75 à 22 m, clignotent en vague dans le sens du virage |
| `bande` : bandes lumineuses de 2 m | signaler | chapeau des deux rebords des turbos (couleur de la plaque) et des super turbos (jaune) | filent dans le sens de la course, plus vives quand la voiture approche |
| `spectateurs` : gradins (deux rangs, deux mâts, drapeaux) | habiller | avant un décollage (bloc droit sans bas-côté), et de chaque côté avant l'arrivée | sautillent plus fort et plus vite au passage ; drapeaux qui battent |
| `canon` : canons à confettis sur fût | habiller | de part et d'autre d'un décollage | tirent (48 confettis, étincelles dorées la nuit) quand la voiture quitte le sol à moins de 18 m |
| foule de la tribune et drapeaux des portiques (lot 46) | — | inchangés | s'agitent aussi au passage (`uVoit`, `vie.ts`) |
| strates (`decor/plein.ts`) | — | matériau du décor et silhouettes de l'horizon | — |
| éboulis et buissons (suite `…:plein`), remplissage jusqu'au bord du sol relevé (suite `…:loin`) | habiller (`decor`) | près de la piste ; plus loin | — |

Strates : bandes ondulées et un liseré sombre à chaque couche sur les parois, dégradé du pied vers le haut, taches larges et fines (le talus) ; réglage par thème (`STRATES`), le Canyon le plus marqué, la Ville en étages, les autres discrets ; sur les silhouettes, cinq fois plus larges et plus douces (pas de moirage). Portiques de départ et de contrôle : ceux de TCG1, non retouchés.

**Mécanique** : `main.ts` remplit un seul objet `EtatBord` par image (position, au sol, dosage) → `view.bord` → crochet `voiture` des pas. Trois maillages faits une fois (un appel de rendu par famille), tout s'anime par uniformes ; sa propre suite de nombres (`…:bord`) : décor et piste ne bougent pas (`test/bord.test.ts`).

## Dosage et « Réduire les effets »
`?debug&fx` : `bord` (intensité ; 0 : plus aucune réaction à la voiture ni aucun tir, les éléments restent posés), `bordDensite` (part des spectateurs et des confettis), `clignotants` (0 : signaux fixes) ; `?fx=off` met le bord au repos (ni réaction, ni tir, ni clignotement). **« Réduire les effets » coupe les clignotements forts** (chevrons et bandes restent allumés, fixes).

## Budgets (mesurés, `node scripts/budgets.mjs` et `mesureDecor`)
| ligne | avant (main) | après | plafond |
|---|---|---|---|
| `track.jsCss` (premier chargement) | 303 764 | 303 953 (+189) | 312 Ko |
| `track.horsThree` | 157 536 | 157 725 (+189) | 159 Ko |
| `track.decor` | 13 416 | 14 497 (+1 081 : strates, éboulis, remplissage au loin) | 15 Ko |
| `track.vieCiel` | 8 004 | 8 149 (+145 : la foule et les drapeaux réagissent) | 9 Ko |
| nouveau morceau `bordJeu-` (paliers 2 et 3) | — | 3 995 | à décider (proposé : 5 Ko) |

**Proposition à Nathan** : une ligne `track.bord` dans `budgets.md` (famille `demande`, plafond 5 Ko) et `"track.bord": /^bordJeu-.*\.js$/` dans `ENTREES_TRACK_A_LA_DEMANDE` de `scripts/budgets.mjs` (zone partagée : je ne l'ai pas touchée ; `perf.spec.ts` vérifie seulement que le morceau est à part et hors du premier chargement — un spec ne garde jamais de copie d'un plafond, `apps/portail/test/budgets.test.ts`).

## Vérifié / non vérifié
- Vérifié en local (`npm run verifier`) : typecheck ; tests unitaires (dont `finitionJeu`, `socle`, `vieCiel` mis à jour : le pas « bord » s'ajoute aux paliers 2 et 3) ; `npm run consignes`, `npm run traductions -- --verifier`. La CI (dont `graphismes`, `perf`, `replay`, « Budgets ») : voir la PR.
- Test de pose (`test/decorPose.test.ts`, avec le pas « bord ») vert ; `test/bord.test.ts` (nouveau) : paliers, comptes, suite à part, un appel par famille, tir au décollage seulement, dosage.
- Non vérifié : le rendu sur un vrai téléphone (cadence au palier 2), le moment exact du tir vu en jeu (vérifié par le test, pas à l'œil). Captures regardées : 7 (au-delà des 5 de la règle : un shader qui semblait sans effet, voir ci-dessus).

## Décisions laissées à Nathan
- La ligne `track.bord` (ci-dessus).
- **Zones** : `docs/track/passation.md` et `docs/regles/web/…`, demandés par le prompt, sont hors des zones de la fiche de Track : le job `zones` les refuse (déjà signalé au TCG1). Ajouter `docs/track/**` et `docs/regles/web/**` à `zones.jeu` de `config/jeux/track.json` est une décision de garde : je ne l'ai pas prise.

## Pour les joueurs
- [Track] Le bord de la piste s'anime : chevrons qui clignotent dans les virages serrés, bandes lumineuses le long des turbos, spectateurs qui s'agitent et canons à confettis au décollage des sauts. // The trackside comes alive: chevrons flash in tight turns, light strips run along boosts, fans cheer and confetti cannons fire when you take off from a jump.
- [Track] Des décors plus pleins : strates sur les falaises et l'horizon, rochers et buissons au bord de la piste, plus de relief au loin. // Fuller scenery: layered cliffs and skylines, rocks and bushes along the track, more relief in the distance.
