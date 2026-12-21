import { describe, expect, it } from "vitest";
import { OBSTACLES_TRACK_SPEC, obstaclesOf, parseTrack } from "@cdj/sim";
import { COULEURS_OBSTACLE, decalage, niveauVisible } from "../src/scene/obstaclesJeu";

// Lot TM2 — le rendu des obstacles animés (chargé à la demande) : ce qui se lit sans navigateur. Le dessin lui-même est vu par la capture et par le spec e2e `obstacles.spec.ts`.
describe("obstacles animés : rendu", () => {
  it("la pièce mobile est à la hauteur où elle fait mal : 1,8 m au seuil de danger, plus haut ouverte, plus bas fermée", () => {
    expect(niveauVisible(0, 40, 6, 1.8, 0.9)).toBeCloseTo(6, 9);
    expect(niveauVisible(0.4, 40, 6, 1.8, 0.9)).toBeCloseTo(1.8, 9);
    expect(niveauVisible(1, 40, 6, 1.8, 0.9)).toBeCloseTo(0.9, 9);
    // Monotone : plus le niveau monte, plus la barre descend.
    let avant = Infinity;
    for (let i = 0; i <= 20; i++) {
      const h = niveauVisible(i / 20, 40, 6, 1.8, 0.9);
      expect(h).toBeLessThanOrEqual(avant + 1e-9);
      avant = h;
    }
    // Un seuil hors de ]0, 1[ ne divise pas par zéro.
    expect(Number.isFinite(niveauVisible(0.5, 0, 6, 1.8, 0.9))).toBe(true);
    expect(Number.isFinite(niveauVisible(0.5, 100, 6, 1.8, 0.9))).toBe(true);
  });

  it("les couleurs de chantier ne sont ni celles de la voiture (orange) ni celles des plaques d'effet", () => {
    const teinte = (c: number) => {
      const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max === min) return -1;
      const d = max - min;
      const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return ((h * 60) + 360) % 360;
    };
    // Le jaune de chantier (≈ 49°) est plus loin de l'orange de la voiture (≈ 25°) que de toute teinte de plaque (violet, cyan, bleu, rose, vert).
    expect(teinte(COULEURS_OBSTACLE.jaune)).toBeGreaterThan(40);
    expect(teinte(COULEURS_OBSTACLE.jaune)).toBeLessThan(60);
  });

  it("le circuit du scénario a ses quatre obstacles, dans l'ordre barrière, pistons, portes, pont-levis", () => {
    const track = parseTrack("obstacles", OBSTACLES_TRACK_SPEC);
    expect(obstaclesOf(track).map((o) => o.kind)).toEqual(["barriere", "pistons", "portes", "levis"]);
  });

  it("le décalage latéral est nul au milieu de la route et change de signe de part et d'autre", () => {
    const track = parseTrack("obstacles", OBSTACLES_TRACK_SPEC);
    const o = obstaclesOf(track)[0]!;
    const cx = (o.b.cx + 0.5) * 32;
    const cz = (o.b.cz + 0.5) * 32;
    expect(Math.abs(decalage(o, cx, cz))).toBeLessThan(32);
    expect(decalage(o, cx + 5, cz)).not.toBeCloseTo(decalage(o, cx - 5, cz), 3);
  });
});
