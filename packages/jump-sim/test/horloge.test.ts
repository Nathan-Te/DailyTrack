import "./calendrier";
import "./legacy";
import { legacyCatalog } from "../src/legacyRegistry";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatDay, parseDay } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  ATTEMPT_READY,
  ATTEMPT_RUNNING,
  DEFAULT_JUMP_PARAMS,
  JUMP_THEME_NAMES,
  fallbackFor,
  INPUT_RIGHT,
  JUMP_GENERATOR_VERSION,
  LevelError,
  PLATFORM_GENERATOR,
  PLATFORM_VERSION,
  MUSHROOM_GENERATOR,
  MUSHROOM_VERSION,
  BRIDGE_VERSION,
  BRIDGE_GENERATOR,
  RESTART_VERSION,
  RESTART_GENERATOR,
  ALT_KEPT_VERSION,
  MIN_HOLD_VERSION,
  CHECKPOINT_ZONE_VERSION,
  CHECKPOINT_ZONE_GENERATOR,
  CANNON_GENERATOR,
  CANNON_VERSION,
  DESERT_GENERATOR,
  DESERT_VERSION,
  GRAVITY_GENERATOR,
  TILE_GRIP,
  GRAVITY_VERSION,
  HAZARD_GENERATOR,
  HAZARD_VERSION,
  MOBILE_GENERATOR,
  MOBILE_VERSION,
  JUMP_SIM_VERSION,
  calendrierDuCodePartout,
  generatorOfSim,
  LAME_GENERATOR,
  THEME_BAG_GENERATOR,
  INPUT_RESPAWN,
  toRuns,
  LASER_GENERATOR,
  LASER_VERSION,
  STALACTITE_GENERATOR,
  STALACTITE_VERSION,
  PRESS_GENERATOR,
  PRESS_VERSION,
  SINGLE_CLOCK_GENERATOR,
  MODULES,
  PALIER_GUARD,
  PHASE_REFUSED,
  RESPAWN_TICKS,
  SECTION_CLOCK_VERSION,
  SINGLE_CLOCK_VERSION,
  reassemble,
  PALIER_LENGTH,
  buildModule,
  centerCol,
  checkpointAttempt,
  cycleMod,
  dailyLevel,
  dailyProblems,
  decodeReplay,
  demoAttempts,
  encodeReplay,
  fromRuns,
  initialAttempt,
  isCleanRun,
  lifeReplay,
  moduleSolutions,
  parseLevel,
  readyAttempt,
  replayAttempt,
  replayFingerprint,
  respawnAttempt,
  respawnProblems,
  sawCenters,
  sectionPeriod,
  sectionPhases,
  stepAttempt,
  variantExigence,
  withSingleClock,
  type AttemptState,
  type DailyLevel,
  type Level,
} from "../src/index";
import { modulePeriod, phasesOf, phasesSource, variantOk, type PhasesFile } from "../tools/phasesFile";

// Lot 15 — **horloge unique des dangers**. Dans un niveau en version 4, tout ce qui tourne vaut `f(t + phase)` : rien n'attend le joueur, rien
// ne revient à zéro à la mort, le chrono part à heure fixe. Le générateur (g10) cale la phase de chaque section sur la référence (elle passe
// sans attendre) et ne pose que des variantes qui passent la **validation toutes phases** (`npm run phases:modules`). Les niveaux en version 3
// (essai, morceaux, jours figés jusqu'au 22/10/2026) gardent leurs règles au bit près (golden v3 : `golden.test.ts`, `replay-golden.test.ts`,
// `daily-golden.json`, `apps/jump/test/figes.test.ts`).

const T = 4096;
const P = DEFAULT_JUMP_PARAMS;

/** Un petit niveau à une scie qui patrouille au-dessus d'un sol, un point de passage au milieu, une fosse au bout (on y meurt). */
const V4_ASCII = `
##############################
#............................#
#............................#
#............................#
#............................#
#S.........C.................F
##########################...#

version 4
section a 1-9 phase 30
section b 10-28 phase 7
scie s1 o 120 aller-retour 4,2 8,2
scie s2 o 90 boucle 14,4 20,4 20,2
`;

const run = (s: AttemptState, inputs: readonly number[], lv: Level) => inputs.reduce((a, b) => stepAttempt(a, b, lv, P), s);

