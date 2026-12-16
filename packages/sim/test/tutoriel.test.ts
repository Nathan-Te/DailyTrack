import { describe, expect, it } from "vitest";
import { PILOT_GRIPS, TUTORIEL_REPERES, createTutorielTrack, runPilot } from "../src/index";

// Lot TCG3 : le circuit du tutoriel d'arrivée (écrit à la main) se finit, il est court et il contient ce que les consignes montrent.
describe("lot TCG3 : le circuit du tutoriel", () => {
  const track = createTutorielTrack();

  it("a trois points de passage, une plaque, une épingle, un virage large et un petit saut, aux repères des consignes", () => {
    expect(track.gates.map((g) => g.kind)).toEqual(["checkpoint", "checkpoint", "checkpoint", "finish"]);
    expect(track.gates.map((g) => g.block)).toEqual([TUTORIEL_REPERES.pc1, TUTORIEL_REPERES.pc2, TUTORIEL_REPERES.pc3, TUTORIEL_REPERES.arrivee]);
    const b = track.blocks;
    expect(b[TUTORIEL_REPERES.virage]!.kind).toBe("wideR");
    expect(b[TUTORIEL_REPERES.plaque]!.kind).toBe("boost");
    expect([b[TUTORIEL_REPERES.epingle]!.kind, b[TUTORIEL_REPERES.epingle + 1]!.kind]).toEqual(["curveR", "curveR"]); // demi-tour : l'épingle
    expect(b[TUTORIEL_REPERES.saut]!.kind).toBe("jump");
    // Rien de piégeux : des rebords partout (on n'y tombe pas), aucun revêtement glissant.
    expect(b.every((x) => !x.open && x.surface === "road")).toBe(true);
  });

  it("le pilote automatique le finit, sans reprise, à toutes ses adhérences ; il est court (≈ 27 s pour le pilote, 40 à 60 s pour un débutant)", () => {
    for (const grip of PILOT_GRIPS) {
      const run = runPilot(track, { grip });
      expect(run.valid, `adhérence ${grip}`).toBe(true);
      expect(run.jumpsOk).toBe(true);
      expect(run.finishMs).toBeGreaterThan(22_000);
      expect(run.finishMs).toBeLessThan(32_000);
    }
  });

  it("l'épingle demande de freiner (le pilote y freine) et la plaque fait dépasser la pointe du plat", () => {
    const run = runPilot(track);
    expect(run.brakeEvents).toBeGreaterThanOrEqual(1);
    expect(run.maxSpeed).toBeGreaterThan(55);
  });
});
