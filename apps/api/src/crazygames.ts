import { HttpError } from "./errors";
import type { GameInstance, Platform, RequestInfo } from "./games";
import { sha256Hex } from "./players";
import { isForbidden } from "./pseudos";
import { PLAYER_ID, cleanName } from "./validate";

// Lot CG0 (plateforme) — **le mode CrazyGames** du serveur : un service à part (même image, sa propre base, ses propres secrets) qui ne sert que les routes des jeux
// publiés sur CrazyGames et reconnaît le joueur par **son compte CrazyGames**, jamais par un identifiant d'appareil. Règles : `docs/regles/racine/crazygames.md`.
//
//   - Le mode se règle par `CRAZYGAMES_JEUX` (`jump=<identifiant du jeu sur CrazyGames>`, `track=…`, plusieurs séparés par des virgules ; `config.ts`). Il ne sert que `/api/<jeu>/…` des jeux listés,
//     le Daily Challenge de Track s'il est listé (ses routes historiques, `ROUTES_CRAZYGAMES`, lot PCG1) et `POST /api/cg/session` ; **tout le reste répond 404** (portail, amis, groupes,
//     retours, avatars, nouveautés, administration, Garage, planning) : `api.ts`. Lot TCG6 : le Salon de Track (le Live Lobby) y est servi.
//   - **Identité** : le jeu envoie le jeton du SDK (`getUserToken`, en-tête `Authorization: Bearer`). Le serveur vérifie sa signature RS256 avec la clé publique de CrazyGames
//     (JWKS, gardée en mémoire et relue quand la vérification échoue), son expiration et son `gameId` (celui du jeu visé : un jeton d'un autre jeu est refusé), puis range le joueur
//     sous **une référence interne dérivée de son `userId`** (jamais envoyée au client, jamais lue dans une requête : `X-Player-Id` est retiré de toute requête de ce mode).
//   - **Pseudo** : celui du compte CrazyGames, remis à jour à chaque session (`POST /api/cg/session`) et à chaque envoi ; la photo vient du jeton à chaque session et n'est pas gardée.
//   - **Sans jeton valide, un envoi est refusé** (`401 cg_token_invalid`) ; un invité lit les classements et ne rentre pas dedans.
// Les jetons : https://docs.crazygames.com/sdk/user/ (« Verify the token »).

/** Où CrazyGames publie la clé qui signe les jetons (JWKS : `ingame-auth` et `ingame-auth-legacy`). */
export const CG_JWKS_URL = "https://userportal.crazygames.com/.well-known/jwks.json";
/** Une clé gardée en mémoire est relue au plus tard après cette durée. */
export const CG_CLES_TTL_MS = 6 * 3_600_000;
/** Une clé relue parce qu'une vérification a échoué : au plus une fois par minute (un flot de faux jetons ne fait pas téléphoner le serveur). */
export const CG_RELECTURE_MIN_MS = 60_000;
/** Délai de la lecture des clés. */
export const CG_DELAI_CLES_MS = 5_000;
/** Un jeton plus long est refusé sans être lu (ceux de CrazyGames font environ 600 caractères). */
export const CG_JETON_MAX = 4_096;
/** Vérifications de jeton par adresse et par fenêtre de débit (en mémoire : une lecture n'écrit rien). */
export const CG_VERIFICATIONS_PAR_ADRESSE = 600;
/** Route propre au mode : l'ouverture d'une session (vérifie le jeton, remet à jour le pseudo, rend pseudo et photo). */
export const CG_SESSION = "/api/cg/session";

/** Ce que le jeton porte (https://docs.crazygames.com/sdk/user/). */
export interface JetonCG {
  userId: string;
  gameId: string;
  username: string;
  profilePictureUrl: string | null;
  exp: number;
}

