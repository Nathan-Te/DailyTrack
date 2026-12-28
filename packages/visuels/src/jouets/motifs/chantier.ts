import { arrondi, degrade, type G, galet, pave, plaque, sombre, trait } from "../decor";

// Les objets du CHANTIER (lot DA7), faits des formes communes ; `u` : la taille de référence, `s` : la ligne du sol (pixels, y vers le bas).

/** Un immeuble au loin, ses fenêtres claires ; `t` : sa hauteur au-dessus du sol. */
export function immeuble(g: G, x: number, s: number, l: number, t: number, u: number, c: string, fenetre: string): void {
  pave(g, x, s - t, l, t + u, u * 0.16, c);
  const n = Math.max(2, Math.round(l / (u * 0.42)));
  const p = l / n;
  for (let j = 0; j < Math.floor((t - u * 0.3) / (u * 0.48)); j++) for (let i = 0; i < n; i++) plaque(g, x + p * i + p * 0.26, s - t + u * 0.26 + j * u * 0.48, p * 0.48, u * 0.24, u * 0.05, fenetre);
}

/** La carcasse d'un immeuble en construction et sa cabane. */
export function carcasse(g: G, x: number, s: number, u: number): void {
  for (let i = 0; i < 3; i++) {
    pave(g, x, s - u * (0.95 + i * 0.95), u * 2.1, u * 0.2, u * 0.08, "#C9B6C4");
    for (const a of [0.1, 0.95, 1.8]) pave(g, x + u * a, s - u * (0.76 + i * 0.95), u * 0.18, u * 0.8, u * 0.06, "#B9A4B6");
  }
  pave(g, x + u * 0.35, s - u * 0.62, u * 0.5, u * 0.5, u * 0.1, "#7FC4E8");
}

/** La grue à treillis, sans son crochet (voir `crochet`) ; `x` : le mât. */
export function grue(g: G, x: number, s: number, u: number): void {
  const gt = u * 4.6;
  const j = "#FFC22E";
  for (let i = 0; i < 7; i++) {
    const y = s - (i * gt) / 7;
    trait(g, [[x - u * 0.17, y], [x + u * 0.17, y - gt / 7]], u * 0.07, sombre(j, 0.14));
    trait(g, [[x + u * 0.17, y], [x - u * 0.17, y - gt / 7]], u * 0.07, sombre(j, 0.14));
  }
  pave(g, x - u * 0.27, s - gt, u * 0.14, gt, u * 0.06, j);
  pave(g, x + u * 0.13, s - gt, u * 0.14, gt, u * 0.06, j);
  pave(g, x - u * 1.35, s - gt - u * 0.2, u * 4.1, u * 0.24, u * 0.1, j);
  pave(g, x - u * 1.35, s - gt - u * 0.06, u * 0.6, u * 0.55, u * 0.12, "#8E86A6");
  pave(g, x - u * 0.32, s - gt + u * 0.02, u * 0.64, u * 0.56, u * 0.14, "#F2674F");
  plaque(g, x - u * 0.02, s - gt + u * 0.12, u * 0.24, u * 0.24, u * 0.05, "#BFE6F5");
  trait(g, [[x, s - gt - u * 0.75], [x - u * 1.1, s - gt - u * 0.16]], u * 0.045, "#A78BA0");
  trait(g, [[x, s - gt - u * 0.75], [x + u * 2.3, s - gt - u * 0.16]], u * 0.045, "#A78BA0");
  pave(g, x - u * 0.08, s - gt - u * 0.82, u * 0.16, u * 0.68, u * 0.06, j);
}
/** Où pend le crochet : `dx` et `dy` (au-dessus du sol) depuis le mât, en unités `u`. */
export const CROCHET = { dx: 2.2, dy: 4.6 } as const;
/** Le câble et sa poutre ; `(x, y)` : le point d'attache. */
export function crochet(g: G, x: number, y: number, u: number): void {
  trait(g, [[x, y], [x, y + u * 1.05]], u * 0.04, "#8E7A92");
  pave(g, x - u * 0.45, y + u * 1.05, u * 0.9, u * 0.2, u * 0.09, "#8FA8C9");
}

/** La route, de `s` à `h`, et ses pointillés. */
export function route(g: G, l: number, h: number, s: number, u: number): void {
  degrade(g, 0, s, l, h - s, "#A9A3B8", "#7D7892");
  g.fillStyle = "#C4BECF";
  g.fillRect(0, s, l, u * 0.07);
  for (let x = u * 0.4; x < l; x += u * 1.5) plaque(g, x, s + u * 0.42, u * 0.7, u * 0.1, u * 0.05, "#FFE08A");
}

export function cone(g: G, x: number, s: number, u: number, k: number): void {
  const y = s + u * 0.2;
  pave(g, x - u * 0.3 * k, y - u * 0.08 * k, u * 0.6 * k, u * 0.12 * k, u * 0.05, "#E8703A");
  galet(g, [[x - u * 0.17 * k, y - u * 0.12 * k], [x - u * 0.03 * k, y - u * 0.62 * k], [x + u * 0.03 * k, y - u * 0.62 * k], [x + u * 0.17 * k, y - u * 0.12 * k]], "#FF8A47", u * 0.07 * k);
  galet(g, [[x - u * 0.12 * k, y - u * 0.27 * k], [x - u * 0.08 * k, y - u * 0.4 * k], [x + u * 0.08 * k, y - u * 0.4 * k], [x + u * 0.12 * k, y - u * 0.27 * k]], "#FFF6EA", u * 0.04 * k);
}

export function barriere(g: G, x: number, s: number, u: number): void {
  for (const a of [0.15, 1.35]) pave(g, x + u * a, s - u * 0.45, u * 0.13, u * 0.66, u * 0.05, "#B7A9BE");
  g.save();
  g.beginPath();
  arrondi(g, x, s - u * 0.5, u * 1.65, u * 0.32, u * 0.1);
  g.clip();
  g.fillStyle = "#FFF6EA";
  g.fillRect(x, s - u * 0.5, u * 1.7, u * 0.4);
  for (let i = -1; i < 6; i++) galet(g, [[x + i * u * 0.4, s - u * 0.12], [x + i * u * 0.4 + u * 0.2, s - u * 0.12], [x + i * u * 0.4 + u * 0.42, s - u * 0.56], [x + i * u * 0.4 + u * 0.22, s - u * 0.56]], "#F2674F", 1);
  g.restore();
}
