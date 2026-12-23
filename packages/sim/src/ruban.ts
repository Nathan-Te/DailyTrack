import { DT } from "./constants";
import { AXIS_MAX, AXLE_FRONT, AXLE_REAR, DEFAULT_CAR_PARAMS, SUBSTEPS, steerLimit, tireCurve, type CarInput, type CarParams } from "./car";
import { HALF_PI, PI, TWO_PI, clamp, cos, sin } from "./math";
import { dirX, dirZ, type Dir } from "./track";

// Lots TM3 et TM4 — **le ruban** : le second modèle de roulage, pour la route qui bascule (le mur, lot TM4) ou qui boucle (le looping, essai du lot TM3, `?scenario=looping`). Un fichier hors de `index.ts`
// et chargé à la demande : `murs.ts` le branche sur la course d'un circuit qui a des murs, aucun autre circuit ne l'importe. Rien de ce fichier ne change `stepCar`.
//
// Pourquoi un modèle à part : le monde du jeu est un champ de hauteurs (`world.sample(x, z)` → une hauteur) et la voiture un cap autour de la verticale plus un tangage et un
// roulis en pentes. Un looping a deux surfaces au même (x, z) et une voiture à l'envers : ni l'un ni l'autre ne peut le dire. Ici la route est un **ruban** décrit par une table
// (le repère T avance, L gauche, N haut, tous les `PAS` mètres), et la voiture, tant qu'elle est dessus, a pour état l'abscisse `s`, l'écart en travers `w`, le cap `psi` sur le
// ruban et la vitesse `v` (le modèle de la boucle du lot 58b, généralisé : ce lot n'invente pas, il compare). Dès qu'elle décroche, elle vole en trois dimensions (position,
// vitesse) jusqu'à retrouver le ruban, ou le vide. Déterministe : + − × ÷ et √ seulement, `sin`/`cos` de math.ts, `atan2` ci-dessous ; des entiers (commandes) à l'entrée.

/** Pas de la table (m). */
export const PAS = 0.5;
/** Largeur de la route (m) par défaut (l'essai des loopings) : un ruban de circuit prend celle de ses blocs (`Ruban.largeur`). */
export const LARGEUR = 20;
/** Marge (m) au bord : au-delà de `largeur / 2 − BORD`, une roue est dans le vide. */
const BORD = 0.9;
/** Le rebond sur un parapet (`buterAuParapet`) : la part de vitesse perdue et le cap rendu vers l'axe. */
const REBORD_PERTE = 0.35;
const CHOC = 3;
/** Largeur (m) de la bande, au pied du parapet du bas, où il porte encore la voiture (assez large pour qu'elle n'en sorte pas à chaque secousse). */
const APPUI_PARAPET = 3;
/** En dessous de cette vitesse (m/s), contre le parapet du bas, la voiture est remise dans l'axe. */
const CALE = 8;
const REBORD_RESSORT = 0.3;
/** Empattement (m), comme car.ts. */
const EMPATTEMENT = 2.6;

/**
 * Réglages du ruban. `appui` : appui aérodynamique (m⁻¹), l'accélération qui plaque la voiture sur les pièces « collantes » (looping, mur) vaut `appui × v²` ; il est la raison
 * d'une **vitesse minimale** sur un mur (la pesanteur y est tout entière dans le plan : seul l'appui fait la force normale). `adherence` : la force latérale des pneus ne dépasse
 * jamais `adherence × force normale` (comme la boucle du lot 58b).
 */
export interface ParamsRuban {
  appui: number;
  adherence: number;
  /**
   * Lot TM4 — **le modèle dynamique** (les murs) : vrai, la voiture au sol roule comme sur la route et sur les parois du jeu (`substepShell`, car.ts) : mêmes pneus (angles de glissement,
   * `tireCurve`), même dérapage, mêmes moteur et freins ; la pesanteur dans le plan du ruban s'efface avec la vitesse (la voiture « colle »). Faux (le défaut, l'essai des loopings) : le
   * modèle bicyclette sans glisse du lot TM3.
   */
  dyn?: boolean;
  /** Modèle dynamique : vitesses (m/s) entre lesquelles la voiture se colle au ruban (0 en dessous : la pesanteur la fait glisser vers le bas, 1 au-dessus : elle roule comme à plat). */
  collageBas?: number;
  collageHaut?: number;
  /** Modèle dynamique : l'inertie de lacet de la route (`YAW_INERTIA`) × ce facteur (défaut 1) : plus grand, la voiture tourne plus lourdement. */
  lourdeur?: number;
}
export const PARAMS_RUBAN: Readonly<ParamsRuban> = Object.freeze({ appui: 0.025, adherence: 1.6 });
/** Lot TM4 : les réglages des murs — le modèle dynamique, collé dès ≈ 22 m/s (la voiture glisse et retombe en dessous). */
export const PARAMS_MUR: Readonly<ParamsRuban> = Object.freeze({ appui: 0.025, adherence: 1.6, dyn: true, collageBas: 19, collageHaut: 23, lourdeur: 1.15 });

