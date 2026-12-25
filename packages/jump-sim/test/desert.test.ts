import { parseDay } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  ATTEMPT_RUNNING,
  DART_COUNT,
  DART_GAP,
  DEATH_DART,
  DEATH_NAMES,
  DEATH_SAND,
  DEATH_SCORPION,
  DEFAULT_JUMP_PARAMS,
  DESERT_GENERATOR,
  DESERT_VERSION,
  INPUT_JUMP,
  INPUT_LEFT,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  JUMP_THEME_NAMES,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  SCORPION_ROUND,
  SCORPION_STOP,
  SCORPION_WARN,
  SINK_TICKS,
  TILE_QUICKSAND,
  UNITS_PER_TILE,
  attemptReplay,
  dailyLevel,
  dartBox,
  desertModuleIds,
  encodeReplay,
  enemyBox,
  enemyCycle,
  initialAttempt,
  inWhirl,
  jumpThemeForDay,
  jumpThemeOfGenerator,
  jumpThemeOfSim,
  parseLevel,
  replayFingerprint,
  scorpionStinging,
  scorpionStop,
  stepAttempt,
  whirlBox,
  type AttemptState,
  type Level,
  calendrierDuCodePartout,
  calendrierPourLesTests,
} from "../src/index";
import { CALENDRIER_ECHELONNE } from "./calendrierEchelonne";

// Lot JC2 : le Désert — sables mouvants, tourbillons de sable, statues à dards et scorpions (sim v16, générateur g28). Les niveaux sont de petits textes écrits ici.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;
const text = (rows: string[], annex: string[] = []) => rows.join("\n") + (annex.length > 0 ? "\n\n" + annex.join("\n") : "") + "\n";

/** Une salle de 28 colonnes sur 14 rangées : plafond, murs, sol aux rangées 12-13. `floor` remplace la rangée 12 (colonnes 1 à 26), `put` pose des blocs « col,rangée ». */
function roomRows(floor = "#".repeat(26), put: readonly (readonly [number, number])[] = []): string[] {
  const rows: string[] = [];
  for (let r = 0; r < 14; r++) rows.push("#" + ".".repeat(26) + "#");
  rows[0] = rows[13] = "#".repeat(28);
  rows[11] = "#S" + ".".repeat(24) + "F#";
  rows[12] = "#" + floor + "#";
  for (const [c, r] of put) rows[r] = rows[r]!.slice(0, c) + "#" + rows[r]!.slice(c + 1);
  return rows;
}
const HEAD = [`version ${DESERT_VERSION}`, "section salle 0-27"];
const room = (annex: string[] = [], floor?: string, put: readonly (readonly [number, number])[] = []): Level => parseLevel(text(roomRows(floor, put), [...HEAD, ...annex]));

/** Un état en course, le personnage posé dans la colonne `col` (rangée de ses pieds `row`), `time` pas déjà écoulés. */
function running(level: Level, col: number, row: number, time = 0): AttemptState {
  const s = initialAttempt(level);
  const x = col * T + (T - PLAYER_WIDTH) / 2;
  const y = (row + 1) * T - PLAYER_HEIGHT;
  return { ...s, status: ATTEMPT_RUNNING, time, player: { ...s.player, x, y, ground: 1, air: 0 } };
}
const step = (s: AttemptState, bits: number, level: Level) => stepAttempt(s, bits, level, P);
function play(s: AttemptState, level: Level, bits: number, ticks: number): AttemptState {
  for (let k = 0; k < ticks && s.status === ATTEMPT_RUNNING; k++) s = step(s, bits, level);
  return s;
}

