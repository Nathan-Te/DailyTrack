# Caméra du niveau du jour (lot JCG11)

> **Lot JCG12 : l'anticipation est coupée** (`geometrieOn = false`, jour et campagne). Retour de Nathan : sursauts de la caméra au-dessus des ressorts. Mesure sur les 48 niveaux de la campagne : 293 changements brusques de sens et 46 tuiles/s avec elle, 59 et 20 sans. La suite décrit le code, gardé mais inactif.

Règle : `apps/jump/CLAUDE.md`, « Caméra du niveau du jour (lot JCG11) ». Chiffres du lot : `docs/jump/lots/lot-jcg11-camera-du-jour.md`.

## Ce que fait la caméra
- **Entrées** : la grille du niveau (`Level`), l'état de la partie (`AttemptState` : position, vitesse, contacts, éléments mobiles) et les réglages de la session. **Jamais** la preuve de l'auteur, une rediffusion, un fichier figé.
- **Au sol** : rien (on ne devine pas ce que le joueur va décider) ; l'image se resserre doucement (`zoomRetour`).
- **En l'air** : toutes les 4 pas de simulation (30 Hz, 0,23 ms par estimation), on rejoue **sur 1,5 s** le personnage sous quelques commandes simples, avec la vraie physique, jusqu'au prochain sol ou à la mort :
  - en chute : continuer comme il va ; lâcher la direction ;
  - en montée : continuer ; **grimper** vers le dernier mur touché ou de mur en mur (saut tenu, relâché 3 pas sur 22 : le rythme d'un joueur qui enchaîne les sauts muraux ; on ajoute 1,5 tuile, le grimpeur simulé est moins habile) ; un danger qui le tuerait en route ne l'arrête pas (le joueur qui se retient dans un puits hérissé de pics ne meurt pas : c'est le fond qu'il faut montrer).
- On garde le plus haut, le plus bas et la fin du saut le plus lointain vers la droite ; `cadre` (partagé avec la campagne : `vueCadre.ts`) fait le reste : l'image se décale puis s'élargit (jusqu'à ×2,5), le personnage reste dans l'image et sous la bande des plaques. Un saut ordinaire (même sol, quelques tuiles) ne la bouge pas : la zone morte de `camera.ts` s'en charge.

## Pourquoi la campagne garde le trajet de la preuve
La preuve donne l'**intention** (où le joueur ira, avant le décollage) ; la grille donne ce que le personnage peut faire, pas ce qu'il fera. Avec le trajet : zéro saut à l'aveugle au décollage, 15 à 26 % du temps élargi sur les niveaux du jour (mesuré). Avec la grille : l'arrivée est cadrée **dès que le personnage est parti**, pas avant (décision d'un saut volontaire). Les deux partagent le même cadre et la même caméra (`camera.ts`).

## Mesurer
`npm run jour:aveugles -w @cdj/jump-sim -- --jours 400 --themes foret,usine` (hors CI) : avant / après, aux instants 0, 0,25 s et 0,5 s après le décollage, et le confort. `jour:commandes` : les sauts à l'aveugle d'un jour et les commandes de la preuve (captures : `apps/jump/e2e/captures-lot-jcg11.spec.ts`). **Toute modification de `vueGeometrie.ts` ou de `camera.ts` se remesure** ; la copie de la caméra pour les outils est `tools/relecture-camera.ts` (`campagneCamera.test.ts`).

## Retouche du lot JM1 : la chute dézoome peu
Retour de Nathan : l'image s'élargissait constamment en tombant et pendant la redescente d'un saut (image élargie de plus de 1,2 pendant 31 % du temps sur 20 niveaux, écran de téléphone). `vueGeometrie.ts` borne maintenant le plus bas qu'il cadre (`ZOOM_BAS_MAX` = 1,25) : vers le bas l'image se décale et suit la chute ; 11 % du temps élargi de plus de 1,2. Contrepartie mesurée : sauts encore à l'aveugle 0,25 s après le décollage 65 % (25 % avant, 88 % sans anticipation) : la cible de JCG11 n'est plus tenue pour les atterrissages très bas, le choix est celui de Nathan (`ZOOM_BAS_MAX` dans `vueGeometrie.ts`, 1 = jamais d'élargissement vers le bas, 1,5 = plus d'anticipation).

### Deuxième retouche JM1 : un délai, pas de pompage
Retour de Nathan : « encore trop de zoom / dézoom intempestifs, une sorte de délai ». Tout dans `vueGeometrie.ts` : le besoin doit durer 0,4 s avant que l'image s'élargisse (`ENTREE_PAS`), un élargissement minimal de ×1,12 et un décalage d'au moins 3,5 tuiles, un glissement lent (3 par seconde, 6 pour le décalage vertical), jamais plus étroite en plein vol, gardée 0,6 s après le dernier besoin atterrissage compris (`GARDE_PAS`). Mesure (`jour:aveugles`, qui compte maintenant les élargissements par minute) : image élargie de plus de 1,2 pendant 6 % du temps (11 % avant cette retouche, 31 % avant la première), un élargissement toutes les 21 s (8 s avant), max ×1,5. **Contrepartie : l'anticipation est presque nulle** : 88 % des sauts sans arrivée à l'image 0,25 s après le décollage (65 % avant, 88 % sans anticipation) ; c'est le choix demandé ; `ENTREE_PAS`, `GARDE_PAS`, `LISSE` règlent le compromis.

### Troisième retouche JM1 : la montée est bornée comme la chute
Retour de Nathan : en montant très vite, la caméra « fait n'importe quoi ». Même correctif que vers le bas, dans `vueGeometrie.ts` : l'étendue vers le haut est plafonnée à ×`ZOOM_BAS_MAX` (1,25) elle aussi, et le centre rendu est ramené par `gardeDansImage` pour que le personnage reste dans l'image visée (plus de bascule entre deux modes de `followCamera` pendant une montée rapide). Mesure (`jour:aveugles`, 20 niveaux forêt et usine, téléphone) : image élargie de plus de 1,2 pendant 4,9 % du temps (6,4 % avant), élargissement maximal ×1,25 (×1,48 avant). Test : cheminée de 44 rangées montée en sauts enchaînés.