/** Pesanteur du jeu (m/s²) : 24,6, soit 2,5 g — c'est elle qui fixe la vitesse minimale d'un looping (√(5 g R) sans appui). */
export const PESANTEUR = DEFAULT_CAR_PARAMS.gravity;

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Maths : atan2 déterministe (réduction d'argument + série), racine par `Math.sqrt` (exacte en IEEE 754).

/** Arc tangente de x, x ∈ ℝ, erreur < 1e-12 : deux demi-angles ramènent |x| sous 0,2, puis la série de Taylor. */
function atan(x: number): number {
  const neg = x < 0;
  let a = neg ? -x : x;
  let k = 1;
  if (a > 1) {
    a = 1 / a;
    k = -1;
  }
  a = a / (1 + Math.sqrt(1 + a * a));
  a = a / (1 + Math.sqrt(1 + a * a));
  const a2 = a * a;
  let r = 1 / 17;
  r = -1 / 15 + a2 * r;
  r = 1 / 13 + a2 * r;
  r = -1 / 11 + a2 * r;
  r = 1 / 9 + a2 * r;
  r = -1 / 7 + a2 * r;
  r = 1 / 5 + a2 * r;
  r = -1 / 3 + a2 * r;
  r = 1 + a2 * r;
  let t = 4 * a * r;
  if (k < 0) t = HALF_PI - t;
  return neg ? -t : t;
}

/** Angle du vecteur (x, y) autour de 0 (0 = vers +x), dans ]−π, π]. */
export function atan2(y: number, x: number): number {
  if (x > 0) return atan(y / x);
  if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
  return y > 0 ? HALF_PI : y < 0 ? -HALF_PI : 0;
}

const angle = (a: number) => (a > PI ? a - TWO_PI : a <= -PI ? a + TWO_PI : a);
const lisse = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Les pièces et la table.

/** Une pièce du circuit d'essai. Une pièce n'est qu'un profil de courbures (`kn` : vers le haut, `kg` : vers la gauche, `tau` : vrille autour de l'avance). */
export type Piece =
  | { t: "droit"; l: number; plaque?: boolean; decal?: number }
  /** Looping : rayon (m), décalage en travers de la sortie (m, à gauche) pour que les deux branches ne se croisent pas. */
  | { t: "looping"; rayon: number; decalage: number }
  /** Mur : la route bascule de `angle` rad en `montee` m, y reste `tenue` m, revient en `descente` m. */
  | { t: "mur"; montee: number; tenue: number; descente: number; angle: number }
  | { t: "virage"; l: number; angle: number }
  /**
   * Lot TM4 — la pièce d'un mur du circuit : `l` m d'axe, `virage` rad de virage (signé, positif à gauche ; 0 : une droite), le roulis `roulis` rad (signé, positif : le côté droit monte) atteint
   * après `montee` m et gardé jusqu'à `descente` m de la fin. Dans un virage la courbure se partage entre la route (`kg`) et la normale (`kn`) selon le roulis : le chemin reste horizontal.
   */
  | { t: "murBloc"; l: number; virage: number; roulis: number; montee: number; descente: number };

/** Un repère annoncé au joueur (panneau, point de contrôle, arrivée) ; `vmin` : la vitesse qu'il faut (m/s), 0 si aucune. */
export interface Repere {
  nom: "looping" | "mur" | "point" | "arrivee";
  s: number;
  /** Fin de la partie qu'il annonce (looping, mur). */
  fin: number;
  vmin: number;
}

/** Le ruban : une table de `n + 1` points tous les `PAS` m (position C, avance T, gauche L, haut N), la part collante de chaque point, les plaques. */
export interface Ruban {
  /** Largeur de la route (m). */
  largeur: number;
  longueur: number;
  n: number;
  /** x, y, z, Tx, Ty, Tz, Lx, Ly, Lz, Nx, Ny, Nz, par point. */
  d: Float64Array;
  /** Courbure vers le haut, vers la gauche et vrille, par point (de quoi calculer l'appui et le pilote). */
  kn: Float64Array;
  kg: Float64Array;
  tau: Float64Array;
  /** Part collante (appui aérodynamique) de chaque point, 0 à 1. */
  colle: Float64Array;
  /** Plaques d'accélération : [début, fin] en s. */
  plaques: [number, number][];
  reperes: Repere[];
  /** Index spatial des points (cases de `CASE` m) pour retrouver le ruban en vol. */
  grille: Map<number, number[]>;
  /** Le sol lointain : au-dessous, la voiture est perdue. */
  videY: number;
}

const P = 12;
const CASE = 12;
/** Pas (m) de l'intégration de la géométrie, plus fin que la table. */
const PAS_GEO = 0.125;

interface Profil {
  l: number;
  kn: (u: number) => number;
  kg: (u: number) => number;
  tau: (u: number) => number;
  colle: boolean;
  plaque: boolean;
  /** Décalage latéral (m, à gauche) que la pièce ajoute à tout ce qui la suit : une courbe lisse de 0 à `decal` sur la pièce. */
  decal: number;
}

const zero = () => 0;

/** Rampe de courbure : linéaire sur `r` m, palier, linéaire : l'intégrale vaut `k × (l − r)`. */
const trapeze = (k: number, l: number, r: number) => (u: number) => k * (u < r ? lisse(u / r) : u > l - r ? lisse((l - u) / r) : 1);

/** Toute longueur est un multiple de `PAS` : les points de la table tombent exactement sur les bords des pièces. */
const multiple = (l: number) => Math.max(PAS, Math.round(l / PAS) * PAS);

function profil(p: Piece): Profil {
  switch (p.t) {
    case "droit":
      return { l: multiple(p.l), kn: zero, kg: zero, tau: zero, colle: false, plaque: !!p.plaque, decal: p.decal ?? 0 };
    case "virage": {
      const l = multiple(p.l);
      return { l, kn: zero, kg: () => p.angle / l, tau: zero, colle: false, plaque: false, decal: 0 };
    }
    case "murBloc": {
      // La longueur est un multiple de `PAS` ; la courbure s'ajuste pour que le cap tourne exactement de `virage` (l'écart de position à l'arc de la grille reste sous 25 cm).
      const l = multiple(p.l);
      const k = p.virage / l;
      const montee = Math.max(PAS, p.montee);
      const descente = Math.max(PAS, p.descente);
      const roulis = (u: number) => p.roulis * (u < montee ? lisse(u / montee) : u > l - descente ? lisse((l - u) / descente) : 1);
      const tau = (u: number) => (roulis(u + 0.05) - roulis(u - 0.05)) / 0.1;
      return { l, kn: (u) => k * sin(roulis(u)), kg: (u) => k * cos(roulis(u)), tau, colle: true, plaque: false, decal: 0 };
    }
    case "looping": {
      // Courbure verticale en trapèze (la rampe lissée de 2 R évite le coup de volant et l'à-coup d'entrée : retour de Nathan sur la caméra) dont l'intégrale vaut exactement 2π ; la boucle est plane, puis décalée en travers
      // par une courbe lisse (`decal`) : la sortie est d'une largeur plus loin, les deux branches ne se croisent jamais.
      const rampe = multiple(p.rayon * 2);
      const l = multiple(TWO_PI * p.rayon + rampe);
      // une rampe lissée (smoothstep) vaut, comme une rampe droite, la moitié de sa longueur de palier : l'intégrale reste k × (l − rampe) = 2π
      const k = TWO_PI / (l - rampe);
      return { l, kn: trapeze(k, l, rampe), kg: zero, tau: zero, colle: true, plaque: false, decal: p.decalage };
    }
    case "mur": {
      const montee = multiple(p.montee);
      const tenue = multiple(p.tenue);
      const descente = multiple(p.descente);
      const l = montee + tenue + descente;
      const roulis = (u: number) => p.angle * (u < montee ? lisse(u / montee) : u < montee + tenue ? 1 : 1 - lisse((u - montee - tenue) / descente));
      // vrille = dérivée du roulis (différence centrée)
      return { l, kn: zero, kg: zero, tau: (u) => (roulis(u + 0.05) - roulis(u - 0.05)) / 0.1, colle: true, plaque: false, decal: 0 };
    }
  }
}

interface Etat {
  c: [number, number, number];
  t: [number, number, number];
  l: [number, number, number];
  n: [number, number, number];
}

function orthonormer(e: Etat): void {
  const nt = Math.sqrt(e.t[0] * e.t[0] + e.t[1] * e.t[1] + e.t[2] * e.t[2]);
  for (let i = 0; i < 3; i++) e.t[i] = e.t[i]! / nt;
  const dl = e.l[0] * e.t[0] + e.l[1] * e.t[1] + e.l[2] * e.t[2];
  for (let i = 0; i < 3; i++) e.l[i] = e.l[i]! - dl * e.t[i]!;
  const nl = Math.sqrt(e.l[0] * e.l[0] + e.l[1] * e.l[1] + e.l[2] * e.l[2]);
  for (let i = 0; i < 3; i++) e.l[i] = e.l[i]! / nl;
  // N = T × L (T avance, L gauche : repère direct, comme la voiture : avance z, gauche x, haut y)
  e.n[0] = e.t[1] * e.l[2] - e.t[2] * e.l[1];
  e.n[1] = e.t[2] * e.l[0] - e.t[0] * e.l[2];
  e.n[2] = e.t[0] * e.l[1] - e.t[1] * e.l[0];
}

/** Intègre les profils d'une suite de pièces ; renvoie un point tous les `PAS` m, la courbure et la vrille (vues au même point). */
function integrer(profils: Profil[], echelle: number[]): { pts: Float64Array; kn: number[]; kg: number[]; tau: number[]; colle: number[]; debuts: number[]; longueur: number } {
  const e: Etat = { c: [0, 0, 0], t: [0, 0, 1], l: [1, 0, 0], n: [0, 1, 0] };
  const pts: number[] = [];
  const kn: number[] = [];
  const kg: number[] = [];
  const tau: number[] = [];
  const colle: number[] = [];
  const debuts: number[] = [];
  let pas = 0; // sous-pas d'intégration faits
  const par = Math.round(PAS / PAS_GEO);
  // Décalages latéraux accumulés (le long de la gauche d'entrée de la pièce qui les porte) : une translation rigide de tout ce qui suit.
  let tx0 = 0;
  let ty0 = 0;
  let tz0 = 0;
  let l0: [number, number, number] = [1, 0, 0];
  let f = 0;
  let df = 0;
  const pousser = (a: number, b: number, c: number, cl: number) => {
    let tx = e.t[0];
    let ty = e.t[1];
    let tz = e.t[2];
    let nx = e.n[0];
    let ny = e.n[1];
    let nz = e.n[2];
    if (df !== 0) {
      tx += df * l0[0];
      ty += df * l0[1];
      tz += df * l0[2];
      const nt = Math.sqrt(tx * tx + ty * ty + tz * tz);
      tx /= nt;
      ty /= nt;
      tz /= nt;
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx;
      ny -= d * ty;
      nz -= d * tz;
      const nn = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= nn;
      ny /= nn;
      nz /= nn;
    }
    // gauche = N × T
    const lx = ny * tz - nz * ty;
    const ly = nz * tx - nx * tz;
    const lz = nx * ty - ny * tx;
    pts.push(e.c[0] + tx0 + f * l0[0], e.c[1] + ty0 + f * l0[1], e.c[2] + tz0 + f * l0[2], tx, ty, tz, lx, ly, lz, nx, ny, nz);
    kn.push(a);
    kg.push(b);
    tau.push(c);
    colle.push(cl);
  };
  for (let k = 0; k < profils.length; k++) {
    const pr = profils[k]!;
    debuts.push(pas * PAS_GEO);
    const nb = Math.round(pr.l / PAS_GEO);
    l0 = [e.l[0], e.l[1], e.l[2]];
    f = 0;
    df = 0;
    for (let i = 0; i < nb; i++, pas++) {
      const u = i * PAS_GEO;
      const um = u + PAS_GEO / 2;
      const a = pr.kn(um);
      const b = pr.kg(um) * echelle[k]!;
      const c = pr.tau(um);
      if (pr.decal !== 0) {
        const x = u / pr.l;
        f = pr.decal * lisse(x);
        df = x <= 0 || x >= 1 ? 0 : (pr.decal * 6 * x * (1 - x)) / pr.l;
      }
      if (pas % par === 0) pousser(pr.kn(u), pr.kg(u) * echelle[k]!, pr.tau(u), pr.colle ? 1 : 0);
      // Pas de Darboux, point milieu : dT = kn N + kg L ; dN = −kn T + tau L ; dL = −kg T − tau N.
      const h = PAS_GEO;
      const tm: [number, number, number] = [e.t[0] + (h / 2) * (a * e.n[0] + b * e.l[0]), e.t[1] + (h / 2) * (a * e.n[1] + b * e.l[1]), e.t[2] + (h / 2) * (a * e.n[2] + b * e.l[2])];
      const nm = Math.sqrt(tm[0] * tm[0] + tm[1] * tm[1] + tm[2] * tm[2]);
      for (let j = 0; j < 3; j++) e.c[j] = e.c[j]! + (h * tm[j]!) / nm;
      const t0: [number, number, number] = [e.t[0], e.t[1], e.t[2]];
      const l0: [number, number, number] = [e.l[0], e.l[1], e.l[2]];
      const n0: [number, number, number] = [e.n[0], e.n[1], e.n[2]];
      for (let j = 0; j < 3; j++) {
        e.t[j] = t0[j]! + h * (a * n0[j]! + b * l0[j]!);
        e.l[j] = l0[j]! + h * (-b * t0[j]! - c * n0[j]!);
      }
      orthonormer(e);
    }
    if (pr.decal !== 0) {
      tx0 += pr.decal * l0[0];
      ty0 += pr.decal * l0[1];
      tz0 += pr.decal * l0[2];
    }
    f = 0;
    df = 0;
  }
  pousser(0, 0, 0, profils[profils.length - 1]!.colle ? 1 : 0);
  return { pts: Float64Array.from(pts), kn, kg, tau, colle, debuts, longueur: pas * PAS_GEO };
}

/** Un repère à poser sur le ruban (`s` en m depuis le départ). */
export interface Marqueur {
  nom: Repere["nom"];
  s: number;
  fin?: number;
  vmin?: number;
}

/** Où poser le ruban dans le monde : un point d'entrée sur l'axe et un cap de la grille (quart de tour : les rotations sont exactes). */
export interface PoseRuban {
  dir: Dir;
  x: number;
  y: number;
  z: number;
}

/** Le ruban est construit dans son repère (départ en (0, 0, 0), avance +z, gauche +x) ; ceci le pose dans le monde, par une rotation de quarts de tour : les sommes de la table ne changent pas. */
function poserDansLeMonde(d: Float64Array, pose: PoseRuban): void {
  const left = ((pose.dir + 1) & 3) as Dir;
  const fx = dirX(pose.dir);
  const fz = dirZ(pose.dir);
  const lx = dirX(left);
  const lz = dirZ(left);
  for (let o = 0; o < d.length; o += P) {
    for (let k = 0; k < 4; k++) {
      const a = d[o + 3 * k]!;
      const c = d[o + 3 * k + 2]!;
      d[o + 3 * k] = a * lx + c * fx + (k === 0 ? pose.x : 0);
      d[o + 3 * k + 2] = a * lz + c * fz + (k === 0 ? pose.z : 0);
    }
    d[o + 1] = d[o + 1]! + pose.y;
  }
}

/** Construit le ruban d'une suite de pièces ; `pose` : où le poser dans le monde (le ruban d'un mur du circuit) ; `largeur` : celle de la route (m). */
export function construireRuban(pieces: readonly Piece[], marqueurs: readonly Marqueur[] = [], pose?: PoseRuban, largeur = LARGEUR): Ruban {
  const profils = pieces.map(profil);
  const echelle = pieces.map(() => 1);
  const r = integrer(profils, echelle);
  if (pose) poserDansLeMonde(r.pts, pose);
  const n = r.pts.length / P - 1;
  let bas = 0;
  for (let i = 0; i <= n; i++) if (r.pts[i * P + 1]! < bas) bas = r.pts[i * P + 1]!;
  const ruban: Ruban = {
    largeur,
    longueur: n * PAS,
    n,
    d: r.pts,
    kn: new Float64Array(n + 1),
    kg: new Float64Array(n + 1),
    tau: new Float64Array(n + 1),
    colle: new Float64Array(n + 1),
    plaques: [],
    reperes: [],
    grille: new Map(),
    // Au-dessous du ruban le plus bas, de quoi tomber un peu : la voiture est perdue.
    videY: bas - 25,
  };
  // Les courbures se relisent sur la table elle-même (différences centrées) : la dynamique et la géométrie ne peuvent pas se contredire, décalage du looping compris.
  const D = r.pts;
  for (let i = 0; i <= n; i++) {
    const j0 = i === 0 ? 0 : i - 1;
    const j1 = i === n ? n : i + 1;
    const dx = D[j1 * P]! - D[j0 * P]!;
    const dy = D[j1 * P + 1]! - D[j0 * P + 1]!;
    const dz = D[j1 * P + 2]! - D[j0 * P + 2]!;
    const ds = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const o = i * P;
    const dTx = (D[j1 * P + 3]! - D[j0 * P + 3]!) / ds;
    const dTy = (D[j1 * P + 4]! - D[j0 * P + 4]!) / ds;
    const dTz = (D[j1 * P + 5]! - D[j0 * P + 5]!) / ds;
    ruban.kn[i] = dTx * D[o + 9]! + dTy * D[o + 10]! + dTz * D[o + 11]!;
    ruban.kg[i] = dTx * D[o + 6]! + dTy * D[o + 7]! + dTz * D[o + 8]!;
    ruban.tau[i] = ((D[j1 * P + 9]! - D[j0 * P + 9]!) * D[o + 6]! + (D[j1 * P + 10]! - D[j0 * P + 10]!) * D[o + 7]! + (D[j1 * P + 11]! - D[j0 * P + 11]!) * D[o + 8]!) / ds;
  }
  // L'appui n'agit que sur les pièces collantes ; il monte et retombe sur 10 m à leurs bords (pas d'à-coup).
  const rampe = Math.round(10 / PAS);
  for (let i = 0; i <= n; i++) {
    if (r.colle[i] === 0) continue;
    let dist = rampe;
    for (let k = 1; k < rampe; k++) {
      const a = i - k < 0 ? 1 : r.colle[i - k]!;
      const b = i + k > n ? 1 : r.colle[i + k]!;
      if (a === 0 || b === 0) {
        dist = k;
        break;
      }
    }
    ruban.colle[i] = lisse(dist / rampe);
  }
  pieces.forEach((p, k) => {
    if (p.t === "droit" && p.plaque) ruban.plaques.push([r.debuts[k]!, k + 1 < pieces.length ? r.debuts[k + 1]! : r.longueur]);
  });
  for (const m of marqueurs) ruban.reperes.push({ nom: m.nom, s: m.s, fin: m.fin ?? m.s, vmin: m.vmin ?? 0 });
  // L'index spatial : un point de la table tous les 2 m, rangé par case de `CASE` m.
  for (let i = 0; i <= n; i += 4) {
    const k = cle(Math.floor(r.pts[i * P]! / CASE), Math.floor(r.pts[i * P + 1]! / CASE), Math.floor(r.pts[i * P + 2]! / CASE));
    const l = ruban.grille.get(k);
    if (l) l.push(i);
    else ruban.grille.set(k, [i]);
  }
  return ruban;
}

const cle = (a: number, b: number, c: number) => ((a + 512) * 1024 + (b + 512)) * 1024 + (c + 512);

/** Où commence la pièce `k` du ruban construit (s en m), pour poser des repères. */
export function debutsDesPieces(pieces: readonly Piece[]): number[] {
  const d: number[] = [];
  let s = 0;
  for (const p of pieces) {
    d.push(s);
    s += profil(p).l;
  }
  return d;
}

/** Le point (s, w) du ruban : position, avance, gauche, haut (interpolés linéairement entre deux points de la table, puis renormalisés), courbures et part collante. */
export interface Point {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  lx: number;
  ly: number;
  lz: number;
  nx: number;
  ny: number;
  nz: number;
  kn: number;
  kg: number;
  tau: number;
  colle: number;
}
export const creerPoint = (): Point => ({ x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1, lx: 1, ly: 0, lz: 0, nx: 0, ny: 1, nz: 0, kn: 0, kg: 0, tau: 0, colle: 0 });

export function pointRuban(r: Ruban, s: number, w: number, out: Point): Point {
  const ss = clamp(s, 0, r.longueur);
  let i = Math.floor(ss / PAS);
  if (i >= r.n) i = r.n - 1;
  const f = (ss - i * PAS) / PAS;
  const o = i * P;
  const d = r.d;
  const mix = (j: number) => d[o + j]! + (d[o + P + j]! - d[o + j]!) * f;
  let tx = mix(3);
  let ty = mix(4);
  let tz = mix(5);
  const nt = Math.sqrt(tx * tx + ty * ty + tz * tz);
  tx /= nt;
  ty /= nt;
  tz /= nt;
  let lx = mix(6);
  let ly = mix(7);
  let lz = mix(8);
  const dl = lx * tx + ly * ty + lz * tz;
  lx -= dl * tx;
  ly -= dl * ty;
  lz -= dl * tz;
  const nl = Math.sqrt(lx * lx + ly * ly + lz * lz);
  lx /= nl;
  ly /= nl;
  lz /= nl;
  out.tx = tx;
  out.ty = ty;
  out.tz = tz;
  out.lx = lx;
  out.ly = ly;
  out.lz = lz;
  out.nx = ty * lz - tz * ly;
  out.ny = tz * lx - tx * lz;
  out.nz = tx * ly - ty * lx;
  out.x = mix(0) + w * lx;
  out.y = mix(1) + w * ly;
  out.z = mix(2) + w * lz;
  out.kn = r.kn[i]! + (r.kn[i + 1]! - r.kn[i]!) * f;
  out.kg = r.kg[i]! + (r.kg[i + 1]! - r.kg[i]!) * f;
  out.tau = r.tau[i]! + (r.tau[i + 1]! - r.tau[i]!) * f;
  out.colle = r.colle[i]! + (r.colle[i + 1]! - r.colle[i]!) * f;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// La voiture sur le ruban.

export interface VoitureRuban {
  /** 0 = sur le ruban, 1 = en vol. */
  mode: 0 | 1;
  s: number;
  w: number;
  /** Cap sur le ruban (rad, 0 = dans l'axe, positif = vers la gauche). */
  psi: number;
  /** Vitesse le long du cap. */
  v: number;
  steer: number;
  tick: number;
  boost: number;
  /** En vol : position et vitesse ; au sol, la position et la vitesse monde (pour le rendu, le chrono et l'empreinte). */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Avance et haut de la caisse (monde), lissés par le rendu. */
  fx: number;
  fy: number;
  fz: number;
  nx: number;
  ny: number;
  nz: number;
  /** Pas passés en vol depuis le décrochage. */
  air: number;
  /** Dernière force normale (par unité de masse), dernière part de l'appui, de quoi la lire à l'écran. */
  appui: number;
  /** Raison du dernier décrochage : 0 aucune, 1 appui négatif (trop lent), 3 bout du ruban (le bord ne décroche plus : lot TCG11). */
  decroche: number;
  /** Modèle dynamique (lot TM4) : la vitesse latérale (m/s, positive vers la gauche de la voiture), la vitesse de lacet (rad/s) et le dérapage (0 à 1). Nuls dans le modèle de l'essai. */
  vl: number;
  r: number;
  drift: number;
  /** Modèle dynamique (`pasSol`) : le pilote (`volantRuban`) en tient compte. */
  dyn: boolean;
  /** Roulis de la caisse (pente), qui suit la force latérale avec un retard, comme les ressorts de la route : la voiture se penche vers l'extérieur du virage. Présentation, et départ du roulis à la sortie. */
  roulis: number;
  /** Tangage de la caisse (pente) : le nez se lève au gaz et plonge au freinage, avec le retard des ressorts. */
  tangage: number;
  /** Accélération le long du nez du dernier pas (m/s²), lue pour le tangage. */
  acc: number;
}

export function creerVoiture(): VoitureRuban {
  return { mode: 0, s: 0, w: 0, psi: 0, v: 0, steer: 0, tick: 0, boost: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: 0, fz: 1, nx: 0, ny: 1, nz: 0, air: 0, appui: PESANTEUR, decroche: 0, vl: 0, r: 0, drift: 0, dyn: false, roulis: 0, tangage: 0, acc: 0 };
}

const pt = creerPoint();
const pt2 = creerPoint();

/** Pose la voiture au sol d'après (s, w, psi, v) : position, vitesse, repère. */
function poser(car: VoitureRuban, r: Ruban, p: Point = pt): void {
  pointRuban(r, car.s, car.w, p);
  const c = cos(car.psi);
  const s = sin(car.psi);
  car.x = p.x;
  car.y = p.y;
  car.z = p.z;
  car.fx = c * p.tx + s * p.lx;
  car.fy = c * p.ty + s * p.ly;
  car.fz = c * p.tz + s * p.lz;
  // La vitesse : le long du cap, plus la glisse (vers la gauche de la voiture).
  const gx = -s * p.tx + c * p.lx;
  const gy = -s * p.ty + c * p.ly;
  const gz = -s * p.tz + c * p.lz;
  car.vx = car.v * car.fx + car.vl * gx;
  car.vy = car.v * car.fy + car.vl * gy;
  car.vz = car.v * car.fz + car.vl * gz;
  car.nx = p.nx;
  car.ny = p.ny;
  car.nz = p.nz;
}

/** Place la voiture sur le ruban, à `s`, au milieu, dans l'axe, à la vitesse `v` (le départ, une reprise, un point de départ d'essai). */
export function poserSur(car: VoitureRuban, r: Ruban, s: number, v: number, w = 0, psi = 0, vl = 0, lacet = 0, derapage = 0): void {
  car.mode = 0;
  car.vl = vl;
  car.r = lacet;
  car.drift = derapage;
  car.s = s;
  car.w = w;
  car.psi = psi;
  car.v = v;
  car.air = 0;
  car.decroche = 0;
  car.steer = 0;
  car.boost = 0;
  poser(car, r);
}

/** Le repère du ruban au point d'abscisse `s` (le pilote et le rendu s'en servent). */
export function repereEn(r: Ruban, s: number, w: number, out: Point = pt2): Point {
  return pointRuban(r, s, w, out);
}

/** La force normale (par unité de masse) que le ruban doit exercer pour tenir la voiture : appui du ruban + courbure + pesanteur. Négative = elle décroche. */
export function forceNormale(v: number, psi: number, p: Point, par: Readonly<ParamsRuban> = PARAMS_RUBAN): number {
  const c = cos(psi);
  const s = sin(psi);
  const requis = v * v * c * (p.kn * c - p.tau * s);
  return requis + par.appui * v * v * p.colle + PESANTEUR * p.ny;
}

/** Vitesse d'entrée minimale (m/s), sur un ruban sans moteur ni traînée, pour franchir un looping de rayon `R` en haut : √(g / (1/R + appui)) en haut, puis l'énergie. */
export function vitesseMinLooping(rayon: number, par: Readonly<ParamsRuban> = PARAMS_RUBAN): number {
  const haut2 = PESANTEUR / (1 / rayon + par.appui);
  return Math.sqrt(haut2 + 4 * PESANTEUR * rayon);
}

/** Vitesse minimale (m/s) pour tenir sur un mur à `angle` (rad) du plat : l'adhérence (adherence × appui × v²) doit porter la pesanteur dans le plan, √(g sin / (adherence × appui)). */
export function vitesseMinMur(angle: number, par: Readonly<ParamsRuban> = PARAMS_RUBAN): number {
  const s = sin(angle);
  const c = cos(angle);
  // portée : adherence (g c + appui v²) ≥ g s  →  v² ≥ g (s − adherence c) / (adherence appui)
  const num = PESANTEUR * (s - par.adherence * c);
  return num <= 0 ? 0 : Math.sqrt(num / (par.adherence * par.appui));
}

/** Les plaques : la voiture en franchit une quand elle roule entre son début et sa fin. */
function surPlaque(r: Ruban, s: number): boolean {
  for (const [a, b] of r.plaques) if (s >= a && s <= b) return true;
  return false;
}

/** Hauteur (m) du parapet au-dessus de la route (celle du dessin). */
const HAUT_PARAPET = 1.2;

/** Lot TCG11 — **en vol aussi, on ne traverse pas un parapet** : une voiture qui, au ras de la route, en dépasse le bord est remise au bord, sa vitesse vers le dehors éteinte. */
function retenirEnVol(car: VoitureRuban, r: Ruban): void {
  const demi = r.largeur / 2;
  const bord = demi - BORD;
  const gx = Math.floor(car.x / CASE);
  const gy = Math.floor(car.y / CASE);
  const gz = Math.floor(car.z / CASE);
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      for (let c = -1; c <= 1; c++) {
        const l = r.grille.get(cle(gx + a, gy + b, gz + c));
        if (!l) continue;
        for (const i of l) {
          const o = i * P;
          const dx = car.x - r.d[o]!;
          const dy = car.y - r.d[o + 1]!;
          const dz = car.z - r.d[o + 2]!;
          const along = dx * r.d[o + 3]! + dy * r.d[o + 4]! + dz * r.d[o + 5]!;
          if (along < -1.2 || along > 1.2) continue;
          const h = dx * r.d[o + 9]! + dy * r.d[o + 10]! + dz * r.d[o + 11]!;
          if (h < -0.5 || h > HAUT_PARAPET) continue;
          const w = dx * r.d[o + 6]! + dy * r.d[o + 7]! + dz * r.d[o + 8]!;
          const cote = w > 0 ? 1 : -1;
          if (w * cote <= bord || w * cote > demi + 3) continue;
          // ce qu'elle a de vitesse vers le dehors s'éteint (celle qui la ramène est gardée)
          const v = (car.vx * r.d[o + 6]! + car.vy * r.d[o + 7]! + car.vz * r.d[o + 8]!) * cote;
          const vers = v > 0 ? v : 0;
          const trop = w - cote * bord;
          car.x -= trop * r.d[o + 6]!;
          car.y -= trop * r.d[o + 7]!;
          car.z -= trop * r.d[o + 8]!;
          car.vx -= vers * cote * r.d[o + 6]!;
          car.vy -= vers * cote * r.d[o + 7]!;
          car.vz -= vers * cote * r.d[o + 8]!;
          return;
        }
      }
    }
  }
}

