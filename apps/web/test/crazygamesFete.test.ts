import { describe, expect, it, vi } from "vitest";
import type { SdkCG } from "@cdj/kit/crazygames";
import { celebrerLaCampagne, merite, progresDe } from "../crazygames/fete";

// Lot TCG7 — `happytime()` avec parcimonie : un premier Diamant sur un circuit, ou une coupe finie pour la première fois, jamais autre chose.
const prog = (entrees: [string, string | null][]) => new Map(entrees.map(([place, medaille]) => [place, { medaille }]));
const COUPES = 8;
const PAR_COUPE = 5;
const tous = (coupe: number, medaille: string | null = "gold"): [string, string | null][] => Array.from({ length: PAR_COUPE }, (_, n) => [`${coupe}-${n + 1}`, medaille]);

describe("la fête de CrazyGames (lot TCG7)", () => {
  it("compte les Diamants tenus et les coupes finies", () => {
    const p = progresDe(prog([["1-1", "author"], ["1-2", "gold"], ...tous(2)]), COUPES, PAR_COUPE);
    expect([...p.diamants]).toEqual(["1-1"]);
    expect([...p.coupes]).toEqual([2]);
  });

  it("un premier Diamant ou une coupe de plus méritent la fête ; un meilleur temps, un circuit de plus, un Diamant déjà tenu, non", () => {
    const avant = progresDe(prog([["1-1", "author"], ["1-2", "silver"]]), COUPES, PAR_COUPE);
    expect(merite(avant, progresDe(prog([["1-1", "author"], ["1-2", "gold"]]), COUPES, PAR_COUPE))).toBe(false); // un meilleur temps
    expect(merite(avant, progresDe(prog([["1-1", "author"], ["1-2", "silver"], ["1-3", "bronze"]]), COUPES, PAR_COUPE))).toBe(false); // un circuit de plus
    expect(merite(avant, avant)).toBe(false);
    expect(merite(avant, progresDe(prog([["1-1", "author"], ["1-2", "author"]]), COUPES, PAR_COUPE))).toBe(true); // un premier Diamant
    expect(merite(avant, progresDe(prog([...tous(1)]), COUPES, PAR_COUPE))).toBe(true); // la coupe 1 finie
  });

  it("n'appelle happytime qu'une fois par exploit, sur l'écriture d'un record de la campagne", () => {
    const happytime = vi.fn();
    const sdk = { game: { happytime } } as unknown as SdkCG;
    let courant = progresDe(prog([["1-1", "gold"]]), COUPES, PAR_COUPE);
    const suivant = celebrerLaCampagne(sdk, courant, () => courant);
    suivant("cdj:settings"); // une autre clé : rien
    courant = progresDe(prog([["1-1", "author"]]), COUPES, PAR_COUPE);
    suivant("cdj:best:campagne-1-1-g1");
    suivant("cdj:best:campagne-1-1-g1"); // la même écriture relue : pas une seconde fête
    expect(happytime).toHaveBeenCalledTimes(1);
  });

  it("sans SDK, ou sans happytime, rien ne casse", () => {
    const c = progresDe(prog([]), COUPES, PAR_COUPE);
    expect(() => celebrerLaCampagne(null, c, () => progresDe(prog([["1-1", "author"]]), COUPES, PAR_COUPE))("cdj:best:campagne-1-1-g1")).not.toThrow();
    expect(() => celebrerLaCampagne({ game: {} } as unknown as SdkCG, c, () => progresDe(prog([["1-1", "author"]]), COUPES, PAR_COUPE))("cdj:best:campagne-1-1-g1")).not.toThrow();
  });
});
