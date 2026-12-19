import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot JCG11 — la caméra du niveau du jour anticipe d'après la grille, jamais d'après la preuve de l'auteur (qui ne quitte pas le serveur). La caméra elle-même est testée dans `packages/jump-sim/test/vueGeometrie.test.ts` ;
// ici, le branchement : ce que `main.ts` lui passe.
const main = readFileSync(join(import.meta.dirname, "../src/main.ts"), "utf8");
const visee = main.slice(main.indexOf("function viseeCampagne("), main.indexOf("/** Le personnage vient d'être posé"));

describe("branchement de la caméra du niveau du jour (lot JCG11)", () => {
  it("dans la campagne : le trajet de la preuve ; ailleurs : la grille et l'état de la partie, rien d'autre", () => {
    expect(visee).toContain("campagneCtl.vue(");
    expect(visee).toContain("vueGeo.vue(level, session.state, session.params, cx, cy,");
    expect(visee).not.toMatch(/replay|preuve|first\b|routeDe|vueRoute/i);
  });

  it("le niveau du jour n'importe pas le trajet de la preuve : `vueAnticipee` n'est lu que par la campagne", () => {
    expect(main).toContain('from "@cdj/jump-sim/src/vueGeometrie"');
    expect(main).not.toContain("vueAnticipee");
  });
});
