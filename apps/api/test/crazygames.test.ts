import { beforeAll, describe, expect, it } from "vitest";
import { daysFromCivil, formatDay } from "@cdj/core";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, dailyLevel, type DailyLevel } from "@cdj/jump-sim";
import { CG_RELECTURE_MIN_MS, joueurDeCompte, lireJeton, creerCles } from "../src/crazygames";
import { ConfigError, lireJeuxCrazyGames, readConfig } from "../src/config";
import { DAY_MS, makeApi, parisDayStart, playerId, TEST_DB } from "./helpers";

// Lot CG0 (plateforme) : le mode CrazyGames du serveur (`src/crazygames.ts`). Les jetons sont signés ici par une paire de clés de test (RS256, comme ceux de CrazyGames) ; le mode ne sert
// que les routes de Jump, le joueur est celui du jeton, jamais un identifiant d'appareil. SQLite et libSQL.

const DAY = daysFromCivil(2026, 10, 30);
const DATE = formatDay(DAY);
const NOON = parisDayStart(DAY) + 12 * 3_600_000;
const GAME_ID = "20267";

let D: DailyLevel;
beforeAll(() => {
  D = dailyLevel(DAY);
}, 60_000);

const b64url = (data: Uint8Array | string): string => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function paire(kid: string) {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid, use: "sig", alg: "RS256" };
  return { kid, privee: kp.privateKey, jwk };
}
type Paire = Awaited<ReturnType<typeof paire>>;

async function signer(p: Paire, charge: Record<string, unknown>, entete: Record<string, unknown> = {}): Promise<string> {
  const tete = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: p.kid, ...entete }));
  const corps = b64url(JSON.stringify(charge));
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", p.privee, new TextEncoder().encode(`${tete}.${corps}`)));
  return `${tete}.${corps}.${b64url(sig)}`;
}

const jeton = (p: Paire, o: { userId?: string; username?: string; gameId?: string; exp?: number; photo?: string } = {}, entete: Record<string, unknown> = {}) =>
  signer(p, { userId: o.userId ?? "UOuZBKgjwpY9k4TSBB2NPugbsHD3", gameId: o.gameId ?? GAME_ID, username: o.username ?? "RustyCake.ZU9H", profilePictureUrl: o.photo ?? "https://images.crazygames.com/userportal/avatars/16.png", iat: NOON / 1000, exp: o.exp ?? NOON / 1000 + 3600 }, entete);

const auth = (t: string) => ({ headers: { Authorization: `Bearer ${t}` } });

async function cgApi(cles: Paire[], extra: Record<string, unknown> = {}) {
  const t = await makeApi({ seed: false, environment: "recette", crazygames: { jeux: { jump: GAME_ID }, jwksFixe: { keys: cles.map((c) => c.jwk) } }, ...extra });
  t.clock.now = NOON;
  return t;
}

const body = (extra: Record<string, unknown> = {}) => ({ levelId: D.id, simVersion: JUMP_SIM_VERSION, generatorVersion: JUMP_GENERATOR_VERSION, replay: D.code, ...extra });

