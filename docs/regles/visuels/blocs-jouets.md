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
**Le style est actif en production depuis le lot VP2 (29/12/2026)** : `JOUETS_EN_PRODUCTION = true` (`packages/visuels/src/jouets/index.ts`). **Pour l'éteindre : `false` à cette ligne, et rien d'autre**, puis une mise en production ; les deux jeux reprennent l'ancien style (`blocs`). Ils chargent le style par un `import()` sous `VITE_PRODUCTION !== "1" || JOUETS_EN_PRODUCTION` ; `jouetsProduction.test.ts` (Tower, Blocks) construit la production dans les deux positions. L'ancien style se revoit par `?debug`, bouton « Avant / Après » (recette, aperçus, local ; `?debug` est fermé en production) ; « Copier » donne les images par seconde et le palier. Un petit lot retirera l'ancien style une fois la production stable.

## Le palier léger (lot VP2)
`@cdj/visuels/cadence`, commun à Tower et aux décors de Jump : sous 45 images par seconde pendant 2 s, le jeu passe **seul** au palier léger, une fois, sans retour. Un accroc isolé (chargement) ne le déclenche pas ; un appareil très lent (moins de 10 images par seconde) le déclenche aussi. Léger = moins de pixels (`densite`, aussi sur un écran de densité 1) et, dans Tower, plus de nuages ; les plans et les pièces restent. Toute mesure de coût compare les deux paliers avec `apps/tower/tools/mesure.mjs`.

## Lisibilité (tests `jouets.test.ts` du module et des deux jeux)
Les familles se distinguent entre elles, aussi en protanopie et deutéranopie simulées ; chaque pièce se détache du ciel, de la case, du plateau et de la plaque. Changer une couleur = repasser ces tests ; un seuil ne se relâche pas sans mesure.
