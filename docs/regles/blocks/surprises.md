# Blocks — les symboles (lot B10)

Cinq cases spéciales, choisies par Nathan après l'essai du lot B9 (`docs/blocks/lots/lot-B9-surprises.md`). Les pouvoirs et le panneau d'essai ont été écartés : leur code n'existe plus.

## Où est quoi
- `packages/blocks-sim/src/symboles.ts` (les cinq symboles, leur tirage, leur rythme, la valeur d'une case) et `resoudre.ts` (la chaîne). `partie.ts` joue toutes les règles : **`Contenu.g` décide** (tirage 7 : avec symboles ; 6 : règles v3 ; 3 : règles v1).
- `apps/blocks/src/symboles.ts` : la couche d'affichage, créée seulement si la partie a des symboles (`partie.annonce()`). `symbolesIcones.ts` : les dessins. `catalogue.symboles.ts` : les textes français, **chargés avec la partie** ; les anglais sont dans `catalogue.en.ts`. Rien de cela n'est dans le premier chargement (`test/horsProduction.test.ts`).
- Les essais locaux (scénarios, bot, `window.__blocks`, `window.__symboles`) sont dans le morceau `tune-essais.ts` : un joueur ne le charge pas.

## Règles
- **Rythme** : une série sur trois porte un symbole (9 pièces), puis une sur deux (6 pièces) à partir de la série 10. Pas plus vite : à 3 pièces, les parties du bot fort devenaient interminables. Annoncé à l'avance.
- **Tirage** : un sac par tour (chaque symbole une fois ; l'aimant un tour sur deux), jamais deux fois de suite le même. Le type, l'emplacement et la case viennent de la graine et du rang de la surprise, **jamais de la grille**. (La pièce qui le porte est, elle, tirée selon la grille : la case du symbole est un rang dans la pièce reçue.)
- **Un symbole part quand sa case disparaît**, quelle qu'en soit la cause. Bombe : 3 × 3. Éclair : sa ligne et sa colonne. Étoile : points de l'action doublés. Peinture : toutes les cases de la même famille. Aimant : tout tombe, les lignes remplies s'effacent.
- **Points** : 20 par case détruite par un effet, multipliés par le rang dans la chaîne. À partir du rang 3, la grande chaîne donne un bonus.
- **Symboles collés** (par un côté, `fusionDe`) : quand l'un part, il emporte l'autre. Bombe + bombe : 5 × 5. Éclair + éclair ou bombe : trois lignes et trois colonnes. Ces deux-là comptent pour deux rangs. Étoile + un autre symbole : ×3, et l'autre garde son effet. Les autres paires ne font rien.
- **Pièces un peu plus dures** que le tirage v6 (rampe plus raide, série posable garantie moins longtemps, coup de pouce plus rare) : sans cela, les parties s'allongeaient de moitié.
- **Meilleure chaîne** : `meilleureChaine`, montrée par le bilan de fin. Rien n'est gardé dans le navigateur ni envoyé au serveur ; elle ne départage personne.

## Un jour d'avant garde ses règles
Un jour figé en tirage 6 se joue et se rejoue **sans symbole**, avec ses propres seuils. Le serveur demande à chaque niveau sa version (`generateurDuNiveau`, `apps/api/src/blocks.ts`) ; une rediffusion de l'autre version est refusée (409 `version`). `test/v3.test.ts` compare le code d'aujourd'hui à des parties écrites par l'ancien (`v3-reference.json`, jamais régénérées).
**Essai de bout en bout** (`npm run smoke`) : le jour de la bascule est encore en tirage 6 ; `contenuDEssai` (`apps/api/scripts/blocks-essais.ts`) joue donc le vrai jour avec le tirage de son fichier.

## À l'écran
La simulation rend toute la chaîne d'un coup (`etapes`) ; l'écran la montre étape par étape (0,37 s, puis de plus en plus vite, 0,22 s au moins), un demi-ton plus haut à chaque étape. **La pose suivante termine la chaîne aussitôt** (`presser`) : elle n'attend jamais.
**Avant de poser** : la pièce tenue au-dessus d'une place joue la pose sur une copie (`previsionCourante`, une fois par position) ; les cases que chaque effet emportera prennent sa couleur, l'aimant montre des flèches, la bande nomme la chaîne et les points. Après un aimant, rien n'est plus marqué : les cases auront bougé. Toucher un symbole montre sa zone 3 s et l'explique.
Une couleur par effet (`teinte`), prise dans les jetons ; la goutte prend la couleur qu'elle effacera. La bande n'écrit jamais sous 12 px (`e2e/symboles.spec.ts`). « Mouvements réduits » : ni secousse, ni reflet, ni vol.

## Essayer et mesurer
`?scenario=chaine` (une pose, sept étapes), `?scenario=fusion` (symboles collés). `npm run mesure:symboles -w @cdj/blocks-sim` (scores, durées et utilité de chaque symbole). Images : `CAPTURES=<dossier> npx playwright test captures-b10` dans `apps/blocks`.
