# DailyTrack — `apps/web` : consignes du jeu (rendu, interface, tactile, Salon côté jeu, e2e)

Chargé quand on lit un fichier de `apps/web`. Le jeu affiche ce que calcule `packages/sim` : **jamais l'inverse**. Synthèse : `docs/orchestration.md`. Autres consignes : `packages/sim/CLAUDE.md` (simulation, générateur), `apps/api/CLAUDE.md` (serveur, Salon côté serveur, profil). Règles de tests et de CI (retouche 29b, 31b) : `CLAUDE.md` racine, rubrique « Tests et CI ».

> **Tests e2e et CI de PR courte (lot R10 de la plateforme)** : une PR ne lance que les specs liés à ses fichiers (la fiche de Track, `config/jeux/track.json`, et `e2e/zones.json` de la racine pour les zones partagées ; lot K1c), sur Chromium ; tout tourne sur les trois navigateurs sur `main`, la nuit et dans le lot de mise en production. **Tout nouveau spec déclare ses zones dans la fiche de Track** (`e2e.specs` de `config/jeux/track.json`, puis `npm run fiches` ; un spec du portail ou de la plateforme rangé dans `apps/web/e2e` les déclare dans `e2e/zones.json`) (le test `test/ciZones.test.ts` l'exige) **et sa durée dans `e2e/durees.json`** ; **préférer un test unitaire** quand le navigateur n'est pas nécessaire ; **jamais d'attente en temps réel longue** (un état, l'horloge de test, `timescale`, le pas à pas ; `waitForTimeout` seulement pour « rien ne doit changer pendant N ms »). Avant de pousser : `npm run verifier` (les mêmes specs que la CI). **Familles (lot R13, `docs/tests.md`)** : un test e2e est **Essentiel** (PR de sa zone, chaque fusion) ou **Régression** (`{ tag: "@regression" }`, ou le spec entier dans `e2e.regression` de la fiche (`e2e/zones.json` pour un spec de la plateforme) : la nuit et « Run workflow » seulement) ; un doublon d'un unitaire est supprimé ; un outil s'appelle `captures-*` / `mesure-*` (jamais en CI). **Un lot n'ajoute un e2e que pour un parcours de joueur nouveau** ; une mise en page se teste en 844 × 390 et sur ordinateur, en 390 × 844 si l'écran s'affiche en portrait (pas la course) ; Firefox et WebKit ne lancent que `@navigateurs`. La page d'admin se teste après `openAdmin` / `adminSettled` (`e2e/adminPage.ts` : elle se construit encore quelques secondes et déplace ses outils). Quarantaine et règle d'arrêt : `CLAUDE.md` racine, « Tests et CI ».

> **Renvois « voir <rubrique> »** : une rubrique citée mais absente de ce fichier est dans un autre `CLAUDE.md` ou dans `docs/regles/` : `CLAUDE.md` racine, « Où sont les rubriques ».

## La fiche de Track (lot K1c)
`config/jeux/track.json` est la **fiche** de DailyTrack (schéma et règles : `packages/core/CLAUDE.md` ; conception : `docs/plateforme/kit-de-jeu.md`). **Le lot de Track la modifie** (seule exception à la règle des zones, avec ce que `npm run fiches` en tire) ; **`npm run fiches` après tout changement**. Track a des noms d'avant la règle, que sa fiche déclare : `dossiers: { app: "web", sim: "sim" }`, le code de registre `cdj`, le préfixe de stockage `cdj:`, ses tables (`results`, `circuits`, `planning`, `garage_choices`, `salon_*`), ses fichiers du serveur (`cdj.ts`, `salon.ts`, `garage*.ts`…). Elle porte aussi ses zones de CI et ses specs (`e2e`), ses lignes de budget, ses thèmes (et, avec eux, les scènes de musique), son registre de jours (`jours.registre`). **Salon et Garage restent propres à Track** : la fiche déclare leurs tables, elle ne les décrit pas. **Serveur (lot K2bc) : le serveur de Track (`apps/api/src/cdj.ts`) n'est pas encore sur le module des jeux** (Jump l'est ; Tower aussi) — son banc de réponses existe (`apps/api/scripts/banc-track.ts`, 266 traces : routes historiques sous `/api`, circuit et planning, Salon, Garage, fantômes choisis, `X-Player-Id` et `?player=`, médailles par version du générateur) et protège toute modification de `cdj.ts` ; ce qui reste propre à Track et le restera (`routesPropres`) : Salon, Garage, planning, fantômes choisis, `/run/<ref>`, outils d'administration ; l'inventaire de ce qu'il faut au module est au README du lot. `apps/api/test/fiches.test.ts` échoue si la fiche dit autre chose que le code (tables, tri, thèmes, facteurs de médailles, versions, rejeu).

## Arrivée, partage, archives, mobile (lot 6)
`apps/web/src/share.ts` (`shareLine`, ligne façon Wordle), `clipboard.ts`, `archive.ts` (liste des jours, liens `?seed=`), `records.ts` (`listDayBests`, médaille gardée avec le record). **→ Détail : [docs/regles/web/arrivee-partage-archives-mobile-lot-6.md](../../docs/regles/web/arrivee-partage-archives-mobile-lot-6.md)**

## Commandes tactiles (lot 10)
**Lot 52 — quatre façons de tourner sur téléphone.** **→ Détail : [docs/regles/web/commandes-tactiles-lot-10.md](../../docs/regles/web/commandes-tactiles-lot-10.md)**

## Rendu, effets et sons (lot 9)
**Règle : le rendu ne modifie jamais un résultat de sim ; la télémétrie est en lecture seule.** Tout est dans `apps/web` ; `packages/sim` n'a pas bougé (golden inchangés). **Lot Q1 : le choix de « Qualité graphique » fait foi ; le régulateur (`QualityGovernor`) ne décide de la scène qu'en Auto, et sur le travail de rendu par image, jamais sur l'intervalle seul (un appareil bridé à 30 images/s n'est pas lent).** → « Scène » ci-dessous et `docs/plateforme/bridage-30-images.md`. **→ Détail : [docs/regles/web/rendu-effets-et-sons-lot-9.md](../../docs/regles/web/rendu-effets-et-sons-lot-9.md)**

