# Lot UI4-T — La nouvelle interface de Tower

**Aperçu : https://playdujour-recette--pr-475-pgb6lcge.web.app/tower/**

## Scénario pour Nathan
Ouvrir `/tower/` sur l'aperçu → « Jouer » → poser quelques pièces → en laisser tomber trois → arrivée → pause, réglages, classement. Refaire sur téléphone, puis dans l'autre ambiance (lune / soleil du portail).

## Fait
Variante douce activée ; accueil en scène ouverte ; partie en plaques sombres avec « Suivante » en jouet ; arrivée en panneau ; pause, « Comment jouer », classement, amis, réglages, commandes et archives ; « Bientôt » ; médailles de `@cdj/ui` ; ancien habillage retiré et interdit par un test. Détail : `docs/regles/tower/la-variante-douce-lot-ui4-t.md`.

## Captures
Chaque planche : ordinateur clair et nuit, téléphone clair et nuit.

### Accueil
![Accueil](lot-UI4-T/accueil.jpg)

### Partie
![Partie](lot-UI4-T/partie.jpg)

### Arrivée
![Arrivée](lot-UI4-T/arrivee.jpg)

### Pause
![Pause](lot-UI4-T/pause.jpg)

### Comment jouer
![Comment jouer](lot-UI4-T/aide.jpg)

### Classement
![Classement](lot-UI4-T/classement.jpg)

### Réglages
![Réglages](lot-UI4-T/reglages.jpg)

### Archives
![Archives](lot-UI4-T/archives.jpg)

### Bientôt
![Bientôt](lot-UI4-T/bientot.jpg)

## Écarts avec la référence et changements de place
- Hauteurs au millième (« 4,602 M »), comme partout dans Tower ; Rubik Mono One écrit « m » en capitale.
- La barre du bas de l'accueil n'a pas d'icônes.
- Arrivée : « Rejouer » sous les étiquettes, puis le classement ; les vies sont une étiquette ; les quatre médailles sont une échelle, la réplique sous elles ; la petite tour est retirée.
- Portrait : l'arrivée est un panneau en bas, et la caméra monte la tour au-dessus de lui.

## Poids (octets gzip, plafonds inchangés)
`tower.jsCss` 41 323 (marge 677) · `tower.jeu` 187 987 (5 013) · décors 4 132 · habits 5 484 · anglais 5 614 · polices 52 212 (−10 800).
Pour tenir : textes de la partie passés dans `catalogue.jeu.fr.ts`, Archivo 600 retiré, plus de préchargement du JavaScript des `import()`.

## Tests modifiés
- `packages/ui/test/doux.test.ts` : Tower rejoint les jeux actifs.
- `chargementALaDemande.test.ts` : `apercuPiece.ts` remplacé par `suivanteJouet.ts`.
- `e2e/partie.spec.ts` : l'accueil sur téléphone vise le panneau de titre au lieu de la coque.
- Neufs : `test/interface.test.ts`, `e2e/accessibilite.spec.ts` (avec `axe.ts`, copie de Jump ; dépendance de développement `@axe-core/playwright`).

## Non vérifié / faible
- Pas essayé sur un vrai téléphone ni sur iPhone ; marges `env()` non vues. Manette : couverte par le test de ses déclarations, pas essayée.
- Les six thèmes et les deux styles de décor n'ont pas été tous regardés (captures : Banquise).
- Arrivée : sur ordinateur, les médailles sont sous le bas du panneau (défilement).
- J'ai ouvert plus de captures que les cinq prévues par les consignes.
- Le spec d'axe ne se lance pas pour une PR qui ne touche que le socle : `main` tient à moins de 5 s du budget de 1 000 s de specs d'une PR large. Il tourne quand Tower ou son serveur change, et en CI complète.
- CI, run [52343924046](https://github.com/Nathan-Te/DailyTrack/actions/runs/52343924046) : « CrazyGames » annulé à 20 min, l'étape `actions/checkout` étant restée bloquée (rien du lot n'avait tourné) ; relancé une fois.

## Pour les joueurs
- [Tower] Tower prend la nouvelle interface : accueil, partie, arrivée et menus. // Tower gets the new look: home, game screen, results and menus.