describe("lot JC2 — la version et le thème", () => {
  it("la version 16 est celle du Désert ; trois causes de mort de plus ; six thèmes", () => {
    expect(DESERT_VERSION).toBe(16);
    expect(JUMP_SIM_VERSION).toBeGreaterThanOrEqual(DESERT_VERSION);
    expect(DEATH_NAMES[DEATH_SAND]).toBe("sable");
    expect(DEATH_NAMES[DEATH_DART]).toBe("dard");
    expect(DEATH_NAMES[DEATH_SCORPION]).toBe("scorpion");
    expect([...JUMP_THEME_NAMES]).toEqual(["foret", "usine", "glace", "nuit", "neon", "desert"]);
  });

  it("le Désert n'apparaît qu'à partir de g28 et de la version 16", () => {
    for (let n = 0; n < 200; n++) {
      const day = parseDay("2026-10-16")! + n;
      expect(jumpThemeOfGenerator(day, DESERT_GENERATOR - 1)).not.toBe("desert");
      expect(jumpThemeOfSim(day, DESERT_VERSION - 1)).not.toBe("desert");
    }
  });
});

describe("lot JC2 — les sables mouvants", () => {
  const sand = room([], "%".repeat(26));

  it("la tuile « % » est un sol : on s'y tient", () => {
    expect(sand.tiles[12 * 28 + 5]).toBe(TILE_QUICKSAND);
    const s = play(running(sand, 5, 11), sand, 0, 10);
    expect(s.player.ground).toBe(1);
    expect(s.player.y).toBe(12 * T - PLAYER_HEIGHT);
  });

  it(`immobile, on est englouti au bout de ${SINK_TICKS} pas, jamais avant`, () => {
    let s = play(running(sand, 5, 11), sand, 0, SINK_TICKS - 1);
    expect(s.status).toBe(ATTEMPT_RUNNING);
    s = play(s, sand, 0, 1);
    expect(s.status).toBe(ATTEMPT_DEAD);
    expect(s.deathCause).toBe(DEATH_SAND);
  });

  it("courir ne laisse pas s'enfoncer et fait ressortir ; sauter remet à zéro", () => {
    let s = play(running(sand, 3, 11), sand, INPUT_RIGHT, 40);
    expect(s.sink).toBeLessThanOrEqual(12);
    let still = play(running(sand, 13, 11), sand, 0, 100);
    expect(still.sink).toBe(100);
    still = play(still, sand, INPUT_JUMP, 3);
    expect(still.sink).toBe(0);
    s = play(running(sand, 13, 11), sand, 0, 60);
    const before = s.sink!;
    s = play(s, sand, INPUT_LEFT, 20);
    expect(s.sink!).toBeLessThan(before);
  });

  it("sur la pierre, rien ; un niveau sans sable n'a pas le champ (l'état des versions d'avant ne change pas)", () => {
    const stone = room();
    expect("sink" in initialAttempt(stone)).toBe(false);
    expect(play(running(stone, 5, 11), stone, 0, 600).status).toBe(ATTEMPT_RUNNING);
    const mixed = room([], "#".repeat(13) + "%".repeat(13));
    expect(play(running(mixed, 5, 11), mixed, 0, 600).status).toBe(ATTEMPT_RUNNING);
  });
});

describe("lot JC2 — le tourbillon de sable", () => {
  const level = room(["tourbillon t 4-15 3-11 960 0"]);
  const w = level.whirls[0]!;

  it("sa colonne fait deux tuiles et va et vient sur ses colonnes, à l'heure de sa section", () => {
    const a = whirlBox(w, 0);
    expect(a.w).toBe(2 * T);
    expect(a.x).toBe(4 * T);
    expect(whirlBox(w, 480).x).toBe(14 * T);
    expect(whirlBox(w, 960)).toEqual(a);
    for (let t = 0; t < 960; t += 7) {
      const b = whirlBox(w, t);
      expect(b.x).toBeGreaterThanOrEqual(4 * T);
      expect(b.x + b.w).toBeLessThanOrEqual(16 * T);
      expect(Number.isInteger(b.x)).toBe(true);
    }
  });

  it("dans la colonne on monte ; à côté on reste au sol", () => {
    const inside = running(level, 4, 11, 0);
    expect(inWhirl(level, inside)).toBe(0);
    const up = play(inside, level, 0, 40);
    expect(up.player.y).toBeLessThan(inside.player.y - T);
    const out = play(running(level, 22, 11, 0), level, 0, 40);
    expect(out.player.y).toBe(12 * T - PLAYER_HEIGHT);
  });

  it("refuse un tourbillon trop rapide, un cycle impair ou des rangées hors de la grille", () => {
    expect(() => room(["tourbillon t 2-25 3-11 120 0"])).toThrow(/tourbillon/);
    expect(() => room(["tourbillon t 4-15 3-11 961 0"])).toThrow(/tourbillon|cycle/);
    expect(() => room(["tourbillon t 4-15 3-20 960 0"])).toThrow(/rangées/);
  });
});

