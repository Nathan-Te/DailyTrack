# Lot TR2 (Track) — le rendu doux devient le socle, et le Canyon est fini

Recette et aperçus : le Canyon est doux par défaut. Production : inchangée. Règle et recette des neuf autres thèmes : [`docs/regles/web/rendu-doux.md`](../regles/web/rendu-doux.md).

## Essayer
Sur l'aperçu de la PR : `/track/?theme=canyon&debug`, un tour, « Avant / Après ». Sur téléphone : un tour, puis « Copier » (le relevé est à côté du compteur).

## Planche : ancien, TR1, TR2
![planche](img/lot-tr2-planche.jpg)

![plaques et obstacles](img/lot-tr2-plaques-obstacles.jpg)

« Ancien » et « TR2 » viennent de ce lot, « TR1 » de `main` ; mêmes points, les chronos diffèrent d'une fraction de seconde.

## Ce qui a changé
- L'enveloppe `scene/doux.ts` disparaît : une ligne par thème (`scene/themesDoux.ts`), posée par `douxJeu.ts`, à la demande. Bascule : `DOUX_EN_PRODUCTION` (`main.ts`).
- Formes : rochers et rebords arrondis, mesas et cheminées à strates larges, touffes, buissons, gros nuages ; portique, panneaux, tribunes et barrières biseautés ; moins de petit décor.
- Couleurs : blocs ocre aux ombres moins noires, mesas orangées, terre du pont éclaircie (j'ai pris « le pont de bois » pour le tronçon de terre), arche de point de passage adoucie (j'ai pris « l'arche jaune » pour elle).
- `?theme=` vaut aussi pour les `?scenario=`.

## Mesures
| triangles (Canyon) | ancien | doux simple | doux fin | plafond |
|---|---|---|---|---|
| piste | 13 844 | 26 976 | 49 132 | 30 000 / 55 000 |
| décor | 43 678 | 28 172 | 28 172 | 40 000 |
| lot `dense` | 22 785 | 30 609 | 30 609 | 40 000 |

| lisibilité face à la route (ΔE 2000 · contraste) | avant | après |
|---|---|---|
| rebords et murs | 18 · 1,27 | 38 · 2,27 |
| marquage central | 42 · 4,96 | 45 · 5,01 |
| plaque de boost | 46 · 4,22 | 54 · 4,26 |
| plaque super turbo | 26 · 1,02 | 34 · 1,01 |
| obstacles (jaune) | 44 · 3,71 | 51 · 3,75 |
| obstacles (acier) | 24 · 2,03 | 20 · 2,05 |
| points de passage | 33 · 1,60 | 22 · 1,61 |

Tous au-dessus du seuil (ΔE > 12). Ces chiffres comparent les couleurs des matières, pas les pixels éclairés.

Premier chargement : en production, identique à `main` (horsThree 171 249 o). Aperçu : horsThree 171 973 o contre 171 931 sur `main` (+42 o ; TR1 en avait ajouté 82).

## Non vérifié
- Fluidité sur un vrai téléphone : à relever par Nathan.
- Les illustrations `track-gt-canyon` et `track-canyon-route` n'étaient ni jointes à la session ni dans le dépôt : les formes suivent la description.
- Les blocs à l'ombre sont plus clairs (`#65350f` → `#88552c` sur la vue de départ) mais restent bruns ; à juger à l'œil.
- Plus de 5 captures regardées pendant la mise au point (la consigne en demande 5 au plus).

## Pour les joueurs
rien
