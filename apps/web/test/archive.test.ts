import { describe, expect, it } from "vitest";
import { GENERATOR_BEFORE_34 as G15, GENERATOR_BEFORE_48 as G16, GENERATOR_VERSION as G, PREMIER_JOUR, SIM_VERSION, formatDay, generatorVersionOf, parseDay, resumeRegistreTrack } from "@cdj/sim";
import { premierJourDuJour } from "@cdj/core/lancement";
import { PREMIER_JOUR_ARCHIVES } from "../src/lancement";
import { RANDOM_SPAN, archiveDays, archiveHref, nextTheme, randomSeedHref, themeHref } from "../src/archive";
import { listDayBests, type DayBest } from "../src/records";

describe("archiveDays", () => {
  it("liste les jours d'aujourd'hui au lancement, du plus récent au plus ancien", () => {
    const days = archiveDays(PREMIER_JOUR + 3, new Map(), 120, PREMIER_JOUR);
    expect(days.map((d) => d.date)).toEqual([formatDay(PREMIER_JOUR + 3), formatDay(PREMIER_JOUR + 2), formatDay(PREMIER_JOUR + 1), formatDay(PREMIER_JOUR)]);
    expect(days.map((d) => d.number)).toEqual([4, 3, 2, 1]);
    expect(days.map((d) => d.isToday)).toEqual([true, false, false, false]);
    expect(days.every((d) => d.theme.length > 0)).toBe(true);
  });

  it("le jour du lancement n'a qu'une ligne ; avant le lancement, aucune", () => {
    expect(archiveDays(PREMIER_JOUR, new Map(), 120, PREMIER_JOUR)).toHaveLength(1);
    expect(archiveDays(PREMIER_JOUR - 1, new Map(), 120, PREMIER_JOUR)).toHaveLength(0);
  });

  // Lot R8 : les archives commencent à la journée n° 1 de Du Jour (le lancement public), pas au circuit n° 1 de Track.
  it("lot R8 : les archives s'arrêtent à la journée n° 1 du lancement ; avant elle, la liste est vide", () => {
    const lancement = premierJourDuJour();
    expect(PREMIER_JOUR_ARCHIVES).toBe(Math.max(PREMIER_JOUR, lancement));
    expect(lancement).toBeGreaterThan(PREMIER_JOUR); // le lancement est après le circuit n° 1 de Track
    const jours = archiveDays(lancement + 2, new Map());
    expect(jours.map((d) => d.date)).toEqual([formatDay(lancement + 2), formatDay(lancement + 1), formatDay(lancement)]);
    expect(archiveDays(lancement - 1, new Map())).toEqual([]); // avant le lancement : rien (les circuits d'avant ne sont plus proposés)
    expect(archiveDays(lancement + 400, new Map())).toHaveLength(120);
  });

  it("plafonne la liste", () => {
    expect(archiveDays(PREMIER_JOUR + 500, new Map(), 30, PREMIER_JOUR)).toHaveLength(30);
  });

  it("rattache à chaque jour son meilleur temps local", () => {
    const best: DayBest = { date: formatDay(PREMIER_JOUR + 1), ms: 41000, medal: "gold" };
    const days = archiveDays(PREMIER_JOUR + 2, new Map([[best.date, best]]), 120, PREMIER_JOUR);
    expect(days.find((d) => d.date === best.date)!.best).toEqual(best);
    expect(days.find((d) => d.isToday)!.best).toBeNull();
  });
});

describe("archiveHref", () => {
  it("met la date dans seed et garde les réglages de test", () => {
    expect(archiveHref("?debug&api=http%3A%2F%2Fx", "2026-10-04", false)).toBe("?debug=&api=http%3A%2F%2Fx&seed=2026-10-04");
    expect(archiveHref("?seed=2026-10-01", "2026-10-04", false)).toBe("?seed=2026-10-04");
  });

  it("aujourd'hui : pas de seed, et l'adresse nue s'il ne reste rien", () => {
    expect(archiveHref("?seed=2026-10-01", "2026-10-06", true)).toBe("./");
    expect(archiveHref("?seed=2026-10-01&debug", "2026-10-06", true)).toBe("?debug=");
  });
});

