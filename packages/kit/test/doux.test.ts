import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot UI4-B — la variante douce des écrans du kit : sans `data-dj-doux` sur la page, aucune de ses règles ne s'applique, et seul un jeu qui la demande la charge.
const JEU = join(__dirname, "../src/jeu");
const lire = (f: string): string => readFileSync(join(JEU, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("la variante douce du kit", () => {
  it.each(["jeu-doux.css", "doux-ecrans.css"])("%s : toute règle demande l'attribut, aucune couleur en dur", (f) => {
    const css = lire(f);
    const regles = css
      .replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\s*\}/g, "")
      .replace(/@import[^;]+;|@media[^{]+\{/g, "")
      .split("}")
      .map((r) => r.split("{")[0]!.trim())
      .filter(Boolean);
    expect(regles.length).toBeGreaterThan(20);
    for (const s of regles) expect(s, s).toMatch(/^(\[data-dj-doux\]|html:has\(> \[data-dj-doux\]\))/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  it("ni l'accueil ni la partie du kit n'importent la variante : elle vient du jeu, à la demande", () => {
    for (const f of ["index.ts", "partie.ts", "types.ts"]) expect(lire(f), f).not.toMatch(/import\([^)]*"\.\/doux"\)\s*[;.]|import "\.\/(jeu-doux|doux-ecrans)\.css"|from "\.\/doux"/);
    expect(lire("jeu.css")).not.toContain("data-dj-doux");
    expect(lire("ecrans.css")).not.toContain("data-dj-doux");
  });
});
