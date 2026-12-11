// Lot TCG4b (Track) — **les courses des fantômes des médailles**, cherchées hors ligne (`npm run campagne:fantomes -w @cdj/sim`, et à la fin de `campagne:choisir`).
//
// Un fantôme de médaille est **une vraie course de la simulation**, que la voiture du joueur pourrait faire elle aussi : la suite des commandes du pilote automatique
// (`createAutopilot`), rejouée par `replayRace` à l'identique. Pour chaque circuit, l'outil fait rouler le pilote avec des réglages variés (`grip`, `look`, `cut`, `wall` :
// `AutopilotOptions`) et garde les courses **valides** (l'arrivée, sans reprise) :
// - **Diamant** : la course valide la plus rapide trouvée ;
// - **Or, Argent, Bronze** : de vraies courses plus prudentes, aux temps les plus proches de Diamant × 1,045, × 1,07 et × 1,13 (les écarts des médailles du jour,
//   `MEDAL_FACTORS_35`), chacune plus lente que la précédente.
// Les seuils des médailles sont **les temps de ces courses**, au pas près.
//
// **Le volant est décidé 60 fois par seconde (un pas sur deux) et posé sur 17 crans** (`CRAN` : un multiple de 8 sur ±64) : mesuré sur le 1-1 et le 8-5, les temps ne bougent
// pas (± 0,02 s) et une rediffusion pèse deux fois moins (≈ 3,2 Ko au lieu de 5,8 Ko sur le 1-1 ; 4,3 Ko au lieu de 10,3 Ko sur le 8-5). Le gaz et le frein restent ceux du
// pilote à chaque pas. C'est une course que la voiture du joueur pourrait faire : les mêmes commandes, la même simulation.
import { MEDAL_FACTORS_35, TICK_RATE, createAutopilot, createRace, encodeReplay, isCurve, makeInput, ReplayRecorder, stepRace, AXIS_MAX, type AutopilotOptions, type Medal, type Medals, type Replay, type Track } from "../src/index";

/** Un pas sur `TENUE` : le volant du pilote ; entre deux, il reste où il est. */
const TENUE = 2;
/** Le volant est arrondi à un multiple de `CRAN` (sur ±`AXIS_MAX` = ±64). */
const CRAN = 8;
const MAX_SECONDES = 150;

/** Les réglages essayés. Adhérence : de la plus osée (1,2) à la plus prudente (0,4) ; anticipation : de 0,2 à 0,5 (le défaut du pilote : 0,9 et 0,3). */
const GRIPS = [1.2, 1.14, 1.08, 1.04, 1, 0.95, 0.9, 0.84, 0.78, 0.72, 0.66, 0.6, 0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25] as const;
const LOOKS = [0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.65, 0.8] as const;
/** La coupe par le bas-côté (m) : essayée seulement sur un circuit dont un virage en a un, et seulement aux adhérences hautes (une course prudente ne coupe pas). */
const CUTS = [0.5, 1] as const;
const CUT_GRIP_MIN = 0.9;

export interface CourseFantome {
  ms: number;
  replay: Replay;
  reglages: { grip: number; look: number; cut: number; wall: boolean };
}

/** Une course du pilote, volant à 60 Hz et 17 crans ; `null` si elle ne finit pas (chute, reprise, bloquée, trop longue). */
export function courseFantome(track: Track, o: Required<Pick<AutopilotOptions, "grip" | "look" | "cut" | "wall">>): CourseFantome | null {
  const race = createRace(track);
  const drive = createAutopilot(track, o);
  const rec = new ReplayRecorder();
  let volant = 0;
  let stuck = 0;
  for (let t = 0; race.finishMs < 0 && race.respawns === 0 && t < MAX_SECONDES * TICK_RATE; t++) {
    const d = drive(race);
    if (t % TENUE === 0) volant = Math.round(d.steer / CRAN) * CRAN;
    const input = makeInput(volant / AXIS_MAX, d.throttle / AXIS_MAX, d.brake / AXIS_MAX);
    rec.record(input);
    stepRace(race, input);
    const v2 = race.car.vx * race.car.vx + race.car.vz * race.car.vz;
    stuck = v2 < 0.25 && t > 2 * TICK_RATE ? stuck + 1 : 0;
    if (stuck > 3 * TICK_RATE) return null;
  }
  if (race.finishMs < 0 || race.respawns !== 0) return null;
  return { ms: race.finishMs, replay: rec.toReplay(track.id), reglages: { ...o } };
}

