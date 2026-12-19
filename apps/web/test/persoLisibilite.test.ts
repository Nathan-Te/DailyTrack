import { COULEURS_PIECES, PIECES, THEMES, TOUS_LES_THEMES } from "@cdj/sim";
import { describe, expect, it } from "vitest";
import { ROUGE_PISTE, paletteP1, vibreursP1 } from "../src/scene/palier1";
import { PALETTE_DEFS } from "../src/trackMesh";
import { PALETTE, ecartCouleurs, luminance } from "../src/voiture/livree";
import { FINITIONS, LISERE, PEINTURES, PEINTURES_A_LISERE, lisereDe } from "../src/voiture/persoDonnees";

// Lot TCG11c — la règle de lisibilité : une voiture se distingue toujours de la piste. Une peinture qui n'y suffit pas seule porte un liseré clair ; ce test refait le calcul, sur chaque couleur et chaque
// finition, pour les huit thèmes et la nuit (luminance).

const elementsDe = (theme: (typeof TOUS_LES_THEMES)[number]): number[] => {
  const pal = THEMES[theme].palette;
  const p = paletteP1(pal, PALETTE_DEFS[pal]);
  return [...p.road, p.wallA, p.wallB, ...p.fence, ...vibreursP1(pal), p.boost, ROUGE_PISTE, p.checkpoint, Number.parseInt(p.floorA.slice(1), 16)];
};
const seDetacheSeule = (hex: number): boolean => luminance(hex) >= 0.08 && TOUS_LES_THEMES.every((t) => elementsDe(t).every((e) => ecartCouleurs(hex, e) > 12));

describe("lisibilité des peintures (TCG11c)", () => {
  it("chaque couleur du catalogue a sa teinte, seize de plus que les huit de la voiture", () => {
    expect(Object.keys(PEINTURES)).toEqual(COULEURS_PIECES.filter((c) => c !== "voiture"));
    expect(Object.keys(PEINTURES).length).toBeGreaterThanOrEqual(PALETTE.length + 16);
    expect(Object.keys(FINITIONS)).toEqual(PIECES.finition);
  });

  it("la liste des peintures à liseré est exactement celle des peintures qui ne se détachent pas seules", () => {
    const calculee = Object.entries(PEINTURES).filter(([, hex]) => !seDetacheSeule(hex)).map(([id]) => id);
    expect([...PEINTURES_A_LISERE].sort()).toEqual(calculee.sort());
    expect(PALETTE.some((c) => PEINTURES_A_LISERE.has(c.id))).toBe(false); // les huit couleurs d'avant n'ont pas changé
  });

  it("le liseré se détache de tous les éléments de piste des huit thèmes, et de nuit", () => {
    for (const t of TOUS_LES_THEMES) for (const e of elementsDe(t)) expect(ecartCouleurs(LISERE, e), `${t} ${e.toString(16)}`).toBeGreaterThan(12);
    expect(luminance(LISERE)).toBeGreaterThan(0.6);
  });

  it("toute couleur dans toute finition se distingue : seule, ou par le liseré (toujours sur le chromé, qui reflète son décor)", () => {
    for (const [id, hex] of Object.entries(PEINTURES))
      for (const finition of PIECES.finition) {
        const lisere = lisereDe(id, finition);
        expect(seDetacheSeule(hex) || lisere === LISERE, `${id} / ${finition}`).toBe(true);
        if (finition === "chrome") expect(lisere).toBe(LISERE);
      }
  });
});
