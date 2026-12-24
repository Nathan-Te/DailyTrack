# Jump — la variante douce : l'arrivée et la partie (lot UI2-J)

Règle détaillée de la section « Variante douce (lot UI2-J) » de `apps/jump/CLAUDE.md`. Le socle : `docs/plateforme/variante-douce.md`, charte § 9 et § 14. Maquette : `docs/jump/maquettes/interface-moderne.html`, variante A.

## Activation
- `<body data-dj-doux="jump">` (`index.html`), `@cdj/ui/src/doux.css` puis `./arrivee.css` après les feuilles du socle et du jeu (`boot.ts`). L'ambiance (claire ou nuit) suit `cdj:ambiance`, sinon l'appareil ; CrazyGames : claire.
- Les autres écrans (menu, campagne, classement, pause, réglages, Look, archives) ne sont pas refaits : ils gardent l'étiquette jaune jusqu'à leur lot.

## Les deux arrivées (`arrival.ts`, `campagne/course-campagne.ts`, `arriveePieces.ts`, `arrivee.css`)
- Un `.doux-panneau` sur le côté (en bas en portrait), le niveau visible derrière un aplat uni (`--dj-voile`).
- Ordre : légende, **pastille et temps en grand**, puces (record, morts, place), « Encore {écart} pour {médaille} » (`encore`, calculé sur le temps de cet essai), échelle des quatre seuils, puis le reste.
- **Une seule action forte** : « Suivant » (campagne) ou « REJOUER » (jour). Tout le reste est en contour ou à plat (la carte d'un objet débloqué et le jeu suivant du jour aussi). Les boutons restent collés au bas du panneau quand il défile.
- Sur un téléphone couché, l'échelle est masquée au défi du jour seulement.
- « Un toucher passe tout » (`passerAuToucher`) : la pastille et les étoiles se posent, rien n'est avalé. Les étoiles qui tombent, le son et le déblocage d'un objet sont gardés.
- Un texte d'arrivée nouveau se pose dans les deux catalogues ; l'article français change avec le métal (`arrivee.encore.<medaille>`).

## La partie (`hud.css`, `campagne.css`)
- Des plaques **foncées et opaques** (`--doux-plaque*`) dans les deux ambiances : à gauche un seul groupe de boutons, au centre chrono · point de passage · écart · étoiles, à droite **la prochaine médaille seule** et les morts.
- En campagne, les quatre `li` de `#campagne-cibles` restent ; seule `.campagne-cible--visee` se voit (la plus facile ni gagnée ni dépassée).
- Commandes tactiles translucides (`--doux-doigt*`), SAUT à la couleur du jeu ; **places et tailles posées par `touchUi.ts`, inchangées**.
- Rien de nouveau sous la bande du haut : un élément ajouté au HUD va dans la bande ou dans `#hud-droite`.
- Contrastes des plaques et des flèches sur les six thèmes : `test/themes.test.ts`.

## Dans un panneau : ce qui trompe
- Les jetons `--dj-encre`, `--dj-papier`, `--dj-creme` y renvoient au panneau (nuit : sombres). Un bloc à fond toujours sombre (`.lkd`, la carte de déblocage) les redéfinit (`arrivee.css`).
- `[data-dj-doux] .doux-panneau` pose `display: flex` : un panneau qui se cache par `hidden` doit redire `display: none` (`.bandeau[hidden]`).
