import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { daysFromCivil } from "@cdj/core";
import { lireJour, seuilsDuJour } from "@cdj/tower-sim";

// Lot TW-S — le jeu lit les seuils du fichier du jour (`seuilsDuJour`, la fonction du serveur) : le 10/11 donne 46 997, jamais l'estimation du jour (52 800). Le test remplace seulement la lecture du fichier
// (`chargerJour`) par le vrai fichier du dépôt ; l'accord avec le serveur (mêmes seuils pour un même jour) est prouvé par `apps/api/test/towerSeuilsFiges.test.ts`, qui compare les deux à la même fonction.
const fichier = (date: string): unknown => JSON.parse(readFileSync(new URL(`../public/jours/${date}.json`, import.meta.url), "utf8"));
const etat = vi.hoisted(() => ({ date: "2026-11-10", sansMedailles: false }));
vi.mock("../src/jour", async () => {
  const { lireJour: lire } = await import("@cdj/tower-sim");
  const { daysFromCivil: jourCivil } = await import("@cdj/core");
  const { readFileSync: lireFichier } = await import("node:fs");
  return {
    chargerJour: async (jour: number) => {
      const [a, m, j] = etat.date.split("-").map(Number) as [number, number, number];
      const brut = JSON.parse(lireFichier(new URL(`../public/jours/${etat.date}.json`, import.meta.url), "utf8")) as Record<string, unknown>;
      const lu = lire(brut, jourCivil(a, m, j));
      if (typeof lu === "string" || jour !== jourCivil(a, m, j)) throw new Error("fichier de test illisible");
      return { contenu: lu.contenu, medailles: etat.sansMedailles ? null : lu.medailles, preuve: null, sim: lu.sim };
    },
  };
});
const { preparerJour } = await import("../src/preparation");
const { lireOptions } = await import("../src/urlOptions");

beforeEach(() => {
  etat.date = "2026-11-10";
  etat.sansMedailles = false;
});

describe("lot TW-S — le jeu lit les seuils du fichier du jour", () => {
  it("le 10/11 : 46 997, définitifs (pas provisoires), ceux de `seuilsDuJour` — pas l'estimation du jour", async () => {
    const p = await preparerJour(lireOptions("", false), daysFromCivil(2026, 11, 10));
    expect(p.medailles).toEqual({ medailles: { auteur: 46_997, or: 23_498, argent: 14_099, bronze: 7_049 }, provisoire: false, enCalcul: false });
    const lu = lireJour(fichier("2026-11-10"), daysFromCivil(2026, 11, 10));
    if (typeof lu === "string") throw new Error(lu);
    expect(p.medailles.medailles).toEqual(seuilsDuJour(lu));
    expect(seuilsDuJour({ contenu: lu.contenu, medailles: null }).auteur).toBe(52_800);
  });

  it("trois autres jours passés : les seuils de leur fichier", async () => {
    for (const date of ["2026-11-13", "2026-12-03", "2026-12-16"]) {
      etat.date = date;
      const [a, m, j] = date.split("-").map(Number) as [number, number, number];
      const p = await preparerJour(lireOptions("", false), daysFromCivil(a, m, j));
      const lu = lireJour(fichier(date), daysFromCivil(a, m, j));
      if (typeof lu === "string") throw new Error(lu);
      expect(p.medailles.medailles, date).toEqual(lu.medailles);
      expect(p.medailles.provisoire, date).toBe(false);
    }
  });

  it("un jour dont le fichier n'a pas de seuils n'en a pas de définitifs : hors production le bot les calcule (« en calcul »)", async () => {
    etat.sansMedailles = true;
    const p = await preparerJour(lireOptions("", false), daysFromCivil(2026, 11, 10));
    expect(p.medailles).toEqual({ medailles: null, provisoire: false, enCalcul: true });
  });
});