## Sensations de course (lot TCG1)
**Présentation seule** (décompte, portiques, écart, série, ralenti, champ de vision, flou, foule) ; dosage `?debug&fx`, réglage « Réduire les effets ». **→ Détail : [docs/regles/web/sensations-de-course-lot-tcg1.md](../../docs/regles/web/sensations-de-course-lot-tcg1.md)**

## Tutoriel, campagne, menu (TCG3 à TCG5)
`?tutoriel` : ni classé ni envoyé ni enregistré. `?campagne` : classée par circuit si compte (PCG2). **Campagne : 10 coupes de 5 circuits (lot TCG11), figée pour de bon une fois publiée** (`campagne-figer.test.ts`). **Lot TCG10 : la campagne s'ouvre dans le menu (panneau en cartes, vignettes de chaque circuit, aucun chargement) ; `modeCampagne.ts` ne garde que la course et l'arrivée.** **→ [tutoriel](../../docs/track/tutoriel-lot-tcg3.md), [campagne](../../docs/track/campagne-lot-tcg4.md), [menu](../../docs/track/menu-lot-tcg5.md), [Du Jour](../../docs/track/parcours-du-jour-lot-pdj1.md)**

## Graphismes, ambiance et caméras (lot 23)
**Règle : rendu seul, `packages/sim` n'a pas bougé** (golden et versions inchangés). **→ Détail : [docs/regles/web/graphismes-ambiance-et-cameras-lot-23.md](../../docs/regles/web/graphismes-ambiance-et-cameras-lot-23.md)**

## Décor : règles de pose (lot 37)
**Tout élément a un appui à sa position exacte** : le sol lointain (`track.voidY − FALL_DEPTH`), le chapeau d'un rebord plein (`onRim`, trackMesh.ts : hauteur **du bord** + hauteur du […] **→ Détail : [docs/regles/web/decor-regles-de-pose-lot-37.md](../../docs/regles/web/decor-regles-de-pose-lot-37.md)**