/**
 * Lot PCG1 — **les routes servies d'un jeu dont les routes ne sont pas sous son propre préfixe.** Track (code `cdj` au registre) garde ses routes historiques sous `/api` ;
 * en mode CrazyGames il n'en sert que le **Daily Challenge** : le circuit du jour (`GET /api/day/<date>`), l'envoi (`POST /api/submit`), le classement d'un jour
 * (`/leaderboard`) et ses fantômes (`/ghost`, `/run/<ref>`), (lot PCG2) **le classement des circuits de la campagne** (`POST /api/campagne/submit`, `GET /api/campagne/me`, `GET /api/campagne/<circuit>/leaderboard`)
 * et (lot TCG6) **le Salon** (le Live Lobby : `GET /api/salon/now`, `/api/salon/<session>/board` et `/ghosts`, `POST /api/salon/<session>/submit`). Lot TCG11b : et le Garage (`GET` et `PUT /api/garage`). Tout le reste de Track (planning, administration, profil) répond 404, **avant** la lecture du jeton.
 * Un jeu absent de cette liste sert toutes ses routes. Clé : le nom du jeu dans `CRAZYGAMES_JEUX` (son site). **Lot PJ1 : Jump y est aussi** (`jump`), parce que sa campagne rejoint le service : la liste dit **toutes** les
 * routes de Jump servies (celles d'avant, inchangées, et les trois du classement de la campagne) ; une route de Jump qu'on y oublie répond 404 sur le service (`crazygamesJump.test.ts` les essaie toutes).
 */
export const ROUTES_CRAZYGAMES: Readonly<Record<string, readonly RegExp[]>> = {
  track: [
    /^\/api\/submit$/,
    /^\/api\/day\/[^/]+$/,
    /^\/api\/day\/[^/]+\/(?:leaderboard|ghost)$/,
    /^\/api\/day\/[^/]+\/run\/[^/]+$/,
    // Lot PCG2 : le classement de chaque circuit de la campagne (l'envoi, le classement d'un circuit, mes temps).
    /^\/api\/campagne\/submit$/,
    /^\/api\/campagne\/me$/,
    /^\/api\/campagne\/[^/]+\/leaderboard$/,
    // Lot TCG6 : le Salon unique (le Live Lobby) : l'heure et la session, le classement, les fantômes, l'envoi. Rien d'autre sous `/api/salon/`.
    /^\/api\/salon\/now$/,
    /^\/api\/salon\/[^/]+\/(?:board|ghosts|submit)$/,
    // Lot TCG11b : le Garage (lecture et équipement des pièces, vérifiés contre les temps de la campagne du joueur du jeton ; `GET` et `PUT`, rien d'autre sous `/api/garage`).
    /^\/api\/garage$/,
  ],
  jump: [
    // Les routes de Jump d'avant le lot PJ1 : le niveau du jour, l'envoi, le classement, le fantôme du premier, le profil, les vies, la carte des morts, le carnage et la lecture regroupée.
    /^\/api\/jump\/info$/,
    /^\/api\/jump\/submit$/,
    /^\/api\/jump\/me$/,
    /^\/api\/jump\/lives$/,
    /^\/api\/jump\/day\/[^/]+$/,
    /^\/api\/jump\/day\/[^/]+\/(?:board|ghost\/first|deaths|carnage|bundle)$/,
    // Lot PJ1 : le classement de chaque niveau de la campagne (l'envoi, le classement d'un niveau, mes temps). Rien d'autre sous `/api/jump/campagne/`.
    /^\/api\/jump\/campagne\/submit$/,
    /^\/api\/jump\/campagne\/me$/,
    /^\/api\/jump\/campagne\/[^/]+\/leaderboard$/,
    // Lot JCG7 : le look de Jumpy (lecture et équipement, vérifiés contre les parties du joueur du jeton).
    /^\/api\/jump\/look$/,
  ],
};

export interface ConfigCrazyGames {
  /** Nom du jeu (son site : `jump`, `track`) → identifiant du jeu sur CrazyGames (le `gameId` des jetons). */
  jeux: Readonly<Record<string, string>>;
  /** Adresse des clés (essais et recette seulement : la production lit toujours `CG_JWKS_URL`). */
  jwksUrl?: string;
  /** Clés connues d'avance (JWKS en JSON) : tests et CI seulement (`CRAZYGAMES_JWKS_TEST`, refusée en ligne) ; rien n'est alors téléchargé. */
  jwksFixe?: unknown;
  /** Pour les tests : le `fetch` qui lit les clés. */
  fetch?: typeof fetch;
}

const b64 = (s: string): Uint8Array<ArrayBuffer> => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "="));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const refuse = (raison: string) => new HttpError(401, "cg_token_invalid", `Jeton CrazyGames refusé : ${raison}`);

