// Lot TCG11c — **les kits de carrosserie** (vraie géométrie, fondue dans le maillage de la caisse : aucun appel de rendu de plus) : ailerons (becquet, GT, haut), lame avant, jupes, capot à
// prises d'air, sorties d'échappement. Posés d'après la caisse elle-même (des droites lancées sur ses triangles) : un kit suit la forme de chaque voiture. La conduite ne change pas :
// rendu seul, rien ici ne touche à la simulation.
import type { Contexte, PlanVoiture } from "./modele";
import { cote } from "./details";
import { extruder, pave } from "./forme";
import { echappement } from "./surfaces";
import type { Pieces } from "./pieces";
import type { Compatibilite } from "./persoDonnees";
import type { Zone } from "./persoNuanceur";

/** Les kits demandés (les champs de `PiecesEquipees`). */
export interface KitVoulu {
  aileron: string;
  lame: string;
  jupes: string;
  capot: string;
  echappement: string;
}

/**
 * La coordonnée `axe` la plus haute (`sens` = 1) ou la plus basse (−1) où la droite parallèle à cet axe, passant par (`a`, `b`) (les deux autres coordonnées, dans l'ordre x, y, z), coupe la
 * caisse ; `null` : elle ne la touche pas.
 */
export function lancer(p: Pieces, axe: 0 | 1 | 2, a: number, b: number, sens: 1 | -1 = 1): number | null {
  const [i, j] = axe === 0 ? [1, 2] : axe === 1 ? [0, 2] : [0, 1];
  const P = p.pos;
  let mieux: number | null = null;
  for (let k = 0; k < P.length; k += 9) {
    const ax = P[k + i]!, ay = P[k + j]!, bx = P[k + 3 + i]!, by = P[k + 3 + j]!, cx = P[k + 6 + i]!, cy = P[k + 6 + j]!;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((by - cy) * (a - cx) + (cx - bx) * (b - cy)) / d;
    const v = ((cy - ay) * (a - cx) + (ax - cx) * (b - cy)) / d;
    if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const t = u * P[k + axe]! + v * P[k + 3 + axe]! + (1 - u - v) * P[k + 6 + axe]!;
    if (mieux === null || (sens > 0 ? t > mieux : t < mieux)) mieux = t;
  }
  return mieux;
}

/** La hauteur de la caisse en (x, z). */
export const hauteur = (p: Pieces, x: number, z: number, defaut: number): number => lancer(p, 1, x, z) ?? defaut;

/** Le pied du pare-brise (z), ou, pour une voiture ouverte, devant la portière. */
export const piedPareBrise = (plan: PlanVoiture): number => (plan.zones.pareBrise[1] > plan.cadre.z[0] ? plan.zones.pareBrise[1] : plan.cadre.portiere.z + 0.75);

/** La zone du capot : (centre z, hauteur minimale, demi-longueur, demi-largeur). */
export function zoneCapot(p: Pieces, plan: PlanVoiture): Zone {
  const avant = plan.cadre.z[1];
  const pied = piedPareBrise(plan);
  const zc = (pied + avant) / 2 - 0.04;
  return [zc, hauteur(p, 0, zc, 0.7) - 0.2, (avant - pied) / 2 - 0.02, 0.66];
}

/** La zone du toit ; `null` : la voiture n'en a pas. */
export function zoneToit(p: Pieces, plan: PlanVoiture, c: Compatibilite): Zone {
  if (!c.toit) return null;
  const [zr] = plan.cadre.z;
  const { lunette, pareBrise, vitres } = plan.zones;
  const avant = pareBrise[0];
  const arriere = plan.id === "I" ? zr + 0.45 : lunette[1] > zr ? lunette[1] : vitres[0];
  const zc = (arriere + Math.min(avant, plan.id === "I" ? 1.0 : avant)) / 2;
  const demi = (Math.min(avant, plan.id === "I" ? 1.0 : avant) - arriere) / 2 + 0.06;
  return [zc, hauteur(p, 0, zc, 1.1) - 0.12, demi, 0.66];
}

/** Les ailerons : ce que le plan dessine d'origine est retiré (`sans.aileron`), la lame est peinte (elle porte la livrée et le numéro). Rend la zone de la lame. */
function aileron(p: Pieces, c: Contexte, plan: PlanVoiture, choix: string): Zone {
  if (choix !== "becquet" && choix !== "gt" && choix !== "haut") return null;
  const { m } = c;
  const zr = plan.cadre.z[0];
  const appui = hauteur(p, 0.45, zr + 0.2, hauteur(p, 0.45, zr + 0.45, 0.9));
  const demi = Math.min(0.94, Math.max(0.62, lancer(p, 0, appui - 0.14, zr + 0.3) ?? 0.85));
  if (choix === "becquet") {
    const y = hauteur(p, 0.45, zr + 0.12, appui) - 0.02;
    extruder(p, [[zr - 0.03, y], [zr + 0.34, y], [zr + 0.08, y + 0.1], [zr - 0.04, y + 0.11]], -demi * 0.92, demi * 0.92, m.peinture, m.garniture);
    return [zr + 0.1, y + 0.02, 0.2, demi * 0.9];
  }
  const haut = choix === "haut";
  const y = appui + (haut ? 0.34 : 0.2);
  const l = haut ? Math.min(1, demi * 1.04) : demi;
  // Le pied des supports se mesure avant de poser la lame : sinon le rayon la touche elle-même et les supports n'ont plus de hauteur.
  const pied = hauteur(p, l * 0.5, zr + 0.2, appui);
  extruder(p, [[zr - 0.08, y], [zr + 0.36, y + 0.03], [zr + 0.4, y + 0.055], [zr + 0.08, y + 0.07], [zr - 0.1, y + 0.045]], -l, l, m.peinture, m.garniture);
  extruder(p, [[zr + 0.36, y + 0.045], [zr + 0.42, y + 0.052], [zr + 0.41, y + 0.068], [zr + 0.33, y + 0.062]], -l - 0.004, l + 0.004, m.creme);
  for (const s of [-1, 1]) {
    pave(p, ...cote(s, l - 0.02, l + 0.022), y - 0.05, y + 0.11, zr - 0.11, zr + 0.42, haut ? m.cadre : m.peinture);
    extruder(p, [[zr + 0.06, pied - 0.04], [zr + 0.24, pied - 0.04], [zr + 0.2, y + 0.02], [zr + 0.1, y + 0.02]], ...cote(s, l * 0.5 - 0.035, l * 0.5 + 0.035), m.cadre);
  }
  return [zr + 0.16, y - 0.02, 0.3, l - 0.02];
}

