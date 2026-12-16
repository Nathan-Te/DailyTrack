# Codes d'erreur du serveur (lot I1 ; lot I6 : plus de `message`)

Chaque réponse d'erreur du serveur (`apps/api`, tous les jeux) porte un **code stable**, lisible par le jeu — et, depuis le lot I6, **rien d'autre qu'un code et ses détails** : plus de message en français. La liste, le statut HTTP de chaque code et son sens vivent dans **un seul fichier source** : `apps/api/src/codesErreur.ts` (`CODES_ERREUR`). Ce document la décrit ; le test `apps/api/test/codesErreur.test.ts` vérifie qu'il dit exactement la même chose que le code.

## 1. À quoi servent les codes

- **Le jeu traduit le code, pas le message.** Le catalogue commun de `packages/ui` porte une clé **`erreur.<code>`** par code (français et anglais) : le jeu affiche le texte de la langue du joueur, et peut réagir au code (proposer « Charger un code » sur `name_taken`, recharger la page sur `version` ou `sim_version`, attendre sur `rate_limited`…).
- **Plus de `message` (lot I6)** : depuis les lots I4 et I5, plus aucun client ne le lisait (le portail, Track, Jump et le profil commun affichent `erreur.<code>` du catalogue de la langue) ; le lot I6 l'a retiré de toutes les réponses. Seul le code compte. Le texte passé à `HttpError` reste dans le code du serveur, pour qui le lit, sans sortir.
- Le code est un **contrat** : un code ne change ni de nom ni de statut. Un nouveau cas de refus qui a le même sens pour le joueur réutilise un code existant ; sinon il en ajoute un (règle du § 3).

## 2. La forme

```json
{ "error": "<code>", "…": "détails éventuels" }
```

- `error` : un code de la liste ; le statut HTTP de la réponse est **celui de la liste** (un code = un statut). `HttpError` (`apps/api/src/errors.ts`) l'impose par le typage : `new HttpError(<statut>, "<code>", message)` ne compile que si le statut est celui du code ; `message` (le troisième argument) explique le refus à qui lit le code et n'est jamais renvoyé.
- Détails : certains codes ajoutent des champs (`name_taken` → `suggestions`) ; certains ajoutent un en-tête (`rate_limited`, `too_fast`, `busy` → `Retry-After`).
- **`/api/health`** garde sa forme (`ok`, `db`, versions… : la sonde de Cloud Run, `smoke` et la CI les lisent) ; en 503 elle ajoute `error: "db_unavailable"`.
- **Erreur inattendue** (défaut du code) : `500 { "error": "internal" }` (`ERREUR_INTERNE`, la même dans `api.ts` et `node-server.ts`) ; aucun détail ne sort, la cause est dans le journal.

## 3. La règle

