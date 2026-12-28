// Lot TT2b — le décor du Lagon (palier 1, chargé à la demande) : la **mer est le spectacle**. La route court sur des chaussées et des ponts au-dessus d'un lagon (l'eau
// est le sol lointain, `eau.ts` : turquoise sur les hauts-fonds, bleu profond au large, écume, scintillements) qui relie des îlots : une plage étroite d'or qui plonge
// dans l'eau (`terrain`, `teinte` : sable, sable mouillé, roche), des palmiers penchés, des rochers et des aiguilles de roche, des cabanes sur pilotis, des voiliers, un
// phare sur son rocher, un petit village de pêcheurs (maisons blanches, jetée de bois, barques) et, au passage resserré de la figure « sous l'arche », **une arche de roche
// qui enjambe la route** (`plus`) : ses piliers sont au sol lointain, son linteau à plus de 7 m (le passage est à 4,6 m, règles de pose du lot 37).
// Trois valeurs nettes : la mer (turquoise et bleu), le sable et le vert, la route anthracite. Plus de murs de conteneurs : un conteneur isolé, de loin en loin, comme accessoire.
// Rendu seul : la simulation ne voit rien de tout cela (la mer est le vide du bas-côté). Les couleurs évitent l'orange de la voiture.
import { CELL, blockHalfWidth, isCurve, type Block } from "@cdj/sim";
import { mix, shade, type Builder } from "../../meshKit";
import { placed } from "../../decorPose";
import { boite, pt, repereBloc, repereSol, tube } from "../outils";
import { moduleDecor, rocher, versRoute, type FormeTerrain } from "./commun";
import { eauDuLagon } from "./eau";
import type { CalquesDecor, Contexte } from "../types";

/** Les teintes du Lagon : le sable doré, sa version mouillée, la roche claire et sombre, le blanc des maisons, le bois, les palmes (jamais l'orange de la voiture). */
export const SABLE = 0xe2c88a;
export const SABLE_MOUILLE = 0xcdb27a;
export const ROCHE = [0xb4a58e, 0x9c8c76, 0x857865] as const;
export const BLANC = 0xf6f3ea;
export const PLANCHE = [0x9a6b3e, 0x8a5c33] as const;
export const TOITS = [0x2a6fb0, 0x1f8f9a, 0xc9a05a] as const;
export const CONTENEURS = [0x1fa59a, 0x2e66d0, 0xe9e6dc, 0xa83a4a] as const;
const FEUILLE = [0x2f9a4a, 0x56c25c, 0x3fae52, 0x2a8a52] as const;

/** La forme du sol relevé : des plages étroites (peu de replat), un talus qui plonge dans l'eau — la mer prend la place. */
export const FORME: FormeTerrain = { replat: 7, pente: 0.7 };

/** Un triangle du sol relevé : roche quand il est raide, sable mouillé près de l'eau, sable doré en haut. */
export const teinte = (a: readonly [number, number, number], b: readonly [number, number, number], c: readonly [number, number, number]): number => {
  const ny = Math.abs((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]));
  const nx = Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]));
  const nz = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const raideur = (nx + nz) / (ny + nx + nz + 1e-6); // 0 : plat, 1 : vertical
  const h = (a[1] + b[1] + c[1]) / 3;
  const grain = ((Math.floor(a[0] * 0.37) * 31 + Math.floor(a[2] * 0.41) * 17) & 7) / 7;
  if (raideur > 0.5) return mix(ROCHE[1], ROCHE[0], grain);
  return mix(SABLE_MOUILLE, SABLE, Math.min(1, Math.max(0, (h + 8) / 10)) * 0.6 + grain * 0.4);
};

const choisir = <T>(l: readonly T[], rnd: () => number): T => l[Math.floor(rnd() * l.length)]!;

