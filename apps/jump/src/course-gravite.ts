import type { Group } from "three";
import type { Level } from "@cdj/jump-sim";
import { createGateArt, type GateStats } from "./gateArt";
import { createGripArt, type GripStats } from "./gripArt";

// Le dessin du mur accrocheur et des portiques de gravité (lot JM2) **à la demande** : `main.ts` ne charge ce morceau (`course-` : hors de la mesure du premier chargement, comme `course-canons` et `course-desert`)
// que pour un niveau qui a un `W` ou un portique ; le niveau du jour sans eux ne charge rien de plus. Affichage seul, rien de créé en jeu.

export interface GraviteStats {
  grip: GripStats | null;
  gates: GateStats | null;
}

export interface GraviteArt {
  readonly stats: GraviteStats;
  /** Le personnage vient de traverser la tuile (col, rangée) d'un portique : son voile éclate (`clock` : l'horloge de l'affichage, en secondes). */
  flash(col: number, row: number, clock: number): void;
  update(clock: number, animate: boolean): void;
}

/** Le mur accrocheur et les portiques d'un niveau ; `null` s'il n'en a aucun. */
export function createGraviteArt(world: Group, level: Level): GraviteArt | null {
  const grip = createGripArt(world, level);
  const gates = createGateArt(world, level);
  if (!grip && !gates) return null;
  return {
    stats: { grip: grip?.stats ?? null, gates: gates?.stats ?? null },
    flash: (col, row, clock) => gates?.flash(col, row, clock),
    update: (clock, animate) => gates?.update(clock, animate),
  };
}
