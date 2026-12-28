# DailyTrack — `apps/web` : consignes du jeu (rendu, interface, tactile, Salon côté jeu, e2e)

Chargé quand on lit un fichier de `apps/web`. Le jeu affiche ce que calcule `packages/sim` : **jamais l'inverse**. Synthèse : `docs/orchestration.md`. Autres consignes : `packages/sim/CLAUDE.md` (simulation, générateur), `apps/api/CLAUDE.md` (serveur, Salon côté serveur, profil). Règles de tests et de CI (retouche 29b, 31b) : `CLAUDE.md` racine, rubrique « Tests et CI ».

> **Tests e2e et CI de PR courte (lot R10 de la plateforme)** : une PR ne lance que les specs liés à ses fichiers (la fiche de Track, `config/jeux/track.json`, et `e2e/zones.json` de la racine pour les zones partagées ; lot K1c), sur Chromium ; tout tourne sur les trois navigateurs sur `main`, la nuit et dans le lot de mise en production. **Tout nouveau spec déclare ses zones dans la fiche de Track** (`e2e.specs` de `config/jeux/track.json`, puis `npm run fiches` ; un spec du portail ou de la plateforme rangé dans `apps/web/e2e` les déclare dans `e2e/zones.json`) (le test `test/ciZones.test.ts` l'exige) **et sa durée dans `e2e/durees.json`** ; **préférer un test unitaire** quand le navigateur n'est pas nécessaire ; **jamais d'attente en temps réel longue** (un état, l'horloge de test, `timescale`, le pas à pas ; `waitForTimeout` seulement pour « rien ne doit changer pendant N ms »). Avant de pousser : `npm run verifier` (les mêmes specs que la CI). **Familles (lot R13, `docs/tests.md`)** : un test e2e est **Essentiel** (PR de sa zone, chaque fusion) ou **Régression** (`{ tag: "@regression" }`, ou le spec entier dans `e2e.regression` de la fiche (`e2e/zones.json` pour un spec de la plateforme) : la nuit et « Run workflow » seulement) ; un doublon d'un unitaire est supprimé ; un outil s'appelle `captures-*` / `mesure-*` (jamais en CI). **Un lot n'ajoute un e2e que pour un parcours de joueur nouveau** ; une mise en page se teste en 844 × 390 et sur ordinateur, en 390 × 844 si l'écran s'affiche en portrait (pas la course) ; Firefox et WebKit ne lancent que `@navigateurs`. La page d'admin se teste après `openAdmin` / `adminSettled` (`e2e/adminPage.ts` : elle se construit encore quelques secondes et déplace ses outils). Quarantaine et règle d'arrêt : `CLAUDE.md` racine, « Tests et CI ».

> **Renvois « voir <rubrique> »** : une rubrique citée mais absente de ce fichier est dans un autre `CLAUDE.md` ou dans `docs/regles/` : `CLAUDE.md` racine, « Où sont les rubriques ».

## La fiche de Track (lot K1c)
`config/jeux/track.json` est la fiche de DailyTrack ; le lot de Track la modifie, **`npm run fiches` après tout changement**. Serveur : `cdj.ts` n'est pas sur le module des jeux, son banc (`apps/api/scripts/banc-track.ts`) protège toute modification. **→ Détail : [docs/regles/web/la-fiche-de-track-lot-k1c.md](../../docs/regles/web/la-fiche-de-track-lot-k1c.md)**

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

## Rendu doux (lots TR1 à TR5)
**Un thème est doux s'il a sa ligne dans `scene/themesDoux.ts`** ; en production depuis VP1 (`DOUX_EN_PRODUCTION`), **le même sur Du Jour et sur CrazyGames** (lot TR7). **→ Détail : [docs/regles/web/rendu-doux.md](../../docs/regles/web/rendu-doux.md)**

## Herbe de course (lot 48)
La surface (`turf`, `S/z`) est décrite dans `packages/sim/CLAUDE.md`, « Herbe de course (lot 48) ». **→ Détail : [docs/regles/web/herbe-de-course-lot-48.md](../../docs/regles/web/herbe-de-course-lot-48.md)**

## Nouvelles figures (lot 49)
**`?scenario=figure-<nom>`** (`&v=1` la variante 2, `&m=1` le miroir ; `?scenario=figure&f=<nom>` du lot 20 reste) : une figure seule, en boucle (`createFigureTrack`), **sur la palette de […] **→ Détail : [docs/regles/web/nouvelles-figures-lot-49.md](../../docs/regles/web/nouvelles-figures-lot-49.md)**

