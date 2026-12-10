# Passation — Plateforme

> À coller dans une nouvelle conversation d'orchestration de la plateforme, avec `CLAUDE.md` (règles communes) et `docs/plateforme/synthese.md` (état d'ensemble). Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Plateforme (portail, serveur `apps/api`, socle, kit, recette, production) ; dernier README de lot : PCG1 (10/12) : Track sur le service CrazyGames (`CRAZYGAMES_JEUX=…,track=<gameId>` : le Daily Challenge par les routes historiques, liste `ROUTES_CRAZYGAMES`, le reste de Track en 404) et la ligne de budget `track.bord` ; avant : CG1b (05/12) : « Daily Jump » écrit dans le jeu du build CrazyGames (titre de l'accueil en deux lignes, nom du jeu par les catalogues, règle du formulaire : `docs/regles/racine/crazygames.md`) ; avant : CG2 (05/12) : les deux vidéos d'aperçu de Daily Jump pour CrazyGames (`npm run crazygames:video -- jump`, workflow « Vidéos CrazyGames », montage `crazygames/jump/video/montage.json`) ; avant : CG1 (05/12) : la musique de Jump dans le build CrazyGames, `muteAudio` et `happytime`, le workflow « Zip CrazyGames » (jeu de production, fichiers à téléverser) ; avant : CG0 (04/12) : le mode CrazyGames du serveur (service `daily-games-api`, jeton RS256 du SDK), son déploiement (`deploy-api-crazygames.yml`), les coûts, la mise en place, et le **build du zip de Daily Jump** (`npm run crazygames -- jump`, adaptateur du SDK `@cdj/kit/crazygames`, test « aucune trace », job de CI « CrazyGames » : `docs/regles/racine/crazygames.md`).
- L'état d'ensemble est dans `docs/plateforme/synthese.md` et `docs/orchestration.md` ; les jeux ont chacun leur passation (`docs/<jeu>/passation.md`) et `docs/tableau.md` les rassemble.

## Prochain lot
Nathan dépose les trois couvertures dans `crazygames/jump/couvertures/` (`paysage.*`, `portrait.*`), lance « Vidéos CrazyGames » et téléverse les deux MP4 ; il finit `docs/crazygames/mise-en-place.md` (étape 6 : « Mettre en production » puis le workflow « Zip CrazyGames » avec l'adresse de production, et téléverse les fichiers sur CrazyGames) ; ensuite, les publicités, ou un autre jeu sur CrazyGames (une ligne de `CRAZYGAMES_JEUX`, une configuration `vite.crazygames.config.ts`).

## Décisions en attente
- Nathan (PCG1) : quand Daily Track a son `gameId` sur CrazyGames, ajouter `track=<gameId>` à `CG_RECETTE_JEUX` (recette), puis à `CG_JEUX` (production) — README du lot.
- Nathan (CG1b) : relancer « Zip CrazyGames » (cible `production`) et téléverser les fichiers de l'artefact `daily-jump-fichiers` à la place des précédents (relecture en cours chez CrazyGames).
- Nathan (CG2) : verser les couvertures (non reçues par le lot : la vidéo commence sur une couverture provisoire), regarder les vidéos et garder ou changer les passages (`montage.json`).
- Nathan : régler l'alerte du quota Turso commun (`couts.md` § 15) ; surveiller le job `api-image` (instable, rouge aussi sur `main` avant CG0) ; passer du lancement Basic à Full quand il le décide (le panneau « Full requirements » de la Preview dit ce qui manque).
- Nathan : relever le plafond `portail.classement` de 57 à 60 Ko (proposé par U6, marge de 711 o ; `docs/plateforme/budgets.md` n'est pas modifié).
- Plateforme (U6) : porter les seuils des médailles sur un jour passé est un petit lot serveur, si Nathan veut les seuils partout.
