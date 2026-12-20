import { describe, expect, it } from "vitest";
import {
  DEFAULT_CAR_PARAMS as P,
  FIGURE_NAMES,
  FX_BOUNCE,
  FX_CRUISE,
  FX_JUSQUAU_POINT,
  FX_RESET,
  FX_SLIPPERY,
  GENERATOR_PLAQUES,
  GENERATOR_VERSION,
  PLAQUES_TRACK_SPEC,
  SIM_VERSION,
  TICK_RATE,
  bestPilotRun,
  buildFigure,
  createPlaquesTrack,
  createRace,
  decodeReplay,
  encodeReplay,
  fauteEffets,
  figureByName,
  makeInput,
  parseTrack,
  replayRace,
  runPilot,
  stepRace,
  zonesGlissantes,
  type RaceState,
  type WidthLetter,
} from "../src/index";
import { FIGURES_PLAQUES } from "../src/figuresPlaques";

// Lot TM1 : les plaques spéciales. Comportement chiffré de la glissante et du rebond (comme au lot 58 pour les autres effets), règles d'équité, rediffusion à l'identique,
// et chaque figure finie par le pilote (deux sens, trois largeurs, chaque variante). Les seuils sont recopiés dans `docs/regles/web/plaques-speciales-lot-tm1.md` : s'ils changent, la sensation a changé.

const GAS = makeInput(0, 1, 0);
const lance = (spec: string, v: number): RaceState => {
  const race = createRace(parseTrack("tm1", spec));
  race.car.vz = v;
  return race;
};
const roule = (race: RaceState, input = GAS, ticks = 1) => {
  for (let i = 0; i < ticks; i++) stepRace(race, input);
};
/** Roule à plein gaz jusqu'à l'avance `z` (m). */
const jusqua = (race: RaceState, z: number, input = GAS) => {
  for (let i = 0; i < 20 * TICK_RATE && race.car.z < z; i++) stepRace(race, input);
};
/** Vitesse latérale (m/s) de la voiture : la glisse. */
const lateral = (race: RaceState) => Math.abs(race.car.vx * Math.cos(race.car.yaw) - race.car.vz * Math.sin(race.car.yaw));

describe("versions (lot TM1)", () => {
  it("générateur 25 ; la simulation reste 14 : aucun ancien circuit n'a ces plaques (règle du lot 48), toutes les rediffusions d'avant se rejouent", () => {
    expect(GENERATOR_PLAQUES).toBe(25);
    expect(GENERATOR_VERSION).toBeGreaterThanOrEqual(GENERATOR_PLAQUES);
    expect(SIM_VERSION).toBe(14);
  });
});

