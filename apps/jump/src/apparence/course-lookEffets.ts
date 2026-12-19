import { ENCRE, TEINTES_AURORE } from "./course-lookDessin";

// Lot JCG7 — **les effets du look** : traînée de saut, effet de mort, effet d'arrivée (maquette `look.src.html` : `Fx`, `FORMES`, `TRAINEE`, `MORT`, `ARRIVEE`). De petites particules dessinées sur une
// toile 2D (pixels de l'écran, y vers le bas) : l'écran Look, les vignettes, et en course une toile posée sur la scène (`course-lookJeu.ts`). **Affichage seul** : le hasard est un générateur à graine à
// lui (jamais celui de la simulation), rien n'est lu ni écrit dans `jump-sim`. `k` = pixels par unité de la maquette (le corps de Jumpy y fait 34 unités de large).

interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ay: number;
  drag: number;
  t: number;
  max: number;
  s: number;
  c: string;
  f: NomForme;
  r: number;
  vr: number;
  a: number;
  fin: ((fx: Fx, p: Particule) => void) | null;
}

type NomForme = keyof typeof FORMES;
const PASTEL = ["#5ee2a0", "#55bfff", "#c3a0ff", "#ff8ec8", "#f1ece0", "#b5ec3a", "#ffd23f"];
/** Au plus tant de particules vivantes (un effet de plus attend que les autres s'éteignent). */
const MAX_PARTICULES = 400;

