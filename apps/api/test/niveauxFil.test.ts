import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { daysFromCivil, formatDay } from "@cdj/core";
import { parisDayStart } from "@cdj/clock";
import { BASCULES_GENERATEUR, calendrierPourLesTests, dailyLevel, declareFrozenGenerators } from "@cdj/jump-sim";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApi } from "../src/api";
import { executeurFil } from "../src/jeux/fil";
import type { Logger } from "../src/log";
import { type DemandeNiveau, type ExecuteurNiveaux, type ReponseNiveau, DELAI_NIVEAU_MS, calculerNiveau, executeurNiveauxPrincipal } from "../src/niveauxFil";
import { openTestDb, TEST_DB } from "./helpers";

// Lot JC2 : ici, le vrai calendrier des bascules (`helpers` installe « le code partout ») : le fil de calcul a le sien, les deux doivent voir le même.
// Les jours de Jump demandés sont donc après la dernière bascule (ceux d'avant viennent de leurs fichiers figés).
calendrierPourLesTests(BASCULES_GENERATEUR);

// Lot D3 (C9) : le niveau du lendemain est prêt avant minuit, et le calcul du niveau ne bloque plus le fil principal. **Aucun niveau ne change** : le fil de calcul et le fil principal donnent le même niveau, date par date.

const D = (date: string): number => daysFromCivil(Number(date.slice(0, 4)), Number(date.slice(5, 7)), Number(date.slice(8, 10)));
// Lot VP1 : les jours de Jump suivent la dernière bascule du calendrier réel (`npm run regrouper-bascules` la déplace).
const BASCULE = D(BASCULES_GENERATEUR.at(-1)!.depuis);
const APRES = (n: number): string => formatDay(BASCULE + n);
// Ce que le serveur déclare au démarrage (`contratJump`) : le générateur de chaque niveau figé de l'image. Le thème d'un jour en dépend ; le fil de calcul ne l'a pas de lui-même (état du module), la demande le porte.
const generateurs: Record<string, number> = Object.fromEntries(
  readdirSync(new URL("../../jump/public/levels/", import.meta.url))
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map((f) => [f.slice(0, 10), (JSON.parse(readFileSync(new URL(`../../jump/public/levels/${f}`, import.meta.url), "utf8")) as { generatorVersion: number }).generatorVersion]),
);
const dossier = mkdtempSync(join(tmpdir(), "niveaux-fil-"));
const fichier = join(dossier, "niveaux-fil.mjs");

beforeAll(async () => {
  await build({
    entryPoints: [new URL("../src/niveauxFilTravail.ts", import.meta.url).pathname],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    outfile: fichier,
    banner: { js: "import { createRequire as __cdjRequire } from 'node:module'; const require = __cdjRequire(import.meta.url);" },
    logLevel: "silent",
  });
});
afterAll(() => rmSync(dossier, { recursive: true, force: true }));

type Ligne = { severity: string; message: string; fields: Record<string, unknown> };
function journal(): { log: Logger; lignes: Ligne[] } {
  const lignes: Ligne[] = [];
  return { lignes, log: (severity, message, fields = {}) => void lignes.push({ severity, message, fields }) };
}
const message = (lignes: Ligne[], texte: string) => lignes.filter((l) => l.message === texte);