describe("circuits d'essai", () => {
  it("au hasard : une date valide entre le lancement et la borne, réglages conservés", () => {
    expect(randomSeedHref("?debug", () => 0)).toBe(`?debug=&seed=${formatDay(PREMIER_JOUR)}`);
    expect(randomSeedHref("?theme=nuit&seed=2026-10-07", () => 0.9999)).toBe(`?theme=nuit&seed=${formatDay(PREMIER_JOUR + RANDOM_SPAN - 1)}`);
  });
  it("thème : posé, retiré, adresse nue", () => {
    expect(themeHref("?seed=2026-10-07", "nuit")).toBe("?seed=2026-10-07&theme=nuit");
    expect(themeHref("?seed=2026-10-07&theme=nuit", "rallye")).toBe("?seed=2026-10-07&theme=rallye");
    expect(themeHref("?theme=nuit", null)).toBe("./");
  });
  it("thème suivant : fait le tour puis revient au thème du jour", () => {
    const seen: (string | null)[] = [];
    let t: string | null = null;
    for (let i = 0; i < 11; i++) {
      t = nextTheme(t);
      seen.push(t);
    }
    expect(seen).toEqual(["stade", "rallye", "banquise", "nuit", "campagne", "canyon", "col", "ville", "volcan", "lagon", null]);
  });
});

describe("listDayBests", () => {
  const store = (entries: Record<string, string>) => ({
    length: Object.keys(entries).length,
    key: (i: number) => Object.keys(entries)[i] ?? null,
    getItem: (k: string) => entries[k] ?? null,
  });

  it("une entrée illisible, même au milieu, ne masque pas les autres", () => {
    const m = listDayBests(
      store({
        [`cdj:best:jour-2026-10-05-g${G15}`]: JSON.stringify({ ms: 50000, splits: [], simVersion: SIM_VERSION }),
        [`cdj:best:jour-2026-10-06-g${G15}`]: "pas du json",
        [`cdj:best:jour-2026-10-07-g${G15}`]: JSON.stringify({ ms: 39000, splits: [], simVersion: SIM_VERSION }),
      }),
    );
    expect([...m.keys()].sort()).toEqual(["2026-10-05", "2026-10-07"]);
  });

  it("retrouve les records des circuits du jour, et seulement ceux du générateur de leur jour et de la simulation actuelle", () => {
    // Lot R11 : chaque mise en production allonge le registre (jours-track.json) ; le test ne suppose donc rien de la version d'un jour récent : il la lit dans le registre
    // (`generatorVersionOf`) pour un jour protégé, et prend pour « jours que le registre ne nomme pas » des jours qui suivent son dernier jour (`jusqua`).
    const apresLeRegistre = (n: number) => formatDay(parseDay(resumeRegistreTrack().jusqua)! + n);
    const [libre1, libre2] = [apresLeRegistre(3), apresLeRegistre(4)];
    const g31 = generatorVersionOf(parseDay("2026-10-31")!);
    expect(generatorVersionOf(parseDay("2026-10-30")!), "un jour du registre garde sa version, jamais la v15").not.toBe(G15);
    const m = listDayBests(
      store({
        [`cdj:best:jour-2026-10-06-g${G15}`]: JSON.stringify({ ms: 40123, splits: [], medal: "silver", simVersion: SIM_VERSION }),
        [`cdj:best:jour-2026-10-07-g${G15}`]: JSON.stringify({ ms: 39000, splits: [], simVersion: SIM_VERSION }),
        [`cdj:best:jour-2026-10-08-g${G15}`]: JSON.stringify({ ms: 30000, splits: [], simVersion: SIM_VERSION - 1 }), // ancienne physique
        "cdj:best:jour-2026-10-08-g99": JSON.stringify({ ms: 1, splits: [], simVersion: SIM_VERSION }), // autre générateur : autre circuit
        // Un jour du registre garde sa version (le 09/10 : la v15 ; la dernière version y serait un autre circuit), le 31/10 la sienne ; un jour que le registre ne nomme pas prend la dernière.
        [`cdj:best:jour-2026-10-09-g${G}`]: JSON.stringify({ ms: 30000, splits: [], simVersion: SIM_VERSION }),
        [`cdj:best:jour-2026-10-30-g${G15}`]: JSON.stringify({ ms: 30000, splits: [], simVersion: SIM_VERSION }),
        [`cdj:best:jour-2026-10-31-g${g31}`]: JSON.stringify({ ms: 30000, splits: [], simVersion: SIM_VERSION }),
        // Hors du registre, la v16 d'avant n'est plus la version du jour : son record n'est pas celui du circuit d'aujourd'hui.
        [`cdj:best:jour-${libre1}-g${G16}`]: JSON.stringify({ ms: 38000, splits: [], simVersion: SIM_VERSION }),
        [`cdj:best:jour-${libre2}-g${G}`]: JSON.stringify({ ms: 37000, splits: [], simVersion: SIM_VERSION }),
        "cdj:best:essai": JSON.stringify({ ms: 35000, splits: [] }), // circuit d'essai : pas une archive
        "cdj:name": "Alice",
      }),
    );
    expect([...m.keys()].sort()).toEqual(["2026-10-06", "2026-10-07", "2026-10-31", libre2]);
    expect(m.get("2026-10-06")).toEqual({ date: "2026-10-06", ms: 40123, medal: "silver" });
    expect(m.get("2026-10-07")!.medal).toBeNull();
  });
});
