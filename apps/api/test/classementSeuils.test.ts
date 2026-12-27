import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { daysFromCivil, formatDay } from "@cdj/core";
import { refOfPlayer } from "../src/players";
import { GAMES } from "../src/registry";
import { D_ESSAI } from "./jeuNeufAide";
import { defPartyJouet, MIDI as MIDI_PARTY } from "./partyAide";
import { makeApi, openTestDb, ouvrirJeu, parisDayStart, playerId, TEST_DB, type TestApi } from "./helpers";

// Lot PCG4 — **le classement d'un jour porte les seuils des médailles de ce jour**, pour chaque jeu qui en a (la vue d'un jeu de `GET /api/portail/classement`, « Tous » comme « Amis » / « Mon groupe »). Ils
// viennent de là où le serveur les connaît déjà (`portail.jour(day)`, la même source que l'accueil : le fichier du jour figé et ses seuils, sinon le calcul du jeu) ; aucun n'est inventé. Un jour futur est
// refusé comme avant, un jeu sans médailles ne reçoit aucun champ, le cumul non plus. SQLite et libSQL (`file:`), jamais Turso.

const FICHES = readdirSync(new URL("../../../config/jeux", import.meta.url))
  .filter((f) => f.endsWith(".json"))
  .map((f) => (JSON.parse(readFileSync(new URL(`../../../config/jeux/${f}`, import.meta.url), "utf8")) as { id: string }).id)
  .sort();

const PASSE = daysFromCivil(2026, 11, 10); // un jour passé : tous les jeux des fiches ont leur premier jour avant lui, et un fichier de jour figé
const AUJOURDHUI = daysFromCivil(2026, 11, 20);
const midi = (jour: number): number => parisDayStart(jour) + 12 * 3_600_000;
const as = (n: number) => ({ headers: { "X-Player-Id": playerId(n) } });
type Seuils = Record<"author" | "gold" | "silver" | "bronze", number>;
type JeuAccueil = { jeu: string; site: string; seuils: Seuils | null; provisoire?: true };

/** Le fichier du jour figé `PASSE` des jeux dont le fichier porte les seuils, comme le serveur de production les reçoit de son image : sans eux, le serveur recalcule le jour avec les règles d'aujourd'hui (lot B10 : celles de Blocks ont changé depuis). */
const JOURS_FIGES = Object.fromEntries(["blocks", "gravity"].map((jeu) => [jeu, { [formatDay(PASSE)]: JSON.parse(readFileSync(new URL(`../../${jeu}/public/jours/${formatDay(PASSE)}.json`, import.meta.url), "utf8")) as unknown }]));

/** Un serveur à cette date, avec **tous les jeux des fiches** ouverts (`on`). */
async function serveur(jour: number, options: { db?: TestApi["db"]; party?: boolean } = {}): Promise<TestApi> {
  const t = await makeApi({ seed: false, joursFiges: JOURS_FIGES, ...(options.db ? { db: options.db } : {}), ...(options.party ? { games: [...GAMES, defPartyJouet] } : {}) });
  t.clock.now = midi(jour);
  await t.call("GET", "/api/health");
  for (const id of FICHES) await ouvrirJeu(t, id, 0);
  return t;
}
const accueil = async (t: TestApi): Promise<JeuAccueil[]> => (await t.call("GET", "/api/portail/jour")).body.jeux as JeuAccueil[];
/** Les seuils écrits dans le fichier du jour figé d'un jeu (format 2 et suivants : `seuils`). */
const seuilsDuFichier = (jeu: string, jour: number): Seuils => (JSON.parse(readFileSync(new URL(`../../${jeu}/public/jours/${formatDay(jour)}.json`, import.meta.url), "utf8")) as { seuils: Seuils }).seuils;

