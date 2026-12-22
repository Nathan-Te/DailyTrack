# Ennemis et dangers nouveaux (lot JM3)

Sim **v20** (`HAZARD_VERSION`), générateur **g31** (`HAZARD_GENERATOR`), bascule au **27/12/2026** (`src/bascules.json`). Un niveau sans ces éléments se joue comme en v19 ; références v3 à v19 intactes. README du lot : `lots/lot-jm3-ennemis-et-dangers.md`.

## Les règles (`packages/jump-sim/src/bestiaire.ts`, `attempt.ts`)
Tout se lit sur l'horloge de section ou, pour les sols, sur un compteur de l'essai : **rien ne suit le personnage**. Temps à 120 pas/s.

| élément | annexe | comportement | contact |
|---|---|---|---|
| volant « vague » | `volant <id> vague <c0>-<c1> <rangée> <amplitude> <cycle> <décalage>` | aller et retour en ondulant | écrasable par le dessus, sinon mort |
| volant « pique » | `volant <id> pique <col,rangée> <profondeur> <cycle> <décalage>` | descend (0,4 s), reste en bas (0,2 s), remonte (0,8 s) | idem |
| sauteur | `sauteur <id> <col,rangée> <hauteur> <cycle> <décalage>` | bond de 0,9 s, posé le reste du cycle | idem (dessous pendant le bond) |
| épineux | `epineux <id> <col,rangée> <décalage>` | immobile | **mort, même par le dessus**, jamais écrasé |
| boulet qui roule | `rocher <id> <col,rangée> <sens> <cycle> <décalage>` | lâché d'une trappe visible, roule à ≈ 2,8 tuiles/s et dévale les marches | mort |
| sol en chaîne | caractère `=` | 0,3 s après qu'on s'y pose, une tuile tombe tous les 0,1 s, depuis le bout posé | chute |

- **Annonce** : `HAZARD_WARN_TICKS` (48 pas, 0,4 s) avant chaque piqué, bond et lâcher (tremblement, trappe qui s'allume, son). Présentation seule.
- **À l'envers** (gravité de JM2) : on écrase dans le repère miroir, un sauteur et un épineux se posent au plafond, un sol en chaîne se déclenche en s'y posant.
- **Plateformes mobiles** : les ennemis et les boulets ne les montent pas. Un sauteur et un épineux exigent un appui plein dans la grille ; le trajet d'un boulet se calcule sur la grille seule. Le refus est dit à la lecture du niveau (`LevelError`), de même qu'un trajet à travers un bloc qui change. Un morceau peut mettre une navette devant (`rocher-nacelle`).
- **Pas de pente dans la grille** : un boulet roule à plat et tombe de marche en marche.
- **Morts** : `DEATH_FLYER`, `DEATH_HOPPER`, `DEATH_SPIKY`, `DEATH_BOULDER` (12 à 15), comptées par la carte des morts sans changement du serveur.

## Les jours (`daily.ts`)
- Catalogue : un morceau des étiquettes `volant`, `sauteur`, `epineux`, `rocher`, `chaine` n'existe qu'à partir de la v20 (`hazardModuleIds`).
- `HAZARD_DAY_PERMILLE` 650, au plus `HAZARD_MAX_PIECES` = 3 morceaux ; au-delà de `HAZARD_RELAX_AT` = 300 tirages, le jour y renonce.
- Une famille encore absente du niveau arrive par une variante d'exigence 3 au plus ; un morceau à plusieurs familles n'en introduit qu'une s'il en a trois.

## Mesures (365 jours à partir du 27/12, `dailyLevel` v20)
- 218 jours sur 365 (60 %) ont au moins un morceau nouveau, 1,4 par jour ; **niveau de secours : 0** ; exigence moyenne 23,8 avec, 24,1 sans.
- Jours par élément : boulet 67, épineux 62, volant 54 (piqueur 31), sauteur 42, chaîne 33.
- Par thème (jours à nouveauté / 61) : glace 45, usine 42, désert 40 (sur 60), nuit 39, forêt 26, néon 26.
- **Morceaux jamais sortis** : `volant-decouverte`, `chaine-decouverte`, `chaine-canon`, `bestiaire` ; `sauteur-plafond` une fois. Ils sont composés mais refusés : exigence 1 pour les découvertes (le total tombe sous la fenêtre du jour), deux familles déjà posées exigées pour `bestiaire`. `?bac=ennemis` les joue.

## Jeu (`apps/jump`)
- Dessin chargé **à la demande** (`course-ennemis.ts`, formes dans `ennemiSkins.ts`) : drone, ressort et mine à l'usine et au néon ; chauve-souris, grenouille et hérisson ailleurs.
- Évènements `piqueAmorce`, `bondAmorce`, `rocherAmorce`, `rocherLache`, `chaineCraque`, `chaineTombe` (à portée, `CANNON_SIGHT`), sons synthétisés, poussière.
- `?bac=ennemis` (16 morceaux, les cinq découvertes d'abord) et la page `/jump/admin/`.
- `Art.fan` attend ses points à rebours des aiguilles : `ennemiSkins.ts` les remet dans ce sens, et un test vérifie chaque triangle.
