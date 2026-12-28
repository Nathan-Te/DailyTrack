# Lot DA5 — Jump : décors, lumière et détails (Forêt et Néon), nouvelle cover

**À tester (aperçu de la PR, 2 clics)**
1. L'accueil du portail, clair et de nuit : https://playdujour-recette--pr-472-tjqajkg1.web.app/
2. Forêt : https://playdujour-recette--pr-472-tjqajkg1.web.app/jump/?campagne=1-3&debug · Néon : https://playdujour-recette--pr-472-tjqajkg1.web.app/jump/?campagne=5-2&debug — bouton « Avant / Après », puis « Copier » pour m'envoyer les images par seconde de ton téléphone.
3. Un jour en Forêt : https://playdujour-recette--pr-472-tjqajkg1.web.app/jump/?seed=2026-12-25&debug · en Néon : https://playdujour-recette--pr-472-tjqajkg1.web.app/jump/?seed=2026-12-23&debug
4. CrazyGames : pas d'aperçu en ligne ; le zip se construit avec le workflow « Zip CrazyGames » (même rendu, gardé par un test).

## Ce qui change
- **Accueil** : la nouvelle illustration de Jump (400 et 784 px), la même quel que soit le thème.
- **Forêt** : ciel étoilé et lune, montagnes, sapins, deux rangées d'arbres à trois tons, buissons et fougères, brume, rayons, lucioles. Sur le terrain : touffes, fougères, fleurs, lierre, lianes, racines, pierres.
- **Néon** : horizon violet, soleil à bandes, deux rangées d'immeubles avec côté sombre et fenêtres, antennes, quatre enseignes, véhicules au loin, sol en grille. Sur le terrain : joints éclairés, rares voyants.
- **Lumière** : liseré, dégradé sous les surfaces, ombre portée, halos (Jumpy, étoile, blocs pleins, lasers).
- **Le reste ne bouge pas** : simulation, niveaux, fantômes, les quatre autres thèmes, Gravity (`@cdj/visuels` n'est pas touché).

## Avant, après, référence
![1-3](img/da5-1-3.jpg)
![5-2](img/da5-5-2.jpg)
Une vue par monde concerné (1-8 et 5-8, téléphone, après) :
![Mondes 1 et 5](img/da5-mondes.jpg)

## Les pièces, au pixel
`e2e/decors.spec.ts` : sur 1-3 et 5-2, à cinq moments, les pixels opaques des pièces sont identiques avec et sans les décors (**0 différence**). Le test échoue bien si l'on passe exprès les halos devant.

## Contrastes (le pire de chaque fond)
| | Forêt avant | Forêt après | Néon avant | Néon après | seuil |
|---|---|---|---|---|---|
| Dangers (rouge) | 4,55 | **3,04** | 4,52 | **3,10** | 3 |
| Jumpy | 11,15 | 7,44 | 11,06 | 7,58 | 3 |
| Étoile | — | 7,34 | — | 7,48 | 3 |
| Plateforme / plans | — | 1,47 | — | 1,47 | 1,45 |
| Plateforme / ciel | — | 1,61 | — | 1,66 | 1,6 |

Les 14 fichiers de tests de contraste du jeu lisent maintenant aussi les nouveaux fonds. Le pire cas des dangers est le disque de la lune, ou une fenêtre : de petites surfaces.
**Une règle ne s'applique pas au nouveau fond** : celle du lot 9 qui limite l'écart entre les plans et le ciel à 1,6:1. Les références demandent plus de relief ; les seuils avec les plateformes et les pièces la remplacent.

## Poids (gzip)
| | avant | après | plafond |
|---|---|---|---|
| `jump.jsCss` | 433 366 o | **433 007 o** | 438 000 o |
| `jump.decors` (nouvelle ligne) | — | 9 890 o | 20 000 o |
| Illustrations de Jump (400 / 784) | 4 268 / 8 744 o | 9 462 / 20 516 o | — |
| Zip CrazyGames | — | 5,82 Mo | 20 Mo |

Pour compenser le branchement, le dessin de `?debug` est sorti du premier chargement (`course-essais.ts`).

## Ce qui reste loin des références
- **Lune, soleil, étoiles, lucioles et fenêtres sont nettement plus sourds** : les références descendent sous 3:1 avec le rouge des dangers, la règle l'interdit.
- La lueur violette de l'horizon du Néon est plus courte, pour la même raison.
- Les pierres de la Forêt sont vertes : brunes, elles passaient pour des objets.

## Fluidité
Mesurée sans carte graphique (le processeur dessine tout, 844 × 390) : une image coûte environ 15 ms avant et 25 ms après. C'est un indice du **surcoût de dessin (environ 60 %)**, pas de la vitesse sur un téléphone. La construction s'étale sur plusieurs images, 14 ms au pire dans une seule.

## Non vérifié
- **60 images par seconde sur un vrai téléphone**, carnage compris ; la chauffe et la batterie.
- iPhone (Safari) et Firefox à l'œil.
- Le rendu dans la page de CrazyGames : le zip est construit et contient les décors, il n'a pas été ouvert dans leur page.
- **CI, hors de la zone du lot** : `apps/web/e2e/tactile.spec.ts:79` (Track, Pixel 7, pause et reprise au toucher) a échoué au run 52288325677, relance comprise (« Expected > 155, Received 135 »). Vert au run 52283687568 avec le même code (seuls les liens de ce README avaient changé). Non corrigé ici.

## Décisions pour Nathan
- La fluidité et le goût, sur ton téléphone. En cas de souci : `?rendu=ancien`, et vider `THEMES_DECORES` éteint tout.
- Donner leur ligne aux quatre autres thèmes : recette dans `docs/regles/jump/decors-et-lumiere-lot-da5.md`. Le Désert, thème clair, demande une décision à part.
- Un seuil de la CI bouge, sur mesure : la sélection des tests d'une PR de Jump passe de 66 à 68 s (le nouveau test dure 1,9 s).

## Pour les joueurs
- [Du Jour] Jump a une nouvelle illustration sur l'accueil. // Jump gets new artwork on the home page.
- [Jump] Des décors plus riches et de la lumière dans la Forêt et le Néon. // Richer backgrounds and lighting in Forest and Neon.