describe("plaque glissante (`Eg`)", () => {
  it("la voiture la prend sans durée : jusqu'au point de contrôle, pas de compte à rebours", () => {
    const race = lance("S@start S Eg S S S S S S S S S@finish", 25);
    jusqua(race, 32 * 2 + 22);
    expect(race.car.fx).toBe(FX_SLIPPERY);
    expect(race.car.fxTicks).toBe(FX_JUSQUAU_POINT);
    roule(race, GAS, 6 * TICK_RATE); // rien ne l'éteint dans la durée
    expect(race.car.fx).toBe(FX_SLIPPERY);
  });

  it("la plaque verte (`E0`) l'éteint ; un point de contrôle aussi, et la reprise repart sans effet", () => {
    const verte = lance("S@start S Eg S S E0 S S S S S@finish", 25);
    jusqua(verte, 32 * 5 + 22);
    expect(verte.car.fx).toBe(0);

    const controle = lance("S@start S Eg S S S@cp S S S S S@finish", 25);
    jusqua(controle, 32 * 4 + 4);
    expect(controle.car.fx).toBe(FX_SLIPPERY);
    jusqua(controle, 32 * 5 + 22);
    expect(controle.car.fx).toBe(0);
    expect(controle.car.fxTicks).toBe(0);

    const reprise = lance("S@start S Eg S S S S S S S S@finish", 25);
    jusqua(reprise, 32 * 2 + 22);
    stepRace(reprise, makeInput(0, 0, 0, true));
    expect(reprise.car.fx).toBe(0);
  });

  it("l'adhérence chute : au même braquage, la voiture glisse bien plus, et le frein mord moins (deux fois moins d'adhérence latérale que sur la route)", () => {
    const mesure = (spec: string) => {
      const race = lance(spec, 30);
      let glisse = 0;
      for (let i = 0; i < 8 * TICK_RATE; i++) {
        stepRace(race, makeInput(i > 3.2 * TICK_RATE ? -0.6 : 0, 1, 0));
        glisse = Math.max(glisse, lateral(race));
      }
      return glisse;
    };
    const route = mesure("S@start S S S L2 S S S S@finish");
    const glissante = mesure("S@start S Eg S L2 S S S S@finish");
    expect(glissante).toBeGreaterThan(route * 1.2);

    const freine = (spec: string) => {
      const race = lance(spec, 40);
      jusqua(race, 32 * 2 + 4);
      const v0 = Math.hypot(race.car.vx, race.car.vz);
      roule(race, makeInput(0, 0, 1), TICK_RATE);
      return v0 - Math.hypot(race.car.vx, race.car.vz);
    };
    expect(freine("S@start S Eg S S S S S S S@finish")).toBeLessThan(freine("S@start S S S S S S S S S@finish") * 0.8);
  });

  it("le pilote en tient compte : il finit un circuit glissant, plus lentement que le même sans la plaque", () => {
    const sans = bestPilotRun(parseTrack("s", "S@start S S S S L2 S S S S S S S@cp S S@finish"), { cut: false })!;
    const avec = bestPilotRun(parseTrack("a", "S@start S S Eg S L2 S S S E0 S S S@cp S S@finish"), { cut: false })!;
    expect(sans.valid && avec.valid).toBe(true);
    expect(avec.finishMs).toBeGreaterThan(sans.finishMs);
  });

  it("`zonesGlissantes` : de la bande à la plaque verte (non comprise) ou au point de contrôle (compris) ; rien sans `Eg`", () => {
    const t = parseTrack("z", "S@start S Eg S S E0 S S@cp S S Eg S S@cp S S@finish");
    expect(zonesGlissantes(t)).toEqual([false, false, true, true, true, false, false, false, false, false, true, true, true, false, false]);
    expect(zonesGlissantes(parseTrack("v", "S@start S S Ed S E0 S@finish")).some(Boolean)).toBe(false);
  });
});

describe("plaque rebond (`Eb`)", () => {
  it("la voiture est lancée vers le haut (≈ 2 m, ≈ 0,8 s de vol), à toute vitesse, sans que rien soit commandé", () => {
    for (const v of [20, 30, 40]) {
      const race = lance("S@start S S Eb S S S S S S S@finish", v);
      let haut = 0;
      let vol = 0;
      for (let i = 0; i < 6 * TICK_RATE; i++) {
        stepRace(race, GAS);
        haut = Math.max(haut, race.car.y);
        if (!race.car.grounded) vol++;
      }
      expect(haut, `${v} m/s`).toBeGreaterThan(1.7);
      expect(haut, `${v} m/s`).toBeLessThan(2.6);
      expect(vol / TICK_RATE, `${v} m/s`).toBeGreaterThan(0.6);
      expect(vol / TICK_RATE, `${v} m/s`).toBeLessThan(1.1);
      expect(race.respawns).toBe(0);
    }
  });

  it("c'est un instant, pas un état : l'effet en cours reste (le régulateur), la réception est à plat et la voiture repart", () => {
    const race = lance("S@start S Er S S Eb S S S S S S S@finish", 30);
    jusqua(race, 32 * 2 + 22);
    expect(race.car.fx).toBe(FX_CRUISE);
    jusqua(race, 32 * 5 + 22);
    expect(race.car.fx).toBe(FX_CRUISE); // le rebond ne l'a ni remplacé ni éteint (le régulateur dure 4 s)
    expect(race.car.vy).toBeGreaterThan(1);
    roule(race, GAS, 2 * TICK_RATE);
    expect(race.car.grounded).toBe(1);
    expect(race.respawns).toBe(0);
  });

  it("il ne relance pas la voiture déjà en l'air plus haut qu'une fois", () => {
    const race = lance("S@start S S Eb S S S S S S S@finish", 30);
    let haut = 0;
    for (let i = 0; i < 4 * TICK_RATE; i++) {
      stepRace(race, GAS);
      haut = Math.max(haut, race.car.y);
    }
    expect(haut).toBeLessThan((P.fxBounceSpeed * P.fxBounceSpeed) / (2 * P.gravity) + 0.5);
  });
});

