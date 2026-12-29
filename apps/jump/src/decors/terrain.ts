import type { Rng } from "@cdj/core";
import type { Level } from "@cdj/jump-sim";
import type { Box, DecorItem, Keepout } from "../decor";
import type { OutilsDecors } from "../scene";
import type { DecorKind, Theme } from "../themes";
import { Dessin, decouper, facettes } from "@cdj/visuels/decors/dessin";
import type { Ligne } from "@cdj/visuels/decors/plan";
import { hasard } from "./lignes";

// Lot DA5 (et DA6 : Glace, Usine, Nuit, Désert, plus bas) — ce qui se pose sur le terrain et dedans : touffes, fougères, fleurs, lierre, lianes, racines et pierres (Forêt) ; joints éclairés et voyants (Néon) ; le dégradé sous les surfaces où l'on
// court. Les règles sont celles du décor du lot 9 (`decor.ts`) : tout reste derrière le personnage et les dangers, et à 1,5 tuile au moins de ce qu'il faut voir (`DISTANCE`).

/** La distance d'un détail à un danger, un ressort, un fanion… (tuiles) : celle du décor. */
export const DISTANCE = 1.5;

/** Tout ce qu'un détail évite : la liste du décor, et les dangers et mécaniques qui n'y sont pas (lasers, presses, stalactites, champignons, canons, plateformes, ennemis, étoiles, blocs animés). */
export function aEviter(level: Level, list: readonly Keepout[]): Keepout[] {
  const out = [...list];
  const boite = (x0: number, y0: number, x1: number, y1: number) => out.push({ kind: "pic", box: { x0, y0, x1, y1 } });
  const cases = (c: { col: number; row: number }, w = 1, h = 1) => boite(c.col, c.row, c.col + w, c.row + h);
  const T = 4096; // les unités de la simulation par tuile (`UNITS_PER_TILE`)
  const course = (l: { x: number; y: number; w: number; h: number }) => boite(l.x / T, l.y / T, (l.x + l.w) / T, (l.y + l.h) / T);
  for (const l of [level.mushrooms, level.stars, level.crumbles, level.blinks, level.alts, level.gates, ...level.bridges.map((b) => b.tiles), ...level.chains.map((c) => c.tiles)]) for (const c of l) cases(c);
  for (const s of level.stalactites) cases(s, 1, 2);
  for (const w of level.whirls) boite(w.c0, w.r0, w.c1 + 1, w.r1 + 1);
  for (const l of level.lasers) cases(l, l.axis === "h" ? l.length : 1, l.axis === "h" ? 1 : l.length);
  for (const b of level.laserBars) boite(Math.min(b.a.col, b.b.col), Math.min(b.a.row, b.b.row), Math.max(b.a.col, b.b.col) + (b.axis === "h" ? b.length : 1), Math.max(b.a.row, b.b.row) + (b.axis === "h" ? 1 : b.length));
  for (const p of level.presses) cases(p, p.width, p.travel + 1);
  for (const c of level.cannons) boite(c.col - (c.dir === "g" ? c.reach : 0), c.row - (c.dir === "h" ? c.reach : 0), c.col + 1 + (c.dir === "d" ? c.reach : 0), c.row + 1 + (c.dir === "b" ? c.reach : 0));
  for (const p of level.platforms) boite(Math.min(p.a.col, p.b.col), Math.min(p.a.row, p.b.row) - (p.radius ?? 0), Math.max(p.a.col, p.b.col) + p.width, Math.max(p.a.row, p.b.row) + 1 + (p.radius ?? 0));
  for (const p of level.patrollers) boite(p.c0, p.row - (p.amp ?? 0), p.c1 + 1, p.row + 1 + (p.amp ?? 0));
  for (const l of [...level.boulders, ...level.statues]) course(l.lane);
  return out;
}

const tuile = (level: Level, c: number, r: number) => (c >= 0 && c < level.width && r >= 0 && r < level.height ? level.tiles[r * level.width + c]! : -1);

