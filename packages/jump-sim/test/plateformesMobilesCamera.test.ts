import "./legacy";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_JUMP_PARAMS,
  INPUT_JUMP,
  INPUT_RIGHT,
  MOBILE_VERSION,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  idiv,
  initialAttempt,
  parseLevel,
  platformAt,
  stepAttempt,
  type AttemptState,
  type Level,
} from "../src/index";
import { extremesGeometrie } from "../src/vueGeometrie";

// Lot JM1 — la caméra du niveau du jour (JCG11) suit les trajets portés : elle prolonge le vol avec la vraie physique, donc avec la plateforme qui bouge. Une plateforme est au même état dans l'estimation que dans la partie.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

function column(): Level {
  const rows: string[] = [];
  for (let r = 0; r < 24; r++) rows.push("#" + ".".repeat(10) + "#");
  rows[0] = "#".repeat(12);
  rows[23] = "#".repeat(12);
  rows[22] = "#S" + ".".repeat(8) + "F#";
  // Un ascenseur de 6 rangées, de la rangée 14 à la rangée 8, au milieu.
  return parseLevel(rows.join("\n") + `\n\nversion ${MOBILE_VERSION}\nsection salle 0-11\nplateforme asc 3 ascenseur 240 60 4,14 4,8\n`);
}

/** Debout sur l'ascenseur au compteur `c`, qui vient de sauter (en l'air, vitesse vers le haut). */
function jumpFromLift(level: Level, c: number): { a: AttemptState; cx: number; cy: number } {
  const s0 = initialAttempt(level);
  const mobiles = [c];
  const at = platformAt(level, s0.sections, 100, 0, mobiles);
  const x = at.x + idiv(3 * T - PLAYER_WIDTH, 2);
  const y = at.y - PLAYER_HEIGHT;
  const standing: AttemptState = { ...s0, status: 1, time: 100, mobiles, player: { ...s0.player, x, y, ground: 1, air: 0 }, ride: 0 };
  const a = stepAttempt(standing, INPUT_JUMP | INPUT_RIGHT, level, P);
  return { a, cx: (a.player.x + PLAYER_WIDTH / 2) / T, cy: -(a.player.y + PLAYER_HEIGHT / 2) / T };
}

describe("lot JM1 — la caméra anticipe sur une plateforme qui porte", () => {
  const level = column();

  it("depuis un ascenseur qui descend, la caméra voit le personnage retomber plus bas : la plateforme l'emmène avec elle (une plateforme figée donnerait le bas du saut)", () => {
    const go = level.platforms[0]!.go!;
    const down = 1 + go + level.platforms[0]!.wait! + idiv(go, 2);
    const { a, cx, cy } = jumpFromLift(level, down);
    expect(a.player.ground).toBe(0);
    const e = extremesGeometrie(level, a, P, cx, cy)!;
    expect(e).not.toBeNull();
    // Le saut dure environ une demi-seconde : l'ascenseur, à pleine vitesse, descend de plusieurs tuiles pendant ce temps.
    expect(e.ymin).toBeLessThan(cy - 1);
  });

  it("depuis un ascenseur qui monte, le saut est plus haut que le bas du départ (il retombe sur la plateforme montée)", () => {
    const up = 1 + idiv(level.platforms[0]!.go!, 2);
    const { a, cx, cy } = jumpFromLift(level, up);
    const e = extremesGeometrie(level, a, P, cx, cy)!;
    expect(e.ymax).toBeGreaterThan(cy);
    expect(e.ymin).toBeGreaterThanOrEqual(cy - 0.01);
  });
});