/** Une marche de vol : la voiture vole en 3D ; si elle retrouve le ruban (par au-dessus, en descendant), elle se pose. Renvoie vrai si posée. */
function retrouver(car: VoitureRuban, r: Ruban): boolean {
  const gx = Math.floor(car.x / CASE);
  const gy = Math.floor(car.y / CASE);
  const gz = Math.floor(car.z / CASE);
  let meilleur = -1;
  let meilleurH = 1e9;
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      for (let c = -1; c <= 1; c++) {
        const l = r.grille.get(cle(gx + a, gy + b, gz + c));
        if (!l) continue;
        for (const i of l) {
          const o = i * P;
          const dx = car.x - r.d[o]!;
          const dy = car.y - r.d[o + 1]!;
          const dz = car.z - r.d[o + 2]!;
          const along = dx * r.d[o + 3]! + dy * r.d[o + 4]! + dz * r.d[o + 5]!;
          if (along < -1.2 || along > 1.2) continue;
          const w = dx * r.d[o + 6]! + dy * r.d[o + 7]! + dz * r.d[o + 8]!;
          if (w > r.largeur / 2 || w < -(r.largeur / 2)) continue;
          const h = dx * r.d[o + 9]! + dy * r.d[o + 10]! + dz * r.d[o + 11]!;
          // au-dessus ou à la surface (h ≤ 0 : touchée), pas trop enfoncée (tunnel : on ne traverse pas la route par-dessous)
          if (h > 0 || h < -1.6) continue;
          const vn = car.vx * r.d[o + 9]! + car.vy * r.d[o + 10]! + car.vz * r.d[o + 11]!;
          if (vn >= 0) continue; // elle s'en éloigne : la dessous, on la laisse passer
          if (-h < meilleurH) {
            meilleurH = -h;
            meilleur = i;
          }
        }
      }
    }
  }
  if (meilleur < 0) return false;
  const i = meilleur;
  const s = i * PAS;
  pointRuban(r, s, 0, pt);
  const dx = car.x - pt.x;
  const dy = car.y - pt.y;
  const dz = car.z - pt.z;
  const w = clamp(dx * pt.lx + dy * pt.ly + dz * pt.lz, -(r.largeur / 2 - BORD), r.largeur / 2 - BORD);
  const vn = car.vx * pt.nx + car.vy * pt.ny + car.vz * pt.nz;
  // vitesse tangentielle, vitesse normale absorbée (`absorption`), le reste est perdu
  const tx = car.vx - vn * pt.nx;
  const ty = car.vy - vn * pt.ny;
  const tz = car.vz - vn * pt.nz;
  const vt = tx * pt.tx + ty * pt.ty + tz * pt.tz;
  const vl = tx * pt.lx + ty * pt.ly + tz * pt.lz;
  car.mode = 0;
  car.s = s;
  car.w = w;
  car.psi = atan2(vl, vt);
  car.v = Math.sqrt(vt * vt + vl * vl); // la vitesse normale est absorbée sans rebond (comme `landAbsorb`), la tangentielle gardée
  car.air = 0;
  poser(car, r);
  return true;
}

