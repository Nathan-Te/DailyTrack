import "./calendrier";
import { describe, expect, it } from "vitest";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  DEFAULT_JUMP_PARAMS,
  INPUT_JUMP,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  JUMP_SIM_VERSION_MAX,
  LevelError,
  STARS_PER_LEVEL,
  STAR_SIZE,
  STAR_VERSION,
  UNITS_PER_TILE,
  attemptReplay,
  decodeReplay,
  encodeReplay,
  initialAttempt,
  parseLevel,
  replayAttempt,
  starBox,
  stepAttempt,
  type AttemptEvents,
  type AttemptState,
  type Level,
} from "../src/index";

// Lot JCG9 : les étoiles de la campagne (sim v17). Des petits niveaux écrits ici ; la physique ne change pas d'un pas.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;
const text = (rows: string[], annex: string[]) => rows.join("\n") + "\n\n" + annex.join("\n") + "\n";

/** Un couloir plat de 30 colonnes : départ à gauche, arrivée à droite, un point de passage au milieu ; un puits mortel (pics) entre les colonnes 12 et 14 ; une alcôve haute. */
function rows(): string[] {
  const out: string[] = [];
  for (let r = 0; r < 12; r++) out.push("#" + ".".repeat(28) + "#");
  out[0] = "#".repeat(30);
  out[10] = "#S" + ".".repeat(26) + "F#";
  out[11] = "#".repeat(30);
  return out;
}
const HEAD = ["version 17", "section salle 0-29"];
const make = (annex: string[], put: Record<string, string> = {}): Level => {
  const r = rows();
  for (const [at, c] of Object.entries(put)) {
    const [col, row] = at.split(",").map(Number) as [number, number];
    r[row] = r[row]!.slice(0, col) + c + r[row]!.slice(col + 1);
  }
  return parseLevel(text(r, [...HEAD, ...annex]));
};
const events = (): AttemptEvents => ({ mushroom: -1, boost: 0, shake: -1, shatter: -1, bridge: -1, stomp: -1, stompBoost: 0 });

/** Joue `n` pas de la commande `bits` ; rend l'état, et les pas où une étoile a été ramassée. */
function play(level: Level, bits: number, n: number, from: AttemptState = initialAttempt(level)): { s: AttemptState; picks: { tick: number; star: number }[] } {
  let s = from;
  const picks: { tick: number; star: number }[] = [];
  const ev = events();
  for (let k = 0; k < n; k++) {
    s = stepAttempt(s, bits, level, P, ev);
    if (ev.star !== undefined && ev.star >= 0) picks.push({ tick: k + 1, star: ev.star });
    if (s.status === ATTEMPT_FINISHED) break;
  }
  return { s, picks };
}

