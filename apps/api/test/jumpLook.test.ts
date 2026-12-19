import { describe, expect, it } from "vitest";
import { chargerRegistre } from "@cdj/jump-sim/src/campagne";
import { LOOK_DEFAUT } from "@cdj/jump-sim/src/look";
import { parisDay, parisDayStart } from "@cdj/clock";
import { crc32Hex } from "../src/identity";
import { TEST_DB, makeApi, playerId, type TestApi } from "./helpers";

// Lot JCG7 (plateforme et Jump) : le look de Jumpy, gardé et vérifié par le serveur (`apps/api/src/jumpLook.ts`). Le serveur recalcule ce qui est gagné depuis les parties qu'il a rejouées (campagne, défis du
// jour, série, chutes) et refuse un objet non gagné. Les parties sont posées directement en base (leur rejeu est testé par `jumpCampagne.test.ts` et les tests du classement du jour). SQLite et libSQL.

const TOKEN = "jeton-admin-de-test-assez-long";
const code = (id: string) => `CDJ2.${id}.${crc32Hex(new TextEncoder().encode(id))}`;
const alice = playerId(1);
const bob = playerId(2);
const de = (id: string) => ({ headers: { "X-Player-Id": id } });
const MEDAILLES_JOUR = { author: 1000, gold: 1100, silver: 1300, bronze: 1600 };

/** Des niveaux de la campagne finis au temps du Diamant (la médaille vient des seuils du registre). */
async function niveauxFinis(t: TestApi, id: string, places: string[]): Promise<void> {
  await t.call("GET", "/api/jump/look"); // le schéma se pose à la première requête
  const reg = await chargerRegistre();
  for (const p of places) {
    const [m, n] = p.split("-").map(Number) as [number, number];
    const ticks = reg.mondes[m - 1]!.niveaux[n - 1]!.medailles.author;
    await t.db.run("INSERT INTO jump_campaign_runs (niveau, player_id, ticks, deaths, submitted_at) VALUES (?, ?, ?, 0, 1)", [p, id, ticks]);
  }
}
/** Des défis du jour finis (jours consécutifs à partir de `debut`), au temps `ticks` ; le niveau de chaque jour est gardé avec ses médailles. */
async function joursFinis(t: TestApi, id: string, debut: number, n: number, ticks = 1500, apercu = 0): Promise<void> {
  await t.call("GET", "/api/jump/look");
  for (let d = debut; d < debut + n; d++) {
    await t.db.run(
      "INSERT OR IGNORE INTO jump_levels (day, rule, level_id, hash, author_ticks, medals, theme, source, ascii, created_at) VALUES (?, 'r', ?, 'h', 1000, ?, 'foret', 'genere', '', 1)",
      [d, `jour-${d}`, JSON.stringify(MEDAILLES_JOUR)],
    );
    await t.db.run(
      "INSERT INTO jump_results (day, player_id, level_id, ticks, deaths, replay, sim_version, generator_version, first_at, submitted_at, apercu) VALUES (?, ?, ?, ?, 0, '', 14, 26, 1, 1, ?)",
      [d, id, `jour-${d}`, ticks, apercu],
    );
  }
}
const lire = (t: TestApi, id?: string) => t.call("GET", "/api/jump/look", undefined, id ? de(id) : undefined);
const equiper = (t: TestApi, id: string, look: unknown) => t.call("PUT", "/api/jump/look", { look }, de(id));

