# Mettre en place Daily Jump sur CrazyGames (lot CG0)

Guide pas à pas pour Nathan, **à faire une fois**, environ **40 minutes**. **État du lot** : tout est prêt côté dépôt : le serveur (étapes 0 à 4) et le zip (`npm run crazygames -- jump`, étapes 5 et 6 ; règles : `docs/regles/racine/crazygames.md`). Il suit `docs/plateforme/recette.md` (même projet Google Cloud, même organisation Turso, mêmes comptes de déploiement) : **un agent ne crée ni service, ni base, ni secret**, c'est ce guide qui dit quoi créer. Tant que rien n'est fait, les workflows `deploy-api-crazygames.yml` (appelés par `recette.yml` et par « Mettre en production ») **ne font rien et le disent dans leur résumé** : Du Jour n'est pas touché.

**Ce que ça crée** : deux services Cloud Run (`daily-games-api-recette`, `daily-games-api`), la même image que `cdj-api`, chacun avec **sa base Turso** et **ses secrets** ; le mode CrazyGames s'active par la variable `CRAZYGAMES_JEUX` (`jump=<identifiant du jeu>`) et ne sert que les routes d'un jeu : classement, niveau du jour, rediffusion, profil du jeu (le reste répond 404). Pourquoi un service à part, et ce que ça coûte : `docs/plateforme/couts.md` § 15 (plafond de 3 instances, quota Turso **commun** à l'organisation). Règles du mode : `docs/regles/racine/crazygames.md`.

## Étape 0 — Le jeu sur le portail CrazyGames (10 min)

1. Portail développeur CrazyGames → **Add a game** → nom **Daily Jump** (série « Daily … » : aucun lien avec Du Jour, rien à y dire de plus).
2. Note l'**identifiant du jeu** (`gameId`, visible dans l'adresse du jeu sur le portail) : le serveur refuse tout jeton dont le `gameId` n'est pas celui-ci. C'est la valeur de **`CG_JEUX`** : `jump=<gameId>`. **Celui de Daily Jump : `197978`** (lu dans le jeton du SDK en Preview, le 05/12/2026 : `CG_JEUX` = `jump=197978`). Pour le retrouver : dans la Preview, connecté, console du navigateur, contexte de l'iframe du jeu : `CrazyGames.SDK.user.getUserToken({signingKeyType:"IN_GAME_AUTH"}).then(t=>console.log(JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).gameId))`. Ne pas confondre avec l'identifiant long (UUID) de l'adresse de la Preview.
3. Rien d'autre ici avant l'étape 5 : le zip (`npm run crazygames -- jump`, artefact `daily-jump.zip` de la PR) se téléverse dans l'outil de test du portail.

## Étape 1 — Deux bases Turso, dans la même organisation (5 min)

Console Turso → **Create database**, même emplacement que `dailytrack` :
- **`daily-games`** (production : son nom **ne doit pas** contenir `recette`) ;
- **`daily-games-recette`** (son nom **doit** contenir `recette` : le serveur refuse de démarrer sinon).

Pour chacune : copie l'**URL** telle quelle (`libsql://…turso.io`) et **Generate token** (Read & Write, sans expiration ; il commence par `eyJ`, il ne s'affiche qu'une fois). **Un jeton par base, jamais celui de Du Jour.** Le workflow s'arrête si l'URL est celle d'une base de Du Jour.
> ⚠ Même organisation = **quota commun** (500 M lignes lues, 10 M écrites par mois, toutes bases : `couts.md` § 10 et § 15). Pour les séparer plus tard : une autre organisation, puis changer `CG_TURSO_DATABASE_URL` et le secret — rien d'autre.

## Étape 2 — Comptes d'exécution, secrets, droits (10 min, Cloud Shell)

