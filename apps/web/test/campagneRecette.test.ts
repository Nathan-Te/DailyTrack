import { describe, expect, it } from "vitest";
import { REGISTRE_CAMPAGNE, campagneTrackId, circuitCampagne, empreinteTexte, type PlaceCampagne } from "@cdj/sim";
import { computeCampagne } from "../src/circuitCalc";

// Lot TCG11 — **le jeu et le serveur font le même circuit** : la recette que la page envoie au fil de calcul (`campagne/modeCampagne.ts`) doit porter la mécanique exigée et, pour un
// circuit posé à la main, son texte. Un circuit par mécanique et un à loopings suffisent (les 50 sont refaits côté simulation).

const places: PlaceCampagne[] = [];
const vues = new Set<string>();
REGISTRE_CAMPAGNE.coupes.forEach((c, coupe) =>
  c.circuits.forEach((e, circuit) => {
    const cle = e.spec ? "posé" : (e.mecanique ?? "libre");
    if (!vues.has(cle)) {
      vues.add(cle);
      places.push({ coupe, circuit });
    }
  }),
);

describe("la recette du fil de calcul", () => {
  it("couvre un circuit posé à la main et les mécaniques exigées", () => {
    expect([...vues].sort()).toEqual(expect.arrayContaining(["posé", "murs", "obstacles", "plaques"]));
  });

  for (const place of places) {
    it(`${place.coupe + 1}-${place.circuit + 1} : le circuit du registre, au temps du pilote près`, () => {
      const e = circuitCampagne(place)!;
      const c = computeCampagne({ id: campagneTrackId(place, e.g), graine: e.graine, g: e.g, echelle: e.echelle, piloteMin: e.piloteMin, piloteMax: e.piloteMax, theme: REGISTRE_CAMPAGNE.coupes[place.coupe]!.theme, mecanique: e.mecanique, spec: e.spec, medailles: e.medailles });
      expect(c).not.toBeNull();
      expect(empreinteTexte(c!.spec)).toBe(e.empreinte);
      expect(c!.authorMs).toBe(e.pilote);
    });
  }
});