/** Un palmier **penché** : un tronc qui se courbe (quatre tronçons), une couronne de palmes qui retombent en deux temps, des noix. */
function palmier(g: Builder, x: number, y: number, z: number, h: number, rnd: () => number) {
  const a = rnd() * Math.PI * 2;
  const [dx, dz] = [Math.cos(a) * h * 0.2, Math.sin(a) * h * 0.2];
  let [px, py, pz] = [x, y, z];
  for (let i = 0; i < 4; i++) {
    const [nx, ny, nz] = [px + dx * (0.6 + i * 0.3) * 0.5, py + h / 4, pz + dz * (0.6 + i * 0.3) * 0.5];
    tube(g, [px, py, pz], [nx, ny, nz], 0.26 - i * 0.035, 5, mix(0x8a6a45, 0x6f5336, i / 4), 0.23 - i * 0.035);
    [px, py, pz] = [nx, ny, nz];
  }
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2 + rnd() * 0.4;
    const c = choisir(FEUILLE, rnd);
    const [cx, cz] = [Math.cos(t), Math.sin(t)];
    const [mx, my, mz] = [px + cx * 1.6, py + 0.45, pz + cz * 1.6];
    tube(g, [px, py, pz], [mx, my, mz], 0.2, 4, c, 0.14);
    tube(g, [mx, my, mz], [px + cx * 3.0, py - 0.9 - rnd() * 0.6, pz + cz * 3.0], 0.14, 4, shade(c, 0.9), 0.02);
  }
  g.box(px - 0.15, py - 0.35, pz - 0.15, px + 0.15, py, pz + 0.15, 0x4a3320);
}

/** Un îlot : un dôme de sable doré qui sort de l'eau (la base est sous la ligne d'eau), des rochers, un ou deux palmiers penchés. `r` : le rayon à la ligne d'eau. */
function ilot(g: Builder, x: number, y: number, z: number, r: number, rnd: () => number) {
  g.prism(x, y, z, r * 1.15, r * 0.95, 0.7, 10, SABLE_MOUILLE, SABLE_MOUILLE, rnd() * 3); // le haut-fond clair, au ras de l'eau
  g.prism(x, y + 0.6, z, r * 0.95, r * 0.55, 1.0, 10, SABLE, SABLE, rnd() * 3); // la plage
  g.prism(x, y + 1.5, z, r * 0.55, r * 0.3, 0.9, 8, mix(SABLE, 0x7cae5a, 0.3), mix(SABLE, 0x7cae5a, 0.5), rnd() * 3); // le sommet, un peu d'herbe
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) palmier(g, x + (rnd() - 0.5) * r * 0.5, y + 2.3, z + (rnd() - 0.5) * r * 0.5, 5 + rnd() * 3, rnd);
  for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) {
    const a = rnd() * Math.PI * 2;
    rocher(g, x + Math.cos(a) * r * 0.9, y, z + Math.sin(a) * r * 0.9, 0.8 + rnd() * 1.1, choisir(ROCHE, rnd), rnd);
  }
}

/** Une aiguille de roche : un empilement de prismes qui s'effilent, de teintes alternées (du calcaire clair au roc sombre). */
function aiguille(g: Builder, x: number, y: number, z: number, h: number, r: number, rnd: () => number) {
  const n = 4;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    g.prism(x + (rnd() - 0.5) * 0.5, y + h * k, z + (rnd() - 0.5) * 0.5, r * (1 - k * 0.6), r * (1 - (k + 1 / n) * 0.6), h / n + 0.1, 6, ROCHE[i % 3]!, shade(ROCHE[(i + 1) % 3]!, 1.08), rnd() * 3);
  }
  g.prism(x, y + h, z, r * 0.4, 0.1, r * 0.5, 5, ROCHE[0]!, ROCHE[0]!, rnd() * 3);
}

