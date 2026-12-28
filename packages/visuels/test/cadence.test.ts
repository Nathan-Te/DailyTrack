import { describe, expect, it } from "vitest";
import { Cadence, densite, PATIENCE } from "../src/cadence";

/** Le temps (s) au bout duquel la scène passe au palier léger à `parSeconde` images par seconde ; `null` : jamais en une minute. */
function bascule(parSeconde: number): number | null {
  const c = new Cadence();
  for (let t = 1 / parSeconde; t < 60; t += 1 / parSeconde) if (c.image(1 / parSeconde)) return t;
  return null;
}

describe("le palier léger de Tower et des décors de Jump (lot VP2)", () => {
  it("un appareil lent bascule seul et vite", () => {
    for (const n of [40, 30, 20, 12]) expect(bascule(n), `${n} images/s`).toBeLessThan(PATIENCE + 1);
  });
  it("un appareil très lent aussi, sous 10 images par seconde (il ne basculait jamais)", () => {
    for (const n of [9, 6, 4]) expect(bascule(n), `${n} images/s`).toBeLessThan(6);
  });
  it("un appareil rapide jamais", () => {
    for (const n of [50, 60, 120]) expect(bascule(n), `${n} images/s`).toBeNull();
  });
  it("un accroc, un retour d'onglet ou un chargement d'une seconde ne suffisent pas", () => {
    const c = new Cadence();
    for (let i = 0; i < 3600; i++) expect(c.image(i % 300 === 0 ? 5 : 1 / 60)).toBe(false);
    for (let i = 0; i < 10; i++) expect(c.image(0.1)).toBe(false);
    for (let i = 0; i < 600; i++) expect(c.image(1 / 60)).toBe(false);
  });
  it("une seule bascule, sans retour", () => {
    const c = new Cadence();
    let n = 0;
    for (let i = 0; i < 300; i++) n += Number(c.image(0.05));
    for (let i = 0; i < 600; i++) n += Number(c.image(1 / 60));
    expect([n, c.leger]).toEqual([1, true]);
  });
  it("il dessine nettement moins de pixels sur tout écran", () => {
    for (const fin of [1.25, 1.5]) for (const e of [1, 1.25, 1.5, 2, 3]) expect((densite(e, true, fin) / densite(e, false)) ** 2, `densité ${e}`).toBeLessThan(0.7);
    expect(densite(3, false)).toBe(2);
  });
});
