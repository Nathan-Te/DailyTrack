import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE, campagneTrackId, medalFor, type Medal, type Medals, type PlaceCampagne } from "@cdj/sim";

// Lot TCG4 — la logique de la campagne, pure et testée (`test/campagne.test.ts`) : la progression lue dans les records du navigateur, le déblocage, le compte des médailles,
// les fantômes des médailles (le temps du pilote ralenti ou accéléré au temps de chaque médaille) et le dépassement (« Overtake! »). Aucun DOM, aucun rendu.

/** Les médailles, de la plus facile à la plus dure (l'ordre des fantômes et de la liste des cibles). */
export const MEDAILLES: readonly Medal[] = ["bronze", "silver", "gold", "author"];
const RANG: Record<Medal, number> = { bronze: 1, silver: 2, gold: 3, author: 4 };

/** Ce que la campagne garde d'un circuit fini : son meilleur temps et sa médaille (lus dans le record `cdj:best:<id>` : aucune clé nouvelle). */
export interface Fini {
  ms: number;
  medaille: Medal | null;
}
/** La progression : par place (« 1-1 »), le circuit fini et sa meilleure médaille. */
export type Progression = ReadonlyMap<string, Fini>;
export const cle = (p: PlaceCampagne): string => `${p.coupe + 1}-${p.circuit + 1}`;

/**
 * La progression lue dans les records du navigateur : un circuit est **fini** s'il a un record (`cdj:best:campagne-<c>-<n>-g<G>`), quelle que soit la version de la simulation
 * du record (une course finie le reste) ; sa médaille est recalculée sur les seuils figés du registre. Pas de nouvelle clé : la campagne range ses records comme les autres circuits.
 */
export function lireProgression(stockage: Pick<Storage, "getItem">): Map<string, Fini> {
  const out = new Map<string, Fini>();
  REGISTRE_CAMPAGNE.coupes.forEach((coupe, c) =>
    coupe.circuits.forEach((e, n) => {
      const p = { coupe: c, circuit: n };
      try {
        const r = JSON.parse(stockage.getItem(`cdj:best:${campagneTrackId(p, e.g)}`) ?? "null") as { ms?: unknown } | null;
        if (r && typeof r.ms === "number" && Number.isFinite(r.ms) && r.ms > 0) out.set(cle(p), { ms: r.ms, medaille: medalFor(r.ms, e.medailles) });
      } catch {
        /* un record illisible ne compte pas */
      }
    }),
  );
  return out;
}

/** Une coupe est ouverte si c'est la première, ou si les cinq circuits de la précédente sont finis. */
export function coupeOuverte(coupe: number, prog: Progression, toutOuvert = false): boolean {
  if (toutOuvert || coupe === 0) return coupe >= 0 && coupe < COUPES;
  if (coupe < 0 || coupe >= COUPES) return false;
  for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) if (!prog.has(cle({ coupe: coupe - 1, circuit: n }))) return false;
  return true;
}

/** Un circuit est ouvert si sa coupe l'est et que c'est le premier, ou que le précédent est fini (quel que soit le temps : les médailles sont le défi, pas la clé). */
export function circuitOuvert(p: PlaceCampagne, prog: Progression, toutOuvert = false): boolean {
  if (!coupeOuverte(p.coupe, prog, toutOuvert) || p.circuit < 0 || p.circuit >= CIRCUITS_PAR_COUPE) return false;
  return toutOuvert || p.circuit === 0 || prog.has(cle({ coupe: p.coupe, circuit: p.circuit - 1 }));
}

/** Une coupe est finie quand ses cinq circuits le sont. */
export function coupeFinie(coupe: number, prog: Progression): boolean {
  for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) if (!prog.has(cle({ coupe, circuit: n }))) return false;
  return true;
}

/** La place où reprendre : le premier circuit ouvert et pas encore fini ; tout fini : le dernier. */
export function placeCourante(prog: Progression, toutOuvert = false): PlaceCampagne {
  for (let c = 0; c < COUPES; c++)
    for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) {
      const p = { coupe: c, circuit: n };
      if (circuitOuvert(p, prog, toutOuvert) && !prog.has(cle(p))) return p;
    }
  return { coupe: COUPES - 1, circuit: CIRCUITS_PAR_COUPE - 1 };
}

