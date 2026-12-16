# Le tutoriel d'arrivée (lot TCG3)

> Fiche du lot TCG3 (Track, préparation de CrazyGames ; Du Jour en profite par « Comment jouer »). Renvoi dans [`apps/web/CLAUDE.md`](../../apps/web/CLAUDE.md). README du lot : `docs/lots/lot-TCG3-tutoriel-arrivee.md`. Maquette : `docs/crazygames/track/maquettes/`, écran 1.
> **Pourquoi ici et pas dans `docs/regles/web/`** : la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) refuse encore `docs/regles/web/**` dans `zones.jeu` de Track ; la fiche rejoindra `docs/regles/web/` quand un lot de la plateforme l'y aura ajouté.

## Rien n'est classé
- **Le tutoriel n'est ni classé, ni envoyé, ni enregistré, ni compté pour une médaille** : `best = null` (pas de `loadBest`), pas de `saveBest`, `Online` sans date (aucun classement, aucun envoi), pas d'annonce (`scenario !== "jour"`), pas d'accueil (`homeAllowed` faux). `finishRun` passe à `finirTutoriel` avant tout le reste. Vérifié : `e2e/tutoriel.spec.ts` (aucune requête autre qu'une lecture vers le serveur).
- **Seule donnée gardée : `GameSettings.tutoriel`** (dans `cdj:settings`, réglage gardé de `CLES_GARDEES` : aucune clé nouvelle), vrai quand le tutoriel est fini ou passé.
- `packages/sim` n'a pas changé de physique : golden et `SIM_VERSION` inchangés ; seul un circuit s'ajoute.

## Le circuit (`packages/sim/src/tutoriel.ts`)
- `TUTORIEL_SPEC`, écrit à la main avec `parseTrack` (comme `TEST_TRACK_SPEC`) : 31 blocs, tous à rebords sur la route — départ, 4 droites (accélérer), un virage large à droite, le 1ᵉʳ point de passage, un virage serré à gauche, la plaque turbo, l'épingle (deux virages serrés à droite, à freiner), le 2ᵉ point de passage, un petit tremplin (`J`), un virage large à gauche, le 3ᵉ point de passage, l'arrivée. `TUTORIEL_REPERES` : l'indice de bloc de chaque endroit.
- Fichier **léger** (il n'importe que `./track`) ; le module du tutoriel le tire à la demande. Test : `packages/sim/test/tutoriel.test.ts` — le pilote automatique le finit à chaque adhérence de `PILOT_GRIPS` (≈ 27 s ; un débutant met 40 à 60 s), sans chute, avec au moins un freinage.

## Les consignes (`apps/web/src/tutoriel/`)
- `tutorielLogique.ts` (pur, testé : `apps/web/test/tutoriel.test.ts`) : **une consigne à la fois**, dans l'ordre accélérer → tourner → passer le point de passage → prendre le turbo → freiner dans l'épingle → revenir au dernier point de passage → finir. Chacune a une **fenêtre de blocs** (`FENETRES`) où elle peut se montrer ; elle **se valide par le geste** (gaz tenu 0,4 s, volant 0,25 s, frein cumulé 0,12 s, plaque ou turbo actif, point franchi) et **est passée** si la voiture sort de sa fenêtre sans le faire (le turbo manqué). Un temps de repos (0,7 s) entre deux consignes.
- **« Revenir au dernier point de passage »** se montre après une chute (une fois la voiture revenue), après 3 s coincée à l'arrêt, ou au 3ᵉ point de passage ; elle se valide quand le joueur demande le retour (le compteur de reprises monte) sans tomber.
- **« Finir »** vient après, près de l'arrivée, et se valide à l'arrivée.
- L'état lu à chaque image (`etatCourse` : bloc sous la voiture, points, reprises, chute, vitesse, commandes, turbo, arrivée) est **en lecture seule** ; gelé (pause, fenêtre), rien n'avance.
- `tutoriel.ts` (**module à la demande**, `import()` de `main.ts` seulement si le tutoriel est voulu ; feuille `tutoriel.css`, textes `catalogue.course.tutoriel.*.ts` ; il n'importe rien du premier chargement : les outils du jeu lui sont prêtés par `HoteTutoriel`, comme au choix des fantômes) : la barre (titre, une pastille par consigne), la plaque de la consigne (`#tutoriel-consigne`, `role="status"`, `data-consigne`) avec l'image de la commande : **au clavier la touche dessinée, à la manette le bouton, au toucher le bouton tactile qui pulse** (classe `tuto-allume` sur `#touch .pedal-gas`, les flèches, `.pedal-brake`, `#btn-respawn`). **Les touches sont celles du joueur** (lot M2 : `nomsTouches`, `nomLiaison`, `parametres`, redessinées à chaque changement). L'appareil suit la dernière entrée (clavier ou manette ; le toucher reste le toucher). Une consigne faite joue **le « ding »** (`ponctuel("ding")`, `son/extension.ts` : deux sinus aigus, une variante brillante du tic d'interface).
- Pendant le tutoriel, `body.tutoriel` cache le titre du circuit, l'intro et le classement.

## « Passer le tutoriel »
- Toujours en vue, en haut à droite (`#tutoriel-passer`) ; **au clavier l'action `passer`** (`ACTIONS_TRACK`, `KeyK` d'origine, réglable dans Réglages › Commandes ; **jamais Échap**, que CrazyGames réserve à la sortie du plein écran : Échap reste la pause) ; **à la manette** la même action (bouton B, `b1`, front montant, lu par le module à chaque image). Pas de ligne dans `ECRANS_MANETTE` : le tutoriel est une course, la manette y reste celle du jeu.
- Passer marque `tutoriel` et mène à **l'accueil de Track** (`homeHref`) ; dans le build CrazyGames, ce sera son menu (lot à venir).

