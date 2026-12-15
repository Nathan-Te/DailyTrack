// Lot I1 (plateforme) : les codes d'erreur du serveur, **liste unique**. Toute réponse d'erreur du serveur a la forme
// `{ "error": "<code>", …détails }` : `error` est un code de cette liste, rendu avec le statut HTTP de la liste (imposé par le typage de
// `HttpError`, `errors.ts` : un mauvais statut fait échouer `tsc`). Le client traduit chaque code sous la clé `erreur.<code>` du catalogue
// commun (`packages/ui`, français et anglais). Lot I6 : plus de champ `message` (aucun client ne le lisait plus depuis les lots I4 et I5).
//
// Règle : une nouvelle erreur prend un code de cette liste (ou en ajoute un ici, avec son statut et son sens), le décrit dans
// `docs/plateforme/codes-erreur.md` et l'ajoute au catalogue commun. Tests : `apps/api/test/codesErreur.test.ts` (parcours des routes,
// analyse des sources, documentation) et `makeApi().call` de `apps/api/test/helpers.ts` (chaque réponse d'erreur des tests est vérifiée).

/** Chaque code : le statut HTTP avec lequel il est rendu (un seul) et quand le serveur le rend. */
export const CODES_ERREUR = {
  // --- Commun à toutes les routes ---------------------------------------------------------------------------
  not_found: { status: 404, sens: "Route inconnue (y compris les routes d'admin quand l'admin est désactivé, et toute adresse inconnue sous /api/jump/)." },
  method_not_allowed: { status: 405, sens: "La route existe, mais pas pour cette méthode HTTP." },
  invalid_json: { status: 400, sens: "Le corps de la requête n'est pas un objet JSON (lot F1 : ou `PUT /api/portail/favoris` reçoit une `favoris` qui n'est pas une liste de noms de jeux connus)." },
  too_large: { status: 413, sens: "Le corps de la requête dépasse la taille permise (MAX_BODY_BYTES), annoncée ou lue." },
  rate_limited: { status: 429, sens: "Trop de requêtes pour cette adresse, ce joueur ou ce jeton d'admin dans la fenêtre de débit (en-tête Retry-After)." },
  busy: { status: 503, sens: "Serveur saturé : plafond de rejeux par minute de l'instance atteint (Retry-After), ou envois simultanés de vies du même joueur impossibles à fusionner." },
  internal: { status: 500, sens: "Erreur inattendue du serveur (défaut du code, base qui ne répond plus pendant une route) ; aucun détail n'est donné." },
  db_unavailable: { status: 503, sens: "/api/health : la base de données ne répond pas (la sonde de Cloud Run et la CI s'y fient)." },

  // --- Identité commune (joueur, pseudo, code de transfert, admin) -----------------------------------------
  invalid_player: { status: 400, sens: "Identifiant de joueur manquant ou mal formé (en-tête X-Player-Id ou corps), ou nouvel identifiant identique à l'ancien." },
  unknown_player: { status: 404, sens: "Aucun joueur sur le serveur pour cet identifiant (jamais classé), ou aucun profil à effacer pour ce code." },
  code_revoked: { status: 410, sens: "Ce code (identifiant secret) a été remplacé par « Changer mon code » : il ne vaut plus rien." },
  id_taken: { status: 409, sens: "« Changer mon code » : le nouvel identifiant tiré par le jeu est déjà pris (recommencer)." },
  invalid_name: { status: 400, sens: "Pseudo invalide (longueur ou caractères hors des règles)." },
  name_forbidden: { status: 400, sens: "Pseudo refusé : mot interdit ou nom réservé." },
  name_taken: { status: 409, sens: "Pseudo déjà à un autre joueur ; la réponse porte des suggestions libres (`suggestions`)." },
  name_required: { status: 400, sens: "Premier envoi d'un joueur inconnu sans pseudo." },
  invalid_code: { status: 400, sens: "Admin, effacement : code de transfert mal formé ou abîmé (somme de contrôle)." },
  unauthorized: { status: 401, sens: "Admin : jeton manquant ou incorrect (outils de DailyTrack), ou session du panneau absente, expirée, révoquée, ou connexion Google refusée (jamais dit pourquoi : adresse ou jeton)." },
  forbidden: { status: 403, sens: "Panneau d'administration (lot N1) : une requête qui modifie quelque chose sans l'en-tête X-Cdj-Admin: 1, ou dont l'Origin n'est pas celle du site." },
  invalid_action: { status: 400, sens: "Panneau d'administration (lot N1) : le corps d'une action est refusé (confirmation absente ou fausse, motif ou pseudo manquant, jeu ou jour illisible)." },
  identite_incomplete: { status: 400, sens: "Panneau d'administration (lot K5b) : le jeu ne peut pas passer en `preview` ni en `on` parce que son identité (police, motif, illustration) vaut encore « à choisir » dans sa fiche ; `manque` liste les champs (`police`, `motif`, `illustration`). `off` est toujours permis." },
  unknown_result: { status: 404, sens: "Panneau d'administration (lot N1) : ce joueur n'a pas de résultat classé ce jour-là dans ce jeu." },
  invalid_news: { status: 400, sens: "Panneau d'administration (lot N2) : nouveauté refusée à l'enregistrement ou à la publication (`problemes` : titre, date, zone, français, anglais manquant, trop long) — une ligne sans anglais bloque la publication." },
  unknown_news: { status: 404, sens: "Panneau d'administration (lot N2) : cette nouveauté n'existe pas." },
  invalid_message: { status: 400, sens: "Panneau d'administration (lot N2) : message en direct refusé (`problemes` : texte manquant ou de plus de 160 caractères, lien ou HTML, endroit, ton, heure de fin passée ou à plus de 7 jours)." },
  game_unavailable: { status: 404, sens: "Interrupteur des jeux (lot P) : ce jeu n'est pas ouvert au public (état `off`, ou `preview` sans la bonne clé d'aperçu dans l'en-tête X-Preview-Key) ; l'envoi ou la lecture est refusé." },
  invalid_cursor: { status: 400, sens: "Portail, nouveautés (lot N2) : `avant` n'est pas au format AAAA-MM-JJ.<n>." },

  // --- Mode CrazyGames (lot CG0) ---------------------------------------------------------------------------
  cg_token_invalid: { status: 401, sens: "Mode CrazyGames (lot CG0) : jeton du SDK absent (pour un envoi), mal formé, d'une autre signature que celle de CrazyGames ou expiré." },
  cg_wrong_game: { status: 403, sens: "Mode CrazyGames (lot CG0) : le jeton est valide, mais son `gameId` n'est pas celui du jeu visé (un jeton d'un autre jeu ne donne aucun accès)." },

  // --- Jours, circuits et niveaux ----------------------------------------------------------------------------
  invalid_date: { status: 400, sens: "Date illisible (AAAA-MM-JJ attendue)." },
  invalid_view: { status: 400, sens: "Portail, classement du jour : `vue` n'est ni `cumul` ni le dossier d'un jeu qui existe ce jour-là (lot A1)." },
  unknown_day: { status: 404, sens: "Ce jour n'a pas (encore) de circuit ou de niveau : futur, ou avant le premier jour du jeu." },
  day_closed: { status: 409, sens: "Envoi pour un jour dont le classement est figé (jour passé, après la grâce de 10 minutes)." },
  not_party_of_the_day: { status: 409, sens: "Jeu Party (lot PA1b) : ce jeu n'est pas le jeu Party du jour de la partie (tour de rôle des jeux Party) : seul le jeu du jour a un classement, les autres se jouent librement ; l'envoi est refusé." },
  day_started: { status: 409, sens: "Admin, planning : ce jour a déjà commencé, son circuit ne peut plus être remplacé." },
  too_far: { status: 400, sens: "Admin, planning : jour trop loin dans le futur (plus de PLANNING_HORIZON jours)." },
  invalid_variant: { status: 400, sens: "Admin, planning : variante hors de 0 à MAX_VARIANT." },
  invalid_theme: { status: 400, sens: "Admin, planning : thème inconnu." },
  circuit_unavailable: { status: 503, sens: "DailyTrack : le générateur n'a pas produit de circuit valide pour ce jour ou cette session du Salon (réessayer plus tard) ; DailyJump (lot PJ1) : un niveau de la campagne ne s'ouvre pas." },

  // --- Envois et rejeu -------------------------------------------------------------------------------------------
  invalid_replay: { status: 400, sens: "Rediffusion manquante ou illisible, d'un autre niveau, ou essai qui ne part pas du départ (DailyJump)." },
  sim_version: { status: 409, sens: "DailyTrack : rediffusion enregistrée avec une autre version de la simulation que le serveur (recharger la page)." },
  track_mismatch: { status: 409, sens: "DailyTrack : la rediffusion n'est pas celle du circuit de ce jour ou de cette session du Salon." },
  not_finished: { status: 422, sens: "La rediffusion, rejouée par le serveur, n'arrive pas au bout (ligne d'arrivée, fin du niveau)." },
  replay_copy: { status: 409, sens: "DailyTrack et DailyJump, classement du jour (lot R9) : les entrées de la rediffusion sont identiques à celles de l'auteur du niveau ou d'une course déjà classée d'un autre joueur ce jour-là (une copie)." },
  campaign_ghost_copy: { status: 409, sens: "Campagne de DailyTrack (lot PCG2) et de DailyJump (lot PJ1) : la course ou la partie envoyée a les mêmes commandes qu'un fantôme de médaille (ou, à Track, que la course du pilote du circuit), sur presque tous les pas (ces rediffusions sont publiques : une copie)." },
  invalid_look: { status: 400, sens: "DailyJump, look (lot JCG7) : le look envoyé n'a pas ses six catégories, ou un objet n'est pas de sa catégorie." },
  look_locked: { status: 403, sens: "DailyJump, look (lot JCG7) : un objet du look n'est pas gagné (le serveur recalcule ce qui l'est depuis les parties du joueur)." },
  no_ghost: { status: 404, sens: "Pas de fantôme à rendre : personne de classé, pas de temps pour ce joueur, ou personne devant lui." },
  invalid_kind: { status: 400, sens: "DailyTrack : fantôme demandé avec un `kind` autre que first ou ahead." },

  // --- Tower (lot T4) -----------------------------------------------------------------------------------------------
  not_ranked: { status: 403, sens: "Tower (lot T4) : la tour du Diamant ne se rend qu'à un joueur classé ce jour-là (règle G1 : on la débloque en finissant)." },

  // --- Amis (lot F2) ---------------------------------------------------------------------------------------------------
  invalid_friend: { status: 400, sens: "Amis (lot F2) : référence ou pseudo d'ami absent, mal formé, ou les deux à la fois." },
  friend_self: { status: 400, sens: "Amis (lot F2) : on ne s'ajoute pas soi-même (ni son propre lien d'invitation)." },
  unknown_friend: { status: 404, sens: "Amis (lot F2) : aucun joueur pour cette référence ou ce pseudo — un joueur masqué a le même visage qu'un joueur inconnu." },
  friend_exists: { status: 409, sens: "Amis (lot F2) : ce joueur est déjà dans ta liste (ou le lien d'invitation a déjà servi à cette personne)." },
  friends_full: { status: 409, sens: "Amis (lot F2) : ta liste est pleine (100 amis au plus) ; retire quelqu'un avant d'en ajouter." },
  their_friends_full: { status: 409, sens: "Amis (lot F2) : la liste de l'autre personne est pleine (100 amis au plus) ; une invitation n'est acceptée que si les deux listes ont de la place, rien n'est créé sinon." },
  invalid_invitation: { status: 404, sens: "Amis (lot F2) : lien d'invitation inconnu, renouvelé ou d'un joueur masqué (un seul visage pour ces trois cas)." },
  invalid_filter: { status: 400, sens: "Amis (lot F2) : `filtre` d'un classement autre que `amis`." },

  // --- Retours des joueurs (lot C1) --------------------------------------------------------------------------------------
  invalid_feedback: { status: 400, sens: "Retours (lot C1) : type inconnu, ou message vide, trop long (1 000 caractères au plus) ou qui n'est pas du texte." },
  unknown_feedback: { status: 404, sens: "Retours (lot C1) : ce fil n'existe pas, ou n'est pas à ce joueur (un seul visage)." },
  feedback_limit: { status: 429, sens: "Retours (lot C1) : 5 nouveaux fils par joueur et par jour de Paris atteints (Retry-After jusqu'à minuit)." },
  feedback_full: { status: 409, sens: "Retours (lot C1) : ce fil a atteint ses 100 messages." },

  // --- Avatars (lot C1, partie B) ----------------------------------------------------------------------------------------
  invalid_image: { status: 400, sens: "Avatars (lot C1) : image refusée par le serveur (`raison` : `taille` — 40 Ko au plus —, `format` — WebP ou JPEG seulement —, `metadonnees` — EXIF, XMP, ICC ou tout autre segment —, `dimensions` — carrée, 256 pixels au plus)." },
  avatar_limit: { status: 429, sens: "Avatars (lot C1) : un seul changement d'image par jour et par joueur ou groupe (Retry-After jusqu'à minuit)." },
  avatar_banned: { status: 403, sens: "Avatars (lot C1) : l'envoi d'images est interdit à ce joueur ou à ce groupe par l'administration." },
  unknown_avatar: { status: 404, sens: "Avatars (lot C1) : pas d'image à ce nom (jamais envoyée, retirée, ou masquée par signalements), ou aucun joueur de cette référence." },
  invalid_report: { status: 400, sens: "Avatars (lot C1) : signalement refusé (référence mal formée, ou on ne se signale pas soi-même)." },
  invalid_group: { status: 400, sens: "Groupes (lot C1) : nom (3 à 24 caractères) ou description (140 au plus) refusés, ou action impossible (se retirer soi-même, déjà chef)." },
  group_name_taken: { status: 409, sens: "Groupes (lot C1) : ce nom de groupe est déjà pris (unicité sur la forme normalisée, comme les pseudos)." },
  already_in_group: { status: 409, sens: "Groupes (lot C1) : un joueur n'est que dans un seul groupe." },
  unknown_group: { status: 404, sens: "Groupes (lot C1) : le groupe n'existe pas, le lien d'invitation ne mène plus nulle part (renouvelé ou dissous), ou le joueur n'est dans aucun groupe." },
  group_full: { status: 409, sens: "Groupes (lot C1) : le groupe a déjà 30 membres (vérifié à l'écriture)." },
  not_group_chief: { status: 403, sens: "Groupes (lot C1) : seule le chef du groupe peut renouveler le lien, retirer un membre, passer le chef, renommer, décrire, changer l'emblème ou dissoudre." },
  group_rename_limit: { status: 429, sens: "Groupes (lot C1) : un groupe se renomme une fois par semaine (`Retry-After`)." },
  unknown_member: { status: 404, sens: "Groupes (lot C1) : ce joueur n'est pas dans le groupe." },

  // --- Salon (DailyTrack) ----------------------------------------------------------------------------------------
  invalid_session: { status: 400, sens: "Salon : numéro de session (ou adresse) illisible." },
  unknown_session: { status: 404, sens: "Salon : cette session n'est pas servie (pas encore préparée, ou finie et oubliée)." },
  session_future: { status: 409, sens: "Salon : envoi pour une session qui n'a pas commencé." },
  session_closed: { status: 409, sens: "Salon : envoi arrivé après la fin de la session (plus de 3 secondes après)." },
  too_fast: { status: 429, sens: "Salon : plus d'un envoi par 5 secondes pour ce joueur (Retry-After)." },
  invalid_since: { status: 400, sens: "Salon, classement : le paramètre `since` n'est pas un entier." },
  too_many_refs: { status: 400, sens: "Salon, fantômes : trop de références demandées à la fois." },
  invalid_ref: { status: 400, sens: "Salon, fantômes : référence de joueur mal formée." },

  // --- DailyJump -------------------------------------------------------------------------------------------------
  invalid_level: { status: 400, sens: "DailyJump : identifiant de niveau illisible (jour-AAAA-MM-JJ-g<N> attendu)." },
  not_daily: { status: 409, sens: "DailyJump : ce n'est pas le niveau du jour (thème forcé, niveau futur ou d'avant le premier niveau) : jamais classé." },
  version: { status: 409, sens: "DailyJump : versions du jeu, de la rediffusion ou du niveau différentes de celles du serveur (recharger la page)." },
  level_unavailable: { status: 503, sens: "DailyJump : le niveau du jour gardé en base est abîmé (empreinte) : réessayer plus tard." },
  invalid_lives: { status: 400, sens: "DailyJump, vies : liste de vies (`lives`) absente ou vide." },
  too_many_lives: { status: 413, sens: "DailyJump, vies : plus de JUMP_LIVES_PER_LOT vies dans un même lot." },
} as const satisfies Record<string, { status: number; sens: string }>;

/** Un code d'erreur du serveur (une clé de `CODES_ERREUR`). */
export type CodeErreur = keyof typeof CODES_ERREUR;
/** Le statut HTTP d'un code : celui de la liste, et lui seul. */
export type StatutErreur<C extends CodeErreur> = (typeof CODES_ERREUR)[C]["status"];

/** Vrai si `x` est un code de la liste. */
export function estCodeErreur(x: unknown): x is CodeErreur {
  return typeof x === "string" && Object.hasOwn(CODES_ERREUR, x);
}

/** Le corps d'une réponse d'erreur construite hors de `HttpError` (500 inattendue, santé) : `{ error }` (lot I6 : sans `message`). */
export function corpsErreur<C extends CodeErreur>(code: C): { error: C } {
  return { error: code };
}

/** Le corps d'une erreur inattendue, le même pour `api.ts` et `node-server.ts` (statut : `CODES_ERREUR.internal.status`). */
export const ERREUR_INTERNE = corpsErreur("internal");
