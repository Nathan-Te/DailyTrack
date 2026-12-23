import { describe, expect, it } from "vitest";
// Lot TCG11 : des versions d'avant la v28 sont éprouvées ici : leurs huit thèmes (Volcan et Lagon n'y sortent jamais, une recherche de leurs jours ne finirait pas).
import {
  AUTHOR_MAX_MS,
  AUTHOR_MIN_MS,
  FIGURES,
  FIGURES_TC1_NOMS,
  GENERATOR_TECHNIQUES,
  MAX_SAUTS_LONGS,
  SALON_SEED_BASE,
  SERRES_EN_PLUS_24,
  SIGNATURE_FIGURE,
  TENTATIVES_24,
  THEMES,
  THEME_NAMES_27 as THEME_NAMES,
  dailyCircuit,
  daysFromCivil,
  fauteEffets,
  fauteSauts,
  figureByName,
  formatDay,
  generateCircuit,
  isCurve,
  isWide,
  maxTightOf,
  rythmeDuJour,
  sautsLongs,
  themeForDay,
  themeOfVersion,
  type DailyCircuit,
  type ThemeName,
} from "../../src/index";
import { jourAbsentDuRegistre } from "./versions";

// Lot TC1 : le générateur v24 (les séquences techniques) sur des circuits de chaque thème, sur de vrais jours (le thème de chaque jour est celui que la v24 lui donne), à partir d'un
// jour fixe très en avance sur le registre (comme `grammaire23.ts` : la fenêtre ne glisse pas avec le registre). Chiffres sur 200 jours : README du lot TC1 et
// `TECHNIQUES=1 npm run measure:generator`.
export const V24 = GENERATOR_TECHNIQUES;
export const PER_THEME = 25;
/** Premier jour de la fenêtre de ces tests : une date de test, pas une règle du jeu. */
export const ANCRE_FENETRE_24 = daysFromCivil(2028, 1, 1);

export function themeDays24(n: number): Map<ThemeName, number[]> {
  const out = new Map<ThemeName, number[]>(THEME_NAMES.map((t) => [t, []]));
  for (let d = Math.max(ANCRE_FENETRE_24, jourAbsentDuRegistre()); [...out.values()].some((l) => l.length < n); d++) {
    const l = out.get(themeForDay(d, V24).name)!;
    if (l.length < n) l.push(d);
  }
  return out;
}

const circuits = new Map<number, DailyCircuit>();
export const circuit24 = (day: number): DailyCircuit => {
  let c = circuits.get(day);
  if (!c) circuits.set(day, (c = dailyCircuit(day, 0, null, V24)));
  return c;
};
const estSerre = (k: Parameters<typeof isCurve>[0]) => isCurve(k) && !isWide(k);
const avecSequence = (c: DailyCircuit) => c.figures.some((f) => FIGURES_TC1_NOMS.includes(f.name));

/** Les figures que le thème impose (signature, vedettes, familles de blocs, figures exigées) : leurs sauts longs ne comptent pas dans le plafond (`MAX_SAUTS_LONGS`). */
function imposees(theme: ThemeName): Set<string> {
  const t = themeOfVersion(THEMES[theme], V24);
  return new Set([SIGNATURE_FIGURE[t.signature], ...(t.figures.vedettes ?? []), ...(t.figures.blocs ?? []), ...(t.figures.require ?? []), ...(t.figures.requireAlso ?? [])]);
}

/**
 * Part minimale des circuits d'un thème qui ont une séquence technique, mesurée sur cette fenêtre (25 jours par thème dès le 01/01/2028) : Ville 40 %, Nuit 44 %, les autres de 52 %
 * à 96 % ; sur 200 jours dès le 01/01/2027 : Ville 36 %, Nuit 48 %, les autres de 54 % à 92 %. Ville et Nuit ont déjà leurs figures exigées (angles droits ; signature, vedette, cuve
 * et saut toujours là) : la séquence n'y tient pas toujours dans la durée.
 */
export const PART_SEQUENCE_MIN = 0.3;

