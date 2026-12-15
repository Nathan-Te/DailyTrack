# Lot JCG7 (plateforme et Jump) — le look de Jumpy

Règles : [`docs/jump/look-lot-jcg7.md`](../look-lot-jcg7.md). Maquette : `docs/jump/maquettes/look.html` (lot MQ2). **Tout se gagne en jouant, aucun achat. Physique, golden, `JUMP_SIM_VERSION` (14), générateur (26), jours figés, campagne figée : inchangés** ; production de Du Jour identique (le menu et le look n'y existent pas), hors l'e2e corrigé. **Pour les joueurs : rien** (le menu n'est qu'en recette et sur CrazyGames).

## Ce qui change
- **Six catégories, 34 objets à gagner + 6 de départ** (`packages/jump-sim/src/look.ts`, pur et testé) ; **une seule règle d'avancement** (`progresLook`) pour le serveur et le jeu ; séries de **7, 14, 21 et 30 jours**.
- **Le moteur d'affichage** (`apps/jump/src/apparence/course-look*`, à la demande) : couleur (corps, pieds, traînée), yeux et chapeau dessinés sur le personnage de `@cdj/visuels` (non modifié), traînée, mort et arrivée sur une surcouche ; « Réduire les effets » coupe les trois effets ; seul ton Jumpy le porte (PE1 : les autres).
- **Tuile Look du menu** (« 5 / 34 objets », badge des nouveaux) → **écran Look** : Jumpy au centre avec son look, six onglets, la grille (gagné, ou verrou et sa condition), « Équiper », « Saut », « Mort », « Arrivée ».
- **Retouche (retour de Nathan)** : dans l'écran Look, Jumpy **ne saute plus à chaque clic** (seulement « Saut », « Mort », « Arrivée » ou un toucher sur lui) ; au menu et dans l'écran Look, **c'est le personnage du jeu** (`creerPersonnage` en WebGL, même habit et même animation qu'en course), plus le dessin de la maquette.
- **Déblocage à l'arrivée** (défi du jour et campagne) : la carte de l'objet gagné, **« L'essayer » / « Try it »** l'équipe tout de suite, « Continuer » la ferme.
- **Serveur** (`apps/api/src/jumpLook.ts`) : table `jump_looks` (look, chutes ; `TABLES_VIDEES`, effacement d'un joueur), `GET` / `PUT /api/jump/look` (`403 look_locked`, `400 invalid_look`), **l'avancement est recalculé depuis les parties rejouées** (campagne PJ1, jours finis et leurs médailles, série, chutes comptées par le serveur). Mentions légales **FR et EN** (table et `jump:look`).
- **CrazyGames** : `/api/jump/look` dans `ROUTES_CRAZYGAMES.jump` (vérifié contre le joueur du jeton, invité : lecture seule) ; `jump:look` suit la sauvegarde du compte (`RETENUES`, fusion).
- **Contraste** : les 8 couleurs (et les teintes de l'aurore) ≥ 5:1 mesuré sur les 5 thèmes et le Désert (palette provisoire) ; aucune n'est rouge (test).
- **e2e rouge sur `main` corrigé** (`apps/web/e2e/domaine.spec.ts`) : le test I2 dit ce qu'il teste (« un joueur qui a déjà vu le tutoriel » retrouve « ‹ Du Jour ») ; **cas neuf** : un joueur nouveau → le tutoriel s'ouvre → « Passer » → le jeu → « ‹ Du Jour » → le portail. Rien d'affaibli.
- **e2e « équiper, jouer, débloquer »** (`apps/jump/e2e/look.spec.ts`, fiche et `durees.json`) : menu « 2 / 34 », équiper casquette et yeux ronds, jouer le jour avec, finir le 1-5 → Menthe → « L'essayer » l'équipe.

## Les objets (34 à gagner, 6 de départ)
| source | objet (catégorie) : condition |
|---|---|
| départ (6) | Jaune (couleur), Classiques (yeux), Sans chapeau, Poussière (traînée), Pixels (mort), Éclat (arrivée) |
| campagne (15) | Casquette : finir le 1-1 · Yeux ronds : 3 niveaux · Menthe : 5 · Pousse (chapeau) : monde 1 · Étincelles (traînée) : 10 · Ciel : 13 · Bonnet : monde 2 · Flocons (traînée) : 19 · Nuage (mort) : 22 · Antenne : monde 3 · Notes (traînée) : 27 · Lilas : 30 · Oreilles de chat : monde 4 · Bulles (mort) : 36 · Lunettes noires (yeux) : monde 5 |
| médailles (8) | Yeux contents : 3 Or · Chapeau de fête : 8 Or · Rose : 15 Or · Fleurs (arrivée) : 24 Or · Auréole : 1 Diamant · Étoiles (mort) : 5 Diamants · Couronne : 12 Diamants · Aurore (couleur) : 25 Diamants |
| défi du jour (10) | Confettis (arrivée) : 1er défi · Feuilles (traînée) : 5 jours · Os (couleur) : série de 7 · Citron vert : 10 jours · Anneaux (arrivée) : série de 14 · Yeux étoilés : série de 21 · Cyclope (yeux) : 25 jours · Feu d'artifice (arrivée) : série de 30 · Haut-de-forme : 60 jours · Prisme (traînée) : 100 jours |
| chutes (1) | Fantôme (mort) : 250 chutes |

« Or » compte l'Or ou mieux, **campagne et défi du jour ensemble** ; une série est un record (jamais perdue).

## Captures
| | |
|---|---|
| ![Menu avec la tuile Look](img/jcg7-menu.png) | ![Écran Look, ordinateur](img/jcg7-look.png) |
| ![Écran Look, téléphone en paysage](img/jcg7-look-telephone.png) | ![Déblocage à l'arrivée du 1-5](img/jcg7-deblocage.png) |

Outil : `CAPTURES=1 npx playwright test captures-lot-jcg7 --project=chromium` (dans `apps/jump`).

## Vérifié
- `npm run typecheck` ; tests serveur (SQLite et libSQL : `jumpLook`, `crazygamesJump`, `remiseAZero`, bancs d'effacement), `look.test.ts`, `apparence.test.ts`, `campagneLogique.test.ts`, catalogues, « aucune trace », `npm run e2e:crazygames` ; e2e `look.spec.ts` et `domaine.spec.ts` (I2 et JCG7) en local ; trois écrans regardés (ordinateur, 844 × 390, 390 × 844) et la carte du déblocage.
- Budgets : `jump.jsCss` 396,32 Ko / 402 (+692 o gzip : la tuile et le branchement dans `main.ts`, `course-menu`) ; tout le reste est `course-look*` (à la demande, hors mesure) ; `jump.campagne` 92,80 / 95.

## Décisions laissées à Nathan
- **Casquette = finir le 1-1** (la maquette disait « finir le tutoriel » : le tutoriel n'est pas vu du serveur) ; les autres conditions sont celles de la maquette, séries à 7, 14, 21 et 30.
- **Palette du Désert provisoire** dans le test de contraste (`DESERT_PROVISOIRE`) : le lot du Désert la remplace par la vraie.
- **Une partie de campagne jouée sans compte (ou avant PJ1) n'est pas sur le serveur** : l'objet qu'elle donne se voit hors ligne mais l'équipement est refusé par le serveur (« Le serveur ne compte pas encore cet objet comme gagné. »).
- **Budget** : une ligne `jump.look` (à la demande, mesuré 19,1 Ko gzip : écran, dessin, effets, textes et feuille) pourrait rejoindre `budgets.md` (zone de la plateforme, non ajoutée).
- Le compteur des chutes du serveur part de zéro au déploiement (les vies déjà oubliées ne sont pas recomptées).
