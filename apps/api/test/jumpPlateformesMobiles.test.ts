import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  DEATH_FALL,
  DEATH_NAMES,
  DEFAULT_JUMP_PARAMS,
  MOBILE_VERSION,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  idiv,
  initialAttempt,
  parseLevel,
  platformAt,
  stepAttempt,
  tileOf,
  type AttemptState,
} from "@cdj/jump-sim";
import { buildDeathMap, type StoredLife } from "../src/jumpLives";

// Lot JM1 : le Carnage compte les morts des nouvelles plateformes. Une dalle qui lâche ne tue pas : le personnage tombe, et la mort est la **chute** (`DEATH_FALL`), déjà comptée par la carte des morts.

const T = UNITS_PER_TILE;

const rows = (): string[] => {
  const r: string[] = [];
  for (let k = 0; k < 16; k++) r.push("#" + ".".repeat(22) + "#");
  r[0] = "#".repeat(24);
  for (let k = 14; k < 16; k++) r[k] = "#".repeat(7) + ".".repeat(10) + "#".repeat(7);
  r[13] = "#S" + ".".repeat(20) + "F#";
  return r;
};
const level = parseLevel(rows().join("\n") + `\n\nversion ${MOBILE_VERSION}\nsection salle 0-23\nplateforme dalle 3 chute 60 10,14\n`);

describe("le Carnage et les plateformes mobiles (lot JM1)", () => {
  it("une dalle qui lâche sous le personnage le fait tomber dans le vide : la mort est une « chute », comptée par la carte des morts", () => {
    const s0 = initialAttempt(level);
    const at = platformAt(level, s0.sections, 0, 0, s0.mobiles);
    let s: AttemptState = {
      ...s0,
      status: 1,
      player: { ...s0.player, x: at.x + idiv(3 * T - PLAYER_WIDTH, 2), y: at.y - PLAYER_HEIGHT, ground: 1, air: 0 },
      ride: 0,
    };
    for (let t = 0; t < 400 && s.status !== ATTEMPT_DEAD; t++) s = stepAttempt(s, 0, level, DEFAULT_JUMP_PARAMS);
    expect(s.status).toBe(ATTEMPT_DEAD);
    expect(s.deathCause).toBe(DEATH_FALL);
    expect(DEATH_NAMES[s.deathCause]).toBe("chute");

    const [col, row] = [tileOf(s.deathX), tileOf(s.deathY)];
    const life: StoredLife = ["h", col, row, s.deathCause, 0, "r"];
    const map = buildDeathMap([{ lives: [life, life] }]);
    expect(map.deaths).toBe(2);
    expect(map.tiles).toEqual([[col, row, 2, DEATH_FALL]]);
  });
});
