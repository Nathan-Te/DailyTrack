# Lot B9 — Des blocs spéciaux et des pouvoirs, à essayer avant de choisir

**À jouer, Nathan** (aperçu de la PR, rien n'est classé) :
1. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=A> — les blocs spéciaux
2. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=B> — les pouvoirs
3. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=AB> — les deux
4. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?scenario=chaine> — pose le domino dans le trou du bas : une pose, sept étapes

Le bouton « Essai » ouvre le panneau : familles, éléments un à un, rythme, « Donner maintenant ». **Rien ne change pour les joueurs.**

## Une image par élément (avant | pendant ou après)
| Blocs spéciaux | | |
|---|---|---|
| **Bombe** : détruit autour d'elle ![Bombe](captures-b9/b9-bombe.jpg) | **Éclair** : sa ligne et sa colonne ![Éclair](captures-b9/b9-eclair.jpg) | **Étoile** : points doublés ![Étoile](captures-b9/b9-etoile.jpg) |
| **Peinture** : toute la famille ![Peinture](captures-b9/b9-peinture.jpg) | **Aimant** : tout tombe ![Aimant](captures-b9/b9-aimant.jpg) | |

| Pouvoirs | | | |
|---|---|---|---|
| **Tourner** ![Tourner](captures-b9/b9-tourner.jpg) | **Échanger** ![Échanger](captures-b9/b9-echanger.jpg) | **Marteau** ![Marteau](captures-b9/b9-marteau.jpg) | **Case seule** ![Case seule](captures-b9/b9-case.jpg) |

## Les mesures (300 jours, une surprise toutes les 9 pièces, médianes)
Trois bots du jeu, adaptés simplement. Une partie s'arrête à 2 000 pièces.

| score / pièces posées | sans rien | A : blocs spéciaux | B : pouvoirs | A + B | A + Tourner |
|---|---|---|---|---|---|
| bot faible | 672 / 41 | 934 / 50 | 3 683 / 140 | 3 052 / 125 | 1 313 / 65 |
| bot moyen | 4 972 / 113 | 8 213 / 173 | 25 001 / 403 | 15 142 / 275 | 7 421 / 167 |
| bot fort | 28 338 / 323 | 44 629 / 512 | 271 353 / 2 000 (165 parties au plafond) | 218 487 / 1 870 (141 au plafond) | 94 785 / 908 (24 au plafond) |

**Chaque élément** (bot moyen ; les deux premières colonnes : dans sa famille ; la durée : cet élément seul, toutes les 9 pièces, comparée à 113 pièces sans rien) :

| élément | sert | effet moyen par emploi | durée, seul | verdict |
|---|---|---|---|---|
| Bombe | 95 % | 39 pts, 2,2 cases | × 1,3 | juste |
| Éclair | 95 % | 44 pts, 2,5 cases | × 1,2 | juste |
| Étoile | 95 % | 110 pts | × 1,0 | juste : des points, pas de temps |
| Peinture | 96 % | 72 pts, 4,2 cases | × 1,4 | juste |
| Aimant | 94 % | 80 pts, 3,2 cases | × 2,6 | le plus fort des cinq ; bien dosé parmi les autres |
| Tourner | 99 % | aucun point | × 2,0 | fort, mais c'est un vrai choix |
| Case seule | 100 % | 26 pts | × 2,1 | fort |
| Marteau | 100 % | aucun point | × 3,2 | trop fort |
| Échanger | 26 % | aucun point | × 5,4 | trop fort, et subi : il ne sert qu'à éviter la fin |

**Le rythme** (bot moyen, pièces posées ; 113 sans rien). A : 254 toutes les 3 pièces, 194 (6), 173 (9), 140 (15), 131 (30). B : 1 010 (3), 572 (6), 403 (9), 296 (15), 203 (30). La chaîne la plus longue d'une partie A compte 2 effets en médiane au rythme 9, 4 au rythme 3.

## Ma recommandation
**Garder les cinq blocs spéciaux, une surprise toutes les 9 pièces, et aucun pouvoir pour commencer.** Ils servent presque toujours, allongent la partie de moitié environ, et leur place est une décision. Les pouvoirs l'allongent de deux à cinq fois : même toutes les 30 pièces, ils pèsent plus que les blocs spéciaux toutes les 9.
**S'il en faut un : Tourner**, mêlé aux blocs spéciaux. Le bot moyen joue alors aussi longtemps, le bot fort beaucoup plus (908 pièces contre 512).
Les scores montent de 40 à 65 % : B10 devra recalibrer les médailles.
**Malus, si les parties de B10 sont trop longues** : (1) *bloc gelé*, une case qu'il faut effacer deux fois ; (2) *pierre*, une case qui ne part qu'avec un effet.

## Questions pour Nathan
1. Les cinq blocs spéciaux te plaisent-ils tous, ou lesquels retirer ?
2. Aucun pouvoir, ou Tourner en plus ?
3. Une surprise toutes les 9 pièces : trop, assez, pas assez ?
4. La chaîne va-t-elle à la bonne vitesse à l'écran ?
5. Des parties plus longues de moitié, d'accord ? Sinon, je prépare un malus dans B10.

## Vérifié, non vérifié
- **Vérifié** : les golden et les rediffusions du jeu n'ont pas bougé ; sans élément actif, la partie est celle du jeu, pose par pose ; la vraie construction de production ne contient ni panneau ni règles (`horsProduction.test.ts`) ; les 94 tests e2e de Blocks. L'état de la CI est sur la PR 466.
- **Premier chargement** (script d'accueil, gzip) : 14 116 octets en production, contre 14 210 avant ; sur l'aperçu, qui porte le prototype, 14 230 contre 14 224
- **Non vérifié** : un vrai téléphone, le plaisir de jeu, Firefox et WebKit. Les bots ne sont pas des joueurs : le sens des écarts est sûr, pas leur taille exacte. Le bot n'a utilisé Échanger que bloqué, par construction.
- **À décider côté plateforme** : `docs/regles/blocks/` n'est pas une zone de jeu permise par le contrôle des fiches ; ce lot y écrit parce que son prompt le demande.
