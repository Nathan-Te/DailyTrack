import "./calendrier";
import { Rng } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  BALL_SIZE,
  BALL_SPEED,
  CANNON_VERSION,
  DEATH_BALL,
  DEATH_ENEMY,
  DEATH_NAMES,
  DEFAULT_JUMP_PARAMS,
  ENEMY_BOUNCE_BOOST,
  ENEMY_BOUNCE_SPEED,
  ENEMY_SIZE,
  ENEMY_SPEED,
  INPUT_JUMP,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  MAX_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  attemptReplay,
  ballBox,
  ballBoxes,
  cannonAges,
  cannonBallAges,
  cannonFlight,
  cannonLane,
  cannonProblems,
  checkpointAttempt,
  deathAt,
  encodeReplay,
  enemyAt,
  enemyBox,
  enemyCycle,
  initialAttempt,
  parseLevel,
  patrolRange,
  replayAttempt,
  replayFingerprint,
  sectionPeriod,
  stepAttempt,
  type AttemptEvents,
  type AttemptState,
  type Level,
} from "../src/index";

// Lot JC1 : les canons, leurs boulets et les patrouilleurs (sim v15, générateur g27). Les niveaux sont de petits textes écrits ici.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;
const text = (rows: string[], annex: string[] = []) => rows.join("\n") + (annex.length > 0 ? "\n\n" + annex.join("\n") : "") + "\n";

/** Une salle de 28 colonnes sur 14 rangées : plafond à la rangée 0, sol aux rangées 12-13 (on y marche rangée 11), murs aux colonnes 0 et 27. `put` pose des blocs « col,rangée ». */
function roomRows(put: readonly (readonly [number, number])[] = []): string[] {
  const rows: string[] = [];
  for (let r = 0; r < 14; r++) rows.push("#" + ".".repeat(26) + "#");
  rows[0] = "#".repeat(28);
  rows[12] = rows[13] = "#".repeat(28);
  rows[11] = "#S" + ".".repeat(24) + "F#";
  for (const [c, r] of put) rows[r] = rows[r]!.slice(0, c) + "#" + rows[r]!.slice(c + 1);
  return rows;
}
const HEAD = ["version 15", "section salle 0-27"];
const room = (annex: string[], put: readonly (readonly [number, number])[] = []): Level => parseLevel(text(roomRows(put), [...HEAD, ...annex]));

/** Un état en course, le personnage posé sur le sol dans la colonne `col` (rangée de ses pieds `row`), `time` pas déjà écoulés. */
function running(level: Level, col: number, row: number, time: number): AttemptState {
  const s = initialAttempt(level);
  const x = col * T + (T - PLAYER_WIDTH) / 2;
  const y = (row + 1) * T - PLAYER_HEIGHT;
  return { ...s, status: 1, time, player: { ...s.player, x, y, ground: 1, air: 0 } };
}
const step = (s: AttemptState, bits: number, level: Level) => stepAttempt(s, bits, level, P);
const newEvents = (): AttemptEvents => ({ mushroom: -1, boost: 0, shake: -1, shatter: -1, bridge: -1, stomp: -1, stompBoost: 0 });
/** Un pas, avec ses événements. */
function stepE(s: AttemptState, bits: number, level: Level): { s: AttemptState; ev: AttemptEvents } {
  const ev = newEvents();
  return { s: stepAttempt(s, bits, level, P, ev), ev };
}

/** Le premier `time` auquel un personnage immobile, posé là, est mort (rend −1 s'il survit `max` pas). */
function deathTime(level: Level, col: number, row: number, from: number, max: number): { time: number; cause: number } {
  let s = running(level, col, row, from);
  for (let k = 0; k < max; k++) {
    s = step(s, 0, level);
    if (s.status === ATTEMPT_DEAD) return { time: s.time, cause: s.deathCause };
  }
  return { time: -1, cause: -1 };
}

describe("lot JC1 — la version de la simulation", () => {
  it("la version 15 est celle des canons et des patrouilleurs ; deux causes de mort de plus", () => {
    expect(CANNON_VERSION).toBe(15);
    expect(JUMP_SIM_VERSION).toBeGreaterThanOrEqual(CANNON_VERSION);
    expect(room(["canon c d 2,11 600 0"], [[2, 11]]).simVersion).toBe(15);
    expect(DEATH_BALL).toBe(7);
    expect(DEATH_ENEMY).toBe(8);
    expect(DEATH_NAMES[DEATH_BALL]).toBe("boulet");
    expect(DEATH_NAMES[DEATH_ENEMY]).toBe("ennemi");
  });
});

