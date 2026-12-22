import { describe, expect, it } from "vitest";
import {
  FIGURES,
  FIGURE_CATEGORIES,
  FIGURE_NAMES,
  MAX_PLAIN_STRAIGHT,
  MIN_RELIEF,
  SIGNATURE_FIGURE,
  THEMES,
  THEME_NAMES,
  bestPilotRun,
  buildFigure,
  composeFigures,
  createFigureTrack,
  createFiguresTrack,
  dailyCircuit,
  daysFromCivil,
  estimateSeconds,
  figureByName,
  figureSeconds,
  isCurve,
  isRested,
  isWide,
  longestPlainStraight,
  generatorVersionOf,
  MAX_BRAKING_ADD,
  themeOccurrence,
  themeOfVersion,
  vedetteOf,
  vedetteDeLaTentative,
  parseTrack,
  reach,
  reliefOf,
  themeForDay,
  widthAfter,
  type DailyCircuit,
  type Figure,
  type WidthLetter,
  toujoursMotif,
  OLDEST_GENERATOR,
} from "../src/index";
import { FIGURE_INTENTS } from "../src/figureIntents";
import { installerMurs } from "../src/murs";

installerMurs(); // lot TM5 : les figures de mur sont dans la bibliothèque


// Lot 20 : la bibliothèque de figures et le générateur qui les assemble.
const JOUR_TEST = daysFromCivil(2026, 10, 6);
const DAYS = Array.from({ length: 60 }, (_, i) => JOUR_TEST + i);

const circuits = new Map<number, DailyCircuit>();
const circuit = (day: number) => {
  let c = circuits.get(day);
  if (!c) circuits.set(day, (c = dailyCircuit(day)));
  return c;
};
const isFast = (f: Figure) => f.category === "rapide" || !!f.turbo;

/** Le cadre d'essai d'une figure : départ, cinq droites de lancement, la figure, arrivée. */
function frame(f: Figure, left: boolean, width: WidthLetter, variant: number): string | null {
  const body = buildFigure(f, left, width, variant);
  if (!body) return null;
  const tokens = [`S/${width}@start`, "S", "S", "S", "S", "S", ...(body[0] === "S" ? body.slice(1) : body), "S", "S@finish"];
  const cut = tokens.indexOf("C");
  if (cut >= 0) tokens[cut + 2] = "S@cp";
  return tokens.join(" ");
}

