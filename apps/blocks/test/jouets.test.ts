import { PIECES, THEMES_BLOCKS } from "@cdj/blocks-sim";
import { formeDe, teintesDe } from "@cdj/visuels/jouets";
import { describe, expect, it } from "vitest";
import { contraste, deltaE, plusProches, VUES_TESTEES } from "../../../packages/visuels/test/_couleurs";
import { boitesDeCases, casesDe } from "../src/boites";
import { FAMILLES } from "../src/couleurs";
import { familleJouet, PLATEAUX, TUILES } from "../src/jouets";

// Lot DA3 — Blocks en blocs jouets : une pièce est un seul contour, et les huit familles se lisent sur la grille des six thèmes, daltonisme compris.
describe("une pièce, un objet", () => {
  it("les pièces du catalogue ont un seul contour, de l'aire de leurs cases", () => {
    for (const p of PIECES) {
      const f = formeDe(boitesDeCases(casesDe(p), 0, 0));
      expect(f.boucles, `pièce ${p.id}`).toHaveLength(1);
      const aire = f.boucles[0]!.reduce((a, q, i, c) => a + q.x * c[(i + 1) % c.length]!.y - c[(i + 1) % c.length]!.x * q.y, 0) / 2;
      expect(aire, `pièce ${p.id}`).toBeCloseTo(p.cases, 6);
    }
  });
});

describe.each([...THEMES_BLOCKS])("lisibilité — %s", (theme) => {
  const couleurs = FAMILLES.map((f) => familleJouet(theme, f));
  const p = PLATEAUX[theme]!;
  it("les huit familles se distinguent entre voisines, aussi pour un daltonien", () => {
    for (const v of VUES_TESTEES) {
      const m = plusProches(couleurs, v);
      expect(m.d, `${v} : ${m.paire}`).toBeGreaterThanOrEqual(v === "normal" ? 28 : 11);
    }
  });
  it("sur la grille, le plateau creusé et la plaque des trois pièces", () => {
    for (const c of couleurs) {
      expect(deltaE(c, p.case), `${c} sur une case`).toBeGreaterThanOrEqual(22);
      expect(deltaE(c, p.plateau), `${c} sur le plateau`).toBeGreaterThanOrEqual(25);
      expect(deltaE(c, p.carte), `${c} sur la plaque`).toBeGreaterThanOrEqual(30);
      // Sur la plaque claire, le bord sombre porte le contraste ; sur les cases, la couleur et le bord ensemble.
      expect(contraste(teintesDe(c).bord, p.carte), `bord de ${c} sur la plaque`).toBeGreaterThanOrEqual(2.5);
    }
    expect(deltaE(p.case, p.plateau), "case / plateau").toBeGreaterThanOrEqual(11);
  });
  it("les cinq tuiles des symboles ont cinq fonds distincts", () => {
    const fonds = Object.values(TUILES).map((t) => t.fond);
    expect(new Set(fonds).size).toBe(5);
    expect(plusProches(fonds, "normal").d).toBeGreaterThanOrEqual(25);
  });
});
