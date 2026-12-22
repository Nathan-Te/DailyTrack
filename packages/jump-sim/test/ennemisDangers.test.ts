import "./legacy";
import { Rng } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  BOULDER_SIZE,
  CHAIN_DELAY,
  CHAIN_STEP,
  DEATH_BOULDER,
  DEATH_FLYER,
  DEATH_HOPPER,
  DEATH_NAMES,
  DEATH_SPIKY,
  DEFAULT_JUMP_PARAMS,
  ENEMY_ALIVE,
  ENEMY_SIZE,
  ENEMY_STOMPED,
  GRAVITY_INVERTED,
  HAZARD_VERSION,
  HOP_TICKS,
  INPUT_JUMP,
  INPUT_LEFT,
  INPUT_RIGHT,
  MAX_SPEED,
  MODULES,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  boulderAges,
  boulderBox,
  dailyLevel,
  diveOffset,
  enemyAt,
  hazardFamilies,
  hazardModuleIds,
  hasHazardDay,
  hopOffset,
  initialAttempt,
  parseLevel,
  stepAttempt,
  tileAt,
  HAZARD_FAMILIES,
  HAZARD_MAX_PIECES,
  HAZARD_RELAX_AT,
  type AttemptState,
  type Level,
  calendrierDuCodePartout,
  generatorOfSim,
} from "../src/index";

// Lot JM3 : les nouveaux ennemis (volant, sauteur, épineux), les boulets qui roulent et les sols qui s'effondrent en chaîne, sim v20.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

/** Une salle de 30 × 8, sol en rangée 7, avec les lignes d'annexe données. */
function salle(annexe: string[], edit: (rows: string[]) => void = () => {}, version = HAZARD_VERSION): Level {
  const rows = ["#".repeat(30), ...Array.from({ length: 6 }, () => `#${".".repeat(28)}#`), "#".repeat(30)];
  rows[6] = "#.S" + ".".repeat(24) + "F.#";
  edit(rows);
  return parseLevel([...rows, "", "section salle 1-28", ...annexe, `version ${version}`].join("\n"));
}

const put = (rows: string[], col: number, row: number, ch: string) => {
  rows[row] = rows[row]!.slice(0, col) + ch + rows[row]!.slice(col + 1);
};

/** L'essai en marche, le personnage posé à la main (coin haut-gauche, unités). */
function at(level: Level, x: number, y: number, extra: Partial<AttemptState["player"]> = {}): AttemptState {
  const s = stepAttempt(initialAttempt(level), INPUT_RIGHT, level, P);
  return { ...s, player: { ...s.player, x, y, vx: 0, vy: 0, ground: 0, ...extra } };
}

/** Le personnage lâché juste au-dessus de l'ennemi `i`, en chute. */
function above(level: Level, i: number): AttemptState {
  const s = at(level, 0, 0);
  const b = enemyAt(level, s.sections, s.time, i);
  return { ...s, player: { ...s.player, x: b.x + Math.trunc((b.w - PLAYER_WIDTH) / 2), y: b.y - PLAYER_HEIGHT - 100, vy: 200 } };
}

const run = (lv: Level, s: AttemptState, input: number, n: number): AttemptState => {
  for (let i = 0; i < n && s.status !== ATTEMPT_DEAD; i++) s = stepAttempt(s, input, lv, P);
  return s;
};

describe("lot JM3 — lecture des niveaux", () => {
  const LIGNES = ["volant a vague 8-14 3 1 480 0", "volant b pique 18,2 3 480 0", "sauteur c 12,6 3 360 0", "epineux d 22,6 0", "rocher e g 26,1 360 0 plafond"];

  it("lit les cinq lignes d'annexe et les tuiles « = »", () => {
    const lv = salle(LIGNES, (r) => {
      r[7] = "#".repeat(7) + "=".repeat(4) + "#".repeat(19);
      put(r, 20, 6, "#");
      put(r, 25, 6, "#");
    });
    expect(lv.patrollers.map((p) => p.kind)).toEqual(["volant", "pique", "sauteur", "epineux"]);
    expect(lv.boulders).toHaveLength(1);
    expect(lv.chains).toHaveLength(1);
    expect(lv.chains[0]!.tiles).toHaveLength(4);
  });

  it("les refuse dans un niveau qui déclare une version d'avant", () => {
    for (const ligne of LIGNES) expect(() => salle([ligne], (r) => (put(r, 20, 6, "#"), put(r, 25, 6, "#")), HAZARD_VERSION - 1), ligne).toThrow(/version 20/);
  });

  it("donne un nom à chaque nouvelle mort", () => {
    expect([DEATH_FLYER, DEATH_HOPPER, DEATH_SPIKY, DEATH_BOULDER].map((c) => DEATH_NAMES[c])).toEqual(["volant", "sauteur", "épineux", "rocher"]);
  });
});

