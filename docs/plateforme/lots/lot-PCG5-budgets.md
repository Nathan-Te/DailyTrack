# Lot PCG5 (plateforme) — Les budgets de la campagne, du menu et des tutoriels
Lignes posées pour TCG10 (campagne de Track) et JCG4 (tutoriel de Jump), décisions de Nathan (prompt du lot). Aucun code de jeu, ni `apps/jump/` ni `packages/jump-sim/` (JCG6 tourne en parallèle).

## Ce qui change (`budgets.md`, `scripts/budgets.mjs`, fiches `track.json` et `jump.json`, `npm run fiches`)
| Ligne | Avant | Après | Plafond |
|---|---:|---:|---:|
| `track.campagne` (nouvelle, `panneauCampagne-*`) | — | **11 404 o** | 14 Ko (mesure + 2 Ko ; règle 13 Ko : relèvement écrit) |
| `track.menu` | 8 408 o | 8 408 o | **9 Ko** (déjà posé par TCG10 ; relèvement marqué « confirmé par Nathan ») |
| `jump.jsCss` | 391 142 o | 391 142 o | 402 Ko (inchangé) |
| `jump.tutoriel` (nouvelle, `course-tutoriel-*`) | — | **6 935 o** (JS 5 389 + feuille 1 546) | 9 Ko (mesure + 2 Ko ; règle 8 Ko : relèvement écrit) |
| `jump.campagne` (nouvelle) | — | **0 o mesuré, estimation 23 000 o** | 26 Ko (règle sur l'estimation) |

- **`track.campagne`** mesure le morceau à la demande du panneau, comme les autres lignes de Track : son JS, son catalogue (`catalogue.course.campagne`) et ce qu'il importe hors du premier chargement, dont `campagneLogique-` que `track.menu` compte aussi. D'où 11,4 Ko et non les ≈ 5,4 Ko du seul fichier du panneau (TCG10).
- **`jump.tutoriel`** : JCG4 a nommé son morceau `course-tutoriel` ; le préfixe `course-` l'excluait déjà de `jump.jsCss` (donc 391 142 o avant et après : rien à retrancher). `mesureJump` exclut aussi `tutoriel-` et `campagne` du premier chargement, et la ligne compte `tutoriel-` comme `course-tutoriel-`.
- **`jump.campagne`, estimation (JCG6 n'est pas fusionné : aucune mesure possible)** : le module d'après celui de Track (même rôle, 11 Ko) + les fantômes (40 niveaux × 4 = 160 rediffusions, médiane de 91 caractères sur les 880 rediffusions de `apps/jump/public/demo/`, maximum 266 : ≈ 12 Ko gzip, jusqu’à ≈ 32 Ko si elles sont longues) = **23 Ko**, fourchette 22 à 43 Ko. **Le plafond n'est pas une décision d'après une mesure** : JCG6 le corrige dans la ligne de `budgets.md` (au-dessus de la règle, une ligne « Relèvements » s'impose, le test la réclame). **La mesure suppose des noms** : morceaux `campagne*` ou `course-campagne*` dans `assets/`, fantômes dans `dist/campagne/` ; JCG6 ne touche pas à `scripts/budgets.mjs`, il suit ces noms ou le dit.

## À signaler
- La feuille du panneau de Track (≈ 2,8 Ko gzip) est dans `menu-*.css`, que le menu importe : **aucune ligne ne la compte** (`track.menu` mesure le JS ; ce morceau n'est pas dans le premier chargement, contrairement à ce que dit le commentaire de `ENTREES_TRACK_A_LA_DEMANDE`). Hors périmètre : une ligne de plus à décider.
- Les morceaux `course-menu*` de JCG5 (≈ 8 Ko de JS, 10,8 Ko de feuille bruts) sont aussi hors de `jump.jsCss` par le préfixe `course-` et sans ligne. Même remarque.

## Vérifié
`npm run build` ; `budgets-controle.mjs controler` : toutes les lignes sous leur plafond ; Vitest `budgets.test.ts` et `budgetsControle.test.ts` ; `npm run verifier -- --sans-e2e` (voir la PR pour la CI). Pas d'e2e : aucun code de jeu.

## Pour les joueurs
rien
