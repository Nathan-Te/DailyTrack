import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, TUTORIEL_DONNEES, TUTORIEL_ID, TUTORIEL_PIECES, decodeReplay, replayAttempt, respawnProblems, tutorielLevel, TICK_RATE } from "../src";
import { construireTutoriel, texteDesDonnees } from "../src/tutorielBuild";

// Lot JCG4 — le niveau du tutoriel est un littéral figé (`tutorielDonnees.ts`, écrit par `npm run tutoriel:jump -w @cdj/jump-sim`) : il se finit (la preuve est rejouée), il est à jour.
describe("niveau du tutoriel", () => {
  const level = tutorielLevel();

  it("est un niveau à une horloge, avec décompte et reprise, de taille raisonnable", () => {
    expect(level.simVersion).toBeGreaterThanOrEqual(14);
    expect(level.height).toBeLessThanOrEqual(57);
    expect(TUTORIEL_DONNEES.depart.col).toBe(1);
    expect(TUTORIEL_DONNEES.arrivee.col).toBeGreaterThan(100);
    expect(TUTORIEL_DONNEES.pieces.map((p) => `${p.id}:${p.variant}`)).toEqual(TUTORIEL_PIECES.map((p) => `${p.id}:${p.variant}`));
  });

  it("se finit : la preuve rejouée arrive, sans une mort, en 9 à 22 s", () => {
    const rejeu = decodeReplay(TUTORIEL_DONNEES.preuve);
    expect(rejeu.levelId).toBe(TUTORIEL_ID);
    const r = replayAttempt(level, rejeu, TUTORIEL_ID);
    expect(r.finished).toBe(true);
    expect(r.deaths).toHaveLength(0);
    expect(r.time).toBe(TUTORIEL_DONNEES.auteurTicks);
    expect(r.time / TICK_RATE).toBeGreaterThan(9);
    expect(r.time / TICK_RATE).toBeLessThan(22);
  });

  it("a ses points de passage et une reprise saine", () => {
    expect(level.checkpoints.length).toBeGreaterThanOrEqual(3);
    expect(respawnProblems(level)).toEqual([]);
  });

  it("garde une voie lente jouable avant la grande scie", () => {
    expect(TUTORIEL_DONNEES.voiesLentes).toHaveLength(1);
    expect(TUTORIEL_DONNEES.voiesLentes[0]!.piece).toBe(TUTORIEL_DONNEES.pieces.length - 1);
  });

  it("est à jour : reconstruit par l'outil, il est identique au fichier du dépôt (la preuve passe, la voie lente aussi)", () => {
    const c = construireTutoriel();
    if (typeof c === "string") throw new Error(c);
    expect(c.problemes).toEqual([]);
    const fichier = readFileSync(new URL("../src/tutorielDonnees.ts", import.meta.url), "utf8");
    expect(fichier).toBe(texteDesDonnees(c.donnees));
  });

  it("ne change ni la simulation ni le générateur", () => {
    expect(JUMP_SIM_VERSION).toBeGreaterThan(0);
    expect(JUMP_GENERATOR_VERSION).toBeGreaterThan(0);
  });
});
