import type { ThemeName } from "@cdj/sim";
import { computeCampagne, computeDaily, type CampagneData, type CircuitData, type RecetteCampagne } from "./circuitCalc";

// Fil de travail des circuits du jour (lots 13 et 36) : générer un circuit coûte ≈ 200 ms (le pilote automatique le rejoue pour le valider), 800 ms sur un
// téléphone lent. Le jeu le demande pour le circuit du jour (le générateur n'est plus dans son paquet) et les archives en demandent des dizaines : on les
// fait ici pour ne jamais geler l'écran.

export interface GenRequest {
  seq: number;
  day: number;
  theme: ThemeName | null;
  /** Variante du planning (lot 14) ; 0 = le circuit d'origine. */
  variant?: number;
  /** Lot TCG4 : un circuit de la campagne (au lieu du jour). */
  campagne?: RecetteCampagne;
}
export interface GenReply {
  seq: number;
  data: CircuitData | null;
  campagne?: CampagneData | null;
  error?: string;
}

const ctx = self as unknown as { onmessage: ((e: MessageEvent<GenRequest>) => void) | null; postMessage(m: GenReply): void };
ctx.onmessage = (e) => {
  const { seq, day, theme, variant, campagne } = e.data;
  try {
    if (campagne) {
      const c = computeCampagne(campagne);
      (ctx.postMessage as (m: GenReply, t?: Transferable[]) => void)({ seq, data: null, campagne: c }, c ? [c.trajectoire.buffer] : []);
    } else ctx.postMessage({ seq, data: computeDaily(day, theme, variant ?? 0) });
  } catch (err) {
    ctx.postMessage({ seq, data: null, error: String(err) });
  }
};