/** Une cabane de pêcheur sur pilotis : une plateforme à 2 m de l'eau sur quatre pieux, des murs de planches, un toit de chaume en pointe, un ponton. */
function cabanePilotis(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const mur = choisir([BLANC, 0xd9c7a0, 0xa8d5d8], rnd);
  for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) boite(g, r, sx - 0.18, sx + 0.18, 0, 2.2, sz - 0.18, sz + 0.18, 0x6a4a2e);
  boite(g, r, -2.8, 2.8, 2.2, 2.45, -2.8, 2.8, PLANCHE[0]);
  boite(g, r, -2.0, 2.0, 2.45, 4.6, -2.0, 2.0, mur, shade(mur, 0.92));
  boite(g, r, -0.5, 0.5, 2.45, 4.0, 1.98, 2.06, 0x6a4a2e); // la porte
  boite(g, r, 2.0, 2.06, 3.2, 4.0, -0.9, 0.1, 0x2a6fb0); // une fenêtre
  g.prism(x, y + 4.6, z, 3.4, 0.15, 1.9, 4, 0xb8955a, 0xc9a96a, cap + Math.PI / 4); // le chaume
  boite(g, r, -0.8, 0.8, 2.2, 2.4, 2.8, 8.5, PLANCHE[1]); // le ponton
  for (let i = 1; i <= 3; i++) boite(g, r, -0.7, -0.5, 0, 2.2, 2.8 + i * 1.8, 3.0 + i * 1.8, 0x6a4a2e);
}

/** Un voilier : une coque blanche à liston de couleur, un mât, une grand-voile et un foc (les voiles sont à plus de 4,6 m : au large seulement). */
function voilier(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const filet = choisir([0x1d3f7a, 0xa83a4a, 0x1f8f9a], rnd);
  const L = 4.2 + rnd() * 2.2;
  boite(g, r, -1.3, 1.3, 0, 0.9, -L, L * 0.75, BLANC, shade(BLANC, 0.9));
  boite(g, r, -1.35, 1.35, 0.7, 0.9, -L, L * 0.75, filet);
  g.prism(...pt(r, 0, 0, L * 0.75), 1.3, 0.05, 1.25, 4, BLANC, BLANC, cap + Math.PI / 4);
  boite(g, r, -0.8, 0.8, 0.9, 1.7, -L * 0.5, L * 0.1, 0xd9c7a0);
  const h = 8 + rnd() * 3;
  tube(g, pt(r, 0, 0.9, L * 0.1), pt(r, 0, h, L * 0.1), 0.07, 4, 0xe9e6dc);
  for (const e of [0.05, -0.05]) {
    const [a, b] = e > 0 ? [0, 1] : [1, 0];
    const p = [pt(r, e, 1.8, L * 0.1 - 0.2), pt(r, e, h - 0.4, L * 0.1 - 0.1), pt(r, e, 1.8, L * 0.1 - 3.8 - rnd() * 0.5)];
    g.tri(p[a]!, p[b]!, p[2]!, BLANC);
    const f = [pt(r, e, 1.5, L * 0.1 + 0.4), pt(r, e, h - 1.8, L * 0.1 + 0.2), pt(r, e, 1.3, L * 0.75 - 0.3)];
    g.tri(f[a]!, f[b]!, f[2]!, shade(filet, 1.15));
  }
}

/** Une barque de pêcheur : une coque courte et haute de bord, un banc, une rame posée en travers. */
function barque(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const c = choisir([0x2a6fb0, 0xf6f3ea, 0x1f8f9a, 0xa83a4a], rnd);
  boite(g, r, -0.9, 0.9, 0, 0.7, -2.3, 2.0, c, shade(c, 0.9));
  g.prism(...pt(r, 0, 0, 2.0), 0.9, 0.05, 0.9, 4, c, c, cap + Math.PI / 4);
  boite(g, r, -0.8, 0.8, 0.35, 0.45, -0.3, 0.4, PLANCHE[0]);
  tube(g, pt(r, -1.4, 0.8, -0.8), pt(r, 1.4, 0.55, -0.3), 0.05, 4, 0x6a4a2e);
}

