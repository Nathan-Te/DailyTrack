# Blocks en variante douce (lot UI4-B)

Référence validée par Nathan : [avant-apres-blocks.jpg](../../blocks/maquettes/avant-apres-blocks.jpg).

## Activation
`index.html` et `verify.html` : `<body data-dj-doux="blocks">` ; `main.ts` : `@cdj/kit/jeu-doux.css` et `doux` : `@cdj/kit/jeu/doux`, demandé au lancement. Jetons : `JEUX_DOUX.blocks` (action `#2A6FB0`, Rubik Mono One pour les titres et les chiffres).

## La partie
- **Une plaque sombre** (score, « Combo ×n », deux points = poses sans effacement encore permises), dessinée par la scène ; les boutons plein écran et pause du kit sont groupés dans une autre (`partie.css`).
- **L'annonce d'un symbole** est une plaque compacte sous la grille (dans la colonne de gauche sur un téléphone couché).
- **Le plateau des trois pièces** est une carte claire, sans étiquette, sans cases ni pointillés ; un anneau marque la pièce choisie au clavier. Échelle des pièces inchangée (`PART_PLATEAU` 0,46).
- **La grille ne bouge jamais pendant la partie** ; à la fin, `grilleSeule` la recentre pour l'arrivée et plus rien ne la couvre.
- **Pas d'habillage d'écran propre au jeu** : ni `blocks.css`, ni cadre d'encre, ni ombre nette (`test/habillage.test.ts`). Un manque se corrige dans le kit.
- Jetons : `main.ts` importe `@cdj/ui/src/douxJetons.blocks.css` (les siens seuls), pas la feuille de tous les jeux.
- Poids : `blocks.jsCss` (47 Ko) garde moins de 300 o de marge, `blocks.demande` est à 76 Ko.
