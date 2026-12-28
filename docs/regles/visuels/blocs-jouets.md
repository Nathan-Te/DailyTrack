# Les blocs jouets (lots DA3 et DA7)

> Règle de `@cdj/visuels/jouets`, renvoyée par [`packages/visuels/CLAUDE.md`](../../../packages/visuels/CLAUDE.md). Maquettes : `docs/plateforme/maquettes/` (`maquette-tower.png`, `maquette-blocks.png`, `covers-avant-apres.png`).

## La description et les deux dessinateurs
- `jouets` (description, sans rendu) : la **forme** d'une pièce est le contour exact de la réunion de ses boîtes (`formeDe`), seuls les coins sont arrondis (`RAYON`) : rien ne se déborde, aucun joint entre les cases. Teintes (`teintesDe` : lumière, bas, bord), couleurs des familles par thème (`PIECES_JOUETS`), bouches (`boucheDe`), yeux (`disposerYeuxJouet`). Plus de contour noir.
- `jouets/canvas` est **le seul peintre** : chaque bloc est peint une fois et gardé ; Blocks le copie (`drawImage`), `jouets/three` en fait une texture : les deux images sont identiques. L'ombre portée est précalculée (`shadowBlur`).
- `jouets/decor` : les **formes communes** des décors, en Canvas 2D (dégradé, nuage, colline, phare, `pave`, `boule`, `galet`, `trait`, `montagne`, `arbre`, `soleil` avec son halo). `jouets/motifs/<thème>` : les objets propres à un thème (grue, mesa, manchot, temple…), composés de ces formes. Un décor reste calme : peu d'éléments, grands, rien de rouge vif ni de clignotant, rien qui ressemble à une pièce, toujours derrière les blocs.
- L'ancien style (`blocs`) reste tant qu'un jeu s'en sert.

## Les six thèmes et comment en ajouter un (lot DA7)
- **Tower** : `apps/tower/src/jouets/jouet<Thème>.ts` (à la demande) exporte un `ThemeJouet` (`toile.ts`) : plans `loin`, `milieu`, `sol`, des `vie` (petits éléments animés), `astre` et `ecran` en option. `decor.ts` assemble (parallaxe, voile d'altitude, étoiles, nuages, « Réduire les animations ») ; `ambiances.ts` porte les seules couleurs que les tests lisent (ciel, haut, lointain).
- **Blocks** : `apps/blocks/src/jouets-<thème>.ts` exporte un `FondJouet` (une image peinte une fois ; `s` = le sol, `u` = l'unité). Le sol est calé juste au-dessus du plateau des pièces en portrait (`reperes`, `jouets.ts`) ; en paysage, l'intérêt va sur les côtés.
- **Un nouveau thème** : ses motifs dans `jouets/motifs/`, un module par jeu, son entrée dans les tables de modules, ses couleurs de pièces et d'ambiance, puis les tests de lisibilité. **Un nouveau jeu** importe `jouets/decor` et les motifs, jamais le décor d'un autre jeu.
- **Poids** : un seul thème est chargé (le jour) ; chaque module s'appelle `jouets-…` pour être compté (`blocks.demande`, `mesure.mjs` de Tower).
- **Safari** : pas de `ctx.filter` (l'aurore est peinte en petit puis agrandie).
- **Pièces qui n'entrent plus** (Blocks) : grises, et `endormie(pose)` leur donne les yeux mi-clos.

## L'interrupteur
`JOUETS_EN_PRODUCTION` (`jouets`) vaut `false` tant que Nathan ne l'allume pas (les six thèmes sont finis depuis DA7) : les jeux chargent le style par un `import()` sous `VITE_PRODUCTION !== "1" || JOUETS_EN_PRODUCTION`. Recette et aperçus l'ont, la production non (`jouetsProduction.test.ts` de Tower et de Blocks, qui construit aussi avec la valeur à `true`). `?debug` : « Avant / Après » et « Copier » (images par seconde, palier).

## Lisibilité (tests `jouets.test.ts` du module et des deux jeux)
Les familles se distinguent entre elles, aussi en protanopie et deutéranopie simulées ; chaque pièce se détache du ciel, de la case, du plateau et de la plaque. Changer une couleur = repasser ces tests ; un seuil ne se relâche pas sans mesure.
