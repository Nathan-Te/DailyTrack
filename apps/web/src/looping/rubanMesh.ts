import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, Matrix4, Vector3 } from "three";
import { LARGEUR, repereEn, creerPoint, type Ruban } from "@cdj/sim/src/ruban";

// Lot TM3 — le dessin du ruban : une bande de triangles colorés par sommet (aucune texture), tous les mètres : la route, ses bordures, la ligne du milieu, les plaques ; bleutée là
// où la route « colle » (looping et mur). Outil interne : chargé seulement par `?scenario=looping`.

const DEMI = LARGEUR / 2;
const gris = new Color(0x3b3f47);
const grisClair = new Color(0x474c56);
const bleu = new Color(0x2b4a8f);
const bleuClair = new Color(0x3a5ca8);
const blanc = new Color(0xf2f2ee);
const rouge = new Color(0xd6402f);
const orange = new Color(0xff9d1c);
const jaune = new Color(0xffe14a);

interface Bande {
  de: number;
  a: number;
  levee: number;
}
const BANDES: Bande[] = [
  { de: -DEMI, a: -DEMI + 1, levee: 0.02 }, // bordure droite
  { de: -DEMI + 1, a: -0.15, levee: 0 },
  { de: -0.15, a: 0.15, levee: 0.02 }, // axe
  { de: 0.15, a: DEMI - 1, levee: 0 },
  { de: DEMI - 1, a: DEMI, levee: 0.02 }, // bordure gauche
];

/** La route d'un ruban : un seul maillage, des couleurs par sommet. */
export function maillageRuban(r: Ruban): Mesh {
  const pas = 2; // un point de la table sur deux : un mètre
  const nbSeg = Math.floor(r.n / pas);
  const pos: number[] = [];
  const col: number[] = [];
  const c = new Color();
  for (let k = 0; k < nbSeg; k++) {
    const i0 = k * pas;
    const i1 = i0 + pas;
    const s = i0 * 0.5;
    const colle = r.colle[i0]!;
    const surPlaque = r.plaques.some(([a, b]) => s >= a && s < b);
    const alterne = Math.floor(s / 4) % 2 === 0;
    for (let b = 0; b < BANDES.length; b++) {
      const band = BANDES[b]!;
      if (b === 2 && Math.floor(s / 3) % 2 === 1) continue; // l'axe en pointillés
      if (b === 2) c.copy(blanc);
      else if (b === 0 || b === 4) c.copy(Math.floor(s / 2) % 2 === 0 ? rouge : blanc);
      else if (surPlaque) c.copy(Math.floor(s) % 2 === 0 ? orange : jaune);
      else c.copy(alterne ? gris : grisClair).lerp(alterne ? bleu : bleuClair, colle);
      const quad: number[] = [];
      for (const [i, w] of [[i0, band.de], [i0, band.a], [i1, band.a], [i1, band.de]] as const) {
        const o = i * 12;
        const d = r.d;
        quad.push(d[o]! + w * d[o + 6]! + band.levee * d[o + 9]!, d[o + 1]! + w * d[o + 7]! + band.levee * d[o + 10]!, d[o + 2]! + w * d[o + 8]! + band.levee * d[o + 11]!);
      }
      for (const t of [0, 1, 2, 0, 2, 3]) {
        pos.push(quad[t * 3]!, quad[t * 3 + 1]!, quad[t * 3 + 2]!);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return new Mesh(g, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
}

/** Un panneau au-dessus de la route, face à la voiture qui arrive : le nom de la pièce et la vitesse qu'il faut. */
export function panneau(r: Ruban, s: number, titre: string, ligne: string, couleur: string): Mesh {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 192;
  const g = cv.getContext("2d")!;
  g.fillStyle = couleur;
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = "#fff";
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 176);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "800 72px system-ui, sans-serif";
  g.fillText(titre, 256, 90);
  g.font = "700 48px system-ui, sans-serif";
  g.fillText(ligne, 256, 156);
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(14, 5.25), new MeshBasicMaterial({ map: tex, side: DoubleSide }));
  const p = creerPoint();
  repereEn(r, s, 0, p);
  // plan : x = la droite de la voiture qui arrive (−gauche), y = haut de la route, z = vers la voiture qui arrive (−avance)
  const L = new Vector3(p.lx, p.ly, p.lz);
  const N = new Vector3(p.nx, p.ny, p.nz);
  const T = new Vector3(p.tx, p.ty, p.tz);
  m.matrixAutoUpdate = false;
  m.matrix.makeBasis(L.clone().negate(), N, T.clone().negate()).setPosition(p.x + N.x * 9, p.y + N.y * 9, p.z + N.z * 9);
  void Matrix4;
  return m;
}

/** Deux poteaux et un portique sous le panneau : on le voit de loin. */
export function portique(r: Ruban, s: number): Group {
  const grp = new Group();
  const p = creerPoint();
  repereEn(r, s, 0, p);
  const T = new Vector3(p.tx, p.ty, p.tz);
  const N = new Vector3(p.nx, p.ny, p.nz);
  const L = new Vector3(p.lx, p.ly, p.lz);
  const mat = new MeshBasicMaterial({ color: 0xffd23a });
  for (const cote of [-1, 1]) {
    const poteau = new Mesh(new PlaneGeometry(0.7, 10), mat);
    poteau.matrixAutoUpdate = false;
    poteau.matrix.makeBasis(L, N, T).setPosition(p.x + L.x * cote * (DEMI + 0.6) + N.x * 5, p.y + L.y * cote * (DEMI + 0.6) + N.y * 5, p.z + L.z * cote * (DEMI + 0.6) + N.z * 5);
    poteau.material.side = DoubleSide;
    grp.add(poteau);
  }
  return grp;
}
