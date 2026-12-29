// Lot DA8 — **la lumière du contre-jour autour des blocs** et les petits détails, écrits avec le morceau (`monde3d.ts`) : l'ombre portée, le dégradé qui part de chaque surface où l'on court (au sol **et** au plafond), la lueur du
// bord des blocs, le liseré du dessous, et ce qui pousse dessus et pend dessous. Pur : des tampons (`Dessin`), une grille lue par une fonction. Aucun détail près d'un danger, d'un objet ou d'un portail (`interdit`), et **rien de
// pointu** : une pointe se lirait comme une pique (`test/contreJour.test.ts`).
import { CASE, LARGEUR_MORCEAU, LIGNES, VIDE, type Terrain, type ThemeGravity } from "@cdj/gravity-sim";
import { THEMES } from "@cdj/visuels/plateformes";
import { Dessin, facettes, type Points } from "@cdj/visuels/decors/dessin";
import { CONTRE_JOUR } from "./contreJour";

/** Le dégradé : son opacité à la surface et ce qu'il en reste à chaque profondeur (cases). La lueur du bord, l'ombre portée : opacité au bord, et largeur. */
export const LUMIERE = [[0, 0.34], [0.14, 0.23], [0.36, 0.125], [0.75, 0.044], [1.2, 0]] as const;
export const BORD = { a: 0.2, l: 0.34 } as const;
export const OMBRE = { a: 0.3, droite: 0.4, bas: 0.44, gauche: 0.2 } as const;
/** Le liseré sous un bloc : la bande sourde, juste au-dessus du bord clair que posent les tuiles. */
const BANDE = 0.115;
/** À combien de cases d'un danger, d'un objet ou d'un portail un détail peut être. */
export const DISTANCE_DES_DETAILS = 1.3;

export interface Terrain2D {
  /** Un bloc plein, un tapis ou de la glace. */
  matiere(c: number, r: number): boolean;
  glace(c: number, r: number): boolean;
  tapis(c: number, r: number): boolean;
  vide(c: number, r: number): boolean;
  /** Une pique accrochée à cette face : ni lumière ni liseré, le danger se lit seul. */
  pique(c: number, r: number): boolean;
}