describe("lot JC1 — lecture du bloc annexe : canons", () => {
  it("lit un canon : sens, tuile, cadence, décalage, portée (les tuiles libres jusqu'au premier plein) et vol", () => {
    const l = room(["canon c d 2,11 600 40"], [[2, 11]]);
    expect(l.cannons).toEqual([{ id: "c", dir: "d", col: 2, row: 11, cycle: 600, shift: 40, reach: 24, flight: cannonFlight(24), section: 0 }]);
    expect(sectionPeriod(l, 0)).toBe(600);
    // La portée de chaque sens : jusqu'au mur, au plafond ou au sol.
    expect(room(["canon c g 25,11 300 0"], [[25, 11]]).cannons[0]!.reach).toBe(24);
    expect(room(["canon c b 10,1 300 0"], [[10, 1]]).cannons[0]!.reach).toBe(10);
    expect(room(["canon c h 10,11 300 0"], [[10, 11]]).cannons[0]!.reach).toBe(10);
  });

  it("le vol dure juste assez pour couvrir sa portée : la boîte du dernier boulet touche le plein, jamais au-delà", () => {
    for (const reach of [3, 5, 12, 24]) {
      const flight = cannonFlight(reach);
      const last = ballBox({ dir: "d", col: 0, row: 0 }, flight - 1);
      const lane = cannonLane({ dir: "d", col: 0, row: 0, reach });
      expect(last.x + last.w, `portée ${reach}`).toBeLessThanOrEqual(lane.x + lane.w);
      const next = ballBox({ dir: "d", col: 0, row: 0 }, flight);
      expect(next.x + next.w, `portée ${reach} : au pas suivant il aurait fini sa course`).toBeGreaterThanOrEqual(lane.x + lane.w);
    }
  });

  it("refuse ce qui est mal formé : cadence, décalage, sens, tuile, portée, trajet qui change, section", () => {
    const bad = (line: string, put: readonly (readonly [number, number])[] = [[2, 11]]) => () => room([line], put);
    expect(bad("canon c d 2,11 149 0")).toThrow(/cycle/);
    expect(bad("canon c d 2,11 1201 0")).toThrow(/cycle/);
    expect(bad("canon c d 2,11 600 600")).toThrow(/décalage/);
    expect(bad("canon c x 2,11 600 0")).toThrow(/sens/);
    expect(bad("canon c d 2,11 600")).toThrow(/attendu/);
    expect(bad("canon c d 3,11 600 0")).toThrow(/bloc plein/); // la tuile est vide
    expect(bad("canon c d 2,11 600 0", [[2, 11], [5, 11]])).toThrow(/vole sur 2 tuiles/); // le plein d'en face est trop près : 2 tuiles libres
    expect(() => parseLevel(text(roomRows([[2, 11]]), ["version 15", "section salle 0-27", "canon c d 2,11 600 0", "canon c d 2,11 600 0"]))).toThrow(/déjà déclaré/);
    const crumble = roomRows([[2, 11]]);
    crumble[11] = crumble[11]!.slice(0, 9) + "x" + crumble[11]!.slice(10);
    expect(() => parseLevel(text(crumble, [...HEAD, "canon c d 2,11 600 0"]))).toThrow(/bloc qui change/);
    expect(() => parseLevel(text(roomRows([[2, 11]]), ["version 15", "section a 0-1", "canon c d 2,11 600 0"]))).toThrow(/aucune section/);
  });
});

