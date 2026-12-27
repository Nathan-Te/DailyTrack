# Les blocs jouets (lot DA3)

> Règle de `@cdj/visuels/jouets`, renvoyée par [`packages/visuels/CLAUDE.md`](../../../packages/visuels/CLAUDE.md). Maquettes : `docs/plateforme/maquettes/` (`maquette-tower.png`, `maquette-blocks.png`, `covers-avant-apres.png`).

## La description et les deux dessinateurs
- `jouets` (description, sans rendu) : la **forme** d'une pièce est le contour exact de la réunion de ses boîtes (`formeDe`), seuls les coins sont arrondis (`RAYON`) : rien ne se déborde, aucun joint entre les cases. Teintes (`teintesDe` : lumière, bas, bord), couleurs des familles par thème (`PIECES_JOUETS`), bouches (`boucheDe`), yeux (`disposerYeuxJouet`). Plus de contour noir.
- `jouets/canvas` est **le seul peintre** : chaque bloc est peint une fois et gardé ; Blocks le copie (`drawImage`), `jouets/three` en fait une texture : les deux images sont identiques. L'ombre portée est précalculée (`shadowBlur`).
- `jouets/decor` : dégradé, nuage, colline, phare, pour les décors des jeux (peu d'éléments, grands, toujours derrière les blocs).
- L'ancien style (`blocs`) reste tant qu'un jeu s'en sert.

## L'interrupteur
`JOUETS_EN_PRODUCTION` (`jouets`) vaut `false` tant que les six thèmes ne sont pas finis : les jeux chargent le style par un `import()` sous `VITE_PRODUCTION !== "1" || JOUETS_EN_PRODUCTION`. Recette et aperçus l'ont, la production non (`jouetsProduction.test.ts` de Tower et de Blocks). `?debug` : « Avant / Après » et « Copier » (images par seconde, palier).

## Lisibilité (tests `jouets.test.ts` du module et des deux jeux)
Les familles se distinguent entre elles, aussi en protanopie et deutéranopie simulées ; chaque pièce se détache du ciel, de la case, du plateau et de la plaque. Changer une couleur = repasser ces tests ; un seuil ne se relâche pas sans mesure.
