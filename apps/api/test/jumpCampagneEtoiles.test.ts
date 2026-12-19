import { beforeAll, describe, expect, it, vi } from "vitest";
import { ATTEMPT_FINISHED, ATTEMPT_RUNNING, DEFAULT_JUMP_PARAMS, INPUT_JUMP, INPUT_RIGHT, JUMP_SIM_VERSION, attemptReplay, encodeReplay, initialAttempt, replayAttempt, stepAttempt } from "@cdj/jump-sim";
import { masqueValide, nombreEtoiles } from "@cdj/jump-sim/src/campagne";
import { TEST_DB, makeApi, playerId, type TestApi } from "./helpers";
import { MEDAILLES_FACTICES, NIVEAU_FACTICE, niveauFactice } from "./jumpEtoilesNiveau";

// Lot JCG9 : les étoiles de la campagne côté serveur (`jumpCampagne.ts`). Le niveau 1-1 est ici un niveau factice en v17 (voir `jumpEtoilesNiveau.ts`) : le serveur rejoue la partie, lit le masque d'étoiles
// de l'état final et le **cumule** par joueur et par niveau, que la partie améliore le temps ou non. SQLite et libSQL.

vi.mock("@cdj/jump-sim/src/campagne", async (importOriginal) => {
  const reel = await importOriginal<typeof import("@cdj/jump-sim/src/campagne")>();
  const h = await import("./jumpEtoilesNiveau");
  return {
    ...reel,
    // Le 1-1 est le niveau factice (aucun fantôme à recopier) ; tout autre niveau reste le vrai.
    ouvrirNiveauCampagne: async (place: { monde: number; niveau: number }) =>
      place.monde === 0 && place.niveau === 0 ? { niveau: { level: h.niveauFactice(), medals: h.MEDAILLES_FACTICES }, fantomes: [] } : reel.ouvrirNiveauCampagne(place as never),
    chargerRegistre: async () => {
      const r = await reel.chargerRegistre();
      return { ...r, mondes: r.mondes.map((m, i) => (i === 0 ? { ...m, niveaux: m.niveaux.map((n, j) => (j === 0 ? { ...n, medailles: h.MEDAILLES_FACTICES } : n)) } : m)) };
    },
  };
});

const alice = playerId(1);
const bob = playerId(2);
const de = (id: string) => ({ headers: { "X-Player-Id": id } });
const ID = "campagne-1-1";

/** Une partie : les commandes pas à pas, la rediffusion codée, et ce que le rejeu en tire. */
function partie(brut: number[], version = 17) {
  // Une rediffusion s'arrête au pas de l'arrivée : on coupe les commandes là (sinon « pas après la fin »).
  const niveau = niveauFactice();
  let s = initialAttempt(niveau);
  const inputs: number[] = [];
  for (const c of brut) {
    inputs.push(c);
    s = stepAttempt(s, c, niveau, DEFAULT_JUMP_PARAMS);
    if (s.status !== ATTEMPT_RUNNING) break;
  }
  const replay = attemptReplay(ID, inputs, 0, 0, version);
  const r = replayAttempt(niveauFactice(), replay, ID);
  return { code: encodeReplay(replay), finished: r.finished, ticks: r.time, masque: masqueValide(r.final.stars ?? 0) };
}
const courir = (pauseApres = -1, pause = 0): number[] => {
  const out: number[] = [];
  for (let k = 0; k < 400; k++) out.push(k >= pauseApres && k < pauseApres + pause ? 0 : INPUT_RIGHT);
  return out;
};

let rapide: ReturnType<typeof partie>; // court : les deux étoiles du sol
let lente: ReturnType<typeof partie>; // plus lente, avec une pause : mêmes étoiles
let haute: ReturnType<typeof partie>; // plus lente, saute : prend l'étoile en l'air

beforeAll(() => {
  rapide = partie(courir());
  lente = partie(courir(120, 40));
  // Un saut tenu dans une fenêtre : on cherche, par le rejeu, un qui prend l'étoile 3 et finit.
  let trouvee: ReturnType<typeof partie> | null = null;
  for (let debut = 60; debut < 330 && !trouvee; debut += 3) {
    for (const tenu of [20, 30, 40, 50, 60]) {
      const inputs = courir(30, 15).map((c, k) => (k >= debut && k < debut + tenu ? c | INPUT_JUMP : c));
      const p = partie(inputs);
      if (p.finished && (p.masque & 4) !== 0) {
        trouvee = p;
        break;
      }
    }
  }
  if (!trouvee) throw new Error("aucune partie ne prend l'étoile en l'air du niveau factice");
  haute = trouvee;
});

const envoyer = (t: TestApi, id: string, code: string) => t.call("POST", "/api/jump/campagne/submit", { niveau: NIVEAU_FACTICE, replay: code, name: `J${id.slice(-2)}` }, de(id));
const lireMoi = async (t: TestApi, id: string) => (await t.call("GET", "/api/jump/campagne/me", undefined, de(id))).body.niveaux as { niveau: string; etoiles: number; ticks: number }[];

