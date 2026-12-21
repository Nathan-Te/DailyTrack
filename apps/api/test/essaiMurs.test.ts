import { describe, expect, it } from "vitest";
import { MURS_ID, SIM_VERSION, createMursTrack, encodeReplay, replayRace, runPilot } from "@cdj/sim";
import { makeApi, ouvrirJeu } from "./helpers";

// Lot TM4 : la vérification de `?scenario=murs` — le serveur rejoue le circuit d'essai des murs (moteur du ruban branché au chargement de `cdj.ts`) et rend le temps du rejeu ; rien n'est stocké.
const pilote = runPilot(createMursTrack(), {});
const code = encodeReplay(pilote.replay);

describe("POST /api/essai-murs", () => {
  it("rejoue la course sur les murs et rend le temps recalculé, sans rien écrire", async () => {
    const t = await makeApi();
    await ouvrirJeu(t, "track"); // l'état de Track ne dépend pas de la copie du dépôt qui lance le test (jeu fictif)
    const r = await t.call("POST", "/api/essai-murs", { replay: code });
    expect(r.status).toBe(200);
    expect(pilote.valid).toBe(true);
    expect(r.body).toMatchObject({ accepted: true, ms: pilote.finishMs, respawns: 0 });
    expect(r.body.ms).toBe(replayRace(createMursTrack(), pilote.replay).finishMs);
  });

  it("refuse une rediffusion d'un autre circuit, un corps vide, une autre méthode", async () => {
    const t = await makeApi();
    await ouvrirJeu(t, "track"); // l'état de Track ne dépend pas de la copie du dépôt qui lance le test (jeu fictif)
    expect((await t.call("POST", "/api/essai-murs", {})).status).toBe(400);
    expect((await t.call("POST", "/api/essai-murs", { replay: "pas une rediffusion" })).status).toBe(400);
    expect((await t.call("GET", "/api/essai-murs")).status).toBe(405);
    const autre = encodeReplay({ ...pilote.replay, trackId: "jour-2026-10-14" });
    const r = await t.call("POST", "/api/essai-murs", { replay: autre });
    expect([r.status, r.body.error]).toEqual([409, "track_mismatch"]);
    const vieille = encodeReplay({ ...pilote.replay, simVersion: SIM_VERSION - 1 });
    const v = await t.call("POST", "/api/essai-murs", { replay: vieille });
    expect([v.status, v.body.error]).toEqual([409, "sim_version"]);
    expect(pilote.replay.trackId).toBe(MURS_ID);
  });

  it("refuse une course qui ne finit pas", async () => {
    const t = await makeApi();
    await ouvrirJeu(t, "track"); // l'état de Track ne dépend pas de la copie du dépôt qui lance le test (jeu fictif)
    const court = { ...pilote.replay, runs: pilote.replay.runs.slice(0, 2) };
    const r = await t.call("POST", "/api/essai-murs", { replay: encodeReplay(court) });
    expect([r.status, r.body.error]).toEqual([422, "not_finished"]);
  });
});