describe("lot 15 — lecture d'un niveau v4 (bloc annexe)", () => {
  const lv = parseLevel(V4_ASCII);

  it("`version 4` et la phase de chaque section ; absente, la version est 3", () => {
    expect(lv.simVersion).toBe(SINGLE_CLOCK_VERSION);
    expect(lv.sections.map((s) => s.phase)).toEqual([30, 7]);
    expect(parseLevel(V4_ASCII.replace("version 4\n", "").replace(/ phase \d+/g, "")).simVersion).toBe(SECTION_CLOCK_VERSION);
  });

  it("une phase n'existe qu'en version 4 ; une version inconnue est refusée", () => {
    expect(() => parseLevel(V4_ASCII.replace("version 4\n", ""))).toThrow(LevelError);
    expect(() => parseLevel(V4_ASCII.replace("version 4", "version 22"))).toThrow(/version/);
    expect(() => parseLevel(V4_ASCII.replace("version 4", "version 2"))).toThrow(/version/);
    expect(() => parseLevel(V4_ASCII.replace("version 4", "version 4\nversion 4"))).toThrow(/déjà/);
  });

  it("withSingleClock : un niveau v3 mis à l'heure unique (phases sur les sections, `version 4`)", () => {
    const v3 = V4_ASCII.replace("version 4\n", "").replace(/ phase \d+/g, "");
    expect(parseLevel(withSingleClock(v3.trim() + "\n", [30, 7])).sections.map((s) => s.phase)).toEqual([30, 7]);
    expect(() => withSingleClock(v3.trim(), [1])).toThrow(/phase par section/);
    expect(sectionPeriod(lv, 0)).toBe(120);
    expect(sectionPeriod(lv, 1)).toBe(90);
  });
});

describe("lot 15 — une seule horloge (v4)", () => {
  const lv = parseLevel(V4_ASCII);

  it("le chrono part au premier pas, commandé ou non ; les scies valent f(t + phase) dès le départ", () => {
    const s0 = initialAttempt(lv);
    expect(s0.status).toBe(ATTEMPT_READY);
    expect(s0.sections).toEqual([]);
    const s1 = stepAttempt(s0, 0, lv, P);
    expect([s1.status, s1.time]).toEqual([ATTEMPT_RUNNING, 1]);
    // Aucune scie n'attend : à t, elles sont là où les met leur horloge, que le personnage soit entré dans leur section ou non.
    const s = run(s0, new Array(50).fill(0), lv);
    expect(sectionPhases(lv, s)).toEqual([50 + 30, 50 + 7]);
    expect(sawCenters(lv, s)).not.toEqual(sawCenters(lv, s0));
  });

  it("une mort sans point de passage fait reprendre au départ, chrono qui continue ; rien ne revient à zéro", () => {
    // Courir tout droit jusqu'à la fosse du bout (le point de passage est pris en route) : mort, puis reprise sur le point.
    let s = initialAttempt(lv);
    let t = 0;
    while (s.status !== ATTEMPT_DEAD && t < 2000) {
      s = stepAttempt(s, INPUT_RIGHT, lv, P);
      t++;
    }
    expect(s.status).toBe(ATTEMPT_DEAD);
    // Sans point de passage pris (un essai neuf, mort tout de suite dans la scie du départ) : forgé directement.
    const dead: AttemptState = { ...initialAttempt(lv), status: ATTEMPT_DEAD, time: 200, deathTicks: 0, deathCause: 2 };
    const back = run(dead, new Array(RESPAWN_TICKS).fill(0), lv);
    expect(back.status).toBe(ATTEMPT_RUNNING);
    expect(back.time).toBe(200 + RESPAWN_TICKS);
    expect(back.player).toEqual(initialAttempt(lv).player);
    expect(back).toEqual(respawnAttempt(lv, { ...dead, time: 200 + RESPAWN_TICKS }));
    expect(sectionPhases(lv, back)).toEqual([200 + RESPAWN_TICKS + 30, 200 + RESPAWN_TICKS + 7]);
  });

  it("la reprise sur un point de passage ne remet aucune horloge à l'arrêt", () => {
    const s = checkpointAttempt(lv, { ...initialAttempt(lv), checkpoint: 0, time: 777 });
    expect(s.sections).toEqual([]);
    expect(sectionPhases(lv, s)).toEqual([777 + 30, 777 + 7]);
  });

  it("avant le départ (« Prêt… »), l'état montré a un chrono négatif et les dangers bougent déjà ; à 0, c'est l'état de départ", () => {
    expect(readyAttempt(lv, 0)).toEqual(initialAttempt(lv));
    const seen = new Set<string>();
    for (let t = -120; t <= 0; t++) seen.add(JSON.stringify(sawCenters(lv, readyAttempt(lv, t))));
    expect(seen.size).toBeGreaterThan(60);
    // Aucun saut au départ : la scie au pas −1 et au pas 0 sont voisines (le pas d'une scie, jamais un bond).
    const a = sawCenters(lv, readyAttempt(lv, -1))[0]!;
    const b = sawCenters(lv, initialAttempt(lv))[0]!;
    expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBeLessThan(T);
  });
});

// Lot JC1 : depuis la bascule vers g27, un jour ne se génère qu'avec le générateur du code ; chaque référence (v14 = g26, v15 = g27) pose le calendrier de son générateur avant de générer.
const dl = (day: number, theme: Parameters<typeof dailyLevel>[1], version?: number): DailyLevel => {
  calendrierDuCodePartout(generatorOfSim(version ?? JUMP_SIM_VERSION));
  return dailyLevel(day, theme, version);
};

// ——— Le niveau du jour (générateur g10) ———

