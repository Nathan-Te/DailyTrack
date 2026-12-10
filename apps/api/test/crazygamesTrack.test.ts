import { describe, expect, it } from "vitest";
import { formatDay } from "@cdj/core";
import { joueurDeCompte } from "../src/crazygames";
import { readConfig } from "../src/config";
import { DAY, DAY_MS, NOON, makeApi, pilotReplay, playerId, TEST_DB } from "./helpers";
import { auth, paire, signer, type Paire } from "./crazygamesAide";

// Lot PCG1 (plateforme) : Track sur le service CrazyGames (`CRAZYGAMES_JEUX=track=<identifiant>`). Le service sert le **Daily Challenge** de Track par ses routes historiques
// (circuit du jour, envoi rejoué, classement d'un jour, fantômes) avec les règles de Jump (joueur = compte CrazyGames, un invité lit sans écrire, jeton d'un autre jeu refusé) ;
// le reste de Track (Salon, Garage, planning, administration) répond 404. Règles : `docs/regles/racine/crazygames.md` (« Track sur le service »). SQLite et libSQL.

const DATE = formatDay(DAY);
const TRACK_ID = "30111";
const JUMP_ID = "20267";
const COMPTE = "UOuZBKgjwpY9k4TSBB2NPugbsHD3";

const jeton = (p: Paire, o: { userId?: string; username?: string; gameId?: string } = {}) =>
  signer(p, { userId: o.userId ?? COMPTE, gameId: o.gameId ?? TRACK_ID, username: o.username ?? "RustyCake.ZU9H", profilePictureUrl: null, iat: NOON / 1000, exp: NOON / 1000 + 3600 });

async function cgApi(p: Paire, jeux: Record<string, string> = { track: TRACK_ID }) {
  const t = await makeApi({ environment: "recette", crazygames: { jeux, jwksFixe: { keys: [p.jwk] } } });
  t.clock.now = NOON;
  return t;
}

