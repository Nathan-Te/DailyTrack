import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot UI4-T : tout Tower est en variante douce (charte § 14). L'ancien habillage (étiquette menthe à coque, stries, bouton « encre », gros contours d'encre, ombres décalées, couleurs en dur)
// ne doit revenir dans aucune feuille ni dans le code qui pose des classes. La démonstration de la physique (`src/banc/`, un outil) n'est pas concernée.
const SRC = join(__dirname, "../src");
const sources = (motif: RegExp): string[] =>
  readdirSync(SRC, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && motif.test(e.name) && !e.parentPath.endsWith("banc"))
    .map((e) => join(e.parentPath, e.name));
const sansCommentaires = (f: string): string => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<![:\\])\/\/[^\n]*/g, "");

describe("l'ancien habillage ne revient pas (lot UI4-T)", () => {
  it("aucune feuille : ni coque, ni stries, ni étiquette, ni contour ou ombre d'encre, ni couleur en dur", () => {
    const feuilles = sources(/\.css$/);
    expect(feuilles.length).toBeGreaterThan(3);
    for (const f of feuilles) {
      const texte = sansCommentaires(f);
      expect(texte, f).not.toMatch(/\.coque|stries|etiquette-tower|\.bouton-jouer|fin__tuile/);
      expect(texte, f).not.toMatch(/--dj-trait-fort|--tower-(coque|epaisseur-jouer|ombre-titre)/);
      expect(texte, f).not.toMatch(/(border|outline|box-shadow)[^;]*var\(--dj-encre\)/);
      expect(texte, f).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/);
    }
  });
  it("aucun écran ne pose les classes de l'ancien habillage", () => {
    for (const f of [...sources(/\.ts$/), join(__dirname, "../index.html")]) expect(sansCommentaires(f), f).not.toMatch(/(classe:|class=|classeEtiquette:)[^\n]*(coque(?!--ecran)\b|etiquette-tower|bouton-jouer|fin__tuile)/);
  });
});
