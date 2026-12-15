/**
 * Lot JCG6 : la campagne est **à la demande** (aucun de ses fichiers n'est dans le premier chargement). Leurs morceaux s'appellent `course-campagne-…` pour que `mesureJump` (préfixe `course-`, `scripts/budgets.mjs`)
 * les compte « à la demande » : le registre, le niveau figé et les fantômes de **chaque monde à part** (on ne lit que celui qu'on ouvre), le module de simulation de la campagne, sa logique et ses textes.
 * Utilisé par `vite.config.ts` et `vite.crazygames.config.ts` (`chunkFileNames`) ; rend `null` pour tout autre morceau (il garde son nom).
 */
export function nomDeMorceauCampagne(morceau: { name: string; facadeModuleId?: string | null }): string | null {
  const chemin = (morceau.facadeModuleId ?? "").replaceAll("\\", "/");
  const monde = /\/campagne-(niveaux|fantomes)\/monde-(\d)\.json$/.exec(chemin);
  if (monde) return `course-campagne-${monde[1]}-${monde[2]}`;
  if (chemin.endsWith("/jump-sim/src/campagne-jump.json")) return "course-campagne-registre";
  if (chemin.endsWith("/jump-sim/src/campagne.ts")) return "course-campagne-sim";
  if (morceau.name === "campagne") return "course-campagne-simulation";
  if (morceau.name === "campagneLogique") return "course-campagne-logique";
  if (/^catalogue\.campagne\.(fr|en)$/.test(morceau.name)) return "course-campagne-textes";
  return null;
}
