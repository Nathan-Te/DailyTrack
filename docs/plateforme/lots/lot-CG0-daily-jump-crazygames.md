# Lot CG0 — Daily Jump sur CrazyGames, lancement d'essai (partie 1 : le serveur)

**État : partie 1 faite, partie 2 (le zip) non commencée** — arrêt propre prévu par l'énoncé. Pas à pas de Nathan : `docs/crazygames/mise-en-place.md` ; reste à faire : `docs/crazygames/partie-2-a-faire.md` ; règles : `docs/regles/racine/crazygames.md`.
Documentation CrazyGames lue (docs.crazygames.com) : exigences techniques, exigences de gameplay, intégration des comptes, SDK HTML5 v3 (module utilisateur).

## Ce qui est fait
- **Mode CrazyGames du serveur** (`apps/api/src/crazygames.ts`, `CRAZYGAMES_JEUX=jump=<gameId>`) : seules les routes du jeu (niveau du jour, envoi, classement, rediffusion, profil) et `POST /api/cg/session` ; **tout le reste 404** (portail, amis, groupes, retours, avatars, nouveautés, admin, identité d'appareil, autres jeux).
- **Identité** : jeton du SDK (`getUserToken`, clé `IN_GAME_AUTH`) vérifié en **RS256** avec le JWKS de CrazyGames (gardé 6 h, relu une fois si la clé change, au plus 1 fois/min), expiration et `gameId` contrôlés ; joueur = empreinte du `userId` (**aucune table de plus**, rien à ajouter à la remise à zéro ni à l'effacement) ; pseudo relu à chaque session, photo jamais stockée ; sans jeton valide, envoi refusé (`cg_token_invalid`, `cg_wrong_game` : liste des codes et catalogues à jour).
- **Pourquoi un service à part** (`daily-games-api`, même image que `cdj-api`) : son plafond de **3 instances** protège Du Jour d'un pic CrazyGames (et inversement : les instances sont comptées par service) ; sa base et ses secrets sont les siens. Déploiement : `deploy-api-crazygames.yml`, appelé par `recette.yml` (fusion dans main) et par « Mettre en production » (`serveur-crazygames`, mêmes jours figés) ; **sans ses variables, il saute** et le dit.
- **Coûts** (`couts.md` § 15) : un joueur = 13 requêtes, 1 292 lignes lues, 32 écrites ; ≈ 10 400 joueurs/jour avant le plafond d'écritures du quota Turso, **commun à l'organisation** : alerte à régler par Nathan.
- 15 tests (`apps/api/test/crazygames.test.ts`), dont l'isolation et les 404.

## Vérifié / non vérifié
- Vérifié : tests unitaires du mode (clés de test, jamais le vrai JWKS), `npm run verifier`, contrôles des workflows (`securite-workflows`, tests de workflows).
- **Non vérifié** : le déploiement réel (aucune ressource créée par un agent : le workflow n'a jamais tourné contre Google Cloud) ; la vérification contre le vrai JWKS de CrazyGames (le réseau de la session ne le permet pas, clé lue dans la documentation) ; **rien de la partie 2** : pas de zip, pas d'adaptateur du SDK, pas de test « aucune trace », pas de preuve que le jeu de Du Jour ne grossit pas (il n'a pas été touché).

- **Rouge hors de ce lot, à trancher par Nathan** : le job `api-image` (étape « Recette — l'image démarre… », essai de bout en bout `smoke` : « DailyJump : un lot de vies accepté… 0 acceptée(s) sur 1 ») échoue **aussi sur `main`** (runs 46430020431 du 30/11 à 47265087949 du 04/12, même commit `2d03faa`) et se reproduit en local sans ce lot (chemin de Du Jour inchangé : `git diff` de `api.ts`). Non corrigé (règle d'arrêt : un échec d'une zone non touchée) ; piste : le niveau du jour n'a peut-être aucune mort dans `demoAttempts` (`apps/api/scripts/smoke.ts` l. 285).
- Les CLAUDE.md d'une session Track étaient à 30 jetons du plafond (le job « Kit de bout en bout », qui copie le dépôt, a échoué à 54 064) : deux commandes de la racine (mise en ligne, scénario du lot 21) sont déplacées mot pour mot dans `docs/regles/racine/commandes-mise-en-ligne-et-scenario.md` (`docs/regles/deplacements.md`).

## Décisions pour Nathan
- Le service partage l'organisation Turso (comme demandé) : décider de l'alerte et du seuil de bascule (`couts.md` § 15).
- CORS `*` pour le service (l'identité est le jeton, aucun cookie) ; la photo n'est pas stockée (relue du jeton à chaque session).
- Créer ressources et variables (`mise-en-place.md`, étapes 0 à 3) ; la partie 2 est un lot à part.