/** La place d'un genre de détail : sa boîte (le dessin n'en sort pas), l'ancre et la fréquence. */
const genre = (id: string, anchor: DecorKind["anchor"], weight: number, x: number, y: number, w: number, h: number): DecorKind => ({ id, label: id, anchor, weight, parts: [{ shape: "rect", x, y, w, h, color: 0 }] });
const GENRES = [
  genre("touffe", "dessus", 8, -0.36, 0, 0.72, 0.4),
  genre("fougere", "dessus", 4, -0.42, 0, 0.84, 0.62),
  genre("fleurs", "dessus", 4, -0.24, 0, 0.48, 0.46),
  genre("lierre", "mur", 3, 0, -0.45, 0.2, 0.9),
];

const VERT = { sombre: 0x2f5c26, base: 0x3f7a30, clair: 0x5b9a3e, tige: 0x34582c, feuille: 0x3f6b33 } as const;
/** Blanc cassé, bleu, mauve : jamais le jaune de l'étoile ni le rouge des dangers. */
const FLEURS = [0xd9dccb, 0x7fa8e8, 0xb09ad8] as const;
/** Des verts sourds, comme la terre de la Forêt : une pierre brune y passait pour un objet. */
const TERRE = { pierre: 0x3f6a34, jour: 0x54823f, racine: 0x4a6234 } as const;
const PLAQUE = 0x1c0d38;
const JOINT = 0x35d8f0;
const VOYANTS = [0x35d8f0, 0xc04ad0] as const;

/** Un détail de la Forêt. `p` : du repère du détail (y vers le haut) à celui du niveau. */
function peindre(d: Dessin, it: DecorItem, r: () => number): void {
  const p = (u: number, v: number): [number, number] => [it.x + it.side * u * it.scale, -it.y + v * it.scale];
  const s = it.scale;
  if (it.kind === 0) {
    // Des brins courts à bout émoussé : rien de pointu, rien qui ressemble à un pic.
    for (let i = 0; i < 7; i++) {
      const [u, h, w] = [-0.27 + i * 0.09, 0.16 + r() * 0.2, 0.035];
      const v = u + (u + r() * 0.1 - 0.05) * 0.22;
      d.poly([p(u - w, 0), p(u + w, 0), p(v + w * 0.8, h), p(v - w * 0.8, h)], i % 3 === 0 ? VERT.sombre : i % 3 === 1 ? VERT.base : VERT.clair);
      d.poly(facettes(...p(v, h), w * 0.85 * s, 6), i % 3 === 0 ? VERT.sombre : i % 3 === 1 ? VERT.base : VERT.clair);
    }
  } else if (it.kind === 1) {
    for (const i of [-2, 2, -1, 1, 0]) {
      const c = i % 2 ? VERT.base : VERT.sombre;
      const tige = [p(0, 0), p(i * 0.06, 0.26), p(i * 0.13, 0.46 - Math.abs(i) * 0.05), p(i * 0.19, 0.52 - Math.abs(i) * 0.12)];
      d.ligne(tige, 0.035 * s, c);
      for (const q of tige.slice(1)) d.poly(facettes(q[0], q[1], 0.055 * s, 6), c);
    }
  } else if (it.kind === 2) {
    const c = FLEURS[Math.floor(r() * 3)]!;
    for (const [u, h] of [[-0.14, 0.26], [0.02, 0.37], [0.15, 0.2]] as const) {
      d.trait(...p(u * 0.5, 0), ...p(u, h), 0.03 * s, VERT.base);
      for (const [a, b] of [[-0.035, 0], [0.035, 0], [0, 0.035], [0, -0.035]] as const) d.poly(facettes(...p(u + a, h + b), 0.032 * s, 6), c);
    }
  } else {
    d.ligne([p(0.025, -0.44), p(0.045, 0), p(0.025, 0.44)], 0.035 * s, VERT.tige);
    for (let i = 0; i < 6; i++) d.poly(facettes(...p(0.06 + (i % 2) * 0.05, -0.38 + i * 0.15), 0.055 * s, 6, r()), i % 3 ? VERT.feuille : VERT.base);
  }
}

