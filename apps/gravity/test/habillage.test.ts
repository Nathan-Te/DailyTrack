import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot DA8 — le ménage : l'ancien habillage propre à Gravity (cadres d'encre, ombres nettes, bandeau du haut, annonces au centre) ne revient pas.
const APP = join(__dirname, "..");
const lire = (f: string): string => readFileSync(join(APP, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const feuilles = readdirSync(join(APP, "src")).filter((f) => f.endsWith(".css"));

describe("l'habillage de Gravity est celui de la variante douce", () => {
  it("activée en entier : l'attribut des deux pages, la feuille douce à la place de celle du kit, les jetons de Gravity seuls", () => {
    for (const page of ["index.html", "verify.html"]) expect(lire(page), page).toContain('data-dj-doux="gravity"');
    const main = lire("src/main.ts");
    expect(main).toContain('"@cdj/kit/jeu-doux.css"');
    expect(main).toContain('"@cdj/ui/src/douxJetons.gravity.css"');
    expect(main).not.toMatch(/"@cdj\/kit\/jeu\.css"/);
    expect(main).toContain('import("@cdj/kit/jeu/doux")');
  });
  it("aucun cadre d'encre, aucune ombre nette, aucune couleur en dur dans les feuilles du jeu", () => {
    for (const f of feuilles.filter((x) => !x.startsWith("tune-"))) {
      const css = lire(`src/${f}`);
      expect(css, f).not.toMatch(/--dj-(trait|ombre-bouton|ombre-cartouche|creme)\b|#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    }
  });
  it("la partie : plus rien au centre, plus aucune des anciennes plaques ; tout passe par les zones du kit", () => {
    const hud = lire("src/hud.ts") + lire("src/hud.css");
    expect(hud).not.toMatch(/\bg-(hud|theme|mode|modeicone|danger|vitesse|mort|bilan|distance|pieces)\b/);
    expect(lire("src/hud.ts").match(/zones\.(\w+)\.append/g)!.sort()).toEqual(["zones.annonce.append", "zones.hautDroite.append", "zones.hautGauche.append"]);
  });
});
