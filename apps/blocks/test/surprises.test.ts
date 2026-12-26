import { describe, expect, it } from "vitest";
import { MASQUE_A, MASQUE_B } from "@cdj/blocks-sim/surprises";
import { disposer, sechevauchent } from "../src/miseEnPage";
import { configDeLAdresse, contenuEssaye, delaiEtape, disposerAvecBande } from "../src/tune-surprises";

// Lot B9 — la greffe des surprises : l'adresse, la place de la bande, le rythme de la chaîne à l'écran.
describe("les surprises à l'essai, côté écran", () => {
  it("l'adresse choisit les familles, le rythme et les éléments retirés", () => {
    expect(configDeLAdresse("?debug&pouvoirs")).toEqual({ elements: MASQUE_A | MASQUE_B, rythme: 9, durete: 3, options: 3 });
    expect(configDeLAdresse("?debug&pouvoirs=A&rythme=15")).toEqual({ elements: MASQUE_A, rythme: 15, durete: 1, options: 3 });
    expect(configDeLAdresse("?debug&pouvoirs=b&rythme=abc")).toEqual({ elements: MASQUE_B, rythme: 9, durete: 3, options: 3 });
    expect(configDeLAdresse("?debug&pouvoirs=A&sans=bombe,peinture").elements).toBe(0b10110);
    expect(configDeLAdresse("?debug&pouvoirs=AB&sans=echanger,marteau,case").durete).toBe(2); // un seul pouvoir
    expect(configDeLAdresse("?debug&pouvoirs=A&durete=0").durete).toBe(0);
    expect(configDeLAdresse("?scenario=chaine").elements).toBe(MASQUE_A);
    expect(contenuEssaye("?scenario=chaine")?.scenario).toBe("chaine");
    expect(contenuEssaye("?scenario=fusion")?.scenario).toBe("fusion");
    expect(configDeLAdresse("?debug&pouvoirs=A&options=0").options).toBe(0);
    expect(contenuEssaye("?debug&pouvoirs=A")).toBeNull();
  });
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
});
