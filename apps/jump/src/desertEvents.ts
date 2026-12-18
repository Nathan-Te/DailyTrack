import { ATTEMPT_DEAD, UNITS_PER_TILE, enemyAt, inWhirl, scorpionStopAge, sectionClock, statueDartAges, type AttemptState, type Level, type PlayerState } from "@cdj/jump-sim";
import { CANNON_SIGHT, CANNON_WARN, cannonQ, cannonVolume } from "./cannon";
import type { EventSource, GameEvent } from "./events";

// Les événements du Désert (lot JC2), **logique pure** sur deux états successifs : la salve d'une statue (`dardAmorce`, `dardTir`), la queue d'un scorpion qui se dresse
// (`scorpionDard`), l'entrée et la sortie des sables mouvants (`sableDebut`, `sableSort`), l'entrée dans un tourbillon (`tourbillonEntre`). Les sons ne jouent que ce qui est proche (`vol`).

const T = UNITS_PER_TILE;
/** En dessous de ce temps d'enfoncement (pas), sauter hors du sable ne s'entend pas à part : le saut suffit. */
export const SINK_HEARD = 30;

export function hasDesertEvents(level: Level): boolean {
  return level.sand || level.whirls.length > 0 || level.statues.length > 0 || level.patrollers.some((p) => p.scorpion);
}

export function desertEvents(level: Level, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>, tick: number, source: EventSource, player: Readonly<PlayerState>): GameEvent[] {
  const out: GameEvent[] = [];
  if (cur.time - prev.time !== 1) return out;
  const cx = player.x / T + 0.375;
  const cy = player.y / T + 0.375;
  level.statues.forEach((c, i) => {
    const before = cannonQ(c, sectionClock(level, prev.sections, prev.time, c.section));
    const after = cannonQ(c, sectionClock(level, cur.sections, cur.time, c.section));
    const kind = after === 0 && before !== 0 && statueDartAges(level, cur.sections, cur.time, i).includes(0) ? "dardTir" : after === c.cycle - CANNON_WARN && before !== after ? "dardAmorce" : null;
    if (kind === null) return;
    const x = c.col + 0.5 + (c.dir === "d" ? 0.5 : -0.5);
    const y = c.row + 0.5;
    const distance = Math.hypot(x - cx, y - cy);
    if (distance <= CANNON_SIGHT) out.push({ tick, source, kind, index: i, dir: c.dir, vol: cannonVolume(distance), x, y });
  });
  level.patrollers.forEach((p, i) => {
    if (!p.scorpion || (cur.enemies && cur.enemies[i] !== 0)) return;
    if (scorpionStopAge(p, sectionClock(level, cur.sections, cur.time, p.section)) !== 0) return;
    const box = enemyAt(level, cur.sections, cur.time, i);
    const x = (box.x + box.w / 2) / T;
    const y = (box.y + box.h / 2) / T;
    const distance = Math.hypot(x - cx, y - cy);
    if (distance <= CANNON_SIGHT) out.push({ tick, source, kind: "scorpionDard", index: i, vol: cannonVolume(distance), x, y });
  });
  const before = prev.sink ?? 0;
  const after = cur.sink ?? 0;
  if (before === 0 && after > 0) out.push({ tick, source, kind: "sableDebut", x: cx, y: player.y / T + 0.75 });
  else if (before >= SINK_HEARD && player.ground === 0 && player.vy < 0 && after < before && cur.status !== ATTEMPT_DEAD) {
    // Le saut qui l'en sort : un seul événement, au pas où il quitte le sol.
    if (prev.player.ground === 1) out.push({ tick, source, kind: "sableSort", x: cx, y: prev.player.y / T + 0.75 });
  }
  if (level.whirls.length > 0 && inWhirl(level, prev) < 0 && inWhirl(level, cur) >= 0 && cur.status !== ATTEMPT_DEAD) out.push({ tick, source, kind: "tourbillonEntre", x: cx, y: cy });
  return out;
}
