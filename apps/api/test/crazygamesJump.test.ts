import { beforeAll, describe, expect, it } from "vitest";
import { daysFromCivil, formatDay } from "@cdj/core";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, demoAttempts, encodeReplay, repriseParPhase, replayAttempt, type JumpReplay } from "@cdj/jump-sim";
import { ouvrirNiveauCampagne, placeDeIndice, type NiveauOuvert } from "@cdj/jump-sim/src/campagne";
import { ROUTES_CRAZYGAMES } from "../src/crazygames";
import { SEUIL_COPIE_FANTOME_JUMP, pasDeCommandes, plusProcheJump } from "../src/jumpCopie";
import { auth, paire, signer, type Paire } from "./crazygamesAide";
import { TEST_DB, makeApi, parisDayStart, playerId } from "./helpers";

// Lot PJ1 (plateforme et Jump) : la campagne de Jump sur le service CrazyGames. `ROUTES_CRAZYGAMES.jump` dit **toutes** les routes de Jump servies : celles d'avant (le jeu les appelait déjà, sans liste) et
// les trois du classement de la campagne. Un invité lit mais n'écrit pas ; le joueur est l'empreinte du `userId` du jeton. SQLite et libSQL.

const GAME_ID = "20267";
const DAY = daysFromCivil(2026, 10, 30);
const DATE = formatDay(DAY);
const NOON = parisDayStart(DAY) + 12 * 3_600_000;
const COMPTE = "UOuZBKgjwpY9k4TSBB2NPugbsHD3";
const NIVEAU = "1-1";

let ouvert: NiveauOuvert;
let honnete: { code: string; replay: JumpReplay; ticks: number };
beforeAll(async () => {
  const o = await ouvrirNiveauCampagne(placeDeIndice(0));
  if (typeof o === "string") throw new Error(o);
  ouvert = o;
  const references = new Map(o.fantomes.map((f) => [f.medaille, pasDeCommandes(f.replay)]));
  const reprise = repriseParPhase(o.niveau);
  for (let graine = 0; graine < 40 && !honnete; graine++) {
    for (const a of demoAttempts(o.niveau.level, o.niveau.replay, 0x7a0000 + graine, { attempts: 6, maxLives: 6, reprise })) {
      if (a.end !== "arrivée" || honnete) continue;
      const r = replayAttempt(o.niveau.level, a.replay, o.niveau.id);
      if (r.finished && plusProcheJump(pasDeCommandes(a.replay), references)!.ressemblance < SEUIL_COPIE_FANTOME_JUMP - 0.05) honnete = { code: encodeReplay(a.replay), replay: a.replay, ticks: r.time };
    }
  }
  if (!honnete) throw new Error("pas de partie honnête sur le 1-1");
}, 120_000);

const jeton = (p: Paire, userId = COMPTE) => signer(p, { userId, gameId: GAME_ID, username: "RustyCake.ZU9H", profilePictureUrl: null, iat: NOON / 1000, exp: NOON / 1000 + 3600 });

async function cgApi(p: Paire) {
  const t = await makeApi({ seed: false, environment: "recette", crazygames: { jeux: { jump: GAME_ID }, jwksFixe: { keys: [p.jwk] } } });
  t.clock.now = NOON;
  return t;
}

