# Le Désert (lot JC2) — sixième thème, ses dangers et ses versions

Fiche de référence du lot JC2 de Jump. Les `CLAUDE.md` de Jump n'en gardent que le renvoi ; **la règle est ici**. Le rapport du lot (mesures, captures) est le README de la PR.

## Versions et bascule
- `JUMP_SIM_VERSION` **16** (`DESERT_VERSION`) : version 15 + sables mouvants (tuile `%`), tourbillons, statues à dards et scorpions. Un niveau sans rien de cela se joue comme en v15.
- `JUMP_GENERATOR_VERSION` **28** (`DESERT_GENERATOR`, identifiants `…-g28`), `MODULE_SIM_VERSION` 3 inchangée.
- **Bascule `src/bascules.json` : `{ depuis: "2026-12-21", generateur: 28 }`.** À décaler si la mise en production a lieu après le 20/12/2026 (la date doit être « demain au plus tôt » ce jour-là).
- **Aucun jour n'a été figé par ce lot** (décision de Nathan) : les jours du 18 au 20/12 (version JC1, g27) sont figés par la mise en production. L'aperçu de la PR ne peut pas les afficher.
- Sel des jours g28 : `DAILY_SALT_G28` (`daily.ts`), choisi par mesure (365 jours : aucun niveau de secours, aucun morceau de retour avant 4 jours).
- Thème du jour : le Désert entre dans le sac des thèmes (`themeDuSac`) à partir de g28 ; les jours d'avant gardent leur sac de cinq. Sur 60 jours dès la bascule : 10 jours par thème.
- Références nouvelles : `daily-golden-v16.json`, `replay-golden-v16.json`, `replay-golden-desert-v16.json`. **Aucune référence plus ancienne n'a été régénérée.**

## Les dangers
- **Sables mouvants** (`%`, thème désert) — un sol. Presque immobile dessus (`|vx| < SINK_STILL_SPEED`, 96), Jumpy s'enfonce ; au bout de `SINK_TICKS` (150 pas, 1,25 s) il meurt (`DEATH_SAND`, « sable »). En courant, il remonte (`SINK_RECOVER` = 2 par pas) ; en l'air ou sur un autre sol, il est dégagé. **Pourquoi** : la seule mécanique qui punit l'attente, à l'inverse des pièges à horloge.
- **Tourbillon** — `tourbillon <id> <c0-c1> <r0-r1> <cycle> <décalage>` : une colonne de `WHIRL_WIDTH` (2) colonnes qui va et vient entre `c0` et `c1` et porte vers le haut (`WHIRL_FORCE` 100), à `WHIRL_MAX_SPEED` (144) au plus. Il ne tue pas. **Pourquoi** : un ascenseur qu'on attrape, pour monter et traverser.
- **Statue à dards** — `statue <id> <g|d> <col,rangée> <cycle> <décalage>` : un bloc plein qui crache, à chaque cycle (240 pas au moins), une salve de `DART_COUNT` (3) dards espacés de 30 pas. Un dard monte puis retombe (`DART_LIFT` 150, `DART_GRAVITY` 2, `DART_SPEED` 144) et disparaît au premier bloc plein. Il tue (`DEATH_DART`). **Autre rythme et autre trajectoire que les canons** : une salve en cloche, à passer dessous ou entre deux, au lieu d'un boulet droit régulier.
- **Scorpion** — `scorpion <id> <col,rangée> <décalage>` : un patrouilleur qui s'arrête `SCORPION_STOP` (144 pas) au moins à chaque bout. Les `SCORPION_WARN` (48) premiers pas il lève la queue (annonce, encore écrasable) ; ensuite le dard dressé tue (`DEATH_SCORPION`) et **ne s'écrase pas**. En marche, il s'écrase comme un patrouilleur.

Les canons et les patrouilleurs de JC1 vivent aussi dans le Désert (peaux « grès » et « scarabée »).

## Règles du générateur
- Les lignes `tourbillon`, `statue` et `scorpion`, et la tuile `%`, n'existent que dans des morceaux `theme: desert` ; `parseModule` lie les étiquettes (`sable`, `tourbillon`, `dard`, `scorpion`) au thème.
- La course d'un dard (`lane`) et celle d'un tourbillon ne passent ni sur un point de passage, ni sur un palier (`respawnProblems`, `palierProblems`) : la reprise reste sûre.
- La mécanique propre du thème (le quota de signature) est `sable`.
- Les catalogues de v15 et avant excluent les morceaux du Désert (`desertModuleIds()`) : **un jour d'avant la bascule se génère à l'identique**.

