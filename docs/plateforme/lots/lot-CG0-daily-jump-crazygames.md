# Lot CG0 — Daily Jump sur CrazyGames, lancement d'essai

**État : parties 1 (serveur) et 2 (zip) faites.** Pas à pas de Nathan : `docs/crazygames/mise-en-place.md` ; règles (isolation, service, build, « aucune trace », ce qu'un jeu doit faire) : `docs/regles/racine/crazygames.md`.
Documentation CrazyGames lue (docs.crazygames.com) : exigences techniques et de gameplay, comptes, SDK HTML5 v3.

## Ce qui est fait
- **Serveur** : mode CrazyGames (`apps/api/src/crazygames.ts`, `CRAZYGAMES_JEUX=jump=<gameId>`), jeton du SDK vérifié en RS256 (JWKS), joueur = empreinte du `userId` (aucune table de plus), tout le reste en 404 ; service Cloud Run à part (`daily-games-api`, 3 instances, même image), `deploy-api-crazygames.yml` (sans ses variables : il saute) ; coûts `couts.md` § 15 (≈ 10 400 joueurs/jour avant le plafond d'écritures Turso, quota commun : alerte à régler).
- **Zip** : `npm run crazygames -- jump --api <service>` → `crazygames/daily-jump.zip` (0,53 Mo, 89 fichiers, chemins relatifs) ; configuration **à part** (`apps/jump/vite.crazygames.config.ts`, `apps/jump/crazygames/`), adaptateur du SDK v3 réutilisable (`packages/kit/src/crazygames/`).
- **Dans le jeu** : « Daily Jump » ; invité = « Sign in to join the leaderboard » (`showAuthPrompt`), connecté = pseudo CrazyGames et classement (jeton en `Authorization: Bearer`) ; langue et appareil lus du SDK ; `loadingStart/Stop`, `gameplayStart/Stop` seulement en partie ; son repris au premier geste ; écran « Privacy » dans le jeu + mention au premier lancement ; ni lien vers le site, ni Discord, ni Ko-fi, ni mentions légales.
- **Tests** : `apps/jump/test/crazygamesAucuneTrace.test.ts` (lit le zip : aucune trace, < 20 Mo, niveaux sans preuve), `packages/kit/test/crazygames.test.ts` (adaptateur), `apps/jump/crazygames/e2e/` (4 parcours : invité → connecté → classé, annonces `gameplay*`, langue et appareil, confidentialité), `apps/api/test/crazygames.test.ts` (15). Job de CI **« CrazyGames »** : zip gardé en artefact `daily-jump-zip`.
- **Le jeu de Du Jour ne grossit pas** : les 3 024 fichiers de tous les `dist` sont identiques à l'octet avec et sans les fichiers du lot (seul `packages/kit/dist/tsconfig.tsbuildinfo` diffère, ce n'est pas un livrable) ; aucun fichier de jeu ni `vite.config.ts` modifié.

## Vérifié / non vérifié
- Vérifié : tests ci-dessus, `npm run verifier`, contrôles des workflows, `npm run consignes`.
- **Non vérifié** : le déploiement réel (aucune ressource créée par un agent) ; le vrai JWKS de CrazyGames (réseau de la session) ; **le vrai SDK dans l'outil de test de CrazyGames** (SDK factice seulement : c'est le scénario de Nathan ci-dessous) ; les 15 s de repli du chargement et le plein écran du portail.
- **Rouge hors de ce lot, à trancher par Nathan** : le job `api-image` (smoke « DailyJump : un lot de vies accepté… 0 acceptée sur 1 ») échoue aussi sur `main` depuis le 30/11 et se reproduit sans ce lot ; non corrigé (règle d'arrêt) ; piste : `apps/api/scripts/smoke.ts` l. 285.
- Les `CLAUDE.md` d'une session Track étaient à 30 jetons du plafond : deux commandes de la racine déplacées mot pour mot (`docs/regles/deplacements.md`).

## Pour les joueurs
rien

## Scénario pour Nathan (2 clics)
1. PR → run de CI → *Artifacts* → **`daily-jump-zip`** → décompresse `daily-jump.zip` → téléverse-le dans l'outil de test du portail développeur CrazyGames.
2. En invité : joue → « Sign in to join the leaderboard » ; connecte-toi, finis le niveau : **ton pseudo CrazyGames est au classement** (il faut `CG_API_URL` et le service de recette : `mise-en-place.md`).

## Décisions pour Nathan
- Alerte et seuil du quota Turso commun (`couts.md` § 15) ; CORS `*` du service (l'identité est le jeton) ; publicités : hors lot.
