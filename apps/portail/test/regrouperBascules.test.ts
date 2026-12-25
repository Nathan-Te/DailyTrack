import { describe, expect, it } from "vitest";
// @ts-expect-error — module JavaScript du dépôt (scripts/), sans déclarations
import { calendrierRegroupe, planDesFichiers, refusDeLaDate, texteDuCalendrier } from "../../../scripts/regrouper-bascules.mjs";

// Lot VP1 : `npm run regrouper-bascules`, pour trois dates.
const CALENDRIER = [
  { depuis: "2026-10-16", generateur: 26 },
  { depuis: "2026-12-18", generateur: 27 },
  { depuis: "2026-12-29", generateur: 32 },
];

describe("regrouper les bascules manquées", () => {
  for (const date of ["2026-12-26", "2027-01-02", "2027-01-08"]) {
    it(`${date} : une seule bascule, les jours d'avant du code en production, rien de figé à partir de la date`, () => {
      expect(calendrierRegroupe(CALENDRIER, 26, 32, date)).toEqual([CALENDRIER[0], { depuis: date, generateur: 32 }]);
      const depot = { "2026-12-22.json": "g26", "2026-12-23.json": "g29", "2026-12-28.json": "g31" };
      const prod = { "2026-12-22.json": "g26", "2026-12-23.json": "g26", "2026-12-25.json": "g26", "2026-12-28.json": "g26" };
      const plan = planDesFichiers(depot, prod, date);
      expect(plan.orphelins).toEqual([]);
      expect(plan.remplaces).toContain("2026-12-23.json");
      expect(plan.remplaces).not.toContain("2026-12-22.json");
      expect(plan.retires).toEqual(Object.keys(depot).filter((n) => n.slice(0, 10) >= date));
      expect([...plan.ajoutes, ...plan.remplaces].every((n) => n.slice(0, 10) < date)).toBe(true);
    });
  }

  it("refuse aujourd'hui, le passé et une date illisible", () => {
    expect(refusDeLaDate("2026-12-26", "2026-12-25")).toBeNull();
    for (const d of ["2026-12-25", "2026-12-01", "demain", "2027-02-30", undefined]) expect(refusDeLaDate(d, "2026-12-25"), String(d)).not.toBeNull();
  });

  it("un jour du dépôt que le code en production ne produit pas est signalé ; même générateur : aucune entrée ajoutée ; le fichier écrit se relit", () => {
    expect(planDesFichiers({ "2026-12-01.json": "x" }, {}, "2027-01-02").orphelins).toEqual(["2026-12-01.json"]);
    expect(calendrierRegroupe(CALENDRIER, 32, 32, "2027-01-02")).toEqual(CALENDRIER);
    expect(JSON.parse(texteDuCalendrier(CALENDRIER))).toEqual({ format: 1, bascules: CALENDRIER });
  });
});
