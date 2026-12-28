# Décors et lumière (lot DA5)

> Renvoi : [`apps/jump/CLAUDE.md`](../../../apps/jump/CLAUDE.md), « Décors et lumière (lot DA5) ». Rapport : `docs/jump/lots/lot-da5-decors-et-lumiere.md`. Références : `docs/jump/maquettes/foret-2-plus-poussee.jpg`, `neon-2-plus-poussee.jpg`.

## Ce que fait le module
- **À la demande** : `main.ts` charge `src/course-decors.ts` si le thème est dans `THEMES_DECORES` (`decorsOption.ts`). La partie commence avec le rendu de base ; les décors se construisent une étape par image (4 ms au plus par tranche), puis prennent la place des anciens plans d'un coup. La course n'attend jamais.
- **Il n'importe rien de la partie, sauf des types** : la scène lui prête ses outils (`OUTILS`, `scene.ts`). Un import ordinaire redécouperait le premier chargement et ferait grossir `jump.jsCss`.
- **Ordre de dessin** : le terrain et les pièces, puis le fond du plus proche au plus lointain (la profondeur évite de peindre ce qui est couvert), puis les voiles, l'ombre portée, les halos. Tout est derrière les pièces.
- **Jamais de mélange additif** : un voile rapproche la couleur du fond de la sienne, donc aucun pixel n'est plus clair que la plus claire des couleurs déclarées. C'est ce qui permet de vérifier les seuils sur une liste de couleurs.
- **Allègement** : `decorLite` et `parallaxLite` (réglages d'avant) cachent les plans non `leger`, ce qui bouge et la moitié des détails. « Réduire les animations » fige l'horloge des décors.
- **Aucune condition de build** : même rendu sur Du Jour et sur CrazyGames (`test/decors.test.ts`).

## Donner sa ligne à un thème, pas à pas
1. **Un fichier `src/decors/<theme>.ts`** sur le modèle de `foret.ts` : des plans du plus lointain au plus proche. `fx` / `fy` = la parallaxe (0 : collé à l'écran), `horizon` = sa hauteur, `leger` = gardé avec les effets réduits, `coin` = calé sur un coin de l'écran, `fuite` = un sol en perspective, `mobile` = ce qui dérive ou respire. Tout tirage passe par `r()` (la graine du niveau), sur toute la largeur demandée : le fond ne se répète pas. Un plan au moins descend jusqu'à `BAS`.
2. **Ranger chaque couleur** : `ciel` (1,6:1 avec la face des plateformes), `corps` (les grandes surfaces, 1,45:1), `accents` (lune, fenêtres, lucioles : petites touches). Toutes : 3:1 avec le rouge des dangers et avec Jumpy ; sur un thème sombre, cela veut dire une luminance de 0,049 au plus. **Un thème clair (Désert) demande d'abord une décision** : ses seuils passent par le cerne.
3. **Aucun faux signal** : ni rouge de danger, ni jaune de Jumpy ou de l'étoile (30° de teinte, ou presque gris) ; rien de plat, large et clair qui ressemble à une plateforme.
4. **La ligne dans `LIGNES`** (`decors/lignes.ts`) : plans, couleurs, `sol` (couleur, force, profondeur du dégradé), `lisere`, `terrain` ; puis le nom dans `THEMES_DECORES`.
5. **Les détails** (`decors/terrain.ts`) : par `placeDecor`, à `DISTANCE` (1,5 tuile) de tout ce que liste `aEviter`. **Une mécanique nouvelle s'ajoute à `aEviter`.**
6. **Vérifier** : `npx vitest run --project sqlite apps/jump/test` (les seuils du jeu lisent `test/fonds.ts`, donc le nouveau fond), une ligne de plus dans `e2e/decors.spec.ts` (les pièces au pixel), `node scripts/budgets.mjs` (`jump.decors`, 20 Ko pour tous les thèmes ensemble ; `jump.jsCss` ne bouge pas), des captures (`e2e/captures-lot-da5.spec.ts`), puis un vrai téléphone.

## Outils
- `?rendu=ancien` : le rendu de base (aussi en production ; case de la page d'outils).
- `?debug` : panneau « Avant / Après », images par seconde (moyenne et 5 % les plus lentes), « Copier ». `__jump.decors` : `pret`, `actif`, `stats`, `comparer()` (pixels opaques des pièces, avec et sans), `mesurer()`.
- `course-essais.ts` : le dessin de `?debug` (boîtes, morceaux, trajets), sorti de `scene.ts` pour que `jump.jsCss` ne grossisse pas.