/**
 * Un pas de 1/120 s. Au sol : moteur, frein, roue libre comme `stepCar` (mêmes réglages `CarParams`), pesanteur décomposée sur le repère du ruban, virage voulu borné par
 * l'adhérence × la force normale ; appui négatif : décrochage ; au bord, le parapet retient. En vol : balistique, puis retrouvailles avec le ruban ou le vide.
 */
export function pasRuban(car: VoitureRuban, input: CarInput, r: Ruban, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS, par: Readonly<ParamsRuban> = PARAMS_RUBAN): void {
  const cible = clamp(input.steer, -AXIS_MAX, AXIS_MAX) / AXIS_MAX;
  const pasVolant = params.steerSpeed * DT;
  car.steer += clamp(cible - car.steer, -pasVolant, pasVolant);
  const thr = clamp(input.throttle, 0, AXIS_MAX) / AXIS_MAX;
  const frein = clamp(input.brake, 0, AXIS_MAX) / AXIS_MAX;
  car.tick += 1;

  if (car.mode === 1) {
    // Vol : balistique (la pesanteur seule), le frein fige l'orientation comme dans le jeu (ici, l'orientation suit simplement la vitesse).
    car.air += 1;
    car.vy -= PESANTEUR * DT;
    car.x += car.vx * DT;
    car.y += car.vy * DT;
    car.z += car.vz * DT;
    retenirEnVol(car, r);
    const vit = Math.sqrt(car.vx * car.vx + car.vy * car.vy + car.vz * car.vz);
    if (vit > 1) {
      car.fx = car.vx / vit;
      car.fy = car.vy / vit;
      car.fz = car.vz / vit;
      // le haut : on garde celui d'avant, redressé contre l'avance
      const d = car.nx * car.fx + car.ny * car.fy + car.nz * car.fz;
      let ux = car.nx - d * car.fx;
      let uy = car.ny - d * car.fy;
      let uz = car.nz - d * car.fz;
      const nu = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= nu;
      uy /= nu;
      uz /= nu;
      car.nx = ux;
      car.ny = uy;
      car.nz = uz;
    }
    if (car.air > 3) retrouver(car, r);
    return;
  }

  car.dyn = par.dyn === true;
  if (par.dyn === true) {
    pasSol(car, cible, thr, frein, r, params, par);
    return;
  }
  pointRuban(r, car.s, car.w, pt);
  const c = cos(car.psi);
  const s = sin(car.psi);
  // Pesanteur le long du ruban, comme dans une cuve du jeu (`substepShell`) : la composante dans le cap pèse `slopeGravity` (40 : les côtes du jeu sont plus dures que la pesanteur
  // vraie), la composante en travers `gravity` (24,6) — la force normale, elle, est celle de `gravity`.
  const gHautCap = c * pt.ty + s * pt.ly;
  const gHautTravers = -s * pt.ty + c * pt.ly;
  const gCap = -params.slopeGravity * gHautCap;
  const gTravers = -params.gravity * gHautTravers;
  const v0 = car.v;
  // Force normale : ce que le ruban doit donner pour garder la voiture (courbure, vrille, pesanteur, appui). Négative : on décroche.
  const normale = forceNormale(v0, car.psi, pt, par);
  car.appui = normale;
  if (normale < 0) {
    poser(car, r);
    decrocher(car, 1);
    return;
  }
  // Moteur (mêmes formules que `substep`, car.ts) ; les plaques donnent leur accélération.
  if (surPlaque(r, car.s)) car.boost = params.boostTicks;
  const haut = car.boost > 0 ? params.boostMaxSpeed : params.maxSpeed;
  let a = gCap;
  if (thr > 0) {
    if (v0 < -0.5) a += params.brake * thr;
    else {
      const ratio = v0 > 0 ? v0 / haut : 0;
      a += params.accel * thr * (ratio < 1 ? 1 - ratio : 0) * (1 + params.accelCurve * ratio);
    }
  }
  if (frein > 0) {
    if (v0 > 0.5) a -= params.brake * frein;
    else if (v0 > -params.reverseMax) a -= params.reverseAccel * frein;
  }
  if (thr === 0 && frein === 0) a -= v0 > 0 ? params.coast : v0 < 0 ? -params.coast : 0;
  if (car.boost > 0 && v0 < params.boostMaxSpeed) a += params.boostAccel;
  if (v0 > params.maxSpeed && car.boost <= 0) {
    const ratio = v0 / params.maxSpeed;
    a -= params.overspeedDrag * (ratio * ratio * ratio - 1);
  }
  if (car.boost > 0) car.boost -= 1;
  // Le virage voulu (bicyclette sans glisse) ; les pneus donnent au plus `adherence × normale`. Le cap se lit contre l'axe du ruban, qui tourne lui-même (kg).
  const braquage = -car.steer * steerLimit(v0, params);
  const voulu = (v0 * v0 * braquage) / EMPATTEMENT;
  const lim = par.adherence * normale;
  const pneus = clamp(voulu - gTravers, -lim, lim);
  const lacet = v0 > 1 ? (pneus + gTravers) / v0 : 0;
  const v1 = v0 + a * DT;
  car.v = v1;
  car.psi = angle(car.psi + (lacet - pt.kg * v1 * c) * DT);
  const avance = v1 * c * DT;
  car.s += avance;
  car.w += v1 * s * DT;
  // Hors du ruban par le bout ou par le bord : vol.
  if (car.s >= r.longueur || car.s <= 0) {
    car.s = clamp(car.s, 0, r.longueur);
    poser(car, r);
    decrocher(car, 3);
    return;
  }
  buterAuParapet(car, r);
  poser(car, r);
}

