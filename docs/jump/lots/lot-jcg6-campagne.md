# Lot JCG6 (Jump) — la campagne de Daily Jump : 40 niveaux figés et fantômes des médailles

Règles et mécanismes : [`docs/jump/campagne-lot-jcg6.md`](../campagne-lot-jcg6.md) (registre figé, fantômes réels, preuve publique, déblocage). Tableau complet produit par les outils : `docs/jump/campagne-rapport.md`. **Physique, golden, `JUMP_SIM_VERSION` (14), générateur (26), jours figés : inchangés** ; production de Du Jour identique (la campagne n'y existe pas). **Pour les joueurs : rien.**

## Ce qui change
- **40 niveaux figés** (5 mondes × 8 : Forêt → Glace → Usine → Nuit → Néon), tirés des morceaux par `npm run campagne:choisir -w @cdj/jump-sim` puis figés (`campagne-jump.json`, `campagne-niveaux/`) ; **un changement des morceaux ou du générateur ne change jamais un niveau** (empreintes épinglées, rien du générateur importé à la lecture) ; chaque niveau est **vérifié par le solveur** (sa preuve se rejoue sans mort).
- **Fantômes des médailles = de vraies parties** : Diamant = la preuve de l'auteur ; Or, Argent, Bronze = parties du joueur fictif (`demoAttempts` + `reprise`, avec leurs fautes) ; **seuils = leurs temps, au pas près** (Diamant < Or < Argent < Bronze). Rejoués par la simulation au pas du joueur, teintés et nommés, « Dépassé ! », fantôme d'une médaille gagnée effacé, coupables par `G`. **Test de vitesse : aucun fantôme ne va plus vite que le jeu ne le permet.**
- **Panneau de la campagne dans le menu, sans chargement** (tuile Campaign active), une capture du propre niveau sur chaque carte (`npm run campagne:vignettes -w @cdj/jump`), décor = capture du niveau choisi ; arrivée avec médaille, « Nouveau record ! », Suivant / Recommencer / Menu. Déblocage : un niveau fini ouvre le suivant, un monde fini ouvre le suivant ; **les médailles ne sont jamais la clé**.
- **Progression** : `jump:campagne` (donnée de jeu) ; au build CrazyGames, **la sauvegarde du compte** (`crazygames/sauvegarde.ts`, module `data`, fusion au meilleur temps). Ni journée, ni cumul, ni série ; rien envoyé. Visible sur CrazyGames et sur la recette (`menuPrincipal`), **pas en production**.
- **Preuve publique par choix** pour la campagne (elle est le fantôme Diamant) ; règle à venir : **le serveur refusera une partie qui recopie un fantôme** (lot suivant, plateforme).
- Textes FR + EN (`catalogue.campagne.*`, `campagne.*` du menu, `cg.vie.sauvegarde`), manette (deux écrans déclarés), `npm run traductions` à jour. Ajouts de test : `campagne.test.ts` (jump-sim), `campagneLogique.test.ts`, e2e `campagne.spec.ts` (**menu → campagne → finir le 1-1 → le 1-2 s'ouvre**, déclaré dans la fiche et `durees.json`) et deux tests CrazyGames.

## Les 40 niveaux (temps en secondes ; morts : moyenne du joueur fictif par essai fini)
| niveau | nom | Diamant | Or | Argent | Bronze | morts |
|---|---|---|---|---|---|---|
| 1-1 | Marches de Mousse | 15,40 | 17,24 | 19,99 | 24,09 | 0,49 |
| 1-2 | Trou des Fougères | 17,34 | 19,93 | 23,85 | 29,34 | 0,41 |
| 1-3 | Creux du Vent | 20,02 | 23,03 | 27,53 | 33,57 | 0,85 |
| 1-4 | Saut-Champignon | 22,37 | 25,68 | 30,62 | 37,96 | 0,69 |
| 1-5 | Course des Cimes | 24,23 | 29,73 | 35,23 | 40,73 | 0,57 |
| 1-6 | Voie des Racines | 26,92 | 29,92 | 32,92 | 38,92 | 0,24 |
| 1-7 | Crête des Rafales | 28,89 | 33,22 | 39,61 | 49,12 | 0,87 |
| 1-8 | Vieux Chêne | 33,12 | 35,94 | 40,17 | 46,48 | 0,46 |
| 2-1 | Premier Givre | 16,26 | 18,70 | 22,63 | 27,57 | 0,4 |
| 2-2 | Allée Glissante | 18,49 | 22,91 | 23,30 | 31,91 | 0,53 |
| 2-3 | Salle des Stalactites | 21,78 | 23,90 | 26,77 | 31,78 | 0,27 |
| 2-4 | Chutes Gelées | 23,50 | 27,02 | 32,47 | 39,08 | 1,06 |
| 2-5 | Glissade | 25,98 | 29,29 | 34,10 | 41,01 | 0,78 |
| 2-6 | Bonnet de Neige | 28,31 | 32,44 | 40,29 | 48,29 | 0,82 |
| 2-7 | Grotte de Cristal | 31,98 | 35,36 | 40,15 | 47,45 | 0,35 |
| 2-8 | Pic Polaire | 34,42 | 38,87 | 44,42 | 51,92 | 0,6 |
| 3-1 | Tapis Un | 17,62 | 20,12 | 25,12 | 30,12 | 1,04 |
| 3-2 | Boucle d'Engrenages | 19,55 | 22,43 | 26,96 | 33,35 | 0,4 |
| 3-3 | Rangée des Presses | 23,33 | 26,83 | 30,84 | 38,34 | 0,67 |
| 3-4 | Bouche de Vapeur | 30,90 | 35,42 | 42,23 | 51,90 | 0,43 |
| 3-5 | Ruée des Tapis | 24,94 | 28,27 | 34,69 | 41,23 | 0,96 |
| 3-6 | Chaufferie | 33,79 | 38,84 | 46,21 | 57,44 | 1,14 |
| 3-7 | Chaîne de Montage | 28,36 | 32,58 | 38,92 | 48,35 | 1,31 |
| 3-8 | Fonderie | 36,38 | 41,08 | 47,98 | 58,45 | 1,36 |
| 4-1 | Crépuscule | 18,35 | 21,35 | 24,80 | 30,84 | 1,09 |
| 4-2 | Rue Clignotante | 21,22 | 24,17 | 28,80 | 36,09 | 1,06 |
| 4-3 | Allée des Lanternes | 24,11 | 28,08 | 33,04 | 41,65 | 0,85 |
| 4-4 | Pont à Bascule | 27,70 | 31,94 | 37,88 | 47,02 | 0,85 |
| 4-5 | Pas de Lune | 29,13 | 31,13 | 34,17 | 38,49 | 0,42 |
| 4-6 | Équipe de Nuit | 36,02 | 39,49 | 49,33 | 60,52 | 0,57 |
| 4-7 | Tour du Hibou | 33,59 | 39,98 | 46,48 | 56,23 | 1,34 |
| 4-8 | Minuit | 37,37 | 41,25 | 46,90 | 55,37 | 0,62 |
| 5-1 | Départ Lumineux | 19,75 | 22,59 | 27,07 | 33,52 | 0,62 |
| 5-2 | A / B | 22,70 | 26,10 | 31,12 | 38,60 | 1,19 |
| 5-3 | Salle des Lasers | 28,63 | 32,67 | 38,62 | 54,62 | 0,17 |
| 5-4 | Bascule | 25,29 | 28,89 | 35,81 | 42,94 | 1,63 |
| 5-5 | Pulsation | 31,19 | 38,17 | 41,67 | 52,17 | 1,24 |
| 5-6 | Coureur de Grille | 36,42 | 41,88 | 49,88 | 61,89 | 1,43 |
| 5-7 | Synthwave | 39,18 | 45,18 | 52,39 | 64,19 | 0,47 |
| 5-8 | Couronne Néon | 34,10 | 38,27 | 44,60 | 53,60 | 0,94 |

## Poids à la demande (gzip ; rien au premier chargement hors câblage)
- Premier chargement `jump.jsCss` : 391 142 → **394 253 o** (+3 111 : câblage de `main.ts`, du menu et des adresses ; plafond 402 000, marge 7 747 ; la colonne « mesuré » de `budgets.md` n'est pas retouchée : la règle de `budgets.test.ts` exigerait alors un plafond relevé à 414 Ko, décision de Nathan).
- Registre 3,6 Ko, panneau 3,5 Ko + 2 Ko de feuille, logique 1 Ko, textes 2,2 Ko, simulation de la campagne 1,8 Ko, niveau en cours 2,4 Ko + 1,3 Ko de feuille.
- **Ligne `jump.campagne`** (posée au lot PCG5 sur une estimation de 23 Ko) : **mesurée 85 853 o** (les 5 mondes additionnés ; un joueur n'en charge qu'un) ; plafond ajusté de 26 à **95 Ko** (règle : mesure + 10 %), écrit dans « Relèvements » de `budgets.md` — **à confirmer par Nathan**.
- **Un monde à la fois** : niveaux 9,2 à 12,2 Ko, fantômes 3,2 à 3,6 Ko (ouvrir le monde 5 : ≈ 16 Ko). Captures : 40 × 6,5 Ko (261 Ko en tout), chargées affichées. Tous les morceaux sont nommés `course-campagne-…` (`mesureJump` les compte « à la demande »).

## Captures
| Panneau de la campagne | Départ, fantômes à battre |
|---|---|
| ![panneau](img/jcg6-panneau.png) | ![niveau](img/jcg6-niveau.png) |
| « Dépassé ! » au premier point | Arrivée : médaille, nouveau record |
| ![dépassé](img/jcg6-depasse.png) | ![arrivée](img/jcg6-arrivee.png) |

## Scénario de test pour Nathan (2 clics)
Sur le lien d'aperçu de la PR : **`/jump/?menu`** puis toucher **Campaign** (les cartes montrent chacune leur niveau) ; jouer le 1-1 (les fantômes partent avec toi), finir, **Next**. Puis **`/jump/?menu&debug&ouverte`** et essayer un niveau du monde Néon.

## Vérifié / non vérifié
- **Vérifié** : `npm run typecheck` (0 erreur) ; Vitest `packages/jump-sim` (campagne : registre, reconstruction, solveur, ordre des seuils, fantômes, vitesse ; golden, démo, tutoriel, pureté inchangés), `apps/jump` (dont `campagneLogique`, `manette`, `jeu`, `crazygamesAucuneTrace`), `packages/ui` (aucune chaîne en dur), `apps/portail` (consignes, budgets) ; `npm run consignes` ; `npm run fiches` et `npm run traductions` à jour ; e2e Jump Chromium (les 15 specs de la sélection `verifier`, 43 tests, dont `campagne.spec.ts`) et e2e CrazyGames (17 tests, dont la sauvegarde du compte et l'invité) ; construction : tous les morceaux de la campagne s'appellent `course-campagne-…`.
- **Non vérifié** : la CI de la PR (à lire dans le résumé) ; Firefox et WebKit ; un vrai téléphone et une vraie manette ; le module `data` de CrazyGames autrement que par le SDK factice ; la campagne sur la recette de Du Jour (le menu y est le même code).

## À décider (Nathan)
- **Bronze** : limité par la loi des essais du bot (de 132 % du Diamant au 4-5 à 191 % au 5-3, 164 % en moyenne). Resserrer demande un autre joueur fictif, donc de relancer `campagne:fantomes` (≈ 40 min).
- **Noms de la maquette gardés**, mais certains ne décrivent pas la mécanique du niveau (par ex. « Windy Hollow », « Press Row ») ; les durées ne montent pas strictement dans un monde (la difficulté composite, si : 22 → 53 en moyenne par monde).
- **Mentions légales** (zone partagée, non touchées) : elles disent déjà « clés `jump:…` » ; `jump:campagne` (et la sauvegarde du compte CrazyGames) est à citer si les pages doivent décrire la campagne — lot de la plateforme.
- **Lot suivant (plateforme)** : classement de chaque niveau sur le serveur et anti-copie des fantômes ; vignettes = départ du niveau (pas une vue d'ensemble).
