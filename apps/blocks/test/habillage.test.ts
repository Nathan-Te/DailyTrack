import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot UI4-B — le ménage : l'ancien habillage propre à Blocks (cadres d'encre, fonds crème, pointillés, plaques à ombre nette) ne revient pas.
const APP = join(__dirname, "..");
const lire = (f: string): string => readFileSync(join(APP, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("l'habillage de Blocks est celui de la variante douce", () => {
  it("activée en entier : l'attribut, la feuille douce à la place de celle du kit, les écrans à la demande", () => {
    expect(lire("index.html")).toContain('<body data-dj-doux="blocks">');
    const main = lire("src/main.ts");
    expect(main).toContain('"@cdj/kit/jeu-doux.css"');
    expect(main).not.toMatch(/"@cdj\/kit\/jeu\.css"/);
    expect(main).toContain('import("@cdj/kit/jeu/doux")');
    expect(main).toContain("doux: () => doux");
  });

  it("aucune feuille d'écran propre au jeu, aucun cadre d'encre ni ombre nette dans celle de la partie", () => {
    expect(existsSync(join(APP, "src/blocks.css"))).toBe(false);
    expect(readdirSync(join(APP, "src")).filter((f) => f.endsWith(".css"))).toEqual(["partie.css"]);
    expect(lire("src/partie.css")).not.toMatch(/--dj-(trait|ombre-bouton|ombre-cartouche|creme)|border:\s*(var|\d+px)/);
  });

  it("la partie : ni plateau en pointillés, ni étiquette « Tes pièces », ni grand cadre jaune", () => {
    const scene = lire("src/scene.ts");
    expect(scene).not.toMatch(/hud\.pieces|hud\.score|j\.carte\(|j\.emplacement\(|setLineDash\(\[5, 4\]\)|setLineDash\(\[6, 4\]\)/);
    expect(lire("src/symboles.ts")).not.toMatch(/fillRect\(bande/);
  });
});
