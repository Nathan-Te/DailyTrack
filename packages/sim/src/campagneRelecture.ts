import { FX_RESET, isCurve, isWide, type Block, type Track } from "./track";

// Lot TCG11 — **la relecture mesurée d'un circuit de la campagne** : ce qu'un circuit contient (les mécaniques) et ce qui le rendrait injouable à la première lecture. Fonctions pures,
// lues par l'outil de choix, les planches et le test « prêt à figer » (`test/campagne-figer.test.ts`). Non réexporté par `index.ts` : le jeu n'en a pas besoin.

/** Les mécaniques d'un circuit, comptées sur ses blocs. */
export interface Mecaniques {
  /** Vols au-dessus du vide. */
  sauts: number;
  /** Plaques à effet (moteur coupé, direction, freins…). */
  plaques: number;
  obstacles: number;
  /** Sections de mur (hors loopings). */
  murs: number;
  boucles: number;
}

export function mecaniquesDe(track: Track): Mecaniques {
  let sauts = 0;
  let plaques = 0;
  let obstacles = 0;
  let vide = false;
  for (const b of track.blocks) {
    if (b.kind === "gap" && !vide) sauts++;
    vide = b.kind === "gap";
    if ((b.fx && b.fx !== FX_RESET) || b.kind === "cut") plaques++;
    if (b.obstacle) obstacles++;
  }
  const murs = (track.murs ?? []).filter((m) => m.boucle === undefined).length;
  return { sauts, plaques, obstacles, murs, boucles: (track.murs ?? []).length - murs };
}

const virageSerre = (b: Block | undefined) => !!b && isCurve(b.kind) && !isWide(b.kind);

/**
 * Les défauts de lisibilité d'un circuit (vide : aucun) :
 * - **saut à l'aveugle** : un appel (`J`, `K`) ou un vide qui suit directement un virage **serré** (on ne voit pas la réception en arrivant ; un virage large ou ample la laisse voir) ;
 * - **piège après un point de passage** : un obstacle, un vide ou un virage serré dans le bloc qui suit la porte.
 */
export function defautsDeLisibilite(track: Track): string[] {
  const out: string[] = [];
  const blocs = track.blocks;
  for (let i = 1; i < blocs.length; i++) {
    const b = blocs[i]!;
    const avant = blocs[i - 1]!;
    if ((b.kind === "jump" || b.kind === "kick" || (b.kind === "gap" && avant.kind !== "gap" && avant.kind !== "jump" && avant.kind !== "kick")) && virageSerre(avant)) out.push(`saut à l'aveugle au bloc ${i}`);
    if (avant.mark === "checkpoint" && (b.obstacle || b.kind === "gap" || virageSerre(b))) out.push(`piège après le point de passage au bloc ${i}`);
  }
  return out;
}
