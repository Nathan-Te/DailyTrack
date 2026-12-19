// Lot TT2 — le décor du Port-Plage (palier 1, chargé à la demande) : en plein soleil, du sable clair et des palmiers, des cabanes de plage rayées et leurs parasols,
// une promenade en planches, des piles de conteneurs colorés, des grues de quai, un phare, et sur l'eau des bateaux amarrés et des bouées. Trois valeurs nettes (comme
// le Volcan) : la route **anthracite** entre le sable et le béton **clairs** et la mer **turquoise**. Au passage resserré de la figure « sous la grue », **un portique de
// grue enjambe la route** (`plus`) : ses pieds sont au sol, sa poutre à plus de 7 m (le passage est à 4,6 m, règles de pose du lot 37), un conteneur pendu dessous.
// Rendu seul : la simulation ne voit rien de tout cela (la mer est le vide du bas-côté, le sable un revêtement d'avant). Les couleurs évitent l'orange de la voiture.
import { CELL, blockHalfWidth, isCurve, type Block } from "@cdj/sim";
import { mix, shade, type Builder } from "../../meshKit";
import { placed } from "../../decorPose";
import { boite, pt, repereBloc, repereSol, tube } from "../outils";
import { moduleDecor, versRoute } from "./commun";
import type { CalquesDecor, Contexte } from "../types";

/** Les teintes du Port-Plage : béton clair, planches, conteneurs (jamais l'orange de la voiture), gréement. */
export const BETON_CLAIR = 0xe6e2d6;
export const PLANCHE = [0x9a6b3e, 0x8a5c33] as const;
export const CONTENEURS = [0x1fa59a, 0xf2c230, 0x2e66d0, 0x2f9a4a, 0xe9e6dc, 0x7a4fb0, 0xa83a4a] as const;
export const BLEU_GRUE = 0x2a5fb0;
const FEUILLE = [0x2f9a4a, 0x56c25c, 0x3fae52] as const;

const choisir = <T>(l: readonly T[], rnd: () => number): T => l[Math.floor(rnd() * l.length)]!;

/** Un palmier : un tronc qui penche (trois tronçons), une couronne de palmes qui retombent, deux noix. */
function palmier(g: Builder, x: number, y: number, z: number, h: number, rnd: () => number) {
  const a = rnd() * Math.PI * 2;
  const [dx, dz] = [Math.cos(a) * h * 0.1, Math.sin(a) * h * 0.1];
  let [px, py, pz] = [x, y, z];
  for (let i = 0; i < 3; i++) {
    const [nx, ny, nz] = [px + dx, py + h / 3, pz + dz];
    tube(g, [px, py, pz], [nx, ny, nz], 0.24 - i * 0.04, 5, mix(0x8a6a45, 0x6f5336, i / 3), 0.2 - i * 0.04);
    [px, py, pz] = [nx, ny, nz];
  }
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * Math.PI * 2 + rnd() * 0.4;
    const c = choisir(FEUILLE, rnd);
    tube(g, [px, py, pz], [px + Math.cos(t) * 2.1, py - 0.7 - rnd() * 0.5, pz + Math.sin(t) * 2.1], 0.2, 4, c, 0.02);
  }
  g.box(px - 0.14, py - 0.3, pz - 0.14, px + 0.14, py, pz + 0.14, 0x4a3320);
}

/** Une cabane de plage rayée (murs de deux tons, toit en pointe, porte) et son parasol. */
function cabane(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const [c0, c1] = choisir([[0xf3ead6, 0x2fa6c8], [0xf3ead6, 0xd9548a], [0xf3ead6, 0x2e66d0], [0xfff1b0, 0x2fa6c8]] as const, rnd);
  for (let i = 0; i < 6; i++) boite(g, r, -1.8 + i * 0.6, -1.2 + i * 0.6, 0, 2.3, -1.5, 1.5, i % 2 ? c1 : c0);
  boite(g, r, -0.35, 0.35, 0, 1.7, 1.5, 1.56, 0x6a4a2e);
  g.prism(x, y + 2.3, z, 2.9, 0.1, 1.2, 4, shade(c1, 0.8), c1, cap + Math.PI / 4);
  const [px, pz] = [x + Math.cos(cap) * 3.4, z - Math.sin(cap) * 3.4];
  tube(g, [px, y, pz], [px, y + 2.3, pz], 0.05, 4, 0xe9e6dc);
  g.prism(px, y + 2.1, pz, 1.5, 0.05, 0.45, 8, c1, c0, rnd());
}