/** Les jours régénérés par le lot : de J+2 (la PR date du 21/10/2026) sur deux semaines. */
const FIRST_REGENERATED = parseDay("2026-10-23")!;
/** Lot 20 : la référence v4 (g14, `dailyLevel(jour, thème, 4)`) et le générateur en vigueur (g15, version 5) passent les mêmes vérifications. */
// Lot 22 : la référence v5 (g15) passe aussi les mêmes vérifications ; lot 23 : la référence v6 (g16) aussi ; lot 24 : la référence v7 (g17) aussi ; lot 25 : la référence v8 (g18) aussi, le générateur en vigueur est g19 (version 9).
const GENERATORS = [
  { version: SINGLE_CLOCK_VERSION, generator: SINGLE_CLOCK_GENERATOR },
  { version: PLATFORM_VERSION, generator: PLATFORM_GENERATOR },
  { version: PRESS_VERSION, generator: PRESS_GENERATOR },
  { version: MUSHROOM_VERSION, generator: MUSHROOM_GENERATOR },
  { version: STALACTITE_VERSION, generator: STALACTITE_GENERATOR },
  { version: LASER_VERSION, generator: LASER_GENERATOR },
  { version: BRIDGE_VERSION, generator: BRIDGE_GENERATOR },
  { version: RESTART_VERSION, generator: RESTART_GENERATOR },
  { version: ALT_KEPT_VERSION, generator: THEME_BAG_GENERATOR },
  { version: MIN_HOLD_VERSION, generator: LAME_GENERATOR },
  { version: CHECKPOINT_ZONE_VERSION, generator: CHECKPOINT_ZONE_GENERATOR },
  { version: CANNON_VERSION, generator: CANNON_GENERATOR },
  { version: DESERT_VERSION, generator: DESERT_GENERATOR },
  { version: MOBILE_VERSION, generator: MOBILE_GENERATOR },
  { version: GRAVITY_VERSION, generator: GRAVITY_GENERATOR },
] as const;

/** Les jours régénérés du générateur en vigueur (g24, version 13). */
const REGENERATED: DailyLevel[] = Array.from({ length: 14 }, (_, k) => dl(FIRST_REGENERATED + k, null));

for (const { version, generator } of GENERATORS) {
  const DAYS_OF: DailyLevel[] = Array.from({ length: 14 }, (_, k) => dl(FIRST_REGENERATED + k, null, version));

  describe(`lot 15 — les jours régénérés (g${generator}, une seule horloge, sim v${version})`, () => {
    it(`sont des niveaux v${version} du générateur g${generator}, sans problème (règles, points de reprise sûrs à toute phase)`, () => {
      for (const L of DAYS_OF) {
        expect(L.level.simVersion, L.date).toBe(version);
        expect(L.id, L.date).toBe(`jour-${L.date}-g${generator}`);
        expect(L.fallback, L.date).toBe(false);
        expect(dailyProblems(L), L.date).toEqual([]);
        expect(respawnProblems(L.level), L.date).toEqual([]);
        // Lot 30 : les niveaux d'avant la version 13 se jouent avec le catalogue d'avant, donc avec ses refus.
        const refused = version < MIN_HOLD_VERSION ? legacyCatalog().phaseRefused : PHASE_REFUSED;
        for (const p of L.pieces) expect(refused[p.id]?.includes(p.variant) ?? false, `${L.date} ${p.id}:${p.variant}`).toBe(false);
      }
    });

    it("la référence passe sans attente : les mêmes commandes qu'en v3 (solutions des morceaux bout à bout), au même temps, sans mort", () => {
      for (const L of DAYS_OF) {
        // Lot 16 : le même assemblage (avec les voies lentes), en version 3.
        const v3 = reassemble(L);
        const asV3 = replayAttempt(v3.level, { ...L.replay, simVersion: SECTION_CLOCK_VERSION }, L.id);
        const asV4 = replayAttempt(L.level, L.replay, L.id);
        expect([asV4.finished, asV4.deaths.length], L.date).toEqual([true, 0]);
        expect(asV4.time, L.date).toBe(asV3.time);
        expect(asV4.time, L.date).toBe(L.authorTicks);
        // Les phases sont celles qui font tourner chaque section comme la référence la rencontrait en v3 (entrée = départ de son horloge).
        L.level.sections.forEach((s, i) => {
          const period = sectionPeriod(L.level, i);
          if (period > 0) expect(cycleMod(s.phase + asV3.final.sections[i]!, period), `${L.date} section ${i}`).toBe(0);
        });
      }
    });
  });
}

// ——— Validation toutes phases ———

const PHASES = JSON.parse(readFileSync(join(import.meta.dirname, "../modules/phases.json"), "utf8")) as PhasesFile;

