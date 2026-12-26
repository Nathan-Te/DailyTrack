import { describe, expect, it } from "vitest";
import { SPECIAUX } from "@cdj/blocks-sim";
import { CATALOGUE_BLOCKS } from "../src/catalogue";
import { disposer, sechevauchent } from "../src/miseEnPage";
import { delaiEtape, disposerAvecBande } from "../src/symboles";

// Lot B10 — les symboles à l'écran : la place de la bande, le rythme de la chaîne, un nom et une phrase par symbole.
describe("les symboles, côté écran", () => {
  it.each([[2560, 1440], [1920, 1080], [1280, 720], [844, 390], [768, 1024], [390, 844], [390, 664], [360, 640], [320, 568]])("la bande a sa place à %i × %i, sans rien recouvrir", (L, H) => {
    const [w, h] = [L - 16, H - 16];
    const d = disposerAvecBande(w, h);
    expect(d.aide.h).toBeGreaterThanOrEqual(60);
    expect(d.aide.w).toBeGreaterThanOrEqual(120);
    for (const r of [d.grille, d.plateau, d.score, d.combo]) expect(sechevauchent(d.aide, r)).toBe(false);
    expect(d.plateau.y + d.plateau.h).toBeLessThanOrEqual(h + 0.5);
    expect(d.cote).toBeGreaterThanOrEqual(disposer(w, h).cote * 0.75);
  });
  it("une chaîne se lit étape par étape, sans traîner : de 0,4 à 0,22 s par effet", () => {
    expect(delaiEtape(1)).toBeCloseTo(0.37);
    expect(delaiEtape(30)).toBe(0.22);
  });
  it("chaque symbole et chaque fusion a son nom et sa phrase, courts, dans les deux langues", () => {
    for (const langue of ["fr", "en"] as const) {
      const c: Readonly<Record<string, string>> = CATALOGUE_BLOCKS[langue] as Record<string, string>;
      for (const x of [...SPECIAUX, "megabombe", "supereclair", "superetoile"]) {
        expect(c[`symbole.${x}`]?.length, `${langue} ${x}`).toBeLessThanOrEqual(16);
        expect(c[`symbole.${x}.aide`]?.length, `${langue} ${x}`).toBeLessThanOrEqual(50);
      }
    }
  });
});
