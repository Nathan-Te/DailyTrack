# Sensations de Daily Jump (lot JCG3)

Pourquoi : CrazyGames a refusé Daily Jump pour sa qualité d'ensemble. Ce lot fait pour Jump ce que TCG1 a fait pour Track (`docs/regles/web/sensations-de-course-lot-tcg1.md`) et aligne le build CrazyGames sur celui de Track (TCG7). **Le tutoriel d'arrivée est le lot suivant.**

## Règle d'or
**Présentation seule**, comme `fx.ts` : `jump-sim`, golden, rediffusions et jours figés ne bougent pas ; aucun objet créé à chaque image (calques DOM créés une fois, `Particles` recyclé) ; les niveaux de qualité sont respectés (`feelLevels` : « Effets visuels » règle toujours la poussière) ; **le recommencer instantané est sacré** (`Sensations.reset()` éteint temps, éclats et attente d'arrivée). Les secousses restent réservées aux moments forts (lot 14) : mort, arrivée, record ; jamais le saut ni la réception.

## Fichiers (`apps/jump/src/`)
| fichier | rôle |
|---|---|
| `sensationsLogique.ts` | pur et testé : `ReglagesFx` (le dosage), `FX_DEFAUT`, `FX_COUPES` (`?fx=off`), `dosageJoueur` (« Réduire les effets »), `TempsVu` (image figée puis ralenti, en temps réel), `claque`, `coupDeZoom`, `zoomDeLArrivee`, `passageDeMorceau`, `dansOuverture` |
| `sensationsSons.ts` | recettes sonores procédurales (`SoundSpec`), jouées par `audio.jouer` |
| `sensations.ts` + `sensations.css` | la classe `Sensations` : calques DOM `.fx` (`#fx-flash`, `-grand`, `-ecart`, `-serie`, `-marque`, `-anneau`), grossit `#decompte` du HUD |
| `sensationsPanneau.ts` | le panneau `?debug&fx` (français, outil interne) |

**À la demande** : `main.ts` ne charge ces modules que par `import()` après la scène (premier chargement : seulement les crochets, ≈ +5 Ko gzip) ; rien n'attend leur arrivée. Pas de sensations en rediffusion (`?watch`), pendant le carnage, ni à l'accueil. Sous `?debug` seul, ni image figée, ni ralenti, ni attente d'arrivée (les e2e enchaînent morts et arrivées) ; `?debug&fx` les rétablit.

## Les grands moments
- **Départ** : le « 3, 2, 1, Partez ! » du HUD claque (grossi puis retombe), un bip par chiffre, au « Partez ! » un éclat au bord de l'écran, un coup de zoom et le son `go`.
- **Saut / réception** : la poussière du lot 8 ×1,8 par défaut (jamais de secousse).
- **Seconde voie** : éclat, onde et son `voieLente` quand le personnage franchit l'ouverture (`dansOuverture`).
- **Passage d'un morceau** : un tic et quelques étincelles (`morceau`) quand la section augmente (jamais au départ, ni après une mort). **La barre blanche qui balayait l'écran a été retirée au lot JCG5** (code, CSS, panneau `?debug&fx`).
- **Point de passage** : flash du bord (bleu Diamant en avance, terre cuite en retard), l'écart en grand au milieu (`fEcart`), carillon qui monte d'un cran par point en avance d'affilée, « N d'affilée ! » dès la série réglée.
- **Record battu / arrivée** : grand mot « RECORD ! » ou « ARRIVÉE ! » avec le temps, fanfare (`record`) ou `go`, foule, éclat blanc, confettis depuis les deux coins, **ralenti 1,3 s à 0,3 ×** et zoom, puis le bandeau d'arrivée ; **toute touche ou tout toucher abrège** l'attente.
- **Mort** : image figée 60 ms, ralenti 0,22 s à 0,4 ×, flash rouge du bord, anneau et nom de la cause (`fx.mort.<cause>`) à l'endroit de la mort, secousse ×2,5 du lot 14, le coup `mortPlus` ; le retour reste immédiat (`RESPAWN_TICKS`).

## Dosage
- **`?debug&fx`** : `#fx-panneau`, un curseur par clé de `ReglagesFx` (un test l'exige), gardé dans `jump:fx` (donnée de jeu, effacée au « Nouveau départ »), « Copier les réglages » (JSON dans l'ordre de `FX_DEFAUT`, à envoyer à la conversation de la plateforme → retouche « b »), « Par défaut ». Page d'outils `/jump/admin/` : case « Panneau des sensations ».
- **`?fx=off`** : `FX_COUPES` (tout ce qui se voit et touche au temps à 0 ; les sons gardent leur dosage).
- **« Réduire les effets »** (Réglages › Son et sensations, `reduceFx`) : plus d'éclat de lumière, de coup de zoom, de zoom d'arrivée ni d'image figée, secousse de la mort ramenée à celle du lot 14 ; grands mots, sons et confettis restent.

## Sons (tous procéduraux, Web Audio, aucun fichier, aucune licence)
`bip` (3 notes), `go`, `voieLente`, `morceau`, `record`, `foule` (18 claquements, suite fixe), `mortPlus`, `carillon(demi-tons)`, `retard`. Même mécanique que `audio.ts` (`SoundSpec` de `audioLogic.ts`, session `ambient`).

## Build CrazyGames (`apps/jump/crazygames/`)
- **Échap n'est jamais une touche du jeu** : `ecarterEchap` (`echap.ts`, installé avant le jeu) retire Échap de `keydown`/`keyup`/`keypress` ; la pause passe par **P** (réglable) et le bouton ⏸ ; les fenêtres se ferment par leur bouton. `retouches.ts` (ancres comptées, la construction s'arrête si une ancre disparaît) retire de `packages/ui/src/commandesEcran.ts` la ligne « Pause et retour » et « Échap annule » ; `ECRASEMENTS` (`textes.ts`) réécrit `aide.course` et `commandes.clavier.pause`.
- **AZERTY et QWERTY sans réglage** : toutes les touches de Jump sont lues par `KeyboardEvent.code` (place sur le clavier, jamais `key`) ; vérifié par l'e2e du build.
- **Anglais par défaut** (`langueDuSdk`), **un seul toucher depuis le lancement** (`markHelpSeen` avant le jeu : « Comment jouer » reste à la demande), **classement vide** : `accueil.classement.vide` et `classement.vide` invitent à faire le premier temps (fr + en), **invité** : « Sign in to join the leaderboard » (accueil et arrivée).
- e2e : `apps/jump/crazygames/e2e/build.spec.ts` (Échap sans effet, P, ⏸, AZERTY, aucun texte d'Échap, classement vide, un toucher).
