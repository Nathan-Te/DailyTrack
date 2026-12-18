// Lot TCG11c — **sept formes de jantes** et leurs finitions : des branches en relief, à la place du dessin d'origine du modèle (`forme.ts`, `roue`). Rendu seul.
import type { PlanRoue } from "./forme";

/** Une forme de jante : le nombre de branches (les écrous en suivent) et son dessin. */
export interface FormeJante {
  branches: number;
  dessin: NonNullable<PlanRoue["dessiner"]>;
}

const tours = (n: number, f: (a: number) => void) => {
  for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2);
};

export const JANTES_FORMES: Readonly<Record<string, FormeJante>> = {
  // Cinq branches pleines, qui s'élargissent vers le moyeu.
  cinq: { branches: 5, dessin: (lame, rj, k) => tours(5, (a) => lame(a, rj * 0.18, rj * 0.92, 0.11 * k, 0.05 * k)) },
  // Cinq paires de branches qui s'écartent du moyeu au cerclage : la jante à branches.
  branches: { branches: 5, dessin: (lame, rj, k) => tours(5, (a) => { for (const d of [-1, 1]) lame(a, rj * 0.18, rj * 0.92, 0.036 * k, 0.03 * k, d * 0.028 * k, d * 0.11 * k); }) },
  // Quatorze rayons fins.
  multi: { branches: 14, dessin: (lame, rj, k) => tours(14, (a) => lame(a, rj * 0.2, rj * 0.92, 0.018 * k, 0.014 * k)) },
  // Neuf pales courbées (une turbine).
  turbine: { branches: 9, dessin: (lame, rj, k) => tours(9, (a) => { lame(a, rj * 0.2, rj * 0.56, 0.038 * k, 0.04 * k, 0, 0.055 * k); lame(a, rj * 0.54, rj * 0.92, 0.04 * k, 0.03 * k, 0.055 * k, 0.15 * k); }) },
  // Un flasque plein, percé de six fentes.
  disque: { branches: 6, dessin: (lame, rj, k) => tours(6, (a) => lame(a, rj * 0.16, rj * 0.93, 0.064 * k, 0.135 * k)) },
  // Une étoile à cinq pointes, prolongées jusqu'au cerclage par une arête.
  etoile: { branches: 5, dessin: (lame, rj, k) => tours(5, (a) => { lame(a, rj * 0.12, rj * 0.62, 0.15 * k, 0.018 * k); lame(a, rj * 0.55, rj * 0.92, 0.018 * k, 0.018 * k); }) },
  // Trois branches massives à nervures.
  nervures: { branches: 3, dessin: (lame, rj, k) => tours(3, (a) => { for (const d of [-0.085, 0, 0.085]) lame(a, rj * 0.18, rj * 0.92, 0.028 * k, 0.03 * k, d * 0.6 * k, d * 1.5 * k); }) },
};

/** Les finitions des jantes (rugosité, métal) ; `origine` : celle de la couleur choisie. */
export const FINIS_JANTES: Readonly<Record<string, { rugosite: number; metal: number }>> = {
  mat: { rugosite: 0.85, metal: 0.05 },
  chrome: { rugosite: 0.07, metal: 0.95 },
  satine: { rugosite: 0.36, metal: 0.75 },
};