describe("lot 15 — validation toutes phases (modules/phases.json, src/phases.ts)", () => {
  it("src/phases.ts est celui qu'écrirait phases:modules (sinon : relancer phases:modules)", () => {
    const src = readFileSync(join(import.meta.dirname, "../src/phases.ts"), "utf8");
    expect(src, "relancer phases:modules").toBe(phasesSource(PHASES));
  });

  it("chaque variante utilisable dont l'horloge tourne a son verdict, pour sa grille, à toutes les phases essayées", () => {
    let cyclic = 0;
    for (const def of MODULES) {
      def.variants.forEach((_, v) => {
        const s = moduleSolutions(def.id, v);
        if (!s?.arret || !s.elan || variantExigence(s) < 1) return;
        const m = buildModule(def.id, v);
        const period = modulePeriod(m);
        const entry = PHASES.modules[def.id]?.variants[v] ?? null;
        if (period === 0) {
          expect(entry, `${def.id} v${v}`).toBeNull();
          return;
        }
        cyclic++;
        expect(entry, `${def.id} v${v} : relancer phases:modules`).not.toBeNull();
        expect(entry!.grid, `${def.id} v${v} : relancer phases:modules`).toBe(m.hash);
        expect(entry!.period).toBe(period);
        expect(entry!.phases.map((p) => p.phase)).toEqual(phasesOf(period));
        expect(entry!.ok).toBe(variantOk(entry!)); // lot 17 : note ≥ 1 et attente ≤ 12 s à chaque phase
        expect(PHASE_REFUSED[def.id]?.includes(v) ?? false).toBe(!entry!.ok);
      });
    }
    expect(cyclic).toBeGreaterThan(50);
  });

  it("sur chaque jour régénéré, repartir du point de passage d'un morceau qui tourne, à chaque phase essayée, a une solution : elle le traverse", () => {
    let checked = 0;
    for (const L of REGENERATED) {
      const lv = L.level;
      L.pieces.forEach((p, k) => {
        const entry = PHASES.modules[p.id]?.variants[p.variant];
        if (!entry) return;
        const m = buildModule(p.id, p.variant);
        expect(m.palierIn.col0).toBe(PALIER_GUARD);
        const period = sectionPeriod(lv, k);
        expect(period, `${L.date} ${p.id}`).toBe(entry.period);
        for (const ph of entry.phases) {
          const where = `${L.date} ${p.id}:${p.variant} phase ${ph.phase}`;
          expect(ph.code, where).not.toBeNull();
          // Une reprise après une mort, au chrono où l'horloge du morceau est à cette phase (`chrono + phase de la section ≡ φ`).
          const time = 1000 + cycleMod(ph.phase - lv.sections[k]!.phase - 1000, period);
          let s = k === 0 ? respawnAttempt(lv, { ...initialAttempt(lv), time }) : checkpointAttempt(lv, { ...initialAttempt(lv), checkpoint: k - 1, time });
          // Lot 16 : devant une portion dure, on attend sur le palier « bis » de sa zone (l'entrée du morceau seul, à l'identique).
          if (L.slowRoutes.some((r) => r.piece === k)) s = { ...s, player: { ...s.player, x: s.player.x + (p.col0 - PALIER_LENGTH - L.paliers[k]!.col0) * T } };
          expect(cycleMod(sectionPhases(lv, s)[k]!, period), where).toBe(ph.phase);
          const inputs = fromRuns(decodeReplay(ph.code!).runs);
          const last = k === L.pieces.length - 1;
          // Lot 27 : devant une portion dure (zone de bifurcation), le mur de la zone suit le palier : le centre du personnage ne passe jamais son bord droit en courant tout droit — la
          // sortie se lit alors à ce bord même (la rencontre avec le mur), pas une colonne plus loin.
          const exitCol = !last && L.slowRoutes.some((r) => r.piece === k + 1) ? L.paliers[k + 1]!.col1 - 1 : last ? 0 : L.paliers[k + 1]!.col1;
          let out = false;
          for (let t = 0; t < inputs.length && !out; t++) {
            s = stepAttempt(s, inputs[t]!, lv, P);
            expect(s.status, where).not.toBe(ATTEMPT_DEAD);
            if (s.status === ATTEMPT_FINISHED) out = true;
            else if (!last && centerCol(s.player) > exitCol) {
              if (exitCol === L.paliers[k + 1]!.col1) expect(isCleanRun(s.player), where).toBe(true);
              out = true;
            }
          }
          expect(out, where).toBe(true);
          checked++;
        }
      });
    }
    expect(checked).toBeGreaterThan(50);
  }, 120_000);
});

describe("lot 15 — les suites de secours v4 n'ont aucune variante refusée", () => {
  it("chaque thème", () => {
    for (const theme of JUMP_THEME_NAMES) {
      for (const p of fallbackFor(theme)) expect(PHASE_REFUSED[p.id]?.includes(p.variant) ?? false, `${theme} ${p.id}:${p.variant}`).toBe(false);
    }
  });
});

// ——— Déterminisme v4 (référence) ———

/**
 * Lot 20 : deux références. `replay-golden-v4.json` : **la référence v4, intacte** (g14, écrite au lot 19) — `dailyLevel(jour, thème, 4)` doit encore la rendre au bit près,
 * et ses rediffusions rejouer les mêmes états ; elle ne se régénère jamais. `replay-golden-v5.json` : le générateur en vigueur (g15, sim v5) ; `UPDATE_GOLDEN=1` n'écrit que celle-là.
 */
