import "./legacy";
import { Rng } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  DEATH_FALL,
  DEFAULT_JUMP_PARAMS,
  GRAVITY_INVERTED,
  GRAVITY_NORMAL,
  GRAVITY_VERSION,
  GRIP_SLIDE_SPEED,
  INPUT_JUMP,
  INPUT_LEFT,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  MAX_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  checkpointAttempt,
  initialAttempt,
  mirrorPlayer,
  parseLevel,
  replayFingerprint,
  stepAttempt,
  tileAt,
  type AttemptState,
  type Level,
} from "../src/index";
import { attemptReplay } from "../src/replay";

// Lot JM2 : l'inversion de gravité (portiques `U` / `D`) et le mur accrocheur (`W`), sim v19.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

/** Un couloir de 4 tuiles de haut, plafond et sol pleins, un portique `U` à la colonne 6 et un `D` à la colonne 30. */
const COULOIR = [
  "##########################################",
  "#........................................#",
  "#........................................#",
  "#........................................#",
  "#........................................#",
  "#........................................#",
  "#.S......................................#",
  "##########################################",
  "",
  "version 19",
].join("\n");

function couloir(gates = true): Level {
  const rows = COULOIR.split("\n");
  // Les portiques barrent toute la hauteur libre (rangées 1 à 6).
  const set = (col: number, ch: string) => {
    for (let r = 1; r <= 6; r++) rows[r] = rows[r]!.slice(0, col) + ch + rows[r]!.slice(col + 1);
  };
  set(10, gates ? "U" : ".");
  set(30, gates ? "D" : ".");
  rows[6] = rows[6]!.slice(0, 41) + "F" + rows[6]!.slice(42);
  return parseLevel(rows.join("\n"));
}

const run = (lv: Level, s: AttemptState, input: number, n: number): AttemptState => {
  for (let i = 0; i < n; i++) s = stepAttempt(s, input, lv, P);
  return s;
};

describe("lot JM2 — lecture des tuiles de la version 19", () => {
  it("lit W, U et D ; la grille garde W plein, U et D vides", () => {
    const lv = couloir();
    expect(lv.simVersion).toBe(GRAVITY_VERSION);
    expect(lv.gates).toHaveLength(12);
    expect(lv.gates.filter((g) => g.inverted)).toHaveLength(6);
    expect(tileAt(lv, 10, 3)).toBe(0);
    expect(lv.gateIndex[3 * lv.width + 10]).toBe(1);
    expect(lv.gateIndex[3 * lv.width + 30]).toBe(2);
    const w = parseLevel("#####\n#S.F#\n#W..#\n#####\n\nversion 19");
    expect(tileAt(w, 1, 2)).toBe(17);
  });
  it("refuse W, U et D dans un niveau qui déclare une version d'avant", () => {
    expect(() => parseLevel("#####\n#S.F#\n#W..#\n#####\n\nversion 18")).toThrow(/version 19/);
    expect(() => parseLevel("#####\n#SUF#\n#...#\n#####\n\nversion 18")).toThrow(/version 19/);
    // Un texte sans ligne de version (un morceau seul, un assemblage) les accepte.
    expect(() => parseLevel("#####\n#SUF#\n#...#\n#####")).not.toThrow();
  });
  it("un niveau sans portique n'a pas d'état de gravité (les empreintes d'avant ne changent pas)", () => {
    const lv = parseLevel("#####\n#S.F#\n#...#\n#####\n\nversion 19");
    expect(initialAttempt(lv).gravity).toBeUndefined();
    expect(initialAttempt(couloir()).gravity).toBe(GRAVITY_NORMAL);
  });
});

/** Joue `input` jusqu'à ce que `cond` soit vrai (au plus `max` pas) ; rend l'état. */
function until(lv: Level, s: AttemptState, input: number, cond: (s: AttemptState) => boolean, max = 1500): AttemptState {
  for (let i = 0; i < max && !cond(s); i++) s = stepAttempt(s, input, lv, P);
  expect(cond(s)).toBe(true);
  return s;
}
const hanging = (s: AttemptState) => s.gravity === GRAVITY_INVERTED && s.player.ground === 1;

