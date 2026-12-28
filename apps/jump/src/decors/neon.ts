import { BAS, decouper, facettes, melange, type Dessin } from "./dessin";
import type { Ligne } from "./lignes";

// Lot DA5 — le fond du Néon : horizon violet, soleil à bandes, deux rangées d'immeubles (côté sombre, fenêtres, antennes), enseignes aux formes simples, véhicules au loin, sol en grille.
// Tous les plans ont le même zéro (l'horizon) et la même parallaxe en hauteur : les immeubles et le soleil restent posés sur la grille quand la caméra monte.

const CIEL = [0x050111, 0x170738, 0x230931] as const;
const LOIN = [0x210c4a, 0x2b0e4c, 0x1a083c, 0x4a1f7c] as const;
const PRES = [0x12062e, 0x1b0a3e, 0x0c0322, 0x33145f] as const;
const SOL = [0x280b49, 0x160735, 0x0d0420] as const;
const SOLEIL = [0x5f2852, 0x5f2461, 0x54227f] as const;
const HORIZON = 0x63215f;
const ETOILE = 0x3f3a4a;
/** Orange éteint, bleu, violet, violet pâle : jamais le jaune de l'étoile ni le rouge des dangers. */
const FENETRES = [0x4c3626, 0x19414c, 0x502c6a, 0x423269] as const;
const ENSEIGNES = [0x12424d, 0x5d2660] as const;
const LAMPE = 0x672054;
const GRILLE = 0x5a2272;
const VEHICULES = [0x19414c, 0x5b2b54] as const;
const FEU = 0x3f3a4a;

const H = { fy: 0.08, horizon: 3.55 } as const;
/** Le soleil et le point de fuite, un peu à gauche du centre. */
const CENTRE = -1.7;

type Tons = readonly [number, number, number, number];
interface Rangee {
  tons: Tons;
  largeur: readonly [number, number];
  hauteur: readonly [number, number];
  trou: number;
  fenetres: number;
  enseignes: boolean;
}

/** Une enseigne : quatre formes simples, en traits et avec leur lueur. */
function enseigne(d: Dessin, k: number, x: number, y: number): void {
  const c = ENSEIGNES[k % 2]!;
  d.halo(x, y, 1.1, 1.1, c, 0.5);
  const formes = [
    [[-0.22, -0.7], [0.22, -0.7], [0.22, 0.7], [-0.22, 0.7], [-0.22, -0.7]],
    [[0, -0.55], [0.5, 0], [0, 0.55], [-0.5, 0], [0, -0.55]],
    [[-0.42, 0.12], [0.42, 0.12]],
    [...facettes(0, 0, 0.33, 14), [0.33, 0]],
  ] as const;
  d.ligne(formes[k]!.map(([u, v]) => [x + u!, y + v!]), 0.08, c);
  if (k === 2) d.trait(x - 0.42, y - 0.14, x + 0.16, y - 0.14, 0.08, c);
}

/** Une rangée d'immeubles ; `lampes` reçoit la place des antennes. */
function immeubles(d: Dessin, r: () => number, x0: number, x1: number, o: Rangee, lampes?: (x: number, y: number) => void): void {
  const [haut, bas, cote, toit] = o.tons;
  let n = 0;
  for (let x = x0; x < x1; ) {
    const w = o.largeur[0] + r() * (o.largeur[1] - o.largeur[0]);
    const h = o.hauteur[0] + r() * (o.hauteur[1] - o.hauteur[0]);
    const e = (y: number) => [melange(bas, haut, y / h), 1] as const;
    d.rect(x, 0, x + w, h, e);
    d.rect(x + w * 0.8, 0, x + w, h, cote);
    d.rect(x, h - 0.05, x + w, h, toit);
    const genre = r();
    const libre = r() < 0.24 && o.enseignes && w > 2 && h > 3;
    if (genre < 0.3) {
      d.rect(x + w * 0.25, h, x + w * 0.75, h + 0.35, haut);
      d.rect(x + w * 0.48, h + 0.35, x + w * 0.48 + 0.07, h + 1.2, haut);
      lampes?.(x + w * 0.48 + 0.035, h + 1.2);
    } else if (genre < 0.45) d.poly([[x, h], [x + w, h], [x + w, h + 0.65]], haut);
    const [ex, ey] = [x + w * 0.4, h - 1.35];
    for (let y = h - 0.62; y > 0.5; y -= 0.55) {
      for (let u = x + 0.25; u < x + w * 0.8 - 0.25; u += 0.45) {
        const q = r();
        if (libre && Math.abs(u + 0.11 - ex) < 0.75 && Math.abs(y - ey) < 0.95) continue;
        if (q < o.fenetres) d.rect(u, y - 0.27, u + 0.22, y, FENETRES[Math.floor((q / o.fenetres) * 4)]!);
        else if (q < 0.7) d.rect(u, y - 0.27, u + 0.22, y, cote);
      }
    }
    if (libre) enseigne(d, n++ % 4, ex, ey);
    x += w + (r() < o.trou ? 1 + r() * 4.5 : 0.05);
  }
}

const loin: Rangee = { tons: LOIN, largeur: [1.7, 3], hauteur: [2.6, 5.4], trou: 0.4, fenetres: 0.16, enseignes: false };
const pres: Rangee = { tons: PRES, largeur: [1.8, 3.8], hauteur: [2, 4.8], trou: 0.45, fenetres: 0.3, enseignes: true };
const rien = { rect() {}, poly() {}, halo() {}, ligne() {}, trait() {} } as unknown as Dessin;