/** Un générateur à graine (congruentiel), propre aux effets. */
function rng(graine: number): () => number {
  let s = graine >>> 0 || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const hashTexte = (t: string): number => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export class Fx {
  p: Particule[] = [];
  r: () => number;
  i = 0;
  constructor(graine = 7) {
    this.r = rng(graine);
  }
  add(o: Partial<Particule>): void {
    if (this.p.length >= MAX_PARTICULES) return;
    this.p.push({ x: 0, y: 0, vx: 0, vy: 0, ay: 0, drag: 0, t: 0, max: 0.5, s: 4, c: "#fff", f: "carre", r: 0, vr: 0, a: 1, fin: null, ...o });
  }
  vide(): void {
    this.p.length = 0;
  }
  step(dt: number): void {
    for (const p of this.p) {
      p.t += dt;
      if (p.t < 0) continue;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      if (p.t >= p.max && p.fin) {
        const f = p.fin;
        p.fin = null;
        f(this, p);
      }
    }
    this.p = this.p.filter((p) => p.t < p.max);
  }
  draw(c: CanvasRenderingContext2D): void {
    for (const p of this.p) {
      if (p.t < 0) continue;
      const u = p.t / p.max;
      c.save();
      c.globalAlpha = Math.max(0, p.a * (1 - u * u));
      c.translate(p.x, p.y);
      c.rotate(p.r);
      FORMES[p.f](c, p, u);
      c.restore();
    }
  }
}

const alea = (fx: Fx, a: number, b: number): number => a + (b - a) * fx.r();
const TAU = Math.PI * 2;

const FORMES = {
  carre: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
  },
  rond: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.beginPath();
    c.arc(0, 0, p.s / 2, 0, TAU);
    c.fill();
  },
  nuage: (c: CanvasRenderingContext2D, p: Particule, u: number) => {
    c.fillStyle = p.c;
    c.beginPath();
    c.arc(0, 0, p.s * (0.5 + 0.7 * u), 0, TAU);
    c.fill();
  },
  etincelle: (c: CanvasRenderingContext2D, p: Particule) => {
    const s = p.s;
    const q = s * 0.24;
    c.fillStyle = p.c;
    c.beginPath();
    c.moveTo(0, -s);
    c.lineTo(q, -q);
    c.lineTo(s, 0);
    c.lineTo(q, q);
    c.lineTo(0, s);
    c.lineTo(-q, q);
    c.lineTo(-s, 0);
    c.lineTo(-q, -q);
    c.closePath();
    c.fill();
  },
  etoile: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.strokeStyle = ENCRE;
    c.lineWidth = Math.max(1, p.s * 0.1);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? p.s * 0.45 : p.s;
      if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
  },
  note: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.beginPath();
    c.ellipse(0, 0, p.s * 0.45, p.s * 0.32, -0.4, 0, TAU);
    c.fill();
    c.fillRect(p.s * 0.32, -p.s * 1.15, p.s * 0.14, p.s * 1.15);
    c.fillRect(p.s * 0.32, -p.s * 1.15, p.s * 0.55, p.s * 0.3);
  },
  feuille: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.beginPath();
    c.ellipse(0, 0, p.s * 0.75, p.s * 0.36, 0, 0, TAU);
    c.fill();
    c.strokeStyle = "#00000066";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-p.s * 0.75, 0);
    c.lineTo(p.s * 0.75, 0);
    c.stroke();
  },
  flocon: (c: CanvasRenderingContext2D, p: Particule) => {
    c.strokeStyle = p.c;
    c.lineWidth = Math.max(1, p.s * 0.2);
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      c.moveTo(Math.cos(a) * p.s * 0.65, Math.sin(a) * p.s * 0.65);
      c.lineTo(-Math.cos(a) * p.s * 0.65, -Math.sin(a) * p.s * 0.65);
    }
    c.stroke();
  },
  anneau: (c: CanvasRenderingContext2D, p: Particule, u: number) => {
    c.strokeStyle = p.c;
    c.lineWidth = Math.max(1.5, p.s * 0.14 * (1 - u));
    c.beginPath();
    c.arc(0, 0, p.s * (0.15 + 0.85 * u), 0, TAU);
    c.stroke();
  },
  confetti: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.scale(1, Math.abs(Math.cos(p.t * 9 + p.s)) * 0.9 + 0.1);
    c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
  },
  fleur: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      c.beginPath();
      c.arc(Math.cos(a) * p.s * 0.34, Math.sin(a) * p.s * 0.34, p.s * 0.27, 0, TAU);
      c.fill();
    }
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.arc(0, 0, p.s * 0.2, 0, TAU);
    c.fill();
  },
  bulle: (c: CanvasRenderingContext2D, p: Particule) => {
    c.strokeStyle = p.c;
    c.lineWidth = Math.max(1.2, p.s * 0.12);
    c.beginPath();
    c.arc(0, 0, p.s / 2, 0, TAU);
    c.stroke();
    c.strokeStyle = "#ffffffcc";
    c.beginPath();
    c.arc(0, 0, p.s * 0.34, 3.6, 4.5);
    c.stroke();
  },
  fantome: (c: CanvasRenderingContext2D, p: Particule) => {
    const s = p.s;
    c.fillStyle = p.c;
    c.beginPath();
    c.moveTo(-s / 2, s * 0.5);
    c.lineTo(-s / 2, -s * 0.1);
    c.quadraticCurveTo(-s / 2, -s * 0.62, 0, -s * 0.62);
    c.quadraticCurveTo(s / 2, -s * 0.62, s / 2, -s * 0.1);
    c.lineTo(s / 2, s * 0.5);
    c.lineTo(s * 0.25, s * 0.34);
    c.lineTo(0, s * 0.5);
    c.lineTo(-s * 0.25, s * 0.34);
    c.closePath();
    c.fill();
    c.fillStyle = "#2a2444";
    c.fillRect(-s * 0.27, -s * 0.2, s * 0.14, s * 0.22);
    c.fillRect(s * 0.13, -s * 0.2, s * 0.14, s * 0.22);
  },
  // Lot JCG9 : un scarabée (corps turquoise cerné d'encre, ailes dorées) et une bandelette de momie (cernée d'encre : lisible sur le sable).
  scarabee: (c: CanvasRenderingContext2D, p: Particule) => {
    const s = p.s;
    c.fillStyle = p.c;
    c.strokeStyle = ENCRE;
    c.lineWidth = Math.max(1, s * 0.1);
    c.beginPath();
    c.ellipse(0, 0, s * 0.5, s * 0.36, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.strokeStyle = "#e5a812";
    c.beginPath();
    c.moveTo(0, -s * 0.34);
    c.lineTo(0, s * 0.34);
    c.stroke();
    c.strokeStyle = ENCRE;
    c.beginPath();
    for (const d of [-1, 0, 1]) {
      c.moveTo(-s * 0.2, d * s * 0.2);
      c.lineTo(-s * 0.55, d * s * 0.36);
      c.moveTo(s * 0.2, d * s * 0.2);
      c.lineTo(s * 0.55, d * s * 0.36);
    }
    c.stroke();
  },
  bande: (c: CanvasRenderingContext2D, p: Particule) => {
    c.fillStyle = p.c;
    c.strokeStyle = ENCRE;
    c.lineWidth = Math.max(1, p.s * 0.08);
    c.fillRect(-p.s * 0.8, -p.s * 0.18, p.s * 1.6, p.s * 0.36);
    c.strokeRect(-p.s * 0.8, -p.s * 0.18, p.s * 1.6, p.s * 0.36);
  },
  trait: (c: CanvasRenderingContext2D, p: Particule) => {
    c.strokeStyle = p.c;
    c.lineWidth = Math.max(1.5, p.s * 0.4);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-p.vx * 0.05, -p.vy * 0.05);
    c.stroke();
  },
};

