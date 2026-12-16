import { describe, expect, it } from "vitest";
import { formatDay } from "@cdj/core";
import { joueurDeCompte } from "../src/crazygames";
import { lireJeuxCrazyGames } from "../src/config";
import { DAY, DAY_MS, NOON, SALON_SESSION, makeApi, pilotReplay, playerId, salonReplay, seedSalonCircuit, TEST_DB } from "./helpers";
import { auth, paire, signer, type Paire } from "./crazygamesAide";

// Lot PCG1 (plateforme) : Track sur le service CrazyGames (`CRAZYGAMES_JEUX=track=<identifiant>`). Le service sert le **Daily Challenge** de Track par ses routes historiques
// (circuit du jour, envoi rejoué, classement d'un jour, fantômes) avec les règles de Jump (joueur = compte CrazyGames, un invité lit sans écrire, jeton d'un autre jeu refusé) ;
// lot TCG6 : il sert aussi le Salon (le Live Lobby), avec les mêmes règles ; le reste de Track (Garage, planning, administration) répond 404. Règles : `docs/regles/racine/crazygames.md` (« Track sur le service »). SQLite et libSQL.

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

  it("planning, profil, portail et administration répondent 404, avec ou sans jeton (le jeton n'est pas lu) ; le Salon ne sert que ses quatre routes ; le Garage (lot TCG11b) ne sert que `/api/garage`", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    const jt = auth(await jeton(a));
    for (const [m, p] of [
      ["GET", "/api/salon/123"],
      ["GET", "/api/salon/123/autre"],
      ["GET", "/api/salon/now/board/x"],
      ["GET", "/api/garage/autre"],
      ["PUT", "/api/garage/autre"],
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

  it("la tâche périodique prépare le circuit du Salon quand `track` est servi (lot TCG6)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    await t.api.tick();
    expect(await t.db.first("SELECT COUNT(*) AS n FROM salon_circuits WHERE session = ?", [SALON_SESSION])).toEqual({ n: 1 });
    // Le service de Jump seul (sans `track`) ne prépare rien du Salon de Track.
    const j = await makeApi({ environment: "recette", crazygames: { jeux: { jump: JUMP_ID }, jwksFixe: { keys: [a.jwk] } } });
    await j.api.tick();
    expect(await j.db.first("SELECT COUNT(*) AS n FROM salon_circuits")).toEqual({ n: 0 });
  });

  it("le Salon sur le service : un invité regarde sans écrire, un compte court sous son pseudo, un jeton d'un autre jeu est refusé (lot TCG6)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    await seedSalonCircuit(t.db, SALON_SESSION);
    const course = salonReplay(SALON_SESSION, 0.85);

    // Un invité lit l'heure, le classement et les fantômes : il n'est pas compté parmi les présents.
    const now = await t.call("GET", "/api/salon/now");
    expect(now.status, JSON.stringify(now.body)).toBe(200);
    expect(now.body).toMatchObject({ session: SALON_SESSION, players: 0 });
    expect((await t.call("GET", `/api/salon/${SALON_SESSION}/board`)).body).toMatchObject({ participants: 0, me: null });
    // … et se fait refuser l'envoi, avec ou sans identifiant d'appareil.
    for (const extra of [{}, { headers: { "X-Player-Id": playerId(1) } }]) {
      const r = await t.call("POST", `/api/salon/${SALON_SESSION}/submit`, { replay: course.code, name: "Invité", playerId: playerId(1) }, extra);
      expect([r.status, r.body.error]).toEqual([401, "cg_token_invalid"]);
    }

    // Un compte court : classé sous le pseudo du compte (le corps ne le change pas), compté parmi les présents, sa ligne est « moi ».
    const r = await t.call("POST", `/api/salon/${SALON_SESSION}/submit`, { replay: course.code, name: "Imposteur", playerId: playerId(9) }, auth(await jeton(a)));
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, rank: 1, participants: 1, ms: course.finishMs });
    const id = await joueurDeCompte(COMPTE);
    expect(await t.db.first("SELECT name FROM players WHERE id = ?", [id])).toEqual({ name: "RustyCake.ZU9H" });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 1 });
    expect(await t.db.first("SELECT player_id, name, ms FROM salon_runs WHERE session = ?", [SALON_SESSION])).toEqual({ player_id: id, name: "RustyCake.ZU9H", ms: course.finishMs });
    const invite = await t.call("GET", `/api/salon/${SALON_SESSION}/board`);
    expect(invite.body).toMatchObject({ participants: 1, me: null });
    expect(invite.body.rows[0]).toMatchObject({ rank: 1, name: "RustyCake.ZU9H", ms: course.finishMs });
    const ref = invite.body.rows[0].ref as string;
    expect((await t.call("GET", `/api/salon/${SALON_SESSION}/ghosts?refs=${ref}`)).body.ghosts[0]).toMatchObject({ name: "RustyCake.ZU9H", rank: 1, replay: course.code });
    const moi = await t.call("GET", `/api/salon/${SALON_SESSION}/board`, undefined, auth(await jeton(a)));
    expect(moi.body.me).toMatchObject({ rank: 1, name: "RustyCake.ZU9H" });
    // La référence interne du compte ne fait pas lire en son nom : ni X-Player-Id, ni ?player=.
    expect((await t.call("GET", `/api/salon/${SALON_SESSION}/board`, undefined, { headers: { "X-Player-Id": id } })).body.me).toBeNull();
    expect((await t.call("GET", `/api/salon/${SALON_SESSION}/board?player=${id}`)).body.me).toBeNull();

    // Le jeton d'un autre jeu est refusé, en lecture comme en écriture.
    const autre = await jeton(a, { gameId: JUMP_ID });
    const lecture = await t.call("GET", "/api/salon/now", undefined, auth(autre));
    expect([lecture.status, lecture.body.error]).toEqual([403, "cg_wrong_game"]);
    const ecriture = await t.call("POST", `/api/salon/${SALON_SESSION}/submit`, { replay: course.code }, auth(autre));
    expect([ecriture.status, ecriture.body.error]).toEqual([403, "cg_wrong_game"]);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM salon_runs")).toEqual({ n: 1 });
  });

  it("la voiture d'une course se vérifie selon DEBLOCAGES_CRAZYGAMES : la GT est permise d'office, la rallye après la coupe 1 (lot TCG9)", async () => {
    const a = await paire("ingame-auth");
    const t = await cgApi(a);
    await seedSalonCircuit(t.db, SALON_SESSION);
    const course = salonReplay(SALON_SESSION, 0.85);
    const id = await joueurDeCompte(COMPTE);
    const gt = { id: "gt", couleur: 3, motif: "chevrons", teinteMotif: 1 };
    const rallye = { id: "rallye", couleur: 2, motif: "course", teinteMotif: 0 };
    const voitureGardee = async () => (await t.db.first<{ car: string }>("SELECT car FROM salon_runs WHERE session = ? AND player_id = ?", [SALON_SESSION, id]))?.car;
    const envoyer = async (voiture: unknown) => {
      await t.db.run("DELETE FROM salon_runs"); // un autre départ du même joueur : la ligne et la cadence d'envoi repartent de zéro
      await t.db.run("DELETE FROM salon_throttle");
      return t.call("POST", `/api/salon/${SALON_SESSION}/submit`, { replay: course.code, voiture }, auth(await jeton(a)));
    };

    // La GT : offerte d'office, sans aucun circuit fini (sur Du Jour, le Garage ne la donne qu'après des jours joués : la Sparrow en orange).
    expect((await envoyer(gt)).status).toBe(200);
    expect(await voitureGardee()).toBe("gt.3.chevrons.1");
    // La rallye est à gagner : sans la coupe 1, la Sparrow en orange.
    expect((await envoyer(rallye)).status).toBe(200);
    expect(await voitureGardee()).toBe("civile.0.course.0");
    // Les cinq circuits de la coupe 1 finis (le temps importe peu : finir ouvre) : la rallye est gagnée.
    for (let n = 1; n <= 5; n++) await t.db.run("INSERT INTO campaign_runs (circuit, player_id, ms, respawns, submitted_at, hidden) VALUES (?, ?, ?, 0, ?, 0)", [`1-${n}`, id, 99_000, NOON]);
    expect((await envoyer(rallye)).status).toBe(200);
    expect(await voitureGardee()).toBe("rallye.2.course.0");
  });

  it("CRAZYGAMES_JEUX nomme Track `track` (son site), jamais `cdj` (son code au registre)", async () => {
    expect(lireJeuxCrazyGames(`jump=${JUMP_ID},track=${TRACK_ID}`)).toEqual({ jump: JUMP_ID, track: TRACK_ID });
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
