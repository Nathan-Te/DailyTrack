import { describe, expect, it } from "vitest";
import { ReplayPlayer, campagneCircuit, medalsFor } from "../src/index";
import { cheminAuDepart, pleinGaz, premierExces, verifierCoupes } from "./helpers/campagne";

// Lot TCG4 : le registre figé de la campagne, coupe 0 (comptée depuis 0) — voir `helpers/campagne.ts`.
verifierCoupes([0, 1]);

describe("le bug des fantômes du lot TCG4 (témoin du test « plein gaz »)", () => {
  it("l'ancien fantôme Diamant du 1-1 (la course du pilote accélérée au temps de la formule du jour) va plus loin que la voiture plein gaz : le test le voit", () => {
    const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
    // Au pas t, l'ancien fantôme montrait le pas t × pilote ÷ Diamant de la course du pilote (`pasDuFantome`, retiré au lot TCG4b) : ≈ 8,7 % plus vite dès le départ.
    const k = c.authorMs / medalsFor(c.authorMs, c.entree.graine, c.entree.g).author;
    expect(k).toBeGreaterThan(1.05);
    const player = new ReplayPlayer(c.authorReplay);
    const pilote = cheminAuDepart(c.track, () => player.next(), 3 * 120 * 2);
    const ancien = Array.from({ length: 3 * 120 }, (_, t) => {
      const s = (t + 1) * k - 1;
      const i = Math.floor(s);
      return pilote[i]! + (pilote[i + 1]! - pilote[i]!) * (s - i);
    });
    expect(premierExces(ancien, pleinGaz(c.track, c.authorReplay))).toBeGreaterThanOrEqual(0);
    // La course du pilote elle-même (une vraie course) ne dépasse jamais.
    expect(premierExces(pilote.slice(0, 3 * 120), pleinGaz(c.track, c.authorReplay))).toBe(-1);
  });
});