```bash
PROJECT_ID=dailytrack-511513
REGION=europe-west1
gcloud config set project $PROJECT_ID
DEPLOY_SA=cdj-deploy@$PROJECT_ID.iam.gserviceaccount.com
PROD_SA=daily-games-runtime@$PROJECT_ID.iam.gserviceaccount.com
RECETTE_SA=daily-games-recette-runtime@$PROJECT_ID.iam.gserviceaccount.com

# Un compte d'exécution par service : il ne lit que ses deux secrets ; le compte de déploiement peut « agir comme » lui.
for sa in daily-games-runtime daily-games-recette-runtime; do
  gcloud iam service-accounts create $sa --display-name="API Daily Games ($sa)"
  gcloud iam service-accounts add-iam-policy-binding $sa@$PROJECT_ID.iam.gserviceaccount.com --member=serviceAccount:$DEPLOY_SA --role=roles/iam.serviceAccountUser
done

# Les secrets : le jeton de chaque base (étape 1), entre les guillemets, sans espace autour ; un sel de limiteur de débit différent par service.
printf '%s' 'COLLE-ICI-LE-JETON-DE-daily-games' | gcloud secrets create daily-games-turso-token --data-file=-
printf '%s' 'COLLE-ICI-LE-JETON-DE-daily-games-recette' | gcloud secrets create daily-games-recette-turso-token --data-file=-
openssl rand -hex 24 | tr -d '\n' | gcloud secrets create daily-games-rate-salt --data-file=-
openssl rand -hex 24 | tr -d '\n' | gcloud secrets create daily-games-recette-rate-salt --data-file=-
for s in daily-games-turso-token daily-games-rate-salt; do gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$PROD_SA --role=roles/secretmanager.secretAccessor; done
for s in daily-games-recette-turso-token daily-games-recette-rate-salt; do gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$RECETTE_SA --role=roles/secretmanager.secretAccessor; done
```

- **Tu dois voir** deux `Created service account`, quatre `Created secret`, quatre `Updated IAM policy`. Pas de `ADMIN_TOKEN` : le mode CrazyGames n'a ni administration ni identité d'appareil.
- Le dépôt d'images (`cdj`, `cdj-recette`) et la fédération d'identité sont ceux de Du Jour : rien à créer. Le service Cloud Run se crée **au premier déploiement**. Les droits du compte de déploiement (`roles/run.admin`, `roles/artifactregistry.writer` sur le projet) sont déjà là (`recette.md`, étape 3).

## Étape 3 — Les variables GitHub (3 min)

Dépôt → **Settings** → **Secrets and variables** → **Actions** → **Variables** :

