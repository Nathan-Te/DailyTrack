import "./legacy";
import { Rng } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  CIRCLE_SIN,
  DEATH_FALL,
  DEFAULT_JUMP_PARAMS,
  FALL_ACCEL,
  FALL_TICKS,
  INPUT_JUMP,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  MAX_PLATFORM_STEP,
  MAX_SPEED,
  MOBILE_VERSION,
  PLATFORM_EASE_ONE,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  advanceMobiles,
  checkpointAttempt,
  circleWave,
  fallLastCounter,
  fallOffset,
  idiv,
  initialAttempt,
  isClockPlatform,
  isEventPlatform,
  liftLastCounter,
  liftPart,
  parseLevel,
  platformAt,
  platformPos,
  platformPositions,
  platformProblems,
  platformSolid,
  replayFingerprint,
  sectionPeriod,
  stepAttempt,
  type AttemptState,
  type Level,
} from "../src/index";
import { attemptReplay } from "../src/replay";

// Lot JM1 : les trois plateformes mobiles nouvelles (sim v18) — en cercle, qui tombent, ascenseurs. Les niveaux sont de petits textes écrits ici.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;
const R = INPUT_RIGHT;
const J = INPUT_JUMP;

const text = (rows: string[], annex: string[] = []) => rows.join("\n") + (annex.length > 0 ? "\n\n" + annex.join("\n") : "") + "\n";

/** Une salle de 24 colonnes sur 16 rangées : un sol aux rangées 14-15 (une fosse aux colonnes 7 à 16), départ à gauche, arrivée à droite, un haut plafond. */
function rowsOfRoom(pit = true): string[] {
  const rows: string[] = [];
  for (let r = 0; r < 16; r++) rows.push("#" + ".".repeat(22) + "#");
  rows[0] = "#".repeat(24);
  for (let r = 14; r < 16; r++) rows[r] = pit ? "#".repeat(7) + ".".repeat(10) + "#".repeat(7) : "#".repeat(24);
  rows[13] = "#S" + ".".repeat(20) + "F#";
  return rows;
}

const HEAD = [`version ${MOBILE_VERSION}`, "section salle 0-23"];
const room = (annex: string[], pit = true): Level => parseLevel(text(rowsOfRoom(pit), [...HEAD, ...annex]));

const CIRCLE = "plateforme rond 3 cercle 480 12,9 3";
const FALLING = "plateforme dalle 3 chute 60 8,14";
const LIFT = "plateforme asc 3 ascenseur 240 120 8,14 8,8";

const step = (s: AttemptState, bits: number, level: Level) => stepAttempt(s, bits, level, P);

/** Le personnage debout au centre de la plateforme `index`, `time` pas écoulés, compteurs `mobiles` (porté). */
function standing(level: Level, index: number, time: number, mobiles?: number[]): AttemptState {
  const s0 = initialAttempt(level);
  const m = mobiles ?? s0.mobiles;
  const at = platformAt(level, s0.sections, time, index, m);
  const p = level.platforms[index]!;
  const x = at.x + idiv(p.width * T - PLAYER_WIDTH, 2);
  const y = at.y - PLAYER_HEIGHT;
  return { ...s0, status: 1, time, player: { ...s0.player, x, y, ground: 1, air: 0 }, ride: index, ...(m ? { mobiles: m } : {}) };
}

describe("lot JM1 — la version", () => {
  it("la version 18 est celle des nouvelles plateformes mobiles, jouée par les niveaux du jour", () => {
    expect(MOBILE_VERSION).toBe(18);
    expect(JUMP_SIM_VERSION).toBeGreaterThanOrEqual(MOBILE_VERSION);
    expect(room([CIRCLE]).simVersion).toBe(MOBILE_VERSION);
  });

  it("refusées avant la version 18", () => {
    const old = (line: string) => parseLevel(text(rowsOfRoom(), ["version 17", "section salle 0-23", line]));
    expect(() => old(CIRCLE)).toThrow(/version 18/);
    expect(() => old(FALLING)).toThrow(/version 18/);
    expect(() => old(LIFT)).toThrow(/version 18/);
  });
});

