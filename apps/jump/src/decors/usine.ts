import { ciel, px, ty, voile } from "./commun";
import { BAS, TOUR, facettes, type Dessin, type Points } from "./dessin";
import type { Ligne } from "./lignes";

// Lot DA6 — le fond de l'Usine : ciel de fumées, cheminées, halles à toits en dents de scie et fenêtres froides, pont de poutrelles, engrenages lents (loin, sombres, à dents plates),
// crochets, lampes froides et leurs cônes, tuyaux. Ni orange ni rouge : rien ne passe pour un voyant de danger.

const CIEL = [0x06090d, 0x0e171e, 0x0c171d] as const;
const LOIN = [0x142029, 0x121c24, 0x20313b] as const;
const PRES = [0x0e171d, 0x0b1217, 0x1d2f3a] as const;
const SOL = 0x0c151b;
const LUEUR = 0x1e424e;
const BRUME = 0x244249;
const FUMEE = 0x253b45;
const FENETRES = [0x204347, 0x1f424c] as const;
const ENGRENAGE = [0x13202a, 0x1d2f3a] as const;
const FER = 0x1f323d;
const FER_CLAIR = 0x22363f;
const LAMPE = 0x2a4143;
const CONE = 0x254243;

interface Halle {
  tons: readonly [number, number, number];
  fenetres: number;
}

function halle(d: Dessin, r: () => number, x: number, y: number, w: number, h: number, o: Halle): void {
  const [face, ombre, arete] = o.tons;
  d.rect(x, y, x + w, y + h, face);
  const n = Math.max(1, Math.round(w / 1.3));
  const pas = w / n;
  for (let i = 0; i < n; i++) {
    d.poly([[x + i * pas, y + h], [x + (i + 1) * pas, y + h], [x + i * pas, y + h + 0.55]], face);
    d.rect(x + i * pas, y + h, x + i * pas + 0.12, y + h + 0.5, arete);
  }
  d.rect(x, y + h - 0.05, x + w, y + h, arete);
  for (let u = x + 0.3; u + 0.4 < x + w; u += 0.65) {
    for (let v = y + h - 0.9; v > y + 0.2; v -= 0.85) {
      const q = r();
      d.rect(u, v, u + 0.37, v + 0.5, q < o.fenetres ? FENETRES[q < o.fenetres / 2 ? 0 : 1] : ombre);
      d.rect(u + 0.17, v, u + 0.21, v + 0.5, face);
    }
  }
}

function cheminee(d: Dessin, x: number, y: number, w: number, h: number, tons: readonly [number, number, number]): void {
  d.poly([[x - w * 0.5, y], [x + w * 0.5, y], [x + w * 0.34, y + h], [x - w * 0.34, y + h]], tons[0]);
  d.poly([[x + w * 0.1, y], [x + w * 0.5, y], [x + w * 0.34, y + h], [x + w * 0.08, y + h]], tons[1]);
  d.rect(x - w * 0.42, y + h - 0.12, x + w * 0.42, y + h, tons[2]);
  d.rect(x - w * 0.4, y + h - 0.62, x + w * 0.4, y + h - 0.55, tons[2]);
}

/** Des bouffées qui montent de biais, de plus en plus larges et pâles. */
function fumee(d: Dessin, r: () => number, x: number, y: number, s: number): void {
  for (let i = 1; i < 12; i += 2) {
    const t = (11 + i * 5.4) * s / 26;
    d.halo(x + (i * i * 2.1 + i * 7) * s / 40, y + (i * 15 * s) / 40 + r() * 0.2, t * 1.6, t, FUMEE, 0.8 * (1 - i / 13), 8);
  }
}

/** Une roue à dents plates et larges : jamais une pointe (elle ne passe pas pour une scie), jamais de rouge. Elle tourne lentement. */
function engrenage(d: Dessin, x: number, y: number, rayon: number, sens: number): void {
  d.mouvement = [x, y, sens * 0.16, 2];
  const n = 40;
  const tour: [number, number][] = Array.from({ length: n }, (_, i) => {
    const k = i % 4 < 2 ? rayon : rayon * 0.86;
    return [x + k * Math.cos((i * TOUR) / n), y + k * Math.sin((i * TOUR) / n)];
  });
  tour.forEach((q, i) => d.poly([[x, y], q, tour[(i + 1) % n]!], ENGRENAGE[0]));
  const cercle: Points = facettes(x, y, rayon * 0.6, 24);
  d.ligne([...cercle, cercle[0]!], rayon * 0.11, ENGRENAGE[1]);
  for (let i = 0; i < 3; i++) {
    const [u, v] = [Math.cos((i * TOUR) / 6) * rayon * 0.6, Math.sin((i * TOUR) / 6) * rayon * 0.6];
    d.trait(x - u, y - v, x + u, y + v, rayon * 0.1, ENGRENAGE[1]);
  }
  d.poly(facettes(x, y, rayon * 0.2, 10), ENGRENAGE[1]);
}

/** La même suite d'engrenages pour le plan qui les fait tourner, quelle que soit la largeur. */
function engrenages(d: Dessin, r: () => number, x0: number, x1: number): void {
  for (let x = x0 + 4; x < x1; x += 11 + r() * 9) {
    const [y, s] = [ty(470 + r() * 30), 1.5 + r() * 0.7];
    engrenage(d, x, y, s, 1);
    if (r() < 0.55) engrenage(d, x + s * 1.75, y - s * 0.65, s * 0.62, -1.6);
  }
}