describe("règles d'équité des plaques (`fauteEffets`)", () => {
  const faute = (...t: string[]) => fauteEffets(["S@start", ...t, "S@finish"]);
  it("la glissante : un virage large passe, un virage serré, un saut, une plaque ou une cuve non ; elle doit être éteinte", () => {
    expect(faute("S", "Eg", "S", "L2", "S", "E0", "S")).toBeNull();
    expect(faute("S", "Eg", "S", "L", "S", "E0", "S")).toMatch(/glissante/);
    expect(faute("S", "Eg", "S", "K", "GD", "S", "E0", "S")).toMatch(/glissante/);
    expect(faute("S", "Eg", "S", "P", "S", "E0", "S")).toMatch(/glissante/);
    expect(faute("S", "Eg", "S", "S")).toMatch(/arrivée/);
    expect(faute("S", "Eg", "S", "Ed", "S", "E0", "S")).toMatch(/deux effets/);
  });
  it("le rebond : trois blocs libres derrière, jamais sous un effet ; il n'a pas à être éteint", () => {
    expect(faute("S", "Eb", "U", "S", "D", "S")).toBeNull();
    expect(faute("S", "Eb", "S", "L2", "S")).toMatch(/rebond/);
    expect(faute("S", "Eb", "S", "S", "K", "GD", "S")).toMatch(/rebond/);
    expect(faute("S", "Ed", "S", "Eb", "S", "S", "S", "E0", "S")).toMatch(/rebond sous un effet/);
  });
  it("le moteur coupé rendu par la plaque verte n'est pas un effet : il se range dans sa figure", () => {
    expect(faute("S", "C", "S", "D2", "S", "S", "E0", "S")).toBeNull();
    expect(faute("S", "Ed", "S", "C", "S", "E0", "S")).toMatch(/moteur coupé/);
  });
});

describe("rediffusion : une course sur les plaques se rejoue à l'identique (lot TM1)", () => {
  it("le pilote enregistre le circuit `plaques`, le code se décode et se rejoue : même temps, mêmes intermédiaires, même état final au bit près", () => {
    const track = createPlaquesTrack();
    const run = runPilot(track, { grip: 0.9 });
    expect(run.valid).toBe(true);
    const code = encodeReplay(run.replay);
    const une = replayRace(track, decodeReplay(code));
    const deux = replayRace(createPlaquesTrack(), decodeReplay(code));
    expect(une.finishMs).toBe(run.finishMs);
    expect(deux.finishMs).toBe(une.finishMs);
    expect(deux.splits).toEqual(une.splits);
    for (const k of ["x", "y", "z", "yaw", "vx", "vy", "vz"] as const) expect(Object.is(deux.finalCar[k], une.finalCar[k]), k).toBe(true);
  });
});

