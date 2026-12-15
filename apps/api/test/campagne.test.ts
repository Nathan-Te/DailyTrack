import { beforeAll, describe, expect, it } from "vitest";
import { campagneCircuit, decodeReplay, encodeReplay, lirePlace, medalFor, runPilot, type Replay } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { crc32Hex } from "../src/identity";
import { DECALAGE_MAX, SEUIL_COPIE_FANTOME, commandesDe, pasDeCommandes, plusProche, ressemblanceCommandes } from "../src/copieFantome";
import { auth, paire, signer, type Paire } from "./crazygamesAide";
import { NOON, TEST_DB, makeApi, playerId, type TestApi } from "./helpers";

// Lot PCG2 (plateforme et Track) : le classement de chaque circuit de la campagne (`apps/api/src/cdjCampagne.ts`). Le serveur rejoue la course sur le circuit refait depuis le registre, garde le meilleur
// temps de chaque joueur dans `campaign_runs`, refuse une course qui recopie un fantôme de médaille (`copieFantome.ts`). Règles : `docs/track/campagne-lot-tcg4.md`, « Classement des circuits (PCG2) ». SQLite et libSQL.

const CIRCUIT = "1-1";
const PLACE = lirePlace(CIRCUIT)!;
const TRACK_ID = "30111";
const COMPTE = "UOuZBKgjwpY9k4TSBB2NPugbsHD3";
const TOKEN = "jeton-admin-de-test-assez-long";
const code = (id: string) => `CDJ2.${id}.${crc32Hex(new TextEncoder().encode(id))}`;

const alice = playerId(1);
const bob = playerId(2);
const de = (id: string) => ({ headers: { "X-Player-Id": id } });

/** Le circuit refait (≈ 0,4 s : une fois par fichier) et deux courses honnêtes de vitesses différentes (réglages du pilote que les fantômes n'ont pas). */
let circuit: NonNullable<ReturnType<typeof campagneCircuit>>;
let rapide: { code: string; replay: Replay; ms: number };
let lente: { code: string; replay: Replay; ms: number };
beforeAll(() => {
  circuit = campagneCircuit(PLACE)!;
  const course = (grip: number) => {
    const run = runPilot(circuit.track, { grip });
    if (!run.valid) throw new Error(`le pilote ne finit pas le 1-1 à grip ${grip}`);
    return { code: encodeReplay(run.replay), replay: run.replay, ms: run.finishMs };
  };
  rapide = course(0.9);
  lente = course(0.6);
});

const envoyer = (t: TestApi, id: string, replay: string, extra: Record<string, unknown> = {}) =>
  t.call("POST", "/api/campagne/submit", { circuit: CIRCUIT, replay, name: `J${id.slice(-2)}`, ...extra }, de(id));