/** Une pile de conteneurs : `n` rangées sur deux ou trois, jusqu'à trois hauteurs, de couleurs vives. */
function pile(g: Builder, x: number, y: number, z: number, cap: number, n: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  for (let i = 0; i < n; i++) {
    const hauteur = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < hauteur; k++) {
      const c = choisir(CONTENEURS, rnd);
      const a0 = i * 2.7;
      boite(g, r, -3, 3, k * 2.6, (k + 1) * 2.6 - 0.04, a0, a0 + 2.5, c, shade(c, 0.9));
      boite(g, r, -3, 3, (k + 1) * 2.6 - 0.04, (k + 1) * 2.6, a0, a0 + 2.5, shade(c, 0.7)); // le toit, un ton plus sombre
    }
  }
}

/** Une grue de quai à flèche (pas celle qui enjambe la route) : un fût bleu, une cabine, une flèche inclinée vers l'eau et son tirant. */
function grueQuai(g: Builder, x: number, y: number, z: number, cap: number, h: number) {
  const r = repereSol(x, y, z, cap);
  boite(g, r, -1.4, 1.4, 0, 1, -1.4, 1.4, BETON_CLAIR);
  boite(g, r, -0.6, 0.6, 1, h, -0.6, 0.6, BLEU_GRUE);
  boite(g, r, -1.0, 1.0, h - 2, h, -1.2, 1.2, 0xe9e6dc);
  tube(g, pt(r, 0, h - 0.5, 0), pt(r, 0, h + 5, 15), 0.28, 5, BLEU_GRUE);
  tube(g, pt(r, 0, h + 2.5, 0.3), pt(r, 0, h + 5, 15), 0.07, 4, 0x4a4f58);
  tube(g, pt(r, 0, h + 5, 15), pt(r, 0, h + 1, 15), 0.05, 4, 0x4a4f58);
}

/** Un bateau amarré : une coque (à la ligne de flottaison), une cabine blanche, un mât et sa voile ; une voile ou une cheminée. */
function bateau(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  const coque = choisir([0x1d3f7a, 0xf3f1ea, 0xa83a4a, 0x2fa6c8], rnd);
  const L = 4 + rnd() * 3;
  boite(g, r, -1.4, 1.4, -0.0, 1.1, -L, L, coque, shade(coque, 0.9));
  boite(g, r, -1.45, 1.45, 0.75, 0.9, -L, L, 0xf3f1ea); // le liston
  g.prism(...pt(r, 0, 0, L), 1.4, 0.05, 1.1, 4, coque, coque, cap + Math.PI / 4);
  if (rnd() < 0.5) {
    boite(g, r, -0.9, 0.9, 1.1, 2.2, -L * 0.4, L * 0.3, 0xf3f1ea);
    tube(g, pt(r, 0, 1.1, -L * 0.1), pt(r, 0, 6.2, -L * 0.1), 0.06, 4, 0xe9e6dc);
    g.tri(pt(r, 0.04, 2.0, -L * 0.1 + 0.2), pt(r, 0.04, 6.0, -L * 0.1 + 0.1), pt(r, 0.04, 2.0, -L * 0.1 + 3.2), 0xffffff);
    g.tri(pt(r, -0.04, 2.0, -L * 0.1 + 0.2), pt(r, -0.04, 2.0, -L * 0.1 + 3.2), pt(r, -0.04, 6.0, -L * 0.1 + 0.1), 0xffffff);
  } else {
    boite(g, r, -0.9, 0.9, 1.1, 2.6, -L * 0.6, L * 0.2, 0xf3f1ea);
    boite(g, r, -0.5, 0.5, 2.6, 3.2, -L * 0.45, L * 0.05, 0x2fa6c8);
  }
}

/** Une bouée : un flotteur rouge et blanc (à rayures), un mât et son voyant. */
function bouee(g: Builder, x: number, y: number, z: number) {
  g.prism(x, y, z, 0.7, 0.55, 0.5, 8, 0xe85a5a, 0xf3f1ea, 0);
  g.prism(x, y + 0.5, z, 0.55, 0.4, 0.4, 8, 0xf3f1ea, 0xe85a5a, 0);
  tube(g, [x, y + 0.9, z], [x, y + 2.2, z], 0.05, 4, 0x4a4f58);
  g.prism(x, y + 2.2, z, 0.3, 0.05, 0.4, 4, 0xe85a5a, 0xf3f1ea, 0);
}

