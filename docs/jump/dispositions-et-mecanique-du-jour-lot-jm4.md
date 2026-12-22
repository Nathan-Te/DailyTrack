# Dispositions et mécanique du jour (lot JM4, simulation v21, générateur g32)

README du lot : `docs/jump/lots/lot-jm4-dispositions-et-mecanique-du-jour.md`. La physique ne change pas : la version 21 sépare les niveaux de g32 de ceux de g31 (`version 21` dans le niveau). Les jours d'avant gardent le composeur glouton, les références v3 à v20 sont intactes ; bascule au calendrier (`src/bascules.json`).

## La mécanique à l'honneur (`dispositions.ts`)
- **Six familles** : `mobile`, `mural`, `gravite`, `canon`, `ennemi`, `danger` (`MECANIQUES_DU_JOUR`, ordre du sac : ne pas réordonner). Étiquettes de chacune : `ETIQUETTES_MECANIQUE` ; pour `danger`, la mécanique du thème compte aussi.
- **Sac** : `mecaniqueDuJour(jour)` (`themeDuSac` de `@cdj/core`, sel propre) : jamais la même deux jours de suite ; indépendant du thème.
- **Trois temps** (`mecaniqueTenue`) : au moins `TEMPS_MECANIQUE` (3) morceaux ; le premier est une découverte (exigence ≤ 3), le deuxième au moins aussi dur, le dernier au moins aussi dur que le premier **et** combine la mécanique à autre chose.
- **Les autres familles à part** (`FAMILLES_SPECIALES`) : un seul morceau (`HORS_MECANIQUE_MAX`) ; un jour sans élément de thème n'en pose toujours aucun (lot 26).
- **Annonce** : `level.mecanique` est la mécanique **tenue par le niveau rejoué**, sinon `null`. Accueil et pause (`apps/jump/src/mecaniqueUi.ts`) ne montrent rien si `null` : un jour de repli ou un niveau de secours n'annonce rien.

## Les quatre formes
`FORMES` : `montee` (3 morceaux qui grimpent de 3 rangées au moins, 18 en tout, groupés), `choix` (deux portions dures : chacune a sa voie lente, prouvée par le solveur), `respiration` (un passage d'exigence ≥ 4 juste avant un morceau `respiration`), `final` (dernier tiers plus exigeant, dernier morceau d'exigence ≥ 4). Une ou deux formes par jour (`COMBINAISONS`, `formesDuJour` : jamais la même combinaison deux jours de suite). `level.formes` : les formes **voulues et tenues**. Le plafond de hauteur passe à 80 rangées (`maxDailyHeight`), la caméra anticipe d'après la preuve (lot JCG11), sans changement.

## La composition (`composition.ts`)
On **choisit** (mécanique, thème, forme, quotas, durée) puis on **range** (jusqu'à `RANGEMENTS` = 60 ordres : trois temps, apprentissage, précision, parité des blocs alternés, hauteur, exigence). Passé `FORME_RELAX_AT` (480) tirages la forme est abandonnée, passé `MECANIQUE_RELAX_AT` (720) la mécanique.

## Mesure
`npm run measure:dispositions -- 120` (depuis `packages/jump-sim`, hors CI, ≈ 2 min) : ressemblance entre jours qui se suivent, part de la mécanique et des formes, difficulté, avant (v20) et après.
