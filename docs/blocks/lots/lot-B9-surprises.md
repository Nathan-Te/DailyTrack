# Lot B9 — Des blocs spéciaux et des pouvoirs, à essayer avant de choisir

**Historique : le lot B10 a remplacé ce prototype.** Les adresses `?pouvoirs=` et le bouton « Essai » n'existent plus.

**À jouer, Nathan** (aperçu de la PR, rien n'est classé) :
1. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=A> — **la partie proposée** : les blocs spéciaux
2. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?scenario=fusion> — les symboles collés : pose le domino dans le trou du bas
3. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?scenario=chaine> — une pose, sept étapes
4. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=B> et <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?debug&pouvoirs=AB> — les pouvoirs, écartés par Nathan, gardés pour comparer

Le bouton « Essai » ouvre le panneau : éléments, rythme, dureté, accélération, symboles collés, « Donner maintenant ». **Rien ne change pour les joueurs.**
## Une image par élément (avant | pendant ou après)
Chaque effet a sa couleur. **Tenir une pièce au bon endroit montre ce qui va partir** et les points ; toucher un symbole montre sa zone et l'explique.

| Blocs spéciaux | | |
|---|---|---|
| **Bombe** : détruit autour d'elle ![Bombe](captures-b9/b9-bombe.jpg) | **Éclair** : sa ligne et sa colonne ![Éclair](captures-b9/b9-eclair.jpg) | **Étoile** : points doublés ![Étoile](captures-b9/b9-etoile.jpg) |
| **Peinture** : toute la famille ![Peinture](captures-b9/b9-peinture.jpg) | **Aimant** : tout tombe ![Aimant](captures-b9/b9-aimant.jpg) | **Avant de poser** : symbole touché, puis pièce tenue ![Prévision](captures-b9/b9-prevision.jpg) |

| Pouvoirs | | | |
|---|---|---|---|
| **Tourner** ![Tourner](captures-b9/b9-tourner.jpg) | **Échanger** ![Échanger](captures-b9/b9-echanger.jpg) | **Marteau** ![Marteau](captures-b9/b9-marteau.jpg) | **Case seule** ![Case seule](captures-b9/b9-case.jpg) |

## Troisième passe : les idées retenues par Nathan (blocs spéciaux seuls)
Son but : de plus gros scores qu'avant, des parties plus attrayantes, jamais interminables.
- **Plus de points** : 20 par case détruite (2 avant) × combo × rang dans la chaîne. Le 2ᵉ effet compte double, le 3ᵉ triple.
- **Symboles collés** (un « + » les relie) : *Mégabombe* 5 × 5, *Superéclair* trois lignes et trois colonnes, *Superétoile* ×3.
- **Grande chaîne** (rang 3 ou plus) : +100 par effet × combo, une annonce, des rayons, un accord.
- **Surprises plus fréquentes** : toutes les 9 pièces, puis 6 après 30 pièces. **Je me suis arrêté à 6** : à 3, le bot fort jouait 601 pièces au lieu de 323, même avec des pièces plus dures.
- **Aimant** un tour sur deux. **Meilleure chaîne** à l'écran de fin (comparée aux parties jouées depuis l'ouverture de la page : rien n'est gardé).

![Symboles collés](captures-b9/b9-fusion.jpg) ![Grande chaîne](captures-b9/b9-grande-chaine.jpg)

| 300 jours, médianes | jeu actuel : score / pièces | proposé : score / pièces | 10 % les plus longues, proposé |
|---|---|---|---|
| bot faible | 672 / 41 | **1 407 / 50** | 95 pièces |
| bot moyen | 4 972 / 113 | **8 919 / 119** | 206 pièces |
| bot fort | 28 338 / 323 | **45 797 / 275** | 539 pièces |

Aucune partie au plafond. Par emploi (bot moyen) : Peinture 752 points, Bombe 465, Éclair 461, Étoile 306, Aimant 176 ; chacun sert neuf fois sur dix.

## Recommandation
**Garder ce réglage** : cinq blocs spéciaux, rythme 9 puis 6, pièces « un peu dures » (cran 1, durci en fin de partie), symboles collés, grande chaîne. Les scores montent de 60 à 110 % et la durée ne bouge presque pas.
- **Les médailles sont à recalibrer** (B10) : les scores d'avant et d'après ne se comparent plus.
- **Les symboles collés sont rares chez les bots** (0,1 à 0,3 par partie), qui ne les cherchent pas : seule une vraie partie dira si un joueur y arrive.
- **Pouvoirs écartés** : ils allongeaient la partie de deux à cinq fois. **Malus** : inutiles.

## Questions pour Nathan
1. Arrives-tu à coller deux symboles exprès, ou est-ce trop rare ?
2. La grande chaîne fait-elle plaisir, ou est-ce trop à l'écran ?
3. Les parties ont-elles la bonne longueur ?
4. Les pièces sont-elles trop dures, ou encore trop gentilles ?

## Vérifié, non vérifié
- **Vérifié** : les golden et les rediffusions du jeu n'ont pas bougé ; sans élément actif, la partie est celle du jeu, pose par pose ; la vraie construction de production ne contient ni panneau ni règles (`horsProduction.test.ts`) ; tous les tests e2e de Blocks. L'état de la CI est sur la PR 466.
- **Premier chargement** (script d'accueil, gzip) : 14 096 octets en production, contre 14 210 avant ; sur l'aperçu, qui porte le prototype, 14 208 contre 14 224
- **Non vérifié** : un vrai téléphone, le plaisir de jeu, Firefox et WebKit. Les bots ne sont pas des joueurs : le sens des écarts est sûr, pas leur taille exacte. Le bot n'a utilisé Échanger que bloqué, par construction.
- **À décider côté plateforme** : `docs/regles/blocks/` n'est pas une zone de jeu permise par le contrôle des fiches ; ce lot y écrit parce que son prompt le demande.