describe("bibliothèque de figures", () => {
  it("compte au moins vingt figures, de noms uniques, avec une catégorie, une intention et des variantes", () => {
    expect(FIGURES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(FIGURE_NAMES).size).toBe(FIGURES.length);
    for (const f of FIGURES) {
      expect(f.name, f.name).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(FIGURE_CATEGORIES).toContain(f.category);
      expect(FIGURE_INTENTS[f.name]?.length ?? 0, f.name).toBeGreaterThan(20); // lot V2 : les phrases sont dans `figureIntents.ts`
      expect(f.label.length).toBeGreaterThan(2);
      expect(f.variants, f.name).toBeGreaterThanOrEqual(1);
    }
  });

  it("couvre les quatre familles du lot : techniques, sauts techniques, portions rapides, combinaisons (et les cuves et reliefs)", () => {
    const by = (c: string) => FIGURES.filter((f) => f.category === c).length;
    expect(by("technique")).toBeGreaterThanOrEqual(10);
    expect(by("saut")).toBeGreaterThanOrEqual(8);
    expect(by("rapide")).toBeGreaterThanOrEqual(3);
    expect(by("combo")).toBeGreaterThanOrEqual(3);
    expect(by("cuve")).toBeGreaterThanOrEqual(3);
    expect(by("relief")).toBeGreaterThanOrEqual(2);
  });

  it("offre au moins deux sens (miroir) et plusieurs variantes pour la plupart des figures", () => {
    // Lot 57b : les sauts et les transitions de la grammaire (lot 57) gardent les variantes de leurs prototypes (plusieurs n'en ont qu'une) : on compte les autres.
    const bibliotheque = FIGURES.filter((f) => !f.grammaire);
    const withVariants = bibliotheque.filter((f) => f.variants >= 2).length;
    expect(withVariants).toBeGreaterThanOrEqual(bibliotheque.length - 3);
    const t = buildFigure(figureByName("slalom-route")!, true, "n", 0)!;
    const m = buildFigure(figureByName("slalom-route")!, false, "n", 0)!;
    expect(t).not.toEqual(m);
    expect(t.map((x) => x.replace("L", "r").replace("R", "L").replace("r", "R"))).toEqual(m);
  });

  it("donne à chaque thème une figure signature qui existe, et des figures favorites ou interdites qui existent", () => {
    for (const name of THEME_NAMES) {
      const theme = THEMES[name];
      expect(figureByName(SIGNATURE_FIGURE[theme.signature]), name).not.toBeNull();
      for (const f of [...theme.figures.favor, ...theme.figures.ban]) expect(figureByName(f), `${name} : ${f}`).not.toBeNull();
      expect(theme.figures.favor.filter((f) => theme.figures.ban.includes(f)), `${name} : favorite et interdite`).toEqual([]);
      expect(theme.figures.ban, `${name} interdit sa propre signature`).not.toContain(SIGNATURE_FIGURE[theme.signature]);
    }
  });

  it("n'interdit les figures de glace, de terre ou de cuve que là où le thème n'a ni glace, ni terre, ni cuve", () => {
    expect(THEMES.stade.figures.ban).toContain("slalom-glace");
    expect(THEMES.banquise.figures.favor).toContain("slalom-glace");
    expect(THEMES.rallye.figures.favor).toContain("saut-terre");
    expect(THEMES.rallye.figures.ban).toContain("cuve-droite");
    expect(THEMES.nuit.figures.favor).toContain("saut-paroi");
  });

  it("estime la durée d'une figure et d'une suite de blocs", () => {
    expect(estimateSeconds(["S", "S"])).toBeCloseTo(1.4, 5);
    expect(estimateSeconds(["L2"])).toBeGreaterThan(estimateSeconds(["S"]));
    expect(estimateSeconds(["S/g"])).toBeGreaterThan(estimateSeconds(["S"]));
    for (const f of FIGURES) expect(figureSeconds(f), f.name).toBeGreaterThan(1);
  });

  it("passe d'une largeur à l'autre un cran à la fois", () => {
    expect(reach("l", "e")).toEqual(["S/l>n", "S/n>e"]);
    expect(reach("n", "n")).toEqual([]);
    expect(widthAfter(["S", "S/n>e", "S"], "n")).toBe("e");
    expect(widthAfter(["S"], "l")).toBe("l");
  });
});

describe("chaque figure se franchit", () => {
  // Une figure qu'on ne sait pas franchir est corrigée ou retirée, pas contournée : le pilote doit finir chacune de ses variantes,
  // dans les deux sens, sur la route étroite, normale et large (quand la figure s'y adapte).
  for (const f of FIGURES) {
    it(`${f.name} (${f.variants} variante${f.variants > 1 ? "s" : ""})`, { timeout: 120_000 }, () => {
      for (let v = 0; v < f.variants; v++) {
        expect(buildFigure(f, true, "n", v), `${f.name} v${v} sur route normale`).not.toBeNull();
        for (const left of [true, false]) {
          for (const width of ["e", "n", "l"] as const) {
            if (!left && width !== "n") continue; // le miroir est testé sur la route normale seulement : même géométrie renversée
            const spec = frame(f, left, width, v);
            if (!spec) continue;
            const track = parseTrack("figure", spec);
            const pilot = bestPilotRun(track);
            expect(pilot, `${f.name} v${v} ${left ? "gauche" : "droite"} ${width} : ${spec}`).not.toBeNull();
          }
        }
      }
    });
  }
});