describe("lot JM3 — trajets", () => {
  it("le piqué part du perchoir, descend de sa profondeur et remonte", () => {
    expect(diveOffset(3, 0)).toBe(0);
    expect(diveOffset(3, 60)).toBe(3 * T);
    expect(diveOffset(3, 400)).toBe(0);
  });
  it("le bond est une parabole qui revient au sol", () => {
    expect(hopOffset(3, 0)).toBe(0);
    expect(hopOffset(3, HOP_TICKS / 2)).toBe(3 * T);
    expect(hopOffset(3, HOP_TICKS)).toBe(0);
  });
});

describe("lot JM3 — écraser ou mourir", () => {
  const cas = [
    { nom: "volant qui ondule", ligne: "volant a vague 10-14 4 0 480 0", cause: DEATH_FLYER },
    { nom: "volant piqueur", ligne: "volant a pique 12,3 2 960 500", cause: DEATH_FLYER },
    { nom: "sauteur posé", ligne: "sauteur a 12,6 3 960 500", cause: DEATH_HOPPER },
  ];
  for (const c of cas) {
    it(`${c.nom} : on l'écrase par le dessus, il tue de côté`, () => {
      const lv = salle([c.ligne]);
      const stomped = run(lv, above(lv, 0), 0, 3);
      expect(stomped.status).not.toBe(ATTEMPT_DEAD);
      expect(stomped.enemies![0]).toBe(ENEMY_STOMPED);
      expect(stomped.player.vy).toBeLessThan(0);
      const s = at(lv, 0, 0);
      const b = enemyAt(lv, s.sections, s.time, 0);
      const side = run(lv, { ...s, player: { ...s.player, x: b.x - PLAYER_WIDTH + 200, y: b.y } }, 0, 1);
      expect(side.status).toBe(ATTEMPT_DEAD);
      expect(side.deathCause).toBe(c.cause);
    });
  }

  it("l'épineux tue même par le dessus et n'est jamais écrasé", () => {
    const lv = salle(["epineux a 12,6 0"], (r) => (put(r, 10, 6, "#"), put(r, 15, 6, "#")));
    const s = run(lv, above(lv, 0), 0, 3);
    expect(s.status).toBe(ATTEMPT_DEAD);
    expect(s.deathCause).toBe(DEATH_SPIKY);
    expect(s.enemies?.[0] ?? ENEMY_ALIVE).toBe(ENEMY_ALIVE);
  });

  it("la tête en bas : on écrase par « dessous » un ennemi du plafond, et l'épineux y tue", () => {
    const portiques = (r: string[]) => {
      for (let row = 1; row <= 6; row++) put(r, 4, row, "U");
    };
    const inverted = (lv: Level): AttemptState => {
      const s = at(lv, 0, 0);
      const b = enemyAt(lv, s.sections, s.time, 0);
      return { ...s, gravity: GRAVITY_INVERTED, player: { ...s.player, x: b.x + Math.trunc((ENEMY_SIZE - PLAYER_WIDTH) / 2), y: b.y + b.h + 100, vy: -200 } };
    };
    const saute = salle(["sauteur a 12,1 3 960 500 plafond"], portiques);
    const stomped = run(saute, inverted(saute), 0, 3);
    expect(stomped.status).not.toBe(ATTEMPT_DEAD);
    expect(stomped.enemies![0]).toBe(ENEMY_STOMPED);
    const pique = salle(["epineux a 12,1 0 plafond"], (r) => (portiques(r), put(r, 10, 1, "#"), put(r, 15, 1, "#")));
    expect(run(pique, inverted(pique), 0, 3).deathCause).toBe(DEATH_SPIKY);
  });
});