/** Une bouée de balisage : un flotteur rouge et blanc, un mât et son voyant (les bouées « qui dansent » sont celles du bord de route, `bordJeu.ts`). */
function bouee(g: Builder, x: number, y: number, z: number) {
  g.prism(x, y, z, 0.7, 0.55, 0.6, 8, 0xe85a5a, 0xf3f1ea, 0);
  g.prism(x, y + 0.6, z, 0.55, 0.4, 0.4, 8, 0xf3f1ea, 0xe85a5a, 0);
  tube(g, [x, y + 0.8, z], [x, y + 2.2, z], 0.05, 4, 0x4a4f58);
  g.prism(x, y + 2.2, z, 0.3, 0.05, 0.4, 4, 0xe85a5a, 0xf3f1ea, 0);
}

/** Un phare sur son rocher : un socle de roche, un fût blanc à bandes bleues qui s'effile, une galerie, une lanterne (calque lumineux), un toit. */
function phare(c: CalquesDecor, x: number, y: number, z: number, h: number, rnd: () => number) {
  const g = c.decor;
  g.prism(x, y, z, 6.5, 4.6, 2.0, 7, ROCHE[1]!, ROCHE[0]!, rnd() * 3);
  g.prism(x + 1.2, y + 2.0, z - 0.8, 4.2, 2.8, 2.0, 6, ROCHE[0]!, ROCHE[2]!, rnd() * 3);
  const y0 = y + 3.8;
  for (let i = 0; i < 4; i++) g.prism(x, y0 + (i * (h - 3.6)) / 4, z, 2.4 - i * 0.28, 2.4 - (i + 1) * 0.28, (h - 3.6) / 4, 8, i % 2 ? 0x2a6fb0 : BLANC, i % 2 ? 0x2a6fb0 : BLANC, 0);
  g.prism(x, y + h, z, 2.2, 2.2, 0.35, 8, 0x4a4f58, 0x4a4f58, 0);
  c.decorLumineux.prism(x, y + h + 0.35, z, 1.2, 1.1, 1.5, 8, 0xfff1b0, 0xffffff, 0);
  g.prism(x, y + h + 1.85, z, 1.5, 0.1, 1.2, 8, 0x2a6fb0, 0x2a6fb0, 0);
  c.decorLumineux.halo(x, y + h + 1, z, 0xfff1b0, 7);
}

/** Une maison de village de pêcheurs : murs blancs, toit à deux pans bleu ou turquoise, une porte, deux volets. */
function maison(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const w = 2.2 + rnd() * 0.8;
  const L = 3 + rnd() * 1.4;
  const toit = choisir(TOITS, rnd);
  boite(g, r, -w, w, 0, 3.0, -L, L, BLANC, shade(BLANC, 0.94));
  for (let i = 0; i < 3; i++) {
    const k = i / 3;
    boite(g, r, -w - 0.4 + k * w, w + 0.4 - k * w, 3.0 + i * 0.5, 3.5 + i * 0.5, -L - 0.4, L + 0.4, shade(toit, 0.9 + i * 0.07));
  }
  boite(g, r, -0.5, 0.5, 0, 2.1, L - 0.02, L + 0.06, 0x6a4a2e);
  for (const s of [-1.3, 1.3]) boite(g, r, s - 0.3, s + 0.3, 1.2, 2.1, L - 0.02, L + 0.05, 0x1f8f9a);
}

/** Une jetée de bois : un plancher de planches à deux bruns, des pieux qui descendent à l'eau, une main courante. `L` : la longueur. */
function jetee(g: Builder, x: number, y: number, z: number, cap: number, L: number) {
  const r = repereSol(x, y, z, cap);
  for (let i = 0; i < L / 0.9; i++) boite(g, r, -1.3, 1.3, 1.2, 1.42, i * 0.9, i * 0.9 + 0.84, PLANCHE[i % 2]!);
  for (let i = 0; i <= L / 3; i++) {
    for (const s of [-1.2, 1.2]) boite(g, r, s - 0.12, s + 0.12, 0, 1.2, i * 3, i * 3 + 0.24, 0x6a4a2e);
  }
  boite(g, r, -1.32, -1.2, 1.4, 2.1, 0, L, BLANC);
}