describe("lot JC2 — la statue et ses dards", () => {
  // Une statue dans un bloc posé colonne 25 au ras du sol, qui crache vers la gauche.
  const level = room(["statue s g 25,8 960 0"], undefined, [[25, 8]]);
  const st = level.statues[0]!;

  it(`crache ${DART_COUNT} dards à ${DART_GAP} pas l'un de l'autre, qui montent puis retombent`, () => {
    const y0 = dartBox(st, 0).y;
    const ys = Array.from({ length: st.flight }, (_, a) => dartBox(st, a).y);
    expect(Math.min(...ys)).toBeLessThan(y0);
    expect(ys[ys.length - 1]!).toBeGreaterThan(Math.min(...ys));
    for (let a = 1; a < st.flight; a++) expect(dartBox(st, a).x).toBeLessThan(dartBox(st, a - 1).x);
    expect(ys.every(Number.isInteger)).toBe(true);
  });

  it("tue au premier pas où la boîte d'un dard touche Jumpy, le même à chaque rejeu", () => {
    // La colonne où retombe le premier dard : un personnage immobile y meurt.
    let hit: { col: number; time: number } | null = null;
    for (let col = 2; col < 24 && !hit; col++) {
      const s = play(running(level, col, 11, 0), level, 0, 1200);
      if (s.status === ATTEMPT_DEAD) {
        expect(s.deathCause).toBe(DEATH_DART);
        hit = { col, time: s.time };
      }
    }
    expect(hit).not.toBeNull();
    const again = play(running(level, hit!.col, 11, 0), level, 0, 1200);
    expect(again.time).toBe(hit!.time);
  });

  it("refuse une statue hors d'un bloc ou un cycle trop court", () => {
    expect(() => room(["statue s g 20,8 960 0"])).toThrow(/statue|bloc/);
    expect(() => room(["statue s g 25,8 120 0"], undefined, [[25, 8]])).toThrow(/cycle/);
  });
});

describe("lot JC2 — le scorpion", () => {
  const level = room(["scorpion s 12,11 0"], undefined, [
    [9, 11],
    [15, 11],
  ]);
  const p = level.patrollers[0]!;

  it("son cycle est un multiple rond : sa marche et deux arrêts d'au moins la durée prévue", () => {
    expect(p.scorpion).toBe(1);
    expect(p.cycle % SCORPION_ROUND).toBe(0);
    expect(scorpionStop(p)).toBeGreaterThanOrEqual(SCORPION_STOP);
    expect(2 * scorpionStop(p) + enemyCycle(p.c1 - p.c0 + 1)).toBe(p.cycle);
  });

  it("il s'arrête à chaque bout, lève la queue puis dresse son dard", () => {
    const sting = Array.from({ length: p.cycle }, (_, t) => scorpionStinging(p, t));
    expect(sting.filter(Boolean)).toHaveLength(2 * (scorpionStop(p) - SCORPION_WARN));
    const first = sting.indexOf(true);
    expect(enemyBox(p, first).h).toBeGreaterThan(enemyBox(p, first - 1).h);
    expect(enemyBox(p, first).x).toBe(enemyBox(p, first + 10).x);
  });

  it("on l'écrase quand il marche ; le dard dressé tue même par-dessus", () => {
    const drop = (time: number): AttemptState => {
      const box = enemyBox(p, time);
      const s = running(level, 12, 7, time);
      return { ...s, player: { ...s.player, x: box.x - (PLAYER_WIDTH - box.w) / 2, ground: 0, air: 100, vy: 200 } };
    };
    const sting = Array.from({ length: p.cycle }, (_, t) => scorpionStinging(p, t));
    const walking = play(drop(10), level, 0, 40);
    expect(walking.status).toBe(ATTEMPT_RUNNING);
    expect(walking.enemies![0]).not.toBe(0);
    const stung = play(drop(sting.indexOf(true) + 5), level, 0, 40);
    expect(stung.status).toBe(ATTEMPT_DEAD);
    expect(stung.deathCause).toBe(DEATH_SCORPION);
  });
});

