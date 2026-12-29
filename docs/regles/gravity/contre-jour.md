# Gravity : le contre-jour (lot DA8)

Références : `docs/gravity/maquettes/1-voulu-contre-jour.jpg`, `2-modes-et-dangers.jpg`, `3-interface.jpg`, `4-cover-gravity.jpg`. Présentation seule : rien ici ne touche `packages/gravity-sim`.

## Les couleurs (`apps/gravity/src/contreJour.ts`)
Une ligne par thème dans `CONTRE_JOUR`, la seule source :
- `rampe` : quatre teintes, de l'ombre à la lumière. Chacune est ramenée à la luminance de son cran (`CRANS` : 0,010 · 0,045 · 0,090 · 0,150) : **aucun pixel du fond ne dépasse 0,15**, quelle que soit la teinte écrite.
- `clarte` : la clarté du paysage, à l'œil contre la référence. `ciel` : cinq couleurs du haut au bas de l'écran.
- `corps` (les blocs, presque noirs), `lumiere` et `bord` (la lumière des surfaces et des côtés), `detail` (herbes, neige, boulons).

Le shader (`decors.ts`) ne lit que la **luminance** des paysages communs (`@cdj/visuels/decors`) et la passe dans la rampe. Rien n'est additif : un mélange n'est jamais plus clair que sa couleur la plus claire.

## Les seuils (`test/contreJour.test.ts`, sur toutes les couleurs, passages compris)
| quoi | seuil |
|---|---|
| le fond | luminance 0,15 au plus |
| le héros sur le fond, halo compris | 3:1 |
| une pièce sur le fond | 4:1 |
| un danger : le rouge **ou** le cerne sombre | 2,36:1 (accepté par Nathan ; c’est le plancher de ces deux couleurs, quel que soit le ciel ; 3:1 demanderait un filet clair, qu'il a refusé) |
| un bloc qui change, plein, qui s'annonce ou qui revient | 3:1 |
| un bloc absent (un simple contour) | 2,6:1 sur le ciel, 1,5:1 sur le reflet le plus clair |
| le liseré d'un bloc | 7:1 sur le bloc, 2,4:1 sur le plus clair des ciels |

Dans le fond : ni rouge de danger ni jaune du héros (30° de teinte, ou presque gris), rien de plat et clair qui ressemble à une plateforme, rien qui clignote. **Un seuil ne se relâche pas : le fond cède.**

## Le passage d'un thème à l'autre
La frontière traverse l'écran de droite à gauche : son avancement (`passage`) mène le fondu. Le ciel fond d'un bout à l'autre ; le paysage qui part s'efface dans la première moitié, celui qui arrive paraît dans la seconde (jamais deux à la fois). Les blocs gardent leur frontière exacte. Tout dépend de la caméra : la pause fige le fondu.

## La lumière et les détails (`lumiere.ts`)
- Le plafond reçoit la même lumière et le même liseré que le sol, le dessous des plateformes aussi. Une face qui porte une pique n'en reçoit pas : le danger se lit seul.
- **Rien de pointu** : le bout de chaque détail est plat ou rond (90° au moins), un glaçon fait moins de 0,3 case.
- Aucun détail à moins de `DISTANCE_DES_DETAILS` (1,3 case) de ce que liste `aEviter` : objets, portails, dangers, cases à mécanique.

## Le contour des dangers (`dessins.ts`)
Le rouge et son cerne ne changent pas. Derrière (`Z_CONTOUR` < 0), un cerne sombre qui dépasse de 0,05 case : les blocs le cachent, il ne se voit **que dans le vide**. La zone mortelle est celle de la simulation. Moins d'un dixième de case : au-delà, le danger paraît plus grand qu'il n'est.

**Jamais de filet clair autour d'un danger** (les planches de référence en montrent un) : en jeu, on aurait dit une image mal détourée.

## Ajouter un danger (lot GR8)
1. Son dessin, rouge (`HAZARD`) et cerné (`HAZARD_OUTLINE`), dans `dessins.ts`.
2. Son contour : `dessinContourDe…()`, écrit avec `contour(trait)`, puis `this.contourner(mesh, "<nom>", dessinContourDe…)` dans `monde3d.ts`.
3. Sa place dans `aEviter` (`lumiere.ts`), s'il n'est pas déjà une case à mécanique.
4. Son annonce : `NOMS_DES_DANGERS`, clé `annonce.<danger>` en français et en anglais (« Nouveau : … », 48 signes au plus).
5. Le test : une ligne dans « le contour des dangers » (`contreJour.test.ts`) ; si le danger peut être dans les rangées des plaques, `test/interface.test.ts` échoue : c'est le générateur ou la plaque qui cède, à décider avec Nathan.

## Ajouter un thème
1. Son paysage dans `packages/visuels/src/decors/` (méthode : `docs/regles/jump/decors-et-lumiere-lot-da5.md`), puis sa ligne dans `PAYSAGES` (`decors.ts`).
2. Sa ligne dans `CONTRE_JOUR` ; ses détails dans `detailler` ; ses textes `theme.<id>`, `.meca`, `accueil.phrase.<id>`, `annonce.<id>`.
3. `npx vitest run --project sqlite apps/gravity`, puis `node scripts/budgets.mjs` (`gravity.decors` : 20 Ko pour tous les thèmes).

## L'interface de la partie
Aucune pièce, aucun danger, aucun portail à lire n'est dans les rangées 0 et 1 ni sous la rangée 10,5 : les plaques y tiennent (`hud.css`, hauteurs comptées pour un téléphone couché de 390 px). Une plaque de plus passe par les zones du kit et par `e2e/interface.spec.ts` (cinq tailles, la partie du robot).

## Allègement
Sous 45 images par seconde pendant 2 s (`cadence` de `@cdj/visuels`) : plus rien ne bouge dans le fond, les plans non `leger` disparaissent, la densité des pixels baisse. « Réduire les animations » fige le fond. La partie n'attend jamais les paysages : le ciel seul est là, puis un plan par image.

## Essayer
`?debug` : « Avant / Après » (l'ancien rendu du monde ; pas l'ancien HUD), les images par seconde, « Copier ». Jamais en production.
