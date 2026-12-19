# Tableau de bord — où en est chaque jeu

> **Produit par `npm run tableau`** — rien à saisir ici : tout est lu dans `config/jeux/` (fiches), `docs/<jeu>/lots/` (README des lots) et `docs/<jeu>/passation.md` (trois sections finales : « Où on en est », « Prochain lot », « Décisions en attente »). Tout lot met sa passation à jour, puis lance `npm run tableau` (`-- --verifier` : échoue si ce fichier n'est pas à jour). Règle : `CLAUDE.md`, « Règles communes à tous les lots ».
>
> **L'état de la production et de la recette (`off`, `preview`, `on`) n'est pas dans le dépôt** : il se lit dans le panneau d'administration, `/admin/` › Jeux. La colonne « Fiche » ne dit que l'état de départ de la fiche (`etatDepart`) ; ⚠ identité : règle K5 (ni `preview` ni `on`).
>
> **Dates des lots** : le jour où `npm run tableau` a vu le README pour la première fois (`docs/tableau-dates.json`). Les lots d'avant le lot O1 sont datés d'après l'historique de git.

| Zone | Fiche | Dernier lot | Passation |
|---|---|---|---|
| **Plateforme** | — | TCG11d (plateforme et Track) — Les effets… (18/12) | 19/12 |
| **Track** | jour · `on` | TT1b (Track, retouche) — Le Volcan plus… (19/12) | 19/12 |
| **Jump** | jour · `on` | JCG9 (plateforme et Jump) — trois étoiles… (19/12) | 19/12 |
| **Tower** | arcade · `off` | TW-S (Tower) — Un jour figé de Tower garde… (14/12) | 14/12 |
| **Cibles** | jour · `off` · témoin | — | aucune |
| **Blocks** | arcade · `off` | B8c — Blocks : un tirage adapté à la… (08/11) | 20/11 |
| **Rush** | arcade · `off` | BR-A2 — Rush : le niveau, la lumière et… (09/11) | 20/11 |
| **Vertige** | arcade · `off` | V3 — « Vertige » : le niveau du jour, le… (13/11) | 20/11 |
| **Gravity** | arcade · `off` | GR7 — Gravity : plus vite, plus varié, de… (18/11) | 20/11 |
| **Pinball** | arcade · `off` | PBR1 — Pinball : un robot des médailles 4,5… (18/11) | 20/11 |
| **Pile poil** | party · `off` | PA2 — « Pile poil », le premier jeu Party… (22/11) | 22/11 |

## Plateforme
- **Dernier lot** : TCG11d (plateforme et Track) — Les effets de la voiture : néons, fumée, flammes, traînée — 18/12 (`lot-TCG11d-effets.md`).
- **Passation** : mise à jour le 19/12 (`docs/plateforme/passation.md`).
- **Où on en est** :
  - 18/12 : lot JCG9 (plateforme et Jump), **les étoiles de la campagne côté serveur** : colonne `jump_campaign_runs.stars` (masque 0 à 7, bit n − 1 = étoile n ; migration réversible `DROP COLUMN stars` ; aucune table nouvelle : `TABLES_VIDEES`, effacement et « Changer mon code » suivent la ligne) ; `submit` accepte les rediffusions jusqu'à `JUMP_SIM_VERSION_MAX` (17, niveaux de la campagne ; les jours restent en v16), lit `etoilesDeLaPartie` sur l'état rejoué et **cumule** (`stars | …`) pour toute partie finie acceptée, meilleure ou non ; réponse `etoiles` / `acquises` / `nouvelles`, `GET me` `etoiles` par niveau ; `jumpLook.ts` passe le masque à `progresLook` (paliers 24 à 144, `look_locked` sinon) ; mentions FR et EN (« temps et étoiles ») ; CrazyGames : mêmes routes, aucune de plus ; tests `jumpCampagneEtoiles.test.ts` (niveau v17 factice, `jumpEtoilesNiveau.ts`), `jumpLook`, `crazygamesJump`.
  - 18/12 : lot TCG11d (plateforme et Track), **les effets de la voiture** (`docs/plateforme/lots/lot-TCG11d-effets.md`, règle `docs/track/garage-pieces-lot-tcg11b.md`, section TCG11d) : 24 pièces d'effets (101 au total) dans le même JSON `garage_choices.pieces` (aucune table ni colonne : `TABLES_VIDEES`, effacement et mentions inchangés) ; `scripts/budgets.mjs` compte `effetsPieces-` et `petarades-` dans `track.pieces` ; `vite.config.ts` les garde hors du morceau `voiture`.
  - 15/12 : lot TCG11b (plateforme et Track), **le Garage enrichi de Track côté serveur** (`docs/plateforme/lots/lot-TCG11b-garage-pieces.md`) : colonne `garage_choices.pieces` (`TABLES_VIDEES`, effacement, changement de code), `GET`/`PUT /api/garage` avec `pieces.gagnees` recalculé des parties (Du Jour : règle de Du Jour ou de la campagne ; CrazyGames : la campagne), `garage.pieces.nouvelles` à l'envoi, `/api/garage` dans `ROUTES_CRAZYGAMES.track`, mentions légales FR et EN, ligne de budget `track.pieces`, `banc-track.json` régénéré (ajouts seulement).
  - 15/12 : lot JCG7 (plateforme et Jump), **le look de Jumpy** (`docs/jump/lots/lot-jcg7-look.md`) : table `jump_looks` (`TABLES_VIDEES`, effacement), `GET`/`PUT /api/jump/look` vérifiés contre les parties rejouées (`look_locked`, `invalid_look`), `/api/jump/look` dans `ROUTES_CRAZYGAMES.jump`, mentions légales FR et EN ; e2e `domaine.spec.ts` corrigé (joueur qui a vu le tutoriel, et joueur neuf : tutoriel → « Passer » → jeu → portail). Lot MQ2, **les maquettes de la personnalisation : le look de Jumpy et du nouveau pour les voitures de Track** (`docs/plateforme/lots/lot-MQ2-personnalisation.md`) : aucun code ; `docs/jump/maquettes/look.html` (6 catégories lisibles en course, écran Look, déblocage « Try it », 5 thèmes, table de 34 objets) et `docs/track/maquettes/personnalisation.html` (flammes, plaque, traînée, numéro et autocollants, jantes, klaxon ; Garage enrichi ; table de 34 pièces pour Du Jour et CrazyGames, rien de reverrouillé) ; en attente de la relecture de Nathan. Lot PJ1 (15/12), **le classement de chaque niveau de la campagne de Jump** (`docs/plateforme/lots/lot-PJ1-classement-campagne-jump.md`) : routes `/api/jump/campagne/…`, table `jump_campaign_runs` (`TABLES_VIDEES`, effacement, mentions FR et EN), anti-copie `campaign_ghost_copy` (seuil 0,9 mesuré), `ROUTES_CRAZYGAMES.jump` (Jump ne sert plus que ses routes listées sur CrazyGames) ; 14/12 : lot MQ1, **les maquettes de la campagne de Track dans le menu et du menu et de la campagne de Jump** (`docs/plateforme/lots/lot-MQ1-maquettes.md`) : aucun code ; `docs/track/maquettes/campagne-dans-le-menu.html` (transition sans chargement, trois variantes, quatre états) et `docs/jump/maquettes/menu-et-campagne.html` (menu, campagne 5 × 8 mesurée sur le catalogue, fantômes des médailles, fin du tutoriel) font foi pour les lots suivants (`docs/regles/racine/crazygames.md`).
  - Plateforme (portail, serveur `apps/api`, socle, kit, recette, production) ; dernier README de lot (PDJ1, 14/12 : la campagne ajoutée aux règles du Garage de Du Jour, `docs/plateforme/lots/lot-PDJ1-parcours-du-jour.md`) : PCG5 (15/12) : les budgets de la campagne, du menu et des tutoriels (`docs/plateforme/lots/lot-PCG5-budgets.md` : lignes `track.campagne`, `jump.tutoriel` et `jump.campagne` (estimée, JCG6 l'ajuste), `track.menu` à 9 Ko confirmé) ; avant : TCG8 (14/12) : les couvertures et vidéos d'aperçu de Daily Track (`crazygames/track/`, ligne `track` de `crazygames-video.mjs`) ; avant : PCG4 (14/12) : les seuils des médailles sur les jours passés (`docs/plateforme/lots/lot-PCG4-seuils-jours-passes.md` : `seuils` dans la vue d'un jeu de `GET /api/portail/classement`, lus par `/classement/`) ; avant : PCG3 (13/12) : le ménage des garde-fous (`docs/plateforme/lots/lot-PCG3-menage.md`); avant : TCG6 (11/12) : le Live Lobby de Track (le service CrazyGames sert le Salon — quatre routes dans `ROUTES_CRAZYGAMES.track`, tâche périodique tant que `track` est listé —, robots du pilote automatique calculés par le jeu, option `salonRobots`) ; avant : PCG2 (11/12) : le classement de chaque circuit de la campagne de Track (`/api/campagne/…`, table `campaign_runs`, anti-copie des fantômes `campaign_ghost_copy`, trois routes de plus dans `ROUTES_CRAZYGAMES.track`, mentions légales fr et en) ; avant : PCG1 (10/12) : Track sur le service CrazyGames (`CRAZYGAMES_JEUX=…,track=<gameId>` : le Daily Challenge par les routes historiques, liste `ROUTES_CRAZYGAMES`, le reste de Track en 404) et la ligne de budget `track.bord` ; avant : CG1b (05/12) : « Daily Jump » écrit dans le jeu du build CrazyGames (titre de l'accueil en deux lignes, nom du jeu par les catalogues, règle du formulaire : `docs/regles/racine/crazygames.md`) ; avant : CG2 (05/12) : les deux vidéos d'aperçu de Daily Jump pour CrazyGames (`npm run crazygames:video -- jump`, workflow « Vidéos CrazyGames », montage `crazygames/jump/video/montage.json`) ; avant : CG1 (05/12) : la musique de Jump dans le build CrazyGames, `muteAudio` et `happytime`, le workflow « Zip CrazyGames » (jeu de production, fichiers à téléverser) ; avant : CG0 (04/12) : le mode CrazyGames du serveur (service `daily-games-api`, jeton RS256 du SDK), son déploiement (`deploy-api-crazygames.yml`), les coûts, la mise en place, et le **build du zip de Daily Jump** (`npm run crazygames -- jump`, adaptateur du SDK `@cdj/kit/crazygames`, test « aucune trace », job de CI « CrazyGames » : `docs/regles/racine/crazygames.md`).
- **Prochain lot** : PE1 (le look de Jumpy chez les autres) ; après les choix de Nathan sur MQ2 : TCG11b (le Garage enrichi de Track), PL1 (le stockage) — découpage au README du lot. **Passer le parcours de Track en production** (lot à part : voir la passation de Track). Après la relecture des maquettes du lot MQ1 et les choix de Nathan : TCG10 (la campagne de Track dans le menu), puis JCG5 (le menu de Jump) et JCG6 (sa campagne) — découpage au README du lot. Nathan dépose les trois couvertures dans `crazygames/jump/couvertures/` (`paysage.*`, `portrait.*`), lance « Vidéos CrazyGames » et téléverse les deux MP4 ; il finit `docs/crazygames/mise-en-place.md` (étape 6 : « Mettre en production » puis le workflow « Zip CrazyGames » avec l'adresse de production, et téléverse les fichiers sur CrazyGames) ; ensuite, les publicités, ou un autre jeu sur CrazyGames (une ligne de `CRAZYGAMES_JEUX`, une configuration `vite.crazygames.config.ts`).
- **Décisions en attente (Nathan)** : 
  - Plateforme (TCG11d) : relèvements de budget **proposés** (`track.pieces` 34 → 44 Ko, `track.garage` 11 → 12 Ko, journal de `budgets.md`) ; `track.horsThree` à 161,65 Ko pour 162 — README du lot.
  - Plateforme (TCG11b) : relèvement de `track.horsThree` de 160 à 162 Ko **proposé par le lot** (journal de `budgets.md`) ; ligne `track.pieces` posée à 17 Ko (14,9 Ko mesurés) ; le client CrazyGames n'envoie toujours pas ses choix au service — README du lot.
  - Plateforme (JCG7) : une ligne `jump.look` dans `budgets.md` (19,1 Ko gzip à la demande, `course-look*`) ; le compteur des chutes du serveur part de zéro au déploiement — README du lot.
  - Nathan (MQ2) : garder la tuile Look de Jump et relâcher le jaune réservé (lot 9) ; 34 objets ou moins ; chapeaux et effets chez les autres ; lesquelles des six pièces de Track (flammes, plaque, traînée d'abord, klaxon en dernier) ; la plaque avec le pseudo seulement sur sa propre voiture ; jantes en couleur seule ; les séries comme règle neuve du Garage — README du lot.
  - Plateforme (PJ1) : la branche du lot a été renommée `plateforme-…` pour que le job `zones` la traite comme une PR de la plateforme ; le seuil de copie de Jump (0,9) est mesuré sur des bots qui suivent la preuve ; l'envoi de campagne n'est pas permis en aperçu de jeu — README du lot.
  - Plateforme (PCG5) : JCG6 mesure `jump.campagne` (estimée à 23 Ko, plafond 26 Ko, nommer ses morceaux `campagne*` ou `course-campagne*`, ses fantômes dans `dist/campagne/`) et ajuste le plafond dans `budgets.md` ; la feuille du panneau de la campagne de Track (≈ 2,8 Ko) est dans `menu-*.css`, comptée par aucune ligne — README du lot.
  - Nathan (MQ1) : la variante de la campagne de Track (A la grille, recommandée ; B les cartes ; C le panneau), le préchargement au menu, les tuiles de Jump (Carnage, Look), le format de sa campagne (5 × 8, ordre des mondes, noms) et la source des fantômes Or / Argent / Bronze — README du lot.
  - Nathan (PDJ1) : confirmer ou refuser le relèvement de `track.horsThree` (159 → 160 Ko, section « Relèvements » de `budgets.md`) ; la GT reste à 10 jours joués sur Du Jour ; le parcours n'est que dans la recette et les aperçus — README du lot.
  - Nathan (TCG9) : regarder les couvertures refaites (PR du lot), relire les noms des coupes et des circuits, ajouter `--track-avance` / `--track-retard` à la charte (§ 3.3).
  - Nathan (TCG8) : regarder les trois couvertures et les planches, lancer « Vidéos CrazyGames » avec `track` et téléverser les deux MP4 ; garder ou changer les cinq passages (`crazygames/track/video/montage.json`) — README du lot.
  - Plateforme (TCG6) : la marge de `track.horsThree` est de 88 o — README du lot (la GT d'un joueur CrazyGames vue en Sparrow dans le Salon est réglée par TCG9).
  - Plateforme (PCG2) : les trois références `banc-track.json`, `banc-jump.json` et `banc-tower.json` gagnent `tempsCampagne: 0` (la réponse d'effacement compte les temps de la campagne) — README du lot.
  - Nathan (PCG1) : quand Daily Track a son `gameId` sur CrazyGames, ajouter `track=<gameId>` à `CG_RECETTE_JEUX` (recette), puis à `CG_JEUX` (production) — README du lot.
  - Nathan (CG1b) : relancer « Zip CrazyGames » (cible `production`) et téléverser les fichiers de l'artefact `daily-jump-fichiers` à la place des précédents (relecture en cours chez CrazyGames).
  - Nathan (CG2) : verser les couvertures (non reçues par le lot : la vidéo commence sur une couverture provisoire), regarder les vidéos et garder ou changer les passages (`montage.json`).
  - Nathan : régler l'alerte du quota Turso commun (`couts.md` § 15) ; surveiller le job `api-image` (instable, rouge aussi sur `main` avant CG0) ; passer du lancement Basic à Full quand il le décide (le panneau « Full requirements » de la Preview dit ce qui manque).
  - Plateforme (PCG4) : Tower recalcule ses seuils au lieu de lire ceux de son fichier de jour (écart constaté le 10/11) ; les classements dans les jeux (`/board`) n'affichent aucun seuil et n'ont pas changé — README du lot.

## Track — jour
- **Fiche** : état de départ `on`, premier jour 2026-10-13 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : TT1b (Track, retouche) — Le Volcan plus contrasté et plus spectaculaire — 19/12 (`lot-TT1b-volcan-contraste.md`).
- **Passation** : mise à jour le 19/12 (`docs/track/passation.md`).
- **Où on en est** :
  - 19/12 : lot TT1b, **le Volcan plus contrasté** (`docs/lots/lot-TT1b-volcan-contraste.md`, fiche `docs/track/theme-volcan-lot-tt1.md`), toujours hors rotation, image seule : trois valeurs (basalte noir, route anthracite, lave lumineuse), ciel brique à violet, brume basse ; lave émissive (fissures du talus, rivières, lacs, braises), halo au Volcan, vrais volcans à cratère et panache de fumée animé ; liseré et contrastes revérifiés (`persoLisibilite`) ; circuits, figures, golden et jours inchangés.
  - 19/12 : lot TT1, **le thème Volcan, hors rotation** (`docs/lots/lot-TT1-volcan.md`, fiche `docs/track/theme-volcan-lot-tt1.md`) : lave lumineuse (un vide : chute ordinaire), orgues de basalte, cônes fumants, cendres, bord vivant (panneaux « danger », geysers de braise, éruptions), trois figures (`saut-coulee`, `epingle-cratere`, `crete-cratere`) ; jouable par `?theme=volcan` et le Salon d'essai, jamais tiré par le sac ni le Salon ; golden et jours inchangés ; et une correction d'avant le lot : le grand panneau de virage contre une autre portion du circuit lève sa plaque (Stade du 06/12/2026).
  - 18/12 : lot TCG11d (plateforme et Track), **les effets de la voiture** (`docs/plateforme/lots/lot-TCG11d-effets.md`, règle `docs/track/garage-pieces-lot-tcg11b.md`, section TCG11d) : néons sous caisse (halo au sol, sans lumière, pulsés au rythme du moteur), fumée de pneus colorée (dérapage, départ, bouton « Drift »), flammes en cinq styles avec forme de super turbo et pétarades, traînée en ruban plus longue à haute vitesse (éclairs, arc-en-ciel), effet d'arrivée (confettis, feu d'artifice, éclair) ; **101 pièces à gagner** ; « Réduire les effets » garde les néons ; tout derrière `parcoursDailyTrack`.
  - 15–16/12 : lots TCG11b et TCG11c (plateforme et Track), **le Garage enrichi et une personnalisation franche** (`docs/plateforme/lots/lot-TCG11b-garage-pieces.md`, `lot-TCG11c-personnalisation.md`, règle `docs/track/garage-pieces-lot-tcg11b.md`) : 34 pièces (flammes, plaque, traînée, numéro, jantes, klaxon), puis finitions, deux tons, 24 couleurs (liseré pour les douze trop proches d'une piste), douze grandes livrées, kits, trois configurations, **80 pièces** ; tout derrière `parcoursDailyTrack`.
  - Track (jour ; fiche `on`, premier jour 2026-10-13) ; avant TCG11b : TC1 (15/12, générateur v24, séquences techniques : `docs/lots/lot-TC1-sequences-techniques.md`, règle `docs/regles/web/sequences-techniques-lot-tc1.md`), PDJ1 (14/12, le parcours de Daily Track sur Du Jour en recette : `docs/plateforme/lots/lot-PDJ1-parcours-du-jour.md`, règle `docs/track/parcours-du-jour-lot-pdj1.md`), T-SR (14/12, les robots du Salon sur Du Jour : `docs/lots/lot-T-SR-robots-du-jour.md`), TCG9 (14/12, finitions de Daily Track avant la soumission : `docs/plateforme/lots/lot-TCG9-finitions-track.md`), TCG8 (14/12, couvertures et vidéos d'aperçu CrazyGames : `docs/plateforme/lots/lot-TCG8-couvertures-videos.md`), TCG6 (11/12, le Live Lobby), PCG2 (11/12, le classement de chaque circuit de la campagne), TCG5 (11/12, le menu principal et le Garage de CrazyGames : `docs/lots/lot-TCG5-menu-garage.md`).
- **Prochain lot** : **Jouer le Volcan sur l'aperçu de la PR TT1b** (`/track/?theme=volcan`, deux ou trois jours, une chute dans la lave ; la planche avant / après du README), puis le valider ou le faire retoucher (la PR TT1 d'origine est fusionnée) ; ensuite **Port-Plage** (même forme), puis le petit lot qui fait entrer les thèmes validés dans la rotation, et la relecture de la campagne (TCG11, dix coupes). **Rejouer le Garage sur l'aperçu de la PR TCG11d** (`/track/?menu`, Garage : néons violets pulsés, flammes « jet », fumée rose et bouton « Drift », traînée en éclairs ; puis `?theme=nuit` : dérapage, turbo, super turbo, pétarades en levant le pied, effet d'arrivée) ; puis PE1 (les pièces chez les autres : Salon et fantômes). **Jouer la v24 sur l'aperçu de la PR TC1** (`?seed=` sur des jours à thème varié, `?scenario=techniques`).
- **Décisions en attente (Nathan)** : 
  - TT1b : relèvements **validés par Nathan, avec de la marge** : `track.horsThree` 163 → 166 Ko (+894 o), `track.decor` 16 → 19 Ko (+919 o) et `track.bord` 5 → 7 Ko (+371 o : le panache des volcans) ; le halo, jusqu'ici de la Nuit et du Néon, s'allume au Volcan ; rendu non vu sur un vrai téléphone (900 braises, halo) — README du lot.
  - TT1 : relèvements **proposés** `track.horsThree` 162 → 163 Ko (+861 o : une entrée de plus dans chaque table de palette du premier écran, et le panneau corrigé) et `track.decor` 15 → 16 Ko (+1 154 o : le décor du Volcan, désormais compté) ; pas de musique (zone hors Track) ni d'ambiance continue (lot 56) ; pas de variante de nuit ; plaque levée des panneaux de virage contre une autre portion du circuit (rendu de la production changé sur ces circuits seulement) — README du lot.
  - TCG11d : relèvements **proposés** : `track.pieces` 34 → 44 Ko et `track.garage` 11 → 12 Ko (raisons dans `budgets.md`) ; la vitesse du générateur n'a pas pu être améliorée sans toucher à la physique (seuil `variete365` inchangé à 1 000 ms, décidé à TCG11c) ; `ruban` reste à gagner (série de 7 jours) : « Aperçu » au Garage ; effets non mesurés sur un vrai téléphone — README du lot.
  - TCG11c : relèvement de `track.pieces` de 17 à 34 Ko **proposé** (repris par TCG11d) ; au niveau de qualité le plus bas, les reflets soignés sont coupés à l'arrivée (à-coup mesuré), gardés au Garage ; liseré non désactivable sur les douze couleurs concernées — README du lot.
  - TCG11b : le klaxon de départ `duo` joue à l'arrivée pour tout le monde derrière le parcours (change le son d'arrivée) ; la traînée est coupée au niveau de qualité le plus bas et par « Réduire les effets » (surcoût non mesurable en rendu logiciel : à vérifier sur un téléphone) ; le spec `garage-pieces` est en Régression (budget Essentiel de la CI de PR plein) ; relèvement `track.horsThree` 160 → 162 Ko **proposé** — README du lot.
  - TC1 : le temps à plein gaz ne baisse que d'un point et demi (la pleine vitesse, nettement) ; le Canyon garde son saut long de signature ; `?debug&jour=+1` du prompt n'existe pas (le README donne `?seed=`) — README du lot.
  - TCG10 : le décor derrière les cartes est la vignette du circuit (la GT y est, toujours la même : pas la voiture choisie) plutôt qu'une scène 3D ; la caméra du menu glisse derrière la GT avant le fondu ; les vignettes se refont à la main quand un circuit change ; ligne de budget `track.campagne` à poser (plateforme) — README du lot.
  - PDJ1 : la GT reste à 10 jours joués sur Du Jour (offerte d'office sur CrazyGames) ; un temps de campagne fait hors ligne n'est pas renvoyé tout seul au serveur ; un joueur connu du serveur sur un appareil neuf revoit le tutoriel une fois ; relèvement de `track.horsThree` de 159 à 160 Ko **accepté par Nathan (TCG10)** (la marge de `main` n'était que de 4 o) — README du lot.
  - T-SR : la ligne à partager du Salon ne compte que de vrais joueurs (l'écran compte les robots) ; « Revoir le meilleur tour » n'apparaît que si le premier est un vrai joueur ; réglages des robots toujours non tranchés (voir TCG6) — README du lot.
  - TCG9 : les noms proposés pour les coupes et les circuits (tableau du README, à changer dans un lot « b ») ; les jetons `--track-avance` / `--track-retard` à ajouter à la charte (§ 3.3) ; le montage vidéo avec le rallye (non revu image par image) — README du lot.
  - TCG8 : cinq thèmes sur huit dans les vidéos (20 s au plus), caméra d'affiche plutôt que celle du jeu, passage de nuit sombre (remplacé par le rallye au lot TCG9) — README du lot.
  - TCG6 : ordre et niveaux des cinq robots (0,88 · 0,62 · 0,97 · 0,45 · 0,76) ; essai d'aperçu sans joueurs fictifs (`?robots&salonMinutes=N` tourne sur la démonstration) ; pas de ligne à partager au Live Lobby ; la barre « ‹ DU JOUR » sur le podium (build CrazyGames) — README du lot.
  - PCG2 : seuil de copie 0,8 et ses limites — README du lot.
  - TCG5 : la barre « ‹ DU JOUR » de l'écran et de l'arrivée de la campagne sur CrazyGames ; les textes du menu — README du lot.
  - Daily Track (CrazyGames) : écart vert / rouge (README de TCG0, « Décisions ») ; les fantômes de remplissage du salon sont faits (TCG6 : cinq robots, ordre et niveaux à confirmer) ; le déblocage des voitures est tranché (TCG5).
  - TCG4b : le Diamant devient plus facile (0,83 s sous le pilote en moyenne, au lieu de 8 %) ; les 4 Bronze trop proches de l'Argent sont refaits (TCG9) (les étiquettes qui se chevauchaient : réglé par TCG5).
  - TCG4 : l'ordre des thèmes et les 40 circuits proposés (rejouer quelques circuits, surtout la coupe 8) ; noms des coupes et des circuits (proposés au lot TCG9) ; marge de `track.horsThree` (≈ 0,28 Ko, le client de démonstration est passé à la demande pour tenir) — README du lot.
  - TCG1 : le dosage par défaut des effets (retouche « b ») ; fiche et passation hors des zones de Track (job `zones`) — README du lot.
  - TCG3 : `docs/regles/web/**` refusé par la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) : la fiche de règles est dans `docs/track/` en attendant ; K et B pour « Passer » ; marge de `track.horsThree` à 0,50 Ko — README du lot.

## Jump — jour
- **Fiche** : état de départ `on`, premier jour 2026-10-16 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : JCG9 (plateforme et Jump) — trois étoiles par niveau, et les derniers niveaux repris — 19/12 (`lot-jcg9-etoiles.md`).
- **Passation** : mise à jour le 19/12 (`docs/jump/passation.md`).
- **Où on en est** :
  - Jump (jour ; fiche `on`, premier jour 2026-10-16) ; état d'ensemble : `docs/jump/synthese.md`, lots : `docs/jump/lots/` ; lot 33 (06/11) : incident du niveau du jour, gardé par des garde-fous (`lot-33-incident.md`) ; repris le 20/11 (lot O1) des README de lots et des CLAUDE.md, à compléter par la conversation du jeu.
  - Lots JCG3 et JCG4 (14/12) : sensations (`docs/jump/sensations-lot-jcg3.md`) et tutoriel d'arrivée (`?tutoriel`, ni classé ni envoyé ; « Passer » = K / B / bouton ; lancé seul au build CrazyGames et au premier passage sur Du Jour) : README `lot-jcg3-sensations.md`, `lot-jcg4-tutoriel.md`, règles `tutoriel-lot-jcg4.md`. Lot JCG5 (15/12) : le menu principal de Daily Jump (`?menu` ; toujours au build CrazyGames, jamais en production, page nue hors production ; Campaign grisée « Soon », Daily Challenge, Carnage, Settings, le personnage qui saute ; décor fixe) et la barre blanche du passage d'un morceau retirée : `docs/jump/lots/lot-jcg5-menu.md`, règles `docs/jump/menu-lot-jcg5.md`. ; Lot JCG6 (15/12) : la campagne de Daily Jump — 5 mondes × 8 niveaux figés (`packages/jump-sim/src/campagne-jump.json`), fantômes des médailles = vraies parties (Diamant = preuve de l'auteur, publique par choix), panneau dans le menu (tuile Campaign active ; hors production), progression `jump:campagne` + sauvegarde du compte CrazyGames : `docs/jump/lots/lot-jcg6-campagne.md`, règles `docs/jump/campagne-lot-jcg6.md`. **Lot PJ1 (15/12, plateforme et Jump)** : le classement de chaque niveau (`jumpCampagne.ts`, `jumpCopie.ts`, table `jump_campaign_runs`, anti-copie au seuil 0,9 mesuré, place et « Leaderboard » dans le jeu) : `docs/plateforme/lots/lot-PJ1-classement-campagne-jump.md`, section « Classement des niveaux (PJ1) » des règles. **Lot JCG7 (15/12, plateforme et Jump) : le look de Jumpy** — 6 catégories, 34 objets à gagner + 6 de départ (`look.ts`, une règle pour le serveur et le jeu), écran Look depuis la tuile du menu, déblocage « L'essayer » à l'arrivée, affichage seul ; le serveur garde et vérifie le look (`jumpLook.ts`, table `jump_looks`) : `docs/jump/lots/lot-jcg7-look.md`, règles `docs/jump/look-lot-jcg7.md`.
  - **Lots JC1 et JC2 (16/12) : canons, ennemis, Désert** — JC1 : sim v15, générateur g27 (bascule 18/12, `src/bascules.json`), canons (boulets annoncés 48 pas avant) et patrouilleurs écrasables, 11 morceaux, `?bac=canons` (`canons-et-ennemis-lot-jc1.md`, `lot-jc1-canons-et-ennemis.md`) ; JC2 : sim v16, générateur g28 (bascule 21/12), 6ᵉ thème Désert (sables mouvants, tourbillons, statues à dards, scorpion, 14 morceaux, `?bac=desert`, thème clair, musique « Caravane ») : `desert-lot-jc2.md`, `lot-jc2-desert.md`.
  - **Lot JCG8 (18/12) : la campagne relue, avec le monde du Désert** — 6 mondes, 48 niveaux (Forêt → Glace → Usine → Nuit → Néon → Désert « Mer de Sable »), 16 niveaux remplacés et 8 neufs (canons, patrouilleurs et dangers du Désert entrent, chaque nouveauté dans un niveau doux d'abord), fantômes recalculés, vignettes refaites ; **48 planches de relecture** (`docs/jump/relecture-campagne/`), test « prêt à figer » (`campagnePretAFiger.test.ts`), contour sombre des corps non jaunes sur le Désert ; README `lot-jcg8-relecture.md`, règles `campagne-lot-jcg6.md` (« La relecture… » : **plus aucun remplacement une fois la campagne publiée**).
  - **Lot JCG9 (18/12, plateforme et Jump) : trois étoiles par niveau** — 144 étoiles (3 × 48), sim **v17 pour la campagne seulement** (`STAR_VERSION`, `JUMP_SIM_VERSION_MAX` ; jours et générateur inchangés en v16), étoile = événement de la sim rejoué par le serveur, masque cumulé (`jump_campaign_runs.stars`) ; placées par `campagne:etoiles` (hors CI, preuve du solveur rejouée par `campagnePretAFiger.test.ts`) ; paliers de look 24 à 144 et 4 objets du Désert (44 objets) ; 7 niveaux repris (1-4 remplacé, 5-3, 5-6, 6-2 à 6-5). Règles : `docs/jump/campagne-lot-jcg6.md`, `docs/jump/look-lot-jcg7.md` ; README `docs/jump/lots/lot-jcg9-etoiles.md`.
- **Prochain lot** : PE1 (le look chez les autres : fantômes, carnage) ; **reprendre les sauts à l'aveugle restants du Désert (6-1, 6-5 à 6-8)** et figer la campagne avant sa publication (aucun niveau ne change ensuite).
- **Décisions en attente (Nathan)** : 
  - Lot JCG5 : sur Du Jour hors production, le menu n'ouvre que la page nue (et `?menu`) au lieu d'être le défaut avec `?menu=0` comme Track (pour ne pas réécrire les specs qui ouvrent l'accueil) ; à confirmer. Mesure du premier chargement `jump.jsCss` en production : 390 239 o sur `main`, 390 340 o avec le lot (la colonne « mesuré » de `budgets.md` date d'avant JCG3 : 382 856). Menu à la demande ≈ 7,7 Ko gzip.
  - Lot JCG3 : exclure les morceaux `sensations-*` de la mesure du premier chargement (ligne `jump.sensations` ≈ 8 Ko) ou relever `jump.jsCss` de 402 à 416 Ko (mesuré : 396 151 o, marge 5 849 o) ; valeurs par défaut des effets à confirmer.
  - Lot JCG4 : premier chargement `jump.jsCss` mesuré 398 520 o (marge 3 480 o sur 402 000) ; le morceau du tutoriel est nommé `course-tutoriel` pour sortir de la mesure (préfixe `course-` déjà « à la demande ») — un préfixe `tutoriel-` (et `sensations-`) dans `scripts/budgets.mjs` est à faire par un lot de la plateforme ; le tutoriel au premier passage sur Du Jour remplace l'ouverture automatique de « Comment jouer » pour un joueur neuf.
  - Lot JCG6 : Bronze limité par la loi des essais du bot (132 à 191 % du Diamant) ; noms de la maquette gardés mais pas toujours liés à la mécanique ; mentions légales à compléter si elles doivent décrire `jump:campagne` (zone partagée) ; `jump.jsCss` mesuré 394 253 o (marge 7 747 o) ; `jump.campagne` : mesurée 85 853 o, plafond ajusté à 95 Ko (à confirmer) ; la colonne « mesuré » de `jump.jsCss` dans `budgets.md` (382 856) n'est pas retouchée : la règle de `budgets.test.ts` demanderait un plafond de 414 Ko.
  - Lot PJ1 : le seuil de copie 0,9 vient de bots qui suivent la preuve (pas d'humains) : le recaler sur les `ressemblance` du journal quand il y aura de vraies parties ; la branche du lot n'a pas `plateforme` dans son nom (job `zones`) ; mentions légales FR et EN mises à jour (`jump_campaign_runs`).
  - Lot JCG7 : casquette = finir le 1-1 (pas « finir le tutoriel ») ; palette du Désert provisoire dans le test de contraste ; une partie de campagne jouée sans compte donne un objet hors ligne que le serveur refuse ; ligne de budget `jump.look` (19,1 Ko gzip à la demande) à ajouter par la plateforme.
  - Lot JC1 : **la bascule du 18/12 est à décaler si la mise en production a lieu après le 17/12** ; les tests d'API de la zone partagée corrigés dans le lot (calendrier du code partout, dates de `niveauxFil`) sont à reprendre par la plateforme, et les trois bancs de réponses (`bancJump`, `bancTrack`, `bancTower`) attendent une décision (régénérer ou servir les jours figés) ; `chargement.spec.ts:161` passera avec un premier jour g27 figé ; `CANNON_DAY_PERMILLE` 500 (49 % des jours ont un canon ou un ennemi), `CANNON_SALT` choisi parmi 12, thèmes : les cinq ; avis `npm audit` sur `ws`.
  - Lot JC2 : publier JC1 avant le 18/12 ou avec JC2 (les 18–20/12 restent alors en g26) ; bascule du 21/12 à décaler si la mise en production a lieu après le 20/12.
  - Lot JCG8 : **budget `jump.campagne` relevé de 95 à 121 Ko (mesure 109 229 o), à confirmer** (zone partagée) ; **1-4 reste ✘** (5 sauts à l'aveugle) faute d'un 17ᵉ remplacement (plafond de 16 atteint) ; aucun objet de look pour le monde 6 ; 5-5 a eu ses fantômes recalculés ; le cerne du Désert n'est pas sur les fantômes, la traînée ni l'effet de mort, non vérifié sur téléphone en mouvement ; les temps de recette des places changées sont effacés (`jump_campaign_runs`, à faire sur la recette par un lot de la plateforme si la base y garde des temps).
  - Lot JCG9 : **budget `jump.campagne` : mesure 112 743 o sous le plafond de 121 Ko (aucun relèvement), mais `jump.jsCss` à 412 415 o pour 414 Ko (marge 1,6 Ko)** ; 6-1, 6-5 à 6-8 gardent 1 à 3 sauts à l'aveugle (plafond de 6 niveaux repris atteint) ; sept étoiles sans partie « seule » finie (liste fermée du test) ; les parties classées avant le lot comptent 0 étoile ; compteur d'étoiles à valider sur téléphone.
  - à compléter par la conversation du jeu (les décisions du § 6 du lot 33 n'ont pas été reprises ici : à relire).

## Tower — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : TW-S (Tower) — Un jour figé de Tower garde ses seuils — 14/12 (`lot-TW-S-seuils-figes.md`).
- **Passation** : mise à jour le 14/12 (`docs/tower/passation.md`).
- **Où on en est** :
  - Tower (arcade, `off`) ; dernier README de lot : TW-S (14/12), les seuils d'un jour figé : `seuilsDuJour`, serveur, jeu et empreinte (`docs/tower/lots/lot-TW-S-seuils-figes.md`) ; avant : T9 (02/11), les visuels.
  - Non vérifié à T9 : un vrai téléphone, iPhone, Firefox et WebKit, les six effets en partie réelle de bout en bout.
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (T9 note qu'une ligne de budget `tower.decors` / `tower.habits` est un lot de plateforme).
- **Décisions en attente (Nathan)** : 
  - Nathan (T9) : les textes anglais des tampons (IVY!, BOLTED!, MINI!, GIANT…, GUST…, SLIPPERY…).
  - Nathan (T9) : les fissures de la géante restent-elles sur la pièce écrasée, ou 3 s suffisent ?
  - Nathan (T9) : des habits plus gros que la pièce (décors à 20 px par mètre plus calmes que la planche) ?
  - Nathan (T9) : valider les nouveaux ciels du canyon et de la jungle (contraste).

## Cibles — jour
- **Fiche** : état de départ `off`, premier jour 2026-11-02, jeu témoin (jamais en production) ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : aucun README de lot.
- **Passation** : aucune (`docs/cibles/passation.md`) — jeu témoin, pas de conversation d'orchestration.

## Blocks — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : B8c — Blocks : un tirage adapté à la grille, des médailles à la mesure d'un joueur — 08/11 (`lot-B8c-tirage-adapte.md`).
- **Passation** : mise à jour le 20/11 (`docs/blocks/passation.md`).
- **Où on en est** :
  - Blocks (arcade, `off`, branché par le kit) ; dernier README de lot : B8c (08/11), tirage v6, règles v3, bot v5 : chaque série est tirée selon la grille, médailles recalibrées (`docs/blocks/lots/lot-B8c-tirage-adapte.md`).
  - Vérifié au dernier lot : tests unitaires, typecheck, e2e Chromium (87 tests). Non vérifié : un vrai téléphone, Firefox et WebKit.
  - La publication (`off` → `preview` → `on`) est faite par Nathan dans `/admin/` ; l'état réel n'est pas dans le dépôt.
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (le README de B8c n'annonce pas de suite).
- **Décisions en attente (Nathan)** : 
  - Nathan : juger le ressenti du jeu avec le tirage adapté (B8c : non vérifié, « Nathan »).

## Rush — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : BR-A2 — Rush : le niveau, la lumière et l'ambiance — 09/11 (`lot-BR-A2-monde.md`).
- **Passation** : mise à jour le 20/11 (`docs/rush/passation.md`).
- **Où on en est** :
  - Rush (arcade, `off`, branché par le kit) ; dernier README de lot : BR-A2 (09/11), le niveau, la lumière et l'ambiance (archipel, sol calculé, fabrique de décor, ambiance par thème, HUD).
  - Le README de BR-A2 parle d'un lot BR-A1 qui recolorera le golem ; aucun README BR-A1 n'est au dépôt.
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (le README de BR-A2 cite BR-A1, le golem recoloré, sans le dater).
- **Décisions en attente (Nathan)** : 
  - Nathan (BR-A2 § 7) : le sable de la prairie, pâle ou réchauffé à la cible quand le golem sera recoloré ?
  - Nathan (BR-A2 § 7) : l'entrée de l'arène, un portique plus bas ou des piliers seuls (le linteau cache un peu l'arène de loin) ?
  - Nathan (BR-A2 § 7) : les rais de lumière (25 % en prairie, 15 % en carrière, 90 % dans le sous-bois), bon ?
  - Nathan (BR-A2 § 7) : la basse qualité sans vent (le contour par coque ne suit pas le balancement), voulu ?

## Vertige — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : V3 — « Vertige » : le niveau du jour, le robot et les médailles — 13/11 (`lot-V3-niveau-du-jour.md`).
- **Passation** : mise à jour le 20/11 (`docs/vertige/passation.md`).
- **Où on en est** :
  - Vertige (arcade, `off`, branché par le kit) ; dernier README de lot : V3 (13/11), le niveau du jour (6 à 8 modules, robot de 28 à 38 s), le robot et les médailles.
  - V3 a rendu ses médailles au smoke de la recette (sortie de zone accordée par Nathan : `apps/api/scripts/smokeRead.ts`, `apps/api/test/smokeLecture.test.ts`).
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (le README de V3 n'annonce pas de suite).
- **Décisions en attente (Nathan)** : 
  - Nathan : passer Vertige en `preview` sur la recette pour le scénario 2 de V3 (un clic dans `/admin/` ; l'identité provisoire de V1b le permet).
  - Nathan : calibrer le barème des médailles (`config/jeux/vertige.json`, `medailles.bareme`) avec ses temps ; les jours déjà figés gardent leurs seuils.

## Gravity — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : GR7 — Gravity : plus vite, plus varié, de nouveaux dangers (scies, sols fragiles, lasers) — 18/11 (`lot-GR7-dangers-et-difficulte.md`).
- **Passation** : mise à jour le 20/11 (`docs/gravity/passation.md`).
- **Où on en est** :
  - Gravity (arcade, `off`, branché par le kit) ; dernier README de lot : GR7 (18/11), vitesse relevée, générateur 5, simulation 4, robot 4, trois dangers (scies, sols fragiles, lasers), 48 motifs.
  - Aucun jour n'est figé (le jeu est `off`).
  - Non vérifié à GR7 : le son à l'oreille, un vrai téléphone, Firefox et WebKit, la longueur du préavis de la Nuit à l'œil.
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (le README de GR7 n'annonce pas de suite).
- **Décisions en attente (Nathan)** : 
  - Nathan : relever le plafond `gravity.demande` de 203 à 230 Ko (proposé par GR7, noté « à confirmer » dans `docs/plateforme/budgets.md` ; sans cela le job « Budgets » reste rouge).
  - Plateforme : `scripts/unit-durees.json` n'a pas de ligne pour les trois nouveaux fichiers de tests de `gravity-sim` (GR7, 5 s par défaut).

## Pinball — arcade
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : PBR1 — Pinball : un robot des médailles 4,5 fois plus rapide — 18/11 (`lot-PBR1-robot-rapide.md`).
- **Passation** : mise à jour le 20/11 (`docs/pinball/passation.md`).
- **Où on en est** :
  - Pinball (arcade, `off`, branché par le kit) ; dernier README de lot : PBR1 (18/11), un robot des médailles 4,5 fois plus rapide (2,4 à 2,8 s sur ordinateur, ≈ 10,6 s avec un processeur ralenti ×4), scores identiques.
  - `PINBALL_SIM_VERSION` inchangée ; `PINBALL_BOT_VERSION` n'a pas monté (résultats identiques).
  - Non vérifié : la vitesse sur un vrai téléphone ; l'aperçu `/pinball/?robot` n'a pas été regardé par un humain.
  - Repris le 20/11 (lot O1) des README de lots et des CLAUDE.md ; à compléter par la conversation du jeu.
- **Prochain lot** : à compléter par la conversation du jeu (le README de PBR1 n'annonce pas de suite).
- **Décisions en attente (Nathan)** : 
  - Nathan : monter ou non `PINBALL_BOT_VERSION` (PBR1 : non, pour ne pas changer l'empreinte des jours protégés ; une ligne à changer pour garder la trace).
  - Nathan : si 3,3 s d'attente reste trop, passer les tranches du calcul du navigateur de 4 ms à 8 ms toutes les 16 ms (divise l'attente par deux ; hors périmètre de PBR1, non fait).

## Pile poil — party
- **Fiche** : état de départ `off`, premier jour 2026-11-02 ; identité complète. Production et recette : `/admin/` › Jeux.
- **Dernier lot** : PA2 — « Pile poil », le premier jeu Party (pilote du moule) — 22/11 (`lot-PA2-pile-poil.md`).
- **Passation** : mise à jour le 22/11 (`docs/pilepoil/passation.md`).
- **Où on en est** :
  - Lot PA2 : le jeu de la maquette, jouable et rejoué par le serveur (rejeu ≈ 0,08 ms, rediffusion de 34 caractères) ; `off`.
  - Scène Canvas 2D, HUD en surimpression, sons de synthèse, vibration, `?debug&tune` avec export JSON.
  - Étiquette rose `#F6B3A4` / coque `#B8473A`, illustration (`apps/pilepoil/public/illustration.svg`) ; CI rouge sur trois points de plateforme (README du lot PA2).
  - Réplique et « Comment jouer » encore préfixés « À remplacer » : attendent les mentions légales.
- **Prochain lot** : Plateforme : mentions `pilepoil:*`, exemption Party du test d'identité ; puis réglages de Nathan (export `?debug&tune`).
- **Décisions en attente (Nathan)** : 
  - Nathan : les réglages (`?debug&tune`), `attenteMax` (15 s), Entrée partagée avec « Recommencer ».
  - Plateforme : les manques du moule listés dans `docs/pilepoil/lots/lot-PA2-pile-poil.md`.
