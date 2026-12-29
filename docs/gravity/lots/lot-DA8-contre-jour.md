# Lot DA8 (plateforme) — Gravity : le contre-jour, la nouvelle interface et la cover

## Essayer en deux clics
Ouvrir un lien, toucher « Jouer ».
| quoi | lien |
|---|---|
| un thème (touche **T** : le suivant) | [Forêt](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?theme=foret&debug) · [Nuit](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?theme=nuit&debug) · [Glace](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?theme=glace&debug) · [Néon](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?theme=neon&debug) · [Usine](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?theme=usine&debug) |
| un mode | [avion](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?mode=avion&debug) · [onde](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?mode=onde&debug) · [ressort](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?mode=ressort&debug) |
| un danger | [scies](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?danger=scies&debug) · [sols fragiles](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?danger=fragiles&debug) · [lasers](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?danger=lasers&debug) |
| le robot joue | [robot](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?robot&debug) |
| le passage entre deux thèmes | [Forêt puis Usine](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/?jour=2026-11-17&morceau=18&robot&debug) (la frontière arrive au bout de deux secondes) |
| une partie normale | [partie du jour](https://playdujour-recette--pr-478-4vaxnjtn.web.app/gravity/) |

`?debug` montre en bas à droite « Avant / Après », les images par seconde et « Copier ». « Avant » remet l'ancien rendu du monde, pas l'ancienne interface.

## Livré
- **Cinq décors** : les paysages de Jump, repeints dans les couleurs de la référence, en plans avec parallaxe, à la demande. Les formes et les outils sont partagés (`@cdj/visuels/decors`) : le JavaScript construit de Jump est identique à l'octet.
- **Passage d'un thème à l'autre** : les ciels fondent pendant que la frontière traverse l'écran ; les blocs gardent leur frontière exacte.
- **Blocs et lumière** : corps presque noirs, le même liseré au plafond et au sol, un dégradé depuis chaque surface où l'on court, ombre portée, halos du héros, des gemmes et des portails, petits détails sans pointe.
- **Dangers** : rouge et forme inchangés, un cerne sombre plus épais, dans le vide seulement (0,05 case).
- **La partie** : score, multiplicateur et bonus à gauche ; médaille visée et pause à droite ; rien au centre ; une seule annonce, en bas. Distance et pièces dans la pause et à l'arrivée. En portrait, sol et plafond vont jusqu'aux bords.
- **Tous les écrans du kit** en variante douce, « Encore … points pour l'Or » (fr et en), ambiances claire et nuit.
- **La cover** : carte du portail (256 et 508 px), et redessinée en aplats pour l'accueil du jeu et le profil.

## Captures (`docs/gravity/captures/DA8/`)
- Avant, après, référence, par thème : ![thèmes](../captures/DA8/1-themes-avant-apres-reference.jpg)
- Modes et dangers, avant et après : ![modes](../captures/DA8/2-modes-et-dangers-avant-apres.jpg)
- Scie, sol fragile, laser (éteint, qui s'annonce, allumé) : ![dangers](../captures/DA8/7-dangers.jpg)
- Téléphone, avant et après, debout et couché : ![téléphone](../captures/DA8/3-telephone-avant-apres.jpg)
- Le passage de la Forêt à l'Usine : ![passage](../captures/DA8/4-passage-entre-deux-themes.jpg)
- Les écrans, ordinateur (clair, puis nuit) : ![ordinateur](../captures/DA8/5-ecrans-ordinateur.jpg)
- Les écrans, téléphone (clair, puis nuit) : ![téléphone](../captures/DA8/6-ecrans-telephone.jpg)

## Contrastes (testés sur toutes les couleurs du fond, passages compris)
| quoi | demandé | tenu |
|---|---|---|
| fond | 0,15 de luminance au plus | oui, par construction (la rampe) |
| héros, son halo compris | 3:1 | oui |
| pièces | 4:1 | oui |
| dangers : rouge ou cerne | 3:1, ramené à 2,36:1 avec l’accord de Nathan | 2,36:1 au moins |
| blocs qui changent : plein, s'annonce, revient | qu'ils ressortent | 4:1 au moins |
| bloc absent (un contour, dessin inchangé) | qu'il ressorte | 2,7:1 au moins sur le ciel, **1,5:1 sur le reflet le plus clair du paysage** |

## Poids (gzip)
| ligne | avant | après | plafond |
|---|---|---|---|
| `gravity.jsCss` | 45 403 o au budget | 47 367 o | 48 Ko (marge 633 o) |
| `gravity.demande` | 208 360 o | 216 760 o | 236 Ko |
| `gravity.decors` | — | 9 272 o | 20 Ko |

Les lignes de Jump ne bougent pas.

## Écarts avec les références
- **Contour des dangers sans filet papier** : essayé, puis retiré à la demande de Nathan (« on dirait une image mal détourée »). Comparaison : ![contour](../captures/DA8/8-contour-des-dangers.jpg) — à gauche le premier jet, au milieu **la version retenue**, à droite un filet rouge clair, écarté.
- **Portrait** : la médaille visée est sous la pause ; la référence ne la montre pas.
- **« Plein écran » n'est plus en partie** : il reste à l'accueil et dans la pause.
- **Glaçons** plus courts et plus ronds que sur la référence, comme demandé.
- **Petite carte du portail** : la cover est foncée, le texte foncé des autres cartes ne s'y lirait pas. Il passe en clair, sur le voile des grandes cartes ; la charte le note (révision 26). À juger par Nathan.
- **Accueil du jeu et profil** : un dessin en aplats d'après la cover, pas l'image elle-même (la fiche impose un SVG sans image, comme Tower et Blocks).
- **Partage** : seuls le portail, Track et Jump ont une image de partage, dessinée par la CI. Tower et Blocks n'en ont pas, Gravity non plus.
- **Réglages** : le bloc « Commandes » garde ses cadres, comme dans Blocks (écran commun).

## Tests
- **Nouveaux** : `contreJour.test.ts` (contrastes, passage, contour, détails, dessins inchangés), `interface.test.ts` (rien d'utile dans les rangées des plaques, l'annonce), `habillage.test.ts` ; parcours `interface.spec.ts` (la partie du robot à cinq tailles, aucune plaque sur le jeu) et `variante-douce.spec.ts` (axe sur chaque écran, deux ambiances).
- **Modifiés**, avec leur raison :
  - `essais.spec.ts`, `dangers.test.ts`, `identite.test.ts` : l'annonce est une seule plaque d'une ligne, le panneau prend les nouveaux ciels.
  - `partie.spec.ts` : la médaille de l'arrivée est celle de la variante douce.
  - `ecrans-kit.spec.ts` : tailles de la variante douce (écrans agrandis dès 1 700 × 900, arrivée de 400 px, 7 px entre deux boutons au téléphone) ; l'ancien kit reste vérifié par « Cibles ».
  - `rendu.test.ts` : le constructeur du monde, le thème lu dans le ciel, quatre fichiers de plus sous les mêmes règles.
  - `doux.test.ts`, `jetons.test.ts`, `applications.ts` : Gravity activé, sa feuille de jetons générée, l'outil `?debug` en français.
  - `illustrations.test.ts`, `decors.test.ts` (Jump) : une règle de plus chacun.

- **Un seul rendu par image** (`scene.ts`) : l'outil d'essai faisait dessiner des centaines d'images d'un trait, que le rendu logiciel de la CI mettait plus de 20 s à écouler (deux parcours rouges à la première CI). 
- **Un délai relevé, mesuré** : l'attente de l'arrivée passe de 5 à 20 s dans `essais.spec.ts` et un test de `partie.spec.ts` (`ARRIVEE`), comme leurs voisins. Le jour d'essai n'est pas figé, le jeu y termine d'un trait le calcul des seuils : sur un cœur partagé, 4,5 à 7,1 s sur `main`, 4,2 à 5,3 s avec ce lot. Aucune assertion n'a changé. En production le jour a son fichier.
- **Un échec passager hors du lot** : `tactile.spec.ts:79` de Track (« pause, reprise au point de contrôle… au toucher », `Expected > 153, Received 133`), rouge à la première CI (run 52510974145), vert à la suivante sans rien y changer.
- **Constat hors du lot** : `apps/blocks/e2e/varianteDouce.ts`, importé par `partie.spec.ts`, **ne tourne pas en CI** (`--test-list` ne retient que les tests écrits dans le fichier nommé). Même remède : en faire un vrai spec, déclaré dans la fiche de Blocks.

## Non vérifié
- **Un vrai téléphone** : la fluidité (60 images par seconde visées), les couleurs en plein soleil, l'encoche d'un iPhone. Ici le rendu est logiciel : ses images par seconde ne disent rien.
- Firefox et WebKit ; la manette et un lecteur d'écran à la main (les règles d'axe passent).
- La petite carte du portail avec le vrai serveur : Gravity est `off`, elle a été regardée dans une page montée à la main.

## Pour les joueurs
rien
