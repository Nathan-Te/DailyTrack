# La variante douce des jeux — mode d'emploi (lot UI1)

Règles : charte, [identite.md](identite.md) § 9 (révision 23) et § 14. Aperçu : page `/ui/`, « Jeux : la nouvelle interface ». Un jeu qui n'active rien ne change pas.

## Activer (dans le lot du jeu)

1. `index.html` : `<body data-dj-doux="track">` (ou `jump`). Un autre jeu ajoute d'abord ses jetons à `JEUX_DOUX` (`packages/ui/src/douxJetons.ts`), puis `MAJ_JETONS=1 npx vitest run packages/ui/test/doux.test.ts`. Un jeu du kit importe en plus, dans son `main.ts`, une feuille de ses seuls jetons avant `jeu-doux.css` (modèles : `douxJetons.blocks.css`, `douxJetons.gravity.css`).
2. Point d'entrée : `import "@cdj/ui/src/doux.css";`, après les feuilles du socle. Les pièces neuves : `import … from "@cdj/ui/src/doux"` (absentes de `@cdj/ui`, pour ne rien coûter aux autres).
3. L'ambiance : **rien à faire**. `pagesDuSocle` voit l'attribut et écrit dans `<head>` un script qui pose `data-ambiance` sur `<html>` avant le premier affichage (`cdj:ambiance` lu, jamais écrit ; sinon le réglage de l'appareil). La construction CrazyGames ne l'a pas : claire.
4. Ajouter le jeu à la liste `actifs` de `packages/ui/test/doux.test.ts`.
5. **Mentions légales** : elles disent que l'ambiance est celle du portail ; le premier jeu activé ajoute, sur les deux pages (`mentions-legales/`, `legal/`), que les jeux la lisent aussi.

## Un jeu du kit (`brancherJeu`, lot UI4-B)

Blocks et Gravity (lot DA8) l'ont fait ; Pinball et les autres suivent les mêmes gestes, sans écrire une règle d'écran :

1. Ses jetons dans `JEUX_DOUX` (couleur d'action tirée de son étiquette, sa police pour les titres et les chiffres seulement), puis `MAJ_JETONS=1 npx vitest run packages/ui/test/doux.test.ts`, et son nom dans la liste `actifs`.
2. `index.html` (et `verify.html`) : `<body data-dj-doux="<id>">`.
3. Point d'entrée : `@cdj/kit/jeu-doux.css` **à la place de** `@cdj/kit/jeu.css` ; `const doux = import("@cdj/kit/jeu/doux"); brancherJeu(…, { doux: () => doux })` (demandé dès le départ : l'accueil ouvre « Comment jouer » et les Réglages sans attendre, et le kit ne coûte rien aux autres jeux).
4. Catalogues fr et en : `fin.encore.bronze`, `.argent`, `.or`, `.diamant` (« Encore {reste} points pour l'Or »), si le jeu a des médailles.
5. Fiche : `"doux-"` dans `budget.aLaDemande`, puis `npm run fiches`. **Le budget est à vérifier d'abord** : Blocks a coûté ≈ 1,3 Ko au premier chargement et ≈ 3,3 Ko à la demande.
6. Retirer l'habillage propre au jeu et l'interdire par un test (`apps/blocks/test/habillage.test.ts`, `apps/gravity/test/habillage.test.ts`).
7. La partie (scène, plaques, boutons) est à convertir jeu par jeu ; les vérifications axe de chaque écran : `apps/blocks/e2e/varianteDouce.ts`. Une partie en plein écran, plaques comptées en rangées : Gravity (`apps/gravity/src/hud.css`, `e2e/interface.spec.ts`). Ce que la pause ajoute au score (distance, pièces) : `hud().pause`.

## Les pièces

| pièce | classe ou fonction |
|---|---|
| panneau, titre, légende, bloc creux | `.doux-panneau`, `.doux-titre`, `.doux-legende`, `.doux-bloc` |
| aplat ; écran sans aplat (menu, Garage) | `.doux-aplat` ; `.cadre.doux-sans-aplat` |
| boutons | `.dj-bouton` (action forte : `--track`, `--jump`, `--marque`), `.doux-bouton--plat`, `.doux-rail` |
| tuiles | `.doux-tuile`, `.doux-tuile--action`, `__textes`, `__titre`, `__detail` |
| étiquettes | `.doux-puces`, `.doux-puce`, `--forte`, `--visee` |
| médaille héros (éclat) ; petite ; échelle des quatre | `medailleDouce(type, nom)` ; `petiteMedaille(type, nom?)` (sans `nom` : décorative) ; `echelleMedailles(nom, cibles)` — dessin : charte § 14, `medailles.css` |
| plaque de course | `plaqueCourse(...cases)` |
| bouton tactile | `boutonTactile({ texte, nom, action })` |
| barre du bas du menu | `barreDuBas(nom, entrees)` |
| classement, fenêtres, barre et pied d'écran | les composants du socle, habillés d'office dans un `.doux-panneau` |

Les textes viennent du catalogue **du jeu** (les fonctions n'en ont aucun). Téléphone couché : les tailles se réduisent sous 500 px de haut.

## Retirer de l'ancien habillage (pour ne pas payer deux fois)

- le voile à rayures et ses variantes par thème (`--dj-voile` devient l'aplat : supprimer les motifs, pas les redéfinir) ;
- les cadres noirs : bordures de 3 px, ombres nettes, coques, stries et bandes des étiquettes ;
- les surcharges locales de boutons, tuiles, puces, médailles, fenêtres, classement et podium ;
- les styles des plaques du HUD et des boutons tactiles ;
- les couleurs de texte écrites pour un fond crème à l'intérieur d'un panneau : la nuit, elles ne se lisent plus (utiliser `--dj-texte`, `--dj-doux`).

Mesurer avant et après avec `node scripts/budgets.mjs` ; vérifier les deux ambiances avec axe.
