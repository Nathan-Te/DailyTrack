import { arrondi, boule, degrade, type G, pave, trait } from "../decor";

// Les objets du CANYON (lot DA7) ; `u` : la taille de référence, `s` : la ligne du sol.

/** Une mesa en trois étages, rayée ; `l` : sa largeur, `t` : sa hauteur. */
export function mesa(g: G, x: number, s: number, l: number, t: number, u: number, c: string, bande: string): void {
  pave(g, x - l * 0.62, s - t * 0.34, l * 1.24, t * 0.34 + u, u * 0.3, c);
  pave(g, x - l * 0.5, s - t * 0.72, l, t * 0.72 + u * 0.4, u * 0.24, c);
  pave(g, x - l * 0.38, s - t, l * 0.76, t * 0.8, u * 0.24, c);
  g.save();
  g.beginPath();
  arrondi(g, x - l * 0.38, s - t, l * 0.76, t * 0.8, u * 0.24);
  arrondi(g, x - l * 0.5, s - t * 0.72, l, t, u * 0.24);
  g.clip();
  g.fillStyle = bande;
  g.globalAlpha = 0.55;
  for (const [q, e] of [[0.16, 0.05], [0.4, 0.035], [0.55, 0.06], [0.8, 0.04]] as const) g.fillRect(x - l * 0.6, s - t + t * q, l * 1.2, t * e);
  g.restore();
}

export function arche(g: G, x: number, s: number, u: number, c: string): void {
  pave(g, x - u * 1.35, s - u * 2.05, u * 0.72, u * 2.6, u * 0.3, c);
  pave(g, x + u * 0.55, s - u * 2.05, u * 0.8, u * 2.6, u * 0.3, c);
  pave(g, x - u * 1.42, s - u * 2.3, u * 2.85, u * 0.78, u * 0.36, c);
  g.fillStyle = "#EA9A7C88";
  for (const y of [2, 1.75]) g.fillRect(x - u * 1.3, s - u * y, u * 2.6, u * 0.07);
}

export function cactus(g: G, x: number, s: number, u: number, k: number): void {
  const y = s + u * 0.18;
  const v = "#4DB37A";
  const l = u * 0.32 * k;
  pave(g, x - l * 1.75, y - u * 0.95 * k, l * 0.72, u * 0.5 * k, l, v);
  pave(g, x - l * 1.75, y - u * 0.62 * k, l * 1.6, l * 0.72, l, v);
  pave(g, x + l * 0.98, y - u * 1.15 * k, l * 0.72, u * 0.56 * k, l, v);
  pave(g, x + l * 0.1, y - u * 0.78 * k, l * 1.6, l * 0.72, l, v);
  pave(g, x - l / 2, y - u * 1.5 * k, l, u * 1.55 * k, l, v);
  boule(g, x, y - u * 1.52 * k, u * 0.11 * k, "#FF7FA6");
}

export function caillou(g: G, x: number, s: number, u: number, r: number): void {
  boule(g, x, s + u * 0.14, u * r, "#C96F58", u * r * 0.75);
}

/** Le sable, de `s` à `h`, et ses dunes en traits. */
export function sable(g: G, l: number, h: number, s: number, u: number): void {
  degrade(g, 0, s, l, h - s, "#F6C27E", "#D98F55");
  for (let i = 0; i * u * 2.6 < l; i++) {
    const x = i * u * 2.6 + u * 0.3;
    const y = s + u * (0.3 + ((i * 7) % 5) * 0.24);
    trait(g, [[x, y], [x + u * 0.5, y - u * 0.06], [x + u * 1.1, y]], u * 0.06, "#FFE0A866");
  }
}

/** Un vautour vu de loin : deux ailes rondes. `e` : son envergure. */
export function vautour(g: G, x: number, y: number, e: number): void {
  trait(g, [[x - e * 0.5, y - e * 0.06], [x - e * 0.22, y - e * 0.12], [x, y + e * 0.04], [x + e * 0.22, y - e * 0.12], [x + e * 0.5, y - e * 0.06]], e * 0.09, "#7A4560");
}