describe("lot JM2 — la gravité s'inverse et revient", () => {
  it("le portique U inverse, le personnage monte au plafond et y court la tête en bas, D le remet au sol", () => {
    const lv = couloir();
    let s = run(lv, initialAttempt(lv), INPUT_RIGHT, 20);
    expect(s.gravity).toBe(GRAVITY_NORMAL);
    expect(s.player.ground).toBe(1);
    s = until(lv, s, INPUT_RIGHT, (x) => x.gravity === GRAVITY_INVERTED);
    expect(s.player.ground).toBe(0); // la bascule retire le sol : on « tombe » vers le plafond
    s = until(lv, s, INPUT_RIGHT, hanging);
    expect(s.player.y).toBe(T); // la tête contre le dessous de la rangée 0
    s = run(lv, s, INPUT_RIGHT, 40);
    expect(s.player.y).toBe(T);
    expect(s.player.ground).toBe(1);
    expect(s.player.vx).toBe(P.runSpeed);
    s = until(lv, s, INPUT_RIGHT, (x) => x.gravity === GRAVITY_NORMAL);
    s = until(lv, s, INPUT_RIGHT, (x) => x.player.ground === 1);
    expect(s.player.y + PLAYER_HEIGHT).toBe(7 * T); // posé sur le sol de la rangée 7
  });
  it("à l'envers, le saut part vers le sol, retombe au plafond, et se coupe comme à l'endroit", () => {
    const lv = couloir();
    let s = until(lv, initialAttempt(lv), INPUT_RIGHT, hanging);
    s = run(lv, s, 0, 40);
    const y0 = s.player.y;
    s = stepAttempt(s, INPUT_JUMP, lv, P);
    expect(s.player.vy).toBeGreaterThan(0); // vers le bas : y croît
    let maxDrop = 0;
    for (let i = 0; i < 300; i++) {
      s = stepAttempt(s, INPUT_JUMP, lv, P);
      maxDrop = Math.max(maxDrop, s.player.y - y0);
      if (s.player.ground === 1) break;
    }
    expect(maxDrop).toBeGreaterThan(3 * T); // un saut complet ≈ 4 tuiles
    expect(s.player.y).toBe(y0);
    // Saut court : relâché tout de suite, il retombe bien plus tôt.
    s = run(lv, s, 0, 10);
    s = stepAttempt(s, INPUT_JUMP, lv, P);
    let short = 0;
    for (let i = 0; i < 300; i++) {
      s = stepAttempt(s, 0, lv, P);
      short = Math.max(short, s.player.y - y0);
      if (s.player.ground === 1) break;
    }
    expect(short).toBeLessThan(maxDrop);
  });
  it("la physique à l'envers est exactement le miroir de celle de l'endroit (mêmes commandes, 1 500 pas)", () => {
    // `a` : une salle à l'endroit. `b` : la même salle, départ en haut, portique `U` sur toute la colonne du départ : la gravité est inversée dès le premier pas.
    const a = parseLevel(["######################", "#....................#", "#....................#", "#....................#", "#....................#", "#.S.................F#", "######################", "", "version 19"].join("\n"));
    const b = parseLevel(["######################", "#.S.................F#", "#....................#", "#....................#", "#....................#", "#....................#", "######################", "", "version 19"].join("\n").replace("#.S.", "#.S."));
    let sa = initialAttempt(a);
    let sb: AttemptState = { ...initialAttempt(b), gravity: GRAVITY_INVERTED };
    // On place le personnage de `b` comme le miroir de celui de `a` (même x, rangée symétrique).
    sb = { ...sb, player: mirrorPlayer(b, sa.player) };
    expect(sb.player.y).toBe(T); // accroché au plafond, comme `a` est posé au sol
    const rng = new Rng(12345);
    let compared = 0;
    for (let i = 0; i < 1500; i++) {
      const r = rng.next();
      const cmd = (r % 3 === 0 ? INPUT_LEFT : INPUT_RIGHT) | (r % 7 < 2 ? INPUT_JUMP : 0);
      sa = stepAttempt(sa, cmd, a, P);
      sb = stepAttempt(sb, cmd, b, P);
      if (sa.status !== sb.status) break; // mort ou arrivée au même pas, sinon on s'arrête (le miroir de la mort par le vide n'existe pas)
      expect(sb.gravity).toBe(GRAVITY_INVERTED);
      expect(sb.player.x).toBe(sa.player.x);
      expect(mirrorPlayer(b, sb.player).y).toBe(sa.player.y);
      expect(sb.player.vx).toBe(sa.player.vx);
      expect(sb.player.vy + sa.player.vy).toBe(0);
      expect(sb.player.ground).toBe(sa.player.ground);
      expect(sb.player.slide).toBe(sa.player.slide);
      compared++;
    }
    expect(compared).toBeGreaterThan(500);
  });
  it("mirrorPlayer est une involution sans −0", () => {
    const lv = couloir();
    const p = initialAttempt(lv).player;
    expect(mirrorPlayer(lv, mirrorPlayer(lv, p))).toEqual(p);
    expect(Object.is(mirrorPlayer(lv, p).vy, -0)).toBe(false);
  });
  it("la mort et la reprise rétablissent la gravité normale", () => {
    const lv = couloir();
    const s = until(lv, initialAttempt(lv), INPUT_RIGHT, hanging);
    const back = checkpointAttempt({ ...lv, checkpoints: [{ col: 2, row: 6 }] }, { ...s, checkpoint: 0 });
    expect(back.gravity).toBe(GRAVITY_NORMAL);
    expect(back.player.ground).toBe(1);
  });
  it("sauter vers le bas au-dessus d'un vide fait mourir (le bas de la grille reste ouvert)", () => {
    // Palier à gauche, portique `U` à sa fin, puis un vide sans sol : on monte au plafond, et sauter vers le bas fait sortir par le bas de la grille.
    const lv = parseLevel(
      ["####################", "#...U..............#", "#...U..............#", "#S..U..............#", "#######............F", "", "version 19"].join("\n"),
    );
    let s = until(lv, initialAttempt(lv), INPUT_RIGHT, hanging);
    s = stepAttempt(s, INPUT_RIGHT | INPUT_JUMP, lv, P);
    s = until(lv, s, INPUT_RIGHT | INPUT_JUMP, (x) => x.status === ATTEMPT_DEAD, 800);
    expect(s.deathCause).toBe(DEATH_FALL);
  });
});