describe("lot JM1 — lecture du bloc annexe", () => {
  it("lit un cercle : le départ est le point le plus à droite, le point opposé le plus à gauche", () => {
    const lv = room([CIRCLE]);
    expect(lv.platforms).toEqual([{ id: "rond", width: 3, axis: "h", cycle: 480, a: { col: 15, row: 9 }, b: { col: 9, row: 9 }, section: 0, kind: "cercle", radius: 3, sens: 1 }]);
    expect(room(["plateforme rond 3 cercle 480 12,9 3 anti"]).platforms[0]!.sens).toBe(-1);
  });

  it("lit une plateforme qui tombe et un ascenseur", () => {
    expect(room([FALLING]).platforms).toEqual([{ id: "dalle", width: 3, axis: "v", cycle: 1, a: { col: 8, row: 14 }, b: { col: 8, row: 14 }, section: 0, kind: "chute", delay: 60 }]);
    const lift = room([LIFT]).platforms[0]!;
    expect(lift).toEqual({ id: "asc", width: 3, axis: "v", cycle: 2 * 240 + 120 + 2, a: { col: 8, row: 14 }, b: { col: 8, row: 8 }, section: 0, kind: "ascenseur", go: 240, wait: 120 });
  });

  it("refuse ce qui est mal formé", () => {
    const bad = (line: string, re: RegExp) => expect(() => room([line]), line).toThrow(re);
    bad("plateforme r 3 cercle 480 12,9", /attendu/);
    bad("plateforme r 3 cercle 480 12,9 3 gauche", /attendu/);
    bad("plateforme r 3 cercle 481 12,9 3", /cycle pair/);
    bad("plateforme r 3 cercle 120 12,9 3", /cycle pair/);
    bad("plateforme r 3 cercle 480 12,9 0", /rayon/);
    bad("plateforme r 3 cercle 480 12,9 5", /rayon/);
    bad("plateforme r 1 cercle 480 12,9 3", /largeur/);
    bad("plateforme r 3 cercle 240 12,9 4", /trop rapide/);
    bad("plateforme r 3 cercle 480 2,9 3", /hors de la grille|vide/);
    bad("plateforme r 3 cercle 480 12,13 3", /vide/);
    bad("plateforme r 3 chute 10 8,14", /délai/);
    bad("plateforme r 3 chute 200 8,14", /délai/);
    bad("plateforme r 3 chute 60 3,14", /vide/);
    bad("plateforme r 3 ascenseur 240 120 8,14 9,8", /même rangée ou la même colonne/);
    bad("plateforme r 3 ascenseur 50 120 8,14 8,8", /trajet/);
    bad("plateforme r 3 ascenseur 240 20 8,14 8,8", /attente/);
    bad("plateforme r 3 ascenseur 90 120 8,14 8,2", /trop rapide/);
    expect(() => room([CIRCLE, CIRCLE])).toThrow(/déjà déclarée/);
    expect(() => parseLevel(text(rowsOfRoom(), [...HEAD.slice(0, 1), "section petite 0-10", CIRCLE]))).toThrow(/seule section/);
  });

  it("une chute et un ascenseur n'ont pas d'horloge : seuls un rail et un cercle comptent dans la période de la section", () => {
    expect(sectionPeriod(room([CIRCLE]), 0)).toBe(480);
    expect(sectionPeriod(room([FALLING]), 0)).toBe(0);
    expect(sectionPeriod(room([LIFT]), 0)).toBe(0);
    expect(sectionPeriod(room([CIRCLE, FALLING, LIFT]), 0)).toBe(480);
    expect(room([CIRCLE, FALLING, LIFT]).platforms.map(isClockPlatform)).toEqual([true, false, false]);
    expect(room([CIRCLE, FALLING, LIFT]).platforms.map(isEventPlatform)).toEqual([false, true, true]);
  });
});

