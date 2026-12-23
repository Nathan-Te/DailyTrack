import { describe, expect, it } from "vitest";
import { bestPilotRun, parseTrack, replayRace } from "../src/index";
import { installerMurs } from "../src/murs";

// Lot TCG11 — les loopings posés à la main (`QL`, `QR`, `track.ts`, `murs.ts`) : la lecture exige cinq cellules et une plaque juste avant ; le pilote les finit dans les deux sens et sa
// course rejouée donne le même temps (le serveur rejoue ces circuits comme les autres).

installerMurs();

const circuit = (cote: "QL" | "QR", plaque = "P ") => `S@start S S S S ${plaque}${cote} ${cote} ${cote} ${cote} ${cote} S S S S@finish`;

describe("lecture d'un looping", () => {
  it("cinq cellules précédées d'une plaque : une section à looping", () => {
    const t = parseTrack("boucle", circuit("QL"));
    expect(t.murs).toHaveLength(1);
    expect(t.murs![0]!.boucle).toBe(1);
  });

  it("sans plaque avant, ou avec quatre cellules : refusé", () => {
    expect(() => parseTrack("boucle", circuit("QL", ""))).toThrow(/plaque/i);
    expect(() => parseTrack("boucle", "S@start S S S P QL QL QL QL S S S@finish")).toThrow();
  });
});

describe("le pilote finit un looping", () => {
  for (const cote of ["QL", "QR"] as const) {
    it(`${cote} : arrivée sans reprise, et la rejouée donne le même temps`, () => {
      const t = parseTrack("boucle", circuit(cote));
      const run = bestPilotRun(t);
      expect(run).not.toBeNull();
      const r = replayRace(t, run!.replay);
      expect(r.finished).toBe(true);
      expect(r.respawns).toBe(0);
      expect(r.finishMs).toBe(run!.finishMs);
    });
  }
});
