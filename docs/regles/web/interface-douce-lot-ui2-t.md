# La variante douce dans Track : tous les écrans (lots UI2-T et UI3-T)

> Le renvoi est dans [`apps/web/CLAUDE.md`](../../../apps/web/CLAUDE.md), « Interface Du Jour ». Grammaire : charte `docs/plateforme/identite.md` § 9 et § 14 ; mode d'emploi : `docs/plateforme/variante-douce.md`. Lots : `docs/lots/lot-UI2-T-interface-douce.md`, `docs/lots/lot-UI3-T-interface-douce.md`.

**Activation** : `<body data-dj-doux="track">` (`index.html`) et `@cdj/ui/src/doux.css` importé par `main.ts` après les feuilles du jeu. L'ambiance (claire ou nuit) est celle du portail, sinon le réglage de l'appareil ; CrazyGames suit de même le réglage de l'appareil (lot TR7 : script posé par `vite.crazygames.config.ts`). **Cette page remplace, sur tous les écrans, l'habillage « Cartouches » des lots I4 et I4b** (voile à rayures, cadres noirs, étiquette asphalte, liseré de livrée, ombres dures) : `test/interface.test.ts` empêche qu'il revienne (seules exceptions : le fond derrière le canvas, les échantillons de peinture du Garage, la page d'administration).

## La course
- **Plaques douces** foncées et opaques (`--doux-plaque`) : leur contraste ne dépend pas du thème. Boutons du haut groupés en une barre (`#menu`) ; bande du centre de 34 px ; vitesse en mono.
- **Une seule médaille visée** dans `#medals`, la prochaine, au circuit du jour comme en campagne (`.campagne-cibles__ligne[data-medaille]`, une seule).
- **Commandes tactiles** translucides (`--doux-doigt`), « GAZ » à la couleur d'action ; places et tailles toujours données par `buttonRects` (`touch.ts`).

## L'arrivée (`#finish`, campagne et circuit du jour)
- **Panneau de côté** (`.doux-panneau`), en bas en portrait ; la piste reste visible. La barre des jeux devient deux plaques. Ordre : légende, médaille et temps, puces, rang, échelle des quatre médailles (« à viser » sur la prochaine), partage, actions (collées en bas quand le panneau défile), « Jeu suivant ».
- **Une seule action forte** : « Suivant » (le numéro du circuit est posé par la feuille, `data-suite` : le texte du bouton ne change pas), « Recourir » au circuit du jour. L'envoi du pseudo reste en creux.
- **La fête** : le chrono défile (0,8 s, après le ralenti, un toucher le pose ; jamais sans les effets de fête), la pastille tombe avec son reflet, confettis, sons et déblocages inchangés.
- **Chargé à la demande** (`arriveeEcran.ts` et `.css` : feuille, échelle, chrono), préparé à chaque départ (`startAttempt`) : rien au premier écran.
- **Une seule action forte** vaut aussi à l'arrivée du Salon (« Rejouer » ; « Valider » en creux). La puce « Encore … pour le Diamant » est à l'encre, jamais à la couleur d'action.
- **La voiture reste entière** : `arriveeEcran.cadrer` (appelé à chaque image par `cadrerArrivee`) décale la vue (`setViewOffset`) à gauche du panneau, ou au-dessus en portrait quand il reste au moins 20 % de la hauteur.

## Les autres écrans (lot UI3-T)
- **Trois formes** : un **panneau** (`.doux-panneau` : jour, classement, archives, réglages, pause, aide, Salon, podium, Garage), des **tuiles** (`.doux-tuile` : menu, cartes de circuit), une **barre du bas** (`.doux-barre-bas` : écrans rares du menu). Une carte posée hors d'un panneau porte `doux-tuile` : sans cela ses jetons ne suivent pas l'ambiance.
- **Scène ouverte** : menu, campagne et Garage n'ont aucun aplat (`doux-sans-aplat`) ; les autres écrans ont l'aplat uni du socle (`--dj-voile`).
- **Menu** (`menu/menu.ts`) : une seule tuile d'action (« Circuit du jour » sur Du Jour, « Campagne » sur CrazyGames). Retour, titre et nom de la voiture en plaques.
- **Campagne** (`menu/panneauCampagne.*`) : panneau du haut (retour, prochaine voiture, compte, les dix coupes : numéro, nom, cinq pastilles, cadenas) ; en bas les cinq circuits et le panneau du circuit (quatre temps, « à viser » entouré, « Jouer »). Le texte pour lecteur d'écran s'ajoute en `.cp-lu` : **pas d'`aria-label`** qui remplacerait le texte visible.
- **Classements** : la grammaire du portail — podium en pastilles (`data-rang` 1 à 3), ta ligne `ligne--moi` qui reste à l'écran (collante).
- **Plaques de course** : `.plaque` (et `#board`, `#finale`, `#tuned`) redéfinit les jetons sur `--doux-plaque*` (`hud.css`).
- **Noms lus** : quand un élément a un `aria-label`, il contient son texte visible (axe, `label-content-name-mismatch`).
- **Vérification** : `e2e/accessibilite.spec.ts` passe axe sur chaque écran, en clair et de nuit. Captures : `CAPTURES=1 npx playwright test captures-lot-ui3` (et `captures-lot-ui2` pour l'arrivée).
