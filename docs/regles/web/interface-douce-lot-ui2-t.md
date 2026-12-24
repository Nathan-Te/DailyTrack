# La variante douce dans Track : l'arrivée et la course (lot UI2-T)

> Le renvoi est dans [`apps/web/CLAUDE.md`](../../../apps/web/CLAUDE.md), « Interface Du Jour ». Grammaire : charte `docs/plateforme/identite.md` § 9 et § 14 ; mode d'emploi : `docs/plateforme/variante-douce.md`. Lot : `docs/lots/lot-UI2-T-interface-douce.md`.

**Activation** : `<body data-dj-doux="track">` (`index.html`) et `@cdj/ui/src/doux.css` importé par `main.ts` après les feuilles du jeu. L'ambiance (claire ou nuit) est celle du portail ; CrazyGames : claire. Cette page remplace, pour l'arrivée et la course, les règles des lots I4 et I4b (voile à rayures, cadres noirs, étiquette asphalte, liseré de livrée).

## La course
- **Plaques douces** foncées et opaques (`--doux-plaque`) : leur contraste ne dépend pas du thème. Boutons du haut groupés en une barre (`#menu`) ; bande du centre de 34 px ; vitesse en mono.
- **Une seule médaille visée** dans `#medals`, la prochaine, au circuit du jour comme en campagne (`.campagne-cibles__ligne[data-medaille]`, une seule).
- **Commandes tactiles** translucides (`--doux-doigt`), « GAZ » à la couleur d'action ; places et tailles toujours données par `buttonRects` (`touch.ts`).

## L'arrivée (`#finish`, campagne et circuit du jour)
- **Panneau de côté** (`.doux-panneau`), en bas en portrait ; la piste reste visible. La barre des jeux devient deux plaques. Ordre : légende, médaille et temps, puces, rang, échelle des quatre médailles (« à viser » sur la prochaine), partage, actions (collées en bas quand le panneau défile), « Jeu suivant ».
- **Une seule action forte** : « Suivant » (le numéro du circuit est posé par la feuille, `data-suite` : le texte du bouton ne change pas), « Recourir » au circuit du jour. L'envoi du pseudo reste en creux.
- **La fête** : le chrono défile (0,8 s, après le ralenti, un toucher le pose ; jamais sans les effets de fête), la pastille tombe avec son reflet, confettis, sons et déblocages inchangés.
- **Chargé à la demande** (`arriveeEcran.ts` et `.css` : feuille, échelle, chrono), préparé à chaque départ (`startAttempt`) : rien au premier écran.
- **Le cadre est partagé avec le Salon et la rediffusion**, qui gardent l'étiquette asphalte : `arriveeUi.ts` pose `doux-panneau`, `salonArrivee.ts` repose `etiquette dj-sombre`. La mise en panneau est écrite sous `#finish.cadre:has(.doux-panneau)`.