describe(`les jetons (${TEST_DB})`, () => {
  it("accepte un jeton RS256 valide, refuse la signature d'une autre clé, l'expiration, un autre algorithme et une forme illisible", async () => {
    const [a, autre] = [await paire("ingame-auth"), await paire("ingame-auth")];
    const cles = creerCles({ fixe: { keys: [a.jwk] }, now: () => NOON });
    expect(await lireJeton(await jeton(a), cles, () => NOON)).toMatchObject({ userId: "UOuZBKgjwpY9k4TSBB2NPugbsHD3", gameId: GAME_ID, username: "RustyCake.ZU9H" });
    const refus = async (t: string) => expect(lireJeton(t, cles, () => NOON)).rejects.toMatchObject({ status: 401, code: "cg_token_invalid" });
    await refus(await jeton(autre)); // signé par quelqu'un d'autre
    await refus(await jeton(a, { exp: NOON / 1000 - 1 })); // expiré
    await refus(await jeton(a, {}, { alg: "none" })); // jamais « none »
    await refus(await jeton(a, {}, { alg: "HS256" })); // jamais HS256 (la clé publique prise pour un secret)
    await refus("pas.un.jeton!");
    await refus("a.b");
    await refus("");
    await refus("x".repeat(5_000));
    const [h, c, s] = (await jeton(a)).split(".");
    await refus(`${h}.${b64url(JSON.stringify({ userId: "pirate", gameId: GAME_ID, exp: NOON / 1000 + 3600 }))}.${s}`); // charge changée, signature gardée
    expect(c).toBeTruthy();
  });

  it("relit les clés quand une vérification échoue (une rotation), au plus une fois par minute", async () => {
    const [ancienne, nouvelle] = [await paire("ingame-auth"), await paire("ingame-auth")];
    let courante = ancienne;
    let lectures = 0;
    const t = { now: NOON };
    const cles = creerCles({
      now: () => t.now,
      fetch: (async () => {
        lectures++;
        return new Response(JSON.stringify({ keys: [courante.jwk] }));
      }) as typeof fetch,
    });
    await lireJeton(await jeton(ancienne), cles, () => t.now);
    expect(lectures).toBe(1);
    await lireJeton(await jeton(ancienne), cles, () => t.now);
    expect(lectures).toBe(1); // en mémoire
    courante = nouvelle; // CrazyGames change de clé
    t.now += CG_RELECTURE_MIN_MS + 1;
    await lireJeton(await jeton(nouvelle), cles, () => t.now);
    expect(lectures).toBe(2);
    // Un flot de faux jetons ne fait pas relire les clés à chaque fois.
    const intrus = await paire("ingame-auth");
    for (let i = 0; i < 5; i++) await expect(lireJeton(await jeton(intrus), cles, () => t.now)).rejects.toMatchObject({ code: "cg_token_invalid" });
    expect(lectures).toBeLessThanOrEqual(3);
  });

  it("des clés injoignables sans clé gardée : 503, pas un faux « jeton invalide »", async () => {
    const a = await paire("ingame-auth");
    const cles = creerCles({ now: () => NOON, fetch: (async () => new Response("", { status: 500 })) as typeof fetch });
    await expect(lireJeton(await jeton(a), cles, () => NOON)).rejects.toMatchObject({ status: 503, code: "busy" });
  });

  it("la référence du joueur ne dépend que du compte, au format d'un identifiant, et n'est pas le compte lui-même", async () => {
    const id = await joueurDeCompte("UOuZBKgjwpY9k4TSBB2NPugbsHD3");
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(await joueurDeCompte("UOuZBKgjwpY9k4TSBB2NPugbsHD3")).toBe(id);
    expect(await joueurDeCompte("un-autre")).not.toBe(id);
  });
});

