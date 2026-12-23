import { describe, expect, it } from "vitest";
import { limites, limitesMecanique, type CircuitCampagne, type ThemeName, GENERATOR_VERSION, OLDEST_GENERATOR, REGISTRE_CAMPAGNE, ReplayPlayer, SIM_VERSION, campagneCircuit, decodeReplay, empreinteTexte, nomCircuitCampagne, replayRace, type Medal } from "../../src/index";
import { cheminAuDepart, pleinGaz, premierExces } from "../../src/pleinGaz";
import { fantomesDuCircuit } from "../../src/campagneFantomes";
import { defautsDeLisibilite, mecaniquesDe } from "../../src/campagneRelecture";

/**
 * Lot TCG4 — le registre figé de la campagne : chaque circuit se reconstruit **à l'identique** depuis sa graine, sa version du générateur et son format (même texte, même temps
 * du pilote) et le pilote le finit. Un changement du générateur qui en changerait un fait échouer ce test : la campagne ne change jamais, comme un jour protégé.
 * Lot TCG4b — **les fantômes des médailles** (`campagne-fantomes/coupe-<n>.json`) : chacun est une vraie course, rejouée par `replayRace` sur le circuit refait ; elle est valide
 * et finit **exactement** au seuil de sa médaille (Diamant < Or < Argent < Bronze), et dans ses 3 premières secondes elle ne va jamais plus loin que la voiture plein gaz
 * (`pleinGaz` : la plus lointaine de deux courses plein gaz, en ligne droite sur le plat et sur le même circuit avec le même volant — sur un circuit qui part sur une plaque,
 * un turbo ou une descente, la seconde va plus loin que la première) : la preuve qu'aucun fantôme n'accélère mieux que la voiture (le bug du lot TCG4, où le Diamant partait
 * 8 % plus vite que le pilote : `campagne-a.test.ts` vérifie que ce test le voit).
 * Les 50 circuits sont répartis en cinq fichiers (`campagne-a` … `campagne-e`, deux coupes chacun) pour rester sous ~10 s par fichier.
 */
export { cheminAuDepart, pleinGaz, premierExces };

const MEDAILLES: readonly Medal[] = ["author", "gold", "silver", "bronze"];

/** Lot TCG11 : la coupe (comptée depuis 0) où chaque mécanique apparaît (`docs/track/campagne-lot-tcg4.md`). */
export const COUPE_PLAQUES = 2;
export const COUPE_OBSTACLES = 3;
export const COUPE_MURS = 4;
export const COUPE_LOOPINGS = 7;

export const piloteMaxDe = (e: CircuitCampagne, theme: ThemeName): number => (e.spec ? e.piloteMax : limitesMecanique(limites({ echelle: e.echelle, piloteMin: e.piloteMin, piloteMax: e.piloteMax }), e.mecanique, theme).piloteMax);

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
          // un circuit qui porte une mécanique a la fenêtre du pilote un peu plus large (`limitesMecanique`)
          expect(e.pilote).toBeLessThanOrEqual(piloteMaxDe(e, REGISTRE_CAMPAGNE.coupes[c]!.theme));
          expect(circuit!.track.id).toBe(`campagne-${c + 1}-${n + 1}-g${e.g}`);

          // Lot TCG11, « prêt à figer » : ni saut à l'aveugle ni piège après un point de passage ; chaque mécanique n'arrive qu'à sa coupe.
          expect(defautsDeLisibilite(circuit!.track)).toEqual([]);
          const meca = mecaniquesDe(circuit!.track);
          if (c < COUPE_PLAQUES) expect(meca.plaques, "plaques trop tôt").toBe(0);
          if (c < COUPE_OBSTACLES) expect(meca.obstacles, "obstacles trop tôt").toBe(0);
          if (c < COUPE_MURS) expect(meca.murs, "murs trop tôt").toBe(0);
          if (c < COUPE_LOOPINGS) expect(meca.boucles, "looping trop tôt").toBe(0);
          expect(meca.boucles > 0, "un looping est posé à la main").toBe(e.spec !== undefined);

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
