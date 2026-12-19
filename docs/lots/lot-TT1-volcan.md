# Lot TT1 (Track) — Le thème Volcan

Neuvième thème de Track, **hors de la rotation du jour** jusqu'à la validation de Nathan. Fiche du thème (règles en vigueur) : `docs/track/theme-volcan-lot-tt1.md`. `SIM_VERSION` 14, `GENERATOR_VERSION` 24, golden, rediffusions et jours figés inchangés ; aucun jour ni aucune session du Salon ne change (le sac tire toujours `THEME_NAMES`).

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?theme=volcan`**, puis deux ou trois jours (`?theme=volcan&seed=2026-12-27`, `&seed=2027-01-05`). Sortir de la route dans un virage : **la lave est un vide**, retour au dernier point de passage, avec le grésillement de la lave. Le Salon d'essai : **`/track/?mode=salon&salonMinutes=2&theme=volcan`**. La page d'admin propose « Volcan (hors rotation) ».

## La planche
![Le Volcan, six vues avec la GT](img/tt1-planche.jpg)

En haut à droite, le saut au-dessus d'une coulée (signature `saut-coulee`). Outil : `node apps/web/e2e/captures-lot-tt1.mjs` (vues seules dans `img/tt1-*.jpg`). **Pas de variante de nuit** : le thème est déjà sombre et chaud. La chute n'a pas pu être saisie en image (la caméra quitte la voiture qui tombe) : la vue « route bordée de lave » la remplace ; la chute est à essayer en jouant.

## Ce qui est livré
- **Simulation** (`packages/sim`) : `THEMES.volcan` (bas-côtés de vide 30 %, routes sans rebords 40 %, relief, sauts, ni glace, ni terre, ni cuve), `THEMES_HORS_ROTATION`, `TOUS_LES_THEMES`, `themeDeRotation` (planning du jeu et du serveur : `PUT /api/admin/planning` refuse `volcan`) ; trois figures propres (`figuresVolcan.ts` : `saut-coulee`, `epingle-cratere`, `crete-cratere`, `since: 24`) ; `salonCircuit(session, impose)` pour le Salon d'essai.
- **Rendu** (`apps/web`) : palette, ciel, brume, lumière et post-traitement ; sol de lave lumineux (croûte, veines), talus de basalte ; décor plein (`decor/volcan.ts`, à la demande) ; horizon de cônes fumants ; cendres et braises ; bord vivant (panneaux « danger » clignotants avant les sauts, geysers de braise au passage, petites éruptions au loin) ; rebords de roche, route d'obsidienne gris violacé.
- **Son** : le grésillement de la lave à la chute (`"lave"`, `son/extension.ts`). Pas d'ambiance continue : le lot 56 l'interdit (`ambiances.test.ts`).
- **Outils** : la planche ; `vignettes-campagne.mjs -- --theme volcan --jours …` (vignettes de relecture, `img/vignettes-volcan/`, trois faites) ; l'outil lit le nombre de coupes du registre.

## Validation et tests
- **Pilote** : chaque figure du Volcan, chaque variante, deux sens, trois largeurs, par le pilote d'auteur et un pilote fictif ; **120 jours sur 120** se génèrent au Volcan sans circuit de secours (207 ms en moyenne, mesuré au lot ; 24 jours dans `volcan.test.ts`).
- **Pose et bas-côtés** : `decorPose.test.ts` et `terrain.test.ts` ajoutent 8 circuits du Volcan à leurs 8 circuits d'avant (rien ne flotte, rien ne perce la route, panneaux du bord vivant compris).
- **Contrastes** : `voitureModeles` (les 8 couleurs) et `persoLisibilite` (24 couleurs, finitions, liseré) parcourent les neuf thèmes ; ils ont trouvé un vrai écart (l'orange de Track sur la lave, ΔE 10,4) : la lave est passée à `#e07010` (ΔE > 12). `graphismes`, `post`, `finitionJeu`, `bord` connaissent la palette.
- **Mesure du décor** : `mesureDecor.mjs` compte le Volcan (`THEMES_DECOR`).
- **Test corrigé** (`crazygamesAucuneTrace.test.ts`) : son expression des chaînes revenait en arrière à n'en plus finir sur une apostrophe sans pareille d'une longue ligne (le code du générateur, déplacé par le lot dans le morceau `voiture` du zip) : 13 s au lieu de 30 ms, au-delà du délai en CI. Même sens, sans le retour arrière (le caractère quelconque n'accepte plus la barre oblique inverse, que la branche d'échappement prend déjà) ; vérifié sur des chaînes fautives.

## Budgets — deux relèvements proposés (à valider par Nathan)
| ligne | `main` | après le lot | plafond proposé |
|---|---:|---:|---:|
| `track.horsThree` (premier chargement) | 161 649 o | 162 510 o (+861, dont 175 pour le panneau corrigé) | 162 → **163 Ko** |
| `track.decor` (à la demande) | ≈ 14 462 o | 15 616 o (+1 154) | 15 → **16 Ko** |

Le premier chargement grossit des tables de palette que le premier écran lit (une entrée de plus dans chacune), des cônes de l'horizon et de la définition du thème ; le reste est à la demande. Raisons entières dans `docs/plateforme/budgets.md` (« Relèvements »). Refus : ne pas fusionner, ou un lot qui charge une palette à la demande.

## Décisions laissées à Nathan
- Les deux relèvements ci-dessus.
- **Musique** : aucune piste ajoutée (`musique/` n'est pas une zone de Track) ; la scène `theme:volcan` viendra avec l'entrée dans la rotation.
- **Sons** : pas d'ambiance continue (règle du lot 56), seulement la lave à la chute ; pas de son de geyser.
- L'entrée dans la rotation (déplacer `volcan` dans `THEME_NAMES` et la fiche, à partir d'un jour qui suit le dernier jour figé, avec une montée de `GENERATOR_VERSION`) et la coupe de la campagne : lots suivants.

## Correction d'un défaut d'avant le lot (demandée par Nathan dans la session)
En étendant l'échantillon du test de pose, ses dates tombaient sur le Stade du 06/12/2026 : le **grand panneau de virage du palier 1** (deux pieds à 2,7 m l'un de l'autre), planté à 16,6 m de l'axe, posait un pied sur le bas-côté d'herbe d'une autre portion du circuit, qui passe dans la cellule voisine (sa bande commence à 17 m). Désormais, quand la cellule voisine porte un autre bloc, le panneau rapproche ses pieds au milieu de la bande libre et **lève sa plaque au-dessus du gabarit de passage** (4,6 m, au-dessus de la plus haute des deux routes) ; ailleurs, rien ne change. Testé : `decorPose.test.ts` (ce circuit, palier 1 et ancienne scène, 0 faute, plaque levée) ; règle : `docs/regles/web/decor-regles-de-pose-lot-37.md`. Aucun résultat de course ne change.

## Pour les joueurs
- [Track] Un panneau de virage planté contre une autre portion du circuit ne pose plus son pied sur le bas-côté de celle-ci : sa plaque passe en hauteur. // A turn sign next to another stretch of track no longer stands on its verge: its board is raised overhead.
