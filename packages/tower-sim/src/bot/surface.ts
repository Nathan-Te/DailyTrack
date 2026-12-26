// Lot T10 — la lecture d'une tour par un bâtisseur : sa SURFACE (la hauteur du dessus, au huitième de mètre), les poses possibles d'une pièce sur cette surface, et une note géométrique qui remplit un COULOIR
// sans trou. Rien n'est simulé ici : le bot (`bot.ts`) en tire ses quelques meilleurs candidats, puis les essaie pour de vrai ; les joueurs automatiques des mesures (`tools/rafales.ts`) jouent directement le premier.
// Pur : aucune transcendante (l'angle d'une pièce passe par la table de sinus), aucun hasard.
import type { PieceKind } from "../../lab/interface";
import { DEMI_CASE_8 } from "../constantes";
import { boitesE } from "../echelles";
import { cadreDe } from "../grille";
import type { Taille } from "../paliers";
import type { VuePiece } from "../partie";
import { sinCos } from "../sommet";
import { PROFONDEUR_VISIBLE_MM } from "./constantes";

/** La surface couvre de −`DEMI_ETENDUE` à +`DEMI_ETENDUE` mètres, une colonne par huitième. */
const DEMI_ETENDUE = 12;
const N = DEMI_ETENDUE * 16;
/** La hauteur du vide, à côté de la plateforme. */
const VIDE = -1000;

/** Par colonne d'un huitième : la hauteur du dessus de la tour (mètres ; `VIDE` hors de la plateforme et de toute pièce) et le numéro de la pièce qui y affleure (−1 : la plateforme ou rien). */
export interface Surface {
  haut: number[];
  qui: number[];
}

export function surfaceDe(pieces: readonly VuePiece[], plateformeDemi8: number): Surface {
  const qui: number[] = new Array<number>(N).fill(-1);
  const H: number[] = new Array<number>(N).fill(VIDE);
  for (let i = 0; i < N; i++) if (Math.abs(i + 0.5 - N / 2) < plateformeDemi8) H[i] = 0;
  for (const p of pieces) {
    if (p.etat !== "libre") continue;
    const { s, c } = sinCos(p.angle);
    const droite = Math.abs(s) < 0.02; // presque droite : un voisin d'à côté ne déborde pas dans la colonne
    for (const b of boitesE(p.kind, p.rot, p.taille)) {
      const cx = p.x * 8 + b.cx * c - b.cy * s;
      const haut = p.y + (b.cx * s + b.cy * c + Math.abs(b.hw * s) + Math.abs(b.hh * c)) / 8;
      const ext = droite ? b.hw - 0.4 : Math.abs(b.hw * c) + Math.abs(b.hh * s);
      const a = Math.max(0, Math.floor(cx - ext + N / 2));
      const z = Math.min(N, Math.ceil(cx + ext + N / 2));
      for (let i = a; i < z; i++) if (haut > H[i]!) {
        H[i] = haut;
        qui[i] = p.id;
      }
    }
  }
  return { haut: H, qui };
}

/** Le couloir à remplir : sa demi-largeur (huitièmes) à une hauteur donnée (mètres), centré sur la plateforme. */
export type Couloir = (hauteurM: number) => number;

/** Une pose : l'orientation finale, le bord gauche (huitièmes), la hauteur où le bas de la pièce arrive, et sa note (plus haut = mieux). */
export interface Pose {
  rot: number;
  g8: number;
  bas: number;
  note: number;
}

export interface PoidsSurface {
  /** Le prix d'un mètre de hauteur d'arrivée (le centre de la pièce). */
  hauteur: number;
  /** Le prix d'un mètre carré de vide enfermé dessous. */
  trou: number;
  /** Le prix d'un mètre de relief du dessus. */
  relief: number;
  /** Le prix d'un mètre de débord hors du couloir. */
  debord: number;
  /** Le gain d'une pièce posée à cheval sur deux pièces (ou plus) : elle les lie, la tour ne se fend pas en colonnes. */
  liant: number;
}
export const POIDS_SURFACE: Readonly<PoidsSurface> = { hauteur: 1, trou: 4, relief: 1.5, debord: 6, liant: 2 };

