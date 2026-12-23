import { describe, expect, it } from "vitest";
import { dailyCircuit, empreinteTexte, parseDay } from "../src/index";

// Lot TCG11 — **une version ancienne du générateur ne change jamais**, même sur un jour que le registre ne nomme pas (qui prend, lui, la dernière version et son sac à dix thèmes) : les
// numéros d'apparition des thèmes y entraient et changeaient les circuits. Les empreintes sont celles de `main` avant ce lot.
describe("générateur : les versions d'avant la v28 redonnent leurs circuits", () => {
  it("banquise (v22), thème imposé, et le circuit du jour (v27)", () => {
    expect(empreinteTexte(dailyCircuit(parseDay("2026-12-10")!, 0, "banquise", 22).spec)).toBe("2f690474");
    expect(empreinteTexte(dailyCircuit(parseDay("2026-12-11")!, 0, null, 27).spec)).toBe("5e7413f4");
  });
});
