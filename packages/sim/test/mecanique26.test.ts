import { describe, expect, it } from "vitest";
import {
  GENERATOR_MECANIQUES,
  GENERATOR_VERSION,
  MECANIQUES,
  MOMENTS_MIN,
  TENTATIVES_26,
  OBSTACLES_TRACK_SPEC,
  SIM_VERSION,
  bestPilotRun,
  buildFigure,
  createObstaclesTrack,
  dailyCircuit,
  fauteEffets,
  figureByName,
  mecaniqueDuJour,
  momentsDesBlocs,
  momentsDuCircuit,
  parseDay,
  parseTrack,
  type WidthLetter,
} from "../src/index";
import { FIGURES_OBSTACLES } from "../src/figuresObstacles";
import { FIGURES_PLAQUES_DUO } from "../src/figuresPlaques";

// Lot TM2 : les figures des obstacles et des plaques (duo) finies par le pilote, le scénario `obstacles`, le sac de la mécanique du jour, et la garantie des deux moments sur des jours
// de la v26. Règle entière : `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md`.

describe("versions (lot TM2)", () => {
  it("générateur 26 ; la simulation reste 14 (aucun ancien circuit n'a d'obstacle : règle du lot 48)", () => {
    expect(GENERATOR_MECANIQUES).toBe(26);
    expect(GENERATOR_VERSION).toBeGreaterThanOrEqual(26);
    expect(SIM_VERSION).toBe(14);
  });
});

describe("le sac de la mécanique du jour", () => {
  const d0 = parseDay("2027-03-01")!;
  it("jamais deux jours de suite la même mécanique, et chaque cycle de quatre jours les a toutes", () => {
    let avant: string | null = null;
    for (let d = d0; d < d0 + 400; d++) {
      const m = mecaniqueDuJour(d, 26)!;
      expect(m, `jour ${d}`).not.toBe(avant);
      avant = m;
    }
    for (let k = 0; k < 100; k++) {
      const cycle = new Set<string>();
      for (let j = 0; j < MECANIQUES.length; j++) cycle.add(mecaniqueDuJour(k * MECANIQUES.length + j, 26)!);
      expect(cycle.size, `cycle ${k}`).toBe(MECANIQUES.length);
    }
  });

  it("aucune mécanique avant la v26 (les jours figés et leurs rediffusions ne changent pas)", () => {
    expect(mecaniqueDuJour(d0, 25)).toBeNull();
    expect(mecaniqueDuJour(d0, 24)).toBeNull();
  });
});

describe("les figures des obstacles", () => {
  it("sept figures, `bloc`, de la v26, connues du catalogue des noms", () => {
    expect(FIGURES_OBSTACLES.map((f) => f.name)).toEqual(["obstacle-barriere", "obstacle-pistons", "obstacle-portes", "obstacle-levis", "obstacle-double", "obstacle-virage", "obstacle-descente"]);
    for (const f of FIGURES_OBSTACLES) {
      expect(f.bloc, f.name).toBe(true);
      expect(f.since, f.name).toBe(26);
      expect(figureByName(f.name), f.name).toBe(f);
    }
  });

  const largeurs: WidthLetter[] = ["e", "n", "l"];
  for (const f of [...FIGURES_OBSTACLES, ...FIGURES_PLAQUES_DUO]) {
    it(`${f.name} : chaque variante, deux sens, trois largeurs, trois décalages — le pilote la finit sans toucher ni reprise`, () => {
      for (const gauche of [true, false]) {
        for (const w of largeurs) {
          for (let v = 0; v < f.variants; v++) {
            const corps = buildFigure(f, gauche, w, v);
            if (!corps) continue;
            for (const phase of [0, 4, 8]) {
              const tokens = [`S/${w}@start`, "S", "S", "S", "S", "S", ...corps.map((t) => (/^O[bpcl]\/[123]$/.test(t) ? `${t}${phase}` : t)), "S@cp", "S", "S", "S@finish"];
              const nom = `${f.name} ${gauche ? "G" : "D"} ${w} v${v} phase ${phase}`;
              expect(fauteEffets(tokens), nom).toBeNull();
              const run = bestPilotRun(parseTrack("f", tokens.join(" ")), { cut: false });
              expect(run?.valid, nom).toBe(true);
              expect(run?.respawns, nom).toBe(0);
              expect(run?.hits, nom).toBe(0);
            }
          }
        }
      }
    }, 240_000);
  }
});

describe("scénario `obstacles`", () => {
  it("les quatre obstacles à tour de rôle ; le pilote le finit sans toucher ni reprise", () => {
    const track = createObstaclesTrack();
    expect(track.blocks.filter((b) => b.obstacle).map((b) => b.obstacle!.kind)).toEqual(["barriere", "pistons", "portes", "levis"]);
    expect(momentsDesBlocs(OBSTACLES_TRACK_SPEC.split(" "), "obstacles")).toBe(4);
    const run = bestPilotRun(track, { cut: false })!;
    expect(run.valid).toBe(true);
    expect(run.hits).toBe(0);
    expect(run.respawns).toBe(0);
  });
});

describe("la mécanique du jour est garantie dans le circuit (générateur 26)", () => {
  it("au moins deux moments de la mécanique du jour, la mécanique change d'un jour à l'autre — 24 jours consécutifs", () => {
    const d0 = parseDay("2027-03-01")!;
    const vues = new Set<string>();
    let avant: string | null = null;
    let repli = 0;
    for (let d = d0; d < d0 + 24; d++) {
      const m = mecaniqueDuJour(d, GENERATOR_VERSION)!;
      const c = dailyCircuit(d, 0, null, GENERATOR_VERSION);
      expect(c.fallback, `jour ${d - d0}`).toBe(false);
      const jetons = c.spec.split(" ");
      const n = m === "techniques" ? momentsDuCircuit(c.figures.map((f) => f.name), m) : momentsDesBlocs(jetons, m);
      // La garantie vaut pour les `TENTATIVES_26` premières tentatives ; au-delà le jour prend le repli de la v23 (sans elle : 15 jours sur 270 mesurés).
      if (c.attempt < TENTATIVES_26) expect(n, `${m} le jour ${d - d0} (${c.theme})`).toBeGreaterThanOrEqual(MOMENTS_MIN);
      else repli++;
      expect(fauteEffets(jetons)).toBeNull();
      expect(m).not.toBe(avant);
      avant = m;
      vues.add(m);
    }
    expect(vues.size).toBe(MECANIQUES.length);
    expect(repli, "jours retombés sur le repli").toBeLessThanOrEqual(4);
  }, 240_000);
});
