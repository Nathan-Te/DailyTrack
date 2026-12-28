# Lot DA4 (plateforme) — Jump : nouvelle cover et 2D en volume (Forêt et Néon)

## À essayer (aperçu de la PR)
1. Accueil du portail : https://playdujour-recette--pr-470-vvwhkghj.web.app/ (la nouvelle illustration de Jump)
2. Forêt : https://playdujour-recette--pr-470-vvwhkghj.web.app/jump/?campagne=1-3&debug&ouverte
3. Néon, gravité inversée : https://playdujour-recette--pr-470-vvwhkghj.web.app/jump/?campagne=5-2&debug&ouverte
4. Menu puis Look : https://playdujour-recette--pr-470-vvwhkghj.web.app/jump/?menu&debug

En bas de l'écran : images par seconde, « Copier », « Après → Avant ».

## Ce qui est fait
- **Cover** : les deux fichiers de `apps/portail/illustrations/`, en production au prochain déploiement. Vérifiée en clair et de nuit, ordinateur et téléphone.
- **Jumpy** dans tous les thèmes, au menu, dans le Look et ses vignettes. Teintes, yeux, chapeaux se posent comme avant.
- **Forêt et Néon** : sol, fond en trois plans, pics, drapeaux, et le trait et la lumière sur tous les éléments. Usine, Glace, Nuit, Désert gardent leur décor.
- **Bascule** : hors production et hors CrazyGames ; `?volume=0` (ancien), `?volume=simple` (palier simple), case dans `/jump/admin/`. Morceau à la demande, attendu 1 s au plus.
- Règles et recette d'un thème : `docs/regles/jump/2d-en-volume.md`.

## Avant, après, référence
![1-3 et 5-2 : avant, après, référence](lot-da4/avant-apres.jpg)

## Jumpy et quatre looks
![Jumpy avec quatre looks](lot-da4/jumpy-looks.jpg)

## Toutes les mécaniques
![Forêt](lot-da4/mecaniques-foret.jpg)
![Néon](lot-da4/mecaniques-neon.jpg)

## Contrastes (le plus faible sur le ciel et les trois plans)
| | pic | danger | jaune | plateforme |
|---|---|---|---|---|
| Forêt | 3,14 | 3,15 | 7,71 | 2,65 |
| Néon | 3,07 | 3,11 | 7,62 | 1,92 |

Seuils tenus : 3:1 pour le danger et le jaune, 1,45:1 pour les plateformes (`apps/jump/test/volume.test.ts`). Pic contre plateforme : 1,19 (Forêt) et 1,60 (Néon) ; c'est le trait sombre qui les sépare (5,3 et 5,6 contre le pic).

## Poids
| ligne | avant | après | plafond |
|---|---|---|---|
| `jump.jsCss` | 433 392 o | 434 092 o (+700 o) | 438 Ko |
| `jump.volume` (neuve) | — | 8 016 o | 25 Ko |

**`jump.jsCss` devait ne pas grossir : il prend 700 o** (le branchement dans la scène, le chargement et le paramètre d'adresse).

## Ce qui reste loin de la référence
- Pas d'étoile, de ponts ni de tapis mis en scène comme sur l'image ; la référence est composée, les niveaux sont les vrais.
- Les éléments (lasers, scies, presses, canons, ennemis, arrivée en damier) n'ont que le trait et la lumière : ils ne sont pas redessinés. Les halos des lasers paraissent très clairs.
- Les fantômes et la foule du carnage restent des carrés.

## Ce qui jure à côté du nouveau Jumpy (Usine, Glace, Nuit, Désert)
Leur sol est plat, sans trait sombre : Jumpy, les blocs et les pics ressortent comme posés dessus. C'est net en Nuit et en Usine (sombres), moins en Désert (contour sombre déjà là).

## Non vérifié
- Aucun vrai téléphone : ni les images par seconde (les 60 i/s visées ne sont pas mesurées), ni la mémoire sur un niveau long, ni Safari.
- Le carnage, le build CrazyGames et « Réduire les animations » n'ont pas été regardés à l'écran (CrazyGames et la production : tests seulement).
- Les poses « saute », « tombe » et « rate » de Jumpy n'ont pas été relues image par image.

## Pour les joueurs
- [Du Jour] Jump a une nouvelle illustration sur l'accueil. // Jump gets new artwork on the home page.