| Nom | Valeur | Obligatoire |
|---|---|---|
| `CG_JEUX` | `jump=197978` (étape 0) | oui |
| `CG_TURSO_DATABASE_URL` | l'URL de `daily-games` | oui (production) |
| `CG_RECETTE_TURSO_DATABASE_URL` | l'URL de `daily-games-recette` | oui (recette) |
| `CG_GCP_SERVICE` · `CG_RECETTE_GCP_SERVICE` | `daily-games-api` · `daily-games-api-recette` | non (défauts) |
| `CG_GCP_RUNTIME_SA` · `CG_RECETTE_GCP_RUNTIME_SA` | les comptes de l'étape 2 | non (défauts) |
| `CG_RECETTE_JEUX` | inutile tant que la recette et la production essaient le même jeu : sans elle, la recette prend `CG_JEUX` (`jump=197978`) | non (défaut : `CG_JEUX`) |
| `CG_API_URL` | l'**adresse du service de recette** (étape 4) — celle qu'écrit le zip de la PR | non (sans elle, le zip de la PR ne parle à aucun serveur) |
| `CG_PRODUCTION_API_URL` | l'**adresse du service de production** (`daily-games-api-….run.app`, résumé de « Mettre en production »), pour le workflow « Zip CrazyGames » en cible `production` | non (étape 6) |
| `CG_ALLOWED_ORIGINS` | origines permises, séparées par `;` | non (défaut `*` : l'identité est le jeton, jamais un cookie) |

Aucun secret GitHub de plus : les secrets de fédération (`GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`) servent aussi à ces workflows.

## Étape 4 — Premier déploiement, recette d'abord (5 min)

1. **Actions → « Deploy API CrazyGames » → Run workflow** (cible `recette`), ou simplement la prochaine fusion dans `main` (`recette.yml` l'appelle après `cdj-api-recette`).
2. **Tu dois voir**, dans le résumé : « Service CrazyGames déployé (recette) », l'adresse du service, santé `ok`, et les deux contrôles du mode : `GET /api/amis` → **404** (les routes du portail n'existent pas) et `POST /api/cg/session` → **401** sans jeton.
3. Note l'**adresse du service de recette** (`https://daily-games-api-recette-….run.app`) : c'est l'API du zip de test : **ajoute-la comme variable `CG_API_URL`** (étape 3), puis relance le job « CrazyGames » de la PR (ou pousse un commit) pour que son zip la porte.

## Étape 5 — Essayer sur CrazyGames (10 min)

1. Télécharge **`daily-jump.zip`** : l'artefact **`daily-jump-zip`** du job « CrazyGames » de la PR (page du run → *Artifacts* ; il porte l'adresse `CG_API_URL`), ou `npm run crazygames -- jump --api <adresse du service de recette>` en local (le zip est `crazygames/daily-jump.zip`) et téléverse-le dans l'**outil de test** du portail (jeu **Daily Jump**). **Le portail n'accepte pas le zip (constaté) : décompresse-le et envoie les fichiers** — `index.html` à la racine, avec ses dossiers `assets/` et `levels/` (tout le contenu du dossier, pas le dossier lui-même). **Depuis le lot CG1, l'artefact `daily-jump-fichiers` du job « CrazyGames » contient déjà les fichiers à téléverser.** Avant de téléverser, essaie le zip sur ton poste : `npm run crazygames:essayer -- jump`, puis http://127.0.0.1:4178/** (il sert le contenu du zip lui-même ; un double-clic sur `index.html` ne marche pas, un navigateur refuse les modules d'une page ouverte depuis un fichier ; hors de CrazyGames le SDK donne un faux utilisateur : c'est l'essai du jeu, pas du classement).
2. **Invité** : joue un niveau : « Sign in to join the leaderboard » s'affiche, ton record reste sur l'appareil, pas de classement. **Connecte-toi** (bouton du portail) : ton pseudo et ta photo CrazyGames apparaissent ; finis le niveau : ta ligne est au classement, avec **ton pseudo CrazyGames**.
3. Pas de pub dans ce lot (prévu plus tard).

## Étape 6 — La production (via le bouton), puis le jeu à publier

1. **« Mettre en production »** (lancé par toi, sur `main`) déploie `daily-games-api` juste après `cdj-api`, **avec les mêmes jours figés** : le niveau du jour est celui de Du Jour (le job `serveur-crazygames`, qui ne bloque ni le site ni l'étiquette). Dans son résumé : **l'adresse du service de production** (`https://daily-games-api-….run.app`). Le bouton ne produit aucun jeu pour CrazyGames.
2. **Une fois** : crée la variable **`CG_PRODUCTION_API_URL`** (étape 3) avec cette adresse. **Actions → « Zip CrazyGames » → Run workflow** (branche `main`), **cible `production`** : l'adresse vient de la variable, rien à retaper (un champ `api_url` permet d'en donner une autre). Il construit le jeu, relance le test « aucune trace » et met en téléchargement l'artefact **`daily-jump-fichiers`** (14 jours). Cible `recette` : même chose avec `CG_API_URL`, pour l'essai en Preview ; la cible `production` refuse l'adresse d'une recette.
3. Décompresse cet artefact et **téléverse les fichiers** (pas un zip : le portail n'en accepte pas) : `index.html` à la racine, avec `assets/`, `levels/` et `musique/`. **Ne publie jamais l'artefact d'une PR** : il parle au service de recette.

## À régler par toi

- Une **alerte** d'usage Turso à 50 % du quota commun (`couts.md` § 2 et § 15) ; décision à ≈ 5 000 joueurs CrazyGames par jour.
- Le **jour du lancement** sur CrazyGames : l'identifiant du jeu (`gameId`) de production ne change pas ; changer `CG_JEUX` demande un nouveau déploiement.

## Retour arrière

Aucune donnée de Du Jour n'est en jeu : supprimer la variable `CG_JEUX` rend les deux workflows inactifs (ils sautent) ; le service peut être supprimé dans Cloud Run, la base dans Turso. Le zip déjà publié sur CrazyGames cesserait alors de classer (les parties restent jouables sur l'appareil).