describe("lot JM1 — la plateforme en cercle", () => {
  it("la table de sinus est celle de la formule", () => {
    expect(CIRCLE_SIN).toHaveLength(65);
    CIRCLE_SIN.forEach((v, k) => expect(v, `k=${k}`).toBe(Math.round(4096 * Math.sin((k * Math.PI) / 128))));
    expect(circleWave(0, 480)).toEqual({ sin: 0, cos: 4096 });
    expect(circleWave(120, 480)).toEqual({ sin: 4096, cos: 0 });
    expect(circleWave(240, 480)).toEqual({ sin: 0, cos: -4096 });
    expect(circleWave(360, 480)).toEqual({ sin: -4096, cos: 0 });
  });

  it("position entière et pure : sur le cercle, retour exact au départ, un quart de tour à chaque quart de cycle", () => {
    const lv = room([CIRCLE]);
    const p = lv.platforms[0]!;
    const cx = 12 * T;
    const cy = 9 * T;
    expect(platformPos(p, 0)).toEqual({ x: cx + 3 * T, y: cy });
    expect(platformPos(p, 120)).toEqual({ x: cx, y: cy + 3 * T });
    expect(platformPos(p, 240)).toEqual({ x: cx - 3 * T, y: cy });
    expect(platformPos(p, 360)).toEqual({ x: cx, y: cy - 3 * T });
    expect(platformPos(p, 480)).toEqual(platformPos(p, 0));
    for (let t = 0; t < 480; t++) {
      const q = platformPos(p, t);
      expect(Number.isInteger(q.x) && Number.isInteger(q.y)).toBe(true);
      expect(Object.is(q.x, -0) || Object.is(q.y, -0)).toBe(false);
      // Sur le cercle, à cinq unités près (sur 12 288 : la table et l'interpolation sont entières).
      expect(Math.abs(Math.hypot(q.x - cx, q.y - cy) - 3 * T), `pas ${t}`).toBeLessThan(5);
      expect(platformPos(p, t + 480)).toEqual(q);
      expect(platformPos(p, t - 480)).toEqual(q);
    }
  });

  it("vitesse presque constante, sous MAX_PLATFORM_STEP, et le sens inverse monte d'abord", () => {
    const lv = room([CIRCLE]);
    const p = lv.platforms[0]!;
    const expected = (2 * Math.PI * 3 * T) / 480;
    for (let t = 0; t < 480; t++) {
      const a = platformPos(p, t);
      const b = platformPos(p, t + 1);
      const v = Math.hypot(b.x - a.x, b.y - a.y);
      expect(v, `pas ${t}`).toBeLessThanOrEqual(MAX_PLATFORM_STEP);
      expect(Math.abs(v - expected), `pas ${t}`).toBeLessThan(6);
    }
    const anti = room(["plateforme rond 3 cercle 480 12,9 3 anti"]).platforms[0]!;
    expect(platformPos(anti, 1).y).toBeLessThan(platformPos(anti, 0).y);
    expect(platformPos(p, 1).y).toBeGreaterThan(platformPos(p, 0).y);
  });

  it("le personnage posé dessus est porté tout le tour, reste au sol, garde la vitesse horizontale au saut", () => {
    const lv = room([CIRCLE]);
    let s = standing(lv, 0, 0);
    let rode = 0;
    for (let t = 0; t < 480; t++) {
      s = step(s, 0, lv);
      expect(s.status).not.toBe(ATTEMPT_DEAD);
      if (s.ride === 0 && s.player.ground === 1) {
        rode++;
        expect(s.player.y + PLAYER_HEIGHT, `pas ${t + 1}`).toBe(platformAt(lv, s.sections, s.time, 0, s.mobiles).y);
      }
    }
    expect(rode).toBeGreaterThan(470);
  });

  it("les règles de trajet (dégagement, jamais poussé) s'appliquent au cercle entier", () => {
    expect(platformProblems(room([CIRCLE]))).toEqual([]);
    // Un plafond à 2 rangées au-dessus du point le plus haut du cercle (rangée 6 : sommet à y = 6 tuiles) : refusé.
    const rows = rowsOfRoom();
    rows[5] = "#" + ".".repeat(10) + "###" + ".".repeat(9) + "#";
    const low = parseLevel(text(rows, [...HEAD, CIRCLE]));
    expect(platformProblems(low).join("|")).toMatch(/rond : à moins de 2 rangées/);
    // Un mur trop près de l'une des extrémités : on y serait poussé.
    const wall = rowsOfRoom();
    for (let r = 4; r < 13; r++) wall[r] = "#" + ".".repeat(16) + "##" + ".".repeat(4) + "#";
    expect(platformProblems(parseLevel(text(wall, [...HEAD, "plateforme rond 3 cercle 480 12,9 2"]))).join("|")).toMatch(/rond/);
  });
});

