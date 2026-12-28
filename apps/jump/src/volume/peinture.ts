// Lot DA4 — tampon de géométrie **avec transparence** (positions, couleurs par sommet rgba, indices), pour le relief de la 2D en volume. Tout est
// construit une fois, au chargement : dégradés, ombres douces et liserés sont des couleurs de sommet, jamais un flou calculé à l'image.
import { BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

/** sRGB (0 à 255) → linéaire : les couleurs de sommet sont lues dans l'espace de travail de Three.js. */
const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const s = i / 255;
  LINEAR[i] = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export type Point = readonly [number, number];
/** Une couleur 0xRRGGBB et son opacité. */
export type Teinte = readonly [rgb: number, alpha: number];

export class Peinture {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  get vide(): boolean {
    return this.idx.length === 0;
  }

  private sommet(p: Point, rgb: number, a: number): number {
    this.pos.push(p[0], p[1], 0);
    this.col.push(LINEAR[(rgb >> 16) & 255]!, LINEAR[(rgb >> 8) & 255]!, LINEAR[rgb & 255]!, a);
    return this.pos.length / 3 - 1;
  }

  /** Polygone convexe, une teinte par sommet (ou la même pour tous). */
  forme(points: readonly Point[], teinte: Teinte | ((p: Point, i: number) => Teinte)): void {
    const n = points.length;
    const premier = this.pos.length / 3;
    points.forEach((p, i) => {
      const t = typeof teinte === "function" ? teinte(p, i) : teinte;
      this.sommet(p, t[0], t[1]);
    });
    for (let i = 1; i + 1 < n; i++) this.idx.push(premier, premier + i, premier + i + 1);
  }

  rect(x0: number, y0: number, x1: number, y1: number, rgb: number, a = 1): void {
    this.forme([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [rgb, a]);
  }

  /** Dégradé vertical : `bas` à y0, `haut` à y1. */
  degradeV(x0: number, y0: number, x1: number, y1: number, bas: Teinte, haut: Teinte): void {
    this.forme([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], (_p, i) => (i < 2 ? bas : haut));
  }

  /** Dégradé horizontal : `gauche` à x0, `droite` à x1. */
  degradeH(x0: number, y0: number, x1: number, y1: number, gauche: Teinte, droite: Teinte): void {
    this.forme([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], (_p, i) => (i === 0 || i === 3 ? gauche : droite));
  }

  /** Ellipse pleine. */
  ellipse(cx: number, cy: number, rx: number, ry: number, rgb: number, a = 1, seg = 14): void {
    const pts: Point[] = [];
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
    }
    this.forme(pts, [rgb, a]);
  }

  /** Halo : `a` au centre, transparent au bord. */
  halo(cx: number, cy: number, r: number, rgb: number, a: number, seg = 24): void {
    const premier = this.pos.length / 3;
    this.sommet([cx, cy], rgb, a);
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      this.sommet([cx + Math.cos(t) * r, cy + Math.sin(t) * r], rgb, 0);
    }
    for (let i = 0; i < seg; i++) this.idx.push(premier, premier + 1 + i, premier + 1 + ((i + 1) % seg));
  }

  /** Arc épais (anneau partiel) entre les rayons `r0` et `r1`, de l'angle `a0` à `a1` (radians). */
  arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, rgb: number, a = 1, seg = 5): void {
    for (let i = 0; i < seg; i++) {
      const t0 = a0 + ((a1 - a0) * i) / seg;
      const t1 = a0 + ((a1 - a0) * (i + 1)) / seg;
      this.forme(
        [
          [cx + Math.cos(t0) * r0, cy + Math.sin(t0) * r0],
          [cx + Math.cos(t0) * r1, cy + Math.sin(t0) * r1],
          [cx + Math.cos(t1) * r1, cy + Math.sin(t1) * r1],
          [cx + Math.cos(t1) * r0, cy + Math.sin(t1) * r0],
        ],
        [rgb, a],
      );
    }
  }

  geometrie(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.col, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * Matériau d'une peinture : le mélange de transparence **dans la passe opaque** (`CustomBlending`), pour que les taches de peinture (opaques,
 * découpées au pochoir) se dessinent toujours après le sol.
 */
export const matierePeinte = (): MeshBasicMaterial => new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, blending: CustomBlending, depthWrite: false });

export function maille(p: Peinture, materiau: MeshBasicMaterial, z: number, ordre: number): Mesh {
  const m = new Mesh(p.geometrie(), materiau);
  m.position.z = z;
  m.renderOrder = ordre;
  return m;
}

/** Hachage déterministe d'une case (le même relief à chaque chargement, sans motif visible). */
export function hache(c: number, r: number): number {
  let h = Math.imul(c, 0x27d4eb2d) ^ Math.imul(r + 0x165667b1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Mélange linéaire de deux couleurs 0xRRGGBB. */
export function melange(a: number, b: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (c(16) << 16) | (c(8) << 8) | c(0);
}
