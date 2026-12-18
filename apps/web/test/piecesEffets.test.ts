import { PIECES } from "@cdj/sim";
import { describe, expect, it } from "vitest";
import { QUALITY_RATE } from "../src/fx";
import { teinteFumee, TAUX_QUALITE } from "../src/voiture/effetsPieces";
import { FUMEES, NEONS } from "../src/voiture/piecesAspect";

// Lot TCG11d : les effets (néons, fumée colorée) lisent des tables du Garage ; les taux de qualité de `effetsPieces` sont une copie (un import ferait sortir `fx.ts` du premier chargement).
describe("les effets du Garage (TCG11d)", () => {
  it("les taux par niveau de qualité sont ceux de `fx.ts`", () => {
    expect([...TAUX_QUALITE]).toEqual([QUALITY_RATE[0], QUALITY_RATE[1], QUALITY_RATE[2]]);
  });
  it("chaque néon et chaque fumée du catalogue a sa couleur (« aucun », « classique » et l'arc-en-ciel mis à part)", () => {
    for (const id of PIECES.neon) if (id !== "aucun" && id !== "arc") expect(NEONS[id], `néon ${id}`).toBeTypeOf("number");
    for (const id of PIECES.fumee) if (id !== "classique" && id !== "arc") expect(FUMEES[id], `fumée ${id}`).toBeTypeOf("number");
  });
  it("la fumée classique n'a pas de teinte, les autres en ont une (trois composantes entre 0 et 1)", () => {
    expect(teinteFumee("classique", 0)).toBeNull();
    for (const id of PIECES.fumee.filter((i) => i !== "classique")) {
      const t = teinteFumee(id, 1.3)!;
      expect(t, id).toHaveLength(3);
      for (const c of t) expect(c).toBeGreaterThanOrEqual(0), expect(c).toBeLessThanOrEqual(1);
    }
  });
});
