import "./legacy";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseDay } from "@cdj/core";
import { describe, expect, it } from "vitest";
import { ALT_KEPT_VERSION, CANNON_GENERATOR, CANNON_VERSION, DESERT_GENERATOR, DESERT_VERSION, GRAVITY_GENERATOR, GRAVITY_VERSION, HAZARD_VERSION, HAZARD_GENERATOR, LAYOUT_VERSION, MOBILE_GENERATOR, MOBILE_VERSION, CHECKPOINT_ZONE_GENERATOR, CHECKPOINT_ZONE_VERSION, calendrierDuCodePartout, generatorOfSim, LAME_GENERATOR, MIN_HOLD_VERSION, THEME_BAG_GENERATOR, BRIDGE_GENERATOR, BRIDGE_VERSION, JUMP_GENERATOR_VERSION, RESTART_GENERATOR, RESTART_VERSION, LASER_GENERATOR, MUSHROOM_GENERATOR, LASER_VERSION, MUSHROOM_VERSION, PLATFORM_GENERATOR, PLATFORM_VERSION, PRESS_GENERATOR, PRESS_VERSION, SECTION_CLOCK_GENERATOR, SECTION_CLOCK_VERSION, SINGLE_CLOCK_GENERATOR, SINGLE_CLOCK_VERSION, STALACTITE_GENERATOR, STALACTITE_VERSION, dailyLevel } from "../src/index";

// Référence du générateur (lot 5) : pour des dates fixes, l'empreinte du niveau du jour, ses morceaux et variantes, le temps de l'auteur et
// les médailles, figés dans `fixtures/daily-golden.json`. Tout changement qui modifie le niveau d'une date (règles, seuils, catalogue,
// solutions, assemblage) fait échouer ce test : comprendre pourquoi, incrémenter `JUMP_GENERATOR_VERSION`, puis régénérer
//   UPDATE_GOLDEN=1 npx vitest run packages/jump-sim/test/golden-daily.test.ts
// et relancer `npm run measure:jump -w @cdj/jump-sim`.
// Lot 15 : deux références. `daily-golden-v4.json` : le générateur en vigueur (g10, niveaux à une seule horloge, sim v4) ; `daily-golden.json` :
// **la référence v3, intacte** (g9, écrite au lot 13) — `dailyLevel(jour, thème, 3)` doit encore la rendre au bit près ; elle ne se régénère
// jamais (`UPDATE_GOLDEN=1` n'écrit que la v4).
// Lot 20 : trois références. `daily-golden-v4.json` : **la référence v4, intacte** (g14, écrite au lot 19) — `dailyLevel(jour, thème, 4)` doit encore la rendre au
// bit près (le catalogue sans les morceaux à plateformes, la même règle de variété) ; `daily-golden-v5.json` : le générateur en vigueur (g15, sim v5), la
// seule que `UPDATE_GOLDEN=1` écrive.
// Lot 22 : quatre références. Les v3, v4 et **v5 (g15, écrite au lot 20)** sont intactes ; `daily-golden-v6.json` est le générateur en vigueur (g16, sim v6, presses).
// Lot 30 : onze références. Les v3 à v11 et **v12 (g23, écrite au lot V1)** sont intactes ; `daily-golden-v13.json` est le générateur en vigueur (g25 depuis le lot 31, sim v13, maintien minimal du saut ; g24 jusqu’au lot 30).
// Lot 28 : dix références. Les v3 à v10 et **v11 (g21, écrite au lot 27)** sont intactes ; `daily-golden-v12.json` est le générateur en vigueur (g22, sim v12, alternés qui gardent leur état à la reprise).
// Lot 27 : neuf références. Les v3 à v9 et **v10 (g20, écrite au lot 26)** sont intactes ; `daily-golden-v11.json` est le générateur en vigueur (g21, sim v11, nouvel essai à zéro, forêt à vent continu).
// Lot 26 : huit références. Les v3 à v8 et **v9 (g19, écrite au lot 25)** sont intactes ; `daily-golden-v10.json` est le générateur en vigueur (g20, sim v10, ponts à interrupteur, équilibre des mécaniques).
// Lot 25 : sept références. Les v3 à v7 et **v8 (g18, écrite au lot 24)** sont intactes ; `daily-golden-v9.json` est le générateur en vigueur (g19, sim v9, lasers, W = 4).
// Lot 24 : six références. Les v3 à v6 et **v7 (g17, écrite au lot 23)** sont intactes ; `daily-golden-v8.json` est le générateur en vigueur (g18, sim v8, stalactites).
// Lot 23 : cinq références. Les v3, v4, v5 et **v6 (g16, écrite au lot 22)** sont intactes ; `daily-golden-v7.json` est le générateur en vigueur (g17, sim v7, champignons).

