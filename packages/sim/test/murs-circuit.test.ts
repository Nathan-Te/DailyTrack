import { describe, expect, it } from "vitest";
import {
  GENERATOR_MURS,
  GENERATOR_VERSION,
  MECANIQUES,
  MECANIQUES_V26,
  MECANIQUES_V27,
  SIM_VERSION,
  bestPilotRun,
  createRace,
  dailyCircuit,
  mecaniqueDuJour,
  momentsDesBlocs,
  parseDay,
  parseTrack,
  runFictional,
  styleFor,
} from "../src/index";
import { installerMurs } from "../src/murs";
import { FIGURES_MURS } from "../src/figuresMurs";
import { FIGURES } from "../src/figures";

// Lot TM5 : les murs, cinquième mécanique du tirage du jour (générateur 27). Règle : `docs/regles/web/murs-lot-tm4.md`.

installerMurs();

const d0 = parseDay("2027-03-01")!;

describe("le sac de la mécanique du jour (v27)", () => {
  it("cinq mécaniques depuis la v27, chacune une fois par cycle, jamais deux jours de suite ; la v26 garde ses quatre", () => {
    expect(GENERATOR_MURS).toBe(27);
    expect(GENERATOR_VERSION).toBeGreaterThanOrEqual(27);
    expect(SIM_VERSION).toBe(14);
    expect(MECANIQUES_V27).toEqual([...MECANIQUES_V26, "murs"]);
    expect(MECANIQUES).toEqual(MECANIQUES_V27);
    expect(MECANIQUES_V26).not.toContain("murs");
    let avant: string | null = null;
    for (let d = d0; d < d0 + 400; d++) {
      const m = mecaniqueDuJour(d, 27)!;
      expect(m, `jour ${d}`).not.toBe(avant);
      avant = m;
      expect(MECANIQUES_V26, `jour ${d} en v26`).toContain(mecaniqueDuJour(d, 26)!);
    }
    for (let k = 0; k < 100; k++) {
      const cycle = new Set(Array.from({ length: 5 }, (_, j) => mecaniqueDuJour(k * 5 + j, 27)));
      expect(cycle.size, `cycle ${k}`).toBe(5);
    }
  });
});

describe("les figures de mur", () => {
  it("trois figures de la v27, dans la bibliothèque, jamais servies avant", () => {
    expect(FIGURES_MURS.map((f) => f.name)).toEqual(["mur-virage", "mur-vide", "mur-entre-sauts"]);
    for (const f of FIGURES_MURS) {
      expect(f.since, f.name).toBe(GENERATOR_MURS);
      expect(f.mur, f.name).toBe(true);
      expect(FIGURES, f.name).toContain(f);
    }
  });

  it("chaque variante, des deux côtés : le pilote et un robot prudent la finissent sans reprise", () => {
    for (const f of FIGURES_MURS) {
      for (let variant = 0; variant < f.variants; variant++) {
        for (const c of [{ L: "L", R: "R" }, { L: "R", R: "L" }] as const) {
          const corps = f.build({ ...c, variant } as Parameters<typeof f.build>[0]) as string[];
          const track = parseTrack("m", ["S/n@start", "S", "S", ...corps, "S", "S", "S@finish"].join(" "));
          const nom = `${f.name} v${variant} ${c.L}`;
          const run = bestPilotRun(track, { cut: false });
          expect(run?.valid, nom).toBe(true);
          expect(run?.respawns, nom).toBe(0);
          expect(runFictional(track, styleFor(0), 1), nom).not.toBeNull();
        }
      }
    }
  }, 120_000);
});

describe("le circuit du jour (v27)", () => {
  it("un jour « murs » a deux moments de mur, sans rien sur le mur, et dure 44 s au plus — les 6 premiers", () => {
    let vus = 0;
    for (let d = d0; vus < 6; d++) {
      if (mecaniqueDuJour(d, 27) !== "murs") continue;
      vus++;
      const c = dailyCircuit(d, 0, null, 27);
      expect(c.fallback, c.date).toBe(false);
      expect(momentsDesBlocs(c.spec.split(" "), "murs"), c.date).toBeGreaterThanOrEqual(2);
      expect(c.authorMs, c.date).toBeLessThanOrEqual(44_000);
      const murs = c.track.blocks.filter((b) => b.mur);
      expect(murs.length, c.date).toBeGreaterThan(0);
      for (const b of murs) {
        expect(b.obstacle, c.date).toBeUndefined();
        expect(b.fx, c.date).toBeUndefined();
        expect(b.mark, c.date).toBeUndefined();
      }
      // Pas de point de passage juste avant un mur : une reprise garderait l'élan trop court.
      for (const m of c.track.murs!) for (let i = Math.max(0, m.de - 2); i < m.de; i++) expect(c.track.blocks[i]!.mark, `${c.date} bloc ${i}`).not.toBe("checkpoint");
      expect(createRace(c.track).murs, c.date).toBeDefined();
    }
  }, 240_000);

  it("avant la v27, aucun circuit n'a de mur", () => {
    for (let d = d0; d < d0 + 10; d++) expect(dailyCircuit(d, 0, null, 26).track.murs).toBeUndefined();
  }, 120_000);
});