/** Les lianes : sous un plafond, là où trois cases sont libres, à distance de tout ce qu'il faut éviter. */
function* lianes(o: OutilsDecors, d: Dessin, level: Level, list: readonly Keepout[], r: () => number): Generator<void, Box[]> {
  const poses: Box[] = [];
  for (let row = 1; row < level.height - 3; row++) {
    yield;
    for (let col = 0; col < level.width; col++) {
      if (tuile(level, col, row - 1) !== o.TILE_SOLID || r() > 0.3) continue;
      if ([0, 1, 2].some((i) => tuile(level, col, row + i) !== 0)) continue;
      const [x, l] = [col + 0.2 + r() * 0.6, 0.6 + r() * 1.1];
      const box = { x0: x - 0.12, y0: row, x1: x + 0.12, y1: row + l };
      if (o.nearestKeepout(box, list) < DISTANCE || poses.some((b) => o.boxDistance(b, box) < 0.5)) continue;
      poses.push(box);
      const n = Math.ceil(l / 0.2);
      const p = Array.from({ length: n + 1 }, (_, i): [number, number] => [x + Math.sin(i * 1.1 + x) * 0.035, -row - (l * i) / n]);
      d.ligne(p, 0.035, VERT.tige);
      p.slice(1).forEach(([a, b], i) => d.poly(facettes(a + (i % 2 ? 0.05 : -0.05), b, i === n - 1 ? 0.075 : 0.055, 6, i), i % 3 ? VERT.feuille : VERT.base));
    }
  }
  return poses;
}

export interface Details {
  /** Derrière le jeu (profondeur du décor) : `leger` est gardé avec les effets réduits. */
  leger: Dessin;
  reste: Dessin;
  /** Dans la matière du terrain (découpé par le pochoir des blocs pleins), le dégradé d'abord. */
  matiere: Dessin;
  /** Les boîtes posées derrière le jeu (y vers le bas), pour les tests. */
  boites: Box[];
}

/** Ce qu'un thème du lot DA6 pose : sur le sol (le repère de `placeDecor`), sous un plafond, sur un mur, et dans la matière. */
interface Poses {
  sol(d: Dessin, p: (u: number, v: number) => [number, number], s: number, r: () => number): void;
  /** Sous un plafond : la part des cases qui en reçoivent, et le dessin (ancre en haut, `l` tuiles au plus). */
  pend: { part: number; l: readonly [number, number]; dessiner(d: Dessin, x: number, y: number, l: number, r: () => number): void };
  /** Au cœur de la matière : la part des cases, et le dessin. */
  dedans: { part: number; dessiner(d: Dessin, x: number, y: number, r: () => number): void };
  /** Le lierre aux murs. */
  lierre?: readonly [number, number];
}

/** Un petit glaçon ne se confond pas avec une stalactite qui tombe : aucun à moins de trois tuiles de l'une d'elles. */
export const LOIN_DES_STALACTITES = 3;

const NEIGE = [0xcfeaf4, 0xa4cbdc] as const;
const CRISTAL = [0x5fa9c6, 0x3d82a2] as const;
const GLACON = [0x6fb0cb, 0xa9d8e8] as const;
const ECLAT = [0x2f6885, 0x5c9ab4] as const;
const ACIER = [0x4a525b, 0x5d6872, 0x2b3036] as const;
const CABLE = 0x3c444c;
const TRAPPE = [0x1d2126, 0x4b545c, 0x101317] as const;
const HERBE_NUIT = [0x4250a0, 0x36428a] as const;
const STELE = [0x465290, 0x2b356e] as const;
const CHAMPIGNON = [0x8d9ad8, 0x56b6c4] as const;
const BRIQUE = [0x3b468c, 0x141a40] as const;
const SEC = [0x8a7a34, 0x7a6a2c, 0x7a5a26] as const;
const CAILLOU = [0x8f5a2b, 0xa56b36, 0xb98548, 0x9c6a35] as const;
const FOSSILE = [0x7d4519, 0x8a4d1f, 0xbb7434] as const;

