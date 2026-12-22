import type { Track } from "@cdj/sim";

// Lot TM5 — le seul code des murs du premier chargement : il charge `rendu.ts` (le moteur du ruban et le dessin) la première fois qu'un circuit a un mur (circuit du jour, session du Salon,
// miniature) et branche le moteur sur la course. À attendre **avant** `createRace` et avant de construire la scène d'un circuit à murs.

let rendu: typeof import("./rendu") | null = null;

/** Charge et branche les murs si le circuit en a ; sinon ne fait rien. */
export async function chargerMurs(track: Track | null | undefined): Promise<void> {
  if (!track?.murs || rendu) return;
  const m = await import("./rendu");
  m.installer();
  rendu = m;
}

/** Le module des murs, s'il a été chargé. */
export const moduleMurs = (): typeof import("./rendu") | null => rendu;
