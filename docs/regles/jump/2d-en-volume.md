# La 2D en volume (lot DA4)

Référence : `docs/jump/maquettes/jump-2d-ajustee.jpg` (colonne « A, ajustée », niveaux 1-3 et 5-2 ; en bas, les poses de Jumpy).

## Le style
- Lumière en haut à gauche, toujours. Bord clair en haut et à gauche des plateformes, bord sombre en bas et à droite, ombre portée sur le fond (seulement sur les cases vides : elle ne doit jamais se lire comme une plateforme).
- Trait sombre autour de ce qui se touche ou se ramasse. Jamais autour du fond.
- Peu de matière, sans répétition ni alignement en colonnes (tirages par `hache` de la case).
- Fond en trois plans, de plus en plus pâle au loin, à la parallaxe actuelle.
- Jumpy : cube aux angles nets, grands yeux rectangulaires vers l'avant, **ni bouche ni joues**. Émotions par le regard : vers le haut (saut), yeux agrandis vers le bas (chute), fermés (raté).

## Où c'est
- `src/course-volume.ts` : l'entrée du morceau **à la demande** (`jump.volume`). `volumeDeScene(simple, mouvement).habiller(…)` remplace le sol, le décor, les pics et les drapeaux, puis passe le volume sur le reste (`volume/volume.ts`).
- `src/volume/` : `lignes.ts` (les couleurs par thème), `terrain.ts`, `pics.ts`, `fond.ts`, `jumpy.ts`, `peinture.ts`, `outils.ts` (`?debug`).
- **Le morceau n'importe aucune valeur du jeu** (seulement `three`, des types et `./volume/*`) : sinon Rollup découpe le morceau principal et `jump.jsCss` grossit. Ce qu'il lui faut arrive par `Outils` (`volume/prete.ts`), rempli par `scene.ts`.
- `scene.ts` prend la liste de l'ancien dessin (`ancien`) **juste après les pics, avant le premier élément du niveau** : déplacer cette ligne efface scies, presses et plateformes (testé).
- Tout est peint une fois au chargement (couleurs par sommet, morceaux de 24 colonnes) ; rien n'est recalculé par image.

## La bascule
Actif hors production (`VITE_PRODUCTION` ≠ `1`) et hors build CrazyGames ; `main.ts` attend le morceau **1 s au plus**, sinon l'ancien dessin. `?volume=0` : ancien dessin ; `?volume=simple` (ou « Réduire les effets ») : palier simple, sans ombre portée, matière ni lueurs. `?debug` : compteur d'images avec « Copier » et bouton « Avant / Après ». L'allumer en production attend les six thèmes.

## Ajouter un thème, pas à pas
1. Une entrée dans `LIGNES_VOLUME` (`volume/lignes.ts`) : trait, sol, profond, ombre, clair, garniture, pics (rouge réservé), ciel, lueur, trois plans. Un thème sans ligne garde l'ancien décor (et le nouveau Jumpy).
2. La matière du sol (`terrain.ts`) et la silhouette du fond (`fond.ts`), aujourd'hui « forêt » ou « néon ».
3. `npx vitest run apps/jump/test/volume.test.ts` : danger et jaune à 3:1 sur le ciel et les plans, plateformes à 1,45:1 au moins, rien hors de la collision. Ajuster la couleur, **jamais le seuil**.
4. Passer en revue `?bac=` et `?module=<id>&theme=<thème>` : sol, sol au plafond (gravité), chaque mécanique, arrivée.
5. Vérifier `?debug&hitbox` et le poids (`npm run build`, ligne `jump.volume`, 25 Ko au plus).