/** Toutes les courses valides du circuit, de la plus rapide à la plus lente. */
export function coursesValides(track: Track): CourseFantome[] {
  const walls = track.blocks.some((b) => b.cuve) ? [false, true] : [false];
  const bordes = track.blocks.some((b) => b.shoulder && isCurve(b.kind));
  const out: CourseFantome[] = [];
  for (const wall of walls)
    for (const grip of GRIPS)
      for (const look of LOOKS)
        for (const cut of bordes && grip >= CUT_GRIP_MIN ? [0, ...CUTS] : [0]) {
          const c = courseFantome(track, { grip, look, cut, wall });
          if (c) out.push(c);
        }
  return out.sort((a, b) => a.ms - b.ms);
}

/** Les écarts visés à Diamant (ceux des médailles du jour). */
export const ECARTS = { gold: MEDAL_FACTORS_35.gold, silver: MEDAL_FACTORS_35.silver, bronze: MEDAL_FACTORS_35.bronze } as const;

export interface Medailles {
  seuils: Medals;
  courses: Record<Medal, CourseFantome>;
  /** Courses valides essayées. */
  valides: number;
}

/**
 * Les quatre courses : Diamant = la plus rapide ; puis Or, Argent, Bronze = la course la plus proche de Diamant × l'écart visé, **strictement plus lente** que la médaille
 * précédente (l'ordre Diamant < Or < Argent < Bronze est garanti). `null` s'il n'y a pas quatre temps différents.
 */
export function choisirMedailles(courses: readonly CourseFantome[]): Medailles | null {
  if (courses.length === 0) return null;
  const author = courses[0]!;
  const pris: Record<Medal, CourseFantome> = { author, gold: author, silver: author, bronze: author };
  let avant = author.ms;
  for (const m of ["gold", "silver", "bronze"] as const) {
    const vise = author.ms * ECARTS[m];
    let best: CourseFantome | null = null;
    for (const c of courses) if (c.ms > avant && (!best || Math.abs(c.ms - vise) < Math.abs(best.ms - vise))) best = c;
    if (!best) return null;
    pris[m] = best;
    avant = best.ms;
  }
  return { seuils: { author: pris.author.ms, gold: pris.gold.ms, silver: pris.silver.ms, bronze: pris.bronze.ms }, courses: pris, valides: courses.length };
}

/** Le fichier d'une coupe (`src/campagne-fantomes/coupe-<n>.json`) : par circuit, les quatre rediffusions encodées et les réglages du pilote (pour le rapport). */
export function entreeFantomes(m: Medailles): { replays: Record<Medal, string>; reglages: Record<Medal, string> } {
  const r = (c: CourseFantome) => `grip ${c.reglages.grip} · look ${c.reglages.look}${c.reglages.cut ? ` · cut ${c.reglages.cut}` : ""}${c.reglages.wall ? " · paroi" : ""}`;
  return {
    replays: { author: encodeReplay(m.courses.author.replay), gold: encodeReplay(m.courses.gold.replay), silver: encodeReplay(m.courses.silver.replay), bronze: encodeReplay(m.courses.bronze.replay) },
    reglages: { author: r(m.courses.author), gold: r(m.courses.gold), silver: r(m.courses.silver), bronze: r(m.courses.bronze) },
  };
}
