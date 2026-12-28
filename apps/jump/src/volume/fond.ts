// Lot DA4 — le fond en trois plans, de plus en plus pâle au loin, qui suit la parallaxe du jeu (`layerOffset`) : ciel, lueur, puis arbres en trois tons
// et rayons légers, ou immeubles avec un côté sombre. Aucun trait sombre autour du fond.
import { Group, type Mesh } from "three";
import type { Outils } from "./prete";
import type { LigneVolume } from "./lignes";
import { Peinture, hache, maille, matierePeinte, melange } from "./peinture";

const BAS = -120;
const PLANS = [
  { factor: 0.12, horizon: 2 },
  { factor: 0.25, horizon: 5 },
  { factor: 0.42, horizon: 7.5 },
] as const;

export interface Fond {
  groupe: Group;
  cadrer(vueX: number, vueY: number, milieu: number, mouvement: number): void;
}

/** Des tirages de 0 à 1, les mêmes à chaque chargement. */
type Tirage = () => number;
const tirages = (graine: number): Tirage => {
  let k = 0;
  return () => hache(graine, k++) / 4294967296;
};
const tire = (t: Tirage): number => t();

function arbres(p: Peinture, l: LigneVolume, k: number, x0: number, x1: number, rng: Tirage): void {
  const [plein, feuille] = l.plans[k]!;
  const echelle = [0.6, 0.75, 0.95][k]!;
  // La colline, puis ses arbres : un tronc et quatre boules en trois tons (la lumière en haut à gauche).
  const sol = (x: number): number => Math.sin(x * 0.11 + k * 2) * 0.7 + Math.sin(x * 0.27 + k) * 0.3;
  for (let x = x0; x < x1; x += 2) p.forme([[x, BAS], [x + 2, BAS], [x + 2, sol(x + 2)], [x, sol(x)]], [plein, 1]);
  for (let x = x0; x < x1; x += 2.4 + tire(rng) * 3.4) {
    const t = echelle * (0.75 + tire(rng) * 0.55);
    const y = sol(x) - 0.3;
    p.rect(x - 0.14 * t, y, x + 0.14 * t, y + 3 * t, melange(plein, 0x000000, 0.12));
    for (const [dx, dy, r] of [[0, 4.2, 1.25], [-1, 3.2, 1], [1, 3.3, 1.05], [0, 2.9, 1]] as const) {
      const cx = x + dx * t;
      const cy = y + dy * t;
      p.ellipse(cx, cy, r * t, r * t, plein, 1, 16);
      p.ellipse(cx - 0.1 * r * t, cy + 0.12 * r * t, r * t * 0.86, r * t * 0.86, melange(plein, feuille, 0.6), 1, 14);
      p.ellipse(cx - 0.22 * r * t, cy + 0.27 * r * t, r * t * 0.6, r * t * 0.6, feuille, 1, 12);
    }
  }
}

function immeubles(p: Peinture, l: LigneVolume, k: number, x0: number, x1: number, rng: Tirage): void {
  const [face, cote] = l.plans[k]!;
  p.rect(x0, BAS, x1, -0.5, cote);
  for (let x = x0; x < x1; ) {
    const w = 2.2 + tire(rng) * 2.8;
    const h = 2 + tire(rng) * (8 - k * 1.5);
    const d = w * 0.3;
    p.rect(x, BAS, x + w - d, h, face);
    p.rect(x + w - d, BAS, x + w, h - 0.25, cote);
    p.rect(x, h - 0.14, x + w - d, h, melange(face, 0x8a5acc, k === 0 ? 0.14 : 0.22));
    if (tire(rng) < 0.5) p.rect(x + w * 0.15, h, x + w * 0.4, h + 0.45, cote);
    for (let wy = h - 0.9; wy > -0.5; wy -= 0.95) {
      for (let wx = x + 0.35; wx < x + w - d - 0.45; wx += 0.75) {
        const tirage = tire(rng);
        const [rgb, a] = tirage < 0.07 ? [0xf5aa82, 0.4] : tirage < 0.13 ? [0x64c8ff, 0.4] : [0x08021c, 0.35];
        p.rect(wx, wy, wx + 0.34, wy + 0.44, rgb!, a!);
      }
    }
    x += w + tire(rng) * 1.4;
  }
}

/** `largeur` : la largeur du niveau (tuiles) ; `graine` : la même image à chaque chargement. */
export function creerFond(l: LigneVolume, largeur: number, graine: number, simple: boolean, layerOffset: Outils["layerOffset"]): Fond {
  const groupe = new Group();
  const materiau = matierePeinte();
  const ajouter = (p: Peinture, z: number, ordre: number): Mesh => {
    const m = maille(p, materiau, z, ordre);
    m.frustumCulled = false;
    groupe.add(m);
    return m;
  };

  // Le ciel suit la caméra : un grand panneau en dégradé, la lueur (et la lune) posées en haut à droite.
  const ciel = new Peinture();
  const [haut, milieu, bas] = l.ciel;
  ciel.degradeV(-60, 0, 60, 12, [milieu, 1], [haut, 1]);
  ciel.degradeV(-60, -12, 60, 0, [bas, 1], [milieu, 1]);
  ciel.rect(-60, -60, 60, -12, bas);
  ciel.rect(-60, 12, 60, 60, haut);
  if (!simple) {
    ciel.halo(7, 4.5, 9, l.lueur, 0.45, 40);
    if (l.motif === "arbres") {
      for (const [x, w] of [[1.5, 1.6], [5.5, 0.9], [9, 2.2]] as const) ciel.forme([[x + 3, 12], [x + 3 + w, 12], [x - 5 + w * 2, -9], [x - 5, -9]], (_q, i) => [0xc8f5c8, i < 2 ? 0.045 : 0]);
    } else {
      ciel.ellipse(8, 5, 1.3, 1.3, 0xb56ccd, 1, 28);
      ciel.ellipse(7.7, 5.3, 0.95, 0.95, 0xdc9be6, 1, 24);
      for (const [x, y, r] of [[8.4, 4.6, 0.26], [7.4, 5.4, 0.18], [8.2, 5.7, 0.13]] as const) ciel.ellipse(x, y, r, r, 0x783ca0, 0.35, 10);
    }
  }
  const panneau = ajouter(ciel, -6, -20);

  const rng = tirages(graine);
  const plans = PLANS.map((plan, k) => {
    const p = new Peinture();
    (l.motif === "arbres" ? arbres : immeubles)(p, l, k, -48, largeur * plan.factor + 48, rng);
    return { plan, mesh: ajouter(p, -5 + k * 0.5, -19 + k) };
  });

  return {
    groupe,
    cadrer(vueX, vueY, milieu_, mouvement) {
      panneau.position.x = vueX;
      panneau.position.y = vueY;
      for (const { plan, mesh } of plans) {
        const o = layerOffset({ kind: "collines", color: 0, accent: 0, height: 0, factor: plan.factor, horizon: plan.horizon }, vueX, vueY, milieu_, mouvement);
        mesh.position.x = o.x;
        mesh.position.y = o.y;
      }
    },
  };
}