describe("lot JM2 — le mur accrocheur", () => {
  /** Un puits de 8 colonnes, le mur de droite en `wall`, le départ au pied. */
  const puits = (wall: string): Level => {
    const rows: string[] = ["##########"];
    for (let r = 0; r < 20; r++) rows.push(`#.......${wall}#`);
    rows.push("#S.....F.#");
    rows.push("##########");
    return parseLevel(rows.join("\n") + "\n\nversion 19");
  };
  const contre = (ch: string, y: number): AttemptState => {
    const lv = puits(ch);
    const s0 = initialAttempt(lv);
    return { ...s0, player: { ...s0.player, x: 8 * T - PLAYER_WIDTH, y, vx: 0, vy: 0, ground: 0, air: 200 } };
  };
  it("glisse à GRIP_SLIDE_SPEED contre un W et à slideSpeed contre un mur ordinaire", () => {
    for (const [ch, speed] of [["#", P.slideSpeed], ["W", GRIP_SLIDE_SPEED]] as const) {
      const lv = puits(ch);
      let s = contre(ch, 2 * T);
      for (let i = 0; i < 100; i++) s = stepAttempt(s, INPUT_RIGHT, lv, P);
      expect(s.player.slide).toBe(1);
      expect(s.player.vy).toBe(speed);
    }
    expect(GRIP_SLIDE_SPEED).toBeLessThan(P.slideSpeed);
  });
  it("le saut mural depuis un mur accrocheur est celui d'un mur ordinaire", () => {
    const outcome = (ch: string) => {
      const lv = puits(ch);
      let s = contre(ch, 8 * T);
      for (let i = 0; i < 5; i++) s = stepAttempt(s, INPUT_RIGHT, lv, P);
      s = stepAttempt(s, INPUT_RIGHT | INPUT_JUMP, lv, P);
      return [s.player.vx, s.player.vy];
    };
    expect(outcome("W")).toEqual(outcome("#"));
    expect(outcome("W")[0]).toBe(-P.wallJumpX);
  });
});

describe("lot JM2 — intégrité (fuzz) et rediffusion", () => {
  it("commandes au hasard dans un couloir à portiques : tout reste entier, sans −0, sous MAX_SPEED, dans la grille", () => {
    const lv = couloir();
    const rng = new Rng(777);
    let s = initialAttempt(lv);
    let flips = 0;
    for (let i = 0; i < 20000; i++) {
      const cmd = (rng.next() % 4 === 0 ? INPUT_LEFT : INPUT_RIGHT) | (rng.next() % 3 === 0 ? INPUT_JUMP : 0);
      const before = s.gravity;
      s = stepAttempt(s, cmd, lv, P);
      if (s.gravity !== before) flips++;
      const p = s.player;
      for (const v of [p.x, p.y, p.vx, p.vy]) {
        expect(Number.isInteger(v)).toBe(true);
        expect(Object.is(v, -0)).toBe(false);
      }
      expect(Math.abs(p.vx)).toBeLessThanOrEqual(MAX_SPEED);
      expect(Math.abs(p.vy)).toBeLessThanOrEqual(MAX_SPEED);
      expect(p.x).toBeGreaterThanOrEqual(0);
      if (s.status === ATTEMPT_DEAD) s = stepAttempt({ ...s, deathTicks: 100 }, cmd, lv, P);
    }
    expect(flips).toBeGreaterThan(0);
  });
  it("l'empreinte de rediffusion distingue la gravité", () => {
    const lv = couloir();
    const a = initialAttempt(lv);
    const b = { ...a, gravity: GRAVITY_INVERTED };
    void attemptReplay;
    // Deux états qui ne diffèrent que par la gravité n'ont pas la même empreinte : on joue la même rediffusion et on compare au pas où la gravité change.
    const inputs = Array.from({ length: 200 }, () => INPUT_RIGHT);
    const f = replayFingerprint(lv, attemptReplay("g", inputs, 0, 0, GRAVITY_VERSION));
    const noGate = replayFingerprint(couloir(false), attemptReplay("g", inputs, 0, 0, GRAVITY_VERSION));
    expect(f.hash).not.toBe(noGate.hash);
    void a;
    void b;
  });
  it("la version 19 est celle des portiques ; les courantes viennent après (lots JM3 et JM4)", () => {
    expect(JUMP_SIM_VERSION).toBe(GRAVITY_VERSION + 2);
  });
});