const POSES: Record<"glace" | "usine" | "nuit" | "desert", Poses> = {
  glace: {
    sol(d, p, _s, r) {
      if (r() < 0.55) {
        d.poly([p(-0.34, 0), p(0.34, 0), p(0.06, 0.22), p(-0.18, 0.17)], NEIGE[0]);
        d.poly([p(0.06, 0.22), p(0.34, 0), p(0, 0)], NEIGE[1]);
      } else {
        for (const [a, h, w] of [[-0.17, 0.28, 0.12], [0, 0.4, 0.14], [0.17, 0.24, 0.12]] as const) {
          d.poly([p(a - w / 2, 0), p(a + w / 2, 0), p(a * 1.35, h)], CRISTAL[0]);
          d.poly([p(a, 0), p(a + w / 2, 0), p(a * 1.35, h)], CRISTAL[1]);
        }
      }
    },
    pend: {
      part: 0.3,
      l: [0.25, 0.45],
      dessiner(d, x, y, l) {
        for (const [a, k] of [[-0.14, 0.55], [0, 1], [0.14, 0.7]] as const) {
          d.poly([[x + a - 0.07, y], [x + a + 0.07, y], [x + a, y - l * k]], GLACON[0]);
          d.poly([[x + a, y], [x + a + 0.07, y], [x + a, y - l * k]], GLACON[1]);
        }
      },
    },
    dedans: {
      part: 0.08,
      dessiner(d, x, y, r) {
        const s = 0.11 + r() * 0.18;
        d.poly([[x, y + s * 1.3], [x + s * 0.8, y], [x, y - s * 1.1], [x - s * 0.8, y]], ECLAT[0], 0.75);
        d.poly([[x, y + s * 1.3], [x + s * 0.8, y], [x, y - s * 0.1]], ECLAT[1], 0.6);
      },
    },
  },
  usine: {
    sol(d, p, s, r) {
      if (r() < 0.5) {
        // Une bouche d'aération.
        d.poly([p(-0.24, 0), p(0.24, 0), p(0.24, 0.24), p(-0.24, 0.24)], ACIER[0]);
        d.poly([p(-0.3, 0.22), p(0.3, 0.22), p(0.3, 0.3), p(-0.3, 0.3)], ACIER[1]);
        for (let i = 0; i < 3; i++) d.poly([p(-0.15 + i * 0.12, 0.04), p(-0.09 + i * 0.12, 0.04), p(-0.09 + i * 0.12, 0.17), p(-0.15 + i * 0.12, 0.17)], ACIER[2]);
      } else {
        // Un tuyau coudé.
        d.ligne([p(-0.22, 0), p(-0.22, 0.28), p(-0.14, 0.36), p(0.2, 0.36)], 0.12 * s, ACIER[0]);
        d.poly([p(0.17, 0.27), p(0.27, 0.27), p(0.27, 0.45), p(0.17, 0.45)], ACIER[1]);
      }
    },
    pend: {
      part: 0.16,
      l: [0.3, 0.6],
      dessiner(d, x, y, l) {
        d.ligne(Array.from({ length: 9 }, (_, i): [number, number] => [x - 0.45 + i * 0.1125, y - l * (1 - (i / 4 - 1) ** 2)]), 0.055, CABLE);
      },
    },
    dedans: {
      part: 0.05,
      dessiner(d, x, y) {
        d.rect(x - 0.42, y - 0.25, x + 0.42, y + 0.25, TRAPPE[0]);
        for (const a of [-0.34, 0.28]) for (const b of [-0.18, 0.12]) d.rect(x + a, y + b, x + a + 0.06, y + b + 0.06, TRAPPE[1]);
        for (let i = 0; i < 3; i++) d.rect(x - 0.2, y - 0.14 + i * 0.11, x + 0.2, y - 0.09 + i * 0.11, TRAPPE[2]);
      },
    },
  },
  nuit: {
    sol(d, p, s, r) {
      const q = r();
      if (q < 0.55) {
        for (let i = -2; i <= 2; i++) d.poly([p(i * 0.1 - 0.04, 0), p(i * 0.1 + 0.04, 0), p(i * 0.16, 0.3 - Math.abs(i) * 0.06)], HERBE_NUIT[Math.abs(i) % 2]!);
      } else if (q < 0.8) {
        // Une petite stèle.
        d.poly([p(-0.18, 0), p(0.18, 0), p(0.18, 0.25), p(0.12, 0.37), p(0, 0.42), p(-0.12, 0.37), p(-0.18, 0.25)], STELE[0]);
        d.poly([p(-0.09, 0.23), p(0.09, 0.23), p(0.09, 0.28), p(-0.09, 0.28)], STELE[1]);
        d.poly([p(-0.025, 0.13), p(0.025, 0.13), p(0.025, 0.35), p(-0.025, 0.35)], STELE[1]);
      } else {
        for (const [a, k] of [[-0.12, 1], [0.14, 0.7]] as const) {
          d.poly([p(a - 0.025, 0), p(a + 0.025, 0), p(a + 0.025, 0.18 * k), p(a - 0.025, 0.18 * k)], CHAMPIGNON[0]);
          const [x, y] = p(a, 0.18 * k);
          d.poly(facettes(x, y, 0.11 * k * s, 12).map(([u, v]): [number, number] => [u, Math.max(y, v)]), CHAMPIGNON[1]);
        }
      }
    },
    pend: {
      part: 0.2,
      l: [0.35, 0.85],
      dessiner(d, x, y, l, r) {
        d.ligne([[x, y], [x + 0.08, y - l * 0.5], [x, y - l]], 0.05, HERBE_NUIT[1]);
        for (let i = 1; i <= l / 0.2; i++) d.poly(facettes(x + (i % 2 ? 0.1 : -0.07), y - i * 0.2, 0.07, 6, r()), HERBE_NUIT[i % 2]!);
      },
    },
    dedans: {
      part: 0.13,
      dessiner(d, x, y, r) {
        const s = 0.13 + r() * 0.18;
        d.rect(x - s * 1.6, y - s * 0.5, x + s * 1.6, y + s * 0.5, BRIQUE[0], 0.55);
        d.rect(x - s * 1.6, y - s * 0.5 - 0.05, x + s * 1.6, y - s * 0.5, BRIQUE[1], 0.55);
      },
    },
    lierre: HERBE_NUIT,
  },
  desert: {
    sol(d, p, s, r) {
      const q = r();
      if (q < 0.55) {
        for (let i = -3; i <= 3; i++) d.ligne([p(0, 0), p(i * 0.07, 0.2), p(i * 0.13, 0.32 - Math.abs(i) * 0.05)], 0.045 * s, SEC[Math.abs(i) % 2]!);
      } else if (q < 0.82) {
        // Des cailloux : des polygones bas, sans yeux ni rondeur d'ennemi.
        for (const [a, b, k, c] of [[-0.1, 0.07, 0.13, 0], [0.18, 0.05, 0.09, 1]] as const) {
          const [x, y] = p(a, b);
          d.poly(facettes(x, y, k * s, 7, r() * 6), CAILLOU[c]);
        }
      } else {
        // Un tesson.
        d.poly([p(-0.22, 0), p(-0.17, 0.3), p(0.19, 0.24), p(0.22, 0)], CAILLOU[2]);
        d.poly([p(0.05, 0.26), p(0.19, 0.24), p(0.22, 0), p(0.08, 0)], CAILLOU[3]);
      }
    },
    pend: {
      part: 0.22,
      l: [0.3, 0.75],
      dessiner(d, x, y, l) {
        for (const a of [-0.13, 0.02, 0.15]) d.ligne([[x + a, y], [x + a * 1.6, y - l * 0.45], [x + a * 1.2, y - l * 0.9]], 0.045, SEC[2]);
      },
    },
    dedans: {
      part: 0.1,
      dessiner(d, x, y, r) {
        const s = 0.1 + r() * 0.16;
        if (r() < 0.3) d.ligne(Array.from({ length: 9 }, (_, i): [number, number] => [x + Math.cos(0.4 + i * 0.62) * s, y + Math.sin(0.4 + i * 0.62) * s]), 0.05, FOSSILE[0], 0.7);
        else {
          const t = r() * 6;
          d.poly(facettes(x, y, s, 7, t), FOSSILE[1], 0.75);
          d.poly(facettes(x - 0.035, y + 0.05, s * 0.62, 7, t), FOSSILE[2], 0.7);
        }
      },
    },
  },
};

