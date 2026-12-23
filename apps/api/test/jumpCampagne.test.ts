import { beforeAll, describe, expect, it } from "vitest";
import { JUMP_SIM_VERSION_MAX, demoAttempts, decodeReplay, encodeReplay, jumpMedalFor, repriseParPhase, replayAttempt, toRuns, type JumpReplay } from "@cdj/jump-sim";
import { chargerRegistre, ouvrirNiveauCampagne, placeDeIndice, type NiveauOuvert } from "@cdj/jump-sim/src/campagne";
import { crc32Hex } from "../src/identity";
import { SEUIL_COPIE_FANTOME_JUMP, pasDeCommandes, plusProcheJump, ressemblanceJump } from "../src/jumpCopie";
import { TEST_DB, makeApi, playerId, type TestApi } from "./helpers";

// Lot PJ1 (plateforme et Jump) : le classement de chaque niveau de la campagne de Daily Jump (`apps/api/src/jumpCampagne.ts`). Le serveur rejoue la partie sur le niveau figé du registre, garde le meilleur
// temps de chaque joueur dans `jump_campaign_runs`, refuse une partie qui recopie un fantôme (`jumpCopie.ts`). Règles : `docs/jump/campagne-lot-jcg6.md`, « Classement des niveaux (PJ1) ». SQLite et libSQL.

const NIVEAU = "1-1";
const TOKEN = "jeton-admin-de-test-assez-long";
const code = (id: string) => `CDJ2.${id}.${crc32Hex(new TextEncoder().encode(id))}`;
const alice = playerId(1);
const bob = playerId(2);
const de = (id: string) => ({ headers: { "X-Player-Id": id } });

let ouvert: NiveauOuvert;
/** Deux parties honnêtes de temps différents : des parties du joueur fictif (graines que la campagne n'a pas utilisées) qui ne ressemblent à aucun fantôme au seuil près. */
let rapide: { code: string; replay: JumpReplay; ticks: number };
let lente: { code: string; replay: JumpReplay; ticks: number };

beforeAll(async () => {
  const o = await ouvrirNiveauCampagne(placeDeIndice(0));
  if (typeof o === "string") throw new Error(o);
  ouvert = o;
  const references = new Map(o.fantomes.map((f) => [f.medaille, pasDeCommandes(f.replay)]));
  const reprise = repriseParPhase(o.niveau);
  const candidates: { code: string; replay: JumpReplay; ticks: number }[] = [];
  for (let graine = 0; graine < 40 && candidates.length < 12; graine++) {
    for (const a of demoAttempts(o.niveau.level, o.niveau.replay, 0x7a0000 + graine, { attempts: 6, maxLives: 6, reprise })) {
      if (a.end !== "arrivée") continue;
      const r = replayAttempt(o.niveau.level, a.replay, o.niveau.id);
      const proche = plusProcheJump(pasDeCommandes(a.replay), references)!;
      if (r.finished && proche.ressemblance < SEUIL_COPIE_FANTOME_JUMP - 0.05) candidates.push({ code: encodeReplay(a.replay), replay: a.replay, ticks: r.time });
    }
  }
  candidates.sort((a, b) => a.ticks - b.ticks);
  rapide = candidates[0]!;
  lente = candidates.find((c) => c.ticks > rapide.ticks)!;
  if (!rapide || !lente) throw new Error("pas deux parties honnêtes de temps différents sur le 1-1");
}, 120_000);

const envoyer = (t: TestApi, id: string, replay: string, extra: Record<string, unknown> = {}) =>
  t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay, name: `J${id.slice(-2)}`, ...extra }, de(id));
const medaille = (ticks: number) => jumpMedalFor(ticks, ouvert.niveau.medals);

