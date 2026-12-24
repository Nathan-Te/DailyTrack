// Lot TR3 — **le bord de piste des thèmes doux** (à la demande) : la route court souvent bien au-dessus du sol, et ce qui est posé au sol ne se voit pas de la
// voiture. Comme le front de rue de la Ville (lot 37), ces éléments **montent du sol lointain** jusqu'à la hauteur de la route, à côté d'elle : tribunes sur leur
// socle (Stade), buttes boisées (Rallye). Jamais à moins de 1,5 m de ce que roule la voiture, jamais l'un dans l'autre ; une suite de nombres à part.
import { CELL, SHOULDER_EDGE, blockHalfWidth, blockHeight, curveSize, isCurve, trackWorld, turnsLeft, type Block } from "@cdj/sim";
import { seeded, type Box } from "../../meshKit";
import { placed } from "../../decorPose";
import { repereSol, type Repere } from "../outils";
import { onBlock } from "../route";
import { planLibre, type Sol } from "./commun";
import type { CalquesDecor, Contexte } from "../types";

export interface Bord {
  /** Demi-largeur (m) et demi-profondeur (m) de l'emprise au sol. */
  demi: readonly [large: number, profond: number];
  /** L'écart (m) entre le bord de la route et l'emprise : au moins, et le tirage en plus. */
  ecart: readonly [number, number];
  /** La chance d'en poser un à chaque place (deux par bloc et par côté d'un droit). */
  chance: number;
  /** Construit l'élément : `r` à la hauteur du sol lointain, son avant vers la piste ; `haut` : de ce sol à la route (m). */
  batir(r: Repere, haut: number, rnd: () => number): void;
  /** Lot TR4 : l'écart se compte depuis le bord des bas-côtés (sinon un bloc qui en a refuse tout). */
  depuisBasCotes?: boolean;
  /** Lot TR4 : rien à l'intérieur d'un virage ni juste avant lui (on voit où la route va). */
  degageVirages?: boolean;
  /** La suite de nombres (plusieurs bords sur un même circuit). */
  sel?: string;
}

/** Vrai à l'intérieur d'un virage, ou du côté intérieur du virage du bloc suivant (`side` : le côté de `onBlock`, positif à gauche d'un virage à gauche). */
function cacheLaRoute(blocs: readonly Block[], b: Block, side: -1 | 1): boolean {
  return [b, blocs[b.index + 1]].some((v) => v !== undefined && isCurve(v.kind) && side === (turnsLeft(v.kind) ? 1 : -1));
}

/** `pris` : les emprises déjà posées (à partager entre deux bords : rien l'un dans l'autre). */
export function bordDePiste(s: Sol, c: CalquesDecor, x: Contexte, near: ((cx: number, cz: number) => boolean) | undefined, bord: Bord, pris: Box[] = []): void {
  const rnd = seeded(`${x.track.id}:${x.palette}:${bord.sel ?? "bord-doux"}`);
  const world = trackWorld(x.track);
  const [large, profond] = bord.demi;
  for (const b of x.track.blocks) {
    if (b.kind === "gap" || b.cuve) continue;
    const courbe = isCurve(b.kind);
    const places = courbe ? 2 * curveSize(b.kind) : 2;
    for (const side of [-1, 1] as const) {
      for (let k = 0; k < places; k++) {
        const t = (k + 0.5) / places;
        const ecart = bord.ecart[0] + rnd() * bord.ecart[1];
        if (rnd() >= bord.chance) continue;
        if (bord.degageVirages && cacheLaRoute(x.track.blocks, b, side)) continue;
        const hw = bord.depuisBasCotes && b.shoulder ? SHOULDER_EDGE : courbe ? b.w0 / 2 : blockHalfWidth(b, t * CELL);
        const m = onBlock(b, side * (hw + ecart + profond), t, 0);
        const axe = onBlock(b, 0, t, 0);
        const a = Math.atan2(axe[0] - m[0], axe[2] - m[2]);
        const [sn, cs] = [Math.abs(Math.sin(a)), Math.abs(Math.cos(a))];
        const [dx, dz] = [large * cs + profond * sn, large * sn + profond * cs];
        const box: Box = { x0: m[0] - dx, x1: m[0] + dx, z0: m[2] - dz, z1: m[2] + dz, y0: x.floorY, y1: 0 };
        if (!planLibre(world, box, 1.5) || pris.some((o) => box.x0 < o.x1 + 0.3 && box.x1 > o.x0 - 0.3 && box.z0 < o.z1 + 0.3 && box.z1 > o.z0 - 0.3)) continue;
        pris.push(box);
        const routeY = courbe ? b.y0 + b.rise / 2 : blockHeight(b, t * CELL);
        c.decor.mute = !!near && !near(Math.floor(m[0] / CELL), Math.floor(m[2] / CELL));
        placed(s.log, { kind: "decor", part: "pied", appui: "sol", group: s.log?.group() ?? 0, block: -1, style: "bord-doux" }, [c.decor], () => bord.batir(repereSol(m[0], x.floorY, m[2], a), Math.max(0, routeY - x.floorY), rnd));
        c.decor.mute = false;
      }
    }
  }
}
