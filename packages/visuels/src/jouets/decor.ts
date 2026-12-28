// Les formes de décor « jouet » (lots DA3 et DA7) : ciel, collines, nuages, phare, pavé, boule, montagne, arbre, soleil — rondes et calmes, peintes en Canvas 2D. Chaque jeu compose SON décor avec elles (la
// composition reste dans le jeu ; les objets d'un thème faits de ces formes sont dans `./motifs/`). Ni `ctx.filter` ni `roundRect` : Safari ne les a pas partout.
// Coordonnées en pixels du canevas, y vers le bas.
import { melanger } from "../blocs/couleurs";

export type G = CanvasRenderingContext2D;
export type Sommets = readonly (readonly [number, number])[];
const TOUR = 2 * Math.PI;

/** Une couleur éclaircie, ou tirée vers l'ombre (violette, jamais noire). */
export const clair = (c: string, k: number): string => melanger(c, "#FFFFFF", k);
export const sombre = (c: string, k: number): string => melanger(c, "#3A2150", k);

/** Le chemin d'un rectangle aux coins ronds (ajouté au chemin courant). */
export function arrondi(g: G, x: number, y: number, l: number, h: number, r: number): void {
  const k = Math.max(0, Math.min(r, l / 2, h / 2));
  g.moveTo(x + k, y);
  g.arcTo(x + l, y, x + l, y + h, k);
  g.arcTo(x + l, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + l, y, k);
  g.closePath();
}
/** Un rectangle arrondi d'une seule teinte. */
export function plaque(g: G, x: number, y: number, l: number, h: number, r: number, c: string): void {
  g.fillStyle = c;
  g.beginPath();
  arrondi(g, x, y, l, h, r);
  g.fill();
}
export function disque(g: G, x: number, y: number, r: number, c: string): void {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TOUR);
  g.fill();
}

/** Un pavé arrondi : dégradé, lumière à gauche, ombre à droite. */
export function pave(g: G, x: number, y: number, l: number, h: number, r: number, c: string): void {
  g.save();
  g.beginPath();
  arrondi(g, x, y, l, h, r);
  const d = g.createLinearGradient(0, y, 0, y + h);
  d.addColorStop(0, clair(c, 0.16));
  d.addColorStop(0.5, c);
  d.addColorStop(1, sombre(c, 0.12));
  g.fillStyle = d;
  g.fill();
  g.clip();
  const e = g.createLinearGradient(x, 0, x + l, 0);
  e.addColorStop(0, "rgba(255,255,255,.20)");
  e.addColorStop(0.3, "rgba(255,255,255,0)");
  e.addColorStop(0.7, "rgba(50,20,70,0)");
  e.addColorStop(1, "rgba(50,20,70,.16)");
  g.fillStyle = e;
  g.fillRect(x, y, l, h);
  g.restore();
}

/** Une boule éclairée en haut à gauche ; `ry` : sa demi-hauteur (ovale). */
export function boule(g: G, x: number, y: number, r: number, c: string, ry = r): void {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / r);
  const d = g.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.1, 0, 0, r * 1.05);
  d.addColorStop(0, clair(c, 0.34));
  d.addColorStop(0.55, c);
  d.addColorStop(1, sombre(c, 0.18));
  g.fillStyle = d;
  g.beginPath();
  g.arc(0, 0, r, 0, TOUR);
  g.fill();
  g.restore();
}

/** Un trait aux bouts ronds. */
export function trait(g: G, points: Sommets, largeur: number, c: string): void {
  g.strokeStyle = c;
  g.lineWidth = largeur;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  points.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.stroke();
}
/** Un polygone aux coins ronds (le trait de même couleur les arrondit). */
export function galet(g: G, points: Sommets, c: string, rond: number): void {
  g.fillStyle = c;
  g.strokeStyle = c;
  g.lineWidth = rond;
  g.lineJoin = "round";
  g.beginPath();
  points.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.closePath();
  g.fill();
  g.stroke();
}

/** Une montagne ronde : un versant à l'ombre et, avec `neige`, une calotte ; `base` : son pied, `t` : sa hauteur, `u` : la taille de référence. */
export function montagne(g: G, x: number, base: number, l: number, t: number, u: number, c: string, neige: string | null = "#FFFFFF"): void {
  const e = u * 0.18;
  const sommet = base - t;
  galet(g, [[x - l * 0.5, base], [x - l * 0.3, base - t * 0.55], [x - l * 0.02, sommet], [x + l * 0.22, base - t * 0.62], [x + l * 0.5, base]], c, e);
  galet(g, [[x - l * 0.02, sommet], [x + l * 0.22, base - t * 0.62], [x + l * 0.5, base], [x + l * 0.08, base], [x + l * 0.03, base - t * 0.5]], sombre(c, 0.09), e * 0.4);
  if (neige) galet(g, [[x - l * 0.02, sommet], [x - l * 0.17, base - t * 0.76], [x - l * 0.07, base - t * 0.68], [x + l * 0.02, base - t * 0.76], [x + l * 0.1, base - t * 0.79]], neige, e * 0.7);
}