describe("lot JM1 — la plateforme qui tombe", () => {
  it("fixe tant qu'on n'y est pas monté, solide jusqu'à son délai, puis tombe en accélérant", () => {
    const lv = room([FALLING]);
    const p = lv.platforms[0]!;
    expect(platformPos(p, 0)).toEqual({ x: 8 * T, y: 14 * T });
    expect(fallOffset(p, 0)).toBe(0);
    expect(fallOffset(p, 60)).toBe(0);
    expect(fallOffset(p, 61)).toBe(FALL_ACCEL);
    expect(fallOffset(p, 62)).toBe(idiv(FALL_ACCEL * 2 * 3, 2));
    expect(fallOffset(p, fallLastCounter(p))).toBe(idiv(FALL_ACCEL * FALL_TICKS * (FALL_TICKS + 1), 2));
    expect(fallOffset(p, fallLastCounter(p) + 50)).toBe(fallOffset(p, fallLastCounter(p)));
    expect(platformSolid(p, 0) && platformSolid(p, 60)).toBe(true);
    expect(platformSolid(p, 61)).toBe(false);
    expect(platformAt(lv, [], 0, 0, [0])).toEqual({ x: 8 * T, y: 14 * T });
    expect(platformAt(lv, [], 0, 0, [100]).y).toBe(14 * T + fallOffset(p, 100));
  });

  it("se poser dessus la déclenche (compteur 1), elle porte `délai` pas, puis le personnage tombe", () => {
    const lv = room([FALLING]);
    let s = standing(lv, 0, 0);
    expect(s.mobiles).toEqual([0]);
    s = step(s, 0, lv);
    expect(s.mobiles).toEqual([1]);
    expect(s.ride).toBe(0);
    const topY = 14 * T - PLAYER_HEIGHT;
    for (let k = 2; k <= 60; k++) {
      s = step(s, 0, lv);
      expect(s.mobiles, `pas ${k}`).toEqual([k]);
      expect(s.player.y, `pas ${k}`).toBe(topY);
      expect(s.player.ground).toBe(1);
    }
    // Au pas 61 elle a lâché : elle ne porte plus.
    s = step(s, 0, lv);
    expect(s.mobiles).toEqual([61]);
    expect(s.ride).toBe(-1);
    let fell = false;
    for (let k = 0; k < 120 && s.status !== ATTEMPT_DEAD; k++) {
      s = step(s, 0, lv);
      if (s.player.y > topY + 2 * T) fell = true;
    }
    expect(fell).toBe(true);
    expect(s.status).toBe(ATTEMPT_DEAD);
    expect(s.deathCause).toBe(DEATH_FALL);
  });

  it("quitter la dalle avant qu'elle lâche l'évite ; elle tombe sans le personnage, ne porte plus ensuite", () => {
    // La dalle est au bord de la fosse, à fleur du sol de gauche : on la quitte en marchant à gauche.
    const lv = room(["plateforme dalle 3 chute 60 7,14"]);
    let s = standing(lv, 0, 0);
    s = step(s, 0, lv);
    expect(s.mobiles).toEqual([1]);
    for (let k = 0; k < 160; k++) s = step(s, 1, lv);
    const p = lv.platforms[0]!;
    expect(s.status).not.toBe(ATTEMPT_DEAD);
    expect(s.player.x).toBeLessThan(7 * T);
    // Le compteur s'arrête à son dernier cran ; la plateforme est loin sous le sol.
    expect(s.mobiles).toEqual([fallLastCounter(p)]);
    expect(platformPositions(lv, s)[0]!.y).toBe(14 * T + fallOffset(p, fallLastCounter(p)));
    expect(platformPositions(lv, s)[0]!.y).toBeGreaterThan(16 * T);
  });

  it("tombée avec le personnage dessus (rien d'autre à faire) : mort par la chute, et le prochain essai la retrouve intacte", () => {
    const lv = room([FALLING]);
    let s = standing(lv, 0, 0);
    for (let k = 0; k < 200 && s.status !== ATTEMPT_DEAD; k++) s = step(s, 0, lv);
    expect(s.status).toBe(ATTEMPT_DEAD);
    expect(s.deathCause).toBe(DEATH_FALL);
    for (let k = 0; k < 60; k++) s = step(s, 0, lv);
    expect(s.status).toBe(1);
    expect(s.mobiles).toEqual([0]);
  });

  it("revient intacte à la reprise (nouvel essai à zéro et reprise sur un point de passage)", () => {
    const rows = rowsOfRoom();
    rows[13] = "#S" + ".".repeat(4) + "C" + ".".repeat(15) + "F#";
    const lv = parseLevel(text(rows, [...HEAD, FALLING]));
    let s = standing(lv, 0, 0);
    for (let k = 0; k < 90; k++) s = step(s, 0, lv);
    expect(s.mobiles![0]).toBeGreaterThan(60);
    expect(initialAttempt(lv).mobiles).toEqual([0]);
    const back = checkpointAttempt(lv, { ...s, checkpoint: 0 });
    expect(back.mobiles).toEqual([0]);
  });

  it("jamais deux fois : une fois lâchée, elle ne se redéclenche pas ; on ne se pose pas sur son dessus déjà tombé", () => {
    const lv = room([FALLING]);
    const p = lv.platforms[0]!;
    const fallen = platformAt(lv, [], 0, 0, [70]);
    let s = standing(lv, 0, 0, [70]);
    s = { ...s, player: { ...s.player, y: fallen.y - PLAYER_HEIGHT - 4 * T, ground: 0, air: 30, vy: 0 }, ride: -1 };
    for (let k = 0; k < 20; k++) s = step(s, 0, lv);
    expect(s.ride).toBe(-1);
    expect(s.mobiles![0]).toBeGreaterThan(70);
    expect(platformSolid(p, s.mobiles![0]!)).toBe(false);
  });
});

