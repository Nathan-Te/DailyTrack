// Lot TM3 — la caméra du ruban (looping et mur), en nombres seulement (aucun import de three : testée par `apps/web/test/cameraRuban.test.ts`). Trois façons de garder (ou non) l'horizon :
// - `lie` : la caméra a pour « haut » la normale de la route, lissée : elle suit la voiture dans le looping et se couche avec le mur (l'écran tourne autour de la vue) ;
// - `horizon` : le haut du monde, toujours : jamais de roulis à l'écran, mais dans le looping la route passe au-dessus de la tête et la voiture est vue par en dessous ;
// - `mixte` (par défaut) : comme `lie`, mais la part du roulis qui n'est pas « à l'envers » (la route couchée sur le côté : un mur) n'est suivie qu'à `PART_ROUTE` : le looping se vit comme avec `lie`, le mur ne couche l'image que de moitié. (Le premier jet — un mélange de vecteurs « haut » — passait par zéro au sommet du looping et faisait basculer l'image : mesuré, 691°/s.)
// Présentation seule : lit l'état de la voiture, ne le modifie jamais.

export type ModeCamera = "mixte" | "lie" | "horizon";
export const MODES_CAMERA: readonly ModeCamera[] = ["mixte", "lie", "horizon"];

/** Part du roulis latéral de la route (le mur) que suit la caméra mixte. */
export const PART_ROUTE = 0.55;

/** Ce que la caméra lit de la voiture. */
export interface Cadre {
  x: number;
  y: number;
  z: number;
  /** Avance et haut de la caisse (unitaires). */
  fx: number;
  fy: number;
  fz: number;
  nx: number;
  ny: number;
  nz: number;
  /** Vitesse (m/s), pour reculer un peu plus quand on va vite. */
  v: number;
}

export interface Vue {
  px: number;
  py: number;
  pz: number;
  /** Le point visé. */
  cx: number;
  cy: number;
  cz: number;
  /** Le haut de l'image (unitaire, perpendiculaire à la direction du regard). */
  ux: number;
  uy: number;
  uz: number;
}