/**
 * Lot TCG11 — **le parapet retient la voiture des deux côtés, partout** (mur, virage-mur, looping, à toute vitesse) : il est dessiné, on ne passe pas au travers (retour de Nathan). La voiture
 * reste au bord et seule sa vitesse vers le dehors est arrêtée : elle **glisse le long du parapet sans s'y coincer** (un mur à la verticale l'y appuie sans cesse). Un vrai choc
 * (plus de `CHOC` m/s vers le dehors) coûte de la vitesse et la renvoie un peu vers l'axe.
 */
function buterAuParapet(car: VoitureRuban, r: Ruban): void {
  const bord = r.largeur / 2 - BORD;
  if (car.w <= bord && car.w >= -bord) return;
  const cote = car.w > 0 ? 1 : -1;
  car.w = cote * bord;
  const c = cos(car.psi);
  const s = sin(car.psi);
  let long = car.v * c - car.vl * s;
  const dehors = (car.v * s + car.vl * c) * cote;
  if (dehors <= 0) return;
  let travers = 0;
  if (dehors > CHOC) {
    long -= (long > 0 ? 1 : -1) * Math.min(long > 0 ? long : -long, REBORD_PERTE * dehors);
    travers = -cote * REBORD_RESSORT * dehors;
    car.r = 0;
  }
  // le nez se remet le long du parapet (le modèle de l'essai, sans glisse, s'aligne d'un coup)
  if (s * cote > 0) car.psi = car.dyn ? car.psi * 0.9 : 0;
  const c1 = cos(car.psi);
  const s1 = sin(car.psi);
  car.v = long * c1 + travers * s1;
  car.vl = car.dyn ? -long * s1 + travers * c1 : 0;
}

