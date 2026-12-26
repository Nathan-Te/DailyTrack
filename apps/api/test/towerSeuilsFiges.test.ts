import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parseDay } from "@cdj/core";
import { empreinteContenu, lireJour, medaillesDe, seuilsDuJour } from "@cdj/tower-sim";
import { empreinteJour as empreinteTower } from "../scripts/tower-empreintes";
import { monterTower } from "../scripts/tower-test";
import { creerTablesTower, gamesAvecTower } from "../scripts/tower-aide";
import { makeApi, ouvrirJeu } from "./helpers";

// Lot TW-S — **un jour figé de Tower garde ses seuils** (règle commune « un jour figé fige aussi ses seuils »). Les seuils d'un jour qui porte les siens (`medailles` de son fichier, le Diamant du bot) sont lus dans
// le fichier par `seuilsDuJour` (`@cdj/tower-sim`), le serveur, le jeu et l'empreinte des jours passent par cette seule fonction : monter `MEDAILLES_VERSION` ou changer l'estimation ne les change pas.
// Ce test remplace, pour la durée du fichier, la version des médailles et l'estimation géométrique du paquet (le serveur les importe de `@cdj/tower-sim`) : un jour figé ne doit appeler ni l'une ni l'autre.
const reglesCourantes = vi.hoisted(() => ({ version: 2, faux: false }));
vi.mock("@cdj/tower-sim", async (importOriginal) => {
  const reel = await importOriginal<typeof import("@cdj/tower-sim")>();
  return {
    ...reel,
    get MEDAILLES_VERSION() {
      return reglesCourantes.version;
    },
    estimationGeometrique: (...a: Parameters<typeof reel.estimationGeometrique>) => {
      if (reglesCourantes.faux) throw new Error("un jour figé ne doit pas recalculer ses seuils");
      return reel.estimationGeometrique(...a);
    },
  };
});

const JOURS = join(__dirname, "../../tower/public/jours");
const D = (date: string): number => parseDay(date)!;
const fichier = (date: string): Record<string, unknown> => JSON.parse(readFileSync(join(JOURS, `${date}.json`), "utf8")) as Record<string, unknown>;
const enSeuils = (m: { auteur: number; or: number; argent: number; bronze: number }) => ({ author: m.auteur, gold: m.or, silver: m.argent, bronze: m.bronze });
/** Trois jours passés préparés, pour le rapport : leurs seuils d'avant (ceux du fichier) et ceux qu'un recalcul donnerait. */
const TROIS = ["2026-11-10", "2026-11-13", "2026-12-03"];