describe("lot JM3 — boulets qui roulent", () => {
  const marches = (r: string[]) => {
    for (let c = 18; c <= 26; c++) put(r, c, 6, "#");
  };
  const lv = salle(["rocher a g 25,5 600 0"], marches);
  const b = lv.boulders[0]!;

  it("roule, dévale la marche et finit sa course contre le mur", () => {
    expect(b.path).toHaveLength(2 * b.flight);
    const first = boulderBox(b, 0);
    const last = boulderBox(b, b.flight - 1);
    expect(first.y + BOULDER_SIZE).toBe(6 * T);
    expect(last.y + BOULDER_SIZE).toBe(7 * T);
    expect(last.x).toBeLessThan(2 * T);
    expect(b.path.every((v) => Number.isInteger(v) && !Object.is(v, -0))).toBe(true);
  });

  it("tue au contact ; on peut le sauter", () => {
    const s0 = at(lv, 0, 0);
    const age = boulderAges(b, s0.time)[0] ?? 0;
    const box = boulderBox(b, age + 1);
    const hit = run(lv, { ...s0, player: { ...s0.player, x: box.x, y: box.y } }, 0, 1);
    expect(hit.deathCause).toBe(DEATH_BOULDER);
    // Posé loin devant lui, le saut lancé à sa rencontre passe par-dessus.
    let s = at(lv, 8 * T, 7 * T - PLAYER_HEIGHT, { ground: 1 });
    let jumped = 0;
    for (let i = 0; i < 500 && s.status !== ATTEMPT_DEAD; i++) {
      const near = boulderAges(b, s.time).some((a) => {
        const d = boulderBox(b, a).x - (s.player.x + PLAYER_WIDTH);
        return d > 0 && d < (5 * T) / 2;
      });
      if (near && jumped === 0) jumped = 40;
      s = stepAttempt(s, jumped > 0 ? INPUT_JUMP | INPUT_RIGHT : 0, lv, P);
      if (jumped > 0) jumped--;
    }
    expect(s.status).not.toBe(ATTEMPT_DEAD);
  });
});

describe("lot JM3 — sols qui s'effondrent en chaîne", () => {
  const lv = salle([], (r) => {
    r[7] = "#".repeat(8) + "=".repeat(6) + "#".repeat(16);
  });

  it("s'y poser déclenche la rangée, qui tombe tuile après tuile, dans l'ordre", () => {
    let s = at(lv, 8 * T, 7 * T - PLAYER_HEIGHT - 10, { vy: 50 });
    expect(s.chains).toEqual([0]);
    while (s.chains![0] === 0) s = stepAttempt(s, 0, lv, P);
    const gone: number[] = [];
    for (let age = 1; age < CHAIN_DELAY + 6 * CHAIN_STEP; age++) {
      // On se tient à l'écart : seule la rangée compte.
      s = stepAttempt({ ...s, player: { ...s.player, x: 2 * T, y: 7 * T - PLAYER_HEIGHT, vy: 0 } }, 0, lv, P);
      for (let k = 0; k < 6; k++) if (gone[k] === undefined && s.tiles[7 * lv.width + 8 + k] === 0) gone[k] = s.chains![0]!;
    }
    expect(gone).toEqual([0, 1, 2, 3, 4, 5].map((k) => CHAIN_DELAY + k * CHAIN_STEP));
  });

  it("courir sans s'arrêter la traverse ; rester dessus fait tomber", () => {
    const start = () => at(lv, 6 * T, 7 * T - PLAYER_HEIGHT, { ground: 1 });
    expect(run(lv, start(), INPUT_RIGHT, 100).status).not.toBe(ATTEMPT_DEAD);
    let s = at(lv, 8 * T, 7 * T - PLAYER_HEIGHT, { ground: 1 });
    s = run(lv, s, 0, 300);
    expect(s.status).toBe(ATTEMPT_DEAD);
  });

  it("tout revient à la mort : la grille du niveau n'est jamais modifiée", () => {
    let s = at(lv, 8 * T, 7 * T - PLAYER_HEIGHT, { ground: 1 });
    s = run(lv, s, 0, 300);
    expect(tileAt(lv, 8, 7)).not.toBe(0);
    expect(initialAttempt(lv).chains).toEqual([0]);
  });
});