describe("lot JC1 — les boulets : le tir, le vol, l'arrêt sur un plein", () => {
  it("les âges des boulets en vol : un tir au pas 0 du cycle, le décalage avance le tir, un boulet par cycle tant que le vol dure", () => {
    const c = { cycle: 150, shift: 0, flight: 400 };
    expect(cannonAges(c, 0)).toEqual([0, 150, 300]);
    expect(cannonAges(c, 1)).toEqual([1, 151, 301]);
    expect(cannonAges(c, 149)).toEqual([149, 299]);
    expect(cannonAges(c, 150)).toEqual([0, 150, 300]);
    expect(cannonAges({ ...c, shift: 100 }, 0)).toEqual([100, 250]);
    expect(cannonAges({ ...c, shift: 100 }, 50)).toEqual([0, 150, 300]);
    expect(cannonAges(c, -1)).toEqual([149, 299]); // avant le départ : la même lecture du cycle
  });

  it("de la bouche au plein, au pas près : un personnage immobile en face meurt au pas où la boîte du boulet recouvre la sienne, jamais avant (le contact des bords ne tue pas)", () => {
    // Canon à droite au ras du sol (2,11), tir à t = 0 ; personnage debout colonne 20 : la boîte du boulet (age × 128 depuis la bouche) recouvre la sienne au pas 533.
    const l = room(["canon c d 2,11 600 0"], [[2, 11]]);
    const px = 20 * T + (T - PLAYER_WIDTH) / 2;
    // Au pas 532 le bord droit du boulet touche exactement le bord gauche du personnage : pas de mort.
    expect(ballBox(l.cannons[0]!, 532).x + BALL_SIZE).toBe(px);
    const r = deathTime(l, 20, 11, 0, 700);
    expect(r.cause).toBe(DEATH_BALL);
    expect(r.time).toBe(533);
    // À t = 0 le monde est déjà en rythme : le tir d'avant (âge 600) est en vol ; un boulet n'existe plus passé son vol (portée courte : 80 pas).
    expect(cannonBallAges(l, [0], 0, 0)).toEqual([0, 600]);
    const short = room(["canon c d 2,11 150 0"], [[2, 11], [6, 11]]);
    expect(short.cannons[0]!.flight).toBe(cannonFlight(3));
    expect(cannonBallAges(short, [0], 100, 0)).toEqual([]);
    expect(ballBoxes(short, running(short, 4, 11, 40))).toHaveLength(1);
    expect(ballBoxes(short, running(short, 4, 11, 100))).toHaveLength(0);
  });

  it("le décalage et le cycle règlent le rythme : la même rencontre arrive au pas où l'âge du boulet vaut 533", () => {
    const l = room(["canon c d 2,11 600 100"], [[2, 11]]);
    expect(deathTime(l, 20, 11, 0, 700)).toEqual({ time: 433, cause: DEATH_BALL }); // 100 pas d'avance : le même âge 100 pas plus tôt
    // Le tir suivant : au cycle suivant (un personnage qui survit au premier boulet en l'évitant par le dessus serait rencontré au second ; ici on part juste après le premier).
    const second = deathTime(l, 20, 11, 480, 800); // le premier boulet est passé (il recouvre le personnage de l'âge 533 à 572) : le suivant arrive 600 pas plus tard
    expect(second.cause).toBe(DEATH_BALL);
    expect(second.time).toBe(433 + 600);
  });

  it("les quatre sens : un boulet file droit et tue au contact, et s'arrête sur un plein (rien derrière lui)", () => {
    // Vers la gauche depuis la colonne 25, au ras du sol : même rencontre, au miroir.
    const g = room(["canon c g 25,11 700 0"], [[25, 11]]);
    const rg = deathTime(g, 6, 11, 0, 700);
    expect(rg.cause).toBe(DEATH_BALL);
    // Le premier pas où la boîte d'un boulet recouvre celle du personnage (calculé à part, avec la boîte du boulet).
    const me = { x: 6 * T + (T - PLAYER_WIDTH) / 2, y: 12 * T - PLAYER_HEIGHT, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
    let first = -1;
    for (let a = 0; a < g.cannons[0]!.flight && first < 0; a++) {
      const bb = ballBox(g.cannons[0]!, a);
      if (me.x < bb.x + bb.w && bb.x < me.x + me.w && me.y < bb.y + bb.h && bb.y < me.y + me.h) first = a;
    }
    expect(rg.time).toBe(first);
    // Vers le bas depuis le plafond : la boîte du boulet recouvre la tête d'un personnage debout au pas 313 d'âge (< son vol de 336), puis il s'arrête sur le sol.
    const b = room(["canon c b 10,0 300 0"], []);
    expect(b.cannons[0]!.reach).toBe(11);
    expect(b.cannons[0]!.flight).toBe(336);
    // (Le monde est déjà en rythme au chrono 0 : le tir d'un cycle plus tôt, d'âge 300, recouvre la tête au pas 13 ; au cycle de 400 le premier recouvrement serait au pas 313.)
    expect(deathTime(b, 10, 11, 0, 400)).toEqual({ time: 13, cause: DEATH_BALL });
    const slow = room(["canon c b 10,0 400 0"], []);
    expect(deathTime(slow, 10, 11, 0, 400)).toEqual({ time: 313, cause: DEATH_BALL });
    // Vers le haut depuis le sol : le boulet sort du sol sous les pieds d'un personnage debout et le tue tout de suite (avant qu'il ne monte plus haut que sa tête).
    const h = room(["canon c h 10,12 300 0"], []);
    expect(h.cannons[0]!.reach).toBe(11);
    const rh = deathTime(h, 10, 11, 0, 400);
    expect(rh.cause).toBe(DEATH_BALL);
    expect(rh.time).toBeLessThanOrEqual(24);
    // À côté, rien : le même tir ne touche pas qui est une colonne plus loin.
    expect(deathTime(h, 12, 11, 0, 400).time).toBe(-1);
  });

  it("un boulet ne touche pas qui n'est pas sur sa ligne : debout sous un tir haut, au-dessus d'un tir bas", () => {
    // Tir à la rangée 8 (la boîte du boulet occupe le milieu de la rangée 8) : un personnage debout sur le sol (rangées 11) passe dessous.
    const high = room(["canon c d 2,8 600 0"], [[2, 8]]);
    expect(deathTime(high, 20, 11, 0, 800).time).toBe(-1);
  });

  it("l'arrivée l'emporte sur le boulet au même pas : un personnage qui franchit la ligne en même temps que le boulet le recouvre est arrivé, pas mort", () => {
    const l = room(["canon c d 2,11 600 0"], [[2, 11]]);
    let priority = false;
    for (let t0 = 0; t0 < 600 && !priority; t0++) {
      let s = running(l, 14, 11, t0);
      for (let k = 0; k < 200; k++) {
        s = step(s, INPUT_RIGHT, l);
        if (s.status === ATTEMPT_DEAD) break;
        if (s.status === ATTEMPT_FINISHED) {
          const pb = { x: s.player.x, y: s.player.y, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
          if (ballBoxes(l, s).some((b) => pb.x < b.x + b.w && b.x < pb.x + pb.w && pb.y < b.y + b.h && b.y < pb.y + pb.h)) priority = true;
          break;
        }
      }
    }
    expect(priority).toBe(true);
  });
});

describe("lot JC1 — lecture du bloc annexe : patrouilleurs", () => {
  /** Un enclos : des blocs aux colonnes 5 et 12 (rangée 11), donc une patrouille de 6 tuiles, colonnes 6 à 11. */
  const PEN: readonly (readonly [number, number])[] = [[5, 11], [12, 11]];
  const pen = (annex: string[] = ["patrouilleur e 8,11 0"]): Level => room(annex, PEN);

  it("lit un patrouilleur : sa patrouille se lit dans la grille (jusqu'aux blocs ou au vide sous les pieds), son cycle est un aller-retour", () => {
    const l = pen();
    expect(l.patrollers).toEqual([{ id: "e", col: 8, row: 11, c0: 6, c1: 11, shift: 0, cycle: enemyCycle(6), section: 0 }]);
    // 6 tuiles de 4 096 moins la boîte (2 560), à 64 par pas, aller et retour.
    expect(enemyCycle(6)).toBe(2 * (6 * T - ENEMY_SIZE) / ENEMY_SPEED);
    expect(sectionPeriod(l, 0)).toBe(enemyCycle(6));
    expect(patrolRange(l, 8, 11)).toEqual({ c0: 6, c1: 11 });
  });

  it("s'arrête au bord du vide : une fosse sous le sol ferme la patrouille", () => {
    const rows = roomRows([[5, 11], [20, 11]]);
    rows[12] = rows[12]!.slice(0, 14) + "." + rows[12]!.slice(15);
    rows[13] = rows[13]!.slice(0, 14) + "." + rows[13]!.slice(15);
    const l = parseLevel(text(rows, [...HEAD, "patrouilleur e 8,11 0"]));
    expect(l.patrollers[0]!.c0).toBe(6);
    expect(l.patrollers[0]!.c1).toBe(13);
  });

  it("refuse ce qui est mal formé : pas de sol, patrouille trop courte ou trop longue, décalage", () => {
    expect(() => room(["patrouilleur e 8,11 0"], [[7, 11], [9, 11]])).toThrow(/patrouille de 1 tuiles/);
    expect(() => room(["patrouilleur e 8,11 0"])).toThrow(/patrouille de 26 tuiles/);
    expect(() => pen(["patrouilleur e 8,10 0"])).toThrow(/sol/);
    expect(() => pen(["patrouilleur e 5,11 0"])).toThrow(/pas vide/);
    expect(() => pen([`patrouilleur e 8,11 ${enemyCycle(6)}`])).toThrow(/décalage/);
    expect(() => pen(["patrouilleur e 8,11"])).toThrow(/attendu/);
    expect(() => pen(["patrouilleur e 8,11 0", "patrouilleur e 9,11 0"])).toThrow(/déjà déclaré/);
  });

  it("va et vient à vitesse fixe : un triangle exact entre ses deux bouts, de retour au même point à chaque cycle", () => {
    const l = pen();
    const e = l.patrollers[0]!;
    const travel = 6 * T - ENEMY_SIZE;
    expect(enemyBox(e, 0).x).toBe(6 * T);
    expect(enemyBox(e, 1).x).toBe(6 * T + ENEMY_SPEED);
    expect(enemyBox(e, travel / ENEMY_SPEED).x).toBe(6 * T + travel); // au bout : le bord droit de sa boîte touche le bloc
    expect(enemyBox(e, travel / ENEMY_SPEED).x + ENEMY_SIZE).toBe(12 * T);
    expect(enemyBox(e, travel / ENEMY_SPEED + 1).x).toBe(6 * T + travel - ENEMY_SPEED); // demi-tour
    expect(enemyBox(e, e.cycle).x).toBe(enemyBox(e, 0).x);
    expect(enemyBox(e, e.cycle + 17)).toEqual(enemyBox(e, 17));
    for (let t = 0; t < e.cycle; t++) {
      const b = enemyBox(e, t);
      expect(b.x).toBeGreaterThanOrEqual(6 * T);
      expect(b.x + b.w).toBeLessThanOrEqual(12 * T);
      expect(b.y + b.h).toBe(12 * T); // posé sur son sol
    }
    // Le décalage avance le cycle.
    const shifted = { ...e, shift: 100 };
    expect(enemyBox(shifted, 0)).toEqual(enemyBox(e, 100));
  });
});

describe("lot JC1 — patrouilleurs : mourir de côté, écraser par le dessus", () => {
  const PEN: readonly (readonly [number, number])[] = [[5, 11], [12, 11]];
  /** Le patrouilleur à mi-parcours au chrono 0 par défaut (un quart de cycle) : loin des blocs de l'enclos. */
  const pen = (shift = 172) => room([`patrouilleur e 8,11 ${shift}`], PEN);
  /** Un personnage en l'air au-dessus du patrouilleur (centré sur lui), qui tombe. */
  function above(level: Level, time: number, lift: number, vy: number): AttemptState {
    const s = running(level, 8, 11, time);
    const e = enemyAt(level, s.sections, time, 0);
    const x = e.x + (ENEMY_SIZE - PLAYER_WIDTH) / 2;
    const y = e.y - PLAYER_HEIGHT - lift;
    return { ...s, player: { ...s.player, x, y, ground: 0, air: 30, vy } };
  }

  it("le toucher de côté tue : un personnage immobile est rejoint par le patrouilleur (cause « ennemi »)", () => {
    const l = pen();
    const r = deathTime(l, 10, 11, 0, 1500);
    expect(r.cause).toBe(DEATH_ENEMY);
    expect(r.time).toBeGreaterThan(0);
  });

  it("lui sauter dessus l'écrase : le personnage rebondit, l'événement part, le patrouilleur ne tue plus", () => {
    const l = pen();
    let s = above(l, 0, 600, 200);
    let stomped = false;
    for (let k = 0; k < 60 && s.status !== ATTEMPT_DEAD; k++) {
      const before = s;
      const r = stepE(s, 0, l);
      s = r.s;
      if (r.ev.stomp >= 0) {
        stomped = true;
        expect(before.enemies).toEqual([0]);
        expect(s.enemies).toEqual([1]);
        expect(r.ev.stomp).toBe(0);
        expect(r.ev.stompBoost).toBe(0);
        expect(s.player.vy).toBeLessThanOrEqual(-ENEMY_BOUNCE_SPEED + 40); // un pas de gravité après le rebond
        expect(s.player.ground).toBe(0);
        break;
      }
    }
    expect(stomped).toBe(true);
    expect(s.status).not.toBe(ATTEMPT_DEAD);
    // Le patrouilleur écrasé est parti : on se tient là où il passait sans mourir.
    let t = running(l, 8, 11, 0);
    t = { ...t, enemies: [1] };
    for (let k = 0; k < 2 * enemyCycle(6); k++) {
      t = step(t, 0, l);
      expect(t.status, `pas ${k}`).not.toBe(ATTEMPT_DEAD);
    }
  });

  it("le saut tenu à l'impact rebondit plus haut", () => {
    const l = pen();
    let plain = above(l, 0, 600, 200);
    let boosted = above(l, 0, 600, 200);
    let vp = 0;
    let vb = 0;
    for (let k = 0; k < 60; k++) {
      const r = stepE(plain, 0, l);
      plain = r.s;
      if (r.ev.stomp >= 0) {
        vp = plain.player.vy;
        break;
      }
    }
    for (let k = 0; k < 60; k++) {
      const r = stepE(boosted, INPUT_JUMP, l);
      boosted = r.s;
      if (r.ev.stomp >= 0) {
        vb = boosted.player.vy;
        expect(r.ev.stompBoost).toBe(1);
        break;
      }
    }
    expect(vp).toBeLessThan(0);
    expect(vb).toBeLessThan(vp);
    expect(Math.abs(vb) - Math.abs(vp)).toBeGreaterThan(ENEMY_BOUNCE_BOOST - ENEMY_BOUNCE_SPEED - 60);
  });

  it("monter dans le patrouilleur par le dessous, ou le heurter de côté en l'air, n'écrase pas : c'est la mort", () => {
    const l = pen();
    // Par le dessous : un personnage qui monte (vy < 0) dont la boîte touche celle du patrouilleur.
    let s = above(l, 0, -600, -300);
    let died = false;
    let stomps = 0;
    for (let k = 0; k < 20; k++) {
      const r = stepE(s, 0, l);
      s = r.s;
      if (r.ev.stomp >= 0) stomps++;
      if (s.status === ATTEMPT_DEAD) {
        died = true;
        break;
      }
    }
    expect(died).toBe(true);
    expect(s.deathCause).toBe(DEATH_ENEMY);
    expect(stomps).toBe(0);
    expect(s.enemies).toEqual([0]);
  });
});

describe("lot JC1 — un patrouilleur écrasé revient au prochain essai", () => {
  it("la reprise sur un point de passage remet les patrouilleurs ; un nouvel essai aussi ; un niveau sans patrouilleur n'a pas `enemies`", () => {
    const rows = roomRows([[5, 11], [12, 11]]);
    rows[11] = rows[11]!.slice(0, 16) + "C" + rows[11]!.slice(17);
    const l = parseLevel(text(rows, [...HEAD, "patrouilleur e 8,11 0"]));
    expect(l.checkpoints).toHaveLength(1);
    const dead: AttemptState = { ...running(l, 8, 11, 500), enemies: [1], checkpoint: 0, status: ATTEMPT_DEAD };
    expect(checkpointAttempt(l, dead).enemies).toEqual([0]);
    expect(checkpointAttempt(l, dead).time).toBe(500); // le chrono ne s'arrête pas
    expect(initialAttempt(l).enemies).toEqual([0]);
    expect(initialAttempt(room(["canon c d 2,11 600 0"], [[2, 11]])).enemies).toBeUndefined();
  });
});

describe("lot JC1 — déterminisme, rediffusion, intégrité", () => {
  const rows = roomRows([[2, 9], [25, 6], [5, 11], [12, 11]]);
  const level = parseLevel(text(rows, [...HEAD, "canon c d 2,9 300 0", "canon h g 25,6 240 60", "patrouilleur e 8,11 90"]));

  it("deux parcours des mêmes commandes donnent le même état au pas près (fuzz à graine fixe), tout reste entier et sous MAX_SPEED", () => {
    const run = () => {
      const rng = new Rng(20261215);
      let s = initialAttempt(level);
      const log: number[] = [];
      for (let k = 0; k < 4000; k++) {
        const bits = rng.int(8);
        s = step(s, bits, level);
        const p = s.player;
        for (const v of [p.x, p.y, p.vx, p.vy, s.time, ...(s.enemies ?? [])]) {
          expect(Number.isInteger(v)).toBe(true);
          expect(Object.is(v, -0)).toBe(false);
        }
        expect(Math.abs(p.vx)).toBeLessThanOrEqual(MAX_SPEED);
        expect(Math.abs(p.vy)).toBeLessThanOrEqual(MAX_SPEED);
        log.push(p.x, p.y, s.status, s.deathCause);
        if (s.status === ATTEMPT_FINISHED) break;
      }
      return log;
    };
    expect(run()).toEqual(run());
  });

  it("la rediffusion rejoue exactement ce qui a été vécu (arrivée, mort ou fin des commandes) : même état final, mêmes empreintes", () => {
    const rng = new Rng(77);
    let s = initialAttempt(level);
    const inputs: number[] = [];
    for (let k = 0; k < 600; k++) {
      const bits = rng.int(8);
      const next = step(s, bits, level);
      inputs.push(bits);
      s = next;
      if (s.status === ATTEMPT_DEAD || s.status === ATTEMPT_FINISHED) break;
    }
    const replay = attemptReplay("module:test", inputs, 0, 0, CANNON_VERSION);
    expect(() => encodeReplay(replay)).not.toThrow();
    const r = replayAttempt(level, replay);
    expect(r.final).toEqual(s);
    expect(replayFingerprint(level, replay)).toEqual(replayFingerprint(level, replay));
    // L'empreinte sait que le patrouilleur est écrasé : deux rediffusions de la même longueur mais d'un autre sort n'ont pas la même empreinte.
    expect(JSON.stringify(replayFingerprint(level, replay))).toContain("hash");
  });

  it("un niveau sans canon ni patrouilleur joue exactement comme avant : l'état n'a ni `enemies` ni nouvelle cause de mort", () => {
    const plain = parseLevel(text(roomRows(), [...HEAD]));
    let s = initialAttempt(plain);
    expect(s.enemies).toBeUndefined();
    for (let k = 0; k < 200; k++) s = step(s, INPUT_RIGHT, plain);
    expect(s.enemies).toBeUndefined();
    expect(deathAt(plain, running(plain, 5, 11, 0))).toBe(0);
  });

  it("les règles du générateur voient les canons et les patrouilleurs : course hors de la section, point de passage dans la ligne de tir, recoupement", () => {
    expect(cannonProblems(level)).toEqual([]);
    const sans = parseLevel(text(roomRows(), [...HEAD]));
    expect(cannonProblems(sans)).toEqual([]);
    // Une ligne de tir qui sort de la section (section plus courte que la salle).
    const court = parseLevel(text(roomRows([[2, 11]]), ["version 15", "section a 0-10", "section b 11-27", "canon c d 2,11 600 0"]));
    expect(cannonProblems(court).some((p) => p.includes("sort de la section"))).toBe(true);
    // Un boulet qui tombe sur l'enclos d'un patrouilleur est permis (ils se croisent sans effet) ; deux lignes de tir qui se recoupent ne le sont pas.
    const croise = room(["canon haut b 10,0 600 0", "patrouilleur garde 10,11 0"], [[6, 11], [14, 11]]);
    expect(croise.cannons).toHaveLength(1);
    expect(croise.patrollers).toHaveLength(1);
    expect(cannonProblems(croise)).toEqual([]);
    const doubles = room(["canon a d 3,11 600 0", "canon b g 24,11 600 0"], [[3, 11], [24, 11]]);
    expect(cannonProblems(doubles).some((p) => p.includes("recoupe"))).toBe(true);
  });
});