describe("scénario `plaques`", () => {
  it("enchaîne chaque plaque, tient les règles d'équité et le pilote le finit sans reprise", () => {
    const track = createPlaquesTrack();
    const codes = new Set(track.blocks.map((b) => b.fx).filter(Boolean));
    for (const fx of [FX_SLIPPERY, FX_BOUNCE, FX_RESET]) expect(codes.has(fx), String(fx)).toBe(true);
    expect(track.blocks.some((b) => b.kind === "cut")).toBe(true);
    expect(track.blocks.some((b) => b.fx === 1)).toBe(true); // direction bloquée
    expect(fauteEffets(PLAQUES_TRACK_SPEC.split(" "))).toBeNull();
    const run = bestPilotRun(track, { cut: false })!;
    expect(run.valid && run.jumpsOk).toBe(true);
    expect(run.respawns).toBe(0);
  });
});

describe("les figures des plaques (lot TM1)", () => {
  it("quatre figures de la v25, de la famille des blocs nouveaux (`bloc`), propres à leurs thèmes, connues du catalogue des noms", () => {
    expect(FIGURES_PLAQUES.map((f) => f.name)).toEqual(["plaque-glissante", "plaque-rebond", "plaque-moteur-descente", "plaque-direction-saut"]);
    for (const f of FIGURES_PLAQUES) {
      expect(f.bloc, f.name).toBe(true);
      expect(f.since, f.name).toBe(GENERATOR_PLAQUES);
      expect(f.only?.length, f.name).toBeGreaterThan(0);
      expect(FIGURE_NAMES, f.name).toContain(f.name);
      expect(figureByName(f.name), f.name).toBe(f);
    }
  });

  for (const f of FIGURES_PLAQUES) {
    it(`${f.name} : chaque variante, deux sens, trois largeurs — le pilote la finit sans reprise, les règles d'équité sont tenues, et la plaque verte la ferme`, () => {
      const largeurs: WidthLetter[] = ["e", "n", "l"];
      for (const gauche of [true, false]) {
        for (const w of largeurs) {
          for (let v = 0; v < f.variants; v++) {
            const corps = buildFigure(f, gauche, w, v);
            if (!corps) continue;
            const tokens = [`S/${w}@start`, "S", "S", "S", "S", "S", ...corps, "S@cp", "S", "S", "S@finish"];
            const nom = `${f.name} ${gauche ? "G" : "D"} ${w} v${v}`;
            expect(fauteEffets(tokens), nom).toBeNull();
            const run = bestPilotRun(parseTrack("f", tokens.join(" ")), { cut: false });
            expect(run?.valid, nom).toBe(true);
            expect(run?.respawns, nom).toBe(0);
          }
        }
      }
    }, 120_000);
  }

  it("le moteur coupé avant une descente dure jusqu'à la plaque verte : plus loin que deux blocs, la descente se fait sans moteur", () => {
    const corps = buildFigure(figureByName("plaque-moteur-descente")!, true, "n", 0)!;
    const spec = ["S/n@start", "S", "S", ...corps, "S", "S", "S@finish"].join(" ");
    const race = createRace(parseTrack("m", spec));
    let coupeALaDescente = false;
    for (let i = 0; i < 40 * TICK_RATE && race.finishMs < 0; i++) {
      stepRace(race, GAS);
      if (race.car.cut && race.car.z > 32 * (3 + corps.indexOf("D2") + 0.2)) coupeALaDescente = true;
    }
    expect(coupeALaDescente).toBe(true);
    expect(race.car.cut).toBe(0);
  });
});

describe("pas de plaque pendant l'arrivée ni après la ligne (lot TM1)", () => {
  it("après la ligne la glissante est éteinte : la voiture freine normalement", () => {
    const race = lance("S@start S Eg S S S S@finish", 30);
    for (let i = 0; i < 8 * TICK_RATE; i++) stepRace(race, GAS);
    expect(race.finishMs).toBeGreaterThan(0);
    expect(race.car.fx).toBe(0);
    expect(FX_CRUISE).toBe(3); // les anciens codes ne bougent pas
  });
});
