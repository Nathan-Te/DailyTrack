# Lot TCG3 (Track) — Le tutoriel d'arrivée

Un petit circuit fixe où chaque consigne apparaît au moment où elle sert et se valide par le geste. **Jamais classé, envoyé ni enregistré** ; golden et `SIM_VERSION` inchangés (un circuit s'ajoute, la physique ne change pas). Règle : `docs/track/tutoriel-lot-tcg3.md` (renvoi dans `apps/web/CLAUDE.md`). Maquette : `docs/crazygames/track/maquettes/`, écran 1.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?tutoriel`**, une fois au clavier et une fois sur téléphone. Puis l'accueil de Track › « Comment jouer » › **« Essayer le tutoriel »**. Aussi : `/track/admin/` › « Tutoriel d'arrivée », et Réglages › Commandes › « Rejouer le tutoriel ».

## Captures
| | ordinateur | téléphone (844 × 390) |
|---|---|---|
| Tourner (les touches du joueur ; au doigt, les flèches pulsent) | ![](img/lot-TCG3-tourner-ordinateur.jpg) | ![](img/lot-TCG3-tourner-telephone.jpg) |
| Freiner dans l'épingle (au doigt, FREIN pulse) | ![](img/lot-TCG3-freiner-ordinateur.jpg) | ![](img/lot-TCG3-freiner-telephone.jpg) |

Outil : `CAPTURES=1 npx playwright test captures-lot-tcg3 --project=chromium` (le compteur d'images en bas à gauche vient de `?debug`).

## Le circuit
`TUTORIEL_SPEC` (`packages/sim/src/tutoriel.ts`, avec `parseTrack`) : 31 blocs à rebords. On trouve dans l'ordre :
- 4 droites pour accélérer ;
- un virage large, puis le 1ᵉʳ point de passage ;
- un virage serré, puis la plaque turbo ;
- l'épingle (deux virages serrés), puis le 2ᵉ point de passage ;
- un petit tremplin, un virage large, puis le 3ᵉ point de passage et l'arrivée.

Le pilote automatique le finit à chaque adhérence de `PILOT_GRIPS`, en ≈ 27 s ; un débutant doit mettre 40 à 60 s. Test : `packages/sim/test/tutoriel.test.ts`.

## Les consignes (une à la fois, déclenchées par le bloc sous la voiture)
1. **Accélérer** : le gaz tenu 0,4 s. Image : la touche, la gâchette, ou GAZ qui pulse.
2. **Tourner** : dans le premier virage, le volant tenu 0,25 s. Image : ← →, le stick, ou les flèches qui pulsent.
3. **Passer le point de passage** : au 1ᵉʳ portique.
4. **Prendre le turbo** : sur la plaque. Elle est passée si on la manque.
5. **Freiner dans l'épingle** : 0,12 s de frein cumulé. Image : la touche, la gâchette, ou FREIN qui pulse.
6. **Revenir au dernier point de passage** : après une chute, après 3 s coincé, sinon au 3ᵉ point de passage. Elle se valide par la demande de retour (R, Y, ou le drapeau qui pulse).
7. **Finir** : à l'arrivée.

Chaque consigne faite joue un « ding » : deux sinus aigus, une variante du tic d'interface, dans `son/extension.ts`. **Les touches affichées sont celles du joueur** (lot M2). L'image suit la dernière entrée : clavier ou manette.

- **« Passer le tutoriel »** est toujours en vue, en haut à droite. Il se déclenche par le bouton, par la touche **K** (l'action `passer`, réglable ; **jamais Échap**, qui reste la pause) ou par le bouton **B** de la manette. Il mène à l'accueil de Track.
- **La fin** affiche « Prêt à courir ! » / “You're ready!”, avec les effets d'arrivée de TCG1 : feu, confettis, son et ralenti. Le bouton principal est « Courir le circuit du jour » (course directe) ; il y a aussi « Rejouer le tutoriel » et « Accueil ». Le tutoriel fini ou passé est gardé dans `GameSettings.tutoriel` (`cdj:settings`, déjà dans `CLES_GARDEES` : aucune clé nouvelle, mentions légales inchangées).
- **L'option `tutorielAuLancement`** (`VITE_TUTORIEL_AU_LANCEMENT=1` à la construction) lance le tutoriel au premier lancement, s'il n'a jamais été fait et que l'adresse ne choisit rien. Elle est **éteinte sur Du Jour** ; le build CrazyGames l'allumera.

## Vérifié
- En local :
  - typecheck ;
  - tests unitaires de `apps/web`, `packages/ui`, `packages/profile` et `packages/sim` (tutoriel, légèreté), dont les nouveaux `test/tutoriel.test.ts` (sim et web) ;
  - `homeLogic`, `admin`, `catalogue`, `commandes` ;
  - `npm run traductions` et `npm run consignes`.
- E2E `e2e/tutoriel.spec.ts`, 3 tests verts en 34 s :
  - il se finit ;
  - il se passe par K et au doigt ;
  - Échap ne le passe pas ;
  - le bouton tactile pulse ;
  - « Essayer le tutoriel » l'ouvre ;
  - **aucune requête autre qu'une lecture** ne part vers le serveur.

  Le spec est déclaré dans la fiche (nouvelle zone `track-tutoriel`, plus `track-coeur`) et dans `durees.json`, avec 60 s estimées : à remesurer.
- **Budgets** : tous sous leur plafond. Le premier chargement **`track.horsThree` prend +0,78 Ko** (157,72 → 158,50 Ko, plafond 159 : marge 0,50 Ko). Ce coût vient de la décision au démarrage et des branchements de `main.ts`. Le module du tutoriel (consignes, textes, feuille) est chargé à la demande.
- Non vérifié : sur un vrai téléphone, à une vraie manette, et le son à l'oreille.

## Décisions laissées à Nathan
1. **`docs/regles/web/**` n'est pas dans les zones de la fiche.** La validation des fiches le refuse : `CHEMINS_HERITES.track` dans `packages/core/src/fiche.ts`, une zone partagée. Le changement de cette ligne a été bloqué ici. Conséquences :
   - seul `docs/track/**` est ajouté ;
   - la fiche de règles est dans `docs/track/tutoriel-lot-tcg3.md`.

   Un lot de la plateforme peut ajouter `"docs/regles/web/"` à `CHEMINS_HERITES.track`, puis on déplacera la fiche.
2. **La touche K et le bouton B pour « Passer »** : réglables, mais à confirmer.
3. **La manette** : le tutoriel est une course, il n'a donc pas de ligne dans `ECRANS_MANETTE` (la manette reste celle du jeu). L'écran de fin réutilise `#finish`, déjà déclaré.
4. **La marge de `track.horsThree`** est de 0,50 Ko : le prochain lot de Track devra retirer ailleurs ou demander un relèvement.
5. **L'étiquette `jeu:track`** est posée sur la PR : le nom de la branche ne contient pas « track ».

## Pour les joueurs
- [Track] Un tutoriel jouable : un petit circuit où chaque consigne apparaît au bon moment (accélérer, tourner, freiner, turbo, points de passage), avec tes touches. // A playable tutorial: a short track where each tip shows up right when you need it (throttle, steer, brake, boost, checkpoints), with your own keys.
- [Track] « Comment jouer » propose « Essayer le tutoriel », et les Réglages « Rejouer le tutoriel ». // "How to play" now offers "Try the tutorial", and Settings "Replay the tutorial".
