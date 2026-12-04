# Passation — Plateforme

> À coller dans une nouvelle conversation d'orchestration de la plateforme, avec `CLAUDE.md` (règles communes) et `docs/plateforme/synthese.md` (état d'ensemble). Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Plateforme (portail, serveur `apps/api`, socle, kit, recette, production) ; dernier README de lot : CG0 (04/12), partie 1 : le mode CrazyGames du serveur (service `daily-games-api`, jeton RS256 du SDK), le déploiement (`deploy-api-crazygames.yml`), les coûts et la mise en place.
- La partie 2 de CG0 (le zip `crazygames/daily-jump.zip`, l'adaptateur du SDK, le test « aucune trace ») n'est pas commencée : `docs/crazygames/partie-2-a-faire.md`.
- L'état d'ensemble est dans `docs/plateforme/synthese.md` et `docs/orchestration.md` ; les jeux ont chacun leur passation (`docs/<jeu>/passation.md`) et `docs/tableau.md` les rassemble.

## Prochain lot
CG0 partie 2 (le build `crazygames` de Daily Jump : zip sans trace de Du Jour, SDK v3, comptes en jeu, confidentialité, CI) ; avant : Nathan crée les ressources de `docs/crazygames/mise-en-place.md`.

## Décisions en attente
- Nathan : créer les bases Turso, secrets et variables CrazyGames (`docs/crazygames/mise-en-place.md`, étapes 0 à 3), régler l'alerte du quota Turso commun (`couts.md` § 15).
- Nathan : relever le plafond `portail.classement` de 57 à 60 Ko (proposé par U6, marge de 711 o ; `docs/plateforme/budgets.md` n'est pas modifié).
- Plateforme (U6) : porter les seuils des médailles sur un jour passé est un petit lot serveur, si Nathan veut les seuils partout.
