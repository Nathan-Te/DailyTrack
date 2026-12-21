import { describe, expect, it } from "vitest";
import { TENTATIVES_26, mecaniqueAnnoncee, mecaniqueDuJour, parseDay } from "../src";

// Lot TM3 — l'accueil, le menu et la pause annoncent la même chose : la mécanique du jour seulement si le circuit la porte (pas un jour de repli, pas un thème imposé).
describe("lot TM3 : l'annonce de la mécanique du jour", () => {
  const jour = parseDay("2027-03-10")!;

  it("un circuit retenu avant la limite annonce la mécanique du jour", () => {
    expect(mecaniqueDuJour(jour)).not.toBeNull();
    expect(mecaniqueAnnoncee(jour, 0)).toBe(mecaniqueDuJour(jour));
    expect(mecaniqueAnnoncee(jour, TENTATIVES_26 - 1)).toBe(mecaniqueDuJour(jour));
  });

  it("un jour de repli (tentative au-delà de la limite) n'annonce rien", () => {
    expect(mecaniqueAnnoncee(jour, TENTATIVES_26)).toBeNull();
    expect(mecaniqueAnnoncee(jour, TENTATIVES_26 + 40)).toBeNull();
  });

  it("un thème imposé n'annonce rien", () => {
    expect(mecaniqueAnnoncee(jour, 0, true)).toBeNull();
  });
});
