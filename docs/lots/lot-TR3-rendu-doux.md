# Lot TR3 (Track) — le rendu doux sur Stade, Campagne, Rallye et Ville

Recette et aperçus : cinq thèmes doux. Production : inchangée. Règle : [`docs/regles/web/rendu-doux.md`](../regles/web/rendu-doux.md).

## Essayer (aperçu de la PR, puis « Avant / Après »)
[Stade](https://playdujour-recette--pr-450-p2je5w3e.web.app/track/?theme=stade&debug) · [Campagne](https://playdujour-recette--pr-450-p2je5w3e.web.app/track/?theme=campagne&debug) · [Rallye](https://playdujour-recette--pr-450-p2je5w3e.web.app/track/?theme=rallye&debug) · [Ville](https://playdujour-recette--pr-450-p2je5w3e.web.app/track/?theme=ville&debug) · [Canyon](https://playdujour-recette--pr-450-p2je5w3e.web.app/track/?theme=canyon&debug)

## Planches avant / après (départ, virage, obstacle)
![Canyon](img/tr3-canyon.jpg)
![Stade](img/tr3-stade.jpg)
![Campagne](img/tr3-campagne.jpg)
![Rallye](img/tr3-rallye.jpg)
![Ville](img/tr3-ville.jpg)

## Ce qui a changé
- Une ligne par thème (`themesDoux.ts`) et un module `decor/<thème>Doux.ts` ; les phrases qui les définissent sont dans la règle.
- Canyon : route en gris-bleu neutre ; rebords en blocs bleu et crème (l'écart le plus visible avec l'image de référence).
- Stade : des tribunes pleines le long de la piste. **Écart avec la décision du 23/10** (« la foule dans la tribune du départ seulement »), à cause de « tribunes pleines » : à confirmer.
- **Deux défauts de TR2 corrigés** : le décor doux ne s'affichait jamais en jeu (installé après son premier chargement), et certaines boîtes flottaient de 18 cm. Les captures « TR2 » du Canyon n'avaient donc sans doute pas ce décor.
- La campagne, le Salon et le spectateur montrent le rendu doux (vérifié à l'écran) ; un thème non refait y reste ancien.

## Triangles (ancien → doux simple / doux fin ; plafonds : piste 30 000 / 55 000, décor et `dense` 40 000)
| thème | piste | décor | lot `dense` |
|---|---|---|---|
| Canyon | 13 844 → 21 020 / 35 506 | 43 678 → 28 172 | 22 785 → 30 609 |
| Stade | 16 426 → 23 052 / 38 638 | 37 021 → 39 814 | 4 320 → 16 620 |
| Campagne | 14 360 → 24 228 / 45 930 | 47 924 → 24 918 | 13 832 → 20 328 |
| Rallye | 16 358 → 24 164 / 42 720 | 50 861 → 37 904 | 10 238 → 35 385 |
| Ville | 19 894 → 28 252 / 48 086 | 74 872 → 39 489 | 7 992 → 14 688 |

## Lisibilité face à la route (ΔE 2000 · contraste, avant → après ; seuil ΔE > 12, tout passe)
| élément | Canyon | Stade | Campagne | Rallye | Ville |
|---|---|---|---|---|---|
| rebords, murs | 18·1,27 → 28·2,30 | 35·2,44 → 39·3,52 | 24·1,11 → 38·3,20 | 24·2,69 → 34·**2,18** | 44·4,75 → 47·4,91 |
| marquage | 42·4,96 → 46·5,20 | 58·9,34 → **57·8,94** | 42·5,11 → 44·5,32 | 44·5,36 → 47·6,03 | 61·9,45 → **59·8,89** |
| plaque de boost | 46·4,22 → 54·4,42 | 60·6,45 → 61·6,18 | 50·4,00 → 53·4,16 | 52·4,19 → 55·4,71 | 65·7,39 → 66·**6,94** |
| super turbo | 26·1,02 → 37·1,03 | 31·1,51 → 35·**1,44** | 33·1,01 → 35·1,03 | 35·1,02 → 35·1,10 | 33·1,72 → 36·**1,62** |
| obstacles jaunes | 44·3,71 → 52·3,89 | 59·5,68 → 59·**5,44** | 48·3,52 → 52·3,66 | 51·3,69 → 53·4,15 | 63·6,50 → 64·**6,11** |
| obstacles acier | 24·2,03 → **21**·2,13 | 31·3,10 → **29·2,97** | 19·1,92 → 19·2,00 | 20·2,02 → 23·2,26 | 33·3,55 → **32·3,34** |
| points de passage | 33·1,60 → **21**·1,67 | 35·2,44 → **28·2,34** | 23·1,51 → **21**·1,57 | 22·1,59 → 23·1,78 | 35·2,80 → **29·2,63** |

En gras : les valeurs qui baissent par rapport à l'ancien rendu. Au Canyon, les rebords passent de ΔE 38 (TR2) à 28 avec le bleu. Ces chiffres comparent les couleurs des matières, pas les pixels éclairés.

## Poids
Premier chargement : production identique à `main` (318 844 o JS + CSS) ; aperçu +11 o. `track.decor` 21 858 o pour 22 Ko (+48 o) : marge presque nulle. Les modules doux sont à la demande, hors de toute ligne de budget.

## Ce qui reste loin des images
- La voiture (ronde, hautes roues sur l'image) : hors périmètre.
- Ciel moins profond, nuages plus petits, pas de grand repère (tour) ; rochers encore à facettes.
- Rallye : la forêt est surtout à l'horizon, peu d'arbres au bord de la piste. Ville : les vitres se lisent comme des bandes.

## Non vérifié
- Fluidité sur un vrai téléphone (aucun relevé joint, rien d'allégé).
- Les images `track-gt-canyon` et `track-canyon-route` n'étaient **pas jointes** : comparaison avec `apps/portail/illustrations/track-784.webp`, et `docs/lots/img/reference-*.jpg` non créés.
- Plus de 5 captures regardées pendant la mise au point (la consigne en demande 5 au plus).

## Pour les joueurs
rien