/** Toutes les poses possibles d'une pièce, de la meilleure à la moins bonne. Une pose dont le centre de masse n'est pas franchement au-dessus de son appui (`MARGE_APPUI`) est écartée, une pose hors de l'écran (`PROFONDEUR_VISIBLE_MM`) aussi : un joueur ne la voit pas. */
export function poses(surface: Readonly<Surface>, kind: PieceKind, taille: Taille, rotations: number, rotDepart: number, couloir: Couloir, w: Readonly<PoidsSurface> = POIDS_SURFACE): Pose[] {
  const MARGE_APPUI = 1.5;
  const H = surface.haut;
  const plancher = Math.max(-0.5, Math.max(...H) - PROFONDEUR_VISIBLE_MM / 1000);
  const sortie: Pose[] = [];
  for (let k = 0; k < rotations; k++) {
    const rot = (rotDepart + 4 - k) & 3;
    const bs = boitesE(kind, rot, taille);
    const cadre = cadreDe(bs);
    const L = cadre.droite - cadre.gauche;
    const dessous: number[] = [];
    const dessus: number[] = [];
    for (let u = 0; u < L; u++) {
      const x = cadre.gauche + u + 0.5;
      let bas = Infinity;
      let haut = -Infinity;
      for (const b of bs)
        if (x > b.cx - b.hw && x < b.cx + b.hw) {
          bas = Math.min(bas, (b.cy - b.hh - cadre.bas) / 8);
          haut = Math.max(haut, (b.cy + b.hh - cadre.bas) / 8);
        }
      dessous.push(bas);
      dessus.push(haut);
    }
    for (let g8 = -DEMI_CASE_8 * 16; g8 + L <= DEMI_CASE_8 * 16; g8 += DEMI_CASE_8) {
      const i0 = g8 + N / 2;
      let bas = VIDE;
      for (let u = 0; u < L; u++) bas = Math.max(bas, H[i0 + u]! - dessous[u]!);
      if (bas < plancher) continue;
      let gauche = Infinity;
      let droite = -Infinity;
      let trou = 0;
      const appuis = new Set<number>();
      for (let u = 0; u < L; u++) {
        const jour = bas + dessous[u]! - H[i0 + u]!;
        if (jour <= 0.06) {
          gauche = Math.min(gauche, u);
          droite = Math.max(droite, u + 1);
          appuis.add(surface.qui[i0 + u]!);
        }
        trou += Math.min(jour, 3) / 8;
      }
      const cm = -cadre.gauche;
      if (cm < gauche + MARGE_APPUI || cm > droite - MARGE_APPUI) continue;
      const demi = couloir(bas);
      const debord = (Math.max(0, -demi - g8) + Math.max(0, g8 + L - demi)) / 8;
      // Le relief du dessus dans le couloir (au moins celui de la pièce), bords compris.
      const a = Math.max(0, Math.min(i0, N / 2 - demi));
      const z = Math.min(N, Math.max(i0 + L, N / 2 + demi));
      let relief = 0;
      let avant = NaN;
      for (let i = a; i < z; i++) {
        const u = i - i0;
        const h = Math.max(-1, u >= 0 && u < L ? bas + dessus[u]! : H[i]!);
        if (avant === avant) relief += Math.abs(h - avant);
        avant = h;
      }
      const centre = bas - cadre.bas / 8;
      sortie.push({ rot, g8, bas, note: -(w.hauteur * centre + w.trou * trou + w.relief * relief + w.debord * debord) + w.liant * (appuis.size - 1) });
    }
  }
  return sortie.sort((p, q) => q.note - p.note || Math.abs(p.g8) - Math.abs(q.g8) || p.g8 - q.g8 || p.rot - q.rot);
}

/** Un couloir par points `[hauteur (m), largeur (m)]` croissants, une droite entre deux ; la demi-largeur est rendue sur la grille des demi-cases. */
export const couloirPar = (points: readonly (readonly [number, number])[]): Couloir => (h) => {
  let largeur = points[points.length - 1]![1];
  for (let i = 0; i < points.length; i++) {
    const [y, l] = points[i]!;
    if (h > y) continue;
    if (i === 0) largeur = l;
    else {
      const [y0, l0] = points[i - 1]!;
      largeur = l0 + ((l - l0) * (h - y0)) / (y - y0);
    }
    break;
  }
  return DEMI_CASE_8 * Math.round(largeur * 1);
};
