import { describe, expect, it } from "vitest";
import { FIGURES_VOLCAN } from "../src/figuresVolcan";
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
  parseTokenLu,
  parseTrack,
  salonCircuit,
  salonTheme,
  themeByName,
  themeDeRotation,
  themeForDay,
  themeOfVersion,
} from "../src/index";

// Lot TT1 : le thème Volcan, hors de la rotation du jour tant que Nathan ne l'a pas validé. La lave est le vide (aucune physique nouvelle) ; ses figures sont
// propres au thème (`only: ["volcan"]`) et le pilote les finit toutes. Fiche : docs/track/theme-volcan-lot-tt1.md.

const JOUR = daysFromCivil(2026, 12, 19);

describe("lot TT1 : le Volcan reste hors de la rotation", () => {
  it("le sac du jour et le Salon ne le tirent jamais ; le planning ne l'accepte pas ; un essai par l'adresse le trouve", () => {
    expect(THEME_NAMES).not.toContain("volcan");
    expect(THEMES_HORS_ROTATION).toEqual(["volcan", "lagon"]);
    expect(TOUS_LES_THEMES).toEqual([...THEME_NAMES, "volcan", "lagon"]);
    for (let d = JOUR - 400; d < JOUR + 800; d++) expect(themeForDay(d).name).not.toBe("volcan");
    for (let s = 2_900_000; s < 2_904_000; s++) expect(salonTheme(s)).not.toBe("volcan");
    expect(themeByName("volcan")?.name).toBe("volcan");
    expect(themeDeRotation("volcan")).toBeNull();
    expect(themeDeRotation("canyon")?.name).toBe("canyon");
    // Le Salon d'essai (`?theme=volcan`, hors production) : la session garde sa graine, le thème est imposé, l'identifiant le dit (jamais celui de la session).
    const essai = salonCircuit(2_946_000, "volcan");
    expect(essai.theme).toBe("volcan");
    expect(essai.palette).toBe("volcan");
    expect(essai.fallback).toBe(false);
    expect(essai.id).toBe(`salon-2946000-g${GENERATOR_VERSION}-volcan`);
  });

  it("la lave est le vide : des bas-côtés de vide, aucune surface ni bloc nouveaux, sa signature est un saut", () => {
    const t = THEMES.volcan;
    expect(t.palette).toBe("volcan");
    expect(t.shoulder.kind).toBe("void");
    expect(t.zones).toBeNull();
    expect(t.cuveChance).toBe(0);
    expect(figureByName(SIGNATURE_FIGURE[t.signature])?.jump).toBe(true);
    for (const f of [...t.figures.favor, ...t.figures.ban]) expect(figureByName(f), f).not.toBeNull();
    expect(t.figures.ban).not.toContain(SIGNATURE_FIGURE[t.signature]);
  });

  it("ses figures propres ne sortent que chez lui", () => {
    for (const f of FIGURES_VOLCAN) {
      expect(f.only).toEqual(["volcan"]);
      expect(f.since).toBe(24);
      for (const nom of THEME_NAMES) {
        const th = themeOfVersion(THEMES[nom], GENERATOR_VERSION);
        expect(th.figures.aussi ?? [], `${nom} : ${f.name}`).not.toContain(f.name);
      }
    }
    expect(FIGURES.filter((f) => f.only?.includes("volcan")).map((f) => f.name)).toEqual(
      expect.arrayContaining(["saut-coulee", "epingle-cratere", "crete-cratere", "effet-freins", "route-bombee", "saut-angle", "saut-courbe", "saut-biais"]),
    );
  });
});

describe("lot TT1 : les pilotes finissent chaque figure du Volcan", () => {
  // Le pilote de l'auteur, et les pilotes fictifs du Salon et des classements de démonstration (plus brouillés) : chaque variante, deux sens, trois largeurs.
  for (const f of FIGURES_VOLCAN) {
    it(f.name, { timeout: 60_000 }, () => {
      for (let v = 0; v < f.variants; v++) {
        for (const left of [true, false]) {
          for (const w of ["e", "n", "l"] as const) {
            const body = buildFigure(f, left, w, v, "volcan");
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

describe("lot TT1 : les circuits du Volcan (thème imposé)", () => {
  const JOURS = 24;
  const circuits = Array.from({ length: JOURS }, (_, i) => dailyCircuit(JOUR + i, 0, "volcan"));

  it("aucun circuit de secours, temps du pilote dans la fenêtre, identifiant du thème imposé", { timeout: 120_000 }, () => {
    for (const c of circuits) {
      expect(c.fallback, c.date).toBe(false);
      expect(c.theme).toBe("volcan");
      expect(c.palette).toBe("volcan");
      expect(c.forcedTheme).toBe(true);
      expect(c.track.id).toContain("volcan");
      expect(c.authorMs).toBeGreaterThanOrEqual(30_000);
      expect(c.authorMs).toBeLessThanOrEqual(auteurMaxMs(c.day, GENERATOR_VERSION));
    }
  });

  it("chaque circuit a sa signature, du vide au bord (bas-côté de vide ou route sans rebords) et une figure de la grammaire ou des blocs pour au moins 80 % d'entre eux", () => {
    let nouvelles = 0;
    let propres = 0;
    for (const c of circuits) {
      const noms = c.figures.map((f) => f.name);
      expect(noms, c.date).toContain("saut-coulee");
      expect(c.spec.split(" ").some((t) => parseTokenLu(t).open || t.includes("~v")), c.date).toBe(true);
      if (c.figures.some((f) => figureByName(f.name)?.grammaire || figureByName(f.name)?.bloc || figureByName(f.name)?.enchainement)) nouvelles++;
      if (noms.some((n) => n === "epingle-cratere" || n === "crete-cratere")) propres++;
    }
    expect(nouvelles / JOURS).toBeGreaterThanOrEqual(0.8);
    // Les vedettes du thème (l'épingle et la crête du cratère) reviennent à tour de rôle avec les sauts de la grammaire.
    expect(propres / JOURS).toBeGreaterThanOrEqual(0.3);
  });

  it("deux jours de suite n'ont pas le même circuit", () => {
    for (let i = 1; i < JOURS; i++) expect(circuits[i]!.spec).not.toBe(circuits[i - 1]!.spec);
  });
});
