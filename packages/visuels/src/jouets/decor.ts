// Les formes de décor « jouet » (lot DA3) : ciel, collines, nuages, phare — rondes et calmes, peintes en Canvas 2D. Chaque jeu compose SON décor avec elles (la composition reste dans le jeu).
// Coordonnées en pixels du canevas, y vers le bas.
type G = CanvasRenderingContext2D;

export function degrade(g: G, x: number, y: number, l: number, h: number, haut: string, bas: string): void {
  const d = g.createLinearGradient(0, y, 0, y + h);
  d.addColorStop(0, haut);
  d.addColorStop(1, bas);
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