describe(`la campagne de Jump sur le service CrazyGames (${TEST_DB})`, () => {
  it("un compte envoie sous son pseudo, un invité lit sans écrire (401 cg_token_invalid)", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const ok = await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay: honnete.code, name: "Imposteur", playerId: playerId(9) }, auth(await jeton(p)));
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body).toMatchObject({ rank: 1, participants: 1, ticks: honnete.ticks });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 1 });
    expect(await t.db.first("SELECT name FROM players")).toEqual({ name: "RustyCake.ZU9H" });
    // L'invité lit le classement (sans « moi ») et « mes niveaux » (vide)…
    const lb = await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`);
    expect(lb.status).toBe(200);
    expect(lb.body).toMatchObject({ participants: 1, me: null });
    expect(lb.body.top[0]).toMatchObject({ rank: 1, name: "RustyCake.ZU9H", ticks: honnete.ticks });
    expect((await t.call("GET", "/api/jump/campagne/me")).body).toEqual({ niveaux: [] });
    // … ni X-Player-Id ni ?player= ne disent qui lit…
    expect((await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`, undefined, { headers: { "X-Player-Id": playerId(1) } })).body.me).toBeNull();
    // … et connecté, il retrouve sa ligne.
    expect((await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`, undefined, auth(await jeton(p)))).body.me).toMatchObject({ rank: 1, ticks: honnete.ticks });
    const moi = (await t.call("GET", "/api/jump/campagne/me", undefined, auth(await jeton(p)))).body.niveaux;
    expect(moi).toHaveLength(1);
    expect(moi[0].etoiles).toBeGreaterThanOrEqual(0); // lot JCG9 : « mes niveaux » porte le masque d'étoiles du compte (0 tant que le niveau n'a pas d'étoile)
    expect(ok.body).toMatchObject({ etoiles: moi[0].etoiles, acquises: moi[0].etoiles });
    // Écrire sans jeton : refusé, avec ou sans identifiant d'appareil.
    for (const extra of [{}, { headers: { "X-Player-Id": playerId(1) } }]) {
      const r = await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay: honnete.code, name: "Invité", playerId: playerId(1) }, extra);
      expect([r.status, r.body.error]).toEqual([401, "cg_token_invalid"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 1 });
  });

  it("la copie d'un fantôme est refusée aussi sur le service", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const r = await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay: encodeReplay(ouvert.fantomes[0]!.replay) }, auth(await jeton(p)));
    expect([r.status, r.body.error]).toEqual([409, "campaign_ghost_copy"]);
  });

  it("lot JCG7 : le look sur le service — l'invité lit le départ, le compte équipe ce qu'il a gagné, sans jeton rien ne s'écrit", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const jt = auth(await jeton(p));
    const invite = await t.call("GET", "/api/jump/look");
    expect(invite.status).toBe(200);
    expect(invite.body).toMatchObject({ nombre: 0, total: 44, invite: true, look: { corps: "jaune", chapeau: "aucun" } });
    // Avant le 1-1, la casquette est refusée ; après, le compte l'équipe.
    const avant = await t.call("PUT", "/api/jump/look", { look: { ...invite.body.look, chapeau: "casquette" } }, jt);
    expect([avant.status, avant.body.error]).toEqual([403, "look_locked"]);
    expect((await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay: honnete.code }, jt)).status).toBe(200);
    const ok = await t.call("PUT", "/api/jump/look", { look: { ...invite.body.look, chapeau: "casquette" } }, jt);
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body.look.chapeau).toBe("casquette");
    expect((await t.call("GET", "/api/jump/look", undefined, jt)).body).toMatchObject({ invite: false, look: { chapeau: "casquette" } });
    // Sans jeton, même avec un identifiant d'appareil : 401.
    for (const extra of [{}, { headers: { "X-Player-Id": playerId(1) } }]) {
      const r = await t.call("PUT", "/api/jump/look", { look: invite.body.look }, extra);
      expect([r.status, r.body.error]).toEqual([401, "cg_token_invalid"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_looks WHERE look IS NOT NULL")).toEqual({ n: 1 });
    expect(ROUTES_CRAZYGAMES.jump!.some((r) => r.test("/api/jump/look"))).toBe(true);
  });

  it("seules les routes listées répondent : les autres chemins de la campagne et de Jump sont en 404, avant la lecture du jeton", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const jt = auth(await jeton(p));
    for (const [m, path] of [
      ["GET", "/api/jump/campagne"],
      ["GET", "/api/jump/campagne/"],
      ["GET", "/api/jump/campagne/1-1"],
      ["GET", "/api/jump/campagne/1-1/ghost"],
      ["POST", "/api/jump/campagne/1-1/submit"],
      ["GET", "/api/jump/campagne/submit/leaderboard/x"],
      ["GET", "/api/jump/autre"],
      ["GET", `/api/jump/day/${DATE}/autre`],
      ["GET", `/api/jump/day/${DATE}/ghost`],
      ["GET", `/api/jump/day/${DATE}/first`],
    ] as const) {
      for (const extra of [jt, {}]) {
        const r = await t.call(m, path, m === "GET" ? undefined : {}, extra);
        expect([path, r.status, r.body.error]).toEqual([path, 404, "not_found"]);
      }
    }
  });

  it("les routes de Jump d'avant le lot PJ1 sont toutes encore servies sur le service (la liste n'en oublie aucune)", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const jt = auth(await jeton(p));
    const corps = { levelId: `jour-${DATE}-g${JUMP_GENERATOR_VERSION}`, simVersion: JUMP_SIM_VERSION, generatorVersion: JUMP_GENERATOR_VERSION, replay: "x" };
    for (const [m, path] of [
      ["GET", "/api/jump/info"],
      ["POST", "/api/jump/submit"],
      ["GET", "/api/jump/me"],
      ["POST", "/api/jump/lives"],
      ["GET", `/api/jump/day/${DATE}`],
      ["GET", `/api/jump/day/${DATE}/board`],
      ["GET", `/api/jump/day/${DATE}/ghost/first`],
      ["GET", `/api/jump/day/${DATE}/deaths`],
      ["GET", `/api/jump/day/${DATE}/carnage`],
      ["GET", `/api/jump/day/${DATE}/bundle`],
    ] as const) {
      const r = await t.call(m, path, m === "GET" ? undefined : corps, jt);
      expect([path, r.body.error === "not_found" ? "404 not_found" : "servie"]).toEqual([path, "servie"]);
    }
    expect(ROUTES_CRAZYGAMES.jump!.length).toBeGreaterThanOrEqual(9);
  });
});
