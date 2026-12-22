# Lot JM4 — Une mécanique à l'honneur chaque jour, et des niveaux qui ont une forme

Simulation **v21**, générateur **g32**, **bascule au 29/12/2026**. La physique, les jours figés, les références v3 à v20 et les rediffusions ne changent pas. Règles : [fiche du lot](../dispositions-et-mecanique-du-jour-lot-jm4.md).

## Ce qui change pour le joueur
- Chaque jour met une mécanique à l'honneur (plateformes mobiles, saut mural, gravité, canons et patrouilleurs, nouveaux ennemis, dangers du thème), en trois temps : découverte, maîtrise, retournement. L'accueil et la pause l'annoncent avec son icône ; un jour où le niveau ne la tient pas n'annonce rien.
- Le niveau prend une ou deux formes : montée, choix de chemin (les deux voies prouvées par le solveur), respiration, final.

## Mesure sur 120 jours (du 29/12/2026, `npm run measure:dispositions -- 120`)
| | v20 (avant) | v21 |
|---|---|---|
| Ressemblance entre deux jours qui se suivent | 37,0 % | 28,1 % |
| même mécanique dominante | 76,5 % | 47,1 % |
| formes identiques | 23,5 % | 5,0 % |
| Mécanique du jour bien là | — | **93,3 %** (cible 90 %) |
| Montée / choix / respiration / final | 16 / 61 / 0 / 55 % | 43 / 60 / 33 / 70 % |
| Jours sans aucune forme | 20,0 % | 1,7 % |
| Exigence (par minute) | 23,9 (48,7) | 24,0 (47,3) |
| Temps de l'auteur / voies lentes | 29,4 s / 2,1 | 30,5 s / 2,0 |
| Hauteur moyenne (max) | 50 (57) | 58 (80) |
| Niveaux de secours | 0 | 0 |

La mécanique manque surtout aux jours de canons et d'ennemis (16/20 chacun). Les « morceaux en commun » étaient déjà à 0 % (règle de variété).

## Premier chargement (`jump.jsCss`, plafond 438 Ko)
- Avant le lot 434 777 o ; avec les nouveautés 439 239 o ; **après : 427 987 o** (6,8 Ko de gagnés). Morceau principal du jeu : 104,7 → 90,1 Ko gzip.
- Sortis : le dessin du vent, des plateformes, presses, champignons, stalactites, lasers et ponts (`course-elements`, chargé seulement pour un niveau qui en porte) et l'outil `?debug&tune`.
- **Le catalogue des morceaux était déjà chargé à la demande** (lot 21 : un jour figé ne le télécharge jamais), mais la ligne `jump.jsCss` le compte avec le générateur (≈ 82 Ko). Je n'ai pas changé la mesure (`scripts/` est partagé). **Proposé à un lot de la plateforme** : leur donner leur propre ligne.

## Trois dates pour le test (lien d'aperçu)
| adresse | mécanique | forme |
|---|---|---|
| `/jump/?seed=2026-12-30` | canons et patrouilleurs | choix de chemin, respiration |
| `/jump/?seed=2027-01-02` | saut mural | montée |
| `/jump/?seed=2027-01-06` | gravité | choix de chemin, final |

Ces dates à venir s'ouvrent sur la scène, sans accueil (comportement d'avant) : la mécanique se lit **à la pause** (Échap ou ☰). L'accueil l'annonce à partir du 29/12.

## Captures
| | |
|---|---|
| ![accueil](lot-jm4/accueil.png) | ![pause](lot-jm4/pause.png) |
| ![montée](lot-jm4/montee.png) | ![choix](lot-jm4/choix.png) |

## À décider, à savoir
- **La bascule du 29/12 est à décaler si la mise en production a lieu après le 28/12** (les jours 27 et 28/12 sont figés dans la PR).
- **Génération** : 0,34 → 0,57 s par jour (machine de développement), sensible seulement pour un jour sans fichier figé. Le test des 73 dates de `lame.test.ts` passe de 86 à 138 s : son délai est porté de 120 à 240 s.
- **Le job `zones` est rouge sur cette PR** : la branche contient « jump », elle est donc jugée comme un lot de jeu, et quatre fichiers d'`apps/api` sortent de ses zones — `banc-jump.json` (régénération acceptée par Nathan), `banc-track.json` et `banc-tower.json` (seuls les seuils de Jump dans la réponse du portail changent), `niveauxFil.test.ts` (dates après la bascule, comme à JM3).
- **L'ajout du banc aux zones dans `config/jeux/jump.json` n'a pas pu être fait** : la validation des fiches (`packages/core/src/fiche.ts`, partagé) refuse un chemin hors des zones propres du jeu. **À un lot de la plateforme** s'il doit être permis.
- Corrigé en route : le menu principal n'affichait pas la mécanique, et l'accueil se dessinait avant que le niveau soit connu ; test dans `e2e/menu.spec.ts`.
- Le README vise 80 lignes (demande du lot), sous les 150 du dépôt.

## Pour les joueurs
- [Jump] Chaque jour met une mécanique à l'honneur, et les niveaux prennent des formes nouvelles : montées, choix de chemin, final. // Every day features a mechanic, and levels take new shapes: climbs, branching paths, finales.