describe(`classement des niveaux de la campagne de Jump (${TEST_DB})`, () => {
  it("un envoi est rejoué (temps du serveur), classé et reçoit la médaille des seuils du registre", async () => {
    const t = await makeApi({ seed: false });
    const r = await envoyer(t, alice, rapide.code);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, improved: true, niveau: NIVEAU, ticks: rapide.ticks, bestTicks: rapide.ticks, rank: 1, participants: 1 });
    expect(r.body.medal).toBe(medaille(rapide.ticks));
    expect(await t.db.first("SELECT niveau, ticks FROM jump_campaign_runs WHERE player_id = ?", [alice])).toEqual({ niveau: NIVEAU, ticks: rapide.ticks });
    // Le second joueur, plus lent : deuxième.
    const b = await envoyer(t, bob, lente.code);
    expect(b.body).toMatchObject({ rank: 2, participants: 2, ticks: lente.ticks });
    const lb = await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`, undefined, de(bob));
    expect(lb.status).toBe(200);
    expect(lb.body.participants).toBe(2);
    expect(lb.body.top.map((l: { rank: number; ticks: number }) => [l.rank, l.ticks])).toEqual([[1, rapide.ticks], [2, lente.ticks]]);
    expect(lb.body.top[0].name).toBe(`J${alice.slice(-2)}`);
    expect(lb.body.me).toMatchObject({ rank: 2, ticks: lente.ticks });
    // Un autre niveau reste vide.
    expect((await t.call("GET", "/api/jump/campagne/1-2/leaderboard", undefined, de(bob))).body).toMatchObject({ participants: 0, top: [], me: null });
  });

  it("le meilleur temps est gardé : un temps moins bon ne remplace rien, un meilleur remplace ; « mes temps » les rend", async () => {
    const t = await makeApi({ seed: false });
    expect((await envoyer(t, alice, lente.code)).body).toMatchObject({ improved: true, bestTicks: lente.ticks });
    expect((await envoyer(t, alice, lente.code)).body).toMatchObject({ accepted: true, improved: false, bestTicks: lente.ticks, participants: 1, rank: 1 });
    expect((await envoyer(t, alice, rapide.code)).body).toMatchObject({ improved: true, ticks: rapide.ticks, bestTicks: rapide.ticks });
    expect((await envoyer(t, alice, lente.code)).body).toMatchObject({ improved: false, ticks: lente.ticks, bestTicks: rapide.ticks });
    expect(await t.db.all("SELECT ticks FROM jump_campaign_runs")).toEqual([{ ticks: rapide.ticks }]);
    const me = await t.call("GET", "/api/jump/campagne/me", undefined, de(alice));
    expect(me.body.niveaux).toHaveLength(1);
    expect(me.body.niveaux[0]).toMatchObject({ niveau: NIVEAU, ticks: rapide.ticks, medal: medaille(rapide.ticks) });
    expect((await t.call("GET", "/api/jump/campagne/me")).body).toEqual({ niveaux: [] });
  });

  it("une partie fausse est refusée : illisible, d'un autre niveau, non finie, mauvaise version, qui ne part pas du départ, niveau inconnu", async () => {
    const t = await makeApi({ seed: false });
    expect([(await envoyer(t, alice, "pas une rediffusion")).status, (await envoyer(t, alice, "pas une rediffusion")).body.error]).toEqual([400, "invalid_replay"]);
    expect((await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU }, de(alice))).body.error).toBe("invalid_replay");
    // D'un autre niveau (de la même version de simulation, sinon c'est la version qui est refusée : lot JCG8, les niveaux de la campagne n'ont plus tous la même) : le niveau de la rediffusion n'est pas celui de l'adresse.
    // Lot JCG12 : plus aucun autre niveau n'est en version 17 ; la rediffusion prend la version du niveau visé, son identifiant reste celui du 1-1.
    const visee = (await chargerRegistre()).mondes[0]!.niveaux[2]!.simVersion;
    const autre = await t.call("POST", "/api/jump/campagne/submit", { niveau: "1-3", replay: encodeReplay({ ...rapide.replay, simVersion: visee }), name: "A" }, de(alice));
    expect([autre.status, autre.body.error]).toEqual([400, "invalid_replay"]);
    expect((await t.call("POST", "/api/jump/campagne/submit", { niveau: "9-9", replay: rapide.code }, de(alice))).body.error).toBe("not_found");
    const nonFinie = { ...rapide.replay, runs: toRuns([...rapide.replay.runs.flatMap((r) => Array<number>(r.count).fill(r.bits))].slice(0, 400)) };
    const nf = await envoyer(t, alice, encodeReplay(nonFinie));
    expect([nf.status, nf.body.error]).toEqual([422, "not_finished"]);
    const vieille = await envoyer(t, alice, encodeReplay({ ...rapide.replay, simVersion: rapide.replay.simVersion - 1 }));
    expect([vieille.status, vieille.body.error]).toEqual([409, "version"]);
    const future = await envoyer(t, alice, encodeReplay({ ...rapide.replay, simVersion: JUMP_SIM_VERSION_MAX + 1 }));
    expect([future.status, future.body.error]).toEqual([409, "version"]);
    const enCours = await envoyer(t, alice, encodeReplay({ ...rapide.replay, start: { ...rapide.replay.start, time: 120 } }));
    expect([enCours.status, enCours.body.error]).toEqual([400, "invalid_replay"]);
    // Le temps annoncé n'existe pas : seul le rejeu compte.
    expect((await envoyer(t, alice, lente.code, { ticks: 10, ms: 10 })).body.ticks).toBe(lente.ticks);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 1 });
    expect((await t.call("GET", "/api/jump/campagne/submit", undefined, de(alice))).status).toBe(405);
    expect((await t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU, replay: rapide.code })).body.error).toBe("invalid_player");
  });

  it("une copie d'un fantôme de médaille est refusée, un fantôme décalé d'un pas aussi ; rien n'est gardé", async () => {
    const t = await makeApi({ seed: false });
    for (const f of ouvert.fantomes) {
      const r = await envoyer(t, alice, encodeReplay(f.replay));
      expect([f.medaille, r.status, r.body.error]).toEqual([f.medaille, 409, "campaign_ghost_copy"]);
    }
    // Une pause d'un pas au quart de la partie décale tout ce qui suit : ce n'est pas une autre partie.
    const bits = [...ouvert.fantomes[1]!.replay.runs.flatMap((r) => Array<number>(r.count).fill(r.bits))];
    const quart = Math.floor(bits.length / 4);
    const pause = { ...ouvert.fantomes[1]!.replay, runs: toRuns([...bits.slice(0, quart), 2, ...bits.slice(quart)]) };
    if (replayAttempt(ouvert.niveau.level, pause, ouvert.niveau.id).finished) {
      const d = await envoyer(t, alice, encodeReplay(pause));
      expect([d.status, d.body.error]).toEqual([409, "campaign_ghost_copy"]);
    }
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 0 });
    // Une partie honnête passe juste après : le refus n'a rien bloqué.
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
  });

  it("la ressemblance : les mêmes commandes valent 1, la course seule ne compte pas, une partie honnête reste sous le seuil", () => {
    const a = pasDeCommandes(rapide.replay);
    const b = pasDeCommandes(lente.replay);
    expect(ressemblanceJump(a, a)).toBe(1);
    expect(ressemblanceJump(a, b)).toBeLessThan(SEUIL_COPIE_FANTOME_JUMP);
    // Deux parties qui ne font que courir (droite tenue) n'ont rien en commun : 0, pas 1.
    expect(ressemblanceJump(new Uint8Array(500).fill(2), new Uint8Array(500).fill(2))).toBe(0);
    expect(plusProcheJump(a, new Map([["lente", b], ["rapide", a]]))).toEqual({ nom: "rapide", ressemblance: 1 });
    expect(plusProcheJump(a, new Map())).toBeNull();
    expect(pasDeCommandes({ runs: [] }).length).toBe(0);
    // Le départ retardé de quelques pas neutres ne change rien.
    expect(ressemblanceJump(Uint8Array.from([0, 0, 0, 0, ...a]), a)).toBe(1);
  });

  it("le classement garde les premiers ; une lecture sans compte rend la liste et aucune ligne « moi » ; un masqué n'y est plus", async () => {
    const t = await makeApi({ seed: false, adminToken: TOKEN });
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
    expect((await envoyer(t, bob, lente.code)).status).toBe(200);
    const anonyme = await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard?limit=1`);
    expect(anonyme.body).toMatchObject({ participants: 2, me: null });
    expect(anonyme.body.top).toHaveLength(1);
    expect((await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard?limit=999`)).body.top).toHaveLength(2);
    expect((await t.call("GET", "/api/jump/campagne/9-9/leaderboard")).body.error).toBe("not_found");
    expect((await t.call("GET", "/api/jump/campagne/%E0%A4%A/leaderboard")).body.error).toBe("not_found");
    // Masquer Alice (action de l'administration) : elle quitte le classement, Bob devient premier.
    await t.db.run("UPDATE players SET hidden = 1 WHERE id = ?", [alice]);
    await t.db.run("UPDATE jump_campaign_runs SET hidden = 1 WHERE player_id = ?", [alice]);
    const apres = await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`, undefined, de(bob));
    expect(apres.body.top.map((l: { rank: number }) => l.rank)).toEqual([1]);
    expect(apres.body.me).toMatchObject({ rank: 1 });
  });

  it("l'effacement d'un joueur vide ses temps ; « Changer mon code » les suit", async () => {
    const t = await makeApi({ seed: false, adminToken: TOKEN });
    expect((await envoyer(t, alice, rapide.code)).status).toBe(200);
    expect((await envoyer(t, bob, lente.code)).status).toBe(200);
    const essai = await t.call("POST", "/api/admin/effacer", { code: code(alice) }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(essai.body).toMatchObject({ essai: true, tempsCampagneJump: 1 });
    expect((await t.call("POST", "/api/admin/effacer", { code: code(bob) }, { headers: { Authorization: `Bearer ${TOKEN}` } })).body).toMatchObject({ essai: true, tempsCampagneJump: 1 });
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 2 });
    const vrai = await t.call("POST", "/api/admin/effacer", { code: code(alice), confirmer: true }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(vrai.status, JSON.stringify(vrai.body)).toBe(200);
    expect(await t.db.all("SELECT player_id FROM jump_campaign_runs")).toEqual([{ player_id: bob }]);
    expect((await t.call("GET", `/api/jump/campagne/${NIVEAU}/leaderboard`)).body.participants).toBe(1);
  });

  it("la remise à zéro du lancement vide la table (TABLES_VIDEES)", async () => {
    const { TABLES_VIDEES } = await import("../src/remiseAZero");
    expect(Object.keys(TABLES_VIDEES)).toContain("jump_campaign_runs");
  });

  it("aucun identifiant ni pseudo dans le journal", async () => {
    const lignes: string[] = [];
    const t = await makeApi({ seed: false, log: (niveau, message, champs) => lignes.push(JSON.stringify({ niveau, message, champs })) });
    expect((await envoyer(t, alice, rapide.code, { name: "PseudoSecret" })).status).toBe(200);
    expect((await envoyer(t, alice, encodeReplay(ouvert.fantomes[1]!.replay), { name: "PseudoSecret" })).status).toBe(409);
    const journal = lignes.join("\n");
    expect(journal).toContain("campagne");
    expect(journal).not.toContain(alice);
    expect(journal).not.toContain("PseudoSecret");
    expect(decodeReplay(rapide.code).levelId).toBe(ouvert.niveau.id);
  });
});