const FILE_V3 = join(import.meta.dirname, "fixtures/daily-golden.json");
const FILE_V4 = join(import.meta.dirname, "fixtures/daily-golden-v4.json");
const FILE_V5 = join(import.meta.dirname, "fixtures/daily-golden-v5.json");
const FILE_V6 = join(import.meta.dirname, "fixtures/daily-golden-v6.json");
const FILE_V7 = join(import.meta.dirname, "fixtures/daily-golden-v7.json");
const FILE_V8 = join(import.meta.dirname, "fixtures/daily-golden-v8.json");
const FILE_V9 = join(import.meta.dirname, "fixtures/daily-golden-v9.json");
const FILE_V10 = join(import.meta.dirname, "fixtures/daily-golden-v10.json");
const FILE_V11 = join(import.meta.dirname, "fixtures/daily-golden-v11.json");
const FILE_V12 = join(import.meta.dirname, "fixtures/daily-golden-v12.json");
const FILE_V13 = join(import.meta.dirname, "fixtures/daily-golden-v13.json");
const FILE_V14 = join(import.meta.dirname, "fixtures/daily-golden-v14.json");
const FILE_V15 = join(import.meta.dirname, "fixtures/daily-golden-v15.json");
const FILE_V16 = join(import.meta.dirname, "fixtures/daily-golden-v16.json");
const FILE_V18 = join(import.meta.dirname, "fixtures/daily-golden-v18.json");
const FILE_V19 = join(import.meta.dirname, "fixtures/daily-golden-v19.json");
const FILE_V20 = join(import.meta.dirname, "fixtures/daily-golden-v20.json");
const FILE = join(import.meta.dirname, "fixtures/daily-golden-v21.json");
/** Le premier jour, un jour ordinaire, un changement d'heure, un jour de fête, l'année suivante. */
const DATES = ["2026-10-16", "2026-10-25", "2026-11-03", "2026-12-25", "2027-03-28", "2027-06-21"];

interface GoldenDay {
  id: string;
  number: number;
  hash: string;
  width: number;
  height: number;
  pieces: string[];
  authorTicks: number;
  medals: { author: number; gold: number; silver: number; bronze: number };
  exigence: { sum: number; rate: number; thirds: readonly number[] };
  chosen: number;
  code: string;
}

interface Golden {
  jumpSimVersion: number;
  jumpGeneratorVersion: number;
  days: Record<string, GoldenDay>;
}

function snapshot(date: string, simVersion = LAYOUT_VERSION): GoldenDay {
  // Lot JC1 : depuis la bascule vers g27, un jour d'avant elle ne se génère plus avec g27 (il vient de son fichier figé) : la référence rend le générateur de sa version à toutes ses dates.
  calendrierDuCodePartout(generatorOfSim(simVersion));
  const L = dailyLevel(parseDay(date)!, null, simVersion);
  return {
    id: L.id,
    number: L.number,
    hash: L.hash,
    width: L.level.width,
    height: L.level.height,
    pieces: L.pieces.map((p) => `${p.id}:${p.variant}`),
    authorTicks: L.authorTicks,
    medals: { ...L.medals },
    exigence: { ...L.exigence, thirds: [...L.exigence.thirds] },
    chosen: L.chosen,
    code: L.code,
  };
}

if (process.env.UPDATE_GOLDEN) {
  const golden: Golden = { jumpSimVersion: LAYOUT_VERSION, jumpGeneratorVersion: JUMP_GENERATOR_VERSION, days: Object.fromEntries(DATES.map((d) => [d, snapshot(d)])) };
  writeFileSync(FILE, JSON.stringify(golden, null, 2) + "\n");
}