## La fin
- `finirTutoriel` (`main.ts`) : l'écran d'arrivée (`#finish`, déjà dans `ECRANS_MANETTE`) titré « Prêt à courir ! » / “You're ready!”, le temps, une ligne ; ni médaille, ni classement, ni partage ; **les effets d'arrivée de TCG1** (feu d'arrivée au plus beau, confettis, son, ralenti). Bouton principal **« Courir le circuit du jour »** (`#tutoriel-fin-jour` → `jourHref` : course directe, `home=0`), « Rejouer le tutoriel » (sur place), « Accueil ».

## Quand il s'ouvre (`wantsTutoriel`, `homeLogic.ts`)
- **Toujours avec `?tutoriel`** (adresse d'essai, page d'admin de Track : scénario « Tutoriel d'arrivée » et son raccourci ; « Essayer le tutoriel » de « Comment jouer » ; « Rejouer le tutoriel » des Réglages › Commandes — ni dans le Salon ni en spectateur). `tutoriel` est un lien direct (`DIRECT_KEYS`) et un choix de circuit (`CIRCUIT_KEYS`) : l'accueil et les autres liens l'abandonnent.
- **Au lancement seulement si l'option `tutorielAuLancement` est active** (`VITE_TUTORIEL_AU_LANCEMENT=1` à la construction ; **éteinte sur Du Jour**, qui garde son accueil ; le build CrazyGames l'allumera), que le tutoriel n'a jamais été fait et que l'adresse ne choisit rien (ni lien direct, ni `home=1`).

## Tests
`packages/sim/test/tutoriel.test.ts`, `apps/web/test/tutoriel.test.ts`, `homeLogic.test.ts`, `admin.test.ts`, `catalogue.test.ts` ; e2e `e2e/tutoriel.spec.ts` (zone `track-tutoriel` de la fiche, et `track-coeur`) : il se finit (pilote automatique, pas à pas), il se passe (K, le bouton au doigt), Échap ne le passe pas, le bouton tactile pulse, « Essayer le tutoriel » l'ouvre, rien n'est envoyé. Captures : `CAPTURES=1 npx playwright test captures-lot-tcg3 --project=chromium`.
