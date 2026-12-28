import { boule, colline, degrade, disque, type G, galet, pave, plaque, trait } from "../decor";

// Les objets de la JUNGLE (lot DA7) ; `u` : la taille de référence, `s` : la ligne du sol.

/** Un buisson. */
export const buisson = (g: G, x: number, s: number, u: number, r: number): void => boule(g, x, s + u * 0.32, u * r, "#4FB573");

/** La falaise et sa cascade, ses filets au repos (ceux qui coulent : `filets`). */
export function cascade(g: G, x: number, s: number, u: number): void {
  pave(g, x - u * 1.2, s - u * 3, u * 2.7, u * 3.6, u * 0.5, "#9FBFA0");
  pave(g, x - u * 0.3, s - u * 2.95, u * 0.8, u * 3.4, u * 0.2, "#D9F6FF");
  g.fillStyle = "#FFFFFF99";
  for (const a of [-0.14, 0.12, 0.34]) g.fillRect(x + u * a, s - u * 2.8, u * 0.06, u * 3);
  colline(g, x, s - u * 2.62, u * 1.5, u * 0.55, "#96D4A0", "#78C086");
  for (const a of [-0.35, 0, 0.4, 0.65]) boule(g, x + u * a, s + u * 0.08, u * 0.26, "#F4FDFF");
}
/** La place des filets dans la cascade, en unités `u` : gauche et largeur depuis le milieu, haut et bas au-dessus du sol. */
export const FILETS = { x: -0.14, l: 0.54, haut: 2.55, bas: 0.25 } as const;
/** Une période de filets d'eau (se répète sur la hauteur) dans un carré `l` × `h`. */
export function filets(g: G, l: number, h: number): void {
  for (const [a, d] of [[0.08, 0], [0.5, 0.45], [0.85, 0.2]] as const) {
    for (const k of [-1, 0]) plaque(g, a * l, (d + k) * h + h * 0.1, l * 0.1, h * 0.55, l * 0.05, "#FFFFFFB0");
    plaque(g, a * l, (d + 1) * h + h * 0.1, l * 0.1, h * 0.55, l * 0.05, "#FFFFFFB0");
  }
}

export function temple(g: G, x: number, s: number, u: number): void {
  for (const [l, b] of [[3.2, 0], [2.5, 0.62], [1.8, 1.24]] as const) {
    pave(g, x - (u * l) / 2, s - u * (b + 0.66), u * l, u * 0.7, u * 0.12, "#C9BE9C");
    pave(g, x - (u * l) / 2 - u * 0.05, s - u * (b + 0.72), u * l + u * 0.1, u * 0.17, u * 0.08, "#8CCB86");
  }
  pave(g, x - u * 0.55, s - u * 2.35, u * 1.1, u * 0.56, u * 0.1, "#D6CCAC");
  pave(g, x - u * 0.72, s - u * 2.52, u * 1.44, u * 0.24, u * 0.11, "#8CCB86");
  pave(g, x - u * 0.24, s - u * 1.86, u * 0.48, u * 1.9, u * 0.06, "#B3A683");
  g.fillStyle = "#9C8F6E66";
  for (let i = 0; i < 7; i++) g.fillRect(x - u * 0.24, s - u * (1.7 - i * 0.26), u * 0.48, u * 0.05);
  pave(g, x - u * 0.17, s - u * 2.22, u * 0.34, u * 0.42, u * 0.13, "#5E6B58");
}

/** L'herbe et la rivière, de `s` à `h`. */
export function rive(g: G, l: number, h: number, s: number, u: number): void {
  degrade(g, 0, s, l, u * 0.6, "#6CC777", "#52AE6C");
  degrade(g, 0, s + u * 0.55, l, h - s - u * 0.55, "#58C2CF", "#2C86A8");
  g.fillStyle = "#A8E9E6";
  g.fillRect(0, s + u * 0.55, l, u * 0.06);
  for (let i = 0; i * u * 2.9 < l; i++) {
    const x = i * u * 2.9 + u * 0.5;
    const y = s + u * (0.85 + ((i * 5) % 3) * 0.24);
    trait(g, [[x, y], [x + u * (0.5 + (i % 3) * 0.2), y]], u * 0.06, "#FFFFFF66");
  }
}

export function fleur(g: G, x: number, s: number, u: number, c: string): void {
  for (let i = 0; i < 5; i++) boule(g, x + Math.cos(i * 1.257) * u * 0.09, s + u * 0.2 + Math.sin(i * 1.257) * u * 0.09, u * 0.065, c);
}

/** Une liane qui pend de `haut` jusqu'à `haut + t`. */
export function liane(g: G, x: number, haut: number, t: number, u: number): void {
  trait(g, [[x, haut - u], [x + u * 0.05, haut + t * 0.5], [x, haut + t]], u * 0.07, "#4FA36B");
  for (let i = 1; i * u * 0.42 < t; i++) {
    g.save();
    g.translate(x + (i % 2 ? u * 0.13 : -u * 0.1), haut + i * u * 0.42);
    g.rotate(i % 2 ? 0.7 : -0.7);
    boule(g, 0, 0, u * 0.15, "#63C283", u * 0.085);
    g.restore();
  }
}

/** Le toucan sur sa branche ; `(x, y)` : le milieu du corps. */
export function toucan(g: G, x: number, y: number, u: number): void {
  const q = u * 0.24;
  trait(g, [[x - q * 1.6, y + q * 1.25], [x + q * 2, y + q * 1.35]], u * 0.09, "#A98463");
  boule(g, x, y, q, "#3A3F5C", q * 1.25);
  boule(g, x + q * 0.22, y - q * 0.05, q * 0.55, "#FFF3C0", q * 0.8);
  boule(g, x + q * 0.1, y - q * 1.25, q * 0.72, "#3A3F5C");
  galet(g, [[x + q * 0.6, y - q * 1.5], [x + q * 1.5, y - q * 1.35], [x + q * 1.75, y - q * 0.95], [x + q * 0.65, y - q * 1.05]], "#FFA23C", q * 0.25);
  disque(g, x + q * 0.3, y - q * 1.36, q * 0.22, "#FFFFFF");
  disque(g, x + q * 0.35, y - q * 1.36, q * 0.11, "#20283F");
}