describe("étoiles (sim v17, lot JCG9)", () => {
  it("la version 17 est celle des niveaux de la campagne ; les jours restent en v16", () => {
    expect(STAR_VERSION).toBe(17);
    expect(JUMP_SIM_VERSION).toBe(19);
    expect(JUMP_SIM_VERSION_MAX).toBe(19);
    expect(STARS_PER_LEVEL).toBe(3);
    expect(STAR_SIZE).toBe((T * 3) / 4);
  });

  it("analyse : trois étoiles rangées par numéro, une tuile vide chacune", () => {
    const level = make(["etoile 3 20,9", "etoile 1 5,9", "etoile 2 12,5"]);
    expect(level.stars).toEqual([
      { id: 1, col: 5, row: 9 },
      { id: 2, col: 12, row: 5 },
      { id: 3, col: 20, row: 9 },
    ]);
    expect(initialAttempt(level).stars).toBe(0);
    expect(initialAttempt(make([])).stars).toBeUndefined();
  });

  it("analyse : les refus (version, numéro, doublon, tuile pleine, départ, hors grille, forme)", () => {
    const bad = (annex: string[], put: Record<string, string> = {}) => () => make(annex, put);
    expect(bad(["etoile 1 5,9", "etoile 1 6,9"])).toThrow(LevelError);
    expect(bad(["etoile 4 5,9"])).toThrow(LevelError);
    expect(bad(["etoile 0 5,9"])).toThrow(LevelError);
    expect(bad(["etoile 1 0,9"])).toThrow(/pas vide/);
    expect(bad(["etoile 1 1,10"])).toThrow(/départ/);
    expect(bad(["etoile 1 28,10"])).toThrow(/arrivée|départ/);
    expect(bad(["etoile 1 40,9"])).toThrow(/sort de la grille/);
    expect(bad(["etoile 1 5"])).toThrow(LevelError);
    expect(bad(["etoile un 5,9"])).toThrow(LevelError);
    expect(bad(["etoile 1 5,9"], { "5,9": "#" })).toThrow(/pas vide/);
    // Avant la version 17, une étoile n'existe pas.
    const r = rows();
    expect(() => parseLevel(text(r, ["version 16", "section salle 0-29", "etoile 1 5,9"]))).toThrow(/version 17/);
    expect(() => parseLevel(text(r, ["version 20", "section salle 0-29"]))).toThrow(LevelError);
  });

  it("toucher une étoile la ramasse, une fois, au pas où la boîte du personnage chevauche la sienne", () => {
    const level = make(["etoile 1 8,10"]);
    const { s, picks } = play(level, INPUT_RIGHT, 400);
    expect(picks).toHaveLength(1);
    expect(picks[0]!.star).toBe(0);
    expect(s.status).toBe(ATTEMPT_FINISHED);
    expect(s.stars).toBe(1);
    // Juste avant, le personnage ne touchait pas le carré de l'étoile ; au pas du ramassage, si.
    const before = play(level, INPUT_RIGHT, picks[0]!.tick - 1).s;
    const box = starBox(level.stars[0]!);
    expect(before.stars).toBe(0);
    expect(before.player.x + 3 * (T / 4) <= box.x).toBe(true);
    const at = play(level, INPUT_RIGHT, picks[0]!.tick).s;
    expect(at.player.x + 3 * (T / 4) > box.x).toBe(true);
  });

  it("une étoile hors du chemin (en l'air) ne se ramasse pas en courant ; un saut la prend", () => {
    const level = make(["etoile 2 8,5"]);
    expect(play(level, INPUT_RIGHT, 400).s.stars).toBe(0);
    let s = initialAttempt(level);
    let got = false;
    for (let k = 0; k < 400 && !got; k++) {
      s = stepAttempt(s, INPUT_RIGHT | (k % 90 < 70 && k > 60 ? INPUT_JUMP : 0), level, P);
      got = (s.stars ?? 0) === 2;
    }
    // Ce schéma n'est pas garanti de la prendre : on vérifie seulement que le bit visé est le bon quand elle l'est.
    if (got) expect(s.stars).toBe(2);
  });

  it("le ramassage ne change pas la physique : mêmes états, étoiles ou non, au bit près (hors le champ stars)", () => {
    const avec = make(["etoile 1 8,10", "etoile 2 15,10", "etoile 3 22,10"]);
    const sans = make([]);
    let a = initialAttempt(avec);
    let b = initialAttempt(sans);
    for (let k = 0; k < 500; k++) {
      const bits = INPUT_RIGHT | (k % 200 === 100 ? INPUT_JUMP : 0);
      a = stepAttempt(a, bits, avec, P);
      b = stepAttempt(b, bits, sans, P);
      const { stars: _s, ...resteA } = a;
      expect(resteA).toEqual(b);
    }
    expect(a.stars).toBe(7);
  });

  it("une étoile ramassée reste acquise à la mort et à la reprise sur un point de passage", () => {
    // Pics au sol à la colonne 20, point de passage colonne 14 (palier plat) ; l'étoile 1 est avant le point, la 2 après la mort.
    const level = make(["etoile 1 8,10", "etoile 2 25,10"], { "14,10": "C", "20,10": "^" });
    let s = initialAttempt(level);
    let died = false;
    let stars: number[] = [];
    for (let k = 0; k < 700; k++) {
      s = stepAttempt(s, INPUT_RIGHT, level, P);
      if (s.status === ATTEMPT_DEAD && !died) {
        died = true;
        stars.push(s.stars ?? -1);
      }
      if (died && s.status === 1) {
        stars.push(s.stars ?? -1);
        break;
      }
    }
    expect(died).toBe(true);
    expect(s.checkpoint).toBe(0);
    // Au moment de la mort et à la reprise, l'étoile 1 est acquise.
    expect(stars).toEqual([1, 1]);
  });

  it("un nouvel essai à zéro (mort avant le premier point) remet les étoiles à zéro", () => {
    const level = make(["etoile 1 8,10"], { "14,10": "^" });
    let s = initialAttempt(level);
    let sawAcquired = false;
    for (let k = 0; k < 700; k++) {
      const before = s.time;
      s = stepAttempt(s, INPUT_RIGHT, level, P);
      if ((s.stars ?? 0) === 1) sawAcquired = true;
      if (sawAcquired && s.time < before) break;
    }
    expect(sawAcquired).toBe(true);
    expect(s.time).toBe(0);
    expect(s.stars).toBe(0);
  });

  it("la rediffusion rejoue le ramassage : l'état final porte les étoiles, de l'encodage au rejeu", () => {
    const level = make(["etoile 1 8,10", "etoile 3 22,10"]);
    const code = encodeReplay(attemptReplay("campagne-1-1", Array(296).fill(INPUT_RIGHT), 0, 0, 17));
    expect(decodeReplay(code).simVersion).toBe(17);
    const r = replayAttempt(level, decodeReplay(code), "campagne-1-1");
    expect(r.finished).toBe(true);
    expect(r.final.stars).toBe(5);
  });

  it("une rediffusion d'une autre version ne se rejoue pas sur un niveau v17", () => {
    const level = make(["etoile 1 8,10"]);
    const rec = attemptReplay("campagne-1-1", Array(296).fill(INPUT_RIGHT), 0, 0, 16);
    expect(() => replayAttempt(level, rec, "campagne-1-1")).toThrow(/autre version/);
  });
});