const YAW_INERTIA = 1.6;
const DRIFT_SPRING = 60;
const DRIFT_DAMPING = 14;
const MIN_SLIP_SPEED = 3;
const SHELL_PUSH_SPAN = 4;
// Le poids d'une paroi (mêmes valeurs que `substepShell`, car.ts : `SHELL_HOLD_CLIMB`, `SHELL_LIMIT_DRAG`).
const TENUE_MONTEE = 2;
const TENUE_MONTEE_LARGEUR = 5;
const TRAINEE_GAIN = 3;
const ROULIS_PAR_ACCELERATION = 0.00164;
const ROULIS_SUIVI = 0.04;
const TANGAGE_PAR_ACCELERATION = 0.00084;
const H = DT / SUBSTEPS;
const ptd = creerPoint();

/**
 * Lot TM4 — **un pas au sol du modèle dynamique** : les formules de `substepShell` (car.ts), posées sur le repère du ruban. La voiture a une vitesse le long de son cap `u` et une vitesse
 * latérale `vl` ; les deux essieux donnent leur force latérale par l'angle de glissement (`tireCurve`), le dérapage (frein + volant, à plus de `driftMinSpeed`) fait décrocher l'arrière,
 * le moteur et les freins sont ceux de la route. **La pesanteur dans le plan du ruban** (la descente du mur, le côté d'un virage) **s'efface avec la vitesse** : de `collageBas` à
 * `collageHaut` la voiture se colle (comme `shellStickLo` / `shellStickHi` dans une cuve) ; en dessous, elle perd son adhérence et glisse vers le bas du mur (l'appui, lui, tient).
 */
