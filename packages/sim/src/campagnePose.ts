import { bestPilotRun } from "./autopilot";
import type { GeneratedCircuit } from "./generator";
import { installerMurs } from "./murs";
import { parseTrack } from "./track";
import type { Medals } from "./medals";

/**
 * Lot TCG11 — un circuit posé à la main (le texte du registre de la campagne), prouvé par le pilote. Fichier à part, sans le registre : le fil des circuits du jeu et le serveur
 * le partagent (le registre ne voyage jamais dans ce fil).
 */
export function circuitPose(id: string, spec: string, medals: Medals): GeneratedCircuit | null {
  installerMurs();
  const track = parseTrack(id, spec);
  const run = bestPilotRun(track);
  return run ? { attempt: 0, spec, figures: [], track, authorMs: run.finishMs, authorReplay: run.replay, medals: { ...medals } } : null;
}
