import { describe, expect, it } from "vitest";
import { PIECES_PAR_DEFAUT, VOITURE_PAR_DEFAUT, formatDay, medalsFor } from "@cdj/sim";
import { crc32Hex } from "../src/identity";
import { joueurDeCompte } from "../src/crazygames";
import { DAY, NOON, TEST_DB, makeApi, pilotReplay, playerId, type TestApi } from "./helpers";
import { auth, paire, signer, type Paire } from "./crazygamesAide";

// Lot TCG11b (plateforme et Track) : les pièces du Garage (flammes, plaque, traînée, autocollants, numéro, jantes, klaxon), gardées et **vérifiées par le serveur** (`GET` et `PUT /api/garage`).
// Une pièce ne s'équipe que si le serveur l'a calculée gagnée depuis les parties qu'il a rejouées : la règle de Du Jour (`results`) **ou** celle de la campagne (`campaign_runs`) sur Du Jour,
// la campagne seule sur le service CrazyGames. SQLite et libSQL.
const DATE = formatDay(DAY);
const ORANGE = { ...VOITURE_PAR_DEFAUT };
const PILOTE = 40_000;
const as = (id: string) => ({ headers: { "X-Player-Id": id } });
const minute = (t: TestApi) => Math.floor(t.clock.now / 60_000);
const fast = pilotReplay(DAY, 0.9);