const golden = JSON.parse(readFileSync(FILE, "utf8")) as Golden;
const goldenV20 = JSON.parse(readFileSync(FILE_V20, "utf8")) as Golden;
const goldenV19 = JSON.parse(readFileSync(FILE_V19, "utf8")) as Golden;
const goldenV18 = JSON.parse(readFileSync(FILE_V18, "utf8")) as Golden;
const goldenV16 = JSON.parse(readFileSync(FILE_V16, "utf8")) as Golden;
const goldenV15 = JSON.parse(readFileSync(FILE_V15, "utf8")) as Golden;
const goldenV14 = JSON.parse(readFileSync(FILE_V14, "utf8")) as Golden;
const goldenV13 = JSON.parse(readFileSync(FILE_V13, "utf8")) as Golden;
const goldenV12 = JSON.parse(readFileSync(FILE_V12, "utf8")) as Golden;
const goldenV11 = JSON.parse(readFileSync(FILE_V11, "utf8")) as Golden;
const goldenV10 = JSON.parse(readFileSync(FILE_V10, "utf8")) as Golden;
const goldenV9 = JSON.parse(readFileSync(FILE_V9, "utf8")) as Golden;
const goldenV8 = JSON.parse(readFileSync(FILE_V8, "utf8")) as Golden;
const goldenV7 = JSON.parse(readFileSync(FILE_V7, "utf8")) as Golden;
const goldenV6 = JSON.parse(readFileSync(FILE_V6, "utf8")) as Golden;
const goldenV5 = JSON.parse(readFileSync(FILE_V5, "utf8")) as Golden;
const goldenV4 = JSON.parse(readFileSync(FILE_V4, "utf8")) as Golden;
const goldenV3 = JSON.parse(readFileSync(FILE_V3, "utf8")) as Golden;