describe(`Track sur le service CrazyGames (${TEST_DB})`, () => {
  it("un envoi avec un jeton valide est rejoué et classé sous le pseudo du compte ; le corps ne change ni le joueur ni le pseudo", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    const course = pilotReplay(DAY, 0.85);
    const r = await t.call("POST", "/api/submit", { date: DATE, replay: course.code, name: "Imposteur", playerId: playerId(9) }, auth(await jeton(a)));
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, rank: 1, participants: 1, ms: course.finishMs }); // le temps est celui du rejeu du serveur
    const id = await joueurDeCompte(COMPTE);
    expect(await t.db.first("SELECT name FROM players WHERE id = ?", [id])).toEqual({ name: "RustyCake.ZU9H" });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 1 });
    expect(await t.db.first("SELECT player_id, ms FROM results WHERE day = ?", [DAY])).toEqual({ player_id: id, ms: course.finishMs });
    // Une rediffusion fausse est refusée comme sur Du Jour : le serveur rejoue.
    const faux = await t.call("POST", "/api/submit", { date: DATE, replay: "pas une rediffusion" }, auth(await jeton(a)));
    expect([faux.status, faux.body.error]).toEqual([400, "invalid_replay"]);
  });

  it("un invité lit le circuit, le classement et les fantômes, et se fait refuser l'écriture (401 cg_token_invalid) ; ni X-Player-Id ni ?player= ne disent qui lit", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    const course = pilotReplay(DAY, 0.85);
    expect((await t.call("POST", "/api/submit", { date: DATE, replay: course.code }, auth(await jeton(a)))).status).toBe(200);
    const id = await joueurDeCompte(COMPTE);

    expect((await t.call("GET", `/api/day/${DATE}`)).status).toBe(200);
    const invite = await t.call("GET", `/api/day/${DATE}/leaderboard`);
    expect(invite.status).toBe(200);
    expect(invite.body).toMatchObject({ participants: 1, me: null });
    expect(invite.body.top[0]).toMatchObject({ rank: 1, name: "RustyCake.ZU9H", ms: course.finishMs });
    expect((await t.call("GET", `/api/day/${DATE}/ghost?kind=first`)).body).toMatchObject({ name: "RustyCake.ZU9H", rank: 1, replay: course.code });
    const ref = invite.body.top[0].ref as string;
    expect(ref).toMatch(/^[0-9a-f]+$/);
    expect((await t.call("GET", `/api/day/${DATE}/run/${ref}`)).body).toMatchObject({ name: "RustyCake.ZU9H", rank: 1, replay: course.code });
    // La référence interne du compte ne fait pas lire en son nom.
    expect((await t.call("GET", `/api/day/${DATE}/leaderboard`, undefined, { headers: { "X-Player-Id": id } })).body.me).toBeNull();
    expect((await t.call("GET", `/api/day/${DATE}/leaderboard?player=${id}`)).body.me).toBeNull();
    // Connecté : sa ligne, et une réponse qui varie selon le jeton.
    const moi = await t.call("GET", `/api/day/${DATE}/leaderboard`, undefined, auth(await jeton(a)));
    expect(moi.body.me).toMatchObject({ rank: 1, name: "RustyCake.ZU9H" });
    // Écrire : jamais sans jeton, même avec un identifiant d'appareil.
    for (const extra of [{}, { headers: { "X-Player-Id": playerId(1) } }]) {
      const r = await t.call("POST", "/api/submit", { date: DATE, replay: course.code, name: "Invité", playerId: playerId(1) }, extra);
      expect([r.status, r.body.error]).toEqual([401, "cg_token_invalid"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM results")).toEqual({ n: 1 });
  });

  it("le classement d'un jour passé se lit le lendemain", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    expect((await t.call("POST", "/api/submit", { date: DATE, replay: pilotReplay(DAY, 0.85).code }, auth(await jeton(a)))).status).toBe(200);
    t.clock.now += DAY_MS;
    const r = await t.call("GET", `/api/day/${DATE}/leaderboard`);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ date: DATE, participants: 1 });
  });

  it("un jeton de Jump est refusé sur Track, et celui de Track sur Jump (403 cg_wrong_game)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a, { jump: JUMP_ID, track: TRACK_ID });
    const r = await t.call("POST", "/api/submit", { date: DATE, replay: pilotReplay(DAY, 0.85).code }, auth(await jeton(a, { gameId: JUMP_ID })));
    expect([r.status, r.body.error]).toEqual([403, "cg_wrong_game"]);
    const lecture = await t.call("GET", `/api/day/${DATE}/leaderboard`, undefined, auth(await jeton(a, { gameId: JUMP_ID })));
    expect([lecture.status, lecture.body.error]).toEqual([403, "cg_wrong_game"]);
    const j = await t.call("GET", `/api/jump/day/${DATE}/board`, undefined, auth(await jeton(a)));
    expect([j.status, j.body.error]).toEqual([403, "cg_wrong_game"]);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 0 });
    // Les deux jeux sont servis côte à côte.
    expect((await t.call("GET", "/api/jump/info")).status).toBe(200);
    expect((await t.call("GET", `/api/day/${DATE}`)).status).toBe(200);
  });

  it("Salon, Garage, planning, profil, portail et administration répondent 404, avec ou sans jeton (le jeton n'est pas lu)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    const jt = auth(await jeton(a));
    for (const [m, p] of [
      ["GET", "/api/salon/now"],
      ["GET", "/api/salon/123/board"],
      ["GET", "/api/salon/123/ghosts"],
      ["POST", "/api/salon/123/submit"],
      ["GET", "/api/garage"],
      ["PUT", "/api/garage"],
      ["GET", "/api/planning"],
      ["GET", "/api/admin/overview"],
      ["GET", "/api/admin/medailles"],
      ["PUT", `/api/admin/planning/${DATE}`],
      ["POST", "/api/admin/effacer"],
      ["GET", "/api/me"],
      ["PUT", "/api/player"],
      ["GET", "/api/portail/jour"],
      ["GET", "/api/amis"],
      ["GET", "/api/nouveautes"],
      ["GET", "/api/jump/info"],
      ["GET", `/api/day/${DATE}/autre`],
      ["POST", "/api/submit/x"],
    ] as const) {
      for (const extra of [jt, {}]) {
        const r = await t.call(m, p, m === "GET" ? undefined : {}, extra);
        expect([p, r.status, r.body.error]).toEqual([p, 404, "not_found"]);
      }
    }
  });

  it("la tâche périodique ne prépare aucun circuit du Salon", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    await t.api.tick();
    expect(await t.db.first("SELECT COUNT(*) AS n FROM salon_circuits")).toEqual({ n: 0 });
  });

  it("CRAZYGAMES_JEUX nomme Track `track` (son site), jamais `cdj` (son code au registre)", async () => {
    const base = { ENVIRONMENT: "production", NODE_ENV: "production", TURSO_DATABASE_URL: "libsql://daily-games-x.turso.io", ALLOWED_ORIGINS: "*", RATE_SALT: "0123456789abcdef0123" };
    expect(readConfig({ ...base, CRAZYGAMES_JEUX: `jump=${JUMP_ID},track=${TRACK_ID}` }).crazygames?.jeux).toEqual({ jump: JUMP_ID, track: TRACK_ID });
    const a = await paire("ingame-auth");
    await expect(makeApi({ crazygames: { jeux: { cdj: TRACK_ID }, jwksFixe: { keys: [a.jwk] } } })).rejects.toThrow(/cdj/);
  });
});

describe(`sans CRAZYGAMES_JEUX, le serveur de Track ne change pas (${TEST_DB})`, () => {
  it("X-Player-Id fait foi, le planning et le Garage répondent, la session CrazyGames n'existe pas", async () => {
    const t = await makeApi();
    const course = pilotReplay(DAY, 0.85);
    const r = await t.call("POST", "/api/submit", { date: DATE, replay: course.code, name: "Alice" }, { headers: { "X-Player-Id": playerId(1) } });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect((await t.call("GET", `/api/day/${DATE}/leaderboard`, undefined, { headers: { "X-Player-Id": playerId(1) } })).body.me).toMatchObject({ rank: 1, name: "Alice" });
    expect((await t.call("GET", "/api/planning")).status).toBe(200);
    expect((await t.call("GET", "/api/garage", undefined, { headers: { "X-Player-Id": playerId(1) } })).status).toBe(200);
    // Un jeton CrazyGames n'y vaut rien : l'envoi sans identifiant est refusé comme avant.
    const a = await paire("ingame-auth");
    const sansId = await t.call("POST", "/api/submit", { date: DATE, replay: course.code, name: "Bob" }, auth(await jeton(a)));
    expect([sansId.status, sansId.body.error]).toEqual([400, "invalid_player"]);
    expect((await t.call("POST", "/api/cg/session", undefined, auth(await jeton(a)))).status).toBe(404);
  });
});