function pasSol(car: VoitureRuban, cible: number, thr: number, frein: number, r: Ruban, params: Readonly<CarParams>, par: Readonly<ParamsRuban>): void {
  const bas = par.collageBas ?? 19;
  const haut = par.collageHaut ?? 23;
  if (frein > 0 && car.v > params.driftMinSpeed && (cible > 0.5 || cible < -0.5)) car.drift = 1;
  if (surPlaque(r, car.s)) car.boost = params.boostTicks;
  for (let k = 0; k < SUBSTEPS; k++) {
    pointRuban(r, car.s, car.w, ptd);
    const c = cos(car.psi);
    const s = sin(car.psi);
    let u = car.v;
    let vl = car.vl;
    const lacet = car.r;
    const vit2 = u * u + vl * vl;
    const vit = Math.sqrt(vit2);
    const ds = u * c - vl * s;
    const dw = u * s + vl * c;
    // La force normale que le ruban doit donner (courbure, vrille, pesanteur, appui) : négative, la voiture décolle (looping : elle ne tient plus la boucle).
    const normale = ds * (ptd.kn * ds - ptd.tau * dw) + par.appui * vit2 * ptd.colle + PESANTEUR * ptd.ny;
    car.appui = normale;
    // Lot TCG11 : appuyée sur le parapet du bas, c'est lui le sol : appui, motricité, pas de décrochage. Lente, elle roule le long et sort du mur au lieu de tomber ou d'y rester coincée.
    const appuyee = (car.w > 0 ? car.w : -car.w) >= r.largeur / 2 - BORD - APPUI_PARAPET && (car.w > 0 ? ptd.ly : -ptd.ly) < -0.3;
    // presque arrêtée contre lui, il lui remet le nez dans l'axe : nez vers le haut du mur, plein gaz, elle calait sans pouvoir tourner
    if (appuyee && vit < CALE) car.psi *= 0.98;
    if (normale < 0 && !appuyee) {
      poser(car, r, ptd);
      decrocher(car, 1);
      return;
    }
    const colle = lisse((vit - bas) / (haut - bas));
    const tilt = Math.sqrt(Math.max(0, 1 - ptd.ny * ptd.ny));
    const charge = appuyee ? 1 : (ptd.ny > 0 ? ptd.ny : 0) + params.shellDown * colle * tilt;
    const ls = params.loadSensitivity + (1 - params.loadSensitivity) * tilt * tilt;
    const kCharge = charge > 0 ? clamp(1 + ls * (charge - 1), 0, 1.6) : 0;

    // Pneus (modèle bicyclette, comme `substep`).
    const U = u > MIN_SLIP_SPEED ? u : u < -MIN_SLIP_SPEED ? -u : MIN_SLIP_SPEED;
    const delta = -car.steer * steerLimit(u, params);
    const slipF = (vl + AXLE_FRONT * lacet - delta * u) / U;
    const slipR = (vl - AXLE_REAR * lacet) / U;
    if (car.drift > 0) {
      const tenu = (cible > 0.2 || cible < -0.2) && (slipR > 0.06 || slipR < -0.06);
      car.drift -= (tenu ? 1 / params.driftHold : 6) * H;
      if (car.drift < 0) car.drift = 0;
    }
    const empattement = AXLE_FRONT + AXLE_REAR;
    const arriere = params.gripRear * (1 - (1 - params.driftGrip) * car.drift);
    const forceF = -((params.gripFront * AXLE_REAR) / empattement) * kCharge * tireCurve(slipF / params.slipPeak, params.slideGrip);
    const forceR = -((arriere * AXLE_FRONT) / empattement) * kCharge * tireCurve(slipR / params.slipPeak, params.slideGrip);
    let ay = forceF + forceR;
    let ax = -forceF * delta;
    let yawAcc = (AXLE_FRONT * forceF - AXLE_REAR * forceR) / (YAW_INERTIA * (par.lourdeur ?? 1));
    if (car.drift > 0) {
      const beta = vl / U;
      const dBeta = (ay - u * lacet) / U;
      yawAcc += car.drift * (-DRIFT_SPRING * (cible * params.driftAngle - beta) + DRIFT_DAMPING * dBeta);
      ay -= car.drift * params.driftPull * beta;
    }

    // Moteur et freins (ceux de la route) ; sur la paroi, la pointe monte et le gaz pousse un peu (comme `substepShell`).
    const sur = lisse((0.8 - ptd.ny) / 0.4);
    const pointe = params.maxSpeed * (1 + (params.shellTop - 1) * sur);
    const sommet = car.boost > 0 ? params.boostMaxSpeed : pointe;
    let drive = 0;
    if (thr > 0) {
      if (u < -0.5) drive += params.brake * thr;
      else {
        const ratio = u > 0 ? u / sommet : 0;
        drive += params.accel * thr * (ratio < 1 ? 1 - ratio : 0) * (1 + params.accelCurve * ratio);
      }
    }
    if (frein > 0) {
      if (u > 0.5) drive -= params.brake * frein;
      else if (u > -params.reverseMax) drive -= params.reverseAccel * frein;
    }
    if (thr === 0 && frein === 0) drive -= u > 0 ? params.coast : u < 0 ? -params.coast : 0;
    if (car.boost > 0 && u < params.boostMaxSpeed) drive += params.boostAccel;
    if (thr > 0 && sur > 0) drive += params.shellPush * sur * thr * clamp((pointe - u) / SHELL_PUSH_SPAN, 0, 1);
    ax += drive * clamp(1 + ls * (charge - 1), 0, 1);
    if (u > pointe) {
      const ratio = u / pointe;
      ax -= params.overspeedDrag * (ratio * ratio * ratio - 1);
    }
    // La pesanteur dans le plan du ruban, effacée par la vitesse tant que la voiture ne monte ni ne descend franchement (la tenue d'une paroi de Track, `substepShell`) : au-delà de `TENUE_MONTEE`
    // m/s de vitesse verticale elle revient, une voiture lancée vers le haut ralentit et retombe, une voiture qui plonge vers le bas du mur est tirée plus bas. Sans cela le mur n'avait aucun poids :
    // la voiture le montait et le descendait comme à plat (retour de Nathan : « trop légère »). Pas l'asymétrie montée / descente de la paroi du jeu (`shellClimb`, `shellDescent` : mesuré, elle
    // lançait la voiture à 55 m/s vers le bas du mur et le pilote n'y tenait plus en virage).
    const monte = lisse((Math.abs(car.vy) - TENUE_MONTEE) / TENUE_MONTEE_LARGEUR);
    const pese = appuyee ? 0 : 1 - colle * (1 - monte);
    ax -= params.slopeGravity * (c * ptd.ty + s * ptd.ly) * pese;
    ay -= params.gravity * (-s * ptd.ty + c * ptd.ly) * pese;
    const glisse = vl / U;
    ax -= params.slideDrag * (glisse < 0 ? -glisse : glisse) * (u > 0 ? 1 : u < 0 ? -1 : 0);

    // Intégration : les vitesses du repère de la voiture tournent avec son lacet ; le cap se lit contre l'axe du ruban, qui tourne lui-même (kg).
    car.acc = ax;
    const avant = u;
    u += (ax + lacet * vl) * H;
    vl += (ay - lacet * avant) * H;
    if ((avant > 0 && u < 0 && thr === 0) || (avant < 0 && u > 0 && frein === 0)) u = 0;
    if (avant < -params.reverseMax && frein > 0 && u > -params.reverseMax) u = -params.reverseMax;
    // Le gain d'une paroi est borné (comme `substepShell`) : au-delà de `shellGainTop`, une traînée ramène la voiture.
    const plan = Math.sqrt(u * u + vl * vl);
    if (plan > params.shellGainTop) {
      const k = 1 - Math.min(0.5, (TRAINEE_GAIN * (plan - params.shellGainTop) * H) / plan);
      u *= k;
      vl *= k;
    }
    car.v = u;
    car.vl = vl;
    car.r = lacet + yawAcc * H;
    car.psi = angle(car.psi + (lacet - ptd.kg * ds) * H);
    car.s += ds * H;
    car.w += dw * H;
  }
  if (car.boost > 0) car.boost -= 1;
  // Roulis : la pente que la route donne à ce virage (−0,073 à 32 m/s avec 1,39 rad/s de lacet, mesuré à plat), atteinte avec le retard des ressorts (≈ 0,2 s).
  car.roulis += (ROULIS_PAR_ACCELERATION * car.v * car.r - car.roulis) * ROULIS_SUIVI;
  car.tangage += (TANGAGE_PAR_ACCELERATION * car.acc - car.tangage) * ROULIS_SUIVI;
  if (car.s >= r.longueur || car.s <= 0) {
    car.s = clamp(car.s, 0, r.longueur);
    poser(car, r);
    decrocher(car, 3);
    return;
  }
  buterAuParapet(car, r);
  poser(car, r);
}

