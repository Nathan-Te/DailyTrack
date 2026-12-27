import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDay } from "@cdj/core";
import { contenuDeScenario, dailyBlocks, empreinteContenu, enregistrer, estScenario, lireJourFige, Partie, rejouer, seuilsDuJour } from "../src/index";
import { jouerDiamant } from "../src/diamant";
import { jouerFaible } from "../src/faible";
import { jouerGlouton } from "../src/glouton";

// Lot B10 — les jours SERVIS AVANT les symboles (règles v3, tirage v6) ne changent pas d'un bit : `fixtures/v3-reference.json` a été écrit par le code d'avant le lot (jamais régénéré) ; le code d'aujourd'hui doit rendre la même chose.
const ref = JSON.parse(readFileSync(new URL("./fixtures/v3-reference.json", import.meta.url), "utf8")) as {
  g: number;
  sim: number;
  jours: { date: string; empreinte: string }[];
  parties: { bot: "faible" | "moyen" | "diamant"; date: string; scenario?: string; code: string; resultat: unknown }[];
};
const bots = { faible: jouerFaible, moyen: jouerGlouton, diamant: jouerDiamant };

describe("les jours de règles v3 (avant le lot B10)", () => {
  it("le tirage de 30 jours a la même empreinte", () => {
    for (const j of ref.jours) expect(empreinteContenu(dailyBlocks(parseDay(j.date)!, ref.g)), j.date).toBe(j.empreinte);
  });
  it("chaque partie de référence se rejoue au même résultat, et chaque bot y rejoue les mêmes coups", () => {
    for (const p of ref.parties) {
      const c = p.scenario && estScenario(p.scenario) ? contenuDeScenario(p.scenario, ref.g) : dailyBlocks(parseDay(p.date)!, ref.g);
      expect(rejouer(c, p.code), `${p.bot} ${p.date} ${p.scenario ?? ""}`).toEqual(p.resultat);
      const b = bots[p.bot](c);
      expect(enregistrer(c, b.actions)).toBe(p.code);
    }
  });
  it("aucun symbole n'y arrive jamais, aucun n'est annoncé", () => {
    const c = dailyBlocks(parseDay("2026-12-01")!, ref.g);
    const p = new Partie(c);
    expect(p.annonce()).toBeNull();
    for (const a of jouerDiamant(c).actions) {
      expect(p.portes).toEqual([null, null, null]);
      expect(p.jouerAction(a)!.etapes.length).toBeLessThanOrEqual(1);
    }
    expect(p.meilleureChaine).toBe(0);
  });
  it("tous les jours figés du dépôt se relisent, avec leur tirage et leurs seuils", () => {
    const dossier = new URL("../../../apps/blocks/public/jours/", import.meta.url);
    const fichiers = readdirSync(dossier).filter((f) => f.endsWith(".json"));
    expect(fichiers.length).toBeGreaterThan(60);
    for (const f of fichiers) {
      const brut = JSON.parse(readFileSync(new URL(f, dossier), "utf8")) as { g: number; seuils: unknown };
      const c = lireJourFige(brut);
      expect(c?.g, f).toBe(brut.g);
      expect(seuilsDuJour(c!)).toEqual(brut.seuils);
    }
  });
});