/** La couleur d'une particule : celle du corps, ou une teinte de l'Aurore au hasard. */
const teinte = (fx: Fx, col: string): string => (col === "aurore" ? TEINTES_AURORE[(fx.r() * 4) | 0]! : col);

/** Ce qui lance une traînée : chaque image en l'air, le décollage, l'atterrissage. */
export type MomentTrainee = "air" | "decollage" | "atterrissage";
type Trainee = (fx: Fx, ev: MomentTrainee, x: number, y: number, k: number, col: string) => void;
type Effet = (fx: Fx, x: number, y: number, k: number, col: string) => void;

/** Les traînées de saut (la poussière est celle du départ : en course, le jeu a déjà la sienne). */
export const TRAINEES: Record<string, Trainee> = {
  poussiere: (fx, ev, x, y, k) => {
    if (ev === "air") return;
    for (let i = 0; i < 5; i++) fx.add({ x: x + alea(fx, -9, 9) * k, y: y - 2 * k, vx: alea(fx, -45, 45) * k, vy: alea(fx, -34, -6) * k, max: 0.38, s: alea(fx, 3, 6) * k, c: "#cfc6e6", f: "rond", a: 0.6, drag: 3 });
  },
  etincelles: (fx, ev, x, y, k, col) => {
    if (ev !== "air" || fx.r() > 0.7) return;
    fx.add({ x: x + alea(fx, -6, 6) * k, y: y + alea(fx, -4, 8) * k, vx: alea(fx, -22, 22) * k, vy: alea(fx, 8, 40) * k, max: 0.45, s: alea(fx, 2.6, 5.4) * k, c: fx.r() < 0.5 ? "#fff" : teinte(fx, col), f: "etincelle", a: 0.9 });
  },
  notes: (fx, ev, x, y, k) => {
    if (ev !== "air" || fx.r() > 0.16) return;
    fx.add({ x: x + alea(fx, -8, 4) * k, y: y + alea(fx, 0, 10) * k, vx: alea(fx, -30, -8) * k, vy: alea(fx, -34, -10) * k, max: 0.7, s: alea(fx, 4.5, 6.5) * k, c: TEINTES_AURORE[(fx.r() * 4) | 0]!, f: "note", a: 0.85 });
  },
  feuilles: (fx, ev, x, y, k) => {
    if (ev !== "air" || fx.r() > 0.3) return;
    fx.add({ x: x + alea(fx, -6, 6) * k, y: y + alea(fx, 0, 8) * k, vx: alea(fx, -26, 6) * k, vy: alea(fx, 10, 30) * k, max: 0.7, s: alea(fx, 4, 6.5) * k, c: ["#4fc36a", "#7be38f", "#b5ec3a"][(fx.r() * 3) | 0]!, f: "feuille", vr: alea(fx, -6, 6), r: alea(fx, 0, 6), a: 0.85 });
  },
  flocons: (fx, ev, x, y, k) => {
    if (ev !== "air" || fx.r() > 0.34) return;
    fx.add({ x: x + alea(fx, -8, 8) * k, y: y + alea(fx, -4, 8) * k, vx: alea(fx, -20, 6) * k, vy: alea(fx, 8, 26) * k, max: 0.75, s: alea(fx, 4, 7) * k, c: "#eaf6ff", f: "flocon", vr: alea(fx, -3, 3), a: 0.9 });
  },
  // Lot JCG9 : une pluie de petites étoiles (24 étoiles) ; un mirage de chaleur et de sable (niveau 42).
  scintille: (fx, ev, x, y, k) => {
    if (ev !== "air" || fx.r() > 0.45) return;
    fx.add({ x: x + alea(fx, -6, 6) * k, y: y + alea(fx, -2, 8) * k, vx: alea(fx, -18, 6) * k, vy: alea(fx, 6, 26) * k, max: 0.6, s: alea(fx, 3, 5.4) * k, c: fx.r() < 0.5 ? "#fff6c8" : "#ffe98a", f: "etoile", vr: alea(fx, -4, 4), a: 0.95 });
  },
  mirage: (fx, ev, x, y, k) => {
    if (ev === "air" && fx.r() > 0.5) return;
    const n = ev === "air" ? 1 : 4;
    for (let i = 0; i < n; i++) fx.add({ x: x + alea(fx, -8, 6) * k, y: y + alea(fx, -2, 8) * k, vx: alea(fx, -34, -10) * k, vy: alea(fx, -10, 6) * k, drag: 1.4, max: 0.6, s: alea(fx, 5, 8) * k, c: i % 2 ? "#ffcf8a" : "#e8a85e", f: i % 2 ? "nuage" : "carre", a: 0.5 });
  },
  prisme: (fx, ev, x, y, k) => {
    if (ev !== "air") return;
    fx.i++;
    fx.add({ x, y: y + 2 * k, max: 0.34, s: 8 * k, c: TEINTES_AURORE[Math.floor(fx.i / 2) % 4]!, f: "rond", a: 0.7 });
  },
};