describe(`le service CrazyGames (${TEST_DB})`, () => {
  it("un envoi avec un jeton valide classe le joueur sous le pseudo de son compte ; le corps ne peut ni changer le pseudo ni le joueur", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    const r = await t.call("POST", "/api/jump/submit", body({ name: "Imposteur", playerId: playerId(9) }), auth(await jeton(a)));
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, rank: 1, participants: 1 });
    expect(r.body.board.top[0]).toMatchObject({ name: "RustyCake.ZU9H", rank: 1 });
    const id = await joueurDeCompte("UOuZBKgjwpY9k4TSBB2NPugbsHD3");
    expect(await t.db.first("SELECT name FROM players WHERE id = ?", [id])).toEqual({ name: "RustyCake.ZU9H" });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 1 }); // « Imposteur » et playerId(9) n'existent pas
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_results WHERE player_id = ?", [playerId(9)])).toEqual({ n: 0 });
  });

  it("sans jeton valide, un envoi est refusé (401 cg_token_invalid) ; un X-Player-Id d'appareil ne vaut rien", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    expect((await t.call("POST", "/api/jump/submit", body({ name: "Invité" }))).body).toEqual({ error: "cg_token_invalid" });
    const avecId = await t.call("POST", "/api/jump/submit", body({ name: "Invité", playerId: playerId(1) }), { headers: { "X-Player-Id": playerId(1) } });
    expect([avecId.status, avecId.body.error]).toEqual([401, "cg_token_invalid"]);
    const expire = await t.call("POST", "/api/jump/submit", body(), auth(await jeton(a, { exp: NOON / 1000 - 10 })));
    expect([expire.status, expire.body.error]).toEqual([401, "cg_token_invalid"]);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_results")).toEqual({ n: 0 });
  });

  it("un jeton d'un autre jeu est refusé : 403 cg_wrong_game", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    const r = await t.call("POST", "/api/jump/submit", body(), auth(await jeton(a, { gameId: "99999" })));
    expect([r.status, r.body.error]).toEqual([403, "cg_wrong_game"]);
    const s = await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a, { gameId: "99999" })));
    expect([s.status, s.body.error]).toEqual([403, "cg_wrong_game"]);
  });

  it("un invité lit le classement (sans ligne à lui) ; un connecté y voit la sienne", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    await t.call("POST", "/api/jump/submit", body(), auth(await jeton(a)));
    const invite = await t.call("GET", `/api/jump/day/${DATE}/board`);
    expect(invite.status).toBe(200);
    expect(invite.body).toMatchObject({ participants: 1, me: null });
    expect(invite.body.top[0].name).toBe("RustyCake.ZU9H");
    const moi = await t.call("GET", `/api/jump/day/${DATE}/board`, undefined, auth(await jeton(a)));
    expect(moi.body.me).toMatchObject({ rank: 1, name: "RustyCake.ZU9H" });
    // Une réponse propre au joueur varie selon le jeton, pas selon un identifiant d'appareil.
    expect(moi.headers.get("vary") ?? "").toContain("Authorization");
    expect(moi.headers.get("vary") ?? "").not.toContain("X-Player-Id");
    // Un jeton faux sur une lecture est refusé aussi (le jeu en demande un nouveau), il ne passe pas en invité.
    const faux = await t.call("GET", `/api/jump/day/${DATE}/board`, undefined, auth("x.y.z"));
    expect(faux.status).toBe(401);
  });

  it("le pseudo suit le compte : changé à la session suivante ; un pseudo déjà pris ou interdit est remplacé, jamais refusé", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    await t.call("POST", "/api/jump/submit", body(), auth(await jeton(a, { username: "Premier.Nom" })));
    const s1 = await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a, { username: "Nouveau.Nom" })));
    expect(s1.body).toEqual({ pseudo: "Nouveau.Nom", photo: "https://images.crazygames.com/userportal/avatars/16.png" });
    const id = await joueurDeCompte("UOuZBKgjwpY9k4TSBB2NPugbsHD3");
    expect(await t.db.first("SELECT name FROM players WHERE id = ?", [id])).toEqual({ name: "Nouveau.Nom" });
    // Un autre compte avec le même nom : suffixe de sa référence.
    const b = await t.call("POST", "/api/jump/submit", body(), auth(await jeton(a, { userId: "autre-compte", username: "Nouveau.Nom" })));
    expect(b.status, JSON.stringify(b.body)).toBe(200);
    const nom = (await t.db.first<{ name: string }>("SELECT name FROM players WHERE id = ?", [await joueurDeCompte("autre-compte")]))!.name;
    expect(nom).toMatch(/^Nouveau\.Nom-[0-9a-f]{4}$/);
    expect(nom.length).toBeLessThanOrEqual(20);
    // Un nom qui ne passe pas les règles du jeu : un nom neutre.
    const c = await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a, { userId: "troisieme", username: "<script>" })));
    expect(c.body.pseudo).toBe("Player");
    // La photo n'est rendue que si c'est une adresse https.
    expect((await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a, { photo: "javascript:alert(1)" })))).body.photo).toBeNull();
  });

  it("une session sans jeton : 401 ; la session ne crée aucun joueur", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    expect((await t.call("POST", "/api/cg/session")).body).toEqual({ error: "cg_token_invalid" });
    expect((await t.call("GET", "/api/cg/session", undefined, auth(await jeton(a)))).status).toBe(405);
    expect((await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a)))).status).toBe(200);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 0 });
  });

  it("ne sert que les routes du jeu : portail, amis, groupes, retours, avatars, nouveautés, administration, identité d'appareil et DailyTrack répondent 404", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    const jt = auth(await jeton(a));
    for (const [m, p] of [
      ["GET", "/api/portail/jour"],
      ["GET", "/api/portail/classement"],
      ["GET", "/api/amis"],
      ["GET", "/api/groupes"],
      ["POST", "/api/retours"],
      ["GET", "/api/avatar"],
      ["GET", "/api/avatars/abc"],
      ["GET", "/api/nouveautes"],
      ["GET", "/api/annonce"],
      ["GET", "/api/jeux"],
      ["GET", "/api/admin/overview"],
      ["POST", "/api/admin/effacer"],
      ["PUT", "/api/player"],
      ["GET", "/api/name?name=Essai"],
      ["GET", "/api/me"],
      ["POST", "/api/me/code"],
      ["GET", `/api/day/${DATE}`],
      ["POST", "/api/submit"],
      ["GET", "/api/planning"],
      ["GET", "/api/garage"],
      ["GET", "/api/salon"],
      ["GET", "/api/tower/info"],
    ] as const) {
      const r = await t.call(m, p, m === "GET" ? undefined : {}, jt);
      expect([p, r.status, r.body.error]).toEqual([p, 404, "not_found"]);
    }
    // /api/health reste là, et le jeu servi répond.
    expect((await t.call("GET", "/api/health")).status).toBe(200);
    expect((await t.call("GET", "/api/jump/info")).status).toBe(200);
  });

  it("le serveur de Du Jour n'a ni mode ni route CrazyGames", async () => {
    const t = await makeApi({ seed: false, environment: "recette" });
    expect((await t.call("POST", "/api/cg/session")).status).toBe(404);
  });

  it("les jeux de DailyTrack ne se préparent pas, et rien n'est écrit pour un jeu non servi (aucune table de joueur de Du Jour remplie)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi([a]);
    await t.call("GET", `/api/jump/day/${DATE}`);
    t.clock.now += DAY_MS - 60_000;
    await t.call("GET", "/api/jump/info");
    expect(await t.db.first("SELECT COUNT(*) AS n FROM circuits")).toEqual({ n: 0 });
  });
});

