import { describe, expect, it } from "vitest";
import { GENERATOR_VERSION, OLDEST_GENERATOR, REGISTRE_CAMPAGNE, SIM_VERSION, campagneCircuit, empreinteTexte, medalsFor, nomCircuitCampagne } from "../../src/index";

/**
 * Lot TCG4 — le registre figé de la campagne : chaque circuit se reconstruit **à l'identique** depuis sa graine, sa version du générateur et son format (même texte, même temps
 * du pilote, mêmes seuils) et le pilote le finit. Un changement du générateur qui en changerait un fait échouer ce test : la campagne ne change jamais, comme un jour protégé.
 * Les 40 circuits sont répartis en quatre fichiers (`campagne-a` … `campagne-d`, deux coupes chacun) pour rester sous ~10 s par fichier.
 */
export function verifierCoupes(coupes: number[]): void {
  for (const c of coupes)
    describe(`coupe ${c + 1} (${REGISTRE_CAMPAGNE.coupes[c]?.theme})`, () => {
      const coupe = REGISTRE_CAMPAGNE.coupes[c]!;
      coupe.circuits.forEach((e, n) => {
        const place = { coupe: c, circuit: n };
        it(`${nomCircuitCampagne(place)} se reconstruit à l'identique et le pilote le finit`, () => {
          expect(e.g).toBeGreaterThanOrEqual(OLDEST_GENERATOR);
          expect(e.g).toBeLessThanOrEqual(GENERATOR_VERSION);
          expect(e.sim).toBe(SIM_VERSION); // une nouvelle physique : refaire la campagne (lot qui le décide), jamais en silence
          const circuit = campagneCircuit(place);
          expect(circuit).not.toBeNull();
          expect(empreinteTexte(circuit!.spec)).toBe(e.empreinte);
          expect(circuit!.authorMs).toBe(e.pilote);
          expect(circuit!.medals).toEqual(e.medailles);
          expect(medalsFor(e.pilote, e.graine, e.g)).toEqual(e.medailles);
          expect(e.pilote).toBeGreaterThanOrEqual(e.piloteMin);
          expect(e.pilote).toBeLessThanOrEqual(e.piloteMax);
          expect(circuit!.track.id).toBe(`campagne-${c + 1}-${n + 1}-g${e.g}`);
        });
      });
    });
}