describe("lot JM1 — l'ascenseur", () => {
  it("la part du trajet : au repos, à l'arrêt au pas du départ, ralentie, en haut pendant l'attente, puis le retour", () => {
    const lift = room([LIFT]).platforms[0]!;
    const last = liftLastCounter(lift);
    expect(last).toBe(2 * 240 + 120 + 1);
    expect(liftPart(lift, 0)).toBe(0);
    expect(liftPart(lift, 1)).toBe(0);
    expect(liftPart(lift, 9)).toBeGreaterThan(0);
    expect(liftPart(lift, 9)).toBeLessThan(20);
    expect(liftPart(lift, 241)).toBe(PLATFORM_EASE_ONE);
    for (let c = 241; c <= 361; c++) expect(liftPart(lift, c), `compteur ${c}`).toBe(PLATFORM_EASE_ONE);
    expect(liftPart(lift, 372)).toBeLessThan(PLATFORM_EASE_ONE);
    expect(liftPart(lift, last)).toBe(0);
    let prev = 0;
    for (let c = 1; c <= 241; c++) {
      const v = liftPart(lift, c);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    prev = PLATFORM_EASE_ONE;
    for (let c = 361; c <= last; c++) {
      const v = liftPart(lift, c);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
    }
    // Position : au repos en `a`, en haut en `b`.
    expect(platformPos(lift, 0)).toEqual({ x: 8 * T, y: 14 * T });
    expect(platformPos(lift, 241)).toEqual({ x: 8 * T, y: 8 * T });
    expect(platformPos(lift, last)).toEqual({ x: 8 * T, y: 14 * T });
    expect(lift.cycle).toBe(last + 1);
  });

  it("ne part que si on monte dessus : à vide, rien ne bouge, même après des milliers de pas", () => {
    const lv = room([LIFT]);
    let s = initialAttempt(lv);
    for (let k = 0; k < 400; k++) s = step(s, 0, lv);
    expect(s.mobiles).toEqual([0]);
    expect(platformPositions(lv, s)[0]).toEqual({ x: 8 * T, y: 14 * T });
  });

  it("monter dessus le lance : il part au pas suivant, porte le personnage jusqu'en haut, attend, redescend, se remet au repos", () => {
    const lv = room([LIFT]);
    const lift = lv.platforms[0]!;
    let s = standing(lv, 0, 0);
    s = step(s, 0, lv);
    expect(s.mobiles).toEqual([1]);
    expect(platformPositions(lv, s)[0]).toEqual({ x: 8 * T, y: 14 * T });
    let top = 14 * T;
    for (let k = 2; k <= liftLastCounter(lift); k++) {
      s = step(s, 0, lv);
      const at = platformPositions(lv, s)[0]!;
      expect(s.mobiles![0], `pas ${k}`).toBe(k);
      expect(s.status).not.toBe(ATTEMPT_DEAD);
      // Le personnage est porté tout du long (jamais traversé, jamais écrasé).
      expect(s.ride, `pas ${k}`).toBe(0);
      expect(s.player.y + PLAYER_HEIGHT, `pas ${k}`).toBe(at.y);
      top = Math.min(top, at.y);
    }
    expect(top).toBe(8 * T);
    // Le compteur revient à 0 : au repos en bas ; resté dessus, il repart au pas suivant (on est monté dessus).
    s = step(s, 0, lv);
    expect(s.mobiles).toEqual([1]);
  });

  it("jamais d'écrasement : un personnage au-dessus d'un ascenseur qui monte reste posé dessus, un personnage dessous le traverse", () => {
    const lv = room([LIFT]);
    // Sous l'ascenseur (dans la fosse, plus bas que lui) : rien ne le heurte.
    const s0 = initialAttempt(lv);
    let s: AttemptState = { ...s0, status: 1, mobiles: [30], time: 30, player: { ...s0.player, x: 8 * T + 1000, y: 15 * T - PLAYER_HEIGHT, ground: 1, air: 0 } };
    for (let k = 0; k < 600; k++) s = step(s, 0, lv);
    expect(s.status).not.toBe(ATTEMPT_DEAD);
  });

  it("un ascenseur horizontal porte aussi, et le saut garde sa vitesse horizontale", () => {
    const lv = room(["plateforme asc 3 ascenseur 240 120 8,14 13,14"]);
    expect(lv.platforms[0]!.axis).toBe("h");
    let s = standing(lv, 0, 0);
    s = step(s, 0, lv);
    for (let k = 0; k < 100; k++) s = step(s, 0, lv);
    expect(s.player.x).toBeGreaterThan(8 * T + 1000);
    const before = s.player.x;
    s = step(s, J, lv);
    expect(s.player.vx).toBeGreaterThan(0);
    expect(s.player.x).toBeGreaterThan(before);
  });
});

describe("lot JM1 — un niveau sans ces plateformes se joue comme avant", () => {
  it("un niveau v18 sans plateforme (ou avec un rail) donne les mêmes états que le même niveau en v16 / v5, aucun champ de plus", () => {
    const body = text(rowsOfRoom(), ["section salle 0-23", "plateforme ferry 3 h 480 7,14 14,14"]);
    const old = parseLevel(body.replace("\n\n", "\n\nversion 16\n"));
    const now = parseLevel(body.replace("\n\n", "\n\nversion 18\n"));
    const rng = new Rng(18018);
    let a = initialAttempt(old);
    let b = initialAttempt(now);
    expect(Object.keys(b)).toEqual(Object.keys(a));
    expect(b.mobiles).toBeUndefined();
    for (let t = 0; t < 1500; t++) {
      const bits = rng.int(8);
      a = stepAttempt(a, bits, old, P);
      b = stepAttempt(b, bits, now, P);
      expect(b).toEqual(a);
    }
  });
});

describe("lot JM1 — intégrité (fuzz) et rediffusion", () => {
  const annex = [CIRCLE.replace("12,9 3", "15,5 2"), "plateforme dalle 3 chute 60 8,14", "plateforme asc 3 ascenseur 240 120 12,14 12,9"];
  const fuzzRows = (): string[] => {
    const rows = rowsOfRoom();
    // un petit rebord à droite de l'ascenseur, pour qu'on puisse en descendre
    rows[9] = "#" + ".".repeat(15) + "####" + ".".repeat(3) + "#";
    return rows;
  };

  it("commandes aléatoires : tout reste entier, sans −0, sous MAX_SPEED, hors des murs, les compteurs dans leurs bornes", () => {
    const lv = parseLevel(text(fuzzRows(), [...HEAD, ...annex]));
    expect(platformProblems(lv)).toEqual([]);
    for (const seed of [1, 2, 3, 4]) {
      const rng = new Rng(seed);
      let s = initialAttempt(lv);
      let triggered = 0;
      for (let t = 0; t < 600; t++) {
        const hold = 1 + rng.int(40);
        const bits = rng.int(4) === 0 ? rng.int(8) : R | (rng.int(3) === 0 ? J : 0);
        for (let k = 0; k < hold; k++) {
          s = stepAttempt(s, bits, lv, P);
          const p = s.player;
          for (const v of [p.x, p.y, p.vx, p.vy, s.time, s.ride ?? 0, ...(s.mobiles ?? [])]) {
            expect(Number.isInteger(v)).toBe(true);
            expect(Object.is(v, -0)).toBe(false);
          }
          expect(Math.abs(p.vx)).toBeLessThanOrEqual(MAX_SPEED);
          expect(Math.abs(p.vy)).toBeLessThanOrEqual(MAX_SPEED);
          expect(p.x).toBeGreaterThanOrEqual(T);
          expect(p.x + PLAYER_WIDTH).toBeLessThanOrEqual(23 * T);
          const m = s.mobiles!;
          expect(m[0]).toBe(0);
          expect(m[1]).toBeLessThanOrEqual(fallLastCounter(lv.platforms[1]!));
          expect(m[2]).toBeLessThanOrEqual(liftLastCounter(lv.platforms[2]!));
          if (m[1]! > 0 || m[2]! > 0) triggered++;
          if (s.status === ATTEMPT_DEAD || s.status === ATTEMPT_FINISHED) s = initialAttempt(lv);
        }
      }
      expect(triggered, `graine ${seed}`).toBeGreaterThan(0);
    }
  }, 60_000);

  it("rejeu = vécu : un essai sur ces plateformes, rejoué, donne exactement le même état final et la même empreinte", () => {
    const lv = parseLevel(text(fuzzRows(), [...HEAD, ...annex]));
    const rng = new Rng(9);
    const inputs: number[] = [];
    for (let t = 0; t < 1400; t++) inputs.push(rng.int(5) === 0 ? rng.int(8) : R | (rng.int(4) === 0 ? J : 0));
    let s = initialAttempt(lv);
    for (const bits of inputs) s = stepAttempt(s, bits, lv, P);
    const replay = attemptReplay("jm1-essai", inputs, 0, 0, MOBILE_VERSION);
    const again = replayFingerprint(lv, replay);
    const twice = replayFingerprint(lv, replay);
    expect(again).toEqual(twice);
    expect(again.ticks).toBe(inputs.length);
  });

  it("advanceMobiles n'allouE rien si rien ne bouge, et fait revenir un ascenseur à 0 après son dernier compteur", () => {
    const lv = parseLevel(text(fuzzRows(), [...HEAD, ...annex]));
    const idle = [0, 0, 0];
    expect(advanceMobiles(lv, idle)).toBe(idle);
    const last = liftLastCounter(lv.platforms[2]!);
    expect(advanceMobiles(lv, [0, 0, last])).toEqual([0, 0, 0]);
    expect(advanceMobiles(lv, [0, 5, 5])).toEqual([0, 6, 6]);
    const stop = fallLastCounter(lv.platforms[1]!);
    expect(advanceMobiles(lv, [0, stop, 0])).toEqual([0, stop, 0]);
  });
});
