# Crédits

- **Code, voiture, effets et sons** : écrits pour ce projet.
- **Sons** (lot 9) : **entièrement procéduraux** (Web Audio : oscillateurs et bruit blanc filtré, voir `apps/web/src/audio.ts` et `audioLogic.ts`). **Aucun échantillon enregistré, aucune licence tierce.** Lot 55 : les moteurs sont des **boucles rendues par du code du dépôt** (`apps/web/outils/son/rendre-echantillons.mjs`, fichiers AAC dans `apps/web/src/son/boucles/`) : rien d'enregistré, rien d'externe.
- **Sons des sensations de course** (lot TCG1) : **procéduraux eux aussi** (`apps/web/src/son/extension.ts`) — le souffle du turbo et celui, plus grave et qui enfle, du super turbo (bruit filtré), le carillon des points de contrôle (trois partiels sinusoïdaux, un cran plus haut à chaque vert d'affilée), la foule qui acclame à l'arrivée (rumeur de bruit filtré, cris en balayage de filtre, applaudissements en bouffées de bruit ; plus fort et plus long avec une médaille), les clics de l'interface (une sinusoïde de 30 ms). Aucun fichier, aucune licence tierce.
- **Essai écarté** (lot 55) : des boucles CC0 trouvées en ligne ont été essayées pour la planche sonore puis retirées (`apps/web/src/son/boucles/LISEZMOI.md`) : aucune n'est dans le dépôt.
- **Voiture** : modèle low-poly **original** construit en code (`apps/web/src/carMesh.ts`) ; aucun modèle ni forme de véhicule existant n'a été repris.
- **Bibliothèques** : [Three.js](https://threejs.org) (licence MIT), Vite, Vitest, Playwright (outils de développement).
- **Police** : celle du système (aucune police chargée).