/** Un conteneur isolé (accessoire du village), posé sur le sable, une couleur ; jamais deux côte à côte. */
function conteneur(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const c = choisir(CONTENEURS, rnd);
  boite(g, r, -1.2, 1.2, 0, 2.6, -3, 3, c, shade(c, 0.9));
  boite(g, r, -1.2, 1.2, 2.56, 2.6, -3, 3, shade(c, 0.7));
}

/** Un bloc droit étroit, sans rebords retirés, à plat : où l'arche de roche enjambe la route. */
const etroitePlat = (b: Block): boolean => b.kind === "straight" && !isCurve(b.kind) && !b.open && !b.shoulder && !b.cuve && !b.rise && b.w0 === b.w1 && b.w0 <= 14.5 && !b.mark && !b.bumpy && b.crown === undefined && b.tilt === undefined && b.tilt0 === undefined && !b.fx;

/**
 * L'arche de roche : deux piliers de roche à 2,2 m du rebord (ils partent du sol lointain, sous l'eau), un linteau de roche à plus de 7 m de la route (le passage est à
 * 4,6 m), des stalactites sous la voûte et des palmes en couronne. Un seul groupe, trois poses : deux pieds (au sol), le linteau (surplomb).
 */
function arche(s: { log?: Parameters<typeof placed>[0] }, c: CalquesDecor, x: Contexte, b: Block, rnd: () => number) {
  const r = repereBloc(b, CELL / 2);
  const w = blockHalfWidth(b, CELL / 2) + 2.8;
  const groupe = s.log?.group() ?? 0;
  const meta = (part: "pied" | "surplomb") => ({ kind: "arche-roche", part, appui: "sol", group: groupe, block: b.index, style: x.palette }) as const;
  const g = c.decor;
  const bas = x.floorY - r.o[1];
  const haut = 9.6;
  const hw = w - 2.8; // le demi-largeur de la route
  for (const sens of [-1, 1]) {
    placed(s.log, meta("pied"), [g], () => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        const y0 = bas + (haut - bas) * k;
        const rr = (3.6 - 1.2 * k) * (0.92 + rnd() * 0.1);
        const [px, py, pz] = pt(r, sens * (hw + 6.6 - 0.8 * k), y0, (rnd() - 0.5) * 0.4);
        g.prism(px, py, pz, rr, rr * 0.9, (haut - bas) / n + 0.05, 6, ROCHE[i % 3]!, shade(ROCHE[(i + 1) % 3]!, 1.08), rnd() * 3);
      }
    });
  }
  placed(s.log, meta("surplomb"), [g, c.decorLumineux], () => {
    const L = hw + 6.0;
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.5) / 5 * 2 - 1; // −1 … 1 : le linteau, plus épais au milieu
      const ep = 1.6 + 0.9 * (1 - Math.abs(k));
      const [px, py, pz] = pt(r, k * L, haut + 0.2, (rnd() - 0.5) * 0.5);
      g.prism(px, py, pz, 3.2 + rnd() * 0.5, 2.6, ep, 6, ROCHE[i % 3]!, shade(ROCHE[(i + 2) % 3]!, 1.12), rnd() * 3);
    }
    for (const t of [-0.55, -0.1, 0.4]) { // des stalactites sous la voûte
      const [px, py, pz] = pt(r, t * w, haut - 0.1, (rnd() - 0.5) * 2);
      g.prism(px, py - 1.0, pz, 0.7, 0.05, 1.1, 4, ROCHE[1]!, ROCHE[1]!, rnd() * 3);
    }
    const [tx, ty, tz] = pt(r, 0, haut + 2.4, 0);
    for (let i = 0; i < 2; i++) palmier(g, tx + (rnd() - 0.5) * 3, ty + 0.1, tz + (rnd() - 0.5) * 2, 3 + rnd() * 1.4, rnd); // la crête, un peu de vert
  });
}