describe("scénarios ?scenario=figures et ?scenario=figure", () => {
  it("le tour des figures se termine, avec un point de contrôle environ tous les dix blocs, des sauts, de la glace, une cuve, un turbo et un moteur coupé", { timeout: 60_000 }, () => {
    const t = createFiguresTrack();
    expect(t.blocks.length).toBeGreaterThan(70);
    expect(bestPilotRun(t)).not.toBeNull();
    expect(t.gates.filter((g) => g.kind === "checkpoint").length).toBeGreaterThanOrEqual(7);
    expect(t.blocks.some((b) => b.kind === "gap")).toBe(true);
    expect(t.blocks.some((b) => b.surface === "ice")).toBe(true);
    expect(t.blocks.some((b) => b.cuve)).toBe(true);
    expect(t.blocks.some((b) => b.kind === "turbo")).toBe(true);
    expect(t.blocks.some((b) => b.kind === "cut")).toBe(true);
  });

  it("une figure seule : cinq droites de lancement, un point de contrôle juste avant, arrivée", () => {
    for (const f of FIGURES) {
      for (let v = 0; v < f.variants; v++) {
        for (const mirror of [false, true]) {
          const t = createFigureTrack(f.name, v, mirror);
          expect(t, `${f.name} v${v}`).not.toBeNull();
          expect(t!.blocks[0]!.mark).toBe("start");
          expect(t!.blocks[5]!.mark).toBe("checkpoint");
          expect(t!.blocks[t!.blocks.length - 1]!.mark).toBe("finish");
        }
      }
    }
  });

  it("un nom inconnu ne donne rien ; une variante hors bornes est ramenée dans les bornes", () => {
    expect(createFigureTrack("n-importe-quoi")).toBeNull();
    expect(createFigureTrack("")).toBeNull();
    const f = figureByName("pincement")!;
    expect(createFigureTrack("pincement", 99)!.blocks.length).toBe(createFigureTrack("pincement", f.variants - 1)!.blocks.length);
    expect(createFigureTrack("pincement", -3)!.blocks.length).toBe(createFigureTrack("pincement", 0)!.blocks.length);
  });

  it("le miroir échange les virages à gauche et à droite", () => {
    const a = createFigureTrack("slalom-route", 0, false)!;
    const b = createFigureTrack("slalom-route", 0, true)!;
    const sides = (t: typeof a) => t.blocks.filter((x) => isCurve(x.kind)).map((x) => (x.kind.endsWith("L") ? "L" : "R")).join("");
    expect(sides(a)).toBe("LRL");
    expect(sides(b)).toBe("RLR");
  });
});

describe("composition d'un circuit par figures", () => {
  it("assemble 5 à 7 figures, jamais deux fois la même, toutes dans la bibliothèque, sur des blocs contigus", { timeout: 180_000 }, () => {
    for (const day of DAYS) {
      const c = circuit(day);
      expect(c.fallback, `jour ${day}`).toBe(false);
      const names = c.figures.map((f) => f.name);
      expect(names.length, c.spec).toBeGreaterThanOrEqual(5);
      expect(names.length, c.spec).toBeLessThanOrEqual(7);
      expect(new Set(names).size, `figure répétée : ${names.join(" ")}`).toBe(names.length);
      for (const n of names) expect(figureByName(n), n).not.toBeNull();
      let end = 1; // le bloc 0 est le départ
      for (const f of c.figures) {
        expect(f.from, c.spec).toBeGreaterThanOrEqual(end);
        expect(f.to).toBeGreaterThan(f.from);
        end = f.to;
      }
      expect(end).toBeLessThanOrEqual(c.track.blocks.length - 1);
    }
  });

  it("contient au moins deux techniques (lot 49, v18 : la vedette du thème tient lieu de l'une), une portion rapide, le passage signature du thème et un dénivelé d'au moins 12 m", () => {
    for (const day of DAYS) {
      const c = circuit(day);
      const figs = c.figures.map((f) => figureByName(f.name)!);
      const theme = themeOfVersion(THEMES[c.theme], generatorVersionOf(day));
      // Lot 57b (v23) : la vedette de la tentative retenue (après 120 tentatives, une vedette d'avant la grammaire).
      const vedette = generatorVersionOf(day) >= 18 ? vedetteDeLaTentative(theme, themeOccurrence(day, c.theme), c.attempt, generatorVersionOf(day)) : null;
      if (vedette) expect(figs.map((f) => f.name), c.date).toContain(vedette);
      expect(figs.filter((f) => f.category === "technique").length + (vedette && figureByName(vedette)!.category !== "technique" ? 1 : 0), `${c.date} : ${figs.map((f) => f.name).join(" ")}`).toBeGreaterThanOrEqual(2);
      expect(figs.some(isFast), c.date).toBe(true);
      expect(c.figures.map((f) => f.name), c.date).toContain(SIGNATURE_FIGURE[THEMES[c.theme].signature]);
      expect(reliefOf(c.spec.split(" ")), c.date).toBeGreaterThanOrEqual(MIN_RELIEF);
    }
  });

  it("ne met un saut ni en première ni en dernière figure (lot 49, v18 : un saut en tête part de deux droites de plus, un saut en dernière figure garde sa réception)", () => {
    for (const day of DAYS) {
      const c = circuit(day);
      const figs = c.figures.map((f) => figureByName(f.name)!);
      if (generatorVersionOf(day) < 18) {
        expect(figs[0]!.jump, c.date).toBeFalsy();
        expect(figs[figs.length - 1]!.jump, c.date).toBeFalsy();
        continue;
      }
      const kinds = c.track.blocks.map((b) => b.kind);
      // En tête : le départ puis les deux droites d'élan ajoutées, avant la figure (et sa propre approche).
      if (figs[0]!.jump) expect(kinds.slice(0, 3), c.date).toEqual(["straight", "straight", "straight"]);
      // En queue : au moins trois blocs de réception (droites, pentes) entre le dernier vide et l'arrivée.
      if (figs[figs.length - 1]!.jump) expect(kinds.length - 1 - kinds.lastIndexOf("gap"), c.date).toBeGreaterThanOrEqual(4);
    }
  });

  it("tient les règles de virages serrés (au plus 2, jamais deux de suite, jamais sur la route large) et de lignes droites", () => {
    for (const day of DAYS) {
      const { track, spec, theme } = circuit(day);
      let run = 0;
      let tight = 0;
      for (const b of track.blocks) {
        const isTight = isCurve(b.kind) && !isWide(b.kind);
        if (isTight) {
          tight++;
          run++;
          expect(b.w0, spec).toBeLessThan(26);
        } else run = 0;
        expect(run, spec).toBeLessThanOrEqual(1);
      }
      expect(tight, spec).toBeLessThanOrEqual(theme === "ville" || theme === "canyon" ? 4 : 2); // Ville : angles droits (lot 22) ; Canyon : jusqu'à quatre virages serrés (lot V2, v21 : `maxTight` de sa fiche)
      // Lot 34 (v16) : les droites de freinage ajoutées derrière une portion rapide s'ajoutent au plafond.
      expect(longestPlainStraight(spec.split(" ")), spec).toBeLessThanOrEqual(MAX_PLAIN_STRAIGHT + (generatorVersionOf(day) >= 16 ? MAX_BRAKING_ADD : 0));
    }
  });

  it("utilise au moins vingt figures différentes sur soixante jours", () => {
    const used = new Set(DAYS.flatMap((d) => circuit(d).figures.map((f) => f.name)));
    expect(used.size).toBeGreaterThanOrEqual(20);
  });

  it("change de figures d'un jour à l'autre : deux jours consécutifs en ont en moyenne deux au plus en commun", () => {
    const common: number[] = [];
    for (let i = 1; i < DAYS.length; i++) {
      const a = circuit(DAYS[i - 1]!).figures.map((f) => f.name);
      common.push(circuit(DAYS[i]!).figures.filter((f) => a.includes(f.name)).length);
    }
    const mean = common.reduce((x, y) => x + y, 0) / common.length;
    expect(mean).toBeLessThanOrEqual(2);
    expect(Math.max(...common)).toBeLessThanOrEqual(4);
  });

  it("estime la durée du circuit à quelques secondes près (de quoi refuser un circuit trop long sans faire rouler le pilote)", () => {
    const off = DAYS.map((d) => Math.abs(0.95 * estimateSeconds(circuit(d).spec.split(" ")) - circuit(d).authorMs / 1000));
    expect(off.filter((x) => x < 4).length / off.length).toBeGreaterThan(0.85);
  });
});

