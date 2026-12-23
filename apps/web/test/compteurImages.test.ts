// Lot TR2 — le relevé de fluidité de `?debug` : la moyenne et la pire seconde de la course seule, et le texte copié.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { CompteurImages } from "../src/compteurImages";

beforeAll(() => {
  const element = () => ({ style: {}, dataset: {}, textContent: "", append: () => undefined, setAttribute: () => undefined, removeAttribute: () => undefined, addEventListener: () => undefined });
  vi.stubGlobal("document", { createElement: element });
  vi.stubGlobal("window", { innerWidth: 844, innerHeight: 390, devicePixelRatio: 3 });
});
afterAll(() => vi.unstubAllGlobals());

describe("lot TR2 — le relevé de fluidité", () => {
  it("compte la course seule : ni le décompte, ni la pause, ni un retour d'arrière-plan ; et repart à chaque décompte", () => {
    const c = new CompteurImages({ append: () => undefined } as unknown as HTMLElement);
    let t = 0;
    const jouer = (n: number, pas: number, phase: string) => {
      for (let i = 0; i < n; i++) c.image((t += pas), phase);
    };
    jouer(30, 100, "countdown"); // lent, mais pas compté
    jouer(121, 1000 / 60, "racing"); // deux secondes à 60
    jouer(90, 1000 / 30, "racing"); // trois à 30
    jouer(5, 400, "pause");
    jouer(1, 60_000, "racing"); // la première image après la pause ne compte pas
    expect(c.releve.pireSeconde).toBe(30);
    expect(Math.round((c.releve.images * 1000) / c.releve.ms)).toBeGreaterThan(35);
    c.etiquette = "P2 · auto";
    expect(c.rapport()).toContain("pire seconde 30 i/s");
    expect(c.rapport()).toContain("P2 · auto");
    jouer(1, 16, "countdown");
    expect(c.releve).toEqual({ images: 0, ms: 0, pireSeconde: 0 });
  });
});