type V3 = [number, number, number];
const norme = (a: V3): V3 => {
  const n = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sans = (a: V3, d: V3): V3 => {
  const k = dot(a, d);
  return [a[0] - k * d[0], a[1] - k * d[1], a[2] - k * d[2]];
};

/** Rapidités de rattrapage (1/s) : la normale de la route (un quart de seconde), l'avance, la position. */
const SUIT_NORMALE = 8;
const SUIT_AVANCE = 5;
const SUIT_POSITION = 22;
/** Le point visé est lissé (1/s) : le regard n'a pas d'à-coup aux entrées et sorties du looping (là où la courbure change). */
const SUIT_VISEE = 5;

export class CameraRuban {
  mode: ModeCamera = "mixte";
  readonly vue: Vue = { px: 0, py: 3, pz: -6, cx: 0, cy: 1, cz: 0, ux: 0, uy: 1, uz: 0 };
  private n: V3 = [0, 1, 0];
  private f: V3 = [0, 0, 1];
  private p: V3 = [0, 3, -6];
  private pret = false;
  private c: V3 = [0, 1, 0];

  reinit(): void {
    this.pret = false;
  }

  /**
   * Le haut de la caméra mixte : la normale lissée, tournée autour de l'avance pour ne garder que `PART_ROUTE` du roulis latéral. Le roulis latéral est l'angle de la normale autour de l'avance
   * par rapport à l'horizon, replié dans [−90°, 90°] (rouler à l'envers n'est pas un roulis latéral : c'est le looping, que la caméra suit en entier) ; la correction s'efface quand l'avance
   * devient presque verticale (l'horizon n'y a plus de direction).
   */
  private hautMixte(): V3 {
    const f = this.f;
    const n = this.n;
    const r = sans([0, 1, 0], f);
    const lr = Math.sqrt(dot(r, r));
    const poids = Math.min(1, lr / 0.8);
    if (poids < 1e-3) return n;
    const rr: V3 = [r[0] / lr, r[1] / lr, r[2] / lr];
    const sv: V3 = [f[1] * rr[2] - f[2] * rr[1], f[2] * rr[0] - f[0] * rr[2], f[0] * rr[1] - f[1] * rr[0]];
    const a = dot(n, rr);
    const b = dot(n, sv);
    const l = Math.sqrt(a * a + b * b) || 1;
    // sin φ = b / l, replié : φf = asin(sin φ), en radians ; arcsin par l'identité de la tangente (b / |a|) pour rester stable.
    const phif = Math.atan2(b / l, Math.abs(a) / l);
    const th = -(1 - PART_ROUTE) * phif * poids;
    const c = Math.cos(th);
    const si = Math.sin(th);
    // Rodrigues : rotation de n autour de f d'un angle th (f ⟂ n).
    const fn: V3 = [f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]];
    const d = dot(f, n);
    return norme([n[0] * c + fn[0] * si + f[0] * d * (1 - c), n[1] * c + fn[1] * si + f[1] * d * (1 - c), n[2] * c + fn[2] * si + f[2] * d * (1 - c)]);
  }

  suivre(car: Cadre, dt: number): Vue {
    const kn = 1 - Math.exp(-SUIT_NORMALE * dt);
    const kf = 1 - Math.exp(-SUIT_AVANCE * dt);
    const kp = 1 - Math.exp(-SUIT_POSITION * dt);
    const nv: V3 = [car.nx, car.ny, car.nz];
    const fv: V3 = [car.fx, car.fy, car.fz];
    if (!this.pret) {
      this.n = nv;
      this.f = fv;
    } else {
      this.n = norme([this.n[0] + (nv[0] - this.n[0]) * kn, this.n[1] + (nv[1] - this.n[1]) * kn, this.n[2] + (nv[2] - this.n[2]) * kn]);
      this.f = norme([this.f[0] + (fv[0] - this.f[0]) * kf, this.f[1] + (fv[1] - this.f[1]) * kf, this.f[2] + (fv[2] - this.f[2]) * kf]);
    }
    const haut: V3 = this.mode === "lie" ? this.n : this.mode === "horizon" ? [0, 1, 0] : this.hautMixte();
    // Le haut de la caméra et le décalage derrière la voiture, perpendiculaires à l'avance (jamais dégénérés : à défaut, la normale de la route).
    let u = sans(haut, this.f);
    if (dot(u, u) < 1e-4) u = sans(this.n, this.f);
    u = norme(u);
    const recul = 6.2 + Math.min(3, car.v * 0.045);
    const but: V3 = [car.x - this.f[0] * recul + u[0] * 2.7, car.y - this.f[1] * recul + u[1] * 2.7, car.z - this.f[2] * recul + u[2] * 2.7];
    const visePrete = this.pret;
    if (!this.pret) this.p = but;
    else this.p = [this.p[0] + (but[0] - this.p[0]) * kp, this.p[1] + (but[1] - this.p[1]) * kp, this.p[2] + (but[2] - this.p[2]) * kp];
    this.pret = true;
    const c: V3 = [car.x + this.f[0] * 9 + this.n[0] * 0.9, car.y + this.f[1] * 9 + this.n[1] * 0.9, car.z + this.f[2] * 9 + this.n[2] * 0.9];
    // Le point visé, lissé (sauf à la première image et en changeant de mode).
    const kv = 1 - Math.exp(-SUIT_VISEE * dt);
    if (!visePrete) this.c = c;
    else this.c = [this.c[0] + (c[0] - this.c[0]) * kv, this.c[1] + (c[1] - this.c[1]) * kv, this.c[2] + (c[2] - this.c[2]) * kv];
    c[0] = this.c[0];
    c[1] = this.c[1];
    c[2] = this.c[2];
    const d = norme([c[0] - this.p[0], c[1] - this.p[1], c[2] - this.p[2]]);
    const uu = norme(sans(u, d));
    const v = this.vue;
    v.px = this.p[0];
    v.py = this.p[1];
    v.pz = this.p[2];
    v.cx = c[0];
    v.cy = c[1];
    v.cz = c[2];
    v.ux = uu[0];
    v.uy = uu[1];
    v.uz = uu[2];
    return v;
  }
}

/**
 * Le roulis à l'écran (rad) : de combien le haut du monde est penché dans l'image (0 = l'horizon est droit). `null` quand le regard est presque vertical (le haut du monde se projette
 * sur un point : l'angle n'a plus de sens).
 */
export function roulisALEcran(v: Vue): number | null {
  const d = norme([v.cx - v.px, v.cy - v.py, v.cz - v.pz]);
  const u: V3 = [v.ux, v.uy, v.uz];
  const w = sans([0, 1, 0], d);
  if (dot(w, w) < 0.04) return null;
  const droite: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Math.atan2(dot(w, droite), dot(w, u));
}

/** L'élévation du regard (rad, 0 = à l'horizontale, π/2 = vers le haut) : la vitesse à laquelle le ciel et le sol défilent à l'écran. */
export function elevationDuRegard(v: Vue): number {
  const d = norme([v.cx - v.px, v.cy - v.py, v.cz - v.pz]);
  return Math.asin(Math.max(-1, Math.min(1, d[1])));
}
