import { describe, expect, it } from "vitest";
import { VOITURE_PAR_DEFAUT, formatDay } from "@cdj/sim";
import { DAY, NOON, TEST_DB, makeApi, pilotReplay, playerId, type TestApi } from "./helpers";

// Lot PDJ1 (plateforme et Track) : sur Du Jour, la campagne débloque aussi des voitures (« selon ce qui vient en premier »). Le serveur applique la même union que le jeu au choix du Garage
// (`PUT /api/garage`) et à la voiture d'une course (`POST /api/submit`) : la voiture est permise si le Garage de Du Jour la donne **ou** si la campagne l'a gagnée (une coupe finie, des Diamants) ;
// la GT, offerte d'office à CrazyGames, reste à 10 jours joués. Lecture paresseuse : `campaign_runs` n'est lue que pour une voiture que le Garage de Du Jour ne donne pas. SQLite et libSQL.
const DATE = formatDay(DAY);
const ORANGE = { ...VOITURE_PAR_DEFAUT };
const RALLYE = { id: "rallye", couleur: 2, motif: "chevrons", teinteMotif: 1 }; // la coupe 1 sur CrazyGames ; 7 jours joués sur Du Jour
const GT = { id: "gt", couleur: 3, motif: "chevrons", teinteMotif: 2 }; // offerte d'office sur CrazyGames, 10 jours joués sur Du Jour
const as = (id: string) => ({ headers: { "X-Player-Id": id } });
const fast = pilotReplay(DAY, 0.9);

/** La coupe `c` finie : son dernier circuit a un temps (la règle de `progresCampagneDesTemps`). */
async function coupeFinie(t: TestApi, id: string, c: number) {
  await t.db.run("INSERT INTO campaign_runs (circuit, player_id, ms, respawns, submitted_at) VALUES (?, ?, ?, ?, ?)", [`${c}-5`, id, 99_000, 0, NOON]);
}
const choisir = (t: TestApi, id: string, voiture: unknown) => t.call("PUT", "/api/garage", { voiture, minute: Math.floor(t.clock.now / 60_000) }, as(id));
const submit = (t: TestApi, id: string, voiture: unknown) => t.call("POST", "/api/submit", { playerId: id, name: "Pilote", date: DATE, replay: fast.code, voiture }, as(id));
const ghost = async (t: TestApi) => (await t.call("GET", `/api/day/${DATE}/ghost?kind=first`)).body;

describe(`le Garage de Du Jour avec la campagne (${TEST_DB})`, () => {
  it("une voiture de la coupe 1 est refusée sans campagne, permise une fois la coupe finie", async () => {
    const t = await makeApi();
    const id = playerId(7101);
    expect((await submit(t, id, ORANGE)).status).toBe(200); // le joueur existe (classé)
    const avant = await choisir(t, id, RALLYE);
    expect(avant.body.enregistre, "ni jours joués ni coupe finie : refusée").toBe(false);
    await coupeFinie(t, id, 1);
    const apres = await choisir(t, id, RALLYE);
    expect(apres.body).toMatchObject({ enregistre: true, voiture: RALLYE });
  });

  it("la voiture d'une course est gardée quand la campagne l'a gagnée, sinon la Sparrow en orange", async () => {
    const t = await makeApi();
    const sans = playerId(7102);
    expect((await submit(t, sans, RALLYE)).status).toBe(200);
    expect((await ghost(t)).voiture).toEqual(ORANGE);
    const avec = playerId(7103);
    const t2 = await makeApi();
    await coupeFinie(t2, avec, 1);
    expect((await submit(t2, avec, RALLYE)).status).toBe(200);
    expect((await ghost(t2)).voiture).toEqual(RALLYE);
  });

  it("la GT, offerte d'office à CrazyGames, reste à 10 jours joués sur Du Jour : aucune coupe ne la donne", async () => {
    const t = await makeApi();
    const id = playerId(7104);
    expect((await submit(t, id, ORANGE)).status).toBe(200);
    for (let c = 1; c <= 8; c++) await coupeFinie(t, id, c);
    expect((await choisir(t, id, GT)).body.enregistre).toBe(false);
  });

  it("le Garage de Du Jour reste le même : sept jours joués débloquent toujours la rallye, sans lecture de la campagne", async () => {
    const t = await makeApi();
    const id = playerId(7105);
    expect((await submit(t, id, ORANGE)).status).toBe(200);
    for (let i = 1; i <= 7; i++) await t.db.run("INSERT INTO results (day, player_id, ms, splits, replay, respawns, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [DAY - i, id, 50_000, "[]", "x", 0, NOON]);
    expect((await choisir(t, id, RALLYE)).body.enregistre).toBe(true);
  });
});