describe(`classement des circuits de la campagne (${TEST_DB})`, () => {
  it("un envoi est rejoué (temps du serveur), classé et reçoit la médaille des seuils du registre", async () => {
    const t = await makeApi({ seed: false });
    const r = await envoyer(t, alice, rapide.code);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, improved: true, circuit: CIRCUIT, ms: rapide.ms, bestMs: rapide.ms, rank: 1, participants: 1 });
    expect(r.body.medal).toBe(medalFor(rapide.ms, circuit.entree.medailles));
    expect(await t.db.first("SELECT circuit, ms FROM campaign_runs WHERE player_id = ?", [alice])).toEqual({ circuit: CIRCUIT, ms: rapide.ms });
    // Le second joueur, plus lent : deuxième.
    const b = await envoyer(t, bob, lente.code);
    expect(b.body).toMatchObject({ rank: 2, participants: 2, ms: lente.ms });
    const lb = await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`, undefined, de(bob));
    expect(lb.status).toBe(200);
    expect(lb.body.participants).toBe(2);
    expect(lb.body.top.map((l: { rank: number; ms: number }) => [l.rank, l.ms])).toEqual([[1, rapide.ms], [2, lente.ms]]);
    expect(lb.body.top[0].name).toBe(`J${alice.slice(-2)}`);
    expect(lb.body.me).toMatchObject({ rank: 2, ms: lente.ms });
    // Un autre circuit reste vide.
    const autre = await t.call("GET", "/api/campagne/1-2/leaderboard", undefined, de(bob));
    expect(autre.body).toMatchObject({ participants: 0, top: [], me: null });
  });

  it("le meilleur temps est gardé : un temps moins bon ne remplace rien, un meilleur remplace", async () => {
    const t = await makeApi({ seed: false });
    expect((await envoyer(t, alice, lente.code)).body).toMatchObject({ improved: true, bestMs: lente.ms });
    const pire = await envoyer(t, alice, lente.code);
    expect(pire.body).toMatchObject({ accepted: true, improved: false, bestMs: lente.ms, ms: lente.ms, participants: 1, rank: 1 });
    const mieux = await envoyer(t, alice, rapide.code);
    expect(mieux.body).toMatchObject({ improved: true, ms: rapide.ms, bestMs: rapide.ms });
    const moins = await envoyer(t, alice, lente.code);
    expect(moins.body).toMatchObject({ improved: false, ms: lente.ms, bestMs: rapide.ms });
    expect(await t.db.all("SELECT ms FROM campaign_runs")).toEqual([{ ms: rapide.ms }]);
    const me = await t.call("GET", "/api/campagne/me", undefined, de(alice));
    expect(me.body).toEqual({ circuits: [{ circuit: CIRCUIT, ms: rapide.ms, medal: medalFor(rapide.ms, circuit.entree.medailles) }] });
  });

  it("une course fausse est refusée : illisible, d'un autre circuit, non finie, mauvaise version, circuit inconnu", async () => {
    const t = await makeApi({ seed: false });
    expect([(await envoyer(t, alice, "pas une rediffusion")).status, (await envoyer(t, alice, "pas une rediffusion")).body.error]).toEqual([400, "invalid_replay"]);
    expect((await t.call("POST", "/api/campagne/submit", { circuit: CIRCUIT }, de(alice))).body.error).toBe("invalid_replay");
    const autre = await t.call("POST", "/api/campagne/submit", { circuit: "1-2", replay: rapide.code, name: "A" }, de(alice));
    expect([autre.status, autre.body.error]).toEqual([409, "track_mismatch"]);
    const inconnu = await t.call("POST", "/api/campagne/submit", { circuit: "9-9", replay: rapide.code }, de(alice));
    expect([inconnu.status, inconnu.body.error]).toEqual([404, "not_found"]);
    const nonFinie = { ...rapide.replay, runs: rapide.replay.runs.slice(0, Math.floor(rapide.replay.runs.length / 2)) };
    const nf = await envoyer(t, alice, encodeReplay(nonFinie));
    expect([nf.status, nf.body.error]).toEqual([422, "not_finished"]);
    const vieille = await envoyer(t, alice, encodeReplay({ ...rapide.replay, simVersion: rapide.replay.simVersion - 1 }));
    expect([vieille.status, vieille.body.error]).toEqual([409, "sim_version"]);
    // Le temps annoncé n'existe pas : seul le rejeu compte.
    const annonce = await envoyer(t, alice, lente.code, { ms: 1000, finishMs: 1000 });
    expect(annonce.body.ms).toBe(lente.ms);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM campaign_runs")).toEqual({ n: 1 });
    expect((await t.call("GET", "/api/campagne/submit", undefined, de(alice))).status).toBe(405);
  });

  it("une copie d'un fantôme de médaille (ou du pilote) est refusée, un fantôme légèrement retardé aussi ; rien n'est gardé", async () => {
    const t = await makeApi({ seed: false });
    const fantomes = (await fantomesDuCircuit(PLACE))!;
    for (const m of ["author", "gold", "silver", "bronze"] as const) {
      const r = await envoyer(t, alice, fantomes.replays[m]);
      expect([m, r.status, r.body.error]).toEqual([m, 409, "campaign_ghost_copy"]);
    }
    const pilote = await envoyer(t, alice, encodeReplay(circuit.authorReplay));
    expect([pilote.status, pilote.body.error]).toEqual([409, "campaign_ghost_copy"]);
    // Partir 30 pas plus tard (rien n'est commandé) ne déguise pas la copie.
    const fant = decodeReplay(fantomes.replays.gold);
    const retardee: Replay = { ...fant, runs: [{ ...fant.runs[0]!, count: fant.runs[0]!.count + 30 }, ...fant.runs.slice(1)] };
    const neutre = fant.runs[0]!;
    if (neutre.steer === 0 && neutre.throttle === 0 && neutre.brake === 0) {
      const d = await envoyer(t, alice, encodeReplay(retardee));
      expect([d.status, d.body.error]).toEqual([409, "campaign_ghost_copy"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM campaign_runs")).toEqual({ n: 0 });
    // Une course honnête passe juste après : le refus n'a rien bloqué.
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
  });

  it("la ressemblance : les mêmes commandes valent 1, une course indépendante reste sous le seuil", () => {
    const a = commandesDe(rapide.replay);
    const b = commandesDe(lente.replay);
    expect(ressemblanceCommandes(a, a)).toBe(1);
    expect(ressemblanceCommandes(a, b)).toBeLessThan(SEUIL_COPIE_FANTOME);
    expect(DECALAGE_MAX).toBeGreaterThan(0);
    expect(plusProche(a, new Map([["lente", b], ["rapide", a]]))).toEqual({ nom: "rapide", ressemblance: 1 });
    expect(plusProche(a, new Map())).toBeNull();
    expect(pasDeCommandes([], 10).length).toBe(0);
  });

  it("le classement garde les 10 premiers ; une lecture sans compte rend la liste et aucune ligne « moi » ; un masqué n'y est plus", async () => {
    const t = await makeApi({ seed: false, adminToken: TOKEN });
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
    expect((await envoyer(t, bob, lente.code)).status).toBe(200);
    const anonyme = await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard?limit=1`);
    expect(anonyme.body).toMatchObject({ participants: 2, me: null });
    expect(anonyme.body.top).toHaveLength(1);
    expect((await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard?limit=999`)).body.top).toHaveLength(2);
    expect((await t.call("GET", "/api/campagne/9-9/leaderboard")).body.error).toBe("not_found");
    expect((await t.call("GET", "/api/campagne/%E0%A4%A/leaderboard")).body.error).toBe("not_found");
    // Masquer Alice (action de l'administration) : elle quitte le classement, Bob devient premier.
    await t.db.run("UPDATE players SET hidden = 1 WHERE id = ?", [alice]);
    await t.db.run("UPDATE campaign_runs SET hidden = 1 WHERE player_id = ?", [alice]);
    const apres = await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`, undefined, de(bob));
    expect(apres.body.top.map((l: { rank: number }) => l.rank)).toEqual([1]);
    expect(apres.body.me).toMatchObject({ rank: 1 });
  });

  it("l'effacement d'un joueur vide ses temps ; « Changer mon code » les suit", async () => {
    const t = await makeApi({ seed: false, adminToken: TOKEN });
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
    expect((await envoyer(t, bob, lente.code)).status).toBe(200);
    const essai = await t.call("POST", "/api/admin/effacer", { code: code(alice) }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(essai.body).toMatchObject({ essai: true, tempsCampagne: 1 });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM campaign_runs")).toEqual({ n: 2 });
    const vrai = await t.call("POST", "/api/admin/effacer", { code: code(alice), confirmer: true }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(vrai.status, JSON.stringify(vrai.body)).toBe(200);
    expect(await t.db.all("SELECT player_id FROM campaign_runs")).toEqual([{ player_id: bob }]);
    expect((await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`)).body.participants).toBe(1);
  });

  it("la remise à zéro du lancement vide la table (TABLES_VIDEES)", async () => {
    const { TABLES_VIDEES } = await import("../src/remiseAZero");
    expect(Object.keys(TABLES_VIDEES)).toContain("campaign_runs");
  });

  it("aucun identifiant ni pseudo dans le journal", async () => {
    const lignes: string[] = [];
    const t = await makeApi({ seed: false, log: (niveau, message, champs) => lignes.push(JSON.stringify({ niveau, message, champs })) });
    expect((await envoyer(t, alice, rapide.code, { name: "PseudoSecret" })).status).toBe(200);
    const fantomes = (await fantomesDuCircuit(PLACE))!;
    expect((await envoyer(t, alice, fantomes.replays.gold, { name: "PseudoSecret" })).status).toBe(409);
    const journal = lignes.join("\n");
    expect(journal).toContain("campagne");
    expect(journal).not.toContain(alice);
    expect(journal).not.toContain("PseudoSecret");
  });
});

// --- Le service CrazyGames -----------------------------------------------------------------------------------------------
const jeton = (p: Paire) => signer(p, { userId: COMPTE, gameId: TRACK_ID, username: "RustyCake.ZU9H", profilePictureUrl: null, iat: NOON / 1000, exp: NOON / 1000 + 3600 });

describe(`la campagne sur le service CrazyGames (${TEST_DB})`, () => {
  async function cgApi(p: Paire) {
    const t = await makeApi({ seed: false, environment: "recette", crazygames: { jeux: { track: TRACK_ID }, jwksFixe: { keys: [p.jwk] } } });
    t.clock.now = NOON;
    return t;
  }

  it("un compte envoie sous son pseudo, un invité lit sans écrire (401 cg_token_invalid)", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const ok = await t.call("POST", "/api/campagne/submit", { circuit: CIRCUIT, replay: rapide.code, name: "Imposteur", playerId: playerId(9) }, auth(await jeton(p)));
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body).toMatchObject({ rank: 1, participants: 1, ms: rapide.ms });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM players")).toEqual({ n: 1 });
    expect(await t.db.first("SELECT name FROM players")).toEqual({ name: "RustyCake.ZU9H" });
    // L'invité lit le classement (sans « moi ») et « mes circuits » (vide)…
    const lb = await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`);
    expect(lb.status).toBe(200);
    expect(lb.body).toMatchObject({ participants: 1, me: null });
    expect(lb.body.top[0]).toMatchObject({ rank: 1, name: "RustyCake.ZU9H", ms: rapide.ms });
    expect((await t.call("GET", "/api/campagne/me")).body).toEqual({ circuits: [] });
    // … ni X-Player-Id ni ?player= ne disent qui lit…
    expect((await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`, undefined, de(alice))).body.me).toBeNull();
    // … et connecté, il retrouve sa ligne.
    const moi = await t.call("GET", `/api/campagne/${CIRCUIT}/leaderboard`, undefined, auth(await jeton(p)));
    expect(moi.body.me).toMatchObject({ rank: 1, ms: rapide.ms });
    expect((await t.call("GET", "/api/campagne/me", undefined, auth(await jeton(p)))).body.circuits).toHaveLength(1);
    // Écrire sans jeton : refusé, avec ou sans identifiant d'appareil.
    for (const extra of [{}, de(alice)]) {
      const r = await t.call("POST", "/api/campagne/submit", { circuit: CIRCUIT, replay: rapide.code, name: "Invité", playerId: alice }, extra);
      expect([r.status, r.body.error]).toEqual([401, "cg_token_invalid"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM campaign_runs")).toEqual({ n: 1 });
  });

  it("seules les routes listées répondent : les autres chemins de la campagne et du serveur sont en 404", async () => {
    const p = await paire("ingame-auth");
    const t = await cgApi(p);
    const jt = auth(await jeton(p));
    for (const [m, path] of [
      ["GET", "/api/campagne"],
      ["GET", "/api/campagne/"],
      ["GET", "/api/campagne/1-1"],
      ["GET", "/api/campagne/1-1/ghost"],
      ["POST", "/api/campagne/1-1/submit"],
      ["GET", "/api/campagne/submit/leaderboard/x"],
      // `/api/garage` est servi sur CrazyGames depuis le lot TCG11b (`ROUTES_CRAZYGAMES.track`) : il n'est plus un chemin refusé.
      ["GET", "/api/salon"], // lot TCG6 : le Salon est servi (`now`, `board`, `ghosts`, `submit`), pas le reste de son préfixe
      ["GET", "/api/salon/1/autre"],
    ] as const) {
      for (const extra of [jt, {}]) {
        const r = await t.call(m, path, m === "GET" ? undefined : {}, extra);
        expect([path, r.status, r.body.error]).toEqual([path, 404, "not_found"]);
      }
    }
  });
});
