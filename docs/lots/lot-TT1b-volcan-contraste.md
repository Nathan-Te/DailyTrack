# Lot TT1b (Track, retouche) — Le Volcan plus contrasté et plus spectaculaire

Retouche d'**image seule** du thème Volcan (lot TT1, `docs/lots/lot-TT1-volcan.md`), toujours **hors rotation**. Ni circuits, ni figures, ni golden, ni jours figés ne bougent. Règle en vigueur : `docs/track/theme-volcan-lot-tt1.md`.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?theme=volcan`**, jouer un circuit (`&seed=2026-12-27`, `&seed=2027-01-05` pour deux autres), puis regarder la planche.

## La planche (6 paires, mêmes vues que TT1 : « Avant » à gauche, « Après » à droite)
![Le Volcan avant / après](img/tt1b-planche.jpg)

Outil : `node apps/web/e2e/captures-lot-tt1b.mjs` (`AVANT=<dossier>` des `avant-<vue>.jpg` pour la planche, `SEULE=<vue>`, `QUALITE=0|1|2`).

## Ce qui change
- **Trois valeurs** : basalte presque noir (sol, roche, talus), route anthracite plus claire que le sol avec lignes claires, lave orange et jaune lumineuse. Ciel sombre rouge brique à violet, lueur à l'horizon, brume abaissée (150 / 560 m) : on voit loin, les plans se détachent.
- **La lave, le spectacle** : sol de lave dessiné en cellules (croûte sombre, veines jaune-orangé) ; **fissures émissives** dans le talus le long de la route (nuanceur, faces plates seulement) ; rivières le long de la route, lacs de lave au loin, halos sous les rebords ; **braises qui montent** (sorte « braises », mélange additif, scintillement).
- **Halo** : le Volcan l'a désormais (force 0,55, seuil 1,05, rayon 0,6), comme la Nuit et le Néon, et suit les niveaux de qualité. Au niveau le plus bas, la lave reste vive par sa couleur (matériau émissif surexposé), sans post-traitement.
- **Volcans** : vraie silhouette (`volcanBati` : trois étages aux pentes irrégulières et vrillées, cratère qui rougeoit, coulée) à l'horizon et dans le décor ; **panache de fumée** (nuage de points animé, il monte et s'étale en 36 s) dans `bordJeu.ts`. Les anciens cônes plats sont partis.
- **Bas-côtés et bord vivant** : même rôle, seule la couleur change.

## Lisibilité de la voiture
- `persoLisibilite.test.ts` : nouvelle série « au Volcan » — les 24 couleurs de TCG11c : celles qui se fondent portent le liseré (**liste `PEINTURES_A_LISERE` inchangée**), route > 3 × la luminance du basalte, néons, flammes et fumées (TCG11d) à plus de 20 de ΔE du basalte.
- `voitureModeles.test.ts` a trouvé un vrai écart : l'orange de Track sur la lave (ΔE 9,9) ; la lave a un jaune-orangé (`#ffa01a`) pour `sol[0]`, le test garde la marge.
- `post.test.ts` : le halo du Volcan est attendu (force et seuil).

## Budgets — trois relèvements proposés (à valider par Nathan, détail dans `budgets.md`)
| ligne | `main` | après | plafond proposé |
|---|---:|---:|---:|
| `track.horsThree` | 162 507 o | 163 401 o (+894) | 163 → **164 Ko** |
| `track.decor` | 15 628 o | 16 547 o (+919) | 16 → **17 Ko** |
| `track.bord` | 4 818 o | 5 189 o (+371) | 5 → **6 Ko** |

Rien d'autre ne bouge (`vieCiel`, `post`, `palier2` : +26, +6, −1 o). Refusés : ramener le Volcan à son image de TT1.

## Décisions laissées à Nathan
- Les trois relèvements ; le halo au Volcan (jusqu'ici réservé à la nuit et au néon).
- L'entrée du Volcan dans la rotation reste un lot à part (inchangé).

## Vérifié / non vérifié
Vérifié : `tsc -b`, tests de `apps/web` (99 fichiers), planche faite en rendu logiciel (SwiftShader), palier 3, qualité 2. CI, premier run (83a1082) : un seul échec, hors de la zone du lot — `jeu fictif (3/3)`, `packages/sim/test/variete365.test.ts` (« temps de génération mesuré » : `expected 4864.79 to be less than 4500`, run 50508603944) ; le diff ne touche rien de `packages/`, et le test passait en local ; relancé par ce commit (règle d'arrêt : s'il échoue encore, Nathan tranche). Non vérifié : le rendu sur un vrai téléphone et sa vitesse (le halo et 900 braises sont à regarder sur un appareil modeste).

## Pour les joueurs
rien