describe("rotation par jour (sans générer les jours précédents)", () => {
  it("laisse chaque jour un tiers des figures au repos, et chaque figure revient en service dès le lendemain", () => {
    for (const day of [JOUR_TEST, JOUR_TEST + 1, JOUR_TEST + 1000]) {
      const rested = FIGURE_NAMES.filter((n) => isRested(n, day));
      expect(rested.length).toBeGreaterThan(FIGURE_NAMES.length / 6);
      expect(rested.length).toBeLessThan(FIGURE_NAMES.length / 2);
    }
    for (const n of FIGURE_NAMES) {
      const week = [0, 1, 2, 3, 4, 5].map((k) => isRested(n, JOUR_TEST + k));
      expect(week.filter(Boolean).length, n).toBe(2); // une fois sur trois
      for (let k = 1; k < week.length; k++) expect(week[k] && week[k - 1], `${n} deux jours de suite au repos`).toBe(false);
    }
  });

  it("ne dépend que de la date : même résultat quel que soit l'ordre des appels", () => {
    // La première tentative d'un jour peut échouer (construction coincée) : on compare la première qui aboutit.
    const first = (day: number) => {
      for (let attempt = 0; attempt < 10; attempt++) {
        const c = composeFigures(day, attempt);
        if (c) return c;
      }
      throw new Error(`aucune composition le jour ${day}`);
    };
    const a = first(JOUR_TEST + 40);
    first(JOUR_TEST + 3);
    first(JOUR_TEST + 41);
    const b = first(JOUR_TEST + 40);
    expect(b.spec).toBe(a.spec);
  });

  it("respecte le repos : une figure au repos ne sert que si elle est la signature ou une figure obligatoire du thème (lot 21)", () => {
    for (const day of DAYS) {
      const c = composeFigures(day, 0);
      if (!c) continue;
      const v18 = generatorVersionOf(day) >= 18;
      const theme = themeOfVersion(themeForDay(day), generatorVersionOf(day));
      // Lot 49 (v18) : le repos suit le numéro d'apparition du thème (k + ⌊k / n⌋), la vedette n'est jamais au repos, et une figure de freinage franc ou de
      // portion rapide peut l'être si aucune autre ne convient (sans super turbo, un thème n'en a que trois ou quatre).
      const k = themeOccurrence(day, theme.name);
      const restDay = v18 ? k + Math.floor(k / (theme.figures.vedettes?.length ?? 3)) : day;
      // Lot 58 (v22) : la famille de blocs nouveaux exigée du thème (`blocs`) n'est jamais au repos non plus.
      const exempt = [SIGNATURE_FIGURE[theme.signature], ...(theme.figures.require ?? []), ...(v18 ? [...(theme.figures.requireAlso ?? []), vedetteOf(theme, k)] : []), ...(theme.figures.blocs ?? []), ...(theme.figures.sauts ?? []), ...(theme.figures.transitions ?? [])]; // lot 57b : les sauts et les transitions de la grammaire non plus (à leur tour)
      for (const f of c.figures) {
        const fig = figureByName(f.name)!;
        if (isRested(f.name, restDay) && !(v18 && (fig.braking || fig.category === "rapide" || fig.turbo))) expect(exempt, `jour ${day} : ${f.name}`).toContain(f.name);
      }
    }
  });
});