/** N jours passés consécutifs joués par ce joueur (la série est de N jours). */
async function joursJoues(t: TestApi, id: string, n: number) {
  for (let i = 1; i <= n; i++) {
    const day = DAY - i;
    const m = medalsFor(PILOTE, day);
    await t.db.run("INSERT OR IGNORE INTO circuits (day, track_id, spec, author_ms, attempt, palette, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [day, `jour-${formatDay(day)}`, "S", PILOTE, 0, "stade", NOON]);
    await t.db.run("INSERT INTO results (day, player_id, ms, splits, replay, respawns, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [day, id, m.bronze + 500, "[]", "x", 0, NOON]);
  }
}
const coupeFinie = (t: TestApi, id: string, c: number) => t.db.run("INSERT INTO campaign_runs (circuit, player_id, ms, respawns, submitted_at) VALUES (?, ?, ?, ?, ?)", [`${c}-5`, id, 99_000, 0, NOON]);
const equiper = (t: TestApi, id: string, pieces: unknown, m = minute(t), voiture: unknown = ORANGE) => t.call("PUT", "/api/garage", { voiture, pieces, minute: m }, as(id));
const lire = (t: TestApi, id: string) => t.call("GET", "/api/garage", undefined, as(id));
async function joueur(n: number) {
  const t = await makeApi();
  const id = playerId(n);
  expect((await t.call("POST", "/api/submit", { playerId: id, name: "Pilote", date: DATE, replay: fast.code }, as(id))).status).toBe(200);
  return { t, id };
}

describe(`les pièces du Garage de Du Jour (${TEST_DB})`, () => {
  it("GET /api/garage : la plus longue série dans la progression, les pièces gagnées recalculées par le serveur (rien au départ)", async () => {
    const { t, id } = await joueur(8101);
    const r = await lire(t, id);
    expect(r.status).toBe(200);
    expect(r.body.pieces).toEqual({ gagnees: ["jantes:noir"] }); // un jour joué : les jantes noires (l'étoile, l'éclair et la flamme sont offerts)
    expect(r.body.progres).toMatchObject({ jours: 1, serie: 1 });
    await joursJoues(t, id, 4); // DAY, DAY-1 … DAY-4 : cinq jours d'affilée
    const apres = await lire(t, id);
    expect(apres.body.progres).toMatchObject({ jours: 5, serie: 5 });
    expect(apres.body.pieces.gagnees).toEqual(["flammes:bleue", "jantes:noir", "neon:bleu", "fumee:bleue"]);
  });

  it("la série est la plus longue, pas la série en cours : un trou ne reverrouille rien", async () => {
    const { t, id } = await joueur(8102);
    await joursJoues(t, id, 8);
    expect((await lire(t, id)).body.progres.serie).toBe(9);
    await t.db.run("DELETE FROM results WHERE player_id = ? AND day = ?", [id, DAY - 3]); // un trou au milieu : deux séries, 3 jours et 5 jours
    expect((await lire(t, id)).body.progres.serie).toBe(5);
    // La série de 9 jours d'avant aurait donné la traînée « ruban » (série de 7) ; le trou fait de la plus longue série une série de 5 : pas de ruban. (Rien n'a été reverrouillé : il n'avait jamais été vu.)
    expect((await lire(t, id)).body.pieces.gagnees).not.toContain("trainee:ruban");
  });

  it("équiper une pièce gagnée : gardée, rendue par GET (choix.pieces) ; une pièce non gagnée retombe sur celle de départ", async () => {
    const { t, id } = await joueur(8103);
    await joursJoues(t, id, 4); // flammes bleues, étoile, éclair, jantes noires
    const r = await equiper(t, id, { flammes: "bleue", plaque: "noire", trainee: "ruban", jantes: "noir", stickerP: "etoile", stickerM: "eclair", numero: 56, klaxon: "clown" });
    expect(r.body).toMatchObject({ enregistre: true, voiture: ORANGE });
    expect(r.body.pieces).toEqual({ ...PIECES_PAR_DEFAUT, flammes: "bleue", jantes: "noir", stickerP: "etoile", stickerM: "eclair", numero: 56 });
    const g = await lire(t, id);
    expect(g.body.choix.pieces).toEqual(r.body.pieces);
    expect(await t.db.first("SELECT pieces FROM garage_choices WHERE player_id = ?", [id])).toEqual({ pieces: JSON.stringify({ flammes: "bleue", jantes: "noir", stickerP: "etoile", stickerM: "eclair", numero: 56 }) });
  });

  it("le numéro est libre, mais seul un entier de 0 à 99 est gardé ; un envoi sans `pieces` (un jeu d'avant) ne touche pas aux pièces gardées", async () => {
    const { t, id } = await joueur(8104);
    await joursJoues(t, id, 4);
    const suivant = () => (t.clock.now += 60_000);
    await equiper(t, id, { flammes: "bleue", numero: 7 }, minute(t));
    suivant();
    expect((await equiper(t, id, { numero: 100 }, minute(t))).body.pieces.numero).toBeNull();
    suivant();
    await equiper(t, id, { flammes: "bleue" }, minute(t));
    suivant();
    const sans = await t.call("PUT", "/api/garage", { voiture: ORANGE, minute: minute(t) }, as(id));
    expect(sans.body, "la réponse d'avant, sans pièces").toEqual({ enregistre: true, voiture: ORANGE, minute: minute(t) });
    expect((await lire(t, id)).body.choix.pieces).toMatchObject({ flammes: "bleue" });
  });

  it("des pièces de départ ne laissent rien en base (NULL) ; le dernier choix l'emporte, à la minute près, pièces comprises", async () => {
    const { t, id } = await joueur(8105);
    await joursJoues(t, id, 4);
    const m = minute(t);
    await equiper(t, id, { flammes: "bleue" }, m);
    // Un choix plus ancien (un autre appareil) : refusé, le serveur rend ce qu'il garde.
    const ancien = await equiper(t, id, {}, m - 5);
    expect(ancien.body).toMatchObject({ enregistre: false, pieces: { flammes: "bleue" } });
    const neuf = await equiper(t, id, {}, m + 1);
    expect(neuf.body.enregistre).toBe(true);
    expect(await t.db.first("SELECT pieces FROM garage_choices WHERE player_id = ?", [id])).toEqual({ pieces: null });
    expect((await lire(t, id)).body.choix.pieces, "NULL : le serveur ne rend pas de pièces (celles de départ)").toBeUndefined();
  });

  it("une voiture refusée refuse aussi le choix : rien n'est gardé, le serveur rend ses pièces", async () => {
    const { t, id } = await joueur(8106);
    await joursJoues(t, id, 4);
    await equiper(t, id, { flammes: "bleue" }, minute(t));
    const r = await equiper(t, id, { flammes: "bleue", jantes: "noir" }, minute(t) + 1, { id: "monoplace", couleur: 0, motif: "course", teinteMotif: 0 });
    expect(r.body).toMatchObject({ enregistre: false, pieces: { flammes: "bleue", jantes: "argent" } });
  });

  it("TCG11c — peinture, finition, livrée, kit, jantes : les pièces offertes passent, celles à gagner retombent sur le départ, les valeurs inconnues aussi", async () => {
    const { t, id } = await joueur(8120);
    const envoi = { peinture: "cobalt", finition: "mat", deuxTons: "toit", couleur2: "or", livree: "flammes", teinte1: "jaune", teinte2: "violet", numero: 72, numeroZone: "portieres", numeroTaille: "grand", police: "pochoir", roue: "branches", janteFini: "chrome", aileron: "gt", lame: "lame", jupes: "jupes", capot: "prises", echappement: "quad", stickerT: "couronne", autocollantTaille: "enorme" };
    const r = await equiper(t, id, envoi);
    expect(r.body.pieces).toEqual({ ...PIECES_PAR_DEFAUT, peinture: "cobalt", finition: "mat", deuxTons: "toit", livree: "flammes", teinte1: "jaune", numero: 72, numeroZone: "portieres", numeroTaille: "grand", roue: "branches", aileron: "gt" });
    expect((await lire(t, id)).body.choix.pieces).toEqual(r.body.pieces);
  });

  it("la campagne donne des pièces sur Du Jour (l'une ou l'autre règle suffit) ; l'union n'en retire aucune", async () => {
    const { t, id } = await joueur(8107);
    expect((await equiper(t, id, { trainee: "ruban" })).body.pieces.trainee, "ni série, ni coupe 4").toBe("aucune");
    for (const c of [1, 2, 3, 4]) await coupeFinie(t, id, c); // la coupe 4 : le ruban de lumière ; 20 circuits : flammes bleue, verte, jantes…
    const g = await lire(t, id);
    expect(g.body.pieces.gagnees).toContain("trainee:ruban");
    expect(g.body.pieces.gagnees).toContain("flammes:verte"); // 14 circuits
    expect((await equiper(t, id, { trainee: "ruban", flammes: "verte" }, minute(t) + 1)).body.pieces).toMatchObject({ trainee: "ruban", flammes: "verte" });
    // Les jours joués s'y ajoutent sans rien retirer.
    await joursJoues(t, id, 4);
    expect((await lire(t, id)).body.pieces.gagnees).toEqual(expect.arrayContaining(["trainee:ruban", "flammes:verte", "flammes:bleue"]));
  });

  it("la réponse d'un envoi dit les pièces que la course débloque (`garage.pieces.nouvelles`), sans compter celles que la campagne donnait déjà", async () => {
    const t = await makeApi();
    const id = playerId(8108);
    await joursJoues(t, id, 3); // 3 jours joués : étoile (1), jantes noires (2) ; flammes bleues à 4 jours
    const envoi = (replay: string) => t.call("POST", "/api/submit", { playerId: id, name: "Pilote", date: DATE, replay }, as(id));
    const r = await envoi(fast.code);
    expect(r.status).toBe(200);
    expect(r.body.garage.pieces).toEqual({ nouvelles: ["flammes:bleue"] });
    // Un autre joueur dont la campagne a déjà donné les flammes bleues (5 circuits) : rien de nouveau à montrer.
    const t2 = await makeApi();
    const id2 = playerId(8109);
    await joursJoues(t2, id2, 3);
    await coupeFinie(t2, id2, 1);
    const r2 = await t2.call("POST", "/api/submit", { playerId: id2, name: "Pilote", date: DATE, replay: fast.code }, as(id2));
    expect(r2.body.garage.pieces).toEqual({ nouvelles: [] });
    // Un meilleur temps le même jour ne débloque plus rien.
    expect((await envoi(fast.code)).body.garage.pieces).toEqual({ nouvelles: [] });
  });

  it("le joueur de démonstration de la recette a toutes les pièces (jamais ailleurs)", async () => {
    const t = await makeApi({ environment: "recette" });
    const id = playerId(8110);
    await t.call("POST", "/api/submit", { playerId: id, name: "Démo", date: DATE, replay: fast.code }, as(id));
    await t.db.run("UPDATE players SET demo = 1 WHERE id = ?", [id]);
    const g = await lire(t, id);
    expect(g.body.pieces.gagnees).toHaveLength(101);
    expect((await equiper(t, id, { flammes: "arc", klaxon: "clown", plaque: "damier" })).body.pieces).toMatchObject({ flammes: "arc", klaxon: "clown", plaque: "damier" });
  });

  it("« Changer mon code » : les pièces suivent le joueur ; l'effacement d'un joueur les efface avec son choix", async () => {
    const TOKEN = "jeton-admin-de-test-assez-long";
    const t = await makeApi({ adminToken: TOKEN });
    const id = playerId(8111);
    await t.call("POST", "/api/submit", { playerId: id, name: "Pilote", date: DATE, replay: fast.code }, as(id));
    await joursJoues(t, id, 4);
    await equiper(t, id, { flammes: "bleue", numero: 12 });
    const nouveau = playerId(8112);
    expect((await t.call("POST", "/api/me/code", { newId: nouveau }, as(id))).status).toBe(200);
    expect((await lire(t, nouveau)).body.choix.pieces).toMatchObject({ flammes: "bleue", numero: 12 });
    const code = `CDJ2.${nouveau}.${crc32Hex(new TextEncoder().encode(nouveau))}`;
    const droits = { headers: { Authorization: `Bearer ${TOKEN}` } };
    expect((await t.call("POST", "/api/admin/effacer", { code, confirmer: true }, droits)).status).toBe(200);
    expect(await t.db.first("SELECT 1 AS x FROM garage_choices WHERE player_id = ?", [nouveau])).toBeNull();
  });

  it("le profil (GET /api/me) porte les pièces avec le choix, et seulement quand il y en a", async () => {
    const { t, id } = await joueur(8113);
    await equiper(t, id, {});
    expect((await t.call("GET", "/api/me", undefined, as(id))).body.garage.pieces).toBeUndefined();
    await joursJoues(t, id, 4);
    await equiper(t, id, { flammes: "bleue" }, minute(t) + 1);
    expect((await t.call("GET", "/api/me", undefined, as(id))).body.garage.pieces).toMatchObject({ flammes: "bleue" });
  });
});

describe(`les pièces du Garage sur le service CrazyGames (${TEST_DB})`, () => {
  const TRACK_ID = "30111";
  const COMPTE = "UOuZBKgjwpY9k4TSBB2NPugbsHD3";
  const jeton = (p: Paire) => signer(p, { userId: COMPTE, gameId: TRACK_ID, username: "RustyCake.ZU9H", profilePictureUrl: null, iat: NOON / 1000, exp: NOON / 1000 + 3600 });
  async function cg() {
    const a = await paire("ingame-auth");
    const t = await makeApi({ environment: "recette", crazygames: { jeux: { track: TRACK_ID }, jwksFixe: { keys: [a.jwk] } } });
    t.clock.now = NOON;
    return { t, a, jt: auth(await jeton(a)) };
  }

  it("la campagne seule : les jours joués ne donnent rien, les circuits finis donnent les pièces ; les pièces non gagnées retombent sur celles de départ", async () => {
    const { t, jt } = await cg();
    // Le compte joue : le joueur existe (l'envoi du Défi du jour le crée).
    expect((await t.call("POST", "/api/submit", { date: DATE, replay: fast.code }, jt)).status).toBe(200);
    const id = await joueurDeCompte(COMPTE);
    await joursJoues(t, id, 20); // 21 jours joués : sans effet sur CrazyGames
    expect((await t.call("GET", "/api/garage", undefined, jt)).body.pieces).toEqual({ gagnees: [] });
    await coupeFinie(t, id, 1); // 5 circuits : flammes bleues, jantes noires (l'étoile est offerte)
    const g = await t.call("GET", "/api/garage", undefined, jt);
    expect(g.body.pieces.gagnees).toEqual(["flammes:bleue", "jantes:noir", "fumee:bleue"]);
    const r = await t.call("PUT", "/api/garage", { voiture: ORANGE, pieces: { flammes: "bleue", jantes: "noir", plaque: "noire", klaxon: "fanfare" }, minute: Math.floor(NOON / 60_000) }, jt);
    expect(r.body).toMatchObject({ enregistre: true, pieces: { ...PIECES_PAR_DEFAUT, flammes: "bleue", jantes: "noir" } });
  });

  it("les voitures y suivent aussi la campagne (la GT offerte, la rallye à la coupe 1) et un invité ne peut pas équiper", async () => {
    const { t, jt } = await cg();
    expect((await t.call("POST", "/api/submit", { date: DATE, replay: fast.code }, jt)).status).toBe(200);
    const id = await joueurDeCompte(COMPTE);
    const voitures = (await t.call("GET", "/api/garage", undefined, jt)).body.voitures as { id: string; debloquee: boolean }[];
    expect(voitures.filter((v) => v.debloquee).map((v) => v.id)).toEqual(["civile", "gt"]);
    const rallye = { id: "rallye", couleur: 0, motif: "course", teinteMotif: 0 };
    const m = Math.floor(NOON / 60_000);
    expect((await t.call("PUT", "/api/garage", { voiture: rallye, minute: m }, jt)).body.enregistre).toBe(false);
    await coupeFinie(t, id, 1);
    expect((await t.call("PUT", "/api/garage", { voiture: rallye, minute: m + 1 }, jt)).body.enregistre).toBe(true);
    expect((await t.call("PUT", "/api/garage", { voiture: rallye, pieces: {}, minute: m + 2 }, {})).status, "un invité n'écrit pas").toBe(401);
  });
});
