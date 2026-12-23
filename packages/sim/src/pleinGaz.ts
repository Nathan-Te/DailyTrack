// Lot TCG4b (sorti du test au lot TCG11 pour que l’outil de choix applique le même contrôle ; non réexporté par `index.ts`) : dans ses 3 premières secondes, un fantôme ne va jamais plus loin que la voiture plein gaz.
import { AXIS_MAX, ReplayPlayer, TICK_RATE, createRace, makeInput, parseTrack, stepRace, type CarInput, type Replay, type Track } from "./index";

/** Les 3 premières secondes. */
const DEPART = 3 * TICK_RATE;

/** Le chemin parcouru (m, dans le plan) après chacun des `pas` premiers pas, commandes données par `suivante`. */
export function cheminAuDepart(track: Track, suivante: () => CarInput, pas = DEPART): number[] {
  const race = createRace(track);
  const out: number[] = [];
  let d = 0;
  for (let t = 0; t < pas; t++) {
    const x = race.car.x;
    const z = race.car.z;
    stepRace(race, suivante());
    const dx = race.car.x - x;
    const dz = race.car.z - z;
    d += Math.sqrt(dx * dx + dz * dz);
    out.push(d);
  }
  return out;
}

/** La ligne droite à plat (15 blocs de 32 m : la voiture plein gaz n'en voit pas le bout en 3 s). */
const PLAT = parseTrack("plat", `S@start ${"S ".repeat(14)}S@finish`);
const PLEIN_GAZ = makeInput(0, 1, 0);
const CHEMIN_PLAT = cheminAuDepart(PLAT, () => PLEIN_GAZ);

/**
 * Le plus loin que la voiture puisse être à chaque pas des 3 premières secondes, pour une course de ce volant : le plus grand des deux chemins plein gaz (ligne droite à plat ;
 * même circuit, même volant, gaz à fond, sans frein).
 */
export function pleinGaz(track: Track, replay: Replay): number[] {
  const player = new ReplayPlayer(replay);
  const memeVolant = cheminAuDepart(track, () => ({ steer: player.next().steer, throttle: AXIS_MAX, brake: 0, respawn: 0 }));
  return memeVolant.map((d, t) => Math.max(d, CHEMIN_PLAT[t]!));
}

/** Le premier pas où `chemin` va plus loin que `limite` (`-1` : jamais). */
export const premierExces = (chemin: readonly number[], limite: readonly number[]): number => chemin.findIndex((d, t) => d > limite[t]! + 1e-9);
