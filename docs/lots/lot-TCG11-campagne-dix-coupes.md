# Lot TCG11 (Track) — La campagne à 10 coupes, et Volcan et Lagon dans le jour

Règle : `docs/track/campagne-lot-tcg4.md`. **Tableau des 50 circuits et leurs planches : [docs/track/relecture-campagne/](../track/relecture-campagne/README.md).**

## Les 10 coupes
| coupe | thème | difficulté (première → dernière) | pilote (s) | mécaniques |
|---|---|---|---|---|
| 1 Grands Gradins | Stade | 12,1 → 21,4 | 31 à 38 | grands sauts |
| 2 Premiers Sillons | Campagne | 17,0 → 23,2 | 36 à 41 | sauts |
| 3 Poussière Folle | Rallye | 20,0 → 24,6 | 38 à 43 | **plaques** |
| 4 Rues Vives | Ville | 21,6 → 30,0 | 41 à 46 | **obstacles**, plaques |
| 5 Feu des Mesas | Canyon | 24,4 → 28,4 | 45 à 50 | **murs** |
| 6 Plein Gel | Banquise | 25,5 → 33,7 | 49 à 56 | mélange |
| 7 Eaux Turquoise | Lagon | 29,9 → 36,6 | 54 à 59 | mélange |
| 8 Néons Noirs | Nuit | 33,7 → 38,2 | 60 à 64 | **loopings** (8-1, 8-5) |
| 9 Cœur de Braise | Volcan | 34,6 → 47,8 | 62 à 69 | looping (9-3) |
| 10 Toit du Monde | Col alpin | 37,8 → 52,4 | 58 à 82 | loopings (10-2, 10-5 : deux) |

- **Ordre des mécaniques** : celui de la proposition, les murs en coupe 5, chacune seule la première fois puis combinée. L'ordre des thèmes suit la difficulté mesurée.
- **Courbe** : elle monte strictement dans chaque coupe et d'un début de coupe au suivant. Une coupe neuve repart plus bas que la fin de la précédente (souffle voulu). Le saut le plus raide est 9-5 (+6,4).
- **Lisibilité** : aucun défaut mesuré (saut après virage serré, piège après un point de passage).
- **Médailles** : quatre fantômes de temps différents sur chaque circuit, de vraies courses. Sur 4-1, 4-5, 5-4 et 7-3, l'écart Or → Argent est large (≈ 6 %) et Argent → Bronze serré (≈ 2 %).

## Loopings
Six loopings sur cinq circuits, posés à la main sur un circuit du générateur : une plaque avant, cinq cellules, panneau « 180 km/h ». Le pilote finit chacun ; le serveur les rejoue comme les autres circuits. Leurs bordures et pointillés ne sont pas éclairés : à la Nuit, la boucle ne se voyait pas.

## Le circuit du jour
- Générateur **v28** : Volcan et Lagon entrent dans le sac ; jours « obstacles » jusqu'à 46 s au Stade, à la Nuit et au Rallye. Jours figés (jusqu'au 06/12/2026) inchangés.
- **60 jours à partir du 07/12** : Col 7, Campagne 7, Canyon 7, Banquise 6, Lagon 6, Ville 6, Nuit 6, Stade 5, Volcan 5, Rallye 5.
- **À jouer sur l'aperçu** : `/track/?seed=2026-12-09` (Lagon), `/track/?seed=2026-12-14` (Volcan).

## Aussi fait
- Noms des coupes 7 et 9 et de leurs circuits (fr, en), musiques des deux thèmes, vignettes des 50 circuits, montage vidéo CrazyGames rechoisi.
- Temps de la recette : au prochain remplissage de la recette, les temps des circuits qui ont changé sont effacés (jamais en production).
- Trouvé et corrigé en vérifiant : le jeu ne transmettait pas la mécanique ni le texte posé à son fil de calcul (il aurait joué un autre circuit que le serveur, test `campagneRecette.test.ts`) ; les 10 coupes passaient sur deux lignes et coupaient les cartes sur téléphone.
- Test modifié : la borne du pilote de la dernière coupe passe de 70 à 75 s pour un circuit libre (90 s pour un looping), la marge des mécaniques allongeant les circuits.

## Banc de réponses de Track : référence régénérée
`apps/api/test/fixtures/banc-track.json` (`UPDATE_BANC=1`, avec l'accord de Nathan) : 266 réponses avant et après. Ce qui change, et rien d'autre : `generatorVersion` 27 → 28 ; l'identifiant de la session du Salon (`-g28`) ; les temps, écarts et rediffusions de cette session, parce qu'elle tire désormais parmi dix thèmes (Campagne au lieu de Col).

## Versions anciennes du générateur
Sur un jour que le registre ne nomme pas, les versions 21 à 27 donnaient d'autres circuits que sur `main` (les numéros d'apparition des thèmes passaient par le sac à dix). Corrigé, gardé par `anciennesVersions.test.ts`. Les tests de ces versions cherchent leurs jours parmi les huit thèmes d'alors (avec dix, la recherche ne finissait pas). `campagnePose` rejoint les fichiers lourds de `legerete.test.ts`.

## Retour de Nathan : parapets solides et fantômes à la demande

- **On passait au travers des loopings et de certains murs** : le bord bas (et, en vol, tout bord) laissait sortir la voiture. Mesuré avant : 130 sorties sur 600 essais de mur droit, 54 sur 360 de looping ; après : 0.
- Sur un mur, le parapet du bas sert de sol : une voiture lente descend au pied du mur et le traverse en roulant, au lieu de tomber (règle : `docs/regles/web/murs-lot-tm4.md`).
- Trois tests qui attendaient la chute attendent maintenant le parapet (`ruban.test.ts`, `murs.test.ts`) : changement de règle voulu, pas un test affaibli.
- **Fantômes de campagne masqués par défaut** (médailles et record) ; le bouton fantôme les montre ou les masque. Montrés, seules roulent les médailles meilleures que celle déjà gagnée.

## À trancher par Nathan
- **Budgets, proposés** : `track.js` 306 → 308 Ko, `track.horsThree` 171 → 173, `track.menu` 9 → 11 (`main` n'avait que 0,1 Ko de marge sur les deux premiers). Refusés : ne pas fusionner. `track.miniatures` 54 et `track.salon` 56 sont notés acceptés.
- **Garage** : les déblocages n'ont pas changé (pièces de coupe sur les coupes 1 à 8, seuils pensés pour 40 circuits). Les coupes 9 et 10 ne débloquent aucune pièce propre.

## Non vérifié
- Aucun essai sur un vrai téléphone : ressenti des loopings, des murs, des deux thèmes du jour.
- La « jetée étroite » du Lagon sort rarement (≈ 1 jour de Lagon sur 20).
- Les circuits à murs, obstacles et loopings n'ont été joués que par le pilote.

## Captures
![Panneau](img/tcg11/panneau.jpg)
![Looping](img/tcg11/looping.jpg)
![Lagon](img/tcg11/lagon.jpg)
![Volcan](img/tcg11/volcan.jpg)

## Pour les joueurs
- [Track] Deux nouveaux thèmes dans le circuit du jour : Volcan et Lagon. // Two new themes in the daily track: Volcano and Lagoon.