describe("lot JM3 — déterminisme et intégrité", () => {
  const lv = salle(["volant a vague 8-14 3 1 480 0", "volant b pique 18,2 3 480 100", "sauteur c 16,6 3 360 0", "epineux d 22,6 0", "rocher e g 26,1 360 0 plafond"], (r) => {
    r[7] = "#".repeat(8) + "=".repeat(6) + "#".repeat(16);
    put(r, 20, 6, "#");
    put(r, 25, 6, "#");
  });

  it("les mêmes commandes donnent les mêmes états, tout entiers et sans « -0 » (fuzz à graine fixe)", () => {
    const play = (seed: number): AttemptState[] => {
      const rng = new Rng(seed);
      const out: AttemptState[] = [];
      let s = initialAttempt(lv);
      let input = INPUT_RIGHT;
      for (let i = 0; i < 3000; i++) {
        if (rng.int(20) === 0) input = rng.pick([0, INPUT_LEFT, INPUT_RIGHT, INPUT_JUMP, INPUT_RIGHT | INPUT_JUMP, INPUT_LEFT | INPUT_JUMP]);
        s = stepAttempt(s, input, lv, P);
        out.push(s);
        if (s.status === ATTEMPT_DEAD) s = initialAttempt(lv);
      }
      return out;
    };
    const a = play(7);
    expect(play(7)).toEqual(a);
    for (const s of a) {
      for (const v of [s.player.x, s.player.y, s.player.vx, s.player.vy, s.time, ...(s.chains ?? []), ...(s.enemies ?? [])]) expect(Number.isInteger(v) && !Object.is(v, -0)).toBe(true);
      expect(Math.abs(s.player.vx)).toBeLessThanOrEqual(MAX_SPEED);
      expect(Math.abs(s.player.vy)).toBeLessThanOrEqual(MAX_SPEED);
    }
  });
});

describe("lot JM3 — le niveau du jour", () => {
  const DAY = 20814; // fin décembre 2026
  const days = Array.from({ length: 14 }, (_, i) => DAY + i);

  it("chaque famille a son morceau de découverte dans le catalogue", () => {
    for (const f of HAZARD_FAMILIES) expect(MODULES.find((m) => m.id === `${f}-decouverte`)?.tags, f).toContain(f);
    expect(hazardModuleIds().size).toBe(16);
  });

  it("un jour sans n'en pose aucun ; un jour avec en pose un à trois", () => {
    calendrierDuCodePartout(generatorOfSim(HAZARD_VERSION)); // la version 20 est rendue telle quelle, quelle que soit la bascule courante
    let avec = 0;
    for (const day of days) {
      const L = dailyLevel(day, null, HAZARD_VERSION);
      const pieces = L.pieces.map((p) => MODULES.find((m) => m.id === p.id)!).filter((m) => hazardModuleIds().has(m.id));
      if (!hasHazardDay(day)) {
        expect(pieces).toHaveLength(0);
        continue;
      }
      // Comme pour les autres capacités : passé `HAZARD_RELAX_AT` tirages sans composition valide, le jour se compose sans.
      if (L.chosen >= HAZARD_RELAX_AT) {
        expect(pieces).toHaveLength(0);
        continue;
      }
      avec++;
      expect(pieces.length).toBeGreaterThanOrEqual(1);
      expect(pieces.length).toBeLessThanOrEqual(HAZARD_MAX_PIECES);
      const known = new Set<string>();
      for (const m of pieces) {
        const families = hazardFamilies(m.tags);
        const unknown = families.filter((f) => !known.has(f));
        if (families.length > 1) expect(unknown.length, m.id).toBeLessThanOrEqual(1);
        for (const f of families) known.add(f);
      }
    }
    expect(avec).toBeGreaterThanOrEqual((days.filter(hasHazardDay).length * 3) / 4);
  });
});
