import { boule, degrade, disque, type G, galet, pave, trait } from "../decor";

// Les objets de la BANQUISE (lot DA7) ; `u` : la taille de référence, `s` : la ligne de l'eau.

/** L'aurore boréale au-dessus de `s`, de `x0` à `x1`. Peinte petite puis agrandie : un flou doux sans `ctx.filter`. */
export function aurore(g: G, x0: number, x1: number, s: number, u: number): void {
  const k = 1 / Math.max(1, u * 0.16);
  const haut = u * 8.6;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil((x1 - x0) * k));
  c.height = Math.max(1, Math.ceil(haut * k));
  const p = c.getContext("2d")!;
  p.scale(k, k);
  p.translate(-x0, haut - s);
  for (const [y, a, teinte, force, ph] of [[5.6, 0.5, "#8FF0CF", 0.75, 0], [6.5, 0.42, "#C9B8FF", 0.7, 1.8], [4.9, 0.32, "#A5F3E3", 0.45, 3.4]] as const) {
    for (let x = x0; x < x1; x += u * 0.14) {
      const v = s - u * y + Math.sin((x / u) * 0.55 + ph) * u * a + Math.sin((x / u) * 1.3 + ph) * u * 0.12;
      const t = u * (1.05 + 0.25 * Math.sin((x / u) * 0.8 + ph));
      const d = p.createLinearGradient(0, v - t, 0, v);
      d.addColorStop(0, `${teinte}00`);
      d.addColorStop(0.85, teinte);
      d.addColorStop(1, `${teinte}00`);
      p.globalAlpha = force * 0.5;
      p.fillStyle = d;
      p.fillRect(x, v - t, u * 0.16, t);
    }
  }
  g.drawImage(c, x0, s - haut, x1 - x0, haut);
}

/** La mer glacée, de `s` à `h`, et ses reflets. */
export function mer(g: G, l: number, h: number, s: number, u: number): void {
  degrade(g, 0, s, l, h - s, "#4FA3D8", "#1F629B");
  for (let i = 0; i * u * 2.7 < l; i++) {
    const x = i * u * 2.7 + u * 0.4;
    const y = s + u * (0.36 + ((i * 5) % 4) * 0.26);
    trait(g, [[x, y], [x + u * (0.5 + (i % 3) * 0.25), y]], u * 0.06, "#FFFFFF55");
  }
}

/** Un glaçon plat posé sur l'eau ; `dy` : sa profondeur sous la ligne, en unités `u`. */
export function glacon(g: G, x: number, s: number, l: number, u: number, dy = 0.22): void {
  pave(g, x - l / 2, s + u * dy, l, u * 0.34, u * 0.17, "#9CCDEB");
  pave(g, x - l / 2, s + u * (dy - 0.06), l, u * 0.24, u * 0.12, "#FFFFFF");
}

export function igloo(g: G, x: number, s: number, u: number): void {
  const y = s + u * 0.2;
  const r = u * 0.78;
  g.save();
  g.beginPath();
  g.rect(x - r * 2, y - r * 2, r * 4, r * 2);
  g.clip();
  boule(g, x, y, r, "#EAF6FF");
  for (const k of [0.36, 0.66]) trait(g, [[x - r * Math.sqrt(1 - k * k), y - r * k], [x + r * Math.sqrt(1 - k * k), y - r * k]], u * 0.035, "#BBDDF2");
  for (const [a, b, d] of [[-0.55, 0, 0.36], [0.5, 0, 0.36], [-0.2, 0.36, 0.66], [0.35, 0.36, 0.66], [0.05, 0.66, 0.95]] as const) trait(g, [[x + r * a, y - r * b], [x + r * a * 0.96, y - r * d]], u * 0.035, "#BBDDF2");
  disque(g, x - r * 0.28, y, r * 0.44, "#D5EBFA");
  disque(g, x - r * 0.28, y, r * 0.29, "#3F7FB4");
  g.restore();
}

/** Un manchot debout sur `y` (ses pieds) ; `k` : sa taille, `d` : le côté où il regarde. */
export function manchot(g: G, x: number, y: number, u: number, k: number, d: 1 | -1 = 1): void {
  const q = u * 0.3 * k;
  boule(g, x - q * 0.35, y, q * 0.34, "#FFA63D", q * 0.18);
  boule(g, x + q * 0.35, y, q * 0.34, "#FFA63D", q * 0.18);
  boule(g, x, y - q * 1.1, q, "#3B4668", q * 1.2);
  boule(g, x + d * q * 0.12, y - q * 0.95, q * 0.68, "#FFFFFF", q * 0.95);
  boule(g, x, y - q * 2.25, q * 0.72, "#3B4668");
  boule(g, x + d * q * 0.2, y - q * 2.16, q * 0.46, "#FFFFFF", q * 0.42);
  for (const a of [-0.05, 0.38]) disque(g, x + d * q * a, y - q * 2.26, q * 0.09, "#20283F");
  galet(g, [[x + d * q * 0.12, y - q * 2.08], [x + d * q * 0.3, y - q * 2.08], [x + d * q * 0.24, y - q * 1.94]], "#FFA63D", q * 0.07);
}

/** La neige en suspension : `n` flocons dans le rectangle `l` × `h`, toujours les mêmes. */
export function flocons(g: G, l: number, h: number, u: number, n: number): void {
  g.save();
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.55 + ((i * 3) % 4) * 0.1;
    disque(g, (((i * 397) % 1021) / 1021) * l, (((i * 631) % 1013) / 1013) * h, u * (0.025 + (i % 3) * 0.014), "#FFFFFF");
  }
  g.restore();
}