/** Un bruit par case (0 à 1), le même partout. */
const bruit = (c: number, r: number, k: number): number => {
  const n = Math.sin(c * 127.1 + r * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** L'ombre (derrière les blocs) et la lumière (dessus) des cases `c0` à `c1`, rangées `r0` à `r1` (exclues). */
export function eclairer(t: Terrain2D, theme: ThemeGravity, c0: number, c1: number, r0: number, r1: number): { ombre: Dessin; lumiere: Dessin } {
  const [ombre, lumiere] = [new Dessin(), new Dessin()];
  const { lumiere: teinte, bord } = CONTRE_JOUR[theme];
  const s = THEMES[theme].tiles;
  const q = (d: Dessin, p: Points, a: readonly number[], couleur: number): void => {
    const v = p.map(([x, y], i) => d.sommet(x, y, couleur, a[i]!));
    d.triangle(v[0]!, v[1]!, v[2]!);
    d.triangle(v[0]!, v[2]!, v[3]!);
  };
  /** Un quart de rond d'ombre au coin d'un bloc. */
  const coin = (x: number, y: number, lx: number, ly: number): void => {
    const o = ombre.sommet(x, y, 0, OMBRE.a);
    let avant = -1;
    for (let i = 0; i <= 4; i++) {
      const g = (i / 4) * (Math.PI / 2);
      const p = ombre.sommet(x + Math.cos(g) * lx, y + Math.sin(g) * ly, 0, 0);
      if (i) ombre.triangle(o, avant, p);
      avant = p;
    }
  };
  for (let c = c0; c < c1; c++)
    for (let r = r0; r < r1; r++) {
      if (!t.matiere(c, r)) continue;
      const [haut, bas, gauche, droite] = [t.matiere(c, r - 1), t.matiere(c, r + 1), t.matiere(c - 1, r), t.matiere(c + 1, r)];
      const [x, y] = [c, -r];
      // Les surfaces où l'on court : la lumière entre dans le bloc, tant qu'il y a de la matière.
      for (const [expose, pic, sens] of [[!haut, t.pique(c, r - 1), 1], [!bas, t.pique(c, r + 1), -1]] as const) {
        if (!expose || pic || (sens > 0 && t.tapis(c, r))) continue;
        let fond = 1;
        if (t.matiere(c, r + sens)) fond = 2;
        const base = sens > 0 ? y : y - 1;
        for (let i = 1; i < LUMIERE.length; i++) {
          const [[d0, a0], [d1, a1]] = [LUMIERE[i - 1]!, LUMIERE[i]!];
          const d = Math.min(d1, fond);
          if (d <= d0) break;
          q(lumiere, [[x, base - sens * d0], [x + 1, base - sens * d0], [x + 1, base - sens * d], [x, base - sens * d]], [a0, a0, a1, a1], teinte);
        }
      }
      // Le liseré du dessous : la même bande que la garniture du dessus.
      if (!bas && !t.pique(c, r + 1) && !t.tapis(c, r)) {
        const [g, d] = [gauche ? 0 : s.radius * 0.6, droite ? 0 : s.radius * 0.6];
        lumiere.rect(x + g, y - 1 + 0.03, x + 1 - d, y - 1 + (theme === "neon" ? 0.065 : BANDE), t.glace(c, r) ? s.ice.edge : s.trimA);
      }
      // Le bord éclairé des côtés, et l'ombre portée.
      const [h, b] = [haut ? 0 : s.radius, bas ? 0 : s.radius];
      if (!gauche) {
        q(lumiere, [[x, y - 1 + b], [x + BORD.l, y - 1 + b], [x + BORD.l, y - h], [x, y - h]], [BORD.a, 0, 0, BORD.a], bord);
        q(ombre, [[x + 0.1, y - 1], [x - OMBRE.gauche, y - 1], [x - OMBRE.gauche, y], [x + 0.1, y]], [OMBRE.a * 0.6, 0, 0, OMBRE.a * 0.6], 0);
      }
      if (!droite) {
        q(lumiere, [[x + 1, y - 1 + b], [x + 1 - BORD.l, y - 1 + b], [x + 1 - BORD.l, y - h], [x + 1, y - h]], [BORD.a, 0, 0, BORD.a], bord);
        q(ombre, [[x + 1, y - 1], [x + 1 + OMBRE.droite, y - 1], [x + 1 + OMBRE.droite, y - (haut ? 0 : 0.2)], [x + 1, y - (haut ? 0 : 0.2)]], [OMBRE.a, 0, 0, OMBRE.a], 0);
      }
      if (!bas) {
        const g = gauche ? 0 : 0.1;
        q(ombre, [[x + g, y - 1], [x + g, y - 1 - OMBRE.bas], [x + 1, y - 1 - OMBRE.bas], [x + 1, y - 1]], [OMBRE.a, 0, 0, OMBRE.a], 0);
        if (!droite && !t.matiere(c + 1, r + 1)) coin(x + 1, y - 1, OMBRE.droite, -OMBRE.bas);
      }
    }
  return { ombre, lumiere };
}

/** Une petite capsule verticale, du point (x, y) vers `sens`, aux bouts ronds : une stalactite émoussée, une feuille, un caillou. */
const capsule = (d: Dessin, x: number, y: number, l: number, h: number, sens: 1 | -1, c: number, a = 1): void => {
  const r = l / 2;
  const p: [number, number][] = [[x - r, y], [x + r, y]];
  for (let i = 0; i <= 6; i++) p.push([x + r * Math.cos((i / 6) * Math.PI), y + sens * (h - r + r * Math.sin((i / 6) * Math.PI))]);
  d.poly(p, c, a);
};

/** Ce qu'un détail doit laisser lire autour du morceau `k`, de lui et de ses voisins (leurs bords touchent les siens) : les objets, les portails, les dangers et les cases à mécanique. Les centres, en cases, y vers le haut. */
export function aEviter(terrain: Terrain, k: number, estMatiere: (code: number) => boolean): (readonly [number, number])[] {
  const evites: (readonly [number, number])[] = [];
  for (const v of [k - 1, k, k + 1]) {
    if (v < 0) continue;
    const w = terrain.morceau(v);
    const base = v * LARGEUR_MORCEAU;
    for (const o of [...w.pieces, ...w.gemmes, ...w.bonus]) evites.push([o.x / CASE, -o.y / CASE]);
    for (const s of w.scies) for (let i = 0; i <= 8; i++) evites.push([(s.x0 + ((s.x1 - s.x0) * i) / 8) / CASE, -(s.y0 + ((s.y1 - s.y0) * i) / 8) / CASE]);
    for (const l of w.lasers) for (let r = l.r0; r <= l.r1; r++) evites.push([base + l.c + 0.5, -r - 0.5]);
    for (const p of w.portails) for (let r = 0; r < LIGNES; r++) evites.push([base + p.c + 0.5, -r - 0.5]);
    for (let c = 0; c < LARGEUR_MORCEAU; c++) for (let r = 0; r < LIGNES; r++) if (!estMatiere(w.cases[c * LIGNES + r]!) && w.cases[c * LIGNES + r] !== VIDE) evites.push([base + c + 0.5, -r - 0.5]);
  }
  return evites;
}

/** Les détails des cases `c0` à `c1`, rangées `r0` à `r1` : sur les surfaces du dessus (`sens` 1) et sous les plafonds (−1). `interdit(x, y)` : trop près de ce qu'il faut lire. */
export function detailler(t: Terrain2D, theme: ThemeGravity, c0: number, c1: number, r0: number, r1: number, interdit: (x: number, y: number) => boolean): Dessin {
  const d = new Dessin();
  const [sourd, clair] = CONTRE_JOUR[theme].detail;
  for (let c = c0; c < c1; c++)
    for (let r = r0; r < r1; r++) {
      if (!t.matiere(c, r) || t.glace(c, r) || t.tapis(c, r)) continue;
      // Dans l'épaisseur, loin des bords : des éclats de glace, des briques plus claires — à peine visibles.
      const dedans = bruit(c, r, 90);
      if (dedans < 0.2 && [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => t.matiere(c + i, r + j)))) {
        const [x, y, e] = [c + 0.2 + bruit(c, r, 91) * 0.5, -r - 0.3 - bruit(c, r, 92) * 0.4, 0.07 + dedans * 0.3];
        if (theme === "glace") d.poly([[x, y - e * 1.4], [x + e, y], [x, y + e * 1.4], [x - e, y]], sourd, 0.32);
        else if (theme === "nuit") d.rect(x, y, x + 0.42, y + 0.2, sourd, 0.3);
      }
      for (const sens of [1, -1] as const) {
        const k = sens > 0 ? 0 : 50;
        // une face libre, sans bout de bloc tout près (un détail dépasserait dans le vide)
        if (!t.vide(c, r - sens) || !t.matiere(c - 1, r) || !t.matiere(c + 1, r) || t.matiere(c - 1, r - sens) || t.matiere(c + 1, r - sens)) continue;
        const [n, m, o] = [bruit(c, r, k + 1), bruit(c, r, k + 2), bruit(c, r, k + 3)];
        if (n > 0.42) continue;
        const [x, y] = [c + 0.25 + m * 0.5, sens > 0 ? -r : -r - 1];
        if (interdit(x, y + sens * 0.5)) continue;
        if (theme === "foret") {
          if (sens > 0) {
            for (let i = -1; i <= 1; i++) capsule(d, x + i * 0.11, y, 0.075, 0.16 + (i ? 0 : 0.1) + o * 0.06, 1, i ? sourd : clair);
            if (o > 0.6) d.poly(facettes(x, y + 0.33 + o * 0.05, 0.055, 8), 0xdfeec8);
          } else {
            // une liane : un fil souple, des feuilles rondes
            const h = 0.35 + o * 0.45;
            const p = Array.from({ length: 6 }, (_, i): [number, number] => [x + Math.sin(i * 1.3 + m * 6) * 0.05, y - (h * i) / 5]);
            d.ligne(p, 0.035, sourd);
            for (let i = 1; i < 6; i++) d.poly(facettes(p[i]![0] + (i % 2 ? 0.05 : -0.05), p[i]![1], 0.045 + o * 0.015, 7), i % 2 ? clair : sourd);
          }
        } else if (theme === "glace") {
          if (sens > 0) d.poly(Array.from({ length: 9 }, (_, i): [number, number] => [x + Math.cos((i / 8) * Math.PI) * (0.24 + o * 0.12), y - 0.02 + Math.sin((i / 8) * Math.PI) * (0.1 + o * 0.07)]), clair);
          // des glaçons courts, au bout rond
          else for (let i = 0; i < 3; i++) capsule(d, x + (i - 1) * 0.17, y + 0.01, 0.13, 0.13 + bruit(c, r, i + 60) * 0.13, -1, i === 1 ? clair : sourd);
        } else if (theme === "nuit") {
          if (sens > 0) for (let i = 0; i < 2; i++) d.poly(Array.from({ length: 7 }, (_, j): [number, number] => [x + i * 0.2 + Math.cos((j / 6) * Math.PI) * (0.12 - i * 0.03), y + Math.sin((j / 6) * Math.PI) * (0.1 - i * 0.025)]), i ? clair : sourd);
          else {
            // une chaînette et sa lanterne éteinte
            const h = 0.2 + o * 0.25;
            d.rect(x - 0.015, y - h, x + 0.015, y, sourd);
            capsule(d, x, y - h, 0.13, 0.17, -1, sourd);
            capsule(d, x, y - h - 0.03, 0.06, 0.1, -1, clair, 0.8);
          }
        } else if (theme === "neon") {
          // des témoins dans l'épaisseur du bloc : deux traits et un point
          const z = y - sens * 0.34;
          d.rect(x - 0.2, z - 0.03, x + 0.08, z + 0.03, sourd);
          d.poly(facettes(x + 0.2, z, 0.045, 8), clair);
          if (o > 0.5) d.rect(x - 0.2, z - sens * 0.14 - 0.02, x - 0.04, z - sens * 0.14 + 0.02, sourd);
        } else {
          // Usine : un boulon à tête ronde, et par endroits un tuyau coudé dans l'épaisseur
          if (o > 0.45) capsule(d, x, y, 0.15, 0.1, sens, sourd);
          for (const e of [-0.22, 0.22]) d.poly(facettes(x + e, y - sens * 0.3, 0.045, 8), sourd);
          d.poly(facettes(x + 0.22, y - sens * 0.3 + 0.012, 0.02, 6), clair);
        }
      }
    }
  return d;
}
