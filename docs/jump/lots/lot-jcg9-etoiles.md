# Lot JCG9 (plateforme et Jump) — trois étoiles par niveau, et les derniers niveaux repris

Branche `claude/hopeful-volta-rxyi9p` (son nom ne contient pas `plateforme` : la PR touche aussi `apps/api` et `apps/portail`), PR brouillon. **Pour les joueurs : rien.** Règles : `docs/jump/campagne-lot-jcg6.md` (« Les trois étoiles… », « Les niveaux repris au lot JCG9 »), `docs/jump/look-lot-jcg7.md` (paliers et Désert).

## Les reprises (7 niveaux : le 1-4 + 6, plafond de 6 atteint)
Aveugles / surgis / tendues (≤ 3 tuiles) avant → après ; planches : `docs/jump/relecture-campagne/` (`*` = repris, `avant-jcg9.json`).
- **1-4** remplacé (5 / 1 / 0 → 0 / 0 / 0, 22,6 s). **5-3** (2 → 0, concentration 0,6 → 0,21) · **5-6** (2 → 0) · **6-2** (3 → 0, 0,49 → 0,26) · **6-3** (2 → 0, 30,3 s) · **6-4** (3 → 0 aveugle, 2 tendues : sable puis pics, ✘ lisibilité) · **6-5** (2 → 1 aveugle, 1 surgi).
- **Les niveaux sont des remplacements** (le tirage `campagne:choisir -- --zero-aveugle`, qui pénalise l'aveugle avant tout) ; fantômes et vignettes recalculés ; courbe et médailles tiennent (`campagnePretAFiger`, Désert 44 46 47 47 50 56 61 62).
- **Reste à reprendre : 6-1 (1 aveugle), 6-5 (1), 6-6 (2), 6-7 (2), 6-8 (3).** Il en aurait fallu 4 à 5 de plus (6-1, 6-6 à 6-8, et une seconde reprise de 6-5) : je m'arrête au plafond de 6 et je le dis. 6-7 et 6-8 n'ont pas atteint zéro aveugle (meilleur : 1 et 2, ou 11 morts) ; 6-6 à zéro aveugle tombe à une difficulté de 48 (56 visé : la courbe casse). **Décision pour Nathan : lever le plafond pour un lot dédié au Désert.**

## Les étoiles
- **Simulation** : `STAR_VERSION` **17**, **campagne seulement** : `JUMP_SIM_VERSION` reste 16 (générateur g28, jours figés et rediffusions des jours inchangés), `JUMP_SIM_VERSION_MAX` 17 = la plus haute version jouée. Annexe `etoile <1..3> <col,rangée>`, boîte de 0,75 tuile, masque `AttemptState.stars` gardé à la mort et aux points de passage, événement `AttemptEvents.star`. Physique identique (test : états égaux au masque près ; les 48 preuves d'auteur et 144 fantômes se rejouent à l'identique en v17).
- **Placement** : `npm run campagne:etoiles -w @cdj/jump-sim` (hors CI, un processus par monde) : candidats visibles à la caméra du jeu, à 2,6–7 tuiles du chemin de l'auteur, une par tiers du niveau, ≥ 8 tuiles entre elles.
- **Preuve du solveur** (`test/fixtures/campagne-etoiles-preuves.json`, rejouée par `campagnePretAFiger.test.ts`, pas dans le jeu) : par niveau, **une partie aux trois étoiles** (finie, aucune mort, masque 7, ≤ 45 s de plus que l'auteur) **et une partie par étoile**. **137 / 144 étoiles se prennent seules jusqu'à l'arrivée** ; **7 non** (1-3 n°2, 1-8 n°3, 2-1 n°2, 3-6 n°2, 4-2 n°2, 6-6 n°1, 6-8 n°3 : leur passage ne se quitte qu'en prenant une voisine) : leur preuve est la partie aux trois étoiles et la partie qui s'arrête au ramassage, sans mort. Liste fermée dans le test.
- **Acquis** : le masque est cumulé (`jump:campagne` côté joueur, `jump_campaign_runs.stars` côté serveur, OU de toutes les parties finies acceptées, meilleures ou non). **Le serveur rejoue** et lit les étoiles dans l'état rejoué ; réponses `etoiles` / `acquises` / `nouvelles`, `GET me`. Aucune table nouvelle (`TABLES_VIDEES`, effacement, « Changer mon code » suivent la ligne) ; mentions FR et EN « temps et étoiles » ; CrazyGames : mêmes routes (aucune de plus), sauvegarde du compte en union des masques.
- **Détour moyen pour les trois étoiles** (`campagne:etoiles-tableau`) :

| monde | détour moyen | le plus long |
|---|---|---|
| 1 Forêt | 1,9 s | 3,9 s |
| 2 Glace | 2,1 s | 6,0 s |
| 3 Usine | 2,1 s | 6,8 s |
| 4 Nuit | 2,2 s | 5,6 s |
| 5 Néon | 2,7 s | 4,8 s |
| 6 Désert | 2,8 s | 6,4 s |

## L'écran et le look
- Cartes et panneau (« 2 / 3 »), total du monde et de la campagne (« 87 / 144 »), arrivée : chaque étoile nouvelle tombe avec son effet et son son (`course-etoiles.ts`, `star*.ts`, événement `star` aux sensations).
- **Look** : paliers 24 / 48 / 72 / 96 / 120 / 144 étoiles ; 4 objets du Désert (mirage, scarabées, momie, turban) : 50 objets, 44 à gagner ; compteur « x / 44 ».

## Vérifié, et pas vérifié
- Vérifié : `npm run typecheck`, suites `jump-sim`, `apps/jump`, `apps/api` (sqlite, et libsql pour les routes de la campagne, du look, CrazyGames, de la remise à zéro), e2e `campagne-etoiles` (ramasser une étoile, la garder après une partie plus lente ; déclaré dans la fiche et `durees.json`), `npm run build` et budgets.
- **Budgets** : `jump.campagne` 112 743 o sous le plafond de 121 Ko (pas de relèvement) ; **`jump.jsCss` 412 415 o pour 414 Ko : marge de 1,6 Ko**, à relever si le lot suivant l'entame.
- **Non vérifié** : la faisabilité humaine des parcours (seul le solveur les a rejoués) ; le contraste des 10 nouveaux dessins du look (formes testées seulement) ; l'étoile en jeu sur un vrai téléphone.
- **Décisions pour Nathan** : le plafond des reprises (ci-dessus) ; le compteur d'étoiles en haut à gauche pendant la course, à valider sur mobile ; les parties classées avant le lot valent 0 étoile ; une étoile d'un monde verrouillé s'affiche.

## Scénario (2 clics)
Aperçu de la PR : `/jump/?menu` → Campaign. Faire le 1-1 en ramassant les trois étoiles ; refaire le nouveau 1-4 ; ouvrir Look (paliers). Puis `?menu&debug&ouverte` : un niveau du Désert, sans saut à l'aveugle (sauf 6-1, 6-5 à 6-8).

Captures : `docs/jump/lots/img/jcg9-panneau.png`, `jcg9-panneau-telephone.png`, `jcg9-look-etoiles.png`, `jcg9-look-desert.png`.