describe(`le calcul du niveau dans un fil (${TEST_DB})`, () => {
  it("le fil de calcul et le fil principal donnent exactement le même niveau : Jump et Track, plusieurs jours, une variante et un thème imposé", async () => {
    const fil = executeurFil<DemandeNiveau, ReponseNiveau>(fichier, { delaiMs: DELAI_NIVEAU_MS });
    const principal = executeurNiveauxPrincipal();
    try {
      const demandes: DemandeNiveau[] = [
        ...[APRES(0), APRES(1), APRES(3), APRES(5)].map((d) => ({ jeu: "jump" as const, day: D(d), fige: undefined, generateurs })),
        ...["2026-10-14", "2026-12-24", "2026-12-01"].map((d) => ({ jeu: "track" as const, day: D(d), variante: 0, theme: null })),
        { jeu: "track", day: D("2026-12-24"), variante: 2, theme: null },
        { jeu: "campagne", coupe: 0, circuit: 0 }, // lot PCG2 : un circuit de la campagne, refait depuis le registre
      ];
      for (const d of demandes) {
        const a = await fil.rejouer(d);
        const b = await principal.rejouer(d);
        expect(a, `${d.jeu} ${"day" in d ? d.day : `${d.coupe + 1}-${d.circuit + 1}`}`).toEqual(b);
        expect(a).toEqual(calculerNiveau(d));
      }
    } finally {
      await fil.fermer?.();
    }
  }, 120_000);

  it("le thème de Jump dépend des niveaux figés déclarés : le fil reçoit la déclaration avec la demande (sans elle il calculerait un autre niveau, le smoke de l'image l'a montré)", async () => {
    const fil = executeurFil<DemandeNiveau, ReponseNiveau>(fichier, { delaiMs: DELAI_NIVEAU_MS });
    try {
      const jour = BASCULE + 1;
      const avec = (await fil.rejouer({ jeu: "jump", day: jour, fige: undefined, generateurs })) as { info: { id: string; hash: string; theme: string } };
      const sans = (await fil.rejouer({ jeu: "jump", day: jour, fige: undefined, generateurs: {} })) as { info: { id: string; hash: string; theme: string } };
      // Le niveau « du jeu » : calculé ici après la même déclaration que fait le serveur.
      declareFrozenGenerators(generateurs);
      const attendu = dailyLevel(jour);
      expect(avec.info.hash).toBe(attendu.hash);
      expect(avec.info.theme).toBe(attendu.theme);
      // Lot JC1 : la déclaration ne change plus que le thème des jours voisins d'un jour figé d'avant le sac (g22 et avant) ; depuis la bascule vers g27 le fil ne génère plus de tels jours
      // (le 04/11 est g26 : il vient de son fichier). Sans la déclaration, un jour g27 est donc le même niveau : on vérifie seulement que le fil rend celui du jeu dans les deux cas.
      expect(sans.info.hash).toBe(avec.info.hash);
    } finally {
      await fil.fermer?.();
    }
  }, 120_000);

  it("de bout en bout : un serveur dont le niveau vient du fil rend les mêmes réponses qu'un serveur qui calcule sur place (Track, Jump, portail)", async () => {
    const jour = BASCULE + 1;
    const horloge = parisDayStart(jour) + 12 * 3_600_000;
    const fil = executeurFil<DemandeNiveau, ReponseNiveau>(fichier, { delaiMs: DELAI_NIVEAU_MS });
    const dbA = await openTestDb();
    const dbB = await openTestDb();
    try {
      const A = createApi({ db: dbA, now: () => horloge, niveauxExecuteur: fil, allowCopies: true });
      const B = createApi({ db: dbB, now: () => horloge, allowCopies: true });
      const lire = async (api: ReturnType<typeof createApi>, chemin: string) => {
        const r = await api.handle(new Request(`http://api.test${chemin}`), { clientKey: "203.0.113.7" });
        return { status: r.status, corps: await r.json() };
      };
      for (const chemin of [`/api/day/${APRES(1)}`, `/api/jump/day/${APRES(1)}`, "/api/portail/jour"]) {
        const a = await lire(A, chemin);
        const b = await lire(B, chemin);
        expect(a.status, chemin).toBe(200);
        expect(a, chemin).toEqual(b);
      }
      // Ce que le fil a calculé est ce qui est gardé en base : le circuit et le niveau sont les mêmes que sur place.
      const ligne = (db: typeof dbA, table: string) => db.first<Record<string, unknown>>(`SELECT * FROM ${table} WHERE day = ?`, [jour]);
      const sansHorodatage = (r: Record<string, unknown> | null) => {
        const { created_at: _c, ...reste } = r ?? {};
        return reste;
      };
      expect(sansHorodatage(await ligne(dbA, "circuits"))).toEqual(sansHorodatage(await ligne(dbB, "circuits")));
      expect(sansHorodatage(await ligne(dbA, "jump_levels"))).toEqual(sansHorodatage(await ligne(dbB, "jump_levels")));
    } finally {
      await fil.fermer?.();
      dbA.close();
      dbB.close();
    }
  }, 120_000);
});

