# Passation — Plateforme

> À coller dans une nouvelle conversation d'orchestration de la plateforme, avec `CLAUDE.md` (règles communes) et `docs/plateforme/synthese.md` (état d'ensemble). Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Plateforme (portail, serveur `apps/api`, socle, kit, recette, production) ; dernier README de lot : CG0 (04/12) : le mode CrazyGames du serveur (service `daily-games-api`, jeton RS256 du SDK), son déploiement (`deploy-api-crazygames.yml`), les coûts, la mise en place, et le **build du zip de Daily Jump** (`npm run crazygames -- jump`, adaptateur du SDK `@cdj/kit/crazygames`, test « aucune trace », job de CI « CrazyGames » : `docs/regles/racine/crazygames.md`).
- L'état d'ensemble est dans `docs/plateforme/synthese.md` et `docs/orchestration.md` ; les jeux ont chacun leur passation (`docs/<jeu>/passation.md`) et `docs/tableau.md` les rassemble.

## Prochain lot
Nathan crée les ressources de `docs/crazygames/mise-en-place.md` et essaie le zip de la PR dans l'outil de test de CrazyGames ; ensuite, les publicités, ou un autre jeu sur CrazyGames (une ligne de `CRAZYGAMES_JEUX`, une configuration `vite.crazygames.config.ts`).

## Décisions en attente
- Nathan : créer les bases Turso, secrets et variables CrazyGames (`docs/crazygames/mise-en-place.md`, étapes 0 à 3, dont `CG_API_URL`), régler l'alerte du quota Turso commun (`couts.md` § 15) ; trancher le job `api-image` rouge aussi sur `main` (README du lot CG0).
- Nathan : relever le plafond `portail.classement` de 57 à 60 Ko (proposé par U6, marge de 711 o ; `docs/plateforme/budgets.md` n'est pas modifié).
- Plateforme (U6) : porter les seuils des médailles sur un jour passé est un petit lot serveur, si Nathan veut les seuils partout.