const GOLDEN_FILES = {
  [SINGLE_CLOCK_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v4.json"),
  [PLATFORM_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v5.json"),
  [PRESS_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v6.json"),
  [MUSHROOM_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v7.json"),
  [STALACTITE_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v8.json"),
  [LASER_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v9.json"),
  [BRIDGE_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v10.json"),
  [RESTART_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v11.json"),
  [ALT_KEPT_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v12.json"),
  [MIN_HOLD_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v13.json"),
  [CHECKPOINT_ZONE_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v14.json"),
  [CANNON_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v15.json"),
  [DESERT_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v16.json"),
  [MOBILE_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v18.json"),
  [GRAVITY_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v19.json"),
  [HAZARD_VERSION]: join(import.meta.dirname, "fixtures/replay-golden-v20.json"),
} as const;
// Lot 18 (g13) : le 25/10 n'a plus de mort avant le premier point de passage parmi les 24 essais fictifs (la couverture « reprise au départ » du test
// manquerait) ; le 31/10, une nuit aussi, en a 28. La couverture exigée ci-dessous ne change pas. Lot 19 (g14) : le 31/10 n'en a plus aucune ; le 09/11,
// une nuit (46 blocs clignotants, 8 scies), en a 21 (mesuré sur les jours g14 du 27/10 au 19/11). Lot 20 : la journée de référence v5 est le 08/11 (une forêt à 2 plateformes : 63 reprises au départ, 40 sur un point parmi les essais fictifs).
// Lot 22 : la journée de référence v6 est le 03/12 (une usine à deux presses, `presse-ilot` : des morts avant le premier point et sur un point parmi les 24 essais fictifs ; les 06/11 et 23/11 n'avaient pas de reprise au départ).
// Lot 24 : la journée de référence v8 est le 08/12 (une glace à trois morceaux à stalactites, `stalactite-allee`, `stalactite-decroche` et `stalactite-sentier` : 21 reprises au départ, 48 sur un point et 7 morts par stalactite parmi les 24 essais fictifs). La v7 (g17, 28/11) est intacte.
// Lot JC1 : la journée de référence v15 est le 19/12/2026 (un néon, g27 : `ennemi-ilots` et `canon-ennemi-ilot`, des patrouilleurs et un boulet qui tombe sur un enclos ; 5 essais fictifs clos par une mort avant le premier point, des reprises sur un point et en B). La v14 (g26, 13/12) est intacte.
// Lot 32 : la journée de référence v14 est le 13/12 (un néon, g26 : des essais clos par une mort avant le premier point, des reprises sur un point et en B, une reprise volontaire ; les 06/12, 09/12 et 19/12 n’avaient plus d’essai clos par une mort avec la nouvelle composition).
// Lot 31 : la journée de référence v13 est le 06/12 (un néon, g25 : 2 essais fictifs clos par une mort avant le premier point, des reprises sur un point et en B ; les 13/12 et 23/12 n’en ont plus avec la nouvelle composition).
// Lot 30 : la journée de référence v13 était le 13/12 (un néon ; les 06/12 et 19/12 n’avaient plus d’essai fictif clos par une mort avant le premier point avec les solutions re-résolues).
// Lot 28 : la journée de référence v12 est le 19/12 aussi (le même néon : 91 reprises sur un point parmi les 24 essais fictifs, dont 49 en B, l'état que la reprise garde depuis la v12).
// Lot 27 : la journée de référence v11 est le 19/12 (un néon : des morts avant le premier point parmi les 24 essais fictifs, qui terminent désormais leur essai, des reprises sur un point, une reprise volontaire).
// Lot 26 : la journée de référence v10 est le 17/12 (une nuit à deux morceaux à ponts et clignotants : `pont-clignotant-escalier` et `pont-clignotant-relais`).
// Lot 25 : la journée de référence v9 est le 14/11 (un néon à trois morceaux à lasers : `laser-alterne-portes` et ses portails sur des blocs alternés, `laser-barre-sol` et `laser-balayage`, deux barres coulissantes).
// Lot 23 : la journée de référence v7 est le 28/11 (une forêt à champignons de sol et de mur, un courant d'air et un puits en zigzag : 19 reprises au départ et 10 sur un point parmi les 24 essais fictifs). La v6 (g16, 03/12) est intacte.
const GOLDEN_DAYS = { [SINGLE_CLOCK_VERSION]: parseDay("2026-11-09")!, [PLATFORM_VERSION]: parseDay("2026-11-08")!, [PRESS_VERSION]: parseDay("2026-12-03")!, [MUSHROOM_VERSION]: parseDay("2026-11-28")!, [STALACTITE_VERSION]: parseDay("2026-12-08")!, [LASER_VERSION]: parseDay("2026-11-14")!, [BRIDGE_VERSION]: parseDay("2026-12-17")!, [RESTART_VERSION]: parseDay("2026-12-19")!, [ALT_KEPT_VERSION]: parseDay("2026-12-19")!, [MIN_HOLD_VERSION]: parseDay("2026-12-06")!, [CHECKPOINT_ZONE_VERSION]: parseDay("2026-12-13")!, [CANNON_VERSION]: parseDay("2026-12-19")!, [DESERT_VERSION]: parseDay("2026-12-30")!, [MOBILE_VERSION]: parseDay("2027-02-11")!, [GRAVITY_VERSION]: parseDay("2027-01-28")!, [HAZARD_VERSION]: parseDay("2027-04-09")! } as const; // lot JC2 : un néon à canons (les reprises « en B » demandent des blocs alternés ; le Désert a sa référence à part, plus bas)
/** Lot JC2 : la référence d'un jour de Désert (tourbillon, statue à dards, scorpion, canon), pour figer les nouvelles mécaniques au bit près. */
const FILE_DESERT = join(import.meta.dirname, "fixtures/replay-golden-desert-v16.json");
const DESERT_DAY = parseDay("2026-12-22")!;

/** Lot JM1 : la référence d'un jour à deux plateformes en cercle (`manege-double`) et à un radeau (`manege-radeau`) ; le jour de référence v18 (11/02/2027, un néon) exerce, lui, un cercle, une chute et un ascenseur. */
const FILE_MOBILE = join(import.meta.dirname, "fixtures/replay-golden-mobile-v18.json");
const MOBILE_DAY = parseDay("2027-02-17")!;

/** Lot JM2 : la référence d'un jour à portiques de gravité (le jour de référence v19 exerce, lui, un mur accrocheur et une inversion). */
const FILE_GRAVITY = join(import.meta.dirname, "fixtures/replay-golden-gravite-v19.json");
const GRAVITY_DAY = parseDay("2027-01-26")!;
/** Lot JM3 : le second jour de référence v20 (épineux et volant piqueur) ; le premier, `GOLDEN_DAYS`, a des sols en chaîne et des boulets. */
const FILE_HAZARD = join(import.meta.dirname, "fixtures/replay-golden-dangers-v20.json");
const HAZARD_DAY = parseDay("2027-03-06")!;

interface GoldenV4 {
  jumpSimVersion: number;
  jumpGeneratorVersion: number;
  level: string;
  /** Le texte du niveau : les navigateurs le rejouent (`apps/jump/e2e/replay.spec.ts`, `verify.html`). */
  ascii: string;
  replays: { name: string; code: string; hash: string; finished: boolean; ticks: number; time: number; deaths: number }[];
}

function goldenReplays(version: 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 18 | 19 | 20, day: number = GOLDEN_DAYS[version]): GoldenV4["replays"] {
  const L = dl(day, null, version);
  const codes: { name: string; code: string }[] = [{ name: "preuve de l'auteur", code: L.code }];
  const essais = demoAttempts(L.level, L.replay, 15, { attempts: 24, maxLives: 8 });
  essais.forEach((r, i) => codes.push({ name: `essai fictif ${i} (${r.end})`, code: encodeReplay(r.replay) }));
  // Trois vies reprises au départ (chrono qui continue) et trois reprises sur un point de passage.
  const taken = { start: 0, point: 0, pointB: 0 };
  let lives = 0;
  for (const r of essais) {
    for (const life of replayAttempt(L.level, r.replay).lives) {
      // Lot 28 (v12) : jusqu'à trois vies reprises sur un point avec les alternés en B, en plus des trois de la reprise ordinaire.
      const kind = life.start.checkpoint < 0 ? "start" : life.start.alt === 1 ? "pointB" : "point";
      // v11 (lot 27) : plus de reprise au départ, chrono qui continue ; seules les reprises sur un point sont des vies à part.
      if (life.start.time === 0 || taken[kind] >= 3) continue;
      taken[kind]++;
      const at = kind === "start" ? "départ" : `point ${life.start.checkpoint}${kind === "pointB" ? " en B" : ""}`;
      codes.push({ name: `vie ${lives} (reprise : ${at}, ${life.end})`, code: encodeReplay(lifeReplay(r.replay, life)) });
      lives++;
    }
  }
  // Lot 27 (v11) : un essai avec une reprise volontaire au dernier point de passage, 40 pas après l'avoir franchi, puis la fin de la preuve de l'auteur d'où elle en était.
  if (version >= RESTART_VERSION) codes.push({ name: "reprise volontaire au point 0 (preuve de l'auteur)", code: encodeReplay({ ...L.replay, runs: toRuns(withVoluntaryResume(L.level, fromRuns(L.replay.runs))) }) });
  return codes.map((c) => ({ ...c, ...replayFingerprint(L.level, decodeReplay(c.code)) }));
}

/** Les commandes de la preuve avec, 40 pas après le premier point de passage, la commande de reprise volontaire (lot 27). */
function withVoluntaryResume(level: Level, inputs: readonly number[]): number[] {
  let s = initialAttempt(level);
  const out = [...inputs];
  for (let i = 0; i < out.length; i++) {
    s = stepAttempt(s, out[i]!, level, P);
    if (s.checkpoint >= 0) {
      out[i + 40] = out[i + 40]! | INPUT_RESPAWN;
      break;
    }
  }
  return out;
}

if (process.env.UPDATE_GOLDEN) {
  // Lot JM3 : seule la référence v20 (g31) s'écrit ; les v19 (g30), v18 (g29), v16 et du Désert (g28) sont intactes et ne se régénèrent jamais.
  const L = dl(GOLDEN_DAYS[HAZARD_VERSION], null, HAZARD_VERSION);
  const golden: GoldenV4 = { jumpSimVersion: HAZARD_VERSION, jumpGeneratorVersion: JUMP_GENERATOR_VERSION, level: L.hash, ascii: L.ascii, replays: goldenReplays(HAZARD_VERSION) };
  writeFileSync(GOLDEN_FILES[HAZARD_VERSION], JSON.stringify(golden, null, 2) + "\n");
  const H = dl(HAZARD_DAY, null, HAZARD_VERSION);
  const hazard: GoldenV4 = { jumpSimVersion: HAZARD_VERSION, jumpGeneratorVersion: JUMP_GENERATOR_VERSION, level: H.hash, ascii: H.ascii, replays: goldenReplays(HAZARD_VERSION, HAZARD_DAY) };
  writeFileSync(FILE_HAZARD, JSON.stringify(hazard, null, 2) + "\n");
}

for (const [version, generator] of [[SINGLE_CLOCK_VERSION, SINGLE_CLOCK_GENERATOR], [PLATFORM_VERSION, PLATFORM_GENERATOR], [PRESS_VERSION, PRESS_GENERATOR], [MUSHROOM_VERSION, MUSHROOM_GENERATOR], [STALACTITE_VERSION, STALACTITE_GENERATOR], [LASER_VERSION, LASER_GENERATOR], [BRIDGE_VERSION, BRIDGE_GENERATOR], [RESTART_VERSION, RESTART_GENERATOR], [ALT_KEPT_VERSION, THEME_BAG_GENERATOR], [MIN_HOLD_VERSION, LAME_GENERATOR], [CHECKPOINT_ZONE_VERSION, CHECKPOINT_ZONE_GENERATOR], [CANNON_VERSION, CANNON_GENERATOR], [DESERT_VERSION, DESERT_GENERATOR], [MOBILE_VERSION, MOBILE_GENERATOR], [GRAVITY_VERSION, GRAVITY_GENERATOR], [HAZARD_VERSION, HAZARD_GENERATOR]] as const) {
  describe(`lot 15/20/22/23/24/25/26/27 — déterminisme v${version} (fixtures/replay-golden-v${version}.json)`, () => {
    const golden = JSON.parse(readFileSync(GOLDEN_FILES[version], "utf8")) as GoldenV4;
    const day = GOLDEN_DAYS[version];

    it(`le niveau du ${formatDay(day)} et ses rediffusions (preuve, essais fictifs, vies reprises au départ et aux points) rejouent les mêmes états`, () => {
      expect(golden.jumpSimVersion).toBe(version);
      expect(golden.jumpGeneratorVersion, "JUMP_GENERATOR_VERSION a changé : UPDATE_GOLDEN=1").toBe(generator);
      expect(dl(day, null, version).hash).toBe(golden.level);
      expect(dl(day, null, version).ascii).toBe(golden.ascii);
      expect(goldenReplays(version)).toEqual(golden.replays);
      // La référence couvre des morts, des reprises au départ (chrono qui continue) et sur un point de passage.
      expect(golden.replays.some((r) => r.deaths >= 2)).toBe(true);
      if (version < RESTART_VERSION) expect(golden.replays.some((r) => r.name.includes("reprise : départ"))).toBe(true);
      else {
        // Lot 27 : plus de reprise au départ ; des essais clos par une mort avant le premier point, et une reprise volontaire (qui n'est pas une mort).
        expect(golden.replays.some((r) => r.name.includes("reprise : départ"))).toBe(false);
        expect(golden.replays.some((r) => r.name.includes("(mort)"))).toBe(true);
        expect(golden.replays.some((r) => r.name.includes("reprise volontaire"))).toBe(true);
      }
      expect(golden.replays.some((r) => r.name.includes("reprise : point"))).toBe(true);
      // Lot 28 (v12) : des vies reprises sur un point avec les blocs alternés en B (l'état que la reprise garde) ; avant, la reprise remettait A.
      if (version >= ALT_KEPT_VERSION) expect(golden.replays.some((r) => r.name.includes("en B"))).toBe(true);
    }, 60_000); // génération du jour, 24 essais fictifs et ~30 rejeux : ≈ 3 s seul, plus de 5 s sur le runner chargé de la CI

    it("deux rejeux de la même rediffusion donnent les mêmes états, et une rediffusion d'une autre version est refusée", () => {
      const L = dl(day, null, version);
      expect(replayFingerprint(L.level, L.replay)).toEqual(replayFingerprint(L.level, decodeReplay(L.code)));
      expect(() => replayAttempt(L.level, { ...L.replay, simVersion: SECTION_CLOCK_VERSION }, L.id)).toThrow(/version/);
      expect(() => replayAttempt(L.level, { ...L.replay, simVersion: version === SINGLE_CLOCK_VERSION ? PLATFORM_VERSION : SINGLE_CLOCK_VERSION }, L.id)).toThrow(/version/);
    });
  });
}

describe("lot JC2 — déterminisme d'un jour de Désert (fixtures/replay-golden-desert-v16.json)", () => {
  it(`le niveau du ${formatDay(DESERT_DAY)} et ses rediffusions rejouent les mêmes états`, () => {
    const golden = JSON.parse(readFileSync(FILE_DESERT, "utf8")) as GoldenV4;
    const L = dl(DESERT_DAY, null, DESERT_VERSION);
    expect(L.theme).toBe("desert");
    expect(L.hash).toBe(golden.level);
    expect(L.ascii).toBe(golden.ascii);
    expect(goldenReplays(DESERT_VERSION, DESERT_DAY)).toEqual(golden.replays);
    // La journée exerce bien les nouveautés.
    expect(L.level.whirls.length).toBeGreaterThan(0);
    expect(L.level.statues.length).toBeGreaterThan(0);
    expect(golden.replays.some((r) => r.deaths >= 2)).toBe(true);
  }, 60_000);
});

describe("lot JM1 — déterminisme d'un jour à plateformes en cercle (fixtures/replay-golden-mobile-v18.json)", () => {
  it(`le niveau du ${formatDay(MOBILE_DAY)} et ses rediffusions rejouent les mêmes états`, () => {
    const golden = JSON.parse(readFileSync(FILE_MOBILE, "utf8")) as GoldenV4;
    const L = dl(MOBILE_DAY, null, MOBILE_VERSION);
    expect(L.level.simVersion).toBe(MOBILE_VERSION);
    expect(L.hash).toBe(golden.level);
    expect(L.ascii).toBe(golden.ascii);
    expect(goldenReplays(MOBILE_VERSION, MOBILE_DAY)).toEqual(golden.replays);
    // La journée exerce bien la nouveauté : deux plateformes en cercle.
    expect(L.level.platforms.filter((p) => p.kind === "cercle").length).toBeGreaterThanOrEqual(2);
    expect(golden.replays.some((r) => r.deaths >= 2)).toBe(true);
  }, 60_000);

  it("les jours de référence v18 (11/02/2027 et 17/02/2027, deux néons) exercent ensemble une plateforme en cercle, une qui tombe et un ascenseur", () => {
    const L = dl(GOLDEN_DAYS[MOBILE_VERSION], null, MOBILE_VERSION);
    const M = dl(MOBILE_DAY, null, MOBILE_VERSION);
    expect(L.theme).toBe("neon");
    expect(M.theme).toBe("neon");
    for (const kind of ["chute", "ascenseur"] as const) expect(L.level.platforms.some((p) => p.kind === kind), `11/02 : ${kind}`).toBe(true);
    for (const kind of ["cercle", "ascenseur"] as const) expect(M.level.platforms.some((p) => p.kind === kind), `17/02 : ${kind}`).toBe(true);
  });
});

describe("lot JM2 — déterminisme d'un jour à portiques de gravité et à murs accrocheurs (fixtures/replay-golden-gravite-v19.json)", () => {
  it(`le niveau du ${formatDay(GRAVITY_DAY)} et ses rediffusions rejouent les mêmes états`, () => {
    const golden = JSON.parse(readFileSync(FILE_GRAVITY, "utf8")) as GoldenV4;
    const L = dl(GRAVITY_DAY, null, GRAVITY_VERSION);
    expect(L.level.simVersion).toBe(GRAVITY_VERSION);
    expect(L.hash).toBe(golden.level);
    expect(L.ascii).toBe(golden.ascii);
    expect(goldenReplays(GRAVITY_VERSION, GRAVITY_DAY)).toEqual(golden.replays);
    // La journée exerce bien la nouveauté : des portiques.
    expect(L.level.gates.length).toBeGreaterThanOrEqual(2);
    expect(golden.replays.some((r) => r.deaths >= 2)).toBe(true);
  }, 60_000);

  it("les jours de référence v19 exercent ensemble un portique de gravité et un mur accrocheur", () => {
    const L = dl(GOLDEN_DAYS[GRAVITY_VERSION], null, GRAVITY_VERSION);
    const G = dl(GRAVITY_DAY, null, GRAVITY_VERSION);
    const grips = (lv: DailyLevel) => lv.level.tiles.includes(TILE_GRIP);
    expect(L.level.gates.length > 0 || G.level.gates.length > 0).toBe(true);
    expect(grips(L) || grips(G)).toBe(true);
  });
});

describe("lot JM3 — déterminisme d'un jour à ennemis nouveaux (fixtures/replay-golden-dangers-v20.json)", () => {
  it(`le niveau du ${formatDay(HAZARD_DAY)} et ses rediffusions rejouent les mêmes états`, () => {
    const golden = JSON.parse(readFileSync(FILE_HAZARD, "utf8")) as GoldenV4;
    const L = dl(HAZARD_DAY, null, HAZARD_VERSION);
    expect(L.level.simVersion).toBe(HAZARD_VERSION);
    expect(L.hash).toBe(golden.level);
    expect(L.ascii).toBe(golden.ascii);
    expect(goldenReplays(HAZARD_VERSION, HAZARD_DAY)).toEqual(golden.replays);
    // Les deux journées de référence exercent ensemble les ennemis, les boulets et les sols en chaîne.
    const M = dl(GOLDEN_DAYS[HAZARD_VERSION], null, HAZARD_VERSION);
    expect(L.level.patrollers.some((p) => p.kind)).toBe(true);
    expect(M.level.boulders.length).toBeGreaterThan(0);
    expect(M.level.chains.length).toBeGreaterThan(0);
  }, 60_000);
});