describe("lot JC2 — rediffusion", () => {
  it("un essai sur les quatre mécaniques se rejoue à l'identique", () => {
    const level = room(["scorpion s 12,11 0", "statue i g 25,8 960 0", "tourbillon t 18-23 3-11 480 0"], "#".repeat(3) + "%".repeat(4) + "#".repeat(19), [
      [9, 11],
      [15, 11],
      [25, 8],
    ]);
    const inputs: number[] = [];
    for (let k = 0; k < 900; k++) inputs.push((k % 90 < 70 ? INPUT_RIGHT : INPUT_LEFT) | (k % 50 < 20 ? INPUT_JUMP : 0));
    const replay = attemptReplay("desert", inputs, 0, 0, DESERT_VERSION);
    const a = replayFingerprint(level, replay);
    expect(replayFingerprint(level, replay)).toEqual(a);
    expect(encodeReplay(replay).length).toBeGreaterThan(0);
  });
});

describe("lot JC2 — les jours du Désert", () => {
  const first = parseDay("2026-12-21")!;

  it("sur 60 jours à partir de la bascule, les six thèmes sortent dix fois chacun (à un près), sans répétition d'un jour à l'autre ni alternance A B A", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE); // lot VP1 : la bascule du 21/12 de ce test, quel que soit le calendrier réel
    const days = Array.from({ length: 60 }, (_, i) => jumpThemeForDay(first + i));
    for (const theme of JUMP_THEME_NAMES) {
      const n = days.filter((t) => t === theme).length;
      expect(n, theme).toBeGreaterThanOrEqual(9);
      expect(n, theme).toBeLessThanOrEqual(11);
    }
    // La jonction avec les derniers jours à cinq thèmes compte aussi.
    const around = Array.from({ length: 70 }, (_, i) => jumpThemeForDay(first - 10 + i));
    expect(around.filter((t, i) => i > 0 && t === around[i - 1])).toEqual([]);
  });

  it("un jour de Désert pose des morceaux du Désert ; les autres thèmes et les versions d'avant n'en posent aucun", () => {
    calendrierDuCodePartout(); // lot JM4 : la bascule vers g32 vient après ces dates
    let desert = 0;
    // Lot JM3 : le code courant (g31) ne génère que depuis sa bascule (2026-12-27) ; les jours d'avant (g28 à g30) se rendent en version 16, 18 et 19.
    for (let i = 0; i < 24; i++) {
      const day = first + 6 + i;
      const L = dailyLevel(day);
      const mine = L.pieces.filter((q) => desertModuleIds().has(q.id));
      if (L.theme === "desert") {
        desert++;
        expect(L.fallback, L.date).toBe(false);
        expect(mine.length, L.date).toBeGreaterThanOrEqual(2);
      } else expect(mine, L.date).toEqual([]);
    }
    expect(desert).toBeGreaterThanOrEqual(3);
  });
});
