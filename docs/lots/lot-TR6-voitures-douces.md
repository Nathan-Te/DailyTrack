# Lot TR6 (Track) — les dix voitures au niveau du nouveau rendu

**Vitrine des voitures : [https://playdujour-recette--pr-457-tnb4cik6.web.app/track/vitrine/?planche=voiture](https://playdujour-recette--pr-457-tnb4cik6.web.app/track/vitrine/?planche=voiture)** (bouton « Avant / Après » en haut), puis [la GT au Canyon](https://playdujour-recette--pr-457-tnb4cik6.web.app/track/?theme=canyon&voiture=gt&debug) : rouler et toucher « Avant / Après ».

Recette et aperçus seulement ; `DOUX_EN_PRODUCTION` reste à `false`. Règle : [`rendu-doux.md`, « Les voitures »](../regles/web/rendu-doux.md#les-voitures-lot-tr6).

## Les dix voitures, avant (à gauche) / après (à droite), paliers 2 et 3
![Les dix voitures](img/tr6-dix-voitures.jpg)

## La GT sur les dix thèmes
![La GT](img/tr6-gt-dix-themes.jpg)

## Ce qui a changé
- **Formes** : flancs, épaules et capots en courbes continues, ailes rondes autour des roues, pièces aux coins arrondis. Les arêtes restent au pied des vitres, à la benne du pick-up et au poste ouvert.
- **Peinture** : brillante, avec un reflet du ciel qui glisse quand la voiture tourne. Vitres sombres, feux plus vifs et pliés avec la tôle, jantes à branches séparées, pneus plus ronds.
- **La nuit** : un fond de couleur et un liseré froid sur la caisse.
- **Garage** : les vignettes montrent les nouvelles voitures, silhouettes comprises.
- **Avant / Après** : la voiture change aussitôt, même en course.
- **Restes de TR5** : halos de la Nuit plus larges, plus nombreux et plus vifs ; route du Volcan en gris neutre au lieu du prune.
- **Code retiré** : l'ancienne caisse à facettes d'avant le lot 40c, que plus aucune voiture n'utilisait.

## Triangles (plafonds : 4 000 et 12 000 ; toujours six maillages)
| voiture | palier 1, avant → après | paliers 2 et 3, avant → après |
|---|---|---|
| civile | 3 898 → 3 666 | 8 664 → 9 804 |
| fourgon | 3 769 → 3 521 | 8 628 → 9 348 |
| évolution | 3 966 → 3 874 | 9 168 → 10 988 |
| rallye | 3 961 → 3 857 | 9 264 → 10 748 |
| GT | 3 962 → 3 854 | 9 360 → 11 112 |
| roadster | 3 650 → 3 650 | 8 688 → 10 248 |
| pick-up | 3 969 → 3 837 | 9 404 → 10 868 |
| proto | 3 758 → 3 910 | 8 820 → 10 620 |
| muscle | 3 738 → 3 490 | 8 844 → 10 120 |
| monoplace | 3 972 → 3 440 | 10 300 → 10 136 |

## Poids
- Premier chargement, mesuré après la fusion de UI3-T : `track.js` **307 860 o** (plafond 308 000), `horsThree` 172 892 o. Avant la fusion, le lot seul faisait passer `track.js` de 307 871 à 307 803 o.
- À la demande : le morceau `douxJeu` porte les voitures (12 912 o compressés). La construction de production n'en contient rien (vérifié).

## Vérifié / non vérifié
- `test/voituresDouces.test.ts`, pour chaque voiture : plafonds, silhouette, points de contact, vue capot, kits et jantes du Garage, huit motifs, feux stop, fantôme identique, et sans la recette la voiture d'avant sommet pour sommet.
- e2e : vitrine, Garage, voiture en jeu. Le bouton « Avant / Après » touché en course.
- À l'image : huit motifs sur la GT, le bicolore sur quatre voitures, un kit complet (jantes, flammes peintes, deux tons) sur cinq voitures, la GT sur les dix thèmes.
- **Non revus à l'image** : autocollants, flammes du turbo et traînée. Leur code et leurs points d'attache n'ont pas changé.
- `packages/sim`, golden et rediffusions : non touchés. Plus de 5 captures regardées pendant la mise au point.
- **Fluidité non mesurée sur un vrai téléphone** (aucun relevé joint, piste non allégée).

## Ce qui reste faible
- **Vitrine** : les voitures sont dans l'ancien décor, son compositeur de scène est à part.
- **Palier 1** : de très près, le pneu montre encore ses 16 côtés.
- **Proto** : le numéro de portière est coupé par la vitre (déjà le cas avant).
- **Moray, de dos** : la lame de feux du milieu est fine ; le rouge se lit surtout aux deux bouts.
- **Volcan** : la route est neutre mais un peu brune, à cause de la lumière de la lave.
- **Nuit** : les halos se voient surtout au loin et de côté, peu sous la voiture au départ.

## Pour les joueurs
rien