/** Les effets de mort. */
export const MORTS: Record<string, Effet> = {
  pixels: (fx, x, y, k, col) => {
    for (let i = 0; i < 12; i++) {
      const a = alea(fx, 0, TAU);
      const v = alea(fx, 60, 150) * k;
      fx.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * k, ay: 320 * k, max: 0.55, s: alea(fx, 3, 6.5) * k, c: teinte(fx, col), f: "carre" });
    }
  },
  nuage: (fx, x, y, k) => {
    for (let i = 0; i < 8; i++) fx.add({ x: x + alea(fx, -6, 6) * k, y: y + alea(fx, -5, 5) * k, vx: alea(fx, -55, 55) * k, vy: alea(fx, -55, 5) * k, drag: 2, max: 0.6, s: alea(fx, 6, 10) * k, c: "#e9e4f2", f: "nuage", a: 0.85 });
  },
  bulles: (fx, x, y, k) => {
    for (let i = 0; i < 11; i++) fx.add({ x: x + alea(fx, -9, 9) * k, y: y + alea(fx, -7, 7) * k, vx: alea(fx, -26, 26) * k, vy: -alea(fx, 30, 75) * k, max: alea(fx, 0.6, 0.95), s: alea(fx, 5, 11) * k, c: "#bfefff", f: "bulle" });
  },
  etoiles: (fx, x, y, k, col) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + alea(fx, -0.2, 0.2);
      const v = alea(fx, 80, 140) * k;
      fx.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.2, max: 0.7, s: alea(fx, 5, 8) * k, c: teinte(fx, col), f: "etoile", vr: alea(fx, -5, 5) });
    }
  },
  fantome: (fx, x, y, k) => {
    fx.add({ x, y, vy: -46 * k, drag: 0.4, max: 1, s: 22 * k, c: "#ffffff", f: "fantome", a: 0.9 });
  },
  // Lot JCG9 : une comète qui file vers le haut avec sa queue (96 étoiles) ; la momie se défait en bandelettes (niveau 47).
  comete: (fx, x, y, k) => {
    fx.add({ x, y, vy: -150 * k, drag: 0.6, max: 0.8, s: 9 * k, c: "#fff6c8", f: "etoile", vr: 4 });
    for (let i = 0; i < 12; i++) fx.add({ x: x + alea(fx, -4, 4) * k, y: y + i * 3 * k, vy: -alea(fx, 60, 120) * k, drag: 1.2, t: -i * 0.012, max: 0.55, s: alea(fx, 3, 5.5) * k, c: i % 2 ? "#8ff1ff" : "#c3a0ff", f: "rond", a: 0.85 });
  },
  momie: (fx, x, y, k) => {
    for (let i = 0; i < 9; i++) fx.add({ x: x + alea(fx, -5, 5) * k, y: y + alea(fx, -5, 5) * k, vx: alea(fx, -70, 70) * k, vy: -alea(fx, 30, 110) * k, ay: 260 * k, max: 0.85, s: alea(fx, 8, 13) * k, c: i % 3 ? "#efe3c0" : "#d9c796", f: "bande", vr: alea(fx, -6, 6), r: alea(fx, 0, 6) });
  },
};

