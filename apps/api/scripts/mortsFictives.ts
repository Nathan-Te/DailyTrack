import { demoAttempts, encodeReplay, lifeReplay, replayAttempt, type DailyLevel } from "@cdj/jump-sim";

// Lot D5 : les vies mortes d'un niveau de Jump, pour le smoke (« un lot de vies accepté ») et pour le test qui prouve ce choix sur 60 jours.
// Les essais fictifs d'un jour ne meurent pas toujours : sur certains niveaux, six essais de la première graine passent sans une seule mort
// (2026-12-04, 12-10 et 12-26 : `api-image` rouge à la run de nuit du 04/12). Le smoke cherche donc une graine utile, au lieu de supposer la première.

/** La première graine essayée (celle que le smoke utilisait seule avant le lot D5 : sur un jour qui meurt, rien ne change). */
export const GRAINE_MORTS = 0x5e0e;
/** Nombre de graines essayées au plus (graine, graine + 1, …). */
export const GRAINES_MORTS_MAX = 20;
/** Vies mortes gardées au plus. */
export const VIES_MORTES_MAX = 6;

export interface MortsFictives {
  /** La graine qui a donné des morts. */
  graine: number;
  /** Les rediffusions de vie (texte codé), une par vie finie par une mort. */
  vies: string[];
}

/** Les vies mortes du premier jeu d'essais fictifs qui en a, ou `null` si aucune des `GRAINES_MORTS_MAX` graines n'en donne. */
export function mortsFictives(jour: Pick<DailyLevel, "level" | "replay" | "id">): MortsFictives | null {
  for (let i = 0; i < GRAINES_MORTS_MAX; i++) {
    const graine = (GRAINE_MORTS + i) >>> 0;
    const vies: string[] = [];
    for (const a of demoAttempts(jour.level, jour.replay, graine, { attempts: 6, maxLives: 6 })) {
      for (const vie of replayAttempt(jour.level, a.replay, jour.id).lives) if (vie.end === "mort" && vies.length < VIES_MORTES_MAX) vies.push(encodeReplay(lifeReplay(a.replay, vie)));
    }
    if (vies.length > 0) return { graine, vies };
  }
  return null;
}
