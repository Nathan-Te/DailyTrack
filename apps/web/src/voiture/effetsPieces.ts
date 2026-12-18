// Lot TCG11d — **les effets des pièces qui jouent dans les réserves de particules du jeu** (`fx.ts` : la fumée et les éclats) : la fumée de pneus colorée (au dérapage, au départ, et au Garage par le bouton
// « Drift »), et l'effet d'arrivée (confettis aux couleurs de la voiture, feu d'artifice, éclair). Rendu seul, **chargé à la demande** (`import()` depuis `main.ts`, seulement quand le parcours est actif :
// rien au premier chargement) : il n'ajoute aucun appel de rendu (les mêmes deux `Points` que le reste), respecte les niveaux de qualité (`QUALITY_RATE`, copié ici) et ne touche jamais à la simulation. Tout part
// de la pose de la voiture ; un `Effects` qui n'a pas ses particules allumées (`particlesOn` faux) ne reçoit rien.
import type { Effects } from "../fx";
import { FUMEES } from "./piecesAspect";

/** Où est la voiture : sa position et son cap (0 vers +z, positif vers la gauche), comme `FxFrame`. */
export interface PoseEffet {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** Les mêmes taux que `QUALITY_RATE` de `fx.ts` (copiés : un import ferait sortir `fx.ts` du premier chargement en un morceau partagé de plus ; `test/piecesEffets.test.ts` les compare). */
export const TAUX_QUALITE = [0.25, 0.6, 1] as const;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const rgb = (hex: number): [number, number, number] => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
/** Une teinte (0 à 1) en couleur vive, comme les sorties arc-en-ciel du Garage. */
function hsl(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

/** La teinte de la fumée de pneus d'une pièce (`classique` : aucune, la fumée grise) ; `t` : le temps (l'arc-en-ciel tourne). */
export function teinteFumee(id: string, t: number): [number, number, number] | null {
  if (id === "arc") return hsl((t * 0.35) % 1, 0.95, 0.6);
  const c = FUMEES[id];
  return c === undefined ? null : rgb(c);
}

/** Pose la teinte de la fumée de pneus sur les effets (une fois par image : l'arc-en-ciel tourne). `null` : la fumée grise. */
export function majFumee(effects: Effects, id: string | null, t: number): void {
  effects.smokeTint = id ? teinteFumee(id, t) : null;
}

// --- Départ et Garage : la fumée des roues arrière ---------------------------------------------------------------------------------------------
/** Combien de temps (s) la fumée du départ dure : un patinage de la ligne au premier élan. */
export const DUREE_DEPART = 1.3;
let departRestant = 0;
let resteDepart = 0;

/** Les roues arrière vues de dessus : `back` derrière l'essieu, ± `side` de chaque côté (mètres). */
function roues(p: PoseEffet): [number, number][] {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return [-0.82, 0.82].map((side) => [p.x + s * -1.45 + c * side, p.z + c * -1.45 - s * side] as [number, number]);
}

/** Des bouffées de fumée aux roues arrière (la teinte des effets, ou grise) ; `n` : combien, `recul` : la vitesse avec laquelle elles partent vers l'arrière. */
function bouffees(effects: Effects, p: PoseEffet, n: number, recul: number): void {
  const t = effects.smokeTint;
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  const r = roues(p);
  for (let k = 0; k < n; k++) {
    const [wx, wz] = r[k % 2]!;
    effects.emitted.smoke++;
    effects.smoke.spawn(wx, p.y + 0.2, wz, rnd(-0.7, 0.7) - s * recul, rnd(0.5, 1.5), rnd(-0.7, 0.7) - c * recul, rnd(0.8, 1.35), 0.85, 2.4, t ? t[0] : 0.85, t ? t[1] : 0.85, t ? t[2] : 0.88, t ? 0.66 : 0.45, 0, 0.8);
  }
}

/** Le feu passe au vert : la fumée du départ (colorée comme les pneus) pendant `DUREE_DEPART` secondes, si les particules sont permises. */
export function departFumee(effects: Effects): void {
  if (effects.particlesOn) departRestant = DUREE_DEPART;
}

/** À chaque image de course : la fumée du départ (si elle dure encore). `dt` : le temps de la course (0 en pause). */
export function majDepart(effects: Effects, p: PoseEffet, dt: number): void {
  if (departRestant <= 0 || dt <= 0 || !effects.particlesOn) return;
  departRestant -= dt;
  resteDepart += dt * 90 * TAUX_QUALITE[effects.quality] * Math.min(1, departRestant / 0.4);
  const n = Math.floor(resteDepart);
  resteDepart -= n;
  if (n > 0) bouffees(effects, p, n, 3.5);
}

/** Au Garage, le bouton « Drift » : la fumée des roues arrière d'une voiture qui dérape, à l'arrêt, avec la teinte choisie. `dt` : le temps réel de l'image. */
let resteApercu = 0;
export function apercuDerapage(effects: Effects, p: PoseEffet, dt: number): void {
  if (!effects.particlesOn || dt <= 0) return;
  resteApercu += dt * 110 * TAUX_QUALITE[effects.quality];
  const n = Math.floor(resteApercu);
  resteApercu -= n;
  if (n > 0) bouffees(effects, p, n, 5.5);
}

// --- L'arrivée : confettis, feu d'artifice, éclair --------------------------------------------------------------------------------------------
interface Tir {
  /** Dans combien de secondes. */
  dans: number;
  tir: () => void;
}
let file: Tir[] = [];

/** Les couleurs d'un confetti « aux couleurs de la voiture » : la teinte de la carrosserie en clair et en foncé, son complémentaire et du blanc. */
function nuancier(couleur: number): [number, number, number][] {
  const [r, g, b] = rgb(couleur);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  if (max !== min) {
    const d = max - min;
    h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  }
  return [[r, g, b], hsl(h, 1, 0.62), hsl(h, 0.9, 0.42), hsl((h + 0.5) % 1, 0.9, 0.58), [1, 1, 1], hsl((h + 0.08) % 1, 1, 0.7)];
}

function confettisVoiture(effects: Effects, p: PoseEffet, couleur: number, vx: number, vz: number): void {
  const nu = nuancier(couleur);
  const n = Math.round(160 * TAUX_QUALITE[effects.quality]) + 24;
  for (let i = 0; i < n; i++) {
    const [r, g, b] = nu[i % nu.length]!;
    const a = Math.random() * Math.PI * 2;
    effects.emitted.confetti++;
    if (i % 3 === 0) {
      const v = rnd(1, 4);
      effects.smoke.spawn(p.x + Math.cos(a) * 0.6, p.y + 1 + rnd(0, 1), p.z + Math.sin(a) * 0.6, vx + Math.cos(a) * v, rnd(5, 11), vz + Math.sin(a) * v, rnd(2.6, 3.6), 0.4, 0, r, g, b, 1, 4, 0.5);
    } else {
      const d = rnd(0, 5);
      effects.smoke.spawn(p.x + Math.cos(a) * d, p.y + rnd(5, 9), p.z + Math.sin(a) * d, rnd(-1.5, 1.5), rnd(-2, 1), rnd(-1.5, 1.5), rnd(2.2, 3.2), 0.4, 0, r, g, b, 1, 4, 0.5);
    }
  }
}

/** Un bouquet : une sphère d'étincelles qui retombe, dans le ciel au-dessus de `(x, y, z)`. */
function bouquet(effects: Effects, x: number, y: number, z: number, teinte: number): void {
  const n = Math.round(46 * TAUX_QUALITE[effects.quality]) + 10;
  const v0 = rnd(8, 12);
  for (let i = 0; i < n; i++) {
    // Une direction au hasard sur la sphère.
    const u = rnd(-1, 1);
    const a = rnd(0, Math.PI * 2);
    const s = Math.sqrt(1 - u * u);
    const v = v0 * rnd(0.75, 1);
    const [r, g, b] = hsl((teinte + rnd(-0.04, 0.04) + 1) % 1, 1, rnd(0.68, 0.9));
    effects.emitted.flash++;
    effects.glow.spawn(x, y, z, Math.cos(a) * s * v, u * v, Math.sin(a) * s * v, rnd(1.5, 2.1), rnd(1.2, 1.8), -0.1, r, g, b, 1, 5, 1.1);
  }
  // Le cœur du bouquet : un éclat blanc.
  effects.glow.spawn(x, y, z, 0, 0, 0, 0.35, 7, 3, 1, 1, 1, 0.9, 0, 0);
}

function feuDArtifice(effects: Effects, p: PoseEffet): void {
  for (let k = 0; k < 6; k++) {
    const teinte = Math.random();
    // Devant la voiture (là où regarde la caméra), au-dessus de la route : les bouquets se voient depuis la ligne.
    const lat = rnd(-12, 12);
    const av = rnd(16, 30);
    const x = p.x + Math.sin(p.yaw) * av + Math.cos(p.yaw) * lat;
    const z = p.z + Math.cos(p.yaw) * av - Math.sin(p.yaw) * lat;
    const y = p.y + rnd(9, 16);
    file.push({ dans: k * 0.22 + rnd(0, 0.1), tir: () => bouquet(effects, x, y, z, teinte) });
  }
}

/** Un éclair : un tracé en zigzag du ciel à la voiture, un éclat blanc au point d'impact, trois coups rapprochés. */
function eclair(effects: Effects, p: PoseEffet): void {
  const coup = () => {
    const segments = 14;
    const haut = 34;
    let x = p.x + rnd(-6, 6);
    let z = p.z + rnd(-6, 6);
    const dx = (p.x - x) / segments;
    const dz = (p.z - z) / segments;
    const n = Math.max(2, Math.round(3 * TAUX_QUALITE[effects.quality]) + 1);
    for (let i = 0; i <= segments; i++) {
      const y = p.y + 1 + haut * (1 - i / segments);
      for (let k = 0; k < n; k++) {
        effects.emitted.flash++;
        effects.glow.spawn(x + rnd(-0.15, 0.15), y + rnd(-0.6, 0.6), z + rnd(-0.15, 0.15), 0, 0, 0, rnd(0.22, 0.4), rnd(0.55, 0.9), -0.4, 0.62, 0.78, 1, 1, 0, 0);
      }
      x += dx + rnd(-1.8, 1.8);
      z += dz + rnd(-1.8, 1.8);
    }
    // L'impact : un éclat large et des étincelles à ras du sol.
    effects.glow.spawn(p.x, p.y + 0.6, p.z, 0, 0, 0, 0.3, 6, 2, 0.85, 0.92, 1, 0.9, 0, 0);
    for (let k = 0; k < Math.round(24 * TAUX_QUALITE[effects.quality]) + 6; k++) {
      const a = rnd(0, Math.PI * 2);
      const v = rnd(3, 9);
      effects.glow.spawn(p.x, p.y + 0.4, p.z, Math.cos(a) * v, rnd(1, 6), Math.sin(a) * v, rnd(0.4, 0.8), 0.28, -0.2, 0.7, 0.85, 1, 1, 9, 0.6);
    }
  };
  file.push({ dans: 0, tir: coup }, { dans: 0.16, tir: coup }, { dans: 0.4, tir: coup });
}

/**
 * Joue l'effet d'arrivée `id` (`classique` : rien de plus, le jeu garde ses confettis et ses fumigènes) à la pose de la voiture ; `couleur` : la teinte de la carrosserie (confettis) ; `vx`, `vz` : sa vitesse.
 * Rien si les particules sont coupées (réglage « Particules »).
 */
export function arrivee(effects: Effects, id: string, p: PoseEffet & { vx?: number; vz?: number }, couleur: number, k = 0): void {
  if (!effects.particlesOn) return;
  const vx = (p.vx ?? 0) * k;
  const vz = (p.vz ?? 0) * k;
  if (id === "confettis") confettisVoiture(effects, p, couleur, vx, vz);
  else if (id === "feu") feuDArtifice(effects, p);
  else if (id === "eclair") eclair(effects, p);
}

/** À chaque image : les tirs en attente de l'effet d'arrivée (le feu d'artifice et l'éclair se jouent sur une seconde). `dt` : le temps réel de l'image. */
export function majArrivee(dt: number): void {
  if (!file.length) return;
  const a: Tir[] = [];
  for (const t of file) {
    t.dans -= dt;
    if (t.dans <= 0) t.tir();
    else a.push(t);
  }
  file = a;
}

/** Remet l'effet à zéro (nouvelle course, Garage fermé) : plus de tirs en attente, plus de fumée de départ. */
export function reinitialiser(): void {
  file = [];
  departRestant = 0;
  resteDepart = 0;
  resteApercu = 0;
}

/** À chaque image de course ou de Garage (une seule fois, le reste de `main.ts` n'en sait rien) : la teinte de la fumée, la fumée du départ, le bouton « Drift », les effets d'arrivée en cours. */
export function chaqueImage(effects: Effects, fumee: string | null, maintenant: number, pose: PoseEffet, dt: number, dtReel: number, garage: boolean, drift: boolean): void {
  majFumee(effects, fumee, maintenant);
  majDepart(effects, pose, dt);
  if (garage && drift) apercuDerapage(effects, pose, dtReel);
  majArrivee(garage ? dtReel : dt);
}