export const COULEURS_DES_DETAILS: readonly number[] = [...Object.values(VERT), ...FLEURS, ...Object.values(TERRE), PLAQUE, JOINT, ...VOYANTS, ...NEIGE, ...CRISTAL, ...GLACON, ...ECLAT, ...ACIER, CABLE, ...TRAPPE, ...HERBE_NUIT, ...STELE, ...CHAMPIGNON, ...BRIQUE];
export const COULEURS_DES_DETAILS_CLAIRS: readonly number[] = [...SEC, ...CAILLOU, ...FOSSILE];

function* poserSelonTheme(o: OutilsDecors, level: Level, theme: Theme, nom: keyof typeof POSES, levelId: string, r: () => number, list: readonly Keepout[], loin: (c: number, l: number) => number, out: Details): Generator<void, Details> {
  const v = POSES[nom];
  const plein = (c: number, l: number) => o.isMatterTile(tuile(level, c, l));
  const genres = [genre("sol", "dessus", 4, -0.36, 0, 0.72, 0.46), ...(v.lierre ? [genre("lierre", "mur", 1, 0, -0.45, 0.2, 0.9)] : [])];
  const items = o.placeDecor(level, { ...theme, decor: genres }, levelId, list);
  yield;
  for (const it of items) {
    const d = it.lite ? out.leger : out.reste;
    const p = (u: number, w: number): [number, number] => [it.x + it.side * u * it.scale, -it.y + w * it.scale];
    if (it.kind === 0) v.sol(d, p, it.scale, r);
    else {
      d.ligne([p(0.02, -0.44), p(0.05, 0), p(0.02, 0.44)], 0.04, v.lierre![1]);
      for (let i = 0; i < 6; i++) d.poly(facettes(...p(0.06 + (i % 2) * 0.05, -0.38 + i * 0.15), 0.06 * it.scale, 6, r()), v.lierre![i % 2]!);
    }
  }
  out.boites.push(...items.map((it) => it.box));
  // Sous les plafonds : deux cases libres, à distance de tout ce qu'il faut éviter (et, pour la glace, des stalactites).
  for (let row = 1; row < level.height - 2; row++) {
    yield;
    for (let col = 0; col < level.width; col++) {
      if (tuile(level, col, row - 1) !== o.TILE_SOLID || r() > v.pend.part) continue;
      if (tuile(level, col, row) !== 0 || tuile(level, col, row + 1) !== 0) continue;
      const [x, l] = [col + 0.3 + r() * 0.4, v.pend.l[0] + r() * (v.pend.l[1] - v.pend.l[0])];
      // Un câble de l'Usine est large : centré sur sa case, il n'en sort pas.
      const [u, demi] = nom === "usine" ? [col + 0.5, 0.48] : [x, 0.28];
      const box = { x0: u - demi, y0: row, x1: u + demi, y1: row + l };
      if (o.nearestKeepout(box, list) < DISTANCE || out.boites.some((b) => o.boxDistance(b, box) < 0.3)) continue;
      if (nom === "glace" && level.stalactites.some((s) => o.boxDistance(box, { x0: s.col, y0: s.row, x1: s.col + 1, y1: s.row + 2 }) < LOIN_DES_STALACTITES)) continue;
      out.boites.push(box);
      v.pend.dessiner(out.reste, u, -row, l, r);
    }
  }
  for (let l = 1; l < level.height; l++) {
    yield;
    for (let c = 1; c < level.width - 1; c++) {
      if (tuile(level, c, l) !== o.TILE_SOLID || loin(c, l) < DISTANCE || !(plein(c, l - 1) && plein(c, l + 1) && plein(c - 1, l) && plein(c + 1, l))) continue;
      if (r() < v.dedans.part) v.dedans.dessiner(out.matiere, c + 0.5, -l - 0.5, r);
    }
  }
  return out;
}