describe("lot TW-S — Tower : un jour figé garde ses seuils", () => {
  it("le 10/11 donne 46 997 (le Diamant de son fichier), pas l'estimation du jour (52 800)", async () => {
    const f = fichier("2026-11-10");
    expect((f.medailles as { auteur: number }).auteur).toBe(46_997);
    const t = await monterTower("2026-11-20", { frozen: { "2026-11-10": f } });
    const r = await t.call("GET", "/api/tower/day/2026-11-10");
    expect(r.body.source).toBe("prepare");
    expect(r.body.medals).toEqual({ author: 46_997, gold: 23_498, silver: 14_099, bronze: 7_049 });
  });

  it("serveur = jeu : sur chaque jour préparé du dépôt, le serveur sert les seuils que `seuilsDuJour` lit dans le fichier (la fonction du jeu)", { timeout: 120_000 }, async () => {
    const dates = readdirSync(JOURS).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map((n) => n.slice(0, 10)).filter((d) => lireJour(fichier(d), D(d)) !== null && typeof lireJour(fichier(d), D(d)) !== "string" && (lireJour(fichier(d), D(d)) as { medailles: unknown }).medailles !== null);
    expect(dates.length).toBeGreaterThan(20);
    const frozen = Object.fromEntries(dates.map((d) => [d, fichier(d)]));
    const t = await monterTower("2027-02-20", { frozen });
    for (const date of dates.slice(0, 12)) {
      const lu = lireJour(frozen[date], D(date));
      if (typeof lu === "string") throw new Error(lu);
      const r = await t.call("GET", `/api/tower/day/${date}`);
      expect(r.body.source, date).toBe("prepare");
      expect(r.body.medals, date).toEqual(enSeuils(seuilsDuJour(lu)));
      expect(r.body.medals, date).toEqual(enSeuils(lu.medailles!));
    }
  });

  it("un jour figé garde ses seuils même si MEDAILLES_VERSION monte et que l'estimation change : la règle change, le jour est relu dans son fichier, les seuils restent", { timeout: 60_000 }, async () => {
    const f = { "2026-11-10": fichier("2026-11-10") };
    reglesCourantes.version = 2;
    reglesCourantes.faux = false;
    const a = await monterTower("2026-11-20", { frozen: f });
    const avant = (await a.call("GET", "/api/tower/day/2026-11-10")).body.medals;
    const ligneA = await a.db.first<{ rule: string }>("SELECT rule FROM tower_levels WHERE day = ?", [D("2026-11-10")]);
    expect(ligneA!.rule).toContain("-m2-");
    try {
      reglesCourantes.version = 4; // un recalibrage des médailles
      reglesCourantes.faux = true; // et plus aucune estimation permise
      const b = await makeApi({ seed: false, db: a.db, games: gamesAvecTower({ frozen: f }) });
      await creerTablesTower(b.db);
      await ouvrirJeu(b, "tower");
      b.clock.now = a.clock.now;
      const apres = await b.call("GET", "/api/tower/day/2026-11-10");
      expect(apres.status).toBe(200);
      expect(apres.body.medals).toEqual(avant);
      expect(apres.body.medals).toEqual({ author: 46_997, gold: 23_498, silver: 14_099, bronze: 7_049 });
      const ligneB = await b.db.first<{ rule: string; medals: string }>("SELECT rule, medals FROM tower_levels WHERE day = ?", [D("2026-11-10")]);
      expect(ligneB!.rule, "la règle a changé : le jour a bien été recalculé, pas relu").toContain("-m4-");
      expect(JSON.parse(ligneB!.medals)).toEqual(medaillesDe(46_997, 3));
      // Le jour figé n'a pas appelé l'estimation du paquet (interdite ici) : ses seuils viennent de son fichier.
    } finally {
      reglesCourantes.version = 2;
      reglesCourantes.faux = false;
    }
  });

  it("l'empreinte d'un jour couvre ses seuils : le fichier fige les siens, un jour sans fichier suit l'estimation courante, un seuil changé change l'empreinte", () => {
    const jour = D("2026-11-10");
    const dossier = mkdtempSync(join(tmpdir(), "tower-seuils-"));
    const f = fichier("2026-11-10");
    writeFileSync(join(dossier, "2026-11-10.json"), JSON.stringify(f));
    const avecFichier = empreinteTower(jour, dossier);
    expect(avecFichier.ok).toBe(true);
    expect(avecFichier).toEqual(empreinteTower(jour, JOURS)); // la même empreinte que celle du dépôt
    // Sans fichier : l'estimation du jour (52 800), donc une autre empreinte — c'est ce qui arrête la mise en production si un jour protégé perd son fichier.
    expect(empreinteTower(jour, null).h).not.toBe(avecFichier.h);
    // Les seuils du fichier entrent dans l'empreinte : un Diamant écrit autrement est un autre jour.
    writeFileSync(join(dossier, "2026-11-10.json"), JSON.stringify({ ...f, medailles: { ...(f.medailles as object), auteur: 46_998 } }));
    expect(empreinteTower(jour, dossier).h).not.toBe(avecFichier.h);
  });

  it("seuilsDuJour : les seuils du fichier d'abord ; l'estimation seulement pour un jour qui n'en porte pas", () => {
    const lu = lireJour(fichier("2026-11-10"), D("2026-11-10"));
    if (typeof lu === "string") throw new Error(lu);
    expect(seuilsDuJour(lu)).toEqual(lu.medailles);
    expect(seuilsDuJour({ contenu: lu.contenu, medailles: null })).toEqual({ auteur: 52_800, or: 26_400, argent: 15_840, bronze: 7_920 });
    expect(empreinteContenu(lu.contenu)).toBeTruthy();
  });

  it("rapport : les seuils de trois jours passés avant (fichier) et après (serveur) sont identiques", { timeout: 60_000 }, async () => {
    const frozen = Object.fromEntries(TROIS.map((d) => [d, fichier(d)]));
    const t = await monterTower("2026-12-20", { frozen });
    for (const d of TROIS) {
      const lu = lireJour(frozen[d], D(d));
      if (typeof lu === "string") throw new Error(lu);
      const r = await t.call("GET", `/api/tower/day/${d}`);
      expect(r.body.medals, d).toEqual(enSeuils(lu.medailles!));
    }
  });
});