/** Le compte des médailles : combien de circuits ont au moins le bronze, l'argent, l'or, le Diamant (une médaille compte aussi les plus faciles), et le total possible. */
export function compteMedailles(prog: Progression): { bronze: number; silver: number; gold: number; author: number; total: number; possible: number } {
  const n = { bronze: 0, silver: 0, gold: 0, author: 0 };
  for (const f of prog.values()) if (f.medaille) for (const m of MEDAILLES) if (RANG[m] <= RANG[f.medaille]) n[m]++;
  return { ...n, total: n.bronze + n.silver + n.gold + n.author, possible: COUPES * CIRCUITS_PAR_COUPE * MEDAILLES.length };
}

/** Les médailles déjà gagnées sur ce circuit (leurs fantômes ne roulent plus). */
export const gagnees = (meilleure: Medal | null): Set<Medal> => new Set(meilleure ? MEDAILLES.filter((m) => RANG[m] <= RANG[meilleure]) : []);

/** La médaille la plus haute de deux (pour garder la meilleure). */
export const plusHaute = (a: Medal | null, b: Medal | null): Medal | null => (!a ? b : !b ? a : RANG[a] >= RANG[b] ? a : b);

// --- Les fantômes des médailles ----------------------------------------------------------------------------------------------------------------------

/**
 * Le pas du pilote que montre le fantôme d'une médaille au pas `tick` de la course (fractionnaire) : le pilote met `pilotTicks` pas, la médaille `medailleMs` ; le fantôme roule à
 * la vitesse du pilote multipliée par `pilote / médaille` (plus lent pour le bronze, plus rapide pour le Diamant). Il s'arrête sur la ligne.
 */
export function pasDuFantome(tick: number, pilotTicks: number, pilotMs: number, medailleMs: number): number {
  if (tick <= 0) return 0;
  return Math.min(pilotTicks, (tick * pilotMs) / medailleMs);
}

/** Le pas de la course où le fantôme d'une médaille passe la ligne (pour l'effacer peu après). */
export const pasArriveeFantome = (pilotTicks: number, pilotMs: number, medailleMs: number): number => (pilotTicks * medailleMs) / pilotMs;

/**
 * L'avancée du joueur sur la course du pilote : le pas du pilote le plus proche de la voiture (distance au carré, dans le plan), cherché autour de la dernière avancée connue
 * (`depuis`) — de quoi comparer le joueur et un fantôme sans simulation. `xyz` : la trajectoire (`pas` valeurs par pas, x en 0, y en 1, z en 2).
 */
export function avanceeSurPilote(traj: ArrayLike<number>, pas: number, x: number, y: number, z: number, depuis: number, arriere = 120, avant = 480): number {
  const n = Math.floor(traj.length / pas);
  if (n === 0) return 0;
  const a = Math.max(0, Math.floor(depuis) - arriere);
  const b = Math.min(n - 1, Math.floor(depuis) + avant);
  let best = a;
  let bestD = Infinity;
  for (let i = a; i <= b; i++) {
    const dx = traj[i * pas]! - x;
    const dy = traj[i * pas + 1]! - y;
    const dz = traj[i * pas + 2]! - z;
    const d = dx * dx + dz * dz + dy * dy * 0.25;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** Marges du dépassement (pas du pilote) : être franchement derrière (0,2 s) puis franchement devant (0,1 s) — pas de « Overtake! » qui clignote roue contre roue. */
export const DERRIERE = 24;
export const DEVANT = 12;

/** Ce que le dépassement retient d'un fantôme pendant une course. */
export interface SuiviDepassement {
  derriere: boolean;
  depasse: boolean;
}
export const nouveauSuivi = (): SuiviDepassement => ({ derriere: false, depasse: false });

/**
 * Un pas du suivi : vrai au moment où le joueur passe devant le fantôme après avoir été derrière lui (une fois par fantôme et par course : un dépassement compte, il ne se rejoue
 * pas après une reprise). `joueur` et `fantome` sont des avancées sur la course du pilote.
 */
export function suivreDepassement(s: SuiviDepassement, joueur: number, fantome: number): boolean {
  if (s.depasse) return false;
  if (joueur < fantome - DERRIERE) s.derriere = true;
  else if (s.derriere && joueur > fantome + DEVANT) {
    s.depasse = true;
    return true;
  }
  return false;
}

/** Les seuils d'un circuit dans l'ordre des médailles (liste des cibles, arrivée). */
export const seuilsDansLOrdre = (m: Medals): { medaille: Medal; ms: number }[] => MEDAILLES.map((medaille) => ({ medaille, ms: m[medaille] }));