describe(`le look de Jumpy, gardé et vérifié par le serveur (${TEST_DB})`, () => {
  it("un invité et un joueur nouveau ont le look de départ et rien de gagné (0 / 44)", async () => {
    const t = await makeApi({ seed: false });
    for (const r of [await lire(t), await lire(t, alice)]) {
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      expect(r.body).toMatchObject({ look: LOOK_DEFAUT, nombre: 0, total: 44 });
      expect(r.body.gagnes).toEqual(Object.values(LOOK_DEFAUT));
    }
  });

  it("finir le 1-1 gagne la casquette : l'équiper est accepté, gardé et rendu ; un objet non gagné est refusé (403 look_locked)", async () => {
    const t = await makeApi({ seed: false });
    expect((await equiper(t, alice, { ...LOOK_DEFAUT, chapeau: "casquette" })).body).toMatchObject({ error: "look_locked" });
    await niveauxFinis(t, alice, ["1-1"]);
    const r = await equiper(t, alice, { ...LOOK_DEFAUT, chapeau: "casquette" });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ look: { chapeau: "casquette" }, nombre: 2 }); // la casquette et l'auréole (le 1-1 au temps du Diamant)
    expect((await lire(t, alice)).body.look.chapeau).toBe("casquette");
    expect((await lire(t, bob)).body.look.chapeau).toBe("aucun");
    const refus = await equiper(t, alice, { ...LOOK_DEFAUT, chapeau: "couronne" });
    expect([refus.status, refus.body.error]).toEqual([403, "look_locked"]);
    expect((await lire(t, alice)).body.look.chapeau).toBe("casquette");
  });

  it("les étoiles de la campagne (lot JCG9) : 24 étoiles gagnent la traînée « scintille », rien avant ; le compteur d'étoiles vient des masques gardés par le serveur", async () => {
    const t = await makeApi({ seed: false });
    await t.call("GET", "/api/jump/look");
    const posees = async (niveaux: string[], masque: number) => {
      for (const n of niveaux) await t.db.run("INSERT INTO jump_campaign_runs (niveau, player_id, ticks, deaths, submitted_at, stars) VALUES (?, ?, 999999, 0, 1, ?)", [n, alice, masque]);
    };
    // 7 niveaux à trois étoiles : 21, sous le premier palier.
    await posees(["1-1", "1-2", "1-3", "1-4", "1-5", "1-6", "1-7"], 7);
    const avant = await lire(t, alice);
    expect(avant.body.progres.etoiles).toBe(21);
    expect(avant.body.gagnes).not.toContain("scintille");
    const refus = await equiper(t, alice, { ...LOOK_DEFAUT, trainee: "scintille" });
    expect([refus.status, refus.body.error]).toEqual([403, "look_locked"]);
    // Un huitième niveau à trois étoiles : 24.
    await posees(["1-8"], 7);
    const apres = await lire(t, alice);
    expect(apres.body.progres.etoiles).toBe(24);
    expect(apres.body.gagnes).toContain("scintille");
    expect(apres.body.gagnes).not.toContain("croissant");
    const ok = await equiper(t, alice, { ...LOOK_DEFAUT, trainee: "scintille" });
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body.look.trainee).toBe("scintille");
    // Un masque invalide gardé en base compte pour zéro.
    await t.db.run("UPDATE jump_campaign_runs SET stars = 99 WHERE niveau = '1-8' AND player_id = ?", [alice]);
    expect((await lire(t, alice)).body.progres.etoiles).toBe(21);
  });

  it("un look mal formé est refusé (400 invalid_look) ; l'équipement exige un joueur", async () => {
    const t = await makeApi({ seed: false });
    for (const look of [null, { ...LOOK_DEFAUT, corps: "casquette" }, { corps: "jaune" }, { ...LOOK_DEFAUT, x: "y" }]) {
      const r = await equiper(t, alice, look);
      expect([r.status, r.body.error], JSON.stringify(look)).toEqual([400, "invalid_look"]);
    }
    expect((await t.call("PUT", "/api/jump/look", { look: LOOK_DEFAUT })).body.error).toBe("invalid_player");
  });

  it("défis du jour, série (7, 14, 21, 30) et médailles du jour comptent ; un résultat d'aperçu ne compte pas", async () => {
    const t = await makeApi({ seed: false });
    await joursFinis(t, alice, 20_000, 7, 1000); // 7 jours d'affilée, au temps du Diamant
    await joursFinis(t, alice, 20_100, 3, 1500, 1); // en aperçu : ignorés
    const r = await lire(t, alice);
    expect(r.body.progres).toMatchObject({ jours: 7, serie: 7, or: 7, diamant: 7 });
    for (const id of ["confettis", "feuilles", "os", "contents", "aureole", "etoiles"]) expect(r.body.gagnes, id).toContain(id);
    expect(r.body.gagnes).not.toContain("anneaux");
    expect((await equiper(t, alice, { ...LOOK_DEFAUT, corps: "os", arrivee: "confettis" })).status).toBe(200);
  });

  it("les chutes viennent des vies (lues le jour même, gardées à leur oubli) et des parties de campagne acceptées (250 gagnent le fantôme)", async () => {
    const t = await makeApi({ seed: false });
    await lire(t);
    const jour = parisDay(t.clock.now);
    await t.db.run("INSERT INTO jump_looks (player_id, look, chutes, updated_at) VALUES (?, NULL, 240, 1)", [alice]);
    const vies = (n: number, d: number, id = alice) =>
      t.db.run("INSERT INTO jump_lives (day, player_id, level_id, count, lives, rev, updated_at) VALUES (?, ?, 'x', ?, '[]', 1, 1)", [d, id, n]);
    await vies(9, jour);
    await vies(30, jour, bob); // les vies de Bob ne comptent pas pour Alice
    expect((await lire(t, alice)).body.progres.chutes).toBe(249);
    expect((await lire(t, alice)).body.gagnes).not.toContain("fantome");
    await t.db.run("UPDATE jump_lives SET count = 10 WHERE day = ? AND player_id = ?", [jour, alice]);
    expect((await lire(t, alice)).body.gagnes).toContain("fantome");
    // Deux jours plus tard, les vies sont oubliées : leurs morts sont passées dans les chutes gardées, rien n'est perdu ni compté deux fois.
    t.clock.now = parisDayStart(jour + 2) + 12 * 3_600_000;
    expect((await lire(t, alice)).body.progres.chutes).toBe(250);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_lives")).toEqual({ n: 0 });
    expect(await t.db.first("SELECT chutes FROM jump_looks WHERE player_id = ?", [alice])).toEqual({ chutes: 250 });
    expect(await t.db.first("SELECT chutes, look FROM jump_looks WHERE player_id = ?", [bob])).toEqual({ chutes: 30, look: null });
  });

  it("l'effacement d'un joueur vide sa ligne ; la remise à zéro vide la table", async () => {
    const t = await makeApi({ seed: false, adminToken: TOKEN });
    await niveauxFinis(t, alice, ["1-1"]);
    await t.db.run("INSERT INTO players (id, name, created_at, updated_at, demo, name_key) VALUES (?, 'Alice', 1, 1, 0, 'alice')", [alice]);
    expect((await equiper(t, alice, { ...LOOK_DEFAUT, chapeau: "casquette" })).status).toBe(200);
    const essai = await t.call("POST", "/api/admin/effacer", { code: code(alice) }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(essai.body).toMatchObject({ essai: true, lookJump: 1 });
    const vrai = await t.call("POST", "/api/admin/effacer", { code: code(alice), confirmer: true }, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(vrai.status, JSON.stringify(vrai.body)).toBe(200);
    expect(await t.db.first("SELECT COUNT(*) AS n FROM jump_looks")).toEqual({ n: 0 });
    const { TABLES_VIDEES } = await import("../src/remiseAZero");
    expect(Object.keys(TABLES_VIDEES)).toContain("jump_looks");
  });

  it("aucun identifiant ni pseudo dans le journal d'un refus", async () => {
    const lignes: string[] = [];
    const t = await makeApi({ seed: false, log: (niveau, message, champs) => lignes.push(JSON.stringify({ niveau, message, champs })) });
    await equiper(t, alice, { ...LOOK_DEFAUT, chapeau: "couronne" });
    expect(lignes.join("\n")).toContain("look de Jump refusé");
    expect(lignes.join("\n")).not.toContain(alice);
  });
});