/** Les effets d'arrivée. */
export const ARRIVEES: Record<string, Effet> = {
  eclat: (fx, x, y, k, col) => {
    fx.add({ x, y, s: 70 * k, max: 0.55, c: teinte(fx, col), f: "anneau" });
    for (let i = 0; i < 9; i++) {
      const a = alea(fx, 0, TAU);
      const v = alea(fx, 60, 130) * k;
      fx.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, max: 0.5, s: alea(fx, 3, 6) * k, c: "#fff", f: "etincelle" });
    }
  },
  confettis: (fx, x, y, k) => {
    for (let i = 0; i < 48; i++) fx.add({ x: x + alea(fx, -10, 10) * k, y, vx: alea(fx, -130, 130) * k, vy: -alea(fx, 120, 280) * k, ay: 430 * k, drag: 0.7, max: alea(fx, 1, 1.5), s: alea(fx, 4.5, 8) * k, c: PASTEL[(fx.r() * 7) | 0]!, f: "confetti", vr: alea(fx, -8, 8), r: alea(fx, 0, 6) });
  },
  anneaux: (fx, x, y, k, col) => {
    for (let i = 0; i < 3; i++) fx.add({ x, y, s: (70 + i * 26) * k, t: -i * 0.17, max: 0.7, c: i === 1 ? "#fff" : teinte(fx, col === "#ffd23f" ? "#55bfff" : col), f: "anneau" });
  },
  fleurs: (fx, x, y, k) => {
    for (let i = 0; i < 14; i++) fx.add({ x: x + alea(fx, -8, 8) * k, y, vx: alea(fx, -85, 85) * k, vy: -alea(fx, 70, 160) * k, ay: 210 * k, max: alea(fx, 1, 1.4), s: alea(fx, 8, 12) * k, c: ["#ff8ec8", "#f1ece0", "#c3a0ff"][(fx.r() * 3) | 0]!, f: "fleur", vr: alea(fx, -3, 3) });
  },
  // Lot JCG9 : une constellation d'étoiles qui montent en arc (72 étoiles) ; des scarabées qui s'échappent au ras du sol (niveau 45).
  constellation: (fx, x, y, k) => {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.08 + (i * 0.84) / 6);
      const v = alea(fx, 70, 105) * k;
      fx.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.4, max: 1, s: alea(fx, 5, 8.5) * k, c: i % 2 ? "#fff6c8" : "#8ff1ff", f: "etoile", vr: alea(fx, -2, 2), t: -i * 0.04 });
    }
    fx.add({ x, y, s: 64 * k, max: 0.6, c: "#c3a0ff", f: "anneau" });
  },
  scarabees: (fx, x, y, k) => {
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? 1 : -1;
      fx.add({ x: x + d * alea(fx, 0, 6) * k, y: y + 10 * k + alea(fx, -3, 3) * k, vx: d * alea(fx, 40, 95) * k, vy: -alea(fx, 0, 14) * k, ay: 0, max: alea(fx, 0.9, 1.3), s: alea(fx, 8, 11) * k, c: i % 3 ? "#2fa7a0" : "#3fd0c8", f: "scarabee", r: d > 0 ? 0 : Math.PI, t: -i * 0.03 });
    }
  },
  feux: (fx, x, y, k) => {
    [-70, 0, 70].forEach((dx, j) =>
      fx.add({
        x: x + dx * k * 0.5,
        y,
        vx: dx * k * 0.35,
        vy: -alea(fx, 230, 290) * k,
        ay: 300 * k,
        t: -j * 0.18,
        max: 0.5,
        s: 3 * k,
        c: "#fff",
        f: "trait",
        fin: (f, p) => {
          const col = PASTEL[(f.r() * 6) | 0]!;
          for (let i = 0; i < 18; i++) {
            const a = (i * TAU) / 18;
            const v = alea(f, 70, 125) * k;
            f.add({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.6, ay: 120 * k, max: 0.85, s: 3 * k, c: col, f: "trait" });
          }
        },
      }),
    );
  },
};

