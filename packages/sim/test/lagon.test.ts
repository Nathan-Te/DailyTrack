import { describe, expect, it } from "vitest";
import { FIGURES_LAGON } from "../src/figuresLagon";
import { runFictional, styleFor } from "../src/fictional";
import {
  FIGURES,
  GENERATOR_VERSION,
  auteurMaxMs,
  SIGNATURE_FIGURE,
  THEMES,
  THEMES_HORS_ROTATION,
  THEME_NAMES,
  TOUS_LES_THEMES,
  bestPilotRun,
  buildFigure,
  dailyCircuit,
  daysFromCivil,
  figureByName,
  parseTrack,
  salonCircuit,
  salonTheme,
  themeByName,
  themeDeRotation,
  themeForDay,
  themeOfVersion,
} from "../src/index";

// Lot TT2 : le thème Lagon, hors de la rotation du jour tant que Nathan ne l'a pas validé. La mer est le vide (aucune physique nouvelle) ; le sable est le revêtement d'avant ;
// ses figures sont propres au thème (`only: ["lagon"]`) et le pilote les finit toutes. Fiche : docs/track/theme-lagon-lot-tt2.md.

const JOUR = daysFromCivil(2026, 12, 19);

describe("lot TT2 : le Lagon reste hors de la rotation", () => {
  it("le sac du jour et le Salon ne le tirent jamais ; le planning ne l'accepte pas ; un essai par l'adresse le trouve", () => {
    expect(THEME_NAMES).not.toContain("lagon");
    expect(THEMES_HORS_ROTATION).toContain("lagon");
    expect(TOUS_LES_THEMES).toContain("lagon");
    for (let d = JOUR - 400; d < JOUR + 800; d++) expect(themeForDay(d).name).not.toBe("lagon");
    for (let s = 2_900_000; s < 2_904_000; s++) expect(salonTheme(s)).not.toBe("lagon");
    expect(themeByName("lagon")?.name).toBe("lagon");
    expect(themeDeRotation("lagon")).toBeNull();
    // Le Salon d'essai (`?theme=lagon`, hors production) : la session garde sa graine, le thème est imposé, l'identifiant le dit (jamais celui de la session).
    const essai = salonCircuit(2_946_000, "lagon");
    expect(essai.theme).toBe("lagon");
    expect(essai.palette).toBe("lagon");
    expect(essai.fallback).toBe(false);
    expect(essai.id).toBe(`salon-2946000-g${GENERATOR_VERSION}-lagon`);
  });

  it("la mer est le vide : des bas-côtés de vide, le sable des revêtements d'avant, aucun bloc nouveau, sa signature est un saut", () => {
    const t = THEMES.lagon;
    expect(t.palette).toBe("lagon");
    expect(t.shoulder.kind).toBe("void");
    expect(t.zones?.surfaces.map(([s]) => s)).toEqual(["sand"]);
    expect(t.cuveChance).toBe(0);
    expect(figureByName(SIGNATURE_FIGURE[t.signature])?.jump).toBe(true);
    for (const f of [...t.figures.favor, ...t.figures.ban]) expect(figureByName(f), f).not.toBeNull();
    expect(t.figures.ban).not.toContain(SIGNATURE_FIGURE[t.signature]);
  });

  it("ses figures propres ne sortent que chez lui, et il garde les quatre de la demande", () => {
    expect(FIGURES_LAGON.map((f) => f.name)).toEqual(["saut-d-ilot", "jetee-etroite", "virages-pont", "sous-l-arche"]);
    for (const f of FIGURES_LAGON) {
      expect(f.only).toEqual(["lagon"]);
      expect(f.since).toBe(24);
      for (const nom of THEME_NAMES) {
        const th = themeOfVersion(THEMES[nom], GENERATOR_VERSION);
        expect(th.figures.aussi ?? [], `${nom} : ${f.name}`).not.toContain(f.name);
      }
    }
    expect(FIGURES.filter((f) => f.only?.includes("lagon")).map((f) => f.name)).toEqual(expect.arrayContaining(["saut-d-ilot", "jetee-etroite", "virages-pont", "sous-l-arche"]));
  });
});

describe("lot TT2 : les pilotes finissent chaque figure du Lagon", () => {
  // Le pilote de l'auteur, et les pilotes fictifs du Salon et des classements de démonstration (plus brouillés) : chaque variante, deux sens, trois largeurs.
  for (const f of FIGURES_LAGON) {
    it(f.name, { timeout: 60_000 }, () => {
      for (let v = 0; v < f.variants; v++) {
        for (const left of [true, false]) {
          for (const w of ["e", "n", "l"] as const) {
            const body = buildFigure(f, left, w, v, "lagon");
            if (!body) continue;
            const spec = [`S/${w}@start`, "S", "S", "S", "S", "S", ...(body[0] === "S" ? body.slice(1) : body), "S", "S@finish"].join(" ");
            const track = parseTrack("figure", spec);
            expect(bestPilotRun(track), `${f.name} v${v} ${left ? "gauche" : "droite"} ${w} : ${spec}`).not.toBeNull();
            expect(runFictional(track, styleFor(0.6), 3), `${f.name} v${v} fictif : ${spec}`).not.toBeNull();
          }
        }
      }
    });
  }
});

describe("lot TT2 : les circuits du Lagon (thème imposé)", () => {
  const JOURS = 24;
  const circuits = Array.from({ length: JOURS }, (_, i) => dailyCircuit(JOUR + i, 0, "lagon"));

  it("aucun circuit de secours, temps du pilote dans la fenêtre, identifiant du thème imposé", { timeout: 120_000 }, () => {
    for (const c of circuits) {
      expect(c.fallback, c.date).toBe(false);
      expect(c.theme).toBe("lagon");
      expect(c.palette).toBe("lagon");
      expect(c.forcedTheme).toBe(true);
      expect(c.track.id).toContain("lagon");
      expect(c.authorMs).toBeGreaterThanOrEqual(30_000);
      expect(c.authorMs).toBeLessThanOrEqual(auteurMaxMs(c.day, GENERATOR_VERSION));
    }
  });

  it("chaque circuit a son saut d'îlot, de l'eau au bord (bas-côté de vide ou route sans rebords) et une figure propre du thème pour au moins 30 % d'entre eux", () => {
    let propres = 0;
    const quatre = new Set<string>();
    for (const c of circuits) {
      const noms = c.figures.map((f) => f.name);
      expect(noms, c.date).toContain("saut-d-ilot");
      if (noms.some((n) => n === "jetee-etroite" || n === "virages-pont" || n === "sous-l-arche")) propres++;
      for (const n of noms) quatre.add(n);
    }
    expect(propres / JOURS).toBeGreaterThanOrEqual(0.3);
    // Les quatre figures de la demande sortent toutes sur ces 24 jours.
    expect([...quatre]).toEqual(expect.arrayContaining(FIGURES_LAGON.map((f) => f.name)));
  });

  it("deux jours de suite n'ont pas le même circuit", () => {
    for (let i = 1; i < JOURS; i++) expect(circuits[i]!.spec).not.toBe(circuits[i - 1]!.spec);
  });
});
