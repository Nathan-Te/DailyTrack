# Décors et lumière (lots DA5 et DA6)

> Renvoi : [`apps/jump/CLAUDE.md`](../../../apps/jump/CLAUDE.md), « Décors et lumière (lots DA5 et DA6) ». Rapports : `docs/jump/lots/lot-da5-decors-et-lumiere.md`, `lot-da6-quatre-mondes.md`. Références : `docs/jump/maquettes/` (`foret-2-plus-poussee.jpg`, `neon-2-plus-poussee.jpg`, `glace-2-propose.jpg`, `usine-2-propose.jpg`, `nuit-2-propose.jpg`, `desert-2-propose.jpg`).

## Ce que fait le module
- **À la demande** : `main.ts` charge `src/course-decors.ts` (sauf `?rendu=ancien`) ; tous les thèmes ont leur ligne. La partie commence avec le rendu de base ; les décors se construisent une étape par image (4 ms au plus par tranche), puis prennent la place des anciens plans d'un coup. La course n'attend jamais.
- **Il n'importe rien de la partie, sauf des types** : la scène lui prête ses outils (`OUTILS`, `scene.ts`). Un import ordinaire redécouperait le premier chargement et ferait grossir `jump.jsCss`.
- **Ordre de dessin** : le terrain et les pièces, puis le fond du plus proche au plus lointain (la profondeur évite de peindre ce qui est couvert), puis les voiles, l'ombre portée, les halos. Tout est derrière les pièces.
- **Jamais de mélange additif** : un voile rapproche la couleur du fond de la sienne, donc aucun pixel n'est plus clair que la plus claire des couleurs déclarées. C'est ce qui permet de vérifier les seuils sur une liste de couleurs.
- **Allègement** : `decorLite` et `parallaxLite` (réglages d'avant) cachent les plans non `leger`, ce qui bouge et la moitié des détails. « Réduire les animations » fige l'horloge des décors. **Appareil lent (lot VP2)** : sous 45 images par seconde pendant 2 s, les décors passent seuls à cet allègement et la densité des pixels baisse (`cadence` de `@cdj/visuels`, comme Tower : `docs/regles/visuels/blocs-jouets.md`) ; le panneau `?debug` affiche « (léger) ».
- **Aucune condition de build** : même rendu sur Du Jour et sur CrazyGames (`test/decors.test.ts`).

## Donner sa ligne à un thème, pas à pas
1. **Un fichier `packages/visuels/src/decors/<theme>.ts`** (lot DA8 : partagé avec Gravity ; le Désert reste dans `apps/jump/src/decors/`) sur le modèle de `foret.ts` : des plans du plus lointain au plus proche. `fx` / `fy` = la parallaxe (0 : collé à l'écran), `horizon` = sa hauteur, `leger` = gardé avec les effets réduits, `coin` = calé sur un coin de l'écran, `fuite` = un sol en perspective, `mobile` = ce qui dérive ou respire (un « balancement » vertical négatif fait tomber la forme : la neige ; une « phase » de 2 la fait tourner autour de `(x, y)` : les engrenages). `decors/commun.ts` : ciel, étoiles, voiles, nuages, reliefs, et `px` / `ty` pour reprendre les positions d'une référence 1280 × 720. Tout tirage passe par `r()` (la graine du niveau), sur toute la largeur demandée : le fond ne se répète pas. Un plan au moins descend jusqu'à `BAS`.
2. **Ranger chaque couleur** : `ciel` (1,6:1 avec la face des plateformes), `corps` (les grandes surfaces, 1,45:1), `accents` (lune, fenêtres, lucioles : petites touches). Toutes : 3:1 avec le rouge des dangers et avec Jumpy ; sur un thème sombre, cela veut dire une luminance de 0,049 au plus. Un thème clair a d'autres seuils (plus bas) et demande d'abord une décision de Nathan.
3. **Aucun faux signal** : ni rouge de danger, ni jaune de Jumpy ou de l'étoile (30° de teinte, ou presque gris) ; rien de plat, large et clair qui ressemble à une plateforme.
4. **La ligne dans `LIGNES`** (`decors/lignes.ts`) : plans, couleurs, `sol` (couleur, force, profondeur du dégradé), `lisere`, `terrain` ; pour un thème clair `clair`, `ombre` et `halo`.
5. **Les détails** (`decors/terrain.ts`) : par `placeDecor`, à `DISTANCE` (1,5 tuile) de tout ce que liste `aEviter`. **Une mécanique nouvelle s'ajoute à `aEviter`.**
6. **Vérifier** : `npx vitest run --project sqlite apps/jump/test` (les seuils du jeu lisent `test/fonds.ts`, donc le nouveau fond), une ligne de plus dans `e2e/decors.spec.ts` (les pièces au pixel), `node scripts/budgets.mjs` (`jump.decors`, 20 Ko pour tous les thèmes ensemble ; `jump.jsCss` ne bouge pas), des captures (`e2e/captures-lot-da5.spec.ts`), puis un vrai téléphone.

## Les seuils d'un thème clair (le Désert, lot DA6)
- Dangers et pièces se lisent par leur **cerne** (`Theme.contour`) : chaque couleur du fond à 3:1 au moins du cerne.
- Grandes surfaces (ciel, corps) : **1,45:1 au moins avec la face des plateformes**, et **Jumpy à 1,35:1 au moins** (1,08:1 sur l'ancien ciel), disque du soleil excepté.
- **Toutes les couleurs du fond à 3:1 des fantômes foncés** (`OWN_GHOST_COLOR_CLAIR`, `FIRST_GHOST_COLOR_CLAIR`, `test/fantomes.test.ts`) : une luminance de 0,34 au moins. C'est la contrainte la plus serrée : avec Jumpy, le fond tient entre 0,34 et 0,48.
- Faux signal : le sable est entre le rouge et le jaune ; aucune couleur n'y est l'un ou l'autre **en vif** (saturation sous 0,6).
- Halos très faibles (`halo` ≤ 0,25), sous lesquels Jumpy garde 1,35:1 ; ombre portée brune et légère ; liseré et sol éclairé faibles (Jumpy à 3:1 sur la face éclairée).

## Les pièges par thème
- **Glace** : un petit glaçon ne se confond pas avec une stalactite qui tombe (aucun à moins de 3 tuiles, petits, sans pointe rouge) ; rien n'est posé sur la glace glissante (les détails du sol ne s'ancrent que sur un bloc ordinaire).
- **Usine** : ni lueur orange ni voyant rouge ; engrenages loin, sombres, à dents plates (pas des scies) ; lampes petites, pendues à un fil (pas des presses).
- **Nuit** : aucun carré ni rectangle clair dans le fond (un bloc de nuit) : fenêtres en arc, étoiles en losanges ; aucune chauve-souris.
- **Désert** : temple à fronton pointu, colonnes sans dessus plat et clair ; cailloux bas à facettes (pas des ennemis) ; les tourbillons sont dans `aEviter`.

## Ce qu'un nouveau thème livre dès sa création
Sa ligne dans `LIGNES` (le type l'exige), ses détails (`terrain.ts` : sol, sous plafond, dans la matière), ses seuils verts, un niveau dans `e2e/decors.spec.ts`, ses vignettes (`npm run campagne:vignettes`), et son coût de dessin sous celui de la Forêt.

## Outils
- `?rendu=ancien` : le rendu de base (aussi en production ; case de la page d'outils).
- `?debug` : panneau « Avant / Après », images par seconde (moyenne et 5 % les plus lentes), « Copier ». `__jump.decors` : `pret`, `actif`, `stats`, `comparer()` (pixels opaques des pièces, avec et sans), `mesurer()`.
- `course-essais.ts` : le dessin de `?debug` (boîtes, morceaux, trajets), sorti de `scene.ts` pour que `jump.jsCss` ne grossisse pas.
