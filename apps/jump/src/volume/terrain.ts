// Lot DA4 — le sol en volume : masse, biseaux (lumière en haut à gauche, toujours), trait sombre, matière, herbe ou bande néon, ombre portée.
// **Ce qu'on voit est ce qui tue** : le bord dessiné d'un bloc est le bord de sa tuile (les coins sortants sont à peine adoucis) ; la garniture
// commence au bord et descend dans la tuile. Construit une fois, par tronçons de colonnes.
import type { Level } from "@cdj/jump-sim";
import type { Outils } from "./prete";
import type { IceStyle, BeltStyle } from "../themes";
import type { LigneVolume } from "./lignes";
import { Peinture, hache, melange, type Point } from "./peinture";

/** `TILE_ICE` de la simulation (un test le compare). */
export const TUILE_GLACE = 10;
const TRONCON = 24;
const RAYON = 0.14;
const TRAIT = 0.07;

export interface Troncon {
  plein: Peinture;
  ombre: Peinture;
  lueur: Peinture;
}

export interface OptionsTerrain {
  glace: IceStyle;
  tapis: BeltStyle;
  /** Ni pierres, ni voyants, ni ombre portée (palier simple). */
  simple: boolean;
}

export function peindreTerrain(level: Level, l: LigneVolume, o: OptionsTerrain, jeu: Outils): Troncon[] {
  const { BELT_BAND, depthMap, isMatterTile, neighbourMask, tileShape, keepouts, nearestKeepout, beltDirection, sensDuPic } = jeu;
  const { width: W, height: H, tiles } = level;
  const profondeurs = depthMap(level);
  const dangers = keepouts(level);
  /** Plafond : la surface où l'on court sous une gravité inversée se lit comme un sol. */
  const plafonds = level.gates.length > 0;
  const code = (c: number, r: number): number => tiles[r * W + c]!;
  const matiere = (c: number, r: number): boolean => (r >= H ? false : c < 0 || c >= W || r < 0 ? true : isMatterTile(code(c, r)));
  const pic = (c: number, r: number): boolean => c >= 0 && c < W && r >= 0 && r < H && sensDuPic(code(c, r)) !== null;
  const prof = (c: number, r: number): number => (c < 0 || c >= W || r < 0 || r >= H ? 2 : Math.max(0, profondeurs[r * W + c]!));
  /** La couleur de la masse à un coin de la grille (colonne, rangée du coin) : elle s'assombrit loin des faces. */
  const coin = (c: number, r: number): number => melange(l.sol, l.profond, ((prof(c - 1, r - 1) + prof(c, r - 1) + prof(c - 1, r) + prof(c, r)) / 4 - 0.25) / 2.6);

  const troncons: Troncon[] = [];
  for (let c0 = 0; c0 < W; c0 += TRONCON) {
    const t: Troncon = { plein: new Peinture(), ombre: new Peinture(), lueur: new Peinture() };
    for (let c = c0; c < Math.min(W, c0 + TRONCON); c++) {
      for (let r = 0; r < H; r++) {
        if (matiere(c, r)) peindreTuile(t, c, r);
        else if (!o.simple) peindreOmbre(t.ombre, c, r);
      }
    }
    troncons.push(t);
  }
  return troncons;

  /** L'ombre portée, sur les cases vides seulement, échantillonnée aux sommets : douce, sans recouvrement, jamais un bord net. */
  function peindreOmbre(p: Peinture, c: number, r: number): void {
    const couvre = (x: number, y: number): number => {
      let n = 0;
      for (const dx of [-0.2, 0.2]) for (const dy of [-0.2, 0.2]) if (matiere(Math.floor(x - 0.32 + dx), Math.floor(-(y + 0.42 + dy)))) n++;
      return (n / 4) * 0.5;
    };
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const x0 = c + i / 2;
        const y0 = -r - 1 + j / 2;
        const pts: Point[] = [[x0, y0], [x0 + 0.5, y0], [x0 + 0.5, y0 + 0.5], [x0, y0 + 0.5]];
        const a = pts.map(([x, y]) => couvre(x, y));
        if (a.some((v) => v > 0)) p.forme(pts, (_q, k) => [0x000a10, a[k]!]);
      }
    }
  }

  function peindreTuile(t: Troncon, c: number, r: number): void {
    const p = t.plein;
    const s = tileShape(neighbourMask(level, c, r));
    const x0 = c;
    const x1 = c + 1;
    const y0 = -r - 1;
    const y1 = -r;
    const v = code(c, r);
    const glace = v === TUILE_GLACE;
    const tapis = beltDirection(v) !== 0;
    const h = hache(c, r);

    // La masse, coins sortants adoucis ; la couleur de chaque sommet suit la profondeur (bilinéaire entre les quatre coins).
    const cg = [coin(c, r), coin(c + 1, r), coin(c + 1, r + 1), coin(c, r + 1)] as const;
    const pts: Point[] = [];
    const arrondi = (cx: number, cy: number, debut: number, ext: boolean, sx: number, sy: number): void => {
      if (!ext) {
        pts.push([sx, sy]);
        return;
      }
      for (let i = 0; i <= 3; i++) {
        const a = debut + (i / 3) * (Math.PI / 2);
        pts.push([cx + Math.cos(a) * RAYON, cy + Math.sin(a) * RAYON]);
      }
    };
    arrondi(x0 + RAYON, y0 + RAYON, Math.PI, s.outer[3], x0, y0);
    arrondi(x1 - RAYON, y0 + RAYON, Math.PI * 1.5, s.outer[2], x1, y0);
    arrondi(x1 - RAYON, y1 - RAYON, 0, s.outer[1], x1, y1);
    arrondi(x0 + RAYON, y1 - RAYON, Math.PI / 2, s.outer[0], x0, y1);
    p.forme(pts, ([x, y]) => {
      if (glace) return [melange(o.glace.sheen, o.glace.base, y - y0), 1];
      const u = x - x0;
      return [melange(melange(cg[3], cg[2], u), melange(cg[0], cg[1], u), y - y0), 1];
    });

    // Matière : quelques pierres en relief, ou de grandes plaques et de rares voyants.
    if (!glace && !o.simple) {
      if (l.matiere === "pierres") {
        if (h % 13 === 0 || h % 13 === 6) {
          const rx = h % 2 ? 0.3 : 0.2;
          const ry = h % 2 ? 0.2 : 0.14;
          const cx = x0 + 0.5 + (((h >>> 4) % 9) - 4) * 0.035;
          const cy = y0 + 0.42 + (((h >>> 8) % 9) - 4) * 0.025;
          p.ellipse(cx + 0.05, cy - 0.07, rx, ry, l.ombre, 0.6, 10);
          p.ellipse(cx, cy, rx, ry, melange(l.sol, l.ombre, h % 3 === 0 ? 0.24 : 0.14), 1, 10);
          p.ellipse(cx - rx * 0.22, cy + ry * 0.36, rx * 0.55, ry * 0.34, l.clair, 0.4, 8);
        }
      } else {
        if (r % 4 === 0 && !s.top) {
          p.rect(x0, y1 - 0.05, x1, y1, l.ombre, 0.55);
          p.rect(x0, y1 - 0.09, x1, y1 - 0.05, l.clair, 0.22);
        }
        if (c % 6 === ((r >> 2) & 1 ? 3 : 0) && !s.left) {
          p.rect(x0, y0, x0 + 0.05, y1, l.ombre, 0.55);
          p.rect(x0 + 0.05, y0, x0 + 0.09, y1, l.clair, 0.18);
        }
        if (s.interior && (c * 5 + r * 7) % 31 === 0) {
          p.rect(x0 + 0.18, y0 + 0.3, x0 + 0.82, y0 + 0.66, l.ombre, 0.8);
          for (let i = 0; i < 3; i++) p.rect(x0 + 0.26 + i * 0.18, y0 + 0.43, x0 + 0.36 + i * 0.18, y0 + 0.53, 0x35d4f0, 0.9);
        }
      }
    }
    if (glace) {
      for (const [dx, w] of [[0.18, 0.1], [0.42, 0.05]] as const) p.forme([[x0 + dx, y0 + 0.14], [x0 + dx + w, y0 + 0.14], [x0 + dx + w + 0.3, y0 + 0.62], [x0 + dx + 0.3, y0 + 0.62]], [o.glace.glint, 0.45]);
    }

    // Biseaux : ombre en bas et à droite, lumière en haut et à gauche.
    const g = s.outer;
    const gx0 = (a: boolean) => (a ? x0 + RAYON / 2 : x0);
    const gx1 = (a: boolean) => (a ? x1 - RAYON / 2 : x1);
    const gy0 = (a: boolean) => (a ? y0 + RAYON / 2 : y0);
    const gy1 = (a: boolean) => (a ? y1 - RAYON / 2 : y1);
    if (s.bottom) p.degradeV(gx0(g[3]), y0, gx1(g[2]), y0 + 0.32, [l.ombre, 0.75], [l.ombre, 0]);
    if (s.right) p.degradeH(x1 - 0.3, gy0(g[2]), x1, gy1(g[1]), [l.ombre, 0], [l.ombre, 0.7]);
    if (s.left) p.degradeH(x0, gy0(g[3]), x0 + 0.17, gy1(g[0]), [l.clair, 0.7], [l.clair, 0]);
    if (s.top) p.degradeV(gx0(g[0]), y1 - 0.2, gx1(g[1]), y1, [l.clair, 0], [l.clair, 0.7]);

    // La surface où l'on court.
    if (tapis) {
      p.rect(gx0(g[0]), y1 - BELT_BAND, gx1(g[1]), y1, o.tapis.base);
      p.rect(x0, y1 - BELT_BAND - 0.04, x1, y1 - BELT_BAND, o.tapis.rail);
    } else if (glace && s.top) {
      p.degradeV(gx0(g[0]), y1 - 0.18, gx1(g[1]), y1, [o.glace.base, 1], [o.glace.edge, 1]);
      p.rect(gx0(g[0]), y1 - 0.11, gx1(g[1]), y1, o.glace.edge);
    } else {
      if (s.top && !pic(c, r - 1)) garnir(t, c, r, 1, g[0], g[1]);
      if (plafonds && s.bottom && !pic(c, r + 1)) garnir(t, c, r, -1, g[3], g[2]);
    }

    // Le trait sombre des faces exposées, dedans la tuile.
    if (s.top) p.rect(g[0] ? x0 + RAYON : x0, y1 - TRAIT, g[1] ? x1 - RAYON : x1, y1, l.trait);
    if (s.bottom) p.rect(g[3] ? x0 + RAYON : x0, y0, g[2] ? x1 - RAYON : x1, y0 + TRAIT, l.trait);
    if (s.left) p.rect(x0, g[3] ? y0 + RAYON : y0, x0 + TRAIT, g[0] ? y1 - RAYON : y1, l.trait);
    if (s.right) p.rect(x1 - TRAIT, g[2] ? y0 + RAYON : y0, x1, g[1] ? y1 - RAYON : y1, l.trait);
    const DQ = Math.PI / 2;
    if (g[0]) p.arc(x0 + RAYON, y1 - RAYON, RAYON - TRAIT, RAYON, DQ, 2 * DQ, l.trait, 1, 4);
    if (g[1]) p.arc(x1 - RAYON, y1 - RAYON, RAYON - TRAIT, RAYON, 0, DQ, l.trait, 1, 4);
    if (g[2]) p.arc(x1 - RAYON, y0 + RAYON, RAYON - TRAIT, RAYON, -DQ, 0, l.trait, 1, 4);
    if (g[3]) p.arc(x0 + RAYON, y0 + RAYON, RAYON - TRAIT, RAYON, 2 * DQ, 3 * DQ, l.trait, 1, 4);
    const [ig, id, bd, bg] = s.inner;
    if (ig) p.rect(x0, y1 - TRAIT, x0 + TRAIT, y1, l.trait);
    if (id) p.rect(x1 - TRAIT, y1 - TRAIT, x1, y1, l.trait);
    if (bd) p.rect(x1 - TRAIT, y0, x1, y0 + TRAIT, l.trait);
    if (bg) p.rect(x0, y0, x0 + TRAIT, y0 + TRAIT, l.trait);
  }

  /** Herbe ou bande néon sur une face libre (`sens` 1 : le dessus ; −1 : le dessous, à l'envers). Elle part du bord et va vers l'intérieur. */
  function garnir(t: Troncon, c: number, r: number, sens: 1 | -1, coinG: boolean, coinD: boolean): void {
    const p = t.plein;
    const bord = sens === 1 ? -r : -r - 1;
    const y = (d: number): number => bord - sens * d;
    const x0 = coinG ? c + RAYON / 2 : c;
    const x1 = coinD ? c + 1 - RAYON / 2 : c + 1;
    const [haut, corps, bas] = l.garniture;
    const bande = (a: number, b: number, rgb: number, alpha = 1): void => p.rect(x0, Math.min(y(a), y(b)), x1, Math.max(y(a), y(b)), rgb, alpha);
    if (l.dessus === "neon") {
      p.forme([[x0, y(0)], [x1, y(0)], [x1, y(0.22)], [x0, y(0.22)]], (_q, i) => [i < 2 ? corps : bas, 1]);
      bande(TRAIT, 0.12, haut);
      p.forme([[x0, y(0.22)], [x1, y(0.22)], [x1, y(0.4)], [x0, y(0.4)]], (_q, i) => [corps, i < 2 ? 0.45 : 0]);
      t.lueur.forme([[c, y(0)], [c + 1, y(0)], [c + 1, y(-0.3)], [c, y(-0.3)]], (_q, i) => [corps, i < 2 ? 0.32 : 0]);
      return;
    }
    // Bas festonné : continu d'une tuile à l'autre, sans répétition régulière.
    const pas = 4;
    const feston = (x: number): number => {
      const k = Math.round(x * pas);
      return 0.22 + (hache(k, r) % 7) * 0.016;
    };
    for (let i = 0; i < pas; i++) {
      const a = Math.max(x0, c + i / pas);
      const b = Math.min(x1, c + (i + 1) / pas);
      const da = feston(c + i / pas);
      const db = feston(c + (i + 1) / pas);
      p.forme([[a, y(da + 0.1)], [b, y(db + 0.1)], [b, y(db)], [a, y(da)]], (_q, k) => [l.ombre, k < 2 ? 0 : 0.55]);
      p.forme([[a, y(0)], [b, y(0)], [b, y(db)], [a, y(da)]], (_q, k) => [k < 2 ? corps : bas, 1]);
      p.forme([[a, y(da)], [b, y(db)], [b, y(db - 0.05)], [a, y(da - 0.05)]], [l.trait, 0.9]);
    }
    bande(TRAIT, 0.13, haut);
    // Quelques brins au-dessus du bord, jamais près d'un danger ou d'une cible.
    const h = hache(c, r + sens);
    if (sens === 1 && h % 4 === 0 && nearestKeepout({ x0: c, y0: r - 0.3, x1: c + 1, y1: r }, dangers) >= 1.5) {
      const cx = c + 0.25 + (h % 5) * 0.1;
      for (const [dx, hh] of [[-0.09, 0.09], [0, 0.14], [0.09, 0.08]] as const) p.forme([[cx + dx - 0.045, bord], [cx + dx + 0.045, bord], [cx + dx * 1.4, bord + hh]], [corps, 1]);
    }
  }
}