export function suiteTechniques(THEMES_DU_FICHIER: readonly ThemeName[]) {
  const DAYS = themeDays24(PER_THEME);
  describe(`lot TC1 : générateur v24, ${PER_THEME} circuits par thème (${THEMES_DU_FICHIER.join(", ")})`, () => {
    for (const theme of THEMES_DU_FICHIER) {
      it(`${theme} : ${PER_THEME} circuits validés par le pilote dans la fenêtre 30–40 s, or sous 45 s, aucun circuit de secours, identifiant -g${V24}, règles d'équité et de variété tenues`, () => {
        for (const day of DAYS.get(theme)!) {
          const c = circuit24(day);
          expect(c.fallback, formatDay(day)).toBe(false);
          expect(c.track.id).toBe(`jour-${formatDay(day)}-g${V24}`);
          expect(c.authorMs, formatDay(day)).toBeGreaterThanOrEqual(AUTHOR_MIN_MS);
          expect(c.authorMs, formatDay(day)).toBeLessThanOrEqual(AUTHOR_MAX_MS);
          expect(c.medals.gold, formatDay(day)).toBeLessThanOrEqual(45_000);
          expect(fauteEffets(c.spec.split(" ")), formatDay(day)).toBeNull();
          expect(fauteSauts(c.spec.split(" ")), formatDay(day)).toBeNull();
        }
      }, 600_000);

      it(`${theme} : virages serrés au plus le plafond du thème plus le supplément du rythme (${JSON.stringify(SERRES_EN_PLUS_24)}), jamais deux de suite, jamais sur la route large`, () => {
        for (const day of DAYS.get(theme)!) {
          const c = circuit24(day);
          const serres = c.track.blocks.filter((b) => estSerre(b.kind));
          const plafond = maxTightOf(themeOfVersion(THEMES[theme], V24)) + SERRES_EN_PLUS_24[rythmeDuJour(day, V24, theme)!];
          expect(serres.length, `${formatDay(day)} ${c.spec}`).toBeLessThanOrEqual(plafond);
          for (const b of serres) {
            expect(b.w0, `${formatDay(day)} @${b.index}`).toBeLessThan(26);
            const suivant = c.track.blocks[b.index + 1];
            if (suivant) expect(estSerre(suivant.kind), `${formatDay(day)} @${b.index}`).toBe(false);
          }
        }
      });

      it(`${theme} : hors des figures que le thème impose, aucun saut long (${MAX_SAUTS_LONGS} un jour aérien) ; le repli sur la v23 mis à part`, () => {
        const imp = imposees(theme);
        for (const day of DAYS.get(theme)!) {
          const c = circuit24(day);
          if (c.attempt >= TENTATIVES_24) continue; // le repli : les tentatives et les règles de la v23
          const libres = sautsLongs(c.track).filter((k) => !c.figures.some((f) => imp.has(f.name) && k >= f.from && k < f.to));
          expect(libres.length, `${formatDay(day)} ${c.spec}`).toBeLessThanOrEqual(rythmeDuJour(day, V24, theme) === "aerien" ? MAX_SAUTS_LONGS : 0);
        }
      });

      it(`${theme} : aucun point de contrôle dans une séquence technique ni sur le bloc qui la précède ; le repli sur la v23 mis à part`, () => {
        for (const day of DAYS.get(theme)!) {
          const c = circuit24(day);
          if (c.attempt >= TENTATIVES_24) continue;
          const tokens = c.spec.split(" ");
          for (const f of c.figures.filter((p) => FIGURES_TC1_NOMS.includes(p.name))) {
            for (let i = f.from - 1; i < f.to - 1; i++) expect(tokens[i], `${formatDay(day)} ${f.name} bloc ${i} : ${c.spec}`).not.toContain("@cp");
          }
        }
      });
    }

    it(`des séquences techniques dans au moins ${100 * PART_SEQUENCE_MIN} % des circuits de chaque thème`, () => {
      for (const theme of THEMES_DU_FICHIER) {
        const days = DAYS.get(theme)!;
        const part = days.filter((d) => avecSequence(circuit24(d))).length / days.length;
        expect(part, `${theme} ${(100 * part).toFixed(0)} %`).toBeGreaterThanOrEqual(PART_SEQUENCE_MIN);
      }
    });

    it("une séquence ne sort que dans les thèmes qui la permettent (revêtement qui change : Rallye, Campagne, Banquise, Col alpin, Canyon)", () => {
      for (const theme of THEMES_DU_FICHIER)
        for (const d of DAYS.get(theme)!)
          for (const f of circuit24(d).figures) {
            const fig = figureByName(f.name);
            if (fig?.enchainement && fig.only) expect(fig.only, `${f.name} (${theme}, ${formatDay(d)})`).toContain(theme);
          }
    });

    if (THEMES_DU_FICHIER.includes("stade"))
      it("le Salon suit la même version : dix sessions de suite, chacune un circuit validé", () => {
        for (let s = 0; s < 10; s++) {
          const seed = SALON_SEED_BASE + 2_958_000 + s;
          const theme = THEMES[THEME_NAMES[s % THEME_NAMES.length]!];
          expect(generateCircuit(seed, theme, 0, `salon-${s}`, V24), `session ${s}`).not.toBeNull();
        }
      }, 120_000);

    if (THEMES_DU_FICHIER.includes("stade"))
      it("les sept séquences sont de la v24 seulement, rangées dans la bibliothèque", () => {
        expect(FIGURES_TC1_NOMS).toHaveLength(7);
        for (const nom of FIGURES_TC1_NOMS) expect(FIGURES.find((f) => f.name === nom)?.since, nom).toBe(V24);
      });
  });
}