interface Jwk {
  kty?: unknown;
  kid?: unknown;
  n?: unknown;
  e?: unknown;
}

/** Les clés publiques de CrazyGames : lues une fois, gardées 6 h, relues (au plus une fois par minute) quand une vérification échoue. */
export function creerCles(o: { url?: string; fixe?: unknown; fetch?: typeof fetch; now: () => number }) {
  let cles = new Map<string, CryptoKey>();
  let luLe = -Infinity;
  let essaiLe = -Infinity;
  let enCours: Promise<void> | null = null;

  async function importer(jwks: unknown): Promise<Map<string, CryptoKey>> {
    const liste = jwks && typeof jwks === "object" && Array.isArray((jwks as { keys?: unknown }).keys) ? ((jwks as { keys: Jwk[] }).keys as Jwk[]) : [];
    const out = new Map<string, CryptoKey>();
    for (const k of liste) {
      if (k.kty !== "RSA" || typeof k.n !== "string" || typeof k.e !== "string") continue;
      const kid = typeof k.kid === "string" ? k.kid : "";
      try {
        out.set(kid, await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]));
      } catch {
        /* une clé illisible est ignorée */
      }
    }
    return out;
  }

  async function lire(): Promise<void> {
    essaiLe = o.now();
    if (o.fixe !== undefined) {
      cles = await importer(o.fixe);
      luLe = o.now();
      return;
    }
    const get = o.fetch ?? fetch;
    const r = await get(o.url ?? CG_JWKS_URL, { signal: AbortSignal.timeout(CG_DELAI_CLES_MS), headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`clés : ${r.status}`);
    const lues = await importer(await r.json());
    if (lues.size === 0) throw new Error("clés : aucune clé lisible");
    cles = lues;
    luLe = o.now();
  }

  /** Charge les clés si elles manquent ou ont vieilli (ou, avec `force`, si la dernière lecture date de plus d'une minute). Une panne sans clé gardée : `503 busy`. */
  async function charger(force: boolean): Promise<void> {
    const t = o.now();
    const perime = cles.size === 0 || t - luLe > CG_CLES_TTL_MS;
    if (!(perime || (force && t - essaiLe >= CG_RELECTURE_MIN_MS))) return;
    if (!enCours) enCours = lire().finally(() => (enCours = null));
    try {
      await enCours;
    } catch {
      if (cles.size === 0) throw new HttpError(503, "busy", "Les clés de CrazyGames ne sont pas joignables");
      // Des clés plus anciennes restent bonnes : on les garde et on réessaiera.
    }
  }

  return {
    /** Les clés qui peuvent avoir signé un jeton de ce `kid` (sans `kid` : toutes). */
    async candidates(kid: string | undefined, force: boolean): Promise<CryptoKey[]> {
      await charger(force);
      if (kid !== undefined) {
        const k = cles.get(kid);
        return k ? [k] : [];
      }
      return [...cles.values()];
    },
  };
}
export type ClesCG = ReturnType<typeof creerCles>;

/** Lit un jeton : la signature (RS256 seulement), l'expiration et la forme. Ne regarde pas le `gameId` (`entrer` le fait pour le jeu visé). Lève `401 cg_token_invalid`. */
export async function lireJeton(jeton: string, cles: ClesCG, now: () => number): Promise<JetonCG> {
  if (jeton.length === 0 || jeton.length > CG_JETON_MAX) throw refuse("longueur");
  const parts = jeton.split(".");
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) throw refuse("forme");
  let entete: { alg?: unknown; kid?: unknown };
  let charge: Record<string, unknown>;
  try {
    entete = JSON.parse(new TextDecoder().decode(b64(parts[0]!)));
    charge = JSON.parse(new TextDecoder().decode(b64(parts[1]!)));
  } catch {
    throw refuse("illisible");
  }
  if (!entete || typeof entete !== "object" || entete.alg !== "RS256") throw refuse("algorithme"); // jamais `none`, jamais HS256 (clé publique prise pour un secret)
  const kid = typeof entete.kid === "string" ? entete.kid : undefined;
  const donnees = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = b64(parts[2]!);
  const verifier = async (force: boolean): Promise<boolean> => {
    for (const k of await cles.candidates(kid, force)) if (await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, signature, donnees)) return true;
    return false;
  };
  // Une clé qui a changé : la vérification échoue avec les clés gardées, on les relit (au plus une fois par minute) et on réessaie une fois.
  if (!(await verifier(false)) && !(await verifier(true))) throw refuse("signature");
  const { userId, gameId, username, profilePictureUrl, exp } = charge;
  if (!charge || typeof userId !== "string" || userId.length < 1 || userId.length > 128) throw refuse("identifiant");
  if (typeof gameId !== "string" || gameId.length < 1 || gameId.length > 64) throw refuse("jeu");
  if (typeof exp !== "number" || !Number.isFinite(exp) || exp * 1000 <= now()) throw refuse("expiré");
  return {
    userId,
    gameId,
    username: typeof username === "string" ? username : "",
    profilePictureUrl: typeof profilePictureUrl === "string" && /^https:\/\/[^\s"'<>]{1,280}$/.test(profilePictureUrl) ? profilePictureUrl : null,
    exp,
  };
}

