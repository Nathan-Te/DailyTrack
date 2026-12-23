import { describe, expect, it } from "vitest";
// Lot TCG11 : des versions d'avant la v28 sont éprouvées ici : leurs huit thèmes (Volcan et Lagon n'y sortent jamais, une recherche de leurs jours ne finirait pas).
import {
  AUTHOR_MAX_MS,
  AUTHOR_MIN_MS,
  FIGURES,
  GENERATOR_PLAQUES,
  THEMES,
  THEME_NAMES_27 as THEME_NAMES,
  dailyCircuit,
  fauteEffets,
  formatDay,
  themeForDay,
  themeOfVersion,
  type ThemeName,
} from "../src/index";
import { FIGURES_PLAQUES } from "../src/figuresPlaques";
import { BLOCS_V25 } from "../src/themesVersion";
import { jourAbsentDuRegistre } from "./helpers/versions";

// Lot TM1 : le générateur v25 (les plaques spéciales posées par tour, `BLOCS_V25`) sur un jour de chaque thème (les circuits se calculent une fois : un jour coûte ≈ 1 s) : circuits validés par le pilote dans la fenêtre, identifiant -g25,
// règles d'équité tenues, au plus trois plaques spéciales, des jours sans aucune. La mesure large (270 jours) est dans le README du lot ; ce fichier reste court (une dizaine de secondes).
const PAR_THEME = 1;
const PLAQUES = new Set(FIGURES_PLAQUES.map((f) => f.name));
const speciales = (spec: string) => spec.split(" ").filter((t) => /^E[dfrxgb]/.test(t) || t === "C").length;

function jours(): Map<ThemeName, number[]> {
  const out = new Map<ThemeName, number[]>(THEME_NAMES.map((t) => [t, []]));
  for (let d = jourAbsentDuRegistre(); [...out.values()].some((l) => l.length < PAR_THEME); d++) {
    const l = out.get(themeForDay(d, GENERATOR_PLAQUES).name)!;
    if (l.length < PAR_THEME) l.push(d);
  }
  return out;
}
const DAYS = jours();
const circuits = new Map<number, ReturnType<typeof dailyCircuit>>();
const circuit = (day: number) => circuits.get(day) ?? (circuits.set(day, dailyCircuit(day, 0, null, GENERATOR_PLAQUES)), circuits.get(day)!);

describe("lot TM1 : générateur v25 (plaques spéciales)", () => {
  for (const theme of THEME_NAMES) {
    it(`${theme} : un circuit validé (fenêtre 30–40 s, -g25, équité tenue, trois plaques spéciales au plus) ; les plaques nouvelles n'y sont que dans leurs thèmes`, () => {
      for (const day of DAYS.get(theme)!) {
        const c = circuit(day);
        const nom = formatDay(day);
        expect(c.fallback, nom).toBe(false);
        expect(c.track.id, nom).toBe(`jour-${nom}-g25`);
        expect(c.authorMs, nom).toBeGreaterThanOrEqual(AUTHOR_MIN_MS);
        expect(c.authorMs, nom).toBeLessThanOrEqual(AUTHOR_MAX_MS);
        expect(fauteEffets(c.spec.split(" ")), nom).toBeNull();
        expect(speciales(c.spec), nom).toBeLessThanOrEqual(3);
        for (const f of c.figures) if (PLAQUES.has(f.name)) expect(FIGURES.find((g) => g.name === f.name)!.only ?? [theme], `${nom} ${f.name}`).toContain(theme);
      }
    }, 120_000);
  }

  it("les tours de la v25 : chaque famille nommée existe, ne sort que dans ses thèmes ; les plaques nouvelles sont au tour d'au moins cinq thèmes ; les versions d'avant ne les connaissent pas", () => {
    let thèmesAvecPlaque = 0;
    for (const [theme, tour] of Object.entries(BLOCS_V25) as [ThemeName, readonly string[]][]) {
      const blocs = themeOfVersion(THEMES[theme], GENERATOR_PLAQUES).figures.blocs;
      expect(blocs, theme).toEqual(tour);
      for (const nom of tour.filter(Boolean)) {
        const f = FIGURES.find((g) => g.name === nom);
        expect(f, nom).toBeDefined();
        if (f!.only) expect(f!.only, `${theme} ${nom}`).toContain(theme);
      }
      if (tour.some((n) => PLAQUES.has(n))) thèmesAvecPlaque++;
      expect(themeOfVersion(THEMES[theme], GENERATOR_PLAQUES - 1).figures.blocs, `${theme} v24`).not.toEqual(tour);
    }
    expect(thèmesAvecPlaque).toBeGreaterThanOrEqual(5);
  });

  it("la variété : parmi ces jours, au moins un n'a aucune plaque spéciale (la mesure sur 270 jours : 7 circuits sur 10, README du lot)", () => {
    const tous = [...DAYS.values()].flat();
    expect(tous.some((d) => speciales(circuit(d).spec) === 0)).toBe(true);
  }, 120_000);
});