/**
 * Lot TM4 — le volant du pilote sur le ruban : il suit la courbure en travers du ruban (anticipée de 0,12 s, sans quoi la voiture part au bord d'un looping ou d'un virage-mur), puis ramène
 * l'écart et le cap à zéro. Pas de mémoire : une fonction de l'état, comme le pilote du jeu. Renvoie le volant, de −1 à 1 (positif : à droite).
 */
const pilote = creerPoint();
export function volantRuban(car: VoitureRuban, r: Ruban, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS): number {
  pointRuban(r, car.s + car.v * 0.12, car.w, pilote);
  const lim = steerLimit(car.v > 1 ? car.v : 1, params) || 1;
  // Le cap visé est celui de la vitesse (le modèle dynamique glisse un peu : `vl` ÷ `v`), pas celui du nez.
  const cap = car.psi + (car.v > 3 ? car.vl / car.v : 0);
  // Le modèle dynamique a du poids (la pesanteur revient quand la voiture monte ou descend vite) : le pilote ramène l'écart plus doucement (mesuré : 0 reprise de 22 à 46 m/s sur toutes les figures).
  return clamp((-pilote.kg * 2.6) / lim + (car.dyn ? 0.15 : 0.35) * car.w + 2.2 * cap, -1, 1);
}

/** La voiture quitte le ruban : elle continue en vol avec sa vitesse (déjà posée dans l'état monde par `poser`). */
function decrocher(car: VoitureRuban, raison: number): void {
  car.mode = 1;
  car.air = 0;
  car.decroche = raison;
}