export const DECOR = {
  ...moduleDecor({
    densite: [1.4, 1.7, 1.2, 0.5],
    terrain: FORME,
    teinte,
    recette(c, x, p, rnd) {
      const mer = p.y - x.floorY < 0.6;
      const y = mer ? x.floorY : p.y; // les places de la mer sont parfois un peu sous l'eau : tout s'appuie sur le sol lointain // au niveau de la mer : des îlots, des voiliers, des cabanes sur pilotis, des aiguilles ; sur le sable : le reste
      const k = rnd();
      const cap = versRoute(p);
      if (mer) {
        if (k < 0.3) ilot(c.decor, p.x, y, p.z, 4.5 + rnd() * 4, rnd);
        else if (k < 0.5) voilier(c.decor, p.x, y, p.z, cap + (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.6, rnd);
        else if (k < 0.62) cabanePilotis(c.decor, p.x, y, p.z, cap, rnd);
        else if (k < 0.74) aiguille(c.decor, p.x, y, p.z, 7 + rnd() * 9, 2.2 + rnd() * 1.6, rnd);
        else if (k < 0.8 && p.anneau === 2) phare(c, p.x, y, p.z, 16 + rnd() * 6, rnd);
        else if (k < 0.9) bouee(c.decor, p.x, y, p.z);
        return;
      }
      if (k < 0.34) {
        for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) palmier(c.decor, p.x + i * 2.4, y, p.z + (rnd() - 0.5) * 3, 5 + rnd() * 3, rnd);
      } else if (k < 0.5) {
        rocher(c.decor, p.x, y, p.z, 1.6 + rnd() * 2.2, choisir(ROCHE, rnd), rnd);
        if (rnd() < 0.6) rocher(c.decor, p.x + 2.4, y, p.z + 1.6, 1 + rnd() * 1.2, choisir(ROCHE, rnd), rnd);
      } else if (k < 0.62) {
        maison(c.decor, p.x, y, p.z, cap, rnd);
      } else if (k < 0.74) {
        jetee(c.decor, p.x, y, p.z, cap, 8 + rnd() * 8);
        if (rnd() < 0.7) barque(c.decor, p.x + 2.6, y, p.z + 1.5, cap + Math.PI / 2, rnd);
      } else if (k < 0.8) {
        aiguille(c.decor, p.x, y, p.z, 6 + rnd() * 6, 2 + rnd(), rnd);
      } else if (k < 0.84) {
        conteneur(c.decor, p.x, y, p.z, cap, rnd);
      } else {
        palmier(c.decor, p.x, y, p.z, 5 + rnd() * 3.4, rnd);
      }
    },
    remplissage(g, x, p, rnd) {
      if (p.y - x.floorY < 0.6) {
        if (rnd() < 0.35) ilot(g, p.x, x.floorY, p.z, 5 + rnd() * 5, rnd); // les places de la mer du remplissage sont un peu sous l'eau : l'îlot s'appuie sur le sol lointain
        return;
      }
      if (rnd() < 0.6) palmier(g, p.x, p.y, p.z, 4.5 + rnd() * 3.4, rnd);
      else rocher(g, p.x, p.y, p.z, 1.6 + rnd() * 2, choisir(ROCHE, rnd), rnd);
    },
    plus(s, c, x, near) {
      // Les arches de roche qui enjambent la route : au milieu de chaque série de trois blocs droits étroits (la figure « sous l'arche »), trois au plus ; une suite à part.
      const rnd = (() => {
        let a = x.track.blocks.length * 7919 + 13;
        return () => ((a = (a * 1103515245 + 12345) >>> 0), a / 4294967296);
      })();
      let n = 0;
      const bs = x.track.blocks;
      for (let i = 1; i + 1 < bs.length && n < 3; i++) {
        if (!etroitePlat(bs[i - 1]!) || !etroitePlat(bs[i]!) || !etroitePlat(bs[i + 1]!)) continue;
        const b = bs[i]!;
        c.decor.mute = c.decorLumineux.mute = !!near && !near(b.cx, b.cz);
        arche(s, c, x, b, rnd);
        c.decor.mute = c.decorLumineux.mute = false;
        n++;
        i += 2;
      }
    },
  }),
  eau: eauDuLagon,
};
