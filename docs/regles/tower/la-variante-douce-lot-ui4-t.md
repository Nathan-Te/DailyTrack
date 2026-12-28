# La variante douce de Tower (lot UI4-T)

Mode d'emploi commun : `docs/plateforme/variante-douce.md`. Charte : § 14. Référence : `docs/tower/maquettes/avant-apres-tower.jpg`.

## Activation
`<body data-dj-doux="tower">` (`index.html`) ; `@cdj/ui/src/doux.css` importé par `accueil.ts` ; jetons de Tower dans `packages/ui/src/douxJetons.ts` (menthe `--dj-action`, `--tower-coeur`). Rubik Mono One : titres et chiffres seulement (elle n'a pas de minuscules : « m » se lit « M »).

## La partie
Plaques sombres `.doux-plaque` : commandes de course à gauche, hauteur · pièces · vies au centre, objectif et « Suivante » à droite ; paliers, rafales, tampons et aide dans la même grammaire. Boutons tactiles `.doux-doigt` (« Tourner » en `--action`), aux places et tailles réglées par le joueur.
« Suivante » (`suivanteJouet.ts`) dessine la pièce en style jouet de `@cdj/visuels`, yeux compris, **même quand le style jouet de la scène est éteint** ; les repères d'effet restent.

## L'arrivée
Panneau sur le côté ; en portrait, en bas, et la caméra monte la tour au-dessus (`scene.arrivee`, affichage seulement). Ordre : médaille et hauteur, « Encore … pour … », étiquettes, « Rejouer » (seule action forte), classement, puis le reste en défilant. Un toucher ou une touche termine les animations. « Jeu suivant du jour » est en creux (`base.css`).

## Ce qui empêche le retour de l'ancien
`apps/tower/test/interface.test.ts` (ni coque, ni stries, ni contour d'encre, ni couleur en dur dans les feuilles) ; `apps/tower/e2e/accessibilite.spec.ts` (axe, clair et nuit).
