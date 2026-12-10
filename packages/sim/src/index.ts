// Simulation pure : aucune dépendance au rendu, au DOM ni à Node.
// Déterminisme : pas fixe, pas de Math.sin/cos/exp (voir docs/seed.md § 7 et CLAUDE.md).

export * from "./constants";
export * from "./math";
export * from "./car";
export * from "./track";
export * from "./world";
export { MUR_ROULABLE_BAS, MUR_ROULABLE_HAUT, cuveAmplitude, cuveHeight, cuveRadius, cuveTop, shellAt } from "./cuve";
export * from "./race";
export * from "./jump";
export * from "./circuits";
export * from "./tutoriel";
export * from "./replay";
export { Rng, mixSeed, daysFromCivil, civilFromDays, formatDay, parseDay } from "@cdj/core";
export * from "./calendar";
export * from "./autopilot";
export * from "./choices";
export * from "./themes";
export * from "./themesVersion";
export * from "./generator";
export * from "./figures";
export * from "./fictional";
export * from "./salon";
export * from "./salonCircuit";
export * from "./campagneCircuit";
export * from "./traps";
export * from "./braking";
export * from "./medalStats";
export * from "./garage";
export * from "./ressemblance";
export * from "./rythmes";
export * from "./variete";
export * from "./grammaire";
export * from "./grammaireParties";
export * from "./blocs";
export * from "./sautsClasse";
export * from "./technicite";
export * from "./campagne";
