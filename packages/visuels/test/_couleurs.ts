// Mesures de couleur des tests du lot DA3 : distance CIE76 (ΔE) en vision normale et simulée (Machado 2009, sévérité 1), et contraste WCAG.
const lin = (c: number): number => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (h: string): number[] => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16)));
const VUES = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
} as const;
export type Vue = keyof typeof VUES;
export const VUES_TESTEES: readonly Vue[] = ["normal", "protan", "deutan"];

function lab(h: string, v: Vue): number[] {
  const c = rgb(h);
  const [r, g, b] = VUES[v].map((l) => Math.min(1, Math.max(0, l[0] * c[0]! + l[1] * c[1]! + l[2] * c[2]!))) as [number, number, number];
  const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const deltaE = (a: string, b: string, v: Vue = "normal"): number => Math.hypot(...lab(a, v).map((x, i) => x - lab(b, v)[i]!));
export function contraste(a: string, b: string): number {
  const lum = (h: string): number => {
    const [r, g, bl] = rgb(h) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** La plus petite distance entre deux couleurs d'une liste, avec la paire. */
export function plusProches(couleurs: readonly string[], v: Vue): { d: number; paire: string } {
  let m = { d: Infinity, paire: "" };
  couleurs.forEach((a, i) => couleurs.slice(i + 1).forEach((b) => {
    const d = deltaE(a, b, v);
    if (d < m.d) m = { d, paire: `${a} / ${b}` };
  }));
  return m;
}
