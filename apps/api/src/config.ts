import { parseDay } from "@cdj/core";
import { lireListeAdresses } from "./adminGoogle";

/**
 * Configuration du serveur Node d'après les variables d'environnement : pure et testée (`server.ts` ne fait que l'appliquer).
 *
 *   PORT (8787 ; Cloud Run le fournit) · NODE_ENV=production (image Docker)
 *   TURSO_DATABASE_URL + TURSO_AUTH_TOKEN : base libSQL / Turso ; sans elles, SQLite local (`DB_PATH`)
 *   ALLOWED_ORIGINS : origines CORS, séparées par des virgules ou des points-virgules (obligatoire en production)
 *   ADMIN_TOKEN (≥ 16 caractères) · RATE_SALT (≥ 16 caractères, obligatoire en production) · TRUST_PROXY (nombre de proxys de confiance ; 1 sur Cloud Run)
 *   ENVIRONMENT : `production` | `recette` | `local` (lot R1 de la plateforme) ; absente : `production` si NODE_ENV=production, sinon `local`
 *   SALON_MINUTES : tests, essais locaux et recette seulement, refusée en production
 *   TEST_CLOCK_OFFSET_MS : décalage (ms, entier) ajouté à l'heure réelle : l'horloge du serveur avance en temps réel mais à une date choisie ; tests et recette seulement, refusée en production
 *   LANCEMENT_PREMIER_JOUR : lot R8 — AAAA-MM-JJ, déplace la journée n° 1 de la recette (essayer « Journée n° 1 » un autre jour) ; recette et local seulement, refusée en production
 *   PEER_FACTOR : lot R5 — l'adresse de connexion compte dans chaque limite par adresse à `limite × PEER_FACTOR` (0 à 100, défaut 10 ; 0 = coupé)
 *   GIT_SHA, K_REVISION, K_SERVICE : posées par le déploiement / Cloud Run
 *   Lot N1 (panneau d'administration, `/admin/`) : ADMIN_GOOGLE_CLIENT_ID (identifiant client OAuth, public) · ADMIN_EMAILS (secret `cdj-admin-emails` : adresses permises) ·
 *   ADMIN_SESSION_KEY (secret `cdj-admin-session-key`, 32 caractères au moins) · RELEASE_TAG (étiquette `prod-…` de la mise en production) ·
 *   Lot CG0 (mode CrazyGames, service à part) : CRAZYGAMES_JEUX (`jump=<identifiant du jeu sur CrazyGames>`, `track=…` (lot PCG1), plusieurs séparés par des virgules : active le mode) ·
 *   CRAZYGAMES_JWKS_URL (autre adresse des clés : recette et local seulement) · CRAZYGAMES_JWKS_TEST (clés en JSON, **tests locaux et CI seulement — refusée en ligne**)
 *   ADMIN_FAKE_VERIFIER=1 : vérificateur factice, **tests locaux et CI seulement — le serveur refuse de démarrer en production et en recette s'il la voit**
 *
 * Règle des noms de base (lot R1) : en `recette`, le nom de la base doit contenir « recette » ; en `production`, il ne doit pas le contenir.
 * Une protection de base contre l'erreur de branchement (le service de recette sur la base des joueurs, ou l'inverse).
 */
export type Environment = "production" | "recette" | "local";

/** Le mot que le nom d'une base de recette contient toujours, et celui d'une base de production jamais. */
export const RECETTE_MARK = "recette";