describe("la configuration du mode CrazyGames", () => {
  it("lit `jeu=identifiant` (plusieurs, une fois chacun)", () => {
    expect(lireJeuxCrazyGames(undefined)).toBeUndefined();
    expect(lireJeuxCrazyGames(" ")).toBeUndefined();
    expect(lireJeuxCrazyGames("jump=20267")).toEqual({ jump: "20267" });
    expect(lireJeuxCrazyGames("jump=20267, tower=ab_12")).toEqual({ jump: "20267", tower: "ab_12" });
    for (const mauvais of ["jump", "jump=", "=1", "jump=1,jump=2", "Jump=1", "jump=a b!"]) expect(() => lireJeuxCrazyGames(mauvais), mauvais).toThrow(ConfigError);
  });

  it("en ligne, ni clés de test ni autre adresse de clés ; la recette peut changer l'adresse", () => {
    const base = { ENVIRONMENT: "production", NODE_ENV: "production", TURSO_DATABASE_URL: "libsql://daily-games-x.turso.io", ALLOWED_ORIGINS: "*", RATE_SALT: "0123456789abcdef0123", CRAZYGAMES_JEUX: "jump=20267" };
    expect(readConfig(base).crazygames).toEqual({ jeux: { jump: "20267" }, jwksUrl: undefined, jwksFixe: undefined });
    expect(() => readConfig({ ...base, CRAZYGAMES_JWKS_TEST: "{}" })).toThrow(/CRAZYGAMES_JWKS_TEST/);
    expect(() => readConfig({ ...base, CRAZYGAMES_JWKS_URL: "https://exemple.test/jwks.json" })).toThrow(/CRAZYGAMES_JWKS_URL/);
    const recette = { ...base, ENVIRONMENT: "recette", TURSO_DATABASE_URL: "libsql://daily-games-recette-x.turso.io" };
    expect(readConfig({ ...recette, CRAZYGAMES_JWKS_URL: "https://exemple.test/jwks.json" }).crazygames?.jwksUrl).toBe("https://exemple.test/jwks.json");
    expect(() => readConfig({ ...recette, CRAZYGAMES_JWKS_TEST: "{}" })).toThrow(/CRAZYGAMES_JWKS_TEST/);
    expect(() => readConfig({ ENVIRONMENT: "local", CRAZYGAMES_JWKS_URL: "https://exemple.test/x" })).toThrow(/CRAZYGAMES_JEUX/);
    expect(readConfig({ ENVIRONMENT: "local", CRAZYGAMES_JEUX: "jump=1", CRAZYGAMES_JWKS_TEST: '{"keys":[]}' }).crazygames?.jwksFixe).toEqual({ keys: [] });
    expect(readConfig({ ENVIRONMENT: "local" }).crazygames).toBeUndefined();
  });
});