describe(`les étoiles de la campagne de Jump, gardées par le serveur (${TEST_DB})`, () => {
  it("le niveau factice est bien celui qu'on croit : courir prend les étoiles 1 et 2 ; sauter prend la 3 et ne ralentit pas moins", () => {
    expect(rapide.finished && lente.finished).toBe(true);
    expect(rapide.masque).toBe(3);
    expect(lente.masque).toBe(3);
    expect(lente.ticks).toBeGreaterThan(rapide.ticks);
    expect(haute.ticks).toBeGreaterThan(rapide.ticks);
  });

  it("une partie finie garde ses étoiles : réponse (cette partie, cumul, nouvelles) et « mes niveaux »", async () => {
    const t = await makeApi({ seed: false });
    const r = await envoyer(t, alice, rapide.code);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, improved: true, etoiles: 3, acquises: 3, nouvelles: 3, ticks: rapide.ticks });
    expect(await t.db.first("SELECT stars FROM jump_campaign_runs WHERE player_id = ?", [alice])).toEqual({ stars: 3 });
    expect(await lireMoi(t, alice)).toEqual([expect.objectContaining({ niveau: NIVEAU_FACTICE, etoiles: 3, ticks: rapide.ticks })]);
  });

  it("une partie plus lente garde et ajoute : l'étoile en l'air s'ajoute sans améliorer le temps, puis une partie rapide sans elle ne la retire pas", async () => {
    const t = await makeApi({ seed: false });
    await envoyer(t, alice, rapide.code);
    const h = await envoyer(t, alice, haute.code);
    expect(h.status, JSON.stringify(h.body)).toBe(200);
    expect(h.body).toMatchObject({ improved: false, bestTicks: rapide.ticks, ticks: haute.ticks, etoiles: haute.masque, acquises: 3 | haute.masque, nouvelles: haute.masque & ~3 });
    expect(h.body.acquises).toBe(7);
    expect(nombreEtoiles(h.body.acquises)).toBe(3);
    expect(await lireMoi(t, alice)).toEqual([expect.objectContaining({ etoiles: 7, ticks: rapide.ticks })]);
    // Un renvoi de la partie rapide (qui n'a que deux étoiles) : rien ne se perd, rien de nouveau.
    const encore = await envoyer(t, alice, lente.code);
    expect(encore.body).toMatchObject({ improved: false, etoiles: 3, acquises: 7, nouvelles: 0 });
    expect(await t.db.first("SELECT stars, ticks FROM jump_campaign_runs WHERE player_id = ?", [alice])).toEqual({ stars: 7, ticks: rapide.ticks });
  });

  it("un meilleur temps garde aussi les étoiles d'avant (le masque se cumule, il ne se remplace pas)", async () => {
    const t = await makeApi({ seed: false });
    await envoyer(t, alice, haute.code); // 7 étoiles, temps lent
    const r = await envoyer(t, alice, rapide.code); // meilleur temps, 2 étoiles
    expect(r.body).toMatchObject({ improved: true, etoiles: 3, acquises: 7, nouvelles: 0, bestTicks: rapide.ticks });
    expect(await t.db.first("SELECT stars, ticks FROM jump_campaign_runs WHERE player_id = ?", [alice])).toEqual({ stars: 7, ticks: rapide.ticks });
  });

  it("chaque joueur a les siennes ; un invité lit une liste vide", async () => {
    const t = await makeApi({ seed: false });
    await envoyer(t, alice, haute.code);
    await envoyer(t, bob, lente.code);
    expect((await lireMoi(t, alice))[0]!.etoiles).toBe(haute.masque | 0);
    expect((await lireMoi(t, bob))[0]!.etoiles).toBe(3);
    expect((await t.call("GET", "/api/jump/campagne/me")).body).toEqual({ niveaux: [] });
  });

  it("une partie qui ne finit pas ne compte pas (422), une rediffusion d'une version inconnue est refusée (409), un niveau en v16 n'a pas d'étoile", async () => {
    const t = await makeApi({ seed: false });
    const court = partie(courir().slice(0, 30));
    expect(court.finished).toBe(false);
    const r = await envoyer(t, alice, court.code);
    expect([r.status, r.body.error]).toEqual([422, "not_finished"]);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 0 });
    const futur = await envoyer(t, alice, encodeReplay(attemptReplay(ID, courir(), 0, 0, 18)));
    expect([futur.status, futur.body.error]).toEqual([409, "version"]);
    // Le niveau en v17 refuse une rediffusion de la physique des jours (v16) : le niveau décide de la version.
    const ancien = await envoyer(t, alice, encodeReplay(attemptReplay(ID, courir(), 0, 0, JUMP_SIM_VERSION)));
    expect([ancien.status, ancien.body.error]).toEqual([409, "version"]);
    // Une ligne ancienne (avant les étoiles) : masque 0, sans erreur.
    await t.db.run("INSERT INTO jump_campaign_runs (niveau, player_id, ticks, deaths, submitted_at) VALUES ('1-2', ?, 3000, 0, 1)", [bob]);
    expect(await lireMoi(t, bob)).toEqual([expect.objectContaining({ niveau: "1-2", etoiles: 0 })]);
  });

  it("l'effacement d'un joueur emporte ses étoiles avec sa ligne", async () => {
    const t = await makeApi({ seed: false, adminToken: "jeton-admin-de-test-assez-long" });
    await envoyer(t, alice, haute.code);
    const code = `CDJ2.${alice}.${(await import("../src/identity")).crc32Hex(new TextEncoder().encode(alice))}`;
    const vrai = await t.call("POST", "/api/admin/effacer", { code, confirmer: true }, { headers: { Authorization: "Bearer jeton-admin-de-test-assez-long" } });
    expect(vrai.status, JSON.stringify(vrai.body)).toBe(200);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_campaign_runs")).toEqual({ n: 0 });
  });
});