## Morceaux
*Lot JCG10 : aucun morceau n'a changé. Mesuré sur 400 compositions du Désert, les sauts à l'aveugle viennent des morceaux verticaux de tous les mondes (puits, plongeons, cheminées) et très peu des morceaux du Désert (`desert-tombeau` : sauts « devant », `desert-puits` : 3) ; la correction est la caméra de la campagne (`docs/jump/campagne-lot-jcg6.md`).*

Quatorze, dans l'ordre de `?bac=desert` (`BAC_DESERT`), avec l'exigence mesurée (1 à 5) de la variante jouée :

| Morceau | Dangers | Exigence |
|---|---|---|
| desert-gue | sables (respiration) | 1 |
| desert-dunes | sables (respiration) | 1 |
| desert-idole | dards | 1 |
| desert-temple | dards, sables | 2 |
| desert-arene | scorpion, dards | 2 |
| desert-tombeau | scorpion, dards, tourbillon, sables | 2 |
| desert-nid | deux scorpions | 2 |
| desert-ilots | sables au-dessus du vide | 3 |
| desert-scorpion | scorpion, sables | 3 |
| desert-relais | deux tourbillons | 3 |
| desert-sanctuaire | tourbillon, dards | 4 |
| desert-galerie | deux idoles | 4 |
| desert-tornade | tourbillon sur un gouffre | 5 |
| desert-puits | tourbillon, montée | 5 |

## Solveur
`tools/beam.ts` compte les horloges des tourbillons et des statues, met l'enfoncement et les ennemis dans la clé des états ; `tools/plats.ts` tient le sable et la course des dards pour des défis. Commandes : celles de [JC1](canons-et-ennemis-lot-jc1.md).

## Le côté jeu (`apps/jump`)
- `src/desert.ts` (logique pure : hauteur de sable dessinée, angle d'un dard, queue du scorpion), `src/course-desert.ts` (dessin, chargé à la demande), `src/scorpionArt.ts`, `src/desertEvents.ts` (événements `dardAmorce`, `dardTir`, `scorpionDard`, `sableDebut`, `sableSort`, `tourbillonEntre`).
- Le thème (plein jour couleur sable, grès à briques et coulures de sable, grand soleil, dunes, ambiance « vent de sable ») est dans `packages/visuels`. Musique : « Caravane » (`jump-desert`, boucle générée par `musique/generateur/`).

## Thème clair (choix de Nathan)
- Le Désert est le seul thème clair : `Theme.contour` (la couleur du cerne des dangers). Présent, le jeu cerne les friables, passe en encre les points de passage et l'arrivée, fonce les fantômes, le vent et la lueur des statues.
- **Le contour de Jumpy (lot JCG8)** : sur le Désert **seulement**, les corps qui ne sont pas jaunes portent un **cerne sombre fin** (`Theme.contour`, 0,08 tuile, `creerPersonnage({ contour })` dans `scene.ts` ; `cerneVisible` de `tenueJoueur.ts` : le cerne se montre quand la teinte du look n'est pas le jaune de départ). Le jaune de départ, lui, se juge directement à 3:1 sur les sols (le ciel et le plan de sable en sont dispensés) ; les huit couleurs de corps sont **de nouveau dans le test de contraste** (`test/lisible.ts` : `lisibleCorps`, `cerneDuCorps` ; `test/corpsDesert.test.ts`, `apparence.test.ts`, `themes.test.ts`), avec la règle ci-dessous (plein à 3:1, ou cerne à 3:1 du fond et plein à 3:1 du cerne). **La lisibilité passe avant le style.** Les cinq autres thèmes ne changent pas ; les fantômes, la traînée et l'effet de mort n'ont pas de cerne.
- Lisibilité (`apps/jump/test/lisible.ts`) : le plein atteint 3:1 sur chaque fond, **ou** son cerne l'atteint et le plein se détache à 3:1 du cerne. Les plans du fond sont plus clairs que les tuiles (au même écart qu'ailleurs, à l'envers), et les bandes sombres (tapis, glace) peuvent trancher avec le ciel. Les cinq autres thèmes gardent leurs règles à l'identique.
- Un fond de luminance entre ≈ 0,05 et ≈ 0,11 ne convient à aucune des deux règles : les tuiles du Désert restent au-dessus.
- Le rouge reste aux dangers, l'annonce est neutre, aucune secousse de caméra, dans un carnage les sons des dangers du héros sont deux fois plus bas. Les morts `dard`, `scorpion` et `sable` comptent dans le Carnage.
- **`?bac=desert`** : les quatorze morceaux de bout en bout, avec points de passage, dans le thème désert ; aucun temps envoyé. Page d'outils : « Désert ».
- Tests : `test/desert.test.ts` (jeu) ; `packages/jump-sim/test/desert.test.ts` (simulation, rediffusion, collisions).