export const USINE: Ligne = {
  couleurs: {
    ciel: CIEL,
    corps: [LOIN[0], LOIN[1], PRES[0], PRES[1], SOL, ENGRENAGE[0]],
    accents: [LOIN[2], PRES[2], LUEUR, BRUME, FUMEE, ...FENETRES, ENGRENAGE[1], FER, FER_CLAIR, LAMPE, CONE],
  },
  lisere: [0x6b8f99, 0.4],
  sol: [0x88b0b8, 0.3, 1.2],
  terrain: "usine",
  plans: [
    {
      fx: 0, fy: 0, horizon: 0, leger: true,
      fixe(d) {
        ciel(d, [[9, CIEL[0]], [ty(330), CIEL[1]], [ty(600), CIEL[2]]]);
        d.halo(px(820, 0)[0], ty(520), 15, 11, LUEUR, 0.5, 24);
      },
    },
    {
      fx: 0.08, fy: 0.05, horizon: 0, leger: true,
      fixe(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 5 + r() * 2.4) {
          const h = 6.3 + r() * 1.8;
          cheminee(d, x, ty(480), 0.85, h, LOIN);
          if (r() < 0.8) fumee(d, r, x, ty(480) + h + 0.2, 0.95);
        }
        for (let x = x0; x < x1; ) {
          const w = 3.5 + r() * 1.5;
          halle(d, r, x, ty(500), w, 3 + r() * 1.8, { tons: [LOIN[0], PRES[1], LOIN[2]], fenetres: 0.16 });
          x += w + r() * 0.8;
        }
        d.rect(x0, -BAS, x1, ty(498), LOIN[1]);
        voile(d, ty(470), 1.6, BRUME, 0.32, x0, x1);
      },
    },
    {
      fx: 0.22, fy: 0.11, horizon: 0,
      fixe(d, r, x0, x1) {
        for (let x = x0; x < x1; x += 9 + r() * 7) {
          halle(d, r, x, ty(620), 5 + r() * 1.5, 4.2 + r() * 2.2, { tons: PRES, fenetres: 0.3 });
          if (r() < 0.5) cheminee(d, x + 7, ty(620), 1.25, 6.5 + r(), PRES);
        }
      },
      mobile: engrenages,
    },
    {
      fx: 0.34, fy: 0.17, horizon: 0.3,
      fixe(d, r, x0, x1) {
        // Le pont de poutrelles, ses crochets et ses lampes.
        const [haut, bas] = [ty(392), ty(424)];
        d.rect(x0, haut - 0.07, x1, haut + 0.07, FER);
        d.rect(x0, bas - 0.07, x1, bas + 0.07, FER);
        for (let x = x0; x < x1; x += 1.6) d.ligne([[x, bas], [x + 0.8, haut], [x + 1.6, bas]], 0.085, FER);
        for (let x = x0 + 3; x < x1; x += 9 + r() * 9) {
          const y = bas - 1.7 - r() * 1.1;
          d.trait(x, bas, x, y, 0.06, FER_CLAIR);
          d.poly([[x - 0.22, y], [x + 0.22, y], [x + 0.15, y - 0.3], [x - 0.15, y - 0.3]], FER);
          d.ligne(Array.from({ length: 9 }, (_, i): [number, number] => [x + Math.sin(i / 2) * 0.22, y - 0.55 + Math.cos(i / 2) * 0.22]), 0.1, FER);
        }
        for (let x = x0 + 1; x < x1; x += 6 + r() * 5) {
          const y = bas - 0.9 - r() * 0.45;
          d.poly([[x - 0.2, y - 0.22], [x + 0.2, y - 0.22], [x + 1.9, ty(650)], [x - 1.9, ty(650)]], (v) => [CONE, v > y - 1 ? 0.3 : 0], 1);
          d.trait(x, bas, x, y, 0.035, FER);
          d.poly([[x - 0.32, y - 0.2], [x + 0.32, y - 0.2], [x + 0.13, y + 0.08], [x - 0.13, y + 0.08]], FER_CLAIR);
          d.rect(x - 0.2, y - 0.27, x + 0.2, y - 0.2, LAMPE);
        }
        // Les tuyaux, puis le sol de l'atelier.
        for (const [v, h] of [[566, 0.35], [590, 0.5]] as const) {
          const y = ty(v);
          d.rect(x0, y - h, x1, y, PRES[0]);
          d.rect(x0, y - h * 0.3, x1, y, FER_CLAIR);
          for (let x = x0 + r() * 3; x < x1; x += 3.75) d.rect(x, y - h - 0.06, x + 0.22, y + 0.06, FER);
        }
        d.rect(x0, -BAS, x1, ty(606), SOL);
        for (let x = x0; x < x1; x += 1.6 + r() * 3.4) d.rect(x, ty(625), x + 0.85 + r() * 0.85, ty(596 - r() * 26), PRES[0]);
        d.rect(x0, -BAS, x1, ty(622), SOL);
      },
    },
  ],
};

