# Lot DA6 — Jump : décors et lumière de la Glace, de l'Usine, de la Nuit et du Désert

**À tester (aperçu de la PR, 2 clics)**
1. Glace, Usine, Nuit, Désert : https://playdujour-recette--pr-473-vcvizodw.web.app/jump/?campagne=2-4&debug · https://playdujour-recette--pr-473-vcvizodw.web.app/jump/?campagne=3-6&debug · https://playdujour-recette--pr-473-vcvizodw.web.app/jump/?campagne=4-3&debug · https://playdujour-recette--pr-473-vcvizodw.web.app/jump/?campagne=6-2&debug — bouton « Avant / Après », puis « Copier » pour m'envoyer les images par seconde de ton téléphone.
2. Le menu et la campagne : https://playdujour-recette--pr-473-vcvizodw.web.app/jump/

## Ce qui change
- Les quatre thèmes ont leur ligne (recette du lot DA5) : fond en plans, détails sur le terrain et sous les plafonds, lumière. Désert en fin de journée.
- Vignettes de campagne (48) et fond du menu refaits avec ce rendu.
- **Fluidité, pour les six** : l'ombre portée n'est plus peinte sur tout l'écran, seulement autour du terrain.
- Présentation seule : simulation, niveaux, pièces, sons, Gravity inchangés ; `?rendu=ancien` rend le rendu de base.

## Avant, après, référence
La référence montre un autre instant du même niveau.
![Glace 2-4](img/da6-glace.jpg)
![Usine 3-6](img/da6-usine.jpg)
![Nuit 4-3](img/da6-nuit.jpg)
![Désert 6-2](img/da6-desert.jpg)
Un autre niveau par monde (2-7, 3-2, 4-6, 6-5) :
![Autres niveaux](img/da6-autres.jpg)
Au téléphone (2-7, 6-5) :
![Téléphone](img/da6-telephone.jpg)

## Les pièces, au pixel
`e2e/decors.spec.ts` couvre les six thèmes : aucune différence sur les pixels des pièces.

## Contrastes (seuils tenus par les tests)
| | Glace, Usine, Nuit | Désert |
|---|---|---|
| Dangers | 3:1 avec chaque couleur du fond | 3:1 entre leur cerne et chaque couleur |
| Plateforme / grandes surfaces | 1,45:1 (ciel 1,6:1) | 1,45:1 |
| Jumpy | 3:1 | **1,35:1** (avant : 1,08:1 sur le ciel), soleil excepté |
| Fantômes | 3:1 | 3:1 (teintes foncées) |

## Poids (gzip)
| | avant | après | plafond |
|---|---|---|---|
| `jump.decors` (six thèmes, un seul morceau) | 9 890 o | **17 263 o** | 20 000 o |
| `jump.jsCss` | 433 007 o | **432 980 o** | 438 000 o |
| Vignettes de campagne (une par carte montrée) | 323 Ko | 435 Ko | — |

## Coût de dessin (844 × 390, sans carte graphique, ms par image)
| | Forêt | Néon | Glace | Usine | Nuit | Désert |
|---|---|---|---|---|---|---|
| rendu de base | 13,8 | 15,2 | 14,3 | 13,6 | 13,6 | 14,2 |
| décors, avant le gain | 24,2 | 22,5 | 21,3 | 21,8 | 21,3 | 21,4 |
| décors, après | **22,4** | **20,9** | **20,8** | **20,8** | **20,2** | **20,2** |

Les quatre nouveaux coûtent moins que la Forêt. La neige a été densifiée après cette mesure (quelques centaines de triangles).

## Ce qui reste loin des références
- **Plus sombre** : grandes surfaces de la Glace, de l'Usine et surtout de la Nuit assombries pour se détacher des plateformes (1,45:1) ; neige des montagnes, aurore et lune à la limite de 0,049.
- **Désert plus pâle en contraste** : les fantômes foncés exigent un fond clair ; mesas, ombres des dunes et palmiers sont plus clairs que sur la référence.
- Fumées et aurore sans flou (halos et rubans), moins moelleuses. Flocons discrets.
- **Image de partage et illustration du portail** : elles ne viennent pas du dessin du jeu, non refaites.

## Choix faits par le lot, à confirmer
- Les seuils « aucun faux signal » et « fantômes » du Désert (la recette les écrit) : le sable ne peut pas respecter la règle des 30° de teinte des thèmes sombres ; il est limité en saturation.
- Le fond du menu (Néon) montre maintenant Jumpy et une étoile, au départ du niveau 5-1.

## Non vérifié
- 60 images par seconde sur un vrai téléphone, la chauffe, la batterie.
- iPhone (Safari) et Firefox à l'œil ; le rendu dans la page de CrazyGames.
- La neige qui tombe et les engrenages qui tournent : vus en images fixes seulement.

## Pour les joueurs
- [Jump] Des décors plus riches et de la lumière dans tous les mondes : Glace, Usine, Nuit et Désert rejoignent la Forêt et le Néon. // Richer backgrounds and lighting in every world: Ice, Factory, Night and Desert join Forest and Neon.
