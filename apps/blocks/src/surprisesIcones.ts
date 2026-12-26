import type { Element } from "@cdj/blocks-sim/surprises";

// Les icônes des surprises à l'essai (lot B9) : des formes simples, tracées dans un carré de côté 1 centré sur (0, 0). Dessins de prototype, sans finition par thème.
type Trace = (g: CanvasRenderingContext2D, encre: string, accent: string) => void;
const poly = (g: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]): void => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
};
const TRACES: Record<Element, Trace> = {
  bombe(g, encre, accent) {
    g.beginPath();
    g.arc(-0.05, 0.09, 0.28, 0, 2 * Math.PI);
    g.fillStyle = encre;
    g.fill();
    g.beginPath();
    g.moveTo(0.12, -0.14);
    g.quadraticCurveTo(0.2, -0.32, 0.32, -0.24);
    g.stroke();
    g.beginPath();
    g.arc(0.34, -0.25, 0.08, 0, 2 * Math.PI);
    g.fillStyle = accent;
    g.fill();
  },
  eclair(g, _encre, accent) {
    poly(g, [[0.1, -0.4], [-0.24, 0.06], [-0.02, 0.06], [-0.1, 0.4], [0.24, -0.08], [0.02, -0.08]]);
    g.fillStyle = accent;
    g.fill();
    g.stroke();
  },
  etoile(g, _encre, accent) {
    poly(g, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 0.17 : 0.4; return [Math.cos(a) * r, Math.sin(a) * r] as const; }));
    g.fillStyle = accent;
    g.fill();
    g.stroke();
  },
  peinture(g, encre, accent) {
    g.beginPath();
    g.moveTo(0, -0.38);
    g.bezierCurveTo(0.1, -0.16, 0.28, 0, 0.28, 0.14);
    g.arc(0, 0.12, 0.28, 0, Math.PI);
    g.bezierCurveTo(-0.28, 0, -0.1, -0.16, 0, -0.38);
    g.fillStyle = encre;
    g.fill();
    g.beginPath();
    g.arc(-0.08, 0.16, 0.08, 0, 2 * Math.PI);
    g.fillStyle = accent;
    g.fill();
  },
  aimant(g, encre, accent) {
    g.save();
    g.lineCap = "butt";
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(-0.2, 0.32);
    g.lineTo(-0.2, -0.06);
    g.arc(0, -0.06, 0.2, Math.PI, 0);
    g.lineTo(0.2, 0.32);
    g.stroke();
    g.restore();
    g.fillStyle = accent;
    g.fillRect(-0.285, 0.18, 0.17, 0.15);
    g.fillRect(0.115, 0.18, 0.17, 0.15);
    g.strokeStyle = encre;
  },
  tourner(g, encre) {
    g.beginPath();
    g.arc(0, 0, 0.27, -0.2, 1.5 * Math.PI);
    g.stroke();
    poly(g, [[-0.02, -0.42], [0.2, -0.27], [-0.02, -0.12]]);
    g.fillStyle = encre;
    g.fill();
  },
  echanger(g, encre) {
    g.fillStyle = encre;
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(-0.32 * s, -0.15 * s);
      g.lineTo(0.14 * s, -0.15 * s);
      g.stroke();
      poly(g, [[0.12 * s, -0.31 * s], [0.38 * s, -0.15 * s], [0.12 * s, 0.01 * s]]);
      g.fill();
    }
  },
  marteau(g, encre, accent) {
    g.save();
    g.rotate(0.7);
    g.fillStyle = accent;
    g.fillRect(-0.055, -0.16, 0.11, 0.54);
    g.strokeRect(-0.055, -0.16, 0.11, 0.54);
    g.fillStyle = encre;
    g.fillRect(-0.26, -0.36, 0.52, 0.22);
    g.restore();
  },
  case(g, _encre, accent) {
    g.fillStyle = accent;
    g.fillRect(-0.24, -0.24, 0.48, 0.48);
    g.strokeRect(-0.24, -0.24, 0.48, 0.48);
  },
};
export function dessinerIcone(g: CanvasRenderingContext2D, element: Element, x: number, y: number, taille: number, encre: string, accent: string): void {
  g.save();
  g.translate(x, y);
  g.scale(taille, taille);
  g.lineWidth = 0.07;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = encre;
  TRACES[element](g, encre, accent);
  g.restore();
}