describe(`le niveau du lendemain, prêt avant minuit (${TEST_DB})`, () => {
  const jour = BASCULE + 1;
  const minuit = parisDayStart(jour + 1);
  const quand = { trenteCinq: minuit - 25 * 60_000, quinze: minuit - 15 * 60_000, vingtH: minuit - 4 * 3_600_000 };

  it("avant 23 h 30 une requête ne prépare rien ; dans la demi-heure d'avant minuit elle lance la préparation sans l'attendre, et minuit ne calcule plus rien", async () => {
    const db = await openTestDb();
    const { log, lignes } = journal();
    const horloge = { now: quand.vingtH };
    const fil = executeurFil<DemandeNiveau, ReponseNiveau>(fichier, { delaiMs: DELAI_NIVEAU_MS });
    // Lot D3b — « la réponse n'attend pas la préparation » se prouve sans chronomètre : une porte fermée retient tout calcul de niveau, et la réponse doit revenir quand même.
    let porte: Promise<void> = Promise.resolve();
    const ouvrir = { f: () => {} };
    const retenu: ExecuteurNiveaux = { nom: fil.nom, rejouer: async (d) => (await porte, fil.rejouer(d)) };
    try {
      const soir = createApi({ db, now: () => horloge.now, niveauxExecuteur: retenu, allowCopies: true, log });
      const get = async (api: ReturnType<typeof createApi>, chemin: string) => api.handle(new Request(`http://api.test${chemin}`), { clientKey: "203.0.113.7" });

      // 20 h : rien n'est préparé.
      expect((await get(soir, "/api/portail/jour")).status).toBe(200);
      expect(soir.preparerLeLendemain()).toBeNull();
      expect(message(lignes, "niveau du lendemain prêt")).toHaveLength(0);
      expect(await db.first("SELECT 1 AS ok FROM circuits WHERE day = ?", [jour + 1])).toBeNull();

      // 23 h 35 : la requête qui arrive lance la préparation, et sa réponse ne l'attend pas.
      horloge.now = quand.trenteCinq;
      porte = new Promise<void>((r) => (ouvrir.f = r)); // la porte se ferme : aucun calcul de niveau ne finit tant qu'on ne l'ouvre pas
      expect((await get(soir, "/api/portail/jour")).status, "la réponse revient alors que la préparation est retenue").toBe(200);
      const en = soir.preparerLeLendemain();
      expect(en, "la préparation est en cours").not.toBe(undefined);
      expect(message(lignes, "niveau du lendemain prêt"), "rien n'est prêt tant que la porte est fermée").toHaveLength(0);
      expect(await db.first("SELECT 1 AS ok FROM jump_levels WHERE day = ?", [jour + 1])).toBeNull();
      ouvrir.f();
      await en;
      const prets = message(lignes, "niveau du lendemain prêt");
      expect(prets.map((l) => l.fields.jeu).sort()).toEqual(["cdj", "jump"]); // Tower est éteint (absent de la table `jeux`) : rien à préparer
      expect(prets.every((l) => l.fields.jour === APRES(2))).toBe(true);
      expect(await db.first("SELECT 1 AS ok FROM circuits WHERE day = ?", [jour + 1])).not.toBeNull();
      expect(await db.first("SELECT 1 AS ok FROM jump_levels WHERE day = ?", [jour + 1])).not.toBeNull();
      // Une seconde requête de la demi-heure ne refait rien.
      await get(soir, "/api/portail/jour");
      await soir.preparerLeLendemain();
      expect(message(lignes, "niveau du lendemain prêt")).toHaveLength(2);

      // Minuit, une instance neuve : elle lit les niveaux en base et ne calcule ni circuit ni niveau.
      const autre = journal();
      horloge.now = minuit + 2_000;
      const matin = createApi({ db, now: () => horloge.now, allowCopies: true, log: autre.log });
      const r = await get(matin, "/api/portail/jour");
      expect(r.status).toBe(200);
      const corps = (await r.json()) as { date: string; jeux: { jeu: string; numero: number | null; theme: string | null }[] };
      expect(corps.date).toBe(APRES(2));
      expect(corps.jeux.every((j) => j.numero !== null && j.theme !== null)).toBe(true);
      expect(message(autre.lignes, "circuit du jour généré")).toHaveLength(0);
      expect(message(autre.lignes, "DailyJump : niveau du jour calculé")).toHaveLength(0);
    } finally {
      await fil.fermer?.();
      db.close();
    }
  }, 120_000);

  it("aucun niveau ne change : ce que minuit sert est identique avec et sans préparation", async () => {
    const dbA = await openTestDb();
    const dbB = await openTestDb();
    try {
      const horlogeA = { now: quand.quinze };
      const A = createApi({ db: dbA, now: () => horlogeA.now, allowCopies: true });
      await A.handle(new Request("http://api.test/api/portail/jour"), { clientKey: "203.0.113.7" });
      await A.preparerLeLendemain();
      const lire = async (api: ReturnType<typeof createApi>, chemin: string) => {
        const r = await api.handle(new Request(`http://api.test${chemin}`), { clientKey: "203.0.113.7" });
        return { status: r.status, corps: await r.json() };
      };
      const A2 = createApi({ db: dbA, now: () => minuit + 2_000, allowCopies: true });
      const B = createApi({ db: dbB, now: () => minuit + 2_000, allowCopies: true });
      for (const chemin of ["/api/portail/jour", `/api/day/${APRES(2)}`, `/api/jump/day/${APRES(2)}`]) expect(await lire(A2, chemin), chemin).toEqual(await lire(B, chemin));
    } finally {
      dbA.close();
      dbB.close();
    }
  }, 120_000);

  it("un jeu éteint n'est pas préparé, et un jour déjà préparé par l'instance ne l'est pas deux fois", async () => {
    const db = await openTestDb();
    const { log, lignes } = journal();
    const horloge = { now: quand.quinze };
    try {
      const api = createApi({ db, now: () => horloge.now, allowCopies: true, log });
      await api.handle(new Request("http://api.test/api/portail/jour"), { clientKey: "203.0.113.7" });
      await api.preparerLeLendemain();
      expect(message(lignes, "niveau du lendemain prêt").map((l) => l.fields.jeu).sort()).toEqual(["cdj", "jump"]);
      horloge.now += 60_000;
      await api.handle(new Request("http://api.test/api/portail/jour"), { clientKey: "203.0.113.7" });
      await api.preparerLeLendemain();
      expect(message(lignes, "niveau du lendemain prêt")).toHaveLength(2);
      // Jump éteint : sa préparation ne se fait pas pour une instance neuve.
      await db.run("INSERT OR REPLACE INTO jeux (jeu, etat, live_from, periodes, modifie_le) VALUES ('jump', 'off', 0, '[]', 0)");
      const autre = journal();
      const neuve = createApi({ db, now: () => horloge.now, allowCopies: true, log: autre.log });
      await neuve.handle(new Request("http://api.test/api/portail/jour"), { clientKey: "203.0.113.7" });
      await neuve.preparerLeLendemain();
      expect(message(autre.lignes, "niveau du lendemain prêt").map((l) => l.fields.jeu)).toEqual(["cdj"]);
    } finally {
      db.close();
    }
  }, 120_000);
});