describe("thèmes : figures favorites et interdites", () => {
  // La règle du lot 20 (favorites de `THEMES` ×4) se juge sur un générateur qui la suit seule : le plus ancien que le code garde (v15, `OLDEST_GENERATOR`). Depuis la v18
  // `themeOfVersion` ajoute d'autres favorites, et depuis la v21 les fiches de biomes règlent les poids (`variete.test.ts`, `identite-*.test.ts`) ; sans version imposée,
  // les jours de l'échantillon prenaient celle du registre, qui change à chaque mise en production (02/11/2026 : Stade passait sous le seuil, 0,139 contre 0,140).
  const samples = (name: (typeof THEME_NAMES)[number]) => {
    const out: string[][] = [];
    for (let d = 0; d < 80; d++) {
      const c = composeFigures(JOUR_TEST + d, 0, THEMES[name], 0, OLDEST_GENERATOR);
      if (c) out.push(c.figures.map((f) => f.name));
    }
    return out;
  };

  for (const name of THEME_NAMES) {
    it(`${name} n'emploie jamais une figure interdite`, () => {
      const all = samples(name).flat();
      expect(all.length).toBeGreaterThan(200);
      for (const banned of THEMES[name].figures.ban) expect(all, `${name} : ${banned}`).not.toContain(banned);
    });

    it(`${name} tire ses figures favorites nettement plus souvent que les autres`, () => {
      const circuits = samples(name);
      const count = (n: string) => circuits.filter((c) => c.includes(n)).length / circuits.length;
      const theme = THEMES[name];
      const sig = SIGNATURE_FIGURE[theme.signature];
      const banned = new Set(theme.figures.ban);
      // Lot V2 (v21) : une figure qui fait toujours le motif « boost → longue ligne droite → virage serré » (`toujoursMotif`) ne sort qu'un jour rapide : elle n'est pas comptée.
      const favorites = theme.figures.favor.filter((n) => n !== sig && !toujoursMotif(figureByName(n)!));
      const others = FIGURE_NAMES.filter((n) => n !== sig && !banned.has(n) && !theme.figures.favor.includes(n) && !(figureByName(n)!.only && !figureByName(n)!.only!.includes(name)) && !toujoursMotif(figureByName(n)!));
      const mean = (xs: string[]) => xs.reduce((s, n) => s + count(n), 0) / xs.length;
      expect(mean(favorites), name).toBeGreaterThan(mean(others) * 1.3);
    });
  }

  it("la signature d'un thème est dans chacun de ses circuits (comme au lot 8)", () => {
    for (const name of THEME_NAMES) for (const names of samples(name).slice(0, 20)) expect(names).toContain(SIGNATURE_FIGURE[THEMES[name].signature]);
  });
});