## Thèmes hors rotation (lots TT1, TT2 et TT2b)
Le Volcan et le Lagon (ex-Port-Plage, lot TT2b) sont jouables (`?theme=volcan`, `?theme=lagon`, Salon d'essai, admin) mais **hors du sac du jour** : `TOUS_LES_THEMES` pour ce qui se dessine ou se teste, `THEME_NAMES` pour la rotation, `themeDeRotation` pour le planning. **→ Détail : [Volcan](../../docs/track/theme-volcan-lot-tt1.md), [Lagon](../../docs/track/theme-lagon-lot-tt2.md)**

## Vitrine de la scène (lot 38, retouches 38b et 38c)
**`/track/vitrine/`** (recette et aperçus seulement : construction à part, `vitrine/construire.mjs` après celle du jeu, sautée quand `VITE_PRODUCTION=1` ; à la place de `?vitrine=scene`, qui aurait coûté au premier chargement). **→ Détail : [docs/regles/web/vitrine-de-la-scene-lot-38-retouches-38b-et-38c.md](../../docs/regles/web/vitrine-de-la-scene-lot-38-retouches-38b-et-38c.md)**

## Son (lot 55, partie B)
**Deux étages.** `audio.ts` / `audioLogic.ts` (premier chargement, **ne grossissent plus**) : volume, deux bus (`cdj:audio` : moteur / effets, muet par M), **le moteur et les pneus du lot 9 […] **→ Détail : [docs/regles/web/son-lot-55-partie-b.md](../../docs/regles/web/son-lot-55-partie-b.md)**
**Session audio (lot S2) : `ambient`.** `audio.ts` et la planche son de la vitrine ouvrent leur contexte par `ouvrirContexteAudio` (`@cdj/core/audio`) : le son de Track se mêle à la vidéo ou à la musique du joueur, il ne la coupe pas (sur iPhone, l'interrupteur « silence » coupe aussi le jeu). Jamais `"playback"` ni `navigator.audioSession` dans ce dossier.

## Musique commune (lot « musique »)
 **→ Détail : [docs/regles/web/musique-commune-lot-musique.md](../../docs/regles/web/musique-commune-lot-musique.md)**

## Discord et Ko-fi sur l'accueil (lots S1 et S1b)
`homeUi.ts` pose, à la demande (`import("@cdj/ui/src/liensCommunauteJeu")`), les deux plaques de `@cdj/ui` (44 px, l'icône seule, hors du flux : elles ne prennent aucune hauteur à l'étiquette et passent à la fin du défilement si elles la toucheraient) **dans `#home`**, jamais en course. Aucune adresse ici : `packages/ui/CLAUDE.md`. Vérifié dans `e2e/accueil.spec.ts` (« ouvrir le jeu » ; « Circuit du jour » : absentes).

## L'accueil ne coupe jamais l'étiquette (lot S1b) — il défile
L'étiquette de `#home` **garde toute sa hauteur** (`flex-shrink: 0`, `overflow: clip` pour les coins et la livrée) et **son corps ne défile plus de son côté** : c'est l'écran (`.cadre__defile`, cadre commun) qui défile, « Courir » collé au bas de ce qui est vu (`.home-actions`, `position: sticky`, repose au bas de l'étiquette en fin de course). Plus de « fenêtre sur la scène » de 40 % de l'écran en portrait. **Ordre quand la hauteur manque** (360 × 640) : (1) la miniature du circuit se réduit (`.home-apercu`, `min(200px, 24vh)`), (2) l'écran défile. Aucun `overflow: hidden` qui rogne un bloc, aucun bloc écrasé : `e2e/accueil.spec.ts` (« téléphone en portrait », **Essentiel** : 390 × 844 et 360 × 640, thème Banquise) le vérifie par `verifierAccueilTelephone` (`e2e/accueilTelephone.ts`) ainsi que l'absence d'anneau de focus au toucher. **Les autres écrans de Track (arrivée, archives, réglages…) gardent le corps qui défile** : à reprendre dans un lot à part si Nathan le veut.

## Scène (lots 39, 43, 44, 45, 46 et 47)
**Lot 45 : chaque joueur a la scène que son appareil tient** — le palier vient de **la règle de qualité automatique** (`src/qualite.ts`, premier chargement : le palier au chargement ; […] **→ Détail : [docs/regles/web/scene-lots-39-43-44-45-46-et-47.md](../../docs/regles/web/scene-lots-39-43-44-45-46-et-47.md)**

## Essai « rendu doux » (lot TR1)
`?theme=canyon&rendu=doux` (essai, jamais en production) ; Nathan garde tout (23/12), la généralisation reste à faire. **→ Détail : [docs/regles/web/essai-rendu-doux-lot-tr1.md](../../docs/regles/web/essai-rendu-doux-lot-tr1.md)**

## Herbe de course (lot 48)
La surface (`turf`, `S/z`) est décrite dans `packages/sim/CLAUDE.md`, « Herbe de course (lot 48) ». **→ Détail : [docs/regles/web/herbe-de-course-lot-48.md](../../docs/regles/web/herbe-de-course-lot-48.md)**

## Nouvelles figures (lot 49)
**`?scenario=figure-<nom>`** (`&v=1` la variante 2, `&m=1` le miroir ; `?scenario=figure&f=<nom>` du lot 20 reste) : une figure seule, en boucle (`createFigureTrack`), **sur la palette de […] **→ Détail : [docs/regles/web/nouvelles-figures-lot-49.md](../../docs/regles/web/nouvelles-figures-lot-49.md)**

## Signalétique des sauts (lot 57)
**Jamais de saut à l'aveugle** : toute réception porte deux balises (`addLandingBeacons`, `scene/route.ts` : poteau, panneau à flèche verte vers la route) dont la tête dépasse le bord de l'appel (d'autant plus hautes que la réception est basse), en plus du damier et des chevrons peints dans l'axe de la réception ; un virage-tremplin porte chevrons et bande d'alerte sur ses derniers mètres (`addCurveKickMarks`). Les marques se posent à la hauteur réelle du point (`roadHeightAt` : dévers compris). Page `?scenario=sauts` (`pageFigures(…, sauts)`, `scenarios.ts`), textes `sauts.*` et `figures.saut*` / `figures.transition*` du catalogue des figures. Règle complète : `docs/regles/sim/grammaire-des-sauts-lot-57.md`.

## Signalétique des blocs plus complexes (lot 58)
**On comprend ce qui va arriver avant d'y être.** Bloc à effet : un **portique de sa couleur** au-dessus de la bande, **son nom sur la poutre** (`effetP`, `scene/palier1.ts` ; textes `course.portique.<effet>` du catalogue, `TextesScene.effets`), la bande peinte en travers (chevrons d'encre ; damier pour la remise à zéro) ; couleurs `COULEURS_EFFET` (direction violet, freins cyan, régulateur bleu, fragile rose, remise à zéro **verte** depuis le lot TM1, glissante bleu glace, rebond jaune : jamais l'orange de la voiture, `test/blocsEffet.test.ts`). **Un effet qui commence s'annonce au milieu de l'écran** (`showBanner`, `course.annonce.<effet>` : « Freins coupés ! » ; « Voiture cassée ! » ; « Effet terminé » quand il s'éteint — retour de Nathan) ; le HUD garde l'effet et le temps qu'il lui reste (`course.effet.<effet>`, « Freins coupés 2,4 s »). **Sous le régulateur, le moteur s'entend appuyer quoi que fasse le pied** (`REGULATEUR_GAZ`) ; freins coupés ou régulateur : ni feux stop, ni bruit de frein, ni témoin « figer » (`freinOuvert`). Route bombée : la chaussée en bandes qui suivent l'arrondi, plus claires au sommet, sans rebords (`addCrown`, `scene/route.ts`). Virage très relevé : la route suit le relevé (`bankAt`) ; **le sol du décor suit son bord intérieur** (`bordDeRoute`, `basDansCellule` de `scene/decor/commun.ts`, 1,5 m dessous), le sol lointain passe 2 m sous ce bord (`solLointain`, composerP1.ts : `fallY`) et un pilier s'arrête sous le bord intérieur (`addPillar`) — testé (`test/blocsEffet.test.ts` : rien ne flotte au-dessus de la route inclinée). Glace de piste : bleu pervenche (ΔE > 12 avec la glace), éclats, « Glace de piste » au HUD. Mur roulable : la paroi seule, haute de 14 m, une bande d'alerte au bas (`addCuve`, `murProfile`). Mur roulable : pas de tirets de route (`floorless`). **Le rendu est à deux faces (`DoubleSide`) : jamais deux quads au même endroit** (ils clignotent). Page `?scenario=blocs` (`pageFigures(…, "blocs")`), textes `blocs.*` et `figures.bloc*` du catalogue des figures. Règle : `packages/sim/CLAUDE.md`, « Blocs plus complexes, à la Trackmania (lot 58) ». **Plaques spéciales (lot TM1) : icône sur la bande, annonce, étincelles, fumée qui tousse, `?scenario=plaques` → [docs/regles/web/plaques-speciales-lot-tm1.md](../../docs/regles/web/plaques-speciales-lot-tm1.md).**

## Voiture (lots 40, 40b, 40c et 42)
**Le catalogue et le choix (contrat commun des lots 40b, 41 et 42)** : `src/voiture/catalogue.ts` (`VOITURES: FicheVoiture[]` : `id`, `nom` et `description` = clés `voiture.<id>.*` fr + en, […] **→ Détail : [docs/regles/web/voiture-lots-40-40b-40c-et-42.md](../../docs/regles/web/voiture-lots-40-40b-40c-et-42.md)**

## Lancement public (lot R8)
**Archives à partir de la journée n° 1** : `archiveDays(today, bests, max, first)` (`archive.ts`) s'arrête à `PREMIER_JOUR_ARCHIVES` (`lancement.ts`) = le plus tardif de `PREMIER_JOUR` (le […] **→ Détail : [docs/regles/web/lancement-public-lot-r8.md](../../docs/regles/web/lancement-public-lot-r8.md)**

## Garage (lot 41)
**Le Garage est dans le jeu** : un sous-écran posé sur la scène (`creerCadre`, `haut: true`, `#garage`), **sans voile** (écart à la charte validé par Nathan : la voiture se voit ; […] **→ Détail : [docs/regles/web/garage-lot-41.md](../../docs/regles/web/garage-lot-41.md)**
**Lots TCG11b et TCG11c : les pièces du Garage (peinture, livrées, kits, jantes, flammes…), 80 à gagner, derrière `parcoursDailyTrack` → [docs/track/garage-pieces-lot-tcg11b.md](../../docs/track/garage-pieces-lot-tcg11b.md)**

## Les amis dans le classement (lot F2)
**Où** : la page du classement du jour (`boardScreen.ts`, `#board-screen`), pas la section de l'accueil (cinq lignes, « Tous »). **→ Détail : [docs/regles/web/les-amis-dans-le-classement-lot-f2.md](../../docs/regles/web/les-amis-dans-le-classement-lot-f2.md)**

## Les jours passés de Track (lots R6 et R11 de la plateforme)
 **→ Détail : [docs/regles/web/les-jours-passes-de-track-lots-r6-et-r11-de-la-plateform.md](../../docs/regles/web/les-jours-passes-de-track-lots-r6-et-r11-de-la-plateform.md)**

## Le thème du jour (lot V1 de la plateforme)
règle : `packages/sim/CLAUDE.md`, « Sac de thèmes ». Depuis le générateur 20, **jamais deux jours de suite le même thème** : `themeForDay(jour)` (sim) est le sac de thèmes, et le jeu n'a rien à faire d'autre que de l'appeler. **Le thème de la veille figée vient du registre des jours** (`jours-track.json`, déjà dans la construction du jeu et dans l'image du serveur, `generatorVersionOf`) : un jour que le registre nomme avec une version d'avant garde son ancien thème (archives, miniatures, planning, palette), le premier jour du sac évite celui de la veille. Le planning de l'administration (`adminPlanning.ts`), les archives (`archive.ts`) et le serveur (`cdj.ts`) lisent le même `themeForDay` : l'aperçu d'une PR montre les jours à venir de la **recette**, la production montre les siens après « Mettre en production » (le registre de la production commence à son jour de bascule). Aucun appel de plus, aucun fichier de plus ; un test qui choisit un jour par son thème et impose une ancienne version choisit par `themeForDay(jour, version)`.

## Galerie des circuits à venir (lot V2)
**`/track/?debug&galerie=30`** : la page devient la galerie des circuits à venir (outil interne, **absente de la production**, règle R9). **→ Détail : [docs/regles/web/galerie-des-circuits-a-venir-lot-v2.md](../../docs/regles/web/galerie-des-circuits-a-venir-lot-v2.md)**

## Miniatures (lot 13)
**`renderThumbnail(circuit, options)`** (`apps/web/src/thumbnail.ts`) : un canvas 16:9 (320 × 180, ×2 sur écran haute densité) d'une **vue aérienne inclinée à 58°** d'une portion de `FOCUS_BLOCKS` = 8 blocs. **→ Détail : [docs/regles/web/miniatures-lot-13.md](../../docs/regles/web/miniatures-lot-13.md)**

## Premier chargement et chargement à la demande (lot 36)
budgets : `docs/plateforme/budgets.md`. **Règle : le générateur ne revient pas dans le premier chargement ; tout nouveau module lourd se charge à la demande, sauf s'il sert au premier écran.** Rien ne change pour le joueur (mêmes circuits, mêmes identifiants, mêmes médailles, golden inchangés) ; `sim` n'a changé que de place.
- **Le premier chargement** = ce que `index.html` demande (entrée, `modulepreload`, imports statiques de proche en proche) : le jeu (`main.ts`, l'accueil, la course, la pause, les réglages, l'aide, l'arrivée, le classement du jour, les commandes tactiles, le son), le rendu (`three`, `trackMesh.ts`, voiture, effets, miniature de l'accueil), la simulation de roulage (`car`, `track`, `world`, `race`, `replay`), les thèmes, les médailles (`medals.ts`), les identifiants de jour (`dailyId.ts`), le catalogue français et le socle. **Une seule mesure, comme un navigateur le charge** : `mesureTrack` de `scripts/budgets.mjs` (graphe statique de `index.html`), que `e2e/perf.spec.ts` importe et que `node scripts/budgets.mjs` affiche (même chiffre à l'octet près ; lot de plateforme « suites de Track », test sur un `dist` factice : `apps/portail/test/mesureTrack.test.ts`) — non une liste de noms de fichiers : un morceau chargé par `import()` n'y compte jamais, quel que soit son nom. **La page d'admin (`admin-*.js`, jamais chargée par un joueur) n'est pas dans le premier chargement** : ligne à part, plafond 12 500 o. **Plafonds (décision de Nathan, 22/10/2026)** : JS + CSS 276 600 o, JS 265 200 o, hors three.js 132 500 o (marge ≈ 21,8 ko) ; fil des circuits 30 000 o, fil du Salon 32 000 o (ils ne retardent pas le premier écran) ; tout relèvement reste une décision de Nathan (`budgets.md`).
- **Le circuit du jour se calcule dans un fil de travail** (`circuitWorker.ts`, le même que celui des miniatures ; `circuitEngine.ts` : `sharedCircuitEngine`, un seul fil pour le jeu et les miniatures, une demande à la fois). Il rend du texte et des nombres (`CircuitData`, `circuitCalc.ts`) ; le jeu en refait le circuit (`dailyFromData` : `parseTrack`) sans le générateur. **Pendant que le planning est demandé** (`fetchDayPlan`), le fil de travail calcule déjà le circuit d'origine (variante 0, sans thème imposé : presque tous les jours) ; si le planning en choisit un autre, c'est celui-là qu'on lui demande (le calcul ne dépend que de la date, de la variante et du thème : rien n'est perdu). **Sans fil de travail** (ou s'il tombe) : le même calcul sur le fil principal, dans un morceau chargé à la demande (`circuitCalc.ts` et le générateur, `import()`), déclaré par `engine.onMainThread` ; le résultat est identique. Le Salon, les archives, la démo (`?api=demo`) et les variantes de l'admin passent par les mêmes fils (`salonWorker.ts` pour la session du Salon, qui se replie de même sur `salonJobs.ts` chargé à la demande).
- **Chargé à la demande** : le fil des circuits (`circuitWorker`, ≈ 26 ko) à la première demande de circuit ; le morceau de génération (repli sans fil de travail) ; `scenarios.ts` (`?scenario=…` : `scenarioTrack`, `SCENARIOS`, `figureLabel` ; il tire la bibliothèque de figures) et le circuit de secours ; `demoPilot.ts` (`?demo` : le pilote automatique) ; **`salonBundle.ts` (le Salon et le spectateur : `?mode=salon` et `?watch=`)** — `main.ts` l'importe en tête de page, seulement si l'adresse le demande (`salonMod`) ; le catalogue anglais, `tune.ts`, `admin`. Un chargement de page vers le Salon coûte un aller-retour de plus (mesuré : +0,2 s à processeur ×1, dans le bruit à ×4).
- **Ce qui a été essayé et abandonné** (gain net trop petit pour la latence et les fichiers de plus) : les archives (−0,8 ko), les réglages (−0,6 ko) ; le chiffre et la raison sont dans le README du lot. Un nouveau candidat se mesure avec `node scripts/budgets.mjs` ou `e2e/perf.spec.ts` (la même mesure, graphe statique), pas avec la taille du morceau : l'empaqueteur fait partager les modules entre le premier chargement et le morceau, et la compression par fichier se perd.
- **Règles pour ne pas faire revenir le générateur** : (1) dans `packages/sim`, un fichier dont le premier écran a besoin (médailles, identifiants de jour, noms des pilotes fictifs, adresses du Salon…) **ne doit importer, même de loin, ni `generator`, ni `figures`, ni `braking`, ni `autopilot`, ni `fictional`, ni `circuits`, ni `salonCircuit`** (`packages/sim/test/legerete.test.ts` : à la source) ; une fonction légère qui se glisse dans un fichier lourd (comme `medalFor` dans `generator.ts`, avant le lot 36) le ramène en entier. (2) `packages/sim/package.json` déclare `"sideEffects": false` : sans cela l'empaqueteur garde tout module qui lit une propriété d'un objet importé au niveau du module, donc le générateur. (3) Dans `apps/web/src`, **tout module qui importe une valeur de `generator`, `figures`, `autopilot`, `fictional`, `circuits` ou `salonCircuit` n'est atteint que par `import()` ou par un fil de travail** (`circuitCalc`, `scenarios`, `demoPilot`, `salonJobs`) ; `perf.spec.ts` échoue si la bibliothèque de figures est dans le premier chargement. (4) Le jeu n'appelle jamais `dailyCircuit` : il demande un circuit à `sharedCircuitEngine()` (`engine.daily(jour, thème, variante)`) ; l'outil d'essai `?debug` `__cdj.circuit` donne le circuit tel que le fil l'a rendu (`e2e/daily.spec.ts` le compare au golden). (5) Un module du Salon ou du spectateur n'est importé par `main.ts` qu'en `import type` ; ses valeurs passent par `salonBundle.ts`.

## Profil commun (lot P0 de la plateforme)
L'identité, le code `CDJ2`, le client du profil (`/api/me`, `/api/name`, `/api/player`, `/api/me/code`), le service de synchronisation, le pseudo et « Changer mon code » sont dans **`@cdj/profile`** (`packages/profile/CLAUDE.md`). **→ Détail : [docs/regles/web/profil-commun-lot-p0-de-la-plateforme.md](../../docs/regles/web/profil-commun-lot-p0-de-la-plateforme.md)**

## Admin et planning (lot 14)
**Jeu** (`planning.ts`, `main.ts`) : au lancement il demande la variante du jour (délai 2,5 s) et vérifie l'id. **→ Détail : [docs/regles/web/admin-et-planning-lot-14.md](../../docs/regles/web/admin-et-planning-lot-14.md)**

## La porte de la page d'outils (`/track/admin/`)
**Rien ne s'ouvre sans la connexion du panneau d'administration de la plateforme** (compte Google de l'éditeur, cookie `__session`) : `src/adminAcces.ts` (pur et testé : […] **→ Détail : [docs/regles/web/la-porte-de-la-page-d-outils-track-admin.md](../../docs/regles/web/la-porte-de-la-page-d-outils-track-admin.md)**

## Salon (lots 26 et 27)
**Le Salon** = deuxième mode : un circuit qui change **toutes les 10 minutes à heure fixe**, le même pour tous, avec les fantômes des autres joueurs et le classement de la session. **→ Détail : [docs/regles/web/salon-lots-26-et-27.md](../../docs/regles/web/salon-lots-26-et-27.md)**

**Live Lobby (TCG6) et robots (T-SR)** : les robots roulent aussi sur Du Jour (coupés par `?sansRobots`, essai seulement) ; l'habillage `?robots` / `VITE_SALON_ROBOTS=1` reste à CrazyGames ; robots jamais envoyés au serveur. **→ [docs/regles/web/salon-lots-26-et-27.md](../../docs/regles/web/salon-lots-26-et-27.md)**

## Finale du Salon (lot 31)
**À `fin − 15 s` (`FINALE_MS`)** : plus aucun départ (`startOpen`/`startLocked` ; boutons « Recommencer » et « Rejouer » grisés, message « Dernière chance : plus de départ », la tentative […] **→ Détail : [docs/regles/web/finale-du-salon-lot-31.md](../../docs/regles/web/finale-du-salon-lot-31.md)**

## Circuits à venir et outils d'essai (lot 31)
**En production (le site publié depuis `main`, construit avec `VITE_PRODUCTION=1` par `pages.yml`)** : touches **N** et **T** coupées ; `?seed=` / `?day=` d'un jour après aujourd'hui (date […] **→ Détail : [docs/regles/web/circuits-a-venir-et-outils-d-essai-lot-31.md](../../docs/regles/web/circuits-a-venir-et-outils-d-essai-lot-31.md)**

## Revoir le meilleur tour (retouche 27b)
**Mode spectateur** : rejoue la rediffusion du premier, sans voiture du joueur. **→ Détail : [docs/regles/web/revoir-le-meilleur-tour-retouche-27b.md](../../docs/regles/web/revoir-le-meilleur-tour-retouche-27b.md)**

## Interface (lot 29)
**Lot I4 de la plateforme : l'interface a changé** — le socle `@cdj/ui`, la charte « Cartouches », le français **et** l'anglais, les surimpressions de course « plaques en haut » : voir **« […] **→ Détail : [docs/regles/web/interface-lot-29.md](../../docs/regles/web/interface-lot-29.md)**

## Interface Du Jour (lot I4)
**La médaille Diamant (lot A1)** : le nom affiché de la médaille « Auteur » est **« Diamant » / “Diamond”** (HUD, objectif, arrivée, classement, archives, Garage, Salon, administration : […] **→ Détail : [docs/regles/web/interface-du-jour-lot-i4.md](../../docs/regles/web/interface-du-jour-lot-i4.md)**

## On reste dans le jeu (lot I4b de la plateforme)
**Tous les écrans sont posés sur la scène** sous le voile à rayures (`--dj-voile` du socle, lot S1b : deux tons sombres alternés à 115°, jamais une bande transparente), la barre des jeux en […] **→ Détail : [docs/regles/web/on-reste-dans-le-jeu-lot-i4b-de-la-plateforme.md](../../docs/regles/web/on-reste-dans-le-jeu-lot-i4b-de-la-plateforme.md)**

## Finitions (lot I6 de la plateforme)
**Balises de partage** (`index.html`) : titre, description, Open Graph (`og:image` = `/partage/track.png`, l'étiquette asphalte et sa livrée, 1200 × 630, produite à la construction du […] **→ Détail : [docs/regles/web/finitions-lot-i6-de-la-plateforme.md](../../docs/regles/web/finitions-lot-i6-de-la-plateforme.md)**

## playdujour.com (lot R4 de la plateforme)
**Chemins** : DailyTrack est servi sous **`/track/`** (`https://playdujour.com/track/`, la recette `https://recette.playdujour.com/track/`, un aperçu […] **→ Détail : [docs/regles/web/playdujour-com-lot-r4-de-la-plateforme.md](../../docs/regles/web/playdujour-com-lot-r4-de-la-plateforme.md)**

## Retour au portail (lot I2 de la plateforme)
- Un lien discret **« ‹ Du Jour »** vers `../` (le portail, racine du site) : en haut à gauche de l'**accueil** (`#home-portail`, `homeUi.ts`) et dans le **menu ⏸** (`#pause-portail`, `index.html`), cibles de 44 px. Clés `barre.retour` et `barre.retour.aria` du catalogue commun de `@cdj/ui` ; la barre `barreJeu` porte ce retour. e2e : `domaine.spec.ts` (portail → jeu → « ‹ Du Jour » → portail, au doigt en portrait).

## « Jeu suivant du jour » à l'arrivée (lot I3 de la plateforme)
À l'arrivée du circuit du jour **classé**, sous la ligne à partager et avant les actions (`#finish-next`, `jeuSuivant.ts`) : s'il reste un jeu du jour non fini, **un lien « Jeu suivant du […] **→ Détail : [docs/regles/web/jeu-suivant-du-jour-a-l-arrivee-lot-i3-de-la-plateforme.md](../../docs/regles/web/jeu-suivant-du-jour-a-l-arrivee-lot-i3-de-la-plateforme.md)**

## Plein écran et caméra en vue (lot I7 de la plateforme)
**Règle (Nathan) : le plein écran est important sur mobile (la barre du navigateur mange la hauteur en paysage) : il est toujours en vue, jamais seulement dans la pause** ; la caméra aussi, en course. **→ Détail : [docs/regles/web/plein-ecran-et-camera-en-vue-lot-i7-de-la-plateforme.md](../../docs/regles/web/plein-ecran-et-camera-en-vue-lot-i7-de-la-plateforme.md)**

## iPhone : le plein écran par l'écran d'accueil (lot 53)
**Rendu, simulation et commandes (lot 52) inchangés.** **→ Détail : [docs/regles/web/iphone-le-plein-ecran-par-l-ecran-d-accueil-lot-53.md](../../docs/regles/web/iphone-le-plein-ecran-par-l-ecran-d-accueil-lot-53.md)**

## Message en direct (lot N2 de la plateforme)
**Où le bandeau a le droit d'être** : l'**accueil**, l'**arrivée** (circuit du jour et archives) et la **pause**, **jamais** pendant une course (décompte compris), ni sur un autre écran […] **→ Détail : [docs/regles/web/message-en-direct-lot-n2-de-la-plateforme.md](../../docs/regles/web/message-en-direct-lot-n2-de-la-plateforme.md)**

## Sécurité (lot R7 de la plateforme)
Rapport : `docs/plateforme/audit-securite-2026-10.md`. **`?api=` sur la production** (`isRestricted`, `VITE_PRODUCTION=1`) ne vise que `/`, `demo`, l'origine de la page ou la machine locale (`apiFromAddress` de `@cdj/profile`, appliqué par `apiBase`) : un lien piégé ne fait plus envoyer l'identifiant secret à un autre serveur. La page d'administration (`/track/admin/`) utilise `adminApiBase` (adresse de l'URL **et** adresse mémorisée dans `cdj:admin` passent par la même règle) : la session du panneau (un cookie) ne vaut que pour la même origine : une autre API est refusée par la porte, rien n'est envoyé. `track/demo/` n'est **pas publié en production** (`scripts/site.mjs`, `retirerDemos` : les fichiers d'un jour à venir portent la rediffusion parfaite du premier). Tests : `test/api.test.ts`.

## Fantômes choisis dans le classement (lot 55)
**Une sélection de 1 à 5 courses du classement du jour** (`MAX_FANTOMES`), cochées par une case de 44 px à droite de chaque ligne (accueil, page « Classement », coin de la course **en pause […] **→ Détail : [docs/regles/web/fantomes-choisis-dans-le-classement-lot-55.md](../../docs/regles/web/fantomes-choisis-dans-le-classement-lot-55.md)**

## Bouton fantôme (lot G1 de la plateforme)
**Cycle (refait au lot 55)** : Rien → Le mien → Le premier → **Ma sélection** → Rien, en sautant ce qui n'existe pas (`modeSuivant`, `fantomesChoix.ts` ; « le joueur devant » n'a plus de […] **→ Détail : [docs/regles/web/bouton-fantome-lot-g1-de-la-plateforme.md](../../docs/regles/web/bouton-fantome-lot-g1-de-la-plateforme.md)**

**En campagne (lot TCG11)** le bouton ne fait pas ce cycle : il montre ou masque les fantômes, masqués par défaut (`docs/track/campagne-lot-tcg4.md`).

## Les menus à la manette (lot M1)
moteur : `packages/ui/CLAUDE.md`, « La manette dans les menus ». **Tout écran de Track se pilote à la manette ; il déclare son action principale ; un appui ne sert jamais deux fois.** `src/manette.ts` (chargé à la première manette par `main.ts`) : `ECRANS_MANETTE`, **une ligne par écran** (`#home` → `#home-daily`, `#pause` → `#pause-resume`, `#finish` → le bouton principal, B → `#finish-home`…) ; un nouvel écran s'y ajoute (`test/manette.test.ts`). En partie la manette est celle du jeu (`Controls.poll` lit `padPourLeJeu(pad)`) : un menu ouvert la lui cache, sauf Start (la pause, comme avant le lot). Test navigateur : `e2e/manette.spec.ts` (Régression, ports 4199 et 8819 réservés).

## Commandes réglables (lot M2)
Module et règles : `packages/ui/CLAUDE.md`, « Les commandes réglables (lot M2) ». **→ Détail : [docs/regles/web/commandes-reglables-lot-m2.md](../../docs/regles/web/commandes-reglables-lot-m2.md)**

## « Un bug ? Une idée ? » (lot C1)
L'entrée est **dans la pause** (`#pause-retours`, clé `pause.retours`) **et dans Réglages** (`#settings-retours`, `reglages.retours`) ; un seul `import()` dans le premier chargement (`src/retoursLien.ts`, `ouvrirRetours`) charge `src/retoursJeu.ts` (à la demande, n'importe rien du jeu) → le dialogue commun (`packages/ui/CLAUDE.md`). Le dialogue est dans `ECRANS_MANETTE`. **Budgets** : `track.jsCss` tient parce que le polyfill du préchargement des modules est retiré (`build.modulePreload.polyfill: false`, ≈ 390 o ; sans lui un navigateur très ancien ne précharge pas, rien ne casse). Un nouvel `import()` du premier chargement coûte sa liste de dépendances : en mettre un seul.

## « Mon groupe » dans le classement (lot C1, partie C)
Règle commune aux trois jeux : `packages/kit/CLAUDE.md`, « « Mon groupe » dans le classement ».

## Le kit de jeu (lot K3)
Track se branche par `@cdj/kit` (`packages/kit/CLAUDE.md`) et **ne recopie plus** : le stockage préfixé (`storage.ts` est une façade : `gameStorage()` est celui du kit, typé sans `null` comme avant), l'interrupteur des jeux (`interrupteurInit.ts` → `brancherInterrupteur("track", "Track", base, apercu)`, le morceau `interrupteur-*` est celui du kit), le DOM de « jeu suivant du jour » (`jeuSuivant.ts` → `@cdj/kit/suite`, **chargé à la demande** : `showNextGame` attend le morceau). **Premier chargement mesuré à l'octet** (`docs/plateforme/budgets.md`, `track.jsCss` ; marge de quelques centaines d'octets) : une brique du kit n'entre ici que si la mesure ne monte pas — la ligne à partager (+40 o), la génération de données (+27 o) et le message en direct (déjà à la demande, autre pilote : `annonceTrack.ts`) sont restés locaux (rapport du lot K3). Le Salon et le Garage ne sont pas touchés.

## Des envois sans faux « serveur indisponible » (lot D2)
règles communes : `packages/kit/CLAUDE.md`, « Des envois sans faux « serveur indisponible » ».
- **Délai commun** : l'envoi d'une partie a **20 s** pour répondre (`DELAI_ENVOI_MS` de `@cdj/profile`, une seule constante pour les trois jeux), pas 8 s. **Trois messages** (catalogue commun `envoi.*`, fr + en) : « Envoi en cours… » après 3 s ; « Envoi en attente : ton temps sera pris en compte dès que possible » quand le délai passe (la course reste « non envoyée » : elle repart au retour sur l'accueil, au réseau revenu, ou par « Réessayer ») ; « indisponible » seulement si la file abandonne pour de bon. **Jamais « indisponible » tant que la partie est en file.** Le serveur répond tout de suite à un renvoi déjà accepté (`deja: true`, sans rejeu : `apps/api/CLAUDE.md`).
- **Onglet périmé** : `versionJeu.ts` (à la demande) monte `@cdj/kit/version` : la version du jeu comparée à celle du serveur (`/api/health`) au chargement et au retour sur l'onglet, un refus `sim_version` ou `track_mismatch` (ou `version`) allume « Nouvelle version en ligne — recharger » avec son bouton. **Jamais pendant une course (décompte compris).** `?debug&simuler=lent|perime` (hors production, option de l'adresse) montre les messages sans vrai incident.

## Build CrazyGames (lot TCG7)
Build à part (`npm run crazygames -- track`, `apps/web/crazygames/`) : **aucun fichier du jeu n'est modifié pour lui** → `docs/regles/racine/crazygames.md`.