describe("référence du générateur (niveau du jour)", () => {
  it("versions de la référence", () => {
    expect(golden.jumpGeneratorVersion, "JUMP_GENERATOR_VERSION a changé : régénérer la référence (UPDATE_GOLDEN=1)").toBe(JUMP_GENERATOR_VERSION);
    expect(golden.jumpSimVersion, "la version des niveaux du jour a changé : JUMP_GENERATOR_VERSION +1 puis UPDATE_GOLDEN=1").toBe(LAYOUT_VERSION);
    expect(Object.keys(golden.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : même niveau, mêmes morceaux, même temps de l'auteur`, () => {
      const ref = golden.days[date]!;
      expect(snapshot(date), "le niveau de cette date a changé : JUMP_GENERATOR_VERSION +1 puis UPDATE_GOLDEN=1").toEqual(ref);
    });
  }
});

describe("lot JM4 : la référence v20 du générateur est intacte (g31 ; sans mécanique du jour ni formes)", () => {
  it("versions de la référence v20", () => {
    expect(goldenV20.jumpGeneratorVersion).toBe(HAZARD_GENERATOR);
    expect(goldenV20.jumpSimVersion).toBe(HAZARD_VERSION);
    expect(Object.keys(goldenV20.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 20) rend le niveau g31 au bit près`, () => {
      expect(snapshot(date, HAZARD_VERSION)).toEqual(goldenV20.days[date]!);
    });
  }
});

describe("lot JM3 : la référence v19 du générateur est intacte (g30 ; sans ennemis ni dangers nouveaux)", () => {
  it("versions de la référence v19", () => {
    expect(goldenV19.jumpGeneratorVersion).toBe(GRAVITY_GENERATOR);
    expect(goldenV19.jumpSimVersion).toBe(GRAVITY_VERSION);
    expect(Object.keys(goldenV19.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 19) rend le niveau g30 au bit près`, () => {
      expect(snapshot(date, GRAVITY_VERSION)).toEqual(goldenV19.days[date]!);
    });
  }
});

describe("lot JM2 : la référence v18 du générateur est intacte (g29, plateformes mobiles ; sans portiques de gravité ni murs accrocheurs)", () => {
  it("versions de la référence v18", () => {
    expect(goldenV18.jumpGeneratorVersion).toBe(MOBILE_GENERATOR);
    expect(goldenV18.jumpSimVersion).toBe(MOBILE_VERSION);
    expect(Object.keys(goldenV18.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 18) rend le niveau g29 au bit près`, () => {
      expect(snapshot(date, MOBILE_VERSION)).toEqual(goldenV18.days[date]!);
    });
  }
});

describe("lot JM1 : la référence v16 du générateur est intacte (g28, le Désert ; sans plateformes mobiles)", () => {
  it("versions de la référence v16", () => {
    expect(goldenV16.jumpGeneratorVersion).toBe(DESERT_GENERATOR);
    expect(goldenV16.jumpSimVersion).toBe(DESERT_VERSION);
    expect(Object.keys(goldenV16.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 16) rend le niveau g28 au bit près`, () => {
      expect(snapshot(date, DESERT_VERSION)).toEqual(goldenV16.days[date]!);
    });
  }
});

describe("lot JC2 : la référence v15 du générateur est intacte (g27, canons et patrouilleurs ; sans Désert)", () => {
  it("versions de la référence v15", () => {
    expect(goldenV15.jumpGeneratorVersion).toBe(CANNON_GENERATOR);
    expect(goldenV15.jumpSimVersion).toBe(CANNON_VERSION);
    expect(Object.keys(goldenV15.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 15) rend le niveau g27 au bit près`, () => {
      expect(snapshot(date, CANNON_VERSION)).toEqual(goldenV15.days[date]!);
    });
  }
});

describe("lot JC1 : la référence v14 du générateur est intacte (g26, un point de passage ne se valide que sur son palier ; sans canons ni patrouilleurs)", () => {
  it("versions de la référence v14", () => {
    expect(goldenV14.jumpGeneratorVersion).toBe(CHECKPOINT_ZONE_GENERATOR);
    expect(goldenV14.jumpSimVersion).toBe(CHECKPOINT_ZONE_VERSION);
    expect(Object.keys(goldenV14.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 14) rend le niveau g26 au bit près`, () => {
      expect(snapshot(date, CHECKPOINT_ZONE_VERSION)).toEqual(goldenV14.days[date]!);
    });
  }
});

describe("lot 32 : la référence v13 du générateur est intacte (g25, place autour de la lame ; un point de passage se prend en franchissant sa colonne, à toute hauteur)", () => {
  it("versions de la référence v13", () => {
    expect(goldenV13.jumpGeneratorVersion).toBe(LAME_GENERATOR);
    expect(goldenV13.jumpSimVersion).toBe(MIN_HOLD_VERSION);
    expect(Object.keys(goldenV13.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 13) rend le niveau g25 au bit près`, () => {
      expect(snapshot(date, MIN_HOLD_VERSION)).toEqual(goldenV13.days[date]!);
    });
  }
});

describe("lot 30 : la référence v12 du générateur est intacte (g23, sac de thèmes, alternés qui gardent leur état à la reprise ; avant le maintien minimal du saut)", () => {
  it("versions de la référence v12", () => {
    expect(goldenV12.jumpGeneratorVersion).toBe(THEME_BAG_GENERATOR);
    expect(goldenV12.jumpSimVersion).toBe(ALT_KEPT_VERSION);
    expect(Object.keys(goldenV12.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 12) rend le niveau g23 au bit près`, () => {
      expect(snapshot(date, ALT_KEPT_VERSION)).toEqual(goldenV12.days[date]!);
    });
  }
});

describe("lot 28 : la référence v11 du générateur est intacte (g21, nouvel essai à zéro, forêt à vent continu ; les alternés repartent de A à la reprise)", () => {
  it("versions de la référence v11", () => {
    expect(goldenV11.jumpGeneratorVersion).toBe(RESTART_GENERATOR);
    expect(goldenV11.jumpSimVersion).toBe(RESTART_VERSION);
    expect(Object.keys(goldenV11.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 11) rend le niveau g21 au bit près`, () => {
      expect(snapshot(date, RESTART_VERSION)).toEqual(goldenV11.days[date]!);
    });
  }
});

describe("lot 27 : la référence v10 du générateur est intacte (g20, ponts, mort avant le premier point = reprise au départ, forêt à rafales)", () => {
  it("versions de la référence v10", () => {
    expect(goldenV10.jumpGeneratorVersion).toBe(BRIDGE_GENERATOR);
    expect(goldenV10.jumpSimVersion).toBe(BRIDGE_VERSION);
    expect(Object.keys(goldenV10.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 10) rend le niveau g20 au bit près`, () => {
      expect(snapshot(date, BRIDGE_VERSION)).toEqual(goldenV10.days[date]!);
    });
  }
});

describe("lot 26 : la référence v9 du générateur est intacte (g19, lasers, sans ponts ni équilibre des mécaniques)", () => {
  it("versions de la référence v9", () => {
    expect(goldenV9.jumpGeneratorVersion).toBe(LASER_GENERATOR);
    expect(goldenV9.jumpSimVersion).toBe(LASER_VERSION);
    expect(Object.keys(goldenV9.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 9) rend le niveau g19 au bit près`, () => {
      expect(snapshot(date, LASER_VERSION)).toEqual(goldenV9.days[date]!);
    });
  }
});

describe("lot 25 : la référence v8 du générateur est intacte (g18, stalactites, sans lasers, W = 3)", () => {
  it("versions de la référence v8", () => {
    expect(goldenV8.jumpGeneratorVersion).toBe(STALACTITE_GENERATOR);
    expect(goldenV8.jumpSimVersion).toBe(STALACTITE_VERSION);
    expect(Object.keys(goldenV8.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 8) rend le niveau g18 au bit près`, () => {
      expect(snapshot(date, STALACTITE_VERSION)).toEqual(goldenV8.days[date]!);
    });
  }
});

describe("lot 24 : la référence v7 du générateur est intacte (g17, champignons, sans stalactites)", () => {
  it("versions de la référence v7", () => {
    expect(goldenV7.jumpGeneratorVersion).toBe(MUSHROOM_GENERATOR);
    expect(goldenV7.jumpSimVersion).toBe(MUSHROOM_VERSION);
    expect(Object.keys(goldenV7.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 7) rend le niveau g17 au bit près`, () => {
      expect(snapshot(date, MUSHROOM_VERSION)).toEqual(goldenV7.days[date]!);
    });
  }
});

describe("lot 23 : la référence v6 du générateur est intacte (g16, presses, sans champignons)", () => {
  it("versions de la référence v6", () => {
    expect(goldenV6.jumpGeneratorVersion).toBe(PRESS_GENERATOR);
    expect(goldenV6.jumpSimVersion).toBe(PRESS_VERSION);
    expect(Object.keys(goldenV6.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 6) rend le niveau g16 au bit près`, () => {
      expect(snapshot(date, PRESS_VERSION)).toEqual(goldenV6.days[date]!);
    });
  }
});

describe("lot 22 : la référence v5 du générateur est intacte (g15, plateformes mobiles, sans presses)", () => {
  it("versions de la référence v5", () => {
    expect(goldenV5.jumpGeneratorVersion).toBe(PLATFORM_GENERATOR);
    expect(goldenV5.jumpSimVersion).toBe(PLATFORM_VERSION);
    expect(Object.keys(goldenV5.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 5) rend le niveau g15 au bit près`, () => {
      expect(snapshot(date, PLATFORM_VERSION)).toEqual(goldenV5.days[date]!);
    });
  }
});

describe("lot 20 : la référence v4 du générateur est intacte (g14, une seule horloge, sans plateformes)", () => {
  it("versions de la référence v4", () => {
    expect(goldenV4.jumpGeneratorVersion).toBe(SINGLE_CLOCK_GENERATOR);
    expect(goldenV4.jumpSimVersion).toBe(SINGLE_CLOCK_VERSION);
    expect(Object.keys(goldenV4.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 4) rend le niveau g14 au bit près`, () => {
      expect(snapshot(date, SINGLE_CLOCK_VERSION)).toEqual(goldenV4.days[date]!);
    });
  }
});

describe("lot 15 : la référence v3 du générateur est intacte (g9, une horloge par section)", () => {
  it("versions de la référence v3", () => {
    expect(goldenV3.jumpGeneratorVersion).toBe(SECTION_CLOCK_GENERATOR);
    expect(goldenV3.jumpSimVersion).toBe(SECTION_CLOCK_VERSION);
    expect(Object.keys(goldenV3.days)).toEqual(DATES);
  });

  for (const date of DATES) {
    it(`${date} : dailyLevel(jour, thème, 3) rend le niveau g9 au bit près`, () => {
      expect(snapshot(date, SECTION_CLOCK_VERSION)).toEqual(goldenV3.days[date]!);
    });
  }

  it("le niveau v4 d'une date est le niveau v3 mis à l'heure : mêmes morceaux, même preuve, même temps de l'auteur (sauf variante refusée)", () => {
    for (const date of DATES) {
      const v3 = goldenV3.days[date]!;
      const v4 = goldenV4.days[date]!;
      if (v4.pieces.join() !== v3.pieces.join()) continue;
      expect(v4.authorTicks, date).toBe(v3.authorTicks);
      expect(v4.width, date).toBe(v3.width);
    }
  });
});
