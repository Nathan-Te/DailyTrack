import { describe, expect, it } from "vitest";
import { FIGURES_TC1 } from "../src/figuresTechniques";
import { buildFigure } from "../src/figures";
import { runFictional, styleFor } from "../src/fictional";
import { parseTrack } from "../src/track";
import { GENERATOR_TECHNIQUES, TECHNIQUES_TRACK_SPEC, bestPilotRun, createTechniquesTrack, daysFromCivil, isCurve, rythmeDuJour, themeForDay } from "../src/index";

// Lot TC1 : le scénario `?scenario=techniques` et les rythmes de la v24 (le reste : `techniques24-a/b.test.ts`, les figures : `figures.test.ts`).
describe("lot TC1 : scénario des séquences techniques", () => {
  it("le pilote le finit sans reprise", { timeout: 60_000 }, () => {
    const run = bestPilotRun(createTechniquesTrack());
    expect(run?.valid).toBe(true);
    expect(run!.respawns).toBe(0);
  });

  it("jamais de point de passage juste avant une difficulté : trois droites au moins entre un point de contrôle et le virage suivant", () => {
    const t = createTechniquesTrack();
    const cps = t.blocks.filter((b) => b.mark === "checkpoint");
    expect(cps.length).toBe(6);
    for (const cp of cps) for (let k = 1; k <= 3; k++) expect(isCurve(t.blocks[cp.index + k]!.kind), `${TECHNIQUES_TRACK_SPEC} @${cp.index}`).toBe(false);
  });
});

describe("lot TC1 : les pilotes fictifs finissent chaque séquence", () => {
  // Le Salon et les classements de démonstration roulent avec les pilotes fictifs (`runFictional`), plus brouillés ou plus hardis que le pilote de l'auteur :
  // une séquence qu'ils ne finissent pas vide un Salon de ses fantômes. Mesuré : la première version des virages en pente (une crête entre les deux virages)
  // faisait décoller les plus rapides ; chaque variante, deux sens, trois largeurs, au niveau 0,6 et au niveau 1.
  for (const f of FIGURES_TC1) {
    it(f.name, { timeout: 60_000 }, () => {
      for (let v = 0; v < f.variants; v++) {
        for (const left of [true, false]) {
          for (const w of ["e", "n", "l"] as const) {
            const body = buildFigure(f, left, w, v);
            if (!body) continue;
            const spec = [`S/${w}@start`, "S", "S", "S", "S", "S", ...(body[0] === "S" ? body.slice(1) : body), "S", "S@finish"].join(" ");
            const track = parseTrack("figure", spec);
            for (const niveau of [0.6, 1]) expect(runFictional(track, styleFor(niveau), 3), `${f.name} v${v} ${left ? "gauche" : "droite"} ${w} niveau ${niveau} : ${spec}`).not.toBeNull();
          }
        }
      }
    });
  }
});

describe("lot TC1 : les rythmes de la v24", () => {
  // Sur un an de jours (dès le 01/01/2028) : v23 technique 87, aérien 83 ; v24 technique 104, aérien 60 (un aérien sur deux cycles du sac devient technique).
  const compte = (g: number) => {
    const n: Record<string, number> = {};
    let deuxDeSuite = 0;
    let avant: string | null = null;
    const debut = daysFromCivil(2028, 1, 1);
    for (let d = debut; d < debut + 365; d++) {
      const r = rythmeDuJour(d, g, themeForDay(d, g).name)!;
      n[r] = (n[r] ?? 0) + 1;
      if (r === avant) deuxDeSuite++;
      avant = r;
    }
    return { n, deuxDeSuite };
  };

  it("le rythme technique sort plus souvent, l'aérien moins souvent, et jamais deux jours de suite le même rythme", () => {
    const v23 = compte(GENERATOR_TECHNIQUES - 1);
    const v24 = compte(GENERATOR_TECHNIQUES);
    expect(v24.n.technique).toBeGreaterThan(v23.n.technique! * 1.1);
    expect(v24.n.aerien).toBeLessThan(v23.n.aerien! * 0.8);
    expect(v24.deuxDeSuite).toBe(0);
  });
});