/** La couleur des effets d'un corps : `aurore` pour l'Aurore (ses particules tirent une de ses teintes), sinon `#rrggbb`. */
export type CouleurEffet = string;

/** Fige un effet dans une vignette (96 × 72) : la traînée sur un arc, la mort, l'arrivée (comme la maquette, `figerEffet`). */
export function figerEffet(c: CanvasRenderingContext2D, cat: "trainee" | "mort" | "arrivee", id: string, jumpy: (x: number, y: number, s: number) => void): void {
  const fx = new Fx(hashTexte(id));
  const k = id === "anneaux" ? 0.62 : id === "feux" ? 0.45 : 1.15;
  const jaune = "#ffd23f";
  if (cat === "trainee") {
    const f = TRAINEES[id] ?? TRAINEES.poussiere!;
    f(fx, "decollage", 14, 60, k, jaune);
    let x = 14;
    let y = 60;
    for (let i = 0; i < 40; i++) {
      const u = i / 39;
      x = 14 + u * 62;
      y = 60 - 4 * 30 * u * (1 - u);
      f(fx, "air", x - 4, y - 7, k, jaune);
      fx.step(1 / 60);
    }
    f(fx, "atterrissage", x, 60, k, jaune);
    fx.step(1 / 60);
    fx.draw(c);
    jumpy(x, y, 1);
  } else if (cat === "mort") {
    (MORTS[id] ?? MORTS.pixels!)(fx, 48, 36, k, jaune);
    for (let i = 0; i < 14; i++) fx.step(1 / 60);
    fx.draw(c);
  } else {
    (ARRIVEES[id] ?? ARRIVEES.eclat!)(fx, 48, id === "feux" ? 64 : id === "scarabees" ? 42 : 52, k, jaune);
    for (let i = 0; i < (id === "feux" ? 40 : 28); i++) fx.step(1 / 60);
    fx.draw(c);
    jumpy(48, 66, 0.8);
  }
}