export interface ServerConfig {
  port: number;
  /** Règles d'un serveur en ligne (NODE_ENV=production, posée par l'image Docker, ou ENVIRONMENT=production) : vrai aussi en recette. */
  production: boolean;
  /** `production`, `recette` (serveur de recette : horloge de test et Salon court permis) ou `local`. */
  environment: Environment;
  /** Base : Turso / libSQL (`turso`) ou SQLite local (`sqlite`). */
  db: { kind: "turso"; url: string; authToken?: string } | { kind: "sqlite"; path: string };
  allowedOrigins?: string[];
  /** Ancien réglage à origine unique (`ALLOW_ORIGIN`), gardé pour les installations existantes. */
  allowOrigin?: string;
  rateSalt: string;
  adminToken?: string;
  trustProxy: number;
  /** Lot R5 : multiple de chaque limite par adresse appliqué à l'adresse de connexion (`PEER_FACTOR`, 0 = coupé). */
  peerFactor: number;
  salonMinutes?: number;
  /** Décalage (ms) de l'horloge de test du serveur (`TEST_CLOCK_OFFSET_MS`) ; absent : heure réelle. */
  testClockOffsetMs?: number;
  revision?: string;
  /** Lot R8 : la journée n° 1 réglée par `LANCEMENT_PREMIER_JOUR` (jours depuis 1970) ; absent : la date de `config/lancement.json`. */
  premierJourDuJour?: number;
  /** Lot CG0 : le mode CrazyGames (service à part) ; absent : le serveur de Du Jour. */
  crazygames?: ConfigCrazyGamesServeur;
  /** Lot N1 : le panneau d'administration (voir `ApiOptions.admin`). */
  admin: {
    clientId?: string;
    emails: string[];
    sessionKey?: string;
    fakeVerifier: boolean;
    releaseTag?: string;
    commit?: string;
    /** Ce que le journal de démarrage dit d'une configuration incomplète (jamais une valeur secrète, ni une adresse). */
    avertissements: string[];
  };
}

/** Lot CG0 : le mode CrazyGames (`CRAZYGAMES_JEUX`), absent : le serveur de Du Jour. */
export interface ConfigCrazyGamesServeur {
  jeux: Record<string, string>;
  jwksUrl?: string;
  jwksFixe?: unknown;
}

export class ConfigError extends Error {}

/** Lot CG0 : `jump=20267,tower=20268` → `{ jump: "20267", tower: "20268" }` ; chaque jeu une seule fois, identifiant fait de lettres, chiffres, `_` et `-`. */
export function lireJeuxCrazyGames(brut: string | undefined): Record<string, string> | undefined {
  const texte = brut?.trim();
  if (!texte) return undefined;
  const jeux: Record<string, string> = {};
  for (const part of texte.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^([a-z][a-z0-9]*)=([A-Za-z0-9_-]{1,64})$/.exec(part);
    if (!m) throw new ConfigError(`CRAZYGAMES_JEUX : « ${part} » n'est pas de la forme <jeu>=<identifiant du jeu sur CrazyGames> (jump=20267).`);
    if (m[1]! in jeux) throw new ConfigError(`CRAZYGAMES_JEUX : le jeu « ${m[1]} » est donné deux fois.`);
    jeux[m[1]!] = m[2]!;
  }
  return jeux;
}

/** Lot R7 : ce que le journal de démarrage dit d'un `ADMIN_TOKEN` faible (jamais sa valeur) ; `null` : rien à dire (absent, ou d'au moins 32 caractères). */
export function adminTokenWarning(token: string | undefined): string | null {
  if (token === undefined || token === "") return null;
  if (token.length < 16) return "ADMIN_TOKEN trop court (16 caractères au moins) : l'administration est désactivée";
  if (token.length < 32) return "ADMIN_TOKEN de moins de 32 caractères : en générer un plus long (openssl rand -hex 24)";
  return null;
}

type Env = Record<string, string | undefined>;

/**
 * Nom de la base visée : premier élément du nom d'hôte pour une base distante (Turso : `<base>-<organisation>.turso.io`), nom du fichier
 * pour une base locale (`file:…`, `DB_PATH`). En minuscules.
 */