## Signalétique des sauts (lot 57)
**Jamais de saut à l'aveugle** : toute réception porte deux balises (`addLandingBeacons`, `scene/route.ts` : poteau, panneau à flèche verte vers la route) dont la tête dépasse le bord de l'appel (d'autant plus hautes que la réception est basse), en plus du damier et des chevrons peints dans l'axe de la réception ; un virage-tremplin porte chevrons et bande d'alerte sur ses derniers mètres (`addCurveKickMarks`). Les marques se posent à la hauteur réelle du point (`roadHeightAt` : dévers compris). Page `?scenario=sauts` (`pageFigures(…, sauts)`, `scenarios.ts`), textes `sauts.*` et `figures.saut*` / `figures.transition*` du catalogue des figures. Règle complète : `docs/regles/sim/grammaire-des-sauts-lot-57.md`.

## Signalétique des blocs plus complexes (lot 58)
**On comprend ce qui va arriver avant d'y être** ; jamais l'orange de la voiture ; rendu à deux faces (`DoubleSide`) : jamais deux quads au même endroit. **→ Détail : [docs/regles/web/signaletique-des-blocs-lot-58.md](../../docs/regles/web/signaletique-des-blocs-lot-58.md)**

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
Le jeu appelle `themeForDay(jour)` (sim) et n'a rien d'autre à faire. **→ Détail : [docs/regles/web/le-theme-du-jour-lot-v1.md](../../docs/regles/web/le-theme-du-jour-lot-v1.md)**

## Galerie des circuits à venir (lot V2)
**`/track/?debug&galerie=30`** : la page devient la galerie des circuits à venir (outil interne, **absente de la production**, règle R9). **→ Détail : [docs/regles/web/galerie-des-circuits-a-venir-lot-v2.md](../../docs/regles/web/galerie-des-circuits-a-venir-lot-v2.md)**

## Miniatures (lot 13)
**`renderThumbnail(circuit, options)`** (`apps/web/src/thumbnail.ts`) : un canvas 16:9 (320 × 180, ×2 sur écran haute densité) d'une **vue aérienne inclinée à 58°** d'une portion de `FOCUS_BLOCKS` = 8 blocs. **→ Détail : [docs/regles/web/miniatures-lot-13.md](../../docs/regles/web/miniatures-lot-13.md)**

## Premier chargement et chargement à la demande (lot 36)
**Le générateur ne revient pas dans le premier chargement ; tout nouveau module lourd se charge à la demande, sauf s'il sert au premier écran** (`test/legerete.test.ts`, `e2e/perf.spec.ts`). Mesure : `node scripts/budgets.mjs` ; plafonds : `docs/plateforme/budgets.md`, tout relèvement est une décision de Nathan. **→ Détail : [docs/regles/web/premier-chargement-lot-36.md](../../docs/regles/web/premier-chargement-lot-36.md)**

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
**Lots UI2-T et UI3-T : tout Track est en variante douce** (charte § 9 et § 14 ; panneaux, tuiles, barre du bas, plaques foncées en course, une seule action forte par écran ; l'ancien habillage « Cartouches » ne revient pas, `test/interface.test.ts`). **Avant de toucher à un écran, lire le détail.** **→ Détail : [docs/regles/web/interface-douce-lot-ui2-t.md](../../docs/regles/web/interface-douce-lot-ui2-t.md)**
**La médaille Diamant (lot A1)** : le nom affiché de la médaille « Auteur » est **« Diamant » / “Diamond”** (HUD, objectif, arrivée, classement, archives, Garage, Salon, administration : […] **→ Détail : [docs/regles/web/interface-du-jour-lot-i4.md](../../docs/regles/web/interface-du-jour-lot-i4.md)**

## On reste dans le jeu (lot I4b de la plateforme)
**Tous les écrans sont posés sur la scène** (l'habillage est celui de la variante douce, ci-dessus) […] **→ Détail : [docs/regles/web/on-reste-dans-le-jeu-lot-i4b-de-la-plateforme.md](../../docs/regles/web/on-reste-dans-le-jeu-lot-i4b-de-la-plateforme.md)**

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

## Les menus à la manette (lot M1)
moteur : `packages/ui/CLAUDE.md`, « La manette dans les menus ». **Tout écran de Track se pilote à la manette ; il déclare son action principale ; un appui ne sert jamais deux fois.** `src/manette.ts` (chargé à la première manette par `main.ts`) : `ECRANS_MANETTE`, **une ligne par écran** (`#home` → `#home-daily`, `#pause` → `#pause-resume`, `#finish` → le bouton principal, B → `#finish-home`…) ; un nouvel écran s'y ajoute (`test/manette.test.ts`). En partie la manette est celle du jeu (`Controls.poll` lit `padPourLeJeu(pad)`) : un menu ouvert la lui cache, sauf Start (la pause, comme avant le lot). Test navigateur : `e2e/manette.spec.ts` (Régression, ports 4199 et 8819 réservés).

## Commandes réglables (lot M2)
Module et règles : `packages/ui/CLAUDE.md`, « Les commandes réglables (lot M2) ». **→ Détail : [docs/regles/web/commandes-reglables-lot-m2.md](../../docs/regles/web/commandes-reglables-lot-m2.md)**

## « Un bug ? Une idée ? » (lot C1)
L'entrée est **dans la pause** (`#pause-retours`, clé `pause.retours`) **et dans Réglages** (`#settings-retours`, `reglages.retours`) ; un seul `import()` dans le premier chargement (`src/retoursLien.ts`, `ouvrirRetours`) charge `src/retoursJeu.ts` (à la demande, n'importe rien du jeu) → le dialogue commun (`packages/ui/CLAUDE.md`). Le dialogue est dans `ECRANS_MANETTE`. **Budgets** : `track.jsCss` tient parce que le polyfill du préchargement des modules est retiré (`build.modulePreload.polyfill: false`, ≈ 390 o ; sans lui un navigateur très ancien ne précharge pas, rien ne casse). Un nouvel `import()` du premier chargement coûte sa liste de dépendances : en mettre un seul.

## « Mon groupe » dans le classement (lot C1, partie C)
Règle commune aux trois jeux : `packages/kit/CLAUDE.md`, « « Mon groupe » dans le classement ».

## Le kit de jeu (lot K3)
Track se branche par `@cdj/kit` et ne recopie plus ; une brique du kit n'entre dans le premier chargement que si la mesure ne monte pas. **→ Détail : [docs/regles/web/le-kit-de-jeu-lot-k3.md](../../docs/regles/web/le-kit-de-jeu-lot-k3.md)**

## Des envois sans faux « serveur indisponible » (lot D2)
règles communes : `packages/kit/CLAUDE.md`, « Des envois sans faux « serveur indisponible » ».
- **Délai commun** : l'envoi d'une partie a **20 s** pour répondre (`DELAI_ENVOI_MS` de `@cdj/profile`, une seule constante pour les trois jeux), pas 8 s. **Trois messages** (catalogue commun `envoi.*`, fr + en) : « Envoi en cours… » après 3 s ; « Envoi en attente : ton temps sera pris en compte dès que possible » quand le délai passe (la course reste « non envoyée » : elle repart au retour sur l'accueil, au réseau revenu, ou par « Réessayer ») ; « indisponible » seulement si la file abandonne pour de bon. **Jamais « indisponible » tant que la partie est en file.** Le serveur répond tout de suite à un renvoi déjà accepté (`deja: true`, sans rejeu : `apps/api/CLAUDE.md`).
- **Onglet périmé** : `versionJeu.ts` (à la demande) monte `@cdj/kit/version` : la version du jeu comparée à celle du serveur (`/api/health`) au chargement et au retour sur l'onglet, un refus `sim_version` ou `track_mismatch` (ou `version`) allume « Nouvelle version en ligne — recharger » avec son bouton. **Jamais pendant une course (décompte compris).** `?debug&simuler=lent|perime` (hors production, option de l'adresse) montre les messages sans vrai incident.

## Build CrazyGames (lot TCG7)
Build à part (`npm run crazygames -- track`, `apps/web/crazygames/`) : **aucun fichier du jeu n'est modifié pour lui** ; **même rendu et même style que Du Jour** (lot TR7) : toute condition sur une option de ce build s'ajoute à la liste de `test/crazygamesMemeRendu.test.ts` et ne change rien à ce qui est dessiné → `docs/regles/racine/crazygames.md`.