/** Les lampes des antennes d'une rangée : le même tirage que ses immeubles, dont on ne garde que les antennes. */
const lampes = (o: Rangee) => (d: Dessin, r: () => number, x0: number, x1: number) =>
  immeubles(rien, r, x0, x1, o, (x, y) => {
    d.mouvement = [0, 0, 0, (x * 0.37) % 1];
    d.halo(x, y, 0.3, 0.3, LAMPE, 0.9, 10);
    d.rect(x - 0.04, y - 0.04, x + 0.04, y + 0.04, LAMPE);
  });

export const NEON: Ligne = {
  couleurs: {
    ciel: CIEL.slice(0, 2),
    corps: [...LOIN.slice(0, 3), ...PRES.slice(0, 3), ...SOL],
    accents: [CIEL[2], LOIN[3], PRES[3], ...SOLEIL, HORIZON, ETOILE, ...FENETRES, ...ENSEIGNES, LAMPE, GRILLE, ...VEHICULES, FEU],
  },
  lisere: [0xa02ac8, 0.6],
  sol: [0x35d8f0, 0.31, 1.55],
  terrain: "neon",
  plans: [
    {
      fx: 0, ...H, leger: true,
      fixe(d, r) {
        const e = (y: number) => [y > 4 ? melange(CIEL[1], CIEL[0], Math.min(1, (y - 4) / 4.8)) : melange(CIEL[2], CIEL[1], Math.max(0, y) / 4), 1] as const;
        for (const [a, b] of [[-60, 0], [0, 4], [4, 8.8], [8.8, 60]] as const) d.rect(-60, a, 60, b, e);
        for (let i = 0; i < 130; i++) {
          const [x, y, s] = [-30 + r() * 60, 3.4 + r() * 12, 0.018 + r() * 0.02];
          d.rect(x - s, y - s, x + s, y + s, ETOILE, 0.4 + r() * 0.6);
        }
        d.halo(0, 0, 17, 12, HORIZON, 0.6, 24);
        // Le soleil : le haut plein, puis des bandes de plus en plus fines.
        d.z = 0.1;
        const disque = facettes(CENTRE, 2.7, 2.3, 44);
        const t = (y: number) => [y > 2.7 ? melange(SOLEIL[1], SOLEIL[0], (y - 2.7) / 2.3) : melange(SOLEIL[2], SOLEIL[1], Math.max(0, y - 0.4) / 2.3), 1] as const;
        let haut = 5;
        for (let i = 0; haut > 0.45; i++) {
          const bas = i ? haut - 0.42 + i * 0.03 : 3;
          d.poly(decouper([[-9, bas], [9, bas], [9, haut], [-9, haut]], disque), t);
          haut = bas - 0.09 - i * 0.02;
        }
      },
      mobile(d, r) {
        for (let i = 0; i < 7; i++) {
          const [y, l, sens, c] = [4.2 + r() * 2.2, 1.3 + r() * 0.6, i % 2 ? 1 : -1, VEHICULES[i % 2]!];
          d.mouvement = [sens * (1.2 + r()), 0, 0, i / 7];
          const [tete, queue] = [d.sommet(0, y + 0.03, c, 0.9), d.sommet(-sens * l, y, c, 0)];
          d.triangle(tete, queue, d.sommet(0, y - 0.03, c, 0.9));
          d.rect(-0.05, y - 0.04, 0.05, y + 0.04, FEU);
        }
      },
    },
    { fx: 0.1, ...H, leger: true, fixe: (d, r, x0, x1) => immeubles(d, r, x0, x1, loin), mobile: lampes(loin) },
    { fx: 0.18, ...H, fixe: (d, r, x0, x1) => immeubles(d, r, x0, x1, pres), mobile: lampes(pres) },
    {
      fx: 0, ...H, leger: true,
      fixe(d) {
        const e = (y: number) => [y > -1.9 ? melange(SOL[0], SOL[1], -y / 1.9) : melange(SOL[1], SOL[2], Math.min(1, (-y - 1.9) / 3.55)), 1] as const;
        for (const [a, b] of [[-1.9, 0], [-5.45, -1.9], [-BAS, -5.45]] as const) d.rect(-60, a, 60, b, e);
        d.poly([[CENTRE - 1.5, 0], [CENTRE - 4, -5.45], [CENTRE + 4, -5.45], [CENTRE + 1.5, 0]], (y) => [HORIZON, y < -1 ? 0 : 0.5]);
        for (let i = 1; i < 26; i++) d.rect(-60, -0.075 * i * (i + 1) - 0.02, 60, -0.075 * i * (i + 1) + 0.02, GRILLE, 0.6);
        d.rect(-60, -0.025, 60, 0.025, LAMPE);
      },
    },
    {
      fx: 0, ...H, leger: true, fuite: { pas: 1.15, gain: 0.57, vitesse: 0.4 },
      fixe(d) {
        for (let i = -26; i <= 26; i++) d.trait(CENTRE + i * 1.15, 0, CENTRE + i * (1.15 + 0.57 * BAS), -BAS, 0.04, GRILLE, 0.6);
      },
    },
  ],
};