export function databaseName(location: string): string {
  const loc = location.trim();
  if (loc === ":memory:") return loc;
  const remote = /^(?:libsql|https?|wss?):\/\/([^/:?#]+)/i.exec(loc);
  if (remote) return remote[1]!.split(".")[0]!.toLowerCase();
  const path = loc.replace(/^file:/i, "").replace(/[?#].*$/, "");
  return (path.split(/[\\/]/).pop() ?? path).toLowerCase();
}

/** Où pointe la base d'après l'environnement : Turso / libSQL, sinon le fichier SQLite local (même règle que `readConfig`). */
function databaseLocation(env: Env): string {
  return env.TURSO_DATABASE_URL?.trim() || (env.DB_PATH ?? "./data/cdj.sqlite");
}

/** L'environnement déclaré (`ENVIRONMENT`), ou déduit de `NODE_ENV` quand il est absent (les déploiements d'avant le lot R1). */
export function readEnvironment(env: Env): Environment {
  const raw = env.ENVIRONMENT?.trim();
  if (!raw) return env.NODE_ENV === "production" ? "production" : "local";
  if (raw === "production" || raw === "recette" || raw === "local") return raw;
  throw new ConfigError(`ENVIRONMENT : « production », « recette » ou « local » attendu, reçu « ${raw} ».`);
}

/**
 * La règle des noms de base : en recette, la base doit s'appeler « …recette… » ; en production, jamais. Lève `ConfigError` sinon.
 * Le serveur (`readConfig`) et `npm run recette:seed` l'appliquent.
 */
export function assertDatabaseMatches(environment: Environment, location: string): void {
  const name = databaseName(location);
  if (environment === "recette" && !name.includes(RECETTE_MARK)) {
    throw new ConfigError(`ENVIRONMENT=recette, mais le nom de la base (« ${name} ») ne contient pas « ${RECETTE_MARK} » : le serveur de recette ne doit jamais toucher la base des joueurs. Vérifie TURSO_DATABASE_URL.`);
  }
  if (environment === "production" && name.includes(RECETTE_MARK)) {
    throw new ConfigError(`Production, mais le nom de la base (« ${name} ») contient « ${RECETTE_MARK} » : c'est la base de recette. Vérifie TURSO_DATABASE_URL (et ENVIRONMENT).`);
  }
}

/**
 * `npm run recette:seed` : la base visée, seulement si `ENVIRONMENT=recette` et que son nom contient « recette ». Lève `ConfigError` sinon
 * (jamais de joueurs fictifs dans la base des joueurs).
 */
export function recetteSeedTarget(env: Env): { kind: "turso"; url: string; authToken?: string } | { kind: "sqlite"; path: string } {
  if (env.ENVIRONMENT?.trim() !== "recette") {
    throw new ConfigError("recette:seed ne tourne qu'avec ENVIRONMENT=recette (et la base de recette) : il écrit des joueurs fictifs, jamais dans la production.");
  }
  assertDatabaseMatches("recette", databaseLocation(env));
  const turso = env.TURSO_DATABASE_URL?.trim();
  return turso ? { kind: "turso", url: turso, authToken: env.TURSO_AUTH_TOKEN?.trim() || undefined } : { kind: "sqlite", path: env.DB_PATH ?? "./data/cdj.sqlite" };
}

export function readConfig(env: Env): ServerConfig {
  const environment = readEnvironment(env);
  const recette = environment === "recette";
  // ENVIRONMENT=production applique les règles de la production même sans NODE_ENV (l'image Docker pose NODE_ENV=production, recette comprise).
  const production = env.NODE_ENV === "production" || environment === "production";
  const onCloudRun = !!env.K_SERVICE;
  const turso = env.TURSO_DATABASE_URL?.trim();
  const authToken = env.TURSO_AUTH_TOKEN?.trim() || undefined;

  const port = Number(env.PORT ?? 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new ConfigError(`PORT invalide : ${env.PORT}`);

  if (env.ENVIRONMENT?.trim() === "local" && onCloudRun) {
    throw new ConfigError("ENVIRONMENT=local sur Cloud Run : un service déployé est « production » ou « recette ».");
  }

  let salonMinutes: number | undefined;
  if (env.SALON_MINUTES) {
    if (production && !recette) {
      throw new ConfigError("SALON_MINUTES est réglée alors que le serveur tourne en production (NODE_ENV=production) : elle sert aux essais locaux, aux tests et à la recette, jamais en ligne. Supprime la variable.");
    }
    salonMinutes = Number(env.SALON_MINUTES);
  }

  let testClockOffsetMs: number | undefined;
  if (env.TEST_CLOCK_OFFSET_MS) {
    if ((production || onCloudRun) && !recette) {
      throw new ConfigError("TEST_CLOCK_OFFSET_MS est réglée alors que le serveur tourne en production : elle décale le jour des tests et de la recette, jamais en ligne. Supprime la variable.");
    }
    testClockOffsetMs = Number(env.TEST_CLOCK_OFFSET_MS);
    if (!Number.isSafeInteger(testClockOffsetMs)) throw new ConfigError(`TEST_CLOCK_OFFSET_MS : un nombre entier de millisecondes attendu, reçu : ${env.TEST_CLOCK_OFFSET_MS}`);
  }

  let premierJourDuJour: number | undefined;
  if (env.LANCEMENT_PREMIER_JOUR?.trim()) {
    if (environment === "production" || (production && !recette)) {
      throw new ConfigError("LANCEMENT_PREMIER_JOUR est réglée alors que le serveur tourne en production : la date du lancement est celle de config/lancement.json, jamais une variable. Supprime la variable.");
    }
    const jour = parseDay(env.LANCEMENT_PREMIER_JOUR.trim());
    if (jour === null) throw new ConfigError(`LANCEMENT_PREMIER_JOUR : une date AAAA-MM-JJ attendue, reçu : ${env.LANCEMENT_PREMIER_JOUR}`);
    premierJourDuJour = jour;
  }

  if (!turso && onCloudRun) {
    throw new ConfigError("TURSO_DATABASE_URL manque : sur Cloud Run le disque est effacé à chaque redémarrage, une base locale perdrait tous les temps.");
  }
  if (turso && !/^(libsql|https?|file|wss?):/.test(turso) && turso !== ":memory:") {
    throw new ConfigError("TURSO_DATABASE_URL doit commencer par libsql://, https:// (ou file: en local).");
  }
  if (environment !== "local") assertDatabaseMatches(environment, databaseLocation(env));

  // Virgule, point-virgule ou espace : le déploiement passe la liste par une variable où la virgule gêne.
  const origins = env.ALLOWED_ORIGINS?.split(/[,;\s]+/).filter(Boolean);
  if (production && !origins?.length && !env.ALLOW_ORIGIN) {
    throw new ConfigError("ALLOWED_ORIGINS manque : en production, donne l'adresse du jeu (https://<compte>.github.io), ou * pour tout autoriser.");
  }
  for (const o of origins ?? []) {
    if (o !== "*" && !/^https?:\/\/[^/\s]+$/.test(o.replace(/\/+$/, ""))) {
      throw new ConfigError(`ALLOWED_ORIGINS : « ${o} » n'est pas une origine (https://hôte, sans chemin).`);
    }
  }

  if (production && (env.RATE_SALT ?? "").length < 16) {
    throw new ConfigError("RATE_SALT manque (16 caractères au moins) : sans sel, les adresses hachées du limiteur de débit se retrouveraient par essais. Secret Cloud Run, jamais dans le dépôt.");
  }

  const trust = env.TRUST_PROXY === undefined || env.TRUST_PROXY === "" ? 0 : Number(env.TRUST_PROXY);
  if (!Number.isInteger(trust) || trust < 0 || trust > 5) throw new ConfigError(`TRUST_PROXY : un nombre de proxys entre 0 et 5 (reçu : ${env.TRUST_PROXY})`);

  const peer = env.PEER_FACTOR === undefined || env.PEER_FACTOR === "" ? 10 : Number(env.PEER_FACTOR);
  if (!Number.isInteger(peer) || peer < 0 || peer > 100) throw new ConfigError(`PEER_FACTOR : un entier de 0 (coupé) à 100 (reçu : ${env.PEER_FACTOR})`);

  // Lot N1 : le vérificateur factice ne sert qu'en local et en CI. Le voir en production, en recette ou sur Cloud Run arrête le serveur (jamais un panneau ouvert à n'importe qui).
  const fakeVerifier = /^(1|true)$/i.test(env.ADMIN_FAKE_VERIFIER?.trim() ?? "");
  if (env.ADMIN_FAKE_VERIFIER?.trim() && !fakeVerifier && env.ADMIN_FAKE_VERIFIER.trim() !== "0") {
    throw new ConfigError(`ADMIN_FAKE_VERIFIER : « 1 » attendu (ou rien), reçu « ${env.ADMIN_FAKE_VERIFIER} ».`);
  }
  if (fakeVerifier && (production || recette || environment !== "local" || onCloudRun)) {
    throw new ConfigError("ADMIN_FAKE_VERIFIER est réglée alors que le serveur tourne en production ou en recette : ce vérificateur factice accepterait n'importe quelle connexion au panneau d'administration. Il sert aux essais locaux et à la CI, jamais en ligne. Supprime la variable.");
  }
  // Lot CG0 : le mode CrazyGames. Les clés de test et une autre adresse de clés ne servent jamais en ligne : un jeton signé par qui l'on veut ouvrirait n'importe quel compte.
  const cgJeux = lireJeuxCrazyGames(env.CRAZYGAMES_JEUX);
  let crazygames: ConfigCrazyGamesServeur | undefined;
  const cgJwksUrl = env.CRAZYGAMES_JWKS_URL?.trim() || undefined;
  const cgJwksTest = env.CRAZYGAMES_JWKS_TEST?.trim() || undefined;
  if (cgJwksUrl || cgJwksTest) {
    if (!cgJeux) throw new ConfigError("CRAZYGAMES_JWKS_URL / CRAZYGAMES_JWKS_TEST sans CRAZYGAMES_JEUX : le mode CrazyGames n'est pas actif.");
    if (environment === "production" || (onCloudRun && !recette)) throw new ConfigError("CRAZYGAMES_JWKS_URL et CRAZYGAMES_JWKS_TEST sont réglées alors que le serveur tourne en production : les clés qui signent les jetons sont celles de CrazyGames, jamais une variable. Supprime-les.");
    if (cgJwksTest && (production || recette || onCloudRun)) throw new ConfigError("CRAZYGAMES_JWKS_TEST est réglée alors que le serveur tourne en ligne : elle accepterait des jetons signés par n'importe qui. Elle sert aux essais locaux et à la CI, jamais en ligne. Supprime la variable.");
    if (cgJwksUrl && !/^https:\/\/[^\s/]+(\/\S*)?$/.test(cgJwksUrl)) throw new ConfigError("CRAZYGAMES_JWKS_URL : une adresse https:// attendue.");
  }
  if (cgJeux) {
    let jwksFixe: unknown;
    if (cgJwksTest) {
      try {
        jwksFixe = JSON.parse(cgJwksTest);
      } catch {
        throw new ConfigError("CRAZYGAMES_JWKS_TEST : un JSON (JWKS) attendu.");
      }
    }
    crazygames = { jeux: cgJeux, jwksUrl: cgJwksUrl, jwksFixe };
  }
  const avertissements: string[] = [];
  const clientId = env.ADMIN_GOOGLE_CLIENT_ID?.trim() || undefined;
  if (clientId && !/^[A-Za-z0-9._-]{8,120}\.apps\.googleusercontent\.com$/.test(clientId)) {
    throw new ConfigError("ADMIN_GOOGLE_CLIENT_ID : un identifiant client Google (…apps.googleusercontent.com) attendu.");
  }
  const emails = lireListeAdresses(env.ADMIN_EMAILS);
  const emailsBruts = (env.ADMIN_EMAILS ?? "").split(/[,;\s]+/).filter(Boolean).length;
  if (emailsBruts > emails.length) avertissements.push(`ADMIN_EMAILS : ${emailsBruts - emails.length} entrée(s) ignorée(s), ce ne sont pas des adresses`);
  const sessionKey = env.ADMIN_SESSION_KEY?.trim() || undefined;
  if (sessionKey && sessionKey.length < 32) avertissements.push("ADMIN_SESSION_KEY trop courte (32 caractères au moins) : le panneau d'administration est désactivé");
  if (emails.length > 0 && !clientId && !fakeVerifier) avertissements.push("ADMIN_EMAILS sans ADMIN_GOOGLE_CLIENT_ID : le panneau d'administration est désactivé");
  const releaseTag = /^prod-\d{4}-\d{2}-\d{2}-\d{4}$/.test(env.RELEASE_TAG?.trim() ?? "") ? env.RELEASE_TAG!.trim() : undefined;
  const commit = /^[0-9a-f]{7,40}$/.test(env.GIT_SHA?.trim() ?? "") ? env.GIT_SHA!.trim() : undefined;

  return {
    port,
    production,
    environment,
    db: turso ? { kind: "turso", url: turso, authToken } : { kind: "sqlite", path: env.DB_PATH ?? "./data/cdj.sqlite" },
    allowedOrigins: origins?.length ? origins : undefined,
    allowOrigin: env.ALLOW_ORIGIN,
    rateSalt: env.RATE_SALT ?? "",
    adminToken: env.ADMIN_TOKEN,
    trustProxy: trust,
    peerFactor: peer,
    salonMinutes,
    testClockOffsetMs,
    revision: env.K_REVISION ?? env.GIT_SHA,
    premierJourDuJour,
    crazygames,
    admin: { clientId, emails, sessionKey: sessionKey && sessionKey.length >= 32 ? sessionKey : undefined, fakeVerifier, releaseTag, commit, avertissements },
  };
}