/** Un arbre rond, posé sur `sol`, à l'échelle `k`. */
export function arbre(g: G, x: number, sol: number, u: number, k: number, feuillage: string, tronc: string): void {
  pave(g, x - u * 0.13 * k, sol - u * 1.5 * k, u * 0.26 * k, u * 1.9 * k, u * 0.1, tronc);
  for (const [a, b, r] of [[-0.62, 1.55, 0.6], [0.62, 1.6, 0.62], [0, 2.1, 0.78], [0, 1.45, 0.6]] as const) boule(g, x + u * a * k, sol - u * b * k, u * r * k, feuillage);
}

/** Le soleil (ou la lune) et ses deux halos. */
export function soleil(g: G, x: number, y: number, r: number, c: string, halo = c): void {
  g.save();
  for (const [k, a] of [[1.7, 0.16], [1.32, 0.26]] as const) {
    g.globalAlpha = a;
    disque(g, x, y, r * k, halo);
  }
  g.globalAlpha = 1;
  disque(g, x, y, r, c);
  g.restore();
}

/** Un dégradé de haut en bas, aux couleurs réparties également. */
export function degrade(g: G, x: number, y: number, l: number, h: number, ...couleurs: string[]): void {
  const d = g.createLinearGradient(0, y, 0, y + h);
  couleurs.forEach((c, i) => d.addColorStop(i / Math.max(1, couleurs.length - 1), c));
  g.fillStyle = d;
  g.fillRect(x, y, l, h);
}

/** Un nuage de cinq boules fondues, éclairé par-dessus ; `r` : le rayon de la grosse boule. */
export function nuage(g: G, x: number, y: number, r: number, clair = "#FFFFFF", ombre = "#CFE3F5"): void {
  const boules = [[-1.3, 0.12, 0.66], [-0.4, -0.3, 1], [0.72, -0.08, 0.8], [1.55, 0.2, 0.52], [0.1, 0.2, 0.78]] as const;
  const trace = (): void => {
    g.beginPath();
    for (const [a, b, k] of boules) {
      g.moveTo(x + a * r + k * r, y + b * r);
      g.arc(x + a * r, y + b * r, k * r, 0, 2 * Math.PI);
    }
  };
  g.save();
  trace();
  const d = g.createLinearGradient(0, y - r * 1.3, 0, y + r);
  d.addColorStop(0, clair);
  d.addColorStop(0.55, clair);
  d.addColorStop(1, ombre);
  g.fillStyle = d;
  g.fill();
  g.restore();
}

/** Une colline ronde : le haut d'une ellipse, plus claire à son sommet. */
export function colline(g: G, x: number, y: number, rx: number, ry: number, haut: string, bas: string): void {
  const d = g.createLinearGradient(0, y - ry, 0, y);
  d.addColorStop(0, haut);
  d.addColorStop(1, bas);
  g.fillStyle = d;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, Math.PI, 2 * Math.PI);
  g.closePath();
  g.fill();
}

/** Le phare rayé, posé sur `(x, y)` (le pied), haut de `h`. */
export function phare(g: G, x: number, y: number, h: number, rouge = "#F0504A", blanc = "#FFF7EA", lampe = "#FFD95A"): void {
  const u = h / 100;
  const rond = (l: number): void => {
    const d = g.createLinearGradient(x - l / 2, 0, x + l / 2, 0);
    d.addColorStop(0, "rgba(40,20,50,0.12)");
    d.addColorStop(0.35, "rgba(255,255,255,0.22)");
    d.addColorStop(1, "rgba(40,20,50,0.26)");
    g.fillStyle = d;
    g.fill();
  };
  for (let i = 0; i < 5; i++) {
    const l0 = (22 - 2 * i) * u;
    const l1 = (20 - 2 * i) * u;
    const y0 = y - i * 14 * u;
    g.beginPath();
    g.moveTo(x - l0 / 2, y0);
    g.lineTo(x - l1 / 2, y0 - 14 * u);
    g.lineTo(x + l1 / 2, y0 - 14 * u);
    g.lineTo(x + l0 / 2, y0);
    g.closePath();
    g.fillStyle = i % 2 ? rouge : blanc;
    g.fill();
    rond(l0);
  }
  g.fillStyle = "#3B4A63";
  g.fillRect(x - 8 * u, y - 73 * u, 16 * u, 4 * u);
  g.fillStyle = lampe;
  g.fillRect(x - 5 * u, y - 85 * u, 10 * u, 12 * u);
  g.beginPath();
  g.moveTo(x - 8 * u, y - 84 * u);
  g.lineTo(x, y - 98 * u);
  g.lineTo(x + 8 * u, y - 84 * u);
  g.closePath();
  g.fillStyle = rouge;
  g.fill();
  rond(16 * u);
}