/** Par tranches (`yield`) : la construction s'étale sur plusieurs images. */
export function* poserDetails(o: OutilsDecors, level: Level, theme: Theme, ligne: Ligne, levelId: string, rng: Rng, liste: readonly Keepout[]): Generator<void, Details> {
  const r = hasard(rng);
  const { TILE_SOLID, isSpikeTile } = o;
  const plein = (l: Level, c: number, r: number) => o.isMatterTile(tuile(l, c, r));
  const list = aEviter(level, liste);
  const champ = o.keepoutField(level, list);
  yield;
  const loin = (c: number, l: number) => champ[l * level.width + c]!;
  const out: Details = { leger: new Dessin(), reste: new Dessin(), matiere: new Dessin(), boites: [] };
  const m = out.matiere;

  // Le dégradé sous les surfaces où l'on court : il s'éteint à l'approche d'un pic (le pic garde le fond qu'il a toujours eu).
  const [couleur, force, profondeur] = ligne.sol;
  const surface = (c: number, l: number) => tuile(level, c, l) === TILE_SOLID && !plein(level, c, l - 1);
  const pic = (c: number, l: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => isSpikeTile(tuile(level, c + i, l + j))));
  for (let l = 0; l < level.height; l++) {
    yield;
    for (let c = 0; c < level.width; c++) {
      if (!surface(c, l) || pic(c, l)) continue;
      const a = [c - 1, c + 1].map((v) => (surface(v, l) && pic(v, l) ? 0 : force)) as [number, number];
      // Par paliers : la courbe de la référence, en restant dans la matière.
      let avant: readonly [number, number] = [0, 1];
      for (const [t, k] of [[0.18, 0.62], [0.45, 0.25], [1, 0]] as const) {
        const [h0, h1] = [avant[0] * profondeur, t * profondeur];
        const n = [m.sommet(c, -l - h0, couleur, a[0] * avant[1]), m.sommet(c + 1, -l - h0, couleur, a[1] * avant[1]), m.sommet(c + 1, -l - h1, couleur, a[1] * k), m.sommet(c, -l - h1, couleur, a[0] * k)] as const;
        m.triangle(n[0], n[1], n[2]);
        m.triangle(n[0], n[2], n[3]);
        avant = [t, k];
      }
    }
  }

  if (ligne.terrain !== "foret" && ligne.terrain !== "neon") return yield* poserSelonTheme(o, level, theme, ligne.terrain, levelId, r, list, loin, out);

  if (ligne.terrain === "neon") {
    for (let l = 0; l < level.height; l++) {
      yield;
      for (let c = 0; c < level.width; c++) {
        if (tuile(level, c, l) !== TILE_SOLID || loin(c, l) < DISTANCE) continue;
        // Un joint toutes les deux tuiles, qui s'éteint vers le bas ; de loin en loin, un voyant dans la masse.
        if (surface(c, l) && c % 2 === 0 && surface(c - 1, l) && loin(c - 1, l) >= DISTANCE) {
          const n = [m.sommet(c - 0.02, -l - 0.1, JOINT, 0.42), m.sommet(c + 0.02, -l - 0.1, JOINT, 0.42), m.sommet(c + 0.02, -l - 0.95, JOINT, 0), m.sommet(c - 0.02, -l - 0.95, JOINT, 0)] as const;
          m.triangle(n[0], n[1], n[2]);
          m.triangle(n[0], n[2], n[3]);
        } else if (plein(level, c, l - 1) && plein(level, c, l + 1) && plein(level, c - 1, l) && plein(level, c + 1, l) && r() < 0.03) {
          m.rect(c + 0.14, -l - 0.64, c + 0.86, -l - 0.36, PLAQUE);
          for (let i = 0; i < 3; i++) m.rect(c + 0.24 + i * 0.2, -l - 0.55, c + 0.36 + i * 0.2, -l - 0.45, VOYANTS[i % 2]!, 0.7);
        }
      }
    }
    return out;
  }

  // Forêt : le décor de base est remplacé par ses détails (mêmes règles de pose), puis les lianes, puis la terre.
  const items = o.placeDecor(level, { ...theme, decor: GENRES }, levelId, list);
  yield;
  for (const it of items) peindre(it.lite ? out.leger : out.reste, it, r);
  out.boites.push(...items.map((it) => it.box), ...(yield* lianes(o, out.reste, level, list, r)));
  // Le gazon : des brins courts sur toute surface dégagée, entre les touffes.
  for (let l = 1; l < level.height; l++) {
    yield;
    for (let c = 0; c < level.width; c++) {
      if (!surface(c, l) || tuile(level, c, l - 1) !== 0 || loin(c, l - 1) < DISTANCE || loin(c, l) < DISTANCE) continue;
      for (let i = 0; i < 6; i++) {
        const [x, h, v] = [c + 0.08 + i * 0.16 + r() * 0.06, 0.07 + r() * 0.13, (r() - 0.5) * 0.08];
        (i % 2 ? out.leger : out.reste).poly([[x - 0.03, -l], [x + 0.03, -l], [x + v + 0.022, h - l], [x + v - 0.022, h - l]], i % 3 ? VERT.base : VERT.clair);
      }
    }
  }
  for (let l = 1; l < level.height; l++) {
    yield;
    for (let c = 1; c < level.width - 1; c++) {
      if (tuile(level, c, l) !== TILE_SOLID || loin(c, l) < DISTANCE) continue;
      const q = r();
      if (surface(c, l) && plein(level, c, l + 1) && q < 0.16) {
        // Une racine : deux brins qui descendent de l'herbe, de plus en plus fins.
        const [x, h, dx] = [c + 0.3 + r() * 0.4, 0.55 + r() * 0.6, (r() - 0.5) * 0.35];
        m.ligne([[x, -l - 0.22], [x + dx * 0.4, -l - 0.22 - h * 0.4], [x + dx, -l - 0.22 - h * 0.75]], 0.06, TERRE.racine, 0.85);
        m.ligne([[x + dx, -l - 0.22 - h * 0.75], [x + dx * 0.8, -l - 0.22 - h]], 0.035, TERRE.racine, 0.85);
        m.ligne([[x + dx * 0.4, -l - 0.22 - h * 0.4], [x - dx * 0.5, -l - 0.22 - h * 0.7]], 0.035, TERRE.racine, 0.85);
      } else if (plein(level, c, l - 1) && plein(level, c, l + 1) && plein(level, c - 1, l) && plein(level, c + 1, l) && q < 0.1) {
        const [x, y, s] = [c + 0.3 + r() * 0.4, -l - 0.3 - r() * 0.4, 0.1 + r() * 0.12];
        const b = facettes(x, y, s, 7, r() * 6);
        m.poly(b, TERRE.pierre, 0.9);
        m.poly(decouper(facettes(x + s * 0.3, y + s * 0.35, s * 0.6, 6), b), TERRE.jour, 0.9);
      }
    }
  }
  return out;
}
