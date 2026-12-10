# Lot PCG1 (plateforme) — Track sur le service CrazyGames, et le budget du bord de route

## Ce qui est livré
- **`CRAZYGAMES_JEUX` accepte `track=<identifiant>`** : le service CrazyGames (`daily-games-api`) sert alors le **Daily Challenge** de Track — circuit du jour (`GET /api/day/<date>`), envoi rejoué par le serveur (`POST /api/submit`), classement du jour et des jours passés (`/leaderboard`), fantômes du classement (`/ghost`, `/run/<ref>`).
- Règles de Jump : joueur = empreinte du `userId` CrazyGames, pseudo du compte ; un invité lit, n'écrit pas (`401 cg_token_invalid`) ; un jeton de Jump est refusé sur Track et l'inverse (`403 cg_wrong_game`).
- **Tout le reste de Track répond 404** (Salon, Garage, planning, administration, `/api/me`), **avant** la lecture du jeton ; la tâche périodique du Salon ne tourne pas sur ce service.
- **La ligne de budget `track.bord`** (famille `demande`, plafond 5 Ko, mesure 3 995 o, morceau `bordJeu-`) : `docs/plateforme/budgets.md`, `ENTREES_TRACK_A_LA_DEMANDE` et `CLES_MESUREES` de `scripts/budgets.mjs`, `budget.lignes` de `config/jeux/track.json` (exigé par `budgets.test.ts`) et la projection `config/jeux/projections/ci.json` (`npm run fiches`).

## Le choix du chemin
**Les routes historiques**, pas d'alias `/api/track/…` : le jeu les appelle déjà, aucune route en double, aucun changement de `cdj.ts`. Comme Track est sous `/api`, une liste (`ROUTES_CRAZYGAMES`, `apps/api/src/crazygames.ts`) dit ce qui est servi. Raison écrite dans `docs/regles/racine/crazygames.md` (« Track sur le service »).
- **`apps/api/src/cdj.ts` (zone de Track) : non modifié.** TCG3 peut tourner sans conflit.
- Un jeu se nomme par son **site** dans `CRAZYGAMES_JEUX` (`track`, `jump`) ; `cdj=…` est refusé au démarrage.
- En mode CrazyGames, l'ancien `?player=` de Track (lot 32) est retiré de l'adresse comme `X-Player-Id` (sinon une lecture pouvait dire « je suis X » par l'adresse).

## Fichiers
- `apps/api/src/crazygames.ts` (liste des routes, noms par site, `cheminServi`, `tacheServie`, `?player=` retiré), `api.ts` (trois lignes : filtre des chemins, adresse rendue par `entrer`, tâche périodique), `config.ts` (commentaire).
- Tests : `apps/api/test/crazygamesTrack.test.ts` (neuf), `crazygamesAide.ts` (jetons de test, repris de `crazygames.test.ts`).

## Vérifié
- `crazygamesTrack.test.ts` + `crazygames.test.ts` : 23 tests verts en SQLite **et** libSQL — envoi rejoué et classé ; invité qui lit (circuit, classement, fantômes) et refusé à l'écriture, `X-Player-Id` et `?player=` sans effet ; classement d'un jour passé ; jeton de Jump refusé sur Track (et l'inverse) ; Salon, Garage, planning, administration, profil, portail à 404 avec et sans jeton ; aucun circuit du Salon préparé ; sans la variable, Track inchangé (envoi par `X-Player-Id`, planning, Garage, pas de `/api/cg/session`).
- Bancs de Track et de Jump (`bancTrack`, `bancJump`), `codesErreur.test.ts`, `budgets.test.ts`, `npm run typecheck` : verts en local.
- CI, premier passage : `unit (3/4)` rouge sur `api.test.ts` › « rejouer une course coûte quelques dizaines de millisecondes » (157 ms mesurés pour un seuil de 150 ms) ; test de durée du serveur de Du Jour, dont le chemin ne change pas ici (vert en local) : relancé une fois par le commit de ce README.
- Mesure du morceau `bordJeu-` sur la construction des e2e (`VITE_LANCEMENT_PREMIER_JOUR=2026-10-13`) : 3 995 o, comme TCG2.

## Pour Nathan : régler `CRAZYGAMES_JEUX`
Quand Daily Track a son identifiant sur CrazyGames (le `gameId` du jeton, comme Jump : `docs/crazygames/mise-en-place.md`, étape 0) :
1. **Recette d'abord** : variable GitHub (dépôt › Settings › Variables) `CG_RECETTE_JEUX` = `jump=197978,track=<gameId de Track>` ; elle part à la fusion suivante dans `main` (`recette.yml` → `deploy-api-crazygames.yml`, service `daily-games-api-recette`).
2. Puis la production : `CG_JEUX` = `jump=197978,track=<gameId de Track>` ; elle part au prochain « Mettre en production » (service `daily-games-api`).
Sans `track=…`, le service reste celui de Jump seul.

## Pas fait (hors périmètre)
Build CrazyGames de Track (zip, SDK), campagne, Garage et Salon sur ce service.

## Pour les joueurs
rien