- **Toute nouvelle erreur du serveur prend un code de la liste unique** `apps/api/src/codesErreur.ts` (ou y ajoute le sien, avec son statut et son sens), **est décrite ici** (une ligne du tableau) **et est traduite dans le catalogue commun** de `packages/ui` (`erreur.<code>`, français **et** anglais), dans le même lot.
- Jamais de corps d'erreur écrit à la main : `throw new HttpError(…)` dans une route, `corpsErreur(code)` hors des routes (santé, erreur inattendue).
- Tests : `codesErreur.test.ts` parcourt les routes du registre (toutes les méthodes, corps vides, illisibles ou trop gros, avec et sans `X-Player-Id` ou jeton d'admin), lit les sources (chaque `HttpError` a un code de la liste et son statut ; chaque code de la liste est rendu quelque part) et ce document ; `makeApi().call` (`apps/api/test/helpers.ts`, `verifierErreur`) vérifie chaque réponse d'erreur de tous les tests de l'API.

## 4. Les codes

Routes : `/api/…` = DailyTrack et routes communes (chemins historiques), `/api/jump/…` = DailyJump ; `<j>` = une date `AAAA-MM-JJ`, `<n>` = un numéro de session du Salon.

| code | statut | sens | routes principales |
|---|---|---|---|
| `not_found` | 404 | Route inconnue (y compris les routes d'admin quand l'admin est désactivé, et toute adresse inconnue sous `/api/jump/`). | toute adresse inconnue ; `/api/admin/*` sans `ADMIN_TOKEN` ; `/api/sonde/entetes` hors recette |
| `method_not_allowed` | 405 | La route existe, mais pas pour cette méthode HTTP . | toutes les routes |
| `invalid_json` | 400 | Le corps de la requête n'est pas un objet JSON (lot F1 : ou `PUT /api/portail/favoris` reçoit une `favoris` qui n'est pas une liste de noms de jeux connus). | tous les envois (`POST`, `PUT`) |
| `too_large` | 413 | Le corps dépasse la taille permise (`MAX_BODY_BYTES`), annoncée ou lue. | tous les envois |
| `rate_limited` | 429 | Trop de requêtes pour cette adresse, ce joueur ou ce jeton d'admin dans la fenêtre de débit (`Retry-After`). | envois, `/api/name`, `/api/me`, lectures du Salon, du Garage (`GET /api/garage`, lot 41), son enregistrement (`PUT /api/garage`, lot 51), de DailyJump et du portail, `/api/admin/*` |
| `busy` | 503 | Serveur saturé : plafond de rejeux par minute de l'instance atteint (`Retry-After`), ou envois simultanés de vies du même joueur impossibles à fusionner. | `POST /api/submit`, `/api/salon/<n>/submit`, `/api/jump/submit`, `/api/jump/lives` |
| `internal` | 500 | Erreur inattendue du serveur (défaut du code, base qui ne répond plus pendant une route) ; aucun détail. | toutes |
| `db_unavailable` | 503 | `/api/health` : la base de données ne répond pas. | `GET /api/health` |
| `invalid_player` | 400 | Identifiant de joueur manquant ou mal formé (en-tête `X-Player-Id` ou corps), ou nouvel identifiant identique à l'ancien. | `/api/me`, `/api/me/code`, `PUT /api/player`, `/api/submit`, `GET` et `PUT /api/garage` (lots 41 et 51), Salon, `/api/jump/me`, `/api/jump/submit`, `/api/jump/lives`, `/api/portail/*`, lectures avec `X-Player-Id` |
| `unknown_player` | 404 | Aucun joueur sur le serveur pour cet identifiant (jamais classé), ou aucun profil à effacer pour ce code. | `GET /api/me`, `PUT /api/player`, `PUT /api/garage` (lot 51 : le choix se garde après la première course), `POST /api/me/code`, `GET /api/jump/me`, `POST /api/jump/lives`, `POST /api/admin/effacer`, `GET /api/portail/jour` et `/api/portail/profil` (lot I2 : le corps porte quand même les jeux du jour) |
| `code_revoked` | 410 | Ce code (identifiant secret) a été remplacé par « Changer mon code ». | `/api/me`, `/api/me/code`, `PUT /api/player`, `GET` et `PUT /api/garage` (lots 41 et 51), envois des deux jeux, `/api/jump/me`, `POST /api/admin/effacer`, `/api/portail/*` (lot I2) |
| `id_taken` | 409 | « Changer mon code » : le nouvel identifiant est déjà pris (recommencer). | `POST /api/me/code` |
| `invalid_name` | 400 | Pseudo invalide (longueur ou caractères hors des règles). | `GET /api/name`, `PUT /api/player`, envois avec `name` |
| `name_forbidden` | 400 | Pseudo refusé : mot interdit ou nom réservé. | `GET /api/name`, `PUT /api/player`, envois avec `name` |
| `name_taken` | 409 | Pseudo déjà à un autre joueur ; `suggestions` libres jointes. | `PUT /api/player`, envois avec `name` (`GET /api/name` répond `available: false`) |
| `name_required` | 400 | Premier envoi d'un joueur inconnu sans pseudo. | `POST /api/submit`, `/api/salon/<n>/submit`, `/api/jump/submit` |
| `invalid_code` | 400 | Admin, effacement : code de transfert mal formé ou abîmé (somme de contrôle). | `POST /api/admin/effacer` |
| `unauthorized` | 401 | Admin : jeton manquant ou incorrect (outils de DailyTrack), ou session du panneau absente, expirée, révoquée, ou connexion Google refusée (jamais dit pourquoi : adresse ou jeton). | `/api/admin/*` (lot N1 : `/api/admin/session`, `tableau`, `joueurs`, `journal`) |
| `forbidden` | 403 | Panneau d'administration (lot N1) : une requête qui modifie quelque chose sans l'en-tête `X-Cdj-Admin: 1`, ou dont l'`Origin` n'est pas celle du site. | `POST` / `DELETE` de `/api/admin/session`, `POST /api/admin/joueurs/<ref>/…` |
| `invalid_action` | 400 | Panneau d'administration (lot N1) : le corps d'une action est refusé (confirmation absente ou fausse, motif ou pseudo manquant, jeu ou jour illisible). | `POST /api/admin/joueurs/<ref>/…` |
| `identite_incomplete` | 400 | Panneau d'administration (lot K5b) : passer un jeu en `preview` ou `on` est refusé tant que son identité (police, motif, illustration) vaut « à choisir » dans sa fiche ; `manque` liste les champs. `off` est toujours permis. | `POST /api/admin/jeux/<jeu>/etat` |
| `unknown_result` | 404 | Panneau d'administration (lot N1) : ce joueur n'a pas de résultat classé ce jour-là dans ce jeu. | `POST /api/admin/joueurs/<ref>/retirer` |
| `invalid_news` | 400 | Panneau d'administration (lot N2) : nouveauté refusée à l'enregistrement ou à la publication (`problemes` : titre, date, zone, français, anglais manquant, trop long) — une ligne sans anglais bloque la publication. | `POST /api/admin/nouveautes` |
| `unknown_news` | 404 | Panneau d'administration (lot N2) : cette nouveauté n'existe pas. | `POST /api/admin/nouveautes`, `POST /api/admin/nouveautes/<id>/depublier`, `…/supprimer` |
| `invalid_message` | 400 | Panneau d'administration (lot N2) : message en direct refusé (`problemes` : texte manquant ou de plus de 160 caractères, lien ou HTML, endroit, ton, heure de fin passée ou à plus de 7 jours). | `POST /api/admin/message` |
| `invalid_cursor` | 400 | Portail, nouveautés (lot N2) : `avant` n'est pas au format AAAA-MM-JJ.<n>. | `GET /api/portail/nouveautes` |
| `cg_token_invalid` | 401 | Mode CrazyGames (lot CG0) : jeton du SDK absent (pour un envoi), mal formé, d'une autre signature que celle de CrazyGames ou expiré. | `POST /api/cg/session`, tout envoi du service CrazyGames |
| `cg_wrong_game` | 403 | Mode CrazyGames (lot CG0) : le jeton est valide, mais son `gameId` n'est pas celui du jeu visé (un jeton d'un autre jeu ne donne aucun accès). | `POST /api/cg/session`, routes des jeux du service CrazyGames |
| `game_unavailable` | 404 | Interrupteur des jeux (lot P) : ce jeu n'est pas ouvert au public (état `off`, ou `preview` sans la bonne clé d'aperçu dans l'en-tête `X-Preview-Key`) ; l'envoi ou la lecture est refusé. | toute route d'un jeu (`/api/submit`, `/api/jump/submit`, classements, fantômes…) |
| `invalid_date` | 400 | Date illisible (`AAAA-MM-JJ` attendue). | `/api/day/<j>…` (lot I2 : un encodage illisible aussi, plus jamais 500), `/api/submit`, `/api/admin/planning/<j>`, `/api/jump/day/<j>…`, `/api/portail/classement?date=` (lot I3) |
| `invalid_view` | 400 | Classement du jour du portail : `vue` n'est ni `cumul` ni le dossier d'un jeu qui existe ce jour-là (lot A1). | `GET /api/portail/classement?vue=` |
| `unknown_day` | 404 | Ce jour n'a pas (encore) de circuit ou de niveau : futur, ou avant le premier jour du jeu. | `/api/day/<j>…`, `/api/submit`, `/api/jump/day/<j>…`, `/api/portail/classement?date=` (lot I3 : un jour futur, ou d'avant les jeux) |
| `day_closed` | 409 | Envoi pour un jour dont le classement est figé (jour passé, après la grâce de 10 minutes). | `POST /api/submit`, `/api/jump/submit`, `/api/jump/lives` |
| `not_party_of_the_day` | 409 | Jeu Party (lot PA1b) : ce jeu n'est pas le jeu Party du jour de la partie (tour de rôle des jeux Party) : seul le jeu du jour a un classement, les autres se jouent librement ; l'envoi est refusé. | `POST /api/<jeu>/submit` d'un jeu Party |
| `day_started` | 409 | Admin, planning : ce jour a déjà commencé, son circuit ne peut plus être remplacé. | `PUT` / `DELETE /api/admin/planning/<j>` |
| `too_far` | 400 | Admin, planning : jour trop loin dans le futur (plus de `PLANNING_HORIZON` jours). | `PUT` / `DELETE /api/admin/planning/<j>` |
| `invalid_variant` | 400 | Admin, planning : variante hors de 0 à `MAX_VARIANT`. | `PUT /api/admin/planning/<j>` |
| `invalid_theme` | 400 | Admin, planning : thème inconnu. | `PUT /api/admin/planning/<j>` |
| `circuit_unavailable` | 503 | DailyTrack : le générateur n'a pas produit de circuit valide pour ce jour ou cette session du Salon (réessayer) ; DailyJump (lot PJ1) : un niveau de la campagne ne s'ouvre pas. | `/api/day/<j>…`, `/api/submit`, routes du Salon, `POST /api/jump/campagne/submit` |
| `invalid_replay` | 400 | Rediffusion manquante ou illisible, d'un autre niveau, ou essai qui ne part pas du départ (DailyJump). | `POST /api/submit`, `/api/salon/<n>/submit`, `/api/jump/submit`, `/api/tower/submit` |
| `sim_version` | 409 | DailyTrack : rediffusion enregistrée avec une autre version de la simulation (recharger la page). | `POST /api/submit`, `/api/salon/<n>/submit` |
| `track_mismatch` | 409 | DailyTrack : la rediffusion n'est pas celle du circuit de ce jour ou de cette session. | `POST /api/submit`, `/api/salon/<n>/submit` |
| `not_finished` | 422 | La rediffusion, rejouée par le serveur, n'arrive pas au bout. | `POST /api/submit`, `/api/salon/<n>/submit`, `/api/jump/submit`, `/api/tower/submit` |
| `replay_copy` | 409 | Les entrées de la rediffusion sont identiques à celles de l'auteur du niveau ou d'une course (ou d'une partie de Tower) déjà classée d'un autre joueur ce jour-là (une copie) : classements du jour seulement (lot R9). | `POST /api/submit`, `POST /api/jump/submit`, `POST /api/tower/submit` |
| `campaign_ghost_copy` | 409 | Campagne de DailyTrack (lot PCG2) et de DailyJump (lot PJ1) : la course ou la partie envoyée a les mêmes commandes qu'un fantôme de médaille (ou, à Track, que la course du pilote du circuit), sur presque tous les pas (ces rediffusions sont publiques). | `POST /api/campagne/submit`, `POST /api/jump/campagne/submit` |
| `invalid_look` | 400 | DailyJump, look (lot JCG7) : le look envoyé n'a pas ses six catégories, ou un objet n'est pas de sa catégorie. | `PUT /api/jump/look` |
| `look_locked` | 403 | DailyJump, look (lot JCG7) : un objet du look n'est pas gagné (recalculé depuis les parties du joueur). | `PUT /api/jump/look` |
| `no_ghost` | 404 | Pas de fantôme : personne de classé, pas de temps pour ce joueur, ou personne devant lui. | `GET /api/day/<j>/ghost`, `GET /api/jump/day/<j>/ghost/first`, `GET /api/blocks/day/<j>/first` |
| `invalid_kind` | 400 | DailyTrack : fantôme demandé avec un `kind` autre que `first` ou `ahead`. | `GET /api/day/<j>/ghost` |
| `not_ranked` | 403 | Tower (lot T4) : la tour du Diamant ne se rend qu'à un joueur classé ce jour-là (règle G1 : on la débloque en finissant). | `GET /api/tower/day/<j>/diamant` |
| `invalid_friend` | 400 | Amis (lot F2) : référence ou pseudo d'ami absent, mal formé, ou les deux à la fois. | `POST /api/amis`, `DELETE /api/amis/<ref>`, `GET /api/amis/fiche/<ref>` |
| `friend_self` | 400 | Amis (lot F2) : on ne s'ajoute pas soi-même (ni son propre lien d'invitation). | `POST /api/amis`, `POST /api/amis/invitation/accepter` |
| `unknown_friend` | 404 | Amis (lot F2) : aucun joueur pour cette référence ou ce pseudo — **un joueur masqué a le même visage qu'un joueur inconnu**. | `POST /api/amis`, `GET /api/amis/fiche/<ref>` |
| `friend_exists` | 409 | Amis (lot F2) : ce joueur est déjà dans ta liste (ou le lien d'invitation a déjà servi à cette personne). | `POST /api/amis`, `POST /api/amis/invitation/accepter` |
| `friends_full` | 409 | Amis (lot F2) : ta liste est pleine (100 amis au plus). | `POST /api/amis`, `POST /api/amis/invitation/accepter` |
| `their_friends_full` | 409 | Amis (lot F2) : la liste de l'autre personne est pleine ; une invitation n'est acceptée que si les deux listes ont de la place, rien n'est créé sinon (pas même le profil). | `POST /api/amis/invitation/accepter` |
| `invalid_invitation` | 404 | Amis (lot F2) : lien d'invitation inconnu, renouvelé (« Nouveau lien »), mal formé ou d'un joueur masqué — un seul visage pour ces cas. | `POST /api/amis/invitation/voir`, `POST /api/amis/invitation/accepter` |
| `invalid_filter` | 400 | Amis (lot F2) : `filtre` d'un classement autre que `amis`. | `GET /api/portail/classement?filtre=`, `GET /api/day/<j>/leaderboard?filtre=`, `GET /api/jump/day/<j>/board?filtre=`, `GET /api/tower/day/<j>/board?filtre=` |
| `invalid_feedback` | 400 | Retours (lot C1) : type inconnu, ou message vide, trop long (1 000 caractères au plus) ou qui n'est pas du texte. | `POST /api/retours`, `POST /api/retours/<id>/messages` |
| `unknown_feedback` | 404 | Retours (lot C1) : ce fil n'existe pas, ou n'est pas à ce joueur (un seul visage). | `GET /api/retours/<id>`, `POST /api/retours/<id>/messages`, `POST /api/retours/<id>/lu`, `GET /api/admin/retours/<id>` |
| `feedback_limit` | 429 | Retours (lot C1) : 5 nouveaux fils par joueur et par jour de Paris atteints (`Retry-After` jusqu'à minuit). | `POST /api/retours` |
| `feedback_full` | 409 | Retours (lot C1) : ce fil a atteint ses 100 messages. | `POST /api/retours/<id>/messages`, `POST /api/admin/retours/<id>/repondre` |
| `invalid_image` | 400 | Avatars (lot C1) : image refusée par le serveur (`raison` : `taille` — 40 Ko au plus (lot U4) —, `format` — WebP ou JPEG seulement —, `metadonnees` — EXIF, XMP, ICC ou tout autre segment —, `dimensions` — carrée, 256 pixels au plus (lot U4 ; 128 reste valide)). | `POST /api/avatar` |
| `avatar_limit` | 429 | Avatars (lot C1) : un seul changement d'image par jour et par joueur ou groupe (`Retry-After` jusqu'à minuit). | `POST /api/avatar` |
| `avatar_banned` | 403 | Avatars (lot C1) : l'envoi d'images est interdit à ce joueur ou à ce groupe par l'administration. | `POST /api/avatar` |
| `unknown_avatar` | 404 | Avatars (lot C1) : pas d'image à ce nom (jamais envoyée, retirée, ou masquée par signalements), ou aucun joueur de cette référence. | `GET /api/avatars/<empreinte>`, `POST /api/avatar/signaler`, `GET /api/admin/images/…` |
| `invalid_report` | 400 | Avatars (lot C1) : signalement refusé (référence mal formée, ou on ne se signale pas soi-même). | `POST /api/avatar/signaler` |
| `invalid_group` | 400 | Groupes (lot C1) : nom (3 à 24 caractères) ou description (140 au plus) refusés, ou action impossible (se retirer soi-même, déjà chef). | `POST /api/groupes`, `/api/groupes/renommer`, `/decrire`, `/retirer`, `/chef` |
| `group_name_taken` | 409 | Groupes (lot C1) : ce nom de groupe est déjà pris (unicité sur la forme normalisée, comme les pseudos). | `POST /api/groupes`, `/api/groupes/renommer` |
| `already_in_group` | 409 | Groupes (lot C1) : un joueur n'est que dans un seul groupe. | `POST /api/groupes`, `/api/groupes/rejoindre` |
| `unknown_group` | 404 | Groupes (lot C1) : le groupe n'existe pas, le lien d'invitation ne mène plus nulle part (renouvelé ou dissous), ou le joueur n'est dans aucun groupe. | `GET /api/groupes/nom/<nom>`, `/invitation/<jeton>`, les actions |
| `group_full` | 409 | Groupes (lot C1) : le groupe a déjà 30 membres (vérifié à l'écriture). | `POST /api/groupes/rejoindre` |
| `not_group_chief` | 403 | Groupes (lot C1) : seule le chef du groupe peut renouveler le lien, retirer un membre, passer le chef, renommer, décrire, changer l'emblème ou dissoudre. | `POST /api/groupes/renouveler`, `/retirer`, `/chef`, `/renommer`, `/decrire`, `/dissoudre`, `/emblem` |
| `group_rename_limit` | 429 | Groupes (lot C1) : un groupe se renomme une fois par semaine (`Retry-After`). | `POST /api/groupes/renommer` |
| `unknown_member` | 404 | Groupes (lot C1) : ce joueur n'est pas dans le groupe. | `POST /api/groupes/retirer`, `/chef` |
| `invalid_session` | 400 | Salon : numéro de session (ou adresse) illisible. | `/api/salon/<n>/board`, `/ghosts`, `/submit` |
| `unknown_session` | 404 | Salon : cette session n'est pas servie (pas encore préparée, ou finie et oubliée). | `GET /api/salon/<n>/board`, `/ghosts` |
| `session_future` | 409 | Salon : envoi pour une session qui n'a pas commencé. | `POST /api/salon/<n>/submit` |
| `session_closed` | 409 | Salon : envoi arrivé plus de 3 secondes après la fin de la session. | `POST /api/salon/<n>/submit` |
| `too_fast` | 429 | Salon : plus d'un envoi par 5 secondes pour ce joueur (`Retry-After`). | `POST /api/salon/<n>/submit` |
| `invalid_since` | 400 | Salon, classement : `since` n'est pas un entier. | `GET /api/salon/<n>/board?since=` |
| `too_many_refs` | 400 | Salon, fantômes : trop de références demandées à la fois. | `GET /api/salon/<n>/ghosts?refs=` |
| `invalid_ref` | 400 | Salon, fantômes : référence de joueur mal formée. | `GET /api/salon/<n>/ghosts?refs=` |
| `invalid_level` | 400 | DailyJump : identifiant de niveau illisible (`jour-AAAA-MM-JJ-g<N>` attendu). | `POST /api/jump/submit`, `/api/jump/lives` |
| `not_daily` | 409 | DailyJump : ce n'est pas le niveau du jour (thème forcé, futur, avant le premier niveau) : jamais classé. | `POST /api/jump/submit`, `/api/jump/lives` |
| `version` | 409 | DailyJump : versions du jeu, de la rediffusion ou du niveau différentes de celles du serveur (recharger la page). | `POST /api/jump/submit`, `/api/jump/lives` |
| `level_unavailable` | 503 | DailyJump : le niveau du jour gardé en base est abîmé (empreinte) : réessayer plus tard. | `POST /api/jump/submit`, `/api/jump/lives` |
| `invalid_lives` | 400 | DailyJump, vies : liste `lives` absente ou vide. | `POST /api/jump/lives` |
| `too_many_lives` | 413 | DailyJump, vies : plus de `JUMP_LIVES_PER_LOT` vies dans un même lot. | `POST /api/jump/lives` |
