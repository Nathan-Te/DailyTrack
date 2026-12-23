import type { CarState, SectionMur, Track } from "@cdj/sim";
import { dirX, dirZ, type Dir } from "@cdj/sim";
import { Matrix4, Vector3, type Camera, type Object3D } from "three";
import type { CarPose } from "../carPose";
import { CameraRuban } from "../looping/cameraRuban";

// Lot TCG11 — l'image d'un looping de circuit (chargé avec les murs). Le champ de hauteurs et `CarPose` (cap + inclinaison) ne savent pas dire une voiture à l'envers : dans la section d'un
// looping, la caisse (la tienne, celles des fantômes) s'oriente par sa vitesse et sa normale, et la caméra passe en douceur sur celle de l'essai TM3 (`CameraRuban`, « mixte »). Présentation seule.

/** Demi-largeur (m) de l'emprise d'une section de looping (les deux branches, à 8 m de l'axe, et leur route de 14 m) et sa hauteur. */
const DEMI_EMPRISE = 16;
const HAUTEUR = 45;

/** La section de looping où se trouve le point, ou `null`. */
export function boucleEn(track: Track, x: number, y: number, z: number): SectionMur | null {
  for (const m of track.murs ?? []) {
    if (m.boucle === undefined) continue;
    const fx = dirX(m.dir);
    const fz = dirZ(m.dir);
    const s = (x - m.x) * fx + (z - m.z) * fz;
    const w = (x - m.x) * dirX(((m.dir + 1) & 3) as Dir) + (z - m.z) * dirZ(((m.dir + 1) & 3) as Dir);
    if (s >= 0 && s <= m.l && w >= -DEMI_EMPRISE && w <= DEMI_EMPRISE && y > m.y - 2 && y < m.y + HAUTEUR) return m;
  }
  return null;
}

const avant = new Vector3();
const haut = new Vector3();
const gauche = new Vector3();
const base = new Matrix4();

/** Oriente `obj` (et le « haut » de `pose`) dans un looping ; faux ailleurs (la pose ordinaire reste). */
export function orienterDansLaBoucle(track: Track, obj: Object3D, car: CarState, pose: CarPose): boolean {
  if (!boucleEn(track, obj.position.x, obj.position.y, obj.position.z)) return false;
  avant.set(car.vx, car.vy, car.vz);
  if (avant.lengthSq() < 4) return false;
  haut.set(car.nx, car.ny, car.nz).normalize();
  avant.addScaledVector(haut, -avant.dot(haut)).normalize();
  gauche.crossVectors(haut, avant);
  obj.quaternion.setFromRotationMatrix(base.makeBasis(gauche, haut, avant));
  pose.up.copy(haut);
  pose.cameraUp.copy(haut);
  return true;
}

const ruban = new CameraRuban();
let poids = 0;
const oeil = new Vector3();
const visee = new Vector3();
const regard = new Vector3();
const cible = new Vector3();

/** Après la caméra ordinaire : dans un looping, glisse vers la caméra du ruban (et en revient), en un quart de seconde environ. */
export function cameraBoucle(track: Track, camera: Camera, car: CarState, x: number, y: number, z: number, dt: number, capot: boolean): void {
  const dedans = !capot && boucleEn(track, x, y, z) !== null;
  poids += ((dedans ? 1 : 0) - poids) * (1 - Math.exp(-6 * dt));
  if (poids < 0.005) {
    poids = 0;
    ruban.reinit();
    return;
  }
  const v = Math.hypot(car.vx, car.vy, car.vz);
  const n = v > 1 ? v : 1;
  const vue = ruban.suivre({ x, y, z, fx: car.vx / n, fy: car.vy / n, fz: car.vz / n, nx: car.nx, ny: car.ny, nz: car.nz, v }, dt);
  camera.getWorldDirection(regard);
  cible.set(x, y, z).sub(camera.position);
  visee.copy(camera.position).addScaledVector(regard, cible.length() + 6);
  camera.position.lerp(oeil.set(vue.px, vue.py, vue.pz), poids);
  camera.up.lerp(oeil.set(vue.ux, vue.uy, vue.uz), poids).normalize();
  camera.lookAt(visee.lerp(oeil.set(vue.cx, vue.cy, vue.cz), poids));
}