/** La lame avant : un plateau sombre sous le nez, son filet clair et deux ailettes. */
function lame(p: Pieces, c: Contexte, plan: PlanVoiture) {
  const { m } = c;
  const nez = lancer(p, 2, 0.3, 0.32) ?? plan.cadre.z[1];
  const demi = Math.min(0.95, Math.max(0.55, (lancer(p, 0, 0.34, nez - 0.25) ?? 0.8) * 1.04));
  pave(p, -demi, demi, 0.13, 0.175, nez - 0.3, nez + 0.11, m.plastique);
  pave(p, -demi, demi, 0.175, 0.19, nez + 0.07, nez + 0.115, m.creme);
  for (const s of [-1, 1]) pave(p, ...cote(s, demi - 0.03, demi + 0.015), 0.13, 0.33, nez - 0.2, nez + 0.08, m.cadre);
}

/** Les jupes latérales, entre les deux passages de roue. */
function jupes(p: Pieces, c: Contexte, plan: PlanVoiture) {
  const { m } = c;
  const [av, ar] = plan.cadre.arches ?? [];
  const z0 = ar ? ar[0] + ar[2] + 0.02 : -0.8;
  const z1 = av ? av[0] - av[2] - 0.02 : 0.8;
  const x = Math.min(1.02, Math.max(0.6, lancer(p, 0, 0.34, (z0 + z1) / 2) ?? 0.9));
  for (const s of [-1, 1]) {
    pave(p, ...cote(s, x - 0.08, x + 0.055), 0.16, 0.3, z0, z1, m.peinture);
    pave(p, ...cote(s, x - 0.06, x + 0.085), 0.125, 0.165, z0, z1, m.plastique);
  }
}

/** Deux prises d'air sur le capot, ouvertes vers l'avant. */
function prises(p: Pieces, c: Contexte, plan: PlanVoiture) {
  const { m } = c;
  const zc = (piedPareBrise(plan) + plan.cadre.z[1]) / 2 - 0.04; // pas plus près de la vue capot (le roadster)
  for (const s of [-1, 1]) {
    const y = hauteur(p, s * 0.34, zc, 0.7) - 0.015;
    extruder(p, [[zc - 0.3, y], [zc + 0.16, y - 0.01], [zc + 0.16, y + 0.062], [zc - 0.02, y + 0.064]], ...cote(s, 0.24, 0.45), m.peinture);
    pave(p, ...cote(s, 0.27, 0.42), y + 0.01, y + 0.048, zc + 0.158, zc + 0.168, m.noir);
  }
}

/** Les sorties d'échappement, deux grosses ou quatre. */
function sorties(p: Pieces, c: Contexte, plan: PlanVoiture, choix: string) {
  const { m } = c;
  const n = c.palier === 1 ? 7 : 12;
  for (const s of [-1, 1])
    for (const x of choix === "quad" ? [0.4, 0.57] : [0.44]) {
      const queue = lancer(p, 2, s * x, 0.36, -1) ?? plan.cadre.z[0];
      echappement(p, s * x, 0.27, queue + 0.05, choix === "quad" ? 0.062 : 0.082, 0.17, n, m.metal, m.noir, -1);
    }
}

/** Ce que les plans retirent de leurs pièces d'origine quand un kit les remplace. */
export const sansOrigine = (k: KitVoulu, c: Compatibilite) => ({ aileron: c.aileron && k.aileron !== "origine", echappement: c.echappement && k.echappement !== "origine" });

/** Pose le kit sur la caisse ; rend la zone de la lame d'aileron (numéro, autocollant), `null` sans aileron posé. */
export function poserKit(p: Pieces, plan: PlanVoiture, c: Contexte, k: KitVoulu, compat: Compatibilite): Zone {
  if (compat.lame && k.lame === "lame") lame(p, c, plan);
  if (compat.jupes && k.jupes === "jupes") jupes(p, c, plan);
  if (compat.capot && k.capot === "prises") prises(p, c, plan);
  if (compat.echappement && k.echappement !== "origine") sorties(p, c, plan, k.echappement);
  return compat.aileron ? aileron(p, c, plan, k.aileron) : null;
}
