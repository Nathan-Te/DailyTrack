# Séquences techniques, transitions courtes, plafond des sauts longs (lot TC1, générateur v24)

Règle du générateur v24 (`GENERATOR_VERSION` 24, `GENERATOR_TECHNIQUES`, `rythmes.ts` ; `SIM_VERSION` 14 inchangée). La v23 et les versions d'avant restent dans le code (jours du registre, golden, rediffusions de référence identiques). Le Salon prend la v24 ; la campagne ne change pas (TCG11 la relira). Mesures : README du lot (`docs/lots/lot-TC1-sequences-techniques.md`) et `TECHNIQUES=1 npm run measure:generator`.

## Les séquences techniques (`figuresTechniques.ts`, `FIGURES_TC1`)
- Sept figures, `since: 24`, étiquette `enchainement` (lue par les poids de la v24) ; leurs noms : `FIGURES_TC1_NOMS` (figures.ts). Chacune suit les règles d'écriture de `figures.ts` (droite d'amorce, droite de sortie, un virage serré sur route étroite ou normale seulement, jamais deux serrés de suite : `toTight` resserre une route large).
  - `chicane-serree` (3 variantes) : serré, droite, serré ; serré, large, serré ; trois serrés qui alternent.
  - `epingles-enchainees` (3) : deux demi-tours en sens contraires (épingle serrée = deux serrés séparés d'une droite ; ou un demi-tour large).
  - `devers-contre-virage` (2) : dévers vers l'intérieur ou l'extérieur, une droite (un virage ne suit jamais un bloc penché), virage large, contre-virage serré.
  - `virages-en-pente` (2, poids 5) : virage qui descend puis virage qui remonte (`/-`, `/+`) : toujours un creux, jamais une crête (montée puis descente faisait décoller les pilotes fictifs les plus rapides au sommet).
  - `retrecissement-enchaine` (2) : virage large, route resserrée à 14 m (`reach`), puis serré(s) sur la route étroite ; `null` sur une route déjà étroite.
  - `revetement-enchaine` (2, `only` : Rallye, Campagne, Banquise, Col alpin, Canyon) : le revêtement change au milieu des virages (terre, glace ou sable selon le thème) et revient.
  - `saut-placement` (2, `jump`, technicité 2) : petit saut (un vide, réception un niveau plus bas) deux droites après un virage, trois droites avant le serré qui suit ; aucune plaque.
- Validées par le pilote : `figures.test.ts` (chaque variante, deux sens, trois largeurs). Mesurées seules (route normale) : 60 à 80 % du temps à plein gaz, contre 85 à 95 % pour la plupart des figures d'avant.
- Textes : `figureIntents.ts` ; catalogue du jeu `figures.<nom en camelCase>.titre/.quoi` (fr + en) ; `figureLabel` (scenarios.ts) les lit.

## Dans le générateur (generator.ts, v24 seulement)
- **Une séquence exigée un tirage sur deux** (`sequences` de `selectFigures`), à la place de la transition de la grammaire ; à budget égal, un tirage qui en a une l'emporte (+ 8). **Un jour technique en exige deux** (la seconde seulement si elle tient dans le budget, jamais le petit saut) et **n'exige ni le saut ni la transition de la grammaire**, ni portion rapide, ni la pointe du pilote (`FAST_PEAK`).
- **Virages serrés** : plafond du thème + `SERRES_EN_PLUS_24` (trois un jour technique, un les autres jours) ; toujours jamais deux de suite, jamais sur la route large.
- **Estimation** : `PENALITE_SERRE_24` (0,65 s par virage serré, `estimationCircuit`, `secondesFigure`) — mesuré : sans elle, le pilote dépassait l'estimation de 1,8 s en moyenne en v24 et la plupart des tentatives d'un jour technique sortaient trop longues au pilote.
- **Transitions courtes** (`liaison24`, `LIAISONS_24`) : entre deux figures, un virage large ou un S de deux larges qui tourne à l'opposé du dernier virage ; jamais dans les six blocs qui suivent une plaque, un super turbo ou un moteur coupé, jamais si la durée estimée n'en a pas la place (`place24`) ; deux qui tournent au plus par circuit (`MAX_LIAISONS_TOURNANTES`), `LIAISONS_BUDGET` gardé dans le budget. La règle du freinage après un boost (`secureBraking`) s'applique à elles comme au reste. `PlacedFigure.liaison` = les blocs de liaison posés devant la figure.
- **Plafond des sauts longs** (`sautsLongs`, technicite.ts : vide de deux cellules ou plus, vitesse minimale de 45 m/s ou plus, ou saut nourri par une poussée) : **aucun tiré librement, un seul un jour aérien** (`MAX_SAUTS_LONGS`). Une figure que le thème impose (signature, vedette, famille de blocs, figure exigée) n'ajoute au plafond que ce qu'elle pose au moins : quand elle a une variante sans saut long, la pose prend celle-là (`permisLongs`). La signature du Canyon (`paroi-long-saut`) en a toujours un.
- **Poids** (`POIDS_RYTHME_V24`, `POIDS_V24`, themesVersion.ts) : un jour technique pèse technique ×3, serrés ×1,5, séquences ×3, sauts ×0,5, sauts longs ×0,2, rapides ×0,3 ; aérien : sauts longs ×0,6 ; partout séquences ×1,5, sauts longs ×0,5.
- **Rythmes** (`rythmeDuJour`, rythmes.ts) : un cycle du sac sur deux, l'aérien devient technique (sauf si un jour voisin est déjà technique : jamais deux jours de suite le même rythme). Sur un an : technique 87 → 104 jours, aérien 83 → 60.
- **Points de contrôle** : jamais dans une séquence technique ni sur le bloc qui la précède (`dansSequence`) — mesuré : `S@cp R2/+` tombait devant les virages en pente ; le point se pose avant la séquence ou sur sa droite de sortie.
- **Repli** : au-delà de `TENTATIVES_24` (180) tentatives, le jour reprend les tentatives de la v23 (jamais de circuit de secours ; 10 jours sur 200 mesurés).

## Scénario et tests
- `?scenario=techniques` (`TECHNIQUES_TRACK_SPEC`, circuits.ts) : les sept séquences enchaînées, un point de contrôle entre deux, trois droites avant la suivante ; raccourci « Séquences techniques » de `/track/admin/`.
- Tests : `techniques24.test.ts` (scénario, rythmes, **les pilotes fictifs du Salon finissent chaque séquence**, niveaux 0,6 et 1), `techniques24-a/b.test.ts` (`helpers/techniques24.ts` : 25 circuits par thème — fenêtre, -g24, équité, serrés, sauts longs, présence des séquences, points de contrôle, Salon).
- Le temps de génération se mesure au profil téléphone à chaque version : `node packages/sim/scripts/mesure-telephone.mjs`.
