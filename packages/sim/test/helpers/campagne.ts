import { describe, expect, it } from "vitest";
import { AXIS_MAX, GENERATOR_VERSION, OLDEST_GENERATOR, REGISTRE_CAMPAGNE, ReplayPlayer, SIM_VERSION, TICK_RATE, campagneCircuit, createRace, decodeReplay, empreinteTexte, makeInput, nomCircuitCampagne, parseTrack, replayRace, stepRace, type CarInput, type Medal, type Replay, type Track } from "../../src/index";
import { fantomesDuCircuit } from "../../src/campagneFantomes";

/**
 * Lot TCG4 — le registre figé de la campagne : chaque circuit se reconstruit **à l'identique** depuis sa graine, sa version du générateur et son format (même texte, même temps
 * du pilote) et le pilote le finit. Un changement du générateur qui en changerait un fait échouer ce test : la campagne ne change jamais, comme un jour protégé.
 * Lot TCG4b — **les fantômes des médailles** (`campagne-fantomes/coupe-<n>.json`) : chacun est une vraie course, rejouée par `replayRace` sur le circuit refait ; elle est valide
 * et finit **exactement** au seuil de sa médaille (Diamant < Or < Argent < Bronze), et dans ses 3 premières secondes elle ne va jamais plus loin que la voiture plein gaz
 * (`pleinGaz` : la plus lointaine de deux courses plein gaz, en ligne droite sur le plat et sur le même circuit avec le même volant — sur un circuit qui part sur une plaque,
 * un turbo ou une descente, la seconde va plus loin que la première) : la preuve qu'aucun fantôme n'accélère mieux que la voiture (le bug du lot TCG4, où le Diamant partait
 * 8 % plus vite que le pilote : `campagne-a.test.ts` vérifie que ce test le voit).
 * Les 40 circuits sont répartis en cinq fichiers (`campagne-a` … `campagne-e`, une ou deux coupes chacun) pour rester sous ~10 s par fichier.
 */
const MEDAILLES: readonly Medal[] = ["author", "gold", "silver", "bronze"];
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
    d += Math.hypot(race.car.x - x, race.car.z - z);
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

export function verifierCoupes(coupes: number[]): void {
  for (const c of coupes)
    describe(`coupe ${c + 1} (${REGISTRE_CAMPAGNE.coupes[c]?.theme})`, () => {
      const coupe = REGISTRE_CAMPAGNE.coupes[c]!;
      coupe.circuits.forEach((e, n) => {
        const place = { coupe: c, circuit: n };
        it(`${nomCircuitCampagne(place)} se reconstruit à l'identique ; ses quatre fantômes sont de vraies courses qui finissent à leur seuil`, async () => {
          expect(e.g).toBeGreaterThanOrEqual(OLDEST_GENERATOR);
          expect(e.g).toBeLessThanOrEqual(GENERATOR_VERSION);
          expect(e.sim).toBe(SIM_VERSION); // une nouvelle physique : refaire la campagne (lot qui le décide), jamais en silence
          const circuit = campagneCircuit(place);
          expect(circuit).not.toBeNull();
          expect(empreinteTexte(circuit!.spec)).toBe(e.empreinte);
          expect(circuit!.authorMs).toBe(e.pilote);
          expect(circuit!.medals).toEqual(e.medailles);
          expect(e.pilote).toBeGreaterThanOrEqual(e.piloteMin);
          expect(e.pilote).toBeLessThanOrEqual(e.piloteMax);
          expect(circuit!.track.id).toBe(`campagne-${c + 1}-${n + 1}-g${e.g}`);

          // Les fantômes : l'ordre des seuils, puis chaque rediffusion rejouée.
          expect(e.medailles.author).toBeLessThan(e.medailles.gold);
          expect(e.medailles.gold).toBeLessThan(e.medailles.silver);
          expect(e.medailles.silver).toBeLessThan(e.medailles.bronze);
          const fantomes = await fantomesDuCircuit(place);
          expect(fantomes).not.toBeNull();
          for (const m of MEDAILLES) {
            const replay = decodeReplay(fantomes!.replays[m]);
            expect(replay.trackId).toBe(circuit!.track.id);
            const r = replayRace(circuit!.track, replay);
            expect(r.finished, m).toBe(true);
            expect(r.respawns, m).toBe(0);
            expect(r.finishMs, m).toBe(e.medailles[m]);
            const player = new ReplayPlayer(replay);
            const chemin = cheminAuDepart(circuit!.track, () => player.next());
            const trop = premierExces(chemin, pleinGaz(circuit!.track, replay));
            expect(trop, `${m} : plus loin que plein gaz au pas ${trop}`).toBe(-1);
          }
        });
      });
    });
}
