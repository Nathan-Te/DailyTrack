import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Boite8 } from "../src/blocs/formes";
import { boucheDe, type FormeJouet, formeDe, JOUETS_EN_PRODUCTION, RAYON_RENTRANT, RAYON } from "../src/jouets";

// Lot DA3 — la description des blocs jouets : le contour d'une pièce est EXACTEMENT l'union de ses boîtes (un seul objet, ni trou ni débord), sans moteur de rendu ni navigateur.
const boite = (col: number, ligne: number, l = 1, h = 1): Boite8 => ({ cx: (col + l / 2) * 8, cy: (ligne + h / 2) * 8, hw: l * 4, hh: h * 4 });
/** L'aire signée des boucles (l'intérieur à gauche : positive ; un trou : négative). */
const aire = (f: FormeJouet): number => f.boucles.reduce((s, b) => s + b.reduce((a, p, i) => a + p.x * b[(i + 1) % b.length]!.y - b[(i + 1) % b.length]!.x * p.y, 0) / 2, 0);

describe("formeDe", () => {
  it("deux boîtes qui se touchent font un seul contour, sans joint", () => {
    const f = formeDe([boite(0, 0, 2), boite(0, 1)]);
    expect(f.boucles).toHaveLength(1);
    expect(f.boucles[0]).toHaveLength(6); // un L : six coins
    expect(aire(f)).toBeCloseTo(3, 6);
    expect([f.x0, f.y0, f.x1, f.y1]).toEqual([0, 0, 2, 2]);
  });
  it("un anneau de huit cases garde son trou", () => {
    const f = formeDe([boite(0, 0, 3), boite(0, 1), boite(2, 1), boite(0, 2, 3)]);
    expect(f.boucles).toHaveLength(2);
    expect(aire(f)).toBeCloseTo(8, 6);
  });
  it("seuls les coins sont arrondis, et à peine du côté rentrant", () => {
    expect(RAYON).toBeLessThanOrEqual(0.15);
    expect(RAYON_RENTRANT).toBeLessThanOrEqual(0.05);
  });
});

describe("la description", () => {
  it("ne dépend ni de Three.js ni du navigateur", () => {
    const src = readFileSync(join(__dirname, "../src/jouets/index.ts"), "utf8");
    expect(src).not.toMatch(/from "three"|\bdocument\.|\bwindow\./);
  });
  it("la bouche suit l'humeur", () => {
    expect(boucheDe("normal", 0)).toBe("content");
    expect(boucheDe("normal", 2)).toBe("inquiet");
    expect(boucheDe("chute", 0)).toBe("oh");
    expect(boucheDe("figee", 0)).toBe("content");
  });
  it("le nouveau style n'est pas sur la production tant que les six thèmes ne sont pas faits", () => {
    expect(JOUETS_EN_PRODUCTION).toBe(false);
  });
});