/** La référence interne d'un compte CrazyGames : dérivée de son `userId`, au format d'un identifiant de joueur (32 hexadécimaux). Jamais envoyée au client. */
export async function joueurDeCompte(userId: string): Promise<string> {
  const id = (await sha256Hex(`crazygames:1:${userId}`)).slice(0, 32);
  if (!PLAYER_ID.test(id)) throw new Error("référence de joueur illisible");
  return id;
}

/** Le jeton d'une requête (`Authorization: Bearer …`), ou `null`. */
export function jetonDe(req: Request): string | null {
  const h = req.headers.get("authorization");
  const m = h ? /^Bearer\s+(\S+)$/i.exec(h.trim()) : null;
  return m ? m[1]! : null;
}

export type CrazyGames = ReturnType<typeof creerCrazyGames>;

export function creerCrazyGames(platform: Platform, config: ConfigCrazyGames, instances: readonly { code: string; prefix: string; instance: GameInstance }[]) {
  const { now, players, readJson } = platform;
  const cles = creerCles({ url: config.jwksUrl, fixe: config.jwksFixe, fetch: config.fetch, now });
  // Lot PCG1 : un jeu se nomme par son site (`track`, `jump`), pas par son code au registre (Track y est `cdj`).
  const nomDe = (g: (typeof instances)[number]): string => g.instance.portail?.site ?? g.code;
  /** Code du registre → `gameId` attendu, et → routes servies (`null` : toutes). */
  const gameIdDe = new Map<string, string>();
  const routesDe = new Map<string, readonly RegExp[] | null>();
  for (const [nom, gameId] of Object.entries(config.jeux)) {
    const g = instances.find((i) => nomDe(i) === nom);
    if (!g) throw new Error(`CRAZYGAMES_JEUX : le jeu « ${nom} » n'existe pas au registre`);
    gameIdDe.set(g.code, gameId);
    routesDe.set(g.code, ROUTES_CRAZYGAMES[nom] ?? null);
  }
  const sert = (code: string): boolean => gameIdDe.has(code);
  /** Ce chemin est-il servi pour ce jeu ? Sinon la requête passe au jeu suivant, puis 404 (sans lire de jeton). */
  const cheminServi = (code: string, path: string): boolean => {
    const routes = routesDe.get(code);
    return routes === null || (routes !== undefined && routes.some((r) => r.test(path)));
  };
  /** La tâche périodique d'un jeu tourne dès qu'il est servi (lot TCG6 : le Salon de Track y est servi, son circuit se prépare d'avance comme sur Du Jour). */
  const tacheServie = (code: string): boolean => routesDe.has(code);
  /** Le pseudo déjà rangé pour chaque joueur (d'après le nom du compte) : un nom inchangé ne coûte aucune lecture. */
  const synchronise = new Map<string, { username: string; nom: string }>();

  /** Le pseudo du jeu d'après le nom du compte : valide, permis, et libre (sinon suivi de quelques caractères de la référence du joueur). */
  async function pseudoPour(id: string, username: string): Promise<string> {
    let base = cleanName(username);
    if (base === null || isForbidden(base)) base = "Player";
    const libre = async (nom: string): Promise<boolean> => {
      try {
        await players.assertFree(nom, id);
        return true;
      } catch (e) {
        if (e instanceof HttpError && e.code === "name_taken") return false;
        throw e;
      }
    };
    if (await libre(base)) return base;
    for (const n of [4, 8]) {
      const nom = `${[...base].slice(0, 19 - n).join("")}-${id.slice(0, n)}`;
      if (await libre(nom)) return nom;
    }
    return `P-${id.slice(0, 18)}`;
  }

  /** Remet à jour le pseudo du joueur (le crée si `creer`) ; rend le pseudo, ou `null` s'il n'existe pas et n'est pas à créer. */
  async function majJoueur(id: string, username: string, creer: boolean): Promise<string | null> {
    const deja = synchronise.get(id);
    if (deja && deja.username === username) return deja.nom;
    const connu = await players.find(id);
    if (!connu && !creer) return null;
    const nom = await pseudoPour(id, username);
    if (!connu || connu.name !== nom) {
      await players.save(id, nom, connu);
      for (const g of instances) await g.instance.onRename?.(id, nom);
    }
    if (synchronise.size > 5_000) synchronise.clear();
    synchronise.set(id, { username, nom });
    return nom;
  }

  async function verifier(req: Request, info: RequestInfo): Promise<{ jeton: JetonCG; id: string } | null> {
    const brut = jetonDe(req);
    if (brut === null) return null;
    await platform.readHitAddress(info, "cgv", CG_VERIFICATIONS_PAR_ADRESSE);
    const jeton = await lireJeton(brut, cles, now);
    return { jeton, id: await joueurDeCompte(jeton.userId) };
  }

  /**
   * Une requête vers un jeu : `X-Player-Id` retiré, puis, avec un jeton valide **pour ce jeu**, remplacé par la référence du compte (et, pour un envoi, `playerId` et `name` du corps
   * remplacés : le pseudo est celui du compte). Sans jeton : une lecture passe en invité ; une écriture est refusée (`401 cg_token_invalid`).
   */
  async function entrer(req: Request, info: RequestInfo, code: string): Promise<Request> {
    const ecriture = req.method !== "GET" && req.method !== "HEAD";
    const headers = new Headers(req.headers);
    headers.delete("x-player-id");
    // Lot PCG1 : l'ancien `?player=` de Track (lot 32) ne dit pas non plus qui lit ici.
    const adresse = new URL(req.url);
    const sansPlayer = adresse.searchParams.has("player");
    if (sansPlayer) adresse.searchParams.delete("player");
    const lecture = (h: Headers) => (sansPlayer ? new Request(adresse.toString(), { method: req.method, headers: h }) : new Request(req, { headers: h }));
    const v = await verifier(req, info);
    if (!v) {
      if (ecriture) throw refuse("absent");
      return lecture(headers);
    }
    if (v.jeton.gameId !== gameIdDe.get(code)) throw new HttpError(403, "cg_wrong_game", "Ce jeton est celui d'un autre jeu");
    await majJoueur(v.id, v.jeton.username, ecriture);
    headers.set("x-player-id", v.id);
    if (!ecriture) return lecture(headers);
    const corps = await readJson(req); // même limite de taille que partout
    delete corps.name;
    corps.playerId = v.id;
    headers.delete("content-length");
    return new Request(adresse.toString(), { method: req.method, headers, body: JSON.stringify(corps) });
  }

  /** `POST /api/cg/session` : le jeton est vérifié (pour le premier jeu servi qui le reconnaît), le pseudo remis à jour, `{ pseudo, photo }` rendus. `undefined` : autre chemin. */
  async function route(path: string, req: Request, info: RequestInfo): Promise<unknown> {
    if (path !== CG_SESSION) return undefined;
    if (req.method !== "POST") throw new HttpError(405, "method_not_allowed", "POST attendu");
    const v = await verifier(req, info);
    if (!v) throw refuse("absent");
    if (!Object.values(config.jeux).includes(v.jeton.gameId)) throw new HttpError(403, "cg_wrong_game", "Ce jeton est celui d'un autre jeu");
    const pseudo = (await majJoueur(v.id, v.jeton.username, false)) ?? (await pseudoPour(v.id, v.jeton.username));
    return { pseudo, photo: v.jeton.profilePictureUrl };
  }

  return { sert, cheminServi, tacheServie, entrer, route, jeux: Object.keys(config.jeux), oublier: () => synchronise.clear() };
}