describe(`classement du jour : les seuils des médailles (${TEST_DB})`, () => {
  it("aujourd'hui : la vue de chaque jeu porte les seuils que l'accueil montre ; le cumul n'en porte pas", { timeout: 120_000 }, async () => {
    const t = await serveur(AUJOURDHUI);
    const jeux = await accueil(t);
    expect(jeux.length).toBe(FICHES.length);
    expect(jeux.filter((j) => j.provisoire)).toEqual([]);
    expect(jeux.filter((j) => j.seuils !== null).length).toBeGreaterThanOrEqual(8); // les jeux à médailles : Track, Jump, Tower, Blocks, Cibles, Gravity, Pinball, Rush, Vertige
    for (const j of jeux) {
      const r = await t.call("GET", `/api/portail/classement?vue=${j.site}`);
      expect(r.status, j.site).toBe(200);
      expect(r.body.seuils, j.site).toEqual(j.seuils ?? undefined); // sans médailles (Pile poil) : aucun champ
      expect("seuils" in r.body, j.site).toBe(j.seuils !== null);
    }
    expect("seuils" in (await t.call("GET", "/api/portail/classement")).body).toBe(false);
  });

  it("un jour passé : les mêmes seuils que ceux que l'accueil montrait ce jour-là, et ceux du fichier du jour figé", { timeout: 120_000 }, async () => {
    const ceJourLa = await accueil(await serveur(PASSE)); // l'accueil du jour passé, le jour même
    const t = await serveur(AUJOURDHUI); // dix jours plus tard : le classement du jour passé
    for (const j of ceJourLa) {
      const r = await t.call("GET", `/api/portail/classement?date=${formatDay(PASSE)}&vue=${j.site}`);
      expect(r.status, j.site).toBe(200);
      expect(r.body.ouvert, j.site).toBe(false);
      expect(r.body.seuils, j.site).toEqual(j.seuils ?? undefined);
      expect("seuils" in r.body, j.site).toBe(j.seuils !== null);
    }
    // Les jeux dont le fichier du jour figé porte ses seuils (points : aucune conversion) : le classement dit ce que le fichier dit. (Tower ne lit pas les siens dans son fichier : il les recalcule, comme l'accueil.)
    for (const jeu of ["blocks", "gravity"]) {
      const r = await t.call("GET", `/api/portail/classement?date=${formatDay(PASSE)}&vue=${jeu}`);
      expect(r.body.seuils, jeu).toEqual(seuilsDuFichier(jeu, PASSE));
    }
  });

  it("un jour futur est refusé comme avant, sans aucun seuil", async () => {
    const t = await serveur(AUJOURDHUI);
    for (const requete of [`date=${formatDay(AUJOURDHUI + 1)}&vue=track`, `date=${formatDay(AUJOURDHUI + 30)}&vue=jump`, `date=${formatDay(AUJOURDHUI + 1)}`]) {
      const r = await t.call("GET", `/api/portail/classement?${requete}`);
      expect(r.status, requete).toBe(404);
      expect(r.body.error).toBe("unknown_day");
      expect("seuils" in r.body).toBe(false);
    }
  });

  it("un jeu sans médailles (Party) : aucun champ `seuils`", { timeout: 30_000 }, async () => {
    const t = await makeApi({ seed: false, games: [...GAMES, defPartyJouet] });
    t.clock.now = MIDI_PARTY;
    await t.call("GET", "/api/health");
    await ouvrirJeu(t, "track", 0);
    await ouvrirJeu(t, defPartyJouet.code, D_ESSAI - 3);
    const j = (await accueil(t)).find((x) => x.jeu === defPartyJouet.code)!;
    expect(j.seuils).toBeNull();
    const r = await t.call("GET", `/api/portail/classement?vue=${j.site}`);
    expect(r.status).toBe(200);
    expect("seuils" in r.body).toBe(false);
    expect((await t.call("GET", "/api/portail/classement?vue=track")).body.seuils).toBeTruthy(); // Track garde les siens
  });

  it("« Amis » et « Mon groupe » portent les mêmes seuils que « Tous » (un jour passé aussi)", { timeout: 60_000 }, async () => {
    const t = await serveur(AUJOURDHUI);
    await t.db.run("INSERT OR IGNORE INTO players (id, name, created_at, updated_at, name_key, ref) VALUES (?, ?, 0, 0, ?, ?)", [playerId(1), "Alice", "alice", (await refOfPlayer(playerId(1))) as string]);
    for (const date of [null, formatDay(PASSE)]) {
      const q = (vue: string, filtre?: string) => `/api/portail/classement?vue=${vue}${date ? `&date=${date}` : ""}${filtre ? `&filtre=${filtre}` : ""}`;
      for (const vue of ["track", "jump", "tower", "blocks"]) {
        const tous = (await t.call("GET", q(vue))).body;
        expect(tous.seuils, `${vue} ${date}`).toBeTruthy();
        const amis = await t.call("GET", q(vue, "amis"), undefined, as(1));
        expect(amis.status, `${vue} ${date} amis : ${JSON.stringify(amis.body)}`).toBe(200);
        expect(amis.body.seuils, `${vue} ${date} amis`).toEqual(tous.seuils);
        expect("seuils" in (await t.call("GET", q("cumul", "amis"), undefined, as(1))).body).toBe(false);
      }
    }
  });

  it("Turso sobre : une fois lus, les seuils sont gardés avec le classement du jour — la deuxième lecture n'écrit ni ne lit rien en base", { timeout: 60_000 }, async () => {
    const inner = await openTestDb();
    let instructions = 0;
    const compte: TestApi["db"] = {
      run: (s, p) => (instructions++, inner.run(s, p)),
      first: (s, p) => (instructions++, inner.first(s, p)),
      all: (s, p) => (instructions++, inner.all(s, p)),
    } as TestApi["db"];
    const t = await serveur(AUJOURDHUI, { db: compte });
    const url = `/api/portail/classement?date=${formatDay(PASSE)}&vue=track`;
    const premiere = await t.call("GET", url);
    expect(premiere.body.seuils).toBeTruthy();
    const avant = instructions;
    const seconde = await t.call("GET", url);
    expect(seconde.body.seuils).toEqual(premiere.body.seuils);
    expect(instructions - avant).toBe(0);
    // La réponse publique d'un jour fermé garde son en-tête de cache, seuils compris.
    expect(seconde.headers?.get?.("cache-control") ?? "").toContain("public");
  });
});