/** Un phare : un fût blanc à bandes rouges qui s'effile, une galerie, une lanterne (calque lumineux) et son toit. */
function phare(c: CalquesDecor, x: number, y: number, z: number, h: number) {
  const g = c.decor;
  g.prism(x, y, z, 3.2, 2.6, 1.4, 8, BETON_CLAIR, BETON_CLAIR, 0);
  for (let i = 0; i < 4; i++) g.prism(x, y + 1.4 + (i * (h - 1.4)) / 4, z, 2.4 - i * 0.28, 2.4 - (i + 1) * 0.28, (h - 1.4) / 4, 8, i % 2 ? 0xe85a5a : 0xf3f1ea, i % 2 ? 0xe85a5a : 0xf3f1ea, 0);
  g.prism(x, y + h, z, 2.2, 2.2, 0.35, 8, 0x4a4f58, 0x4a4f58, 0);
  c.decorLumineux.prism(x, y + h + 0.35, z, 1.2, 1.1, 1.5, 8, 0xfff1b0, 0xffffff, 0);
  g.prism(x, y + h + 1.85, z, 1.5, 0.1, 1.2, 8, 0xe85a5a, 0xe85a5a, 0);
  c.decorLumineux.halo(x, y + h + 1, z, 0xfff1b0, 7);
}

/** Un bout de promenade en planches : un plancher à deux bruns qui alternent, des poteaux et une main courante. */
function promenade(g: Builder, x: number, y: number, z: number, cap: number, L: number) {
  const r = repereSol(x, y, z, cap);
  for (let i = 0; i < L / 0.9; i++) boite(g, r, -1.6, 1.6, 0.0, 0.22, i * 0.9, i * 0.9 + 0.84, PLANCHE[i % 2]!);
  for (let i = 0; i <= L / 3; i++) boite(g, r, -1.6, -1.5, 0.22, 1.1, i * 3, i * 3 + 0.1, 0xe9e6dc);
  boite(g, r, -1.62, -1.48, 1.0, 1.1, 0, L, 0xe9e6dc);
}

/** Un amas de bittes d'amarrage et de caisses sur le quai. */
function bittes(g: Builder, x: number, y: number, z: number, cap: number, rnd: () => number) {
  const r = repereSol(x, y, z, cap);
  for (let i = 0; i < 3; i++) g.prism(...pt(r, i * 1.6 - 1.6, 0, 0), 0.32, 0.26, 0.8, 6, 0x2a2b30, 0xf2c230, 0);
  boite(g, r, 1.5, 3, 0, 1.3, -0.6, 1.4, choisir(CONTENEURS, rnd));
}

/** Un bloc droit étroit, sans rebords retirés, à plat : où une grue enjambe la route. */
const etroitePlat = (b: Block): boolean => b.kind === "straight" && !isCurve(b.kind) && !b.open && !b.shoulder && !b.cuve && !b.rise && b.w0 === b.w1 && b.w0 <= 14.5 && !b.mark && !b.bumpy && b.crown === undefined && b.tilt === undefined && b.tilt0 === undefined && !b.fx;

/**
 * Le portique de grue : deux pieds à 2 m du rebord, une poutre à 7 m de la route (le passage est à 4,6 m), un chariot, des câbles et un conteneur pendu
 * (son dessous à 5,4 m). Un seul groupe, trois poses : pieds (au sol), poutre (surplomb).
 */
function portique(s: { log?: Parameters<typeof placed>[0] }, c: CalquesDecor, x: Contexte, b: Block, rnd: () => number) {
  const r = repereBloc(b, CELL / 2);
  const w = blockHalfWidth(b, CELL / 2) + 2.2;
  const groupe = s.log?.group() ?? 0;
  const meta = (part: "pied" | "surplomb") => ({ kind: "portique", part, appui: "sol", group: groupe, block: b.index, style: x.palette }) as const;
  const g = c.decor;
  const bas = x.floorY - r.o[1];
  for (const sens of [-1, 1]) {
    placed(s.log, meta("pied"), [g], () => {
      boite(g, r, sens * w - 0.7, sens * w + 0.7, bas, 0.6, -1.5, 1.5, BETON_CLAIR);
      boite(g, r, sens * w - 0.45, sens * w + 0.45, 0.6, 10.2, -1.2, 1.2, BLEU_GRUE);
      boite(g, r, sens * w - 0.5, sens * w + 0.5, 2.2, 2.7, -1.25, 1.25, 0xf3f1ea); // un anneau blanc, de la grue
    });
  }
  placed(s.log, meta("surplomb"), [g, c.decorLumineux], () => {
    boite(g, r, -w - 1.2, w + 1.2, 10.2, 11.6, -1.4, 1.4, BLEU_GRUE);
    boite(g, r, -w - 1.2, w + 1.2, 11.6, 11.8, -1.4, 1.4, 0xf3f1ea);
    const t = (rnd() - 0.5) * (w - 1.5);
    boite(g, r, t - 1.2, t + 1.2, 9.4, 10.2, -1.0, 1.0, 0x4a4f58); // le chariot
    const conteneur = choisir(CONTENEURS, rnd);
    boite(g, r, t - 1.0, t + 1.0, 5.4, 7.9, -3, 3, conteneur, shade(conteneur, 0.9));
    for (const a of [-2.6, 2.6]) for (const gg of [-0.8, 0.8]) tube(g, pt(r, t + gg, 7.9, a), pt(r, t + gg * 0.4, 9.4, a * 0.2), 0.04, 4, 0x2a2b30);
    boite(c.decorLumineux, r, w + 0.3, w + 0.7, 11.8, 12.1, -0.2, 0.2, 0xfff1b0); // le feu de la grue
  });
}

export const DECOR = moduleDecor({
  densite: [1.4, 1.6, 1.1, 0.4],
  recette(c, x, p, rnd) {
    const y = p.y;
    const mer = y - x.floorY < 0.6; // au niveau de la mer : des bateaux et des bouées ; sur le sable : le reste
    const k = rnd();
    const cap = versRoute(p);
    if (mer) {
      if (k < 0.34) bateau(c.decor, p.x, y, p.z, cap + (rnd() < 0.5 ? 0 : Math.PI / 2), rnd);
      else if (k < 0.6) bouee(c.decor, p.x, y, p.z);
      return;
    }
    if (k < 0.22) {
      for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) palmier(c.decor, p.x + i * 2.4, y, p.z + (rnd() - 0.5) * 3, 5 + rnd() * 2.6, rnd);
    } else if (k < 0.34) {
      cabane(c.decor, p.x, y, p.z, cap, rnd);
    } else if (k < 0.52) {
      pile(c.decor, p.x, y, p.z, cap, 2 + Math.floor(rnd() * 3), rnd);
    } else if (p.anneau >= 2 && k < 0.6) {
      grueQuai(c.decor, p.x, y, p.z, cap, 16 + rnd() * 6);
    } else if (p.anneau === 2 && k < 0.605) { // un phare est un repère : rare
      phare(c, p.x, y, p.z, 18 + rnd() * 8);
    } else if (k < 0.78) {
      promenade(c.decor, p.x, y, p.z, cap + Math.PI / 2, 8 + rnd() * 8);
    } else if (k < 0.88) {
      bittes(c.decor, p.x, y, p.z, cap, rnd);
    } else {
      palmier(c.decor, p.x, y, p.z, 5 + rnd() * 3, rnd);
    }
  },
  remplissage(g, x, p, rnd) {
    if (p.y - x.floorY < 0.6) return; // la mer : rien (les bateaux sont des recettes)
    if (rnd() < 0.5) palmier(g, p.x, p.y, p.z, 4.5 + rnd() * 3, rnd);
    else pile(g, p.x, p.y, p.z, versRoute(p), 1 + Math.floor(rnd() * 2), rnd);
  },
  plus(s, c, x, near) {
    // Les grues qui enjambent la route : au milieu de chaque série de trois blocs droits étroits (la figure « sous la grue »), trois au plus ; une suite à part.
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
      portique(s, c, x, b, rnd);
      c.decor.mute = c.decorLumineux.mute = false;
      n++;
      i += 2;
    }
  },
});

