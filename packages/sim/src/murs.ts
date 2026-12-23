import { DT } from "./constants";
import { cos, sin } from "./math";
import type { CarInput, CarState } from "./car";
import { installerMoteurMurs, type MursCourse } from "./moteurMurs";
import type { RaceState } from "./race";
import { PARAMS_MUR, PARAMS_RUBAN, atan2, construireRuban, creerPoint, creerVoiture, pointRuban, pasRuban, poserSur, volantRuban, type ParamsRuban, type Piece, type Ruban, type VoitureRuban } from "./ruban";
import { NO_GROUND, dirX, dirZ, type Dir, type SectionMur, type Track } from "./track";
import { createSurface } from "./world";

/**
 * Lot TM4 — **le moteur des murs** : la voiture roule sur le champ de hauteurs (`stepCar`) et, quand elle franchit le plan d'entrée d'une section de mur du circuit (`track.murs`), passe sur le ruban
 * de cette section (`pasRuban`, `ruban.ts`) ; elle en sort à l'autre bout (route plate, `stepCar` reprend) ou en décrochant (vol : le ruban la rattrape s'il le peut, sinon `stepCar`, qui la perd dans le vide).
 * Ce fichier et le ruban sont chargés **à la demande** (`await import(…/murs)` puis `installerMurs()`), seulement pour un circuit qui a des murs : la course n'en voit que `moteurMurs.ts`.
 * Aucun `Math.sin` ni `Math.cos` ici : le cap se lit avec l'`atan2` maison du ruban (déterminisme, comme le reste de la simulation).
 */

/** Hauteur (m) sous laquelle un vol au-dessus de la route est repris par `stepCar` : la voiture va se poser. */
const REPRISE_HAUTEUR = 1;
/** Un vol qui dure plus longtemps (pas) est repris par `stepCar` (il va tomber dans le vide). */
const VOL_MAX = 240;
/** Décalage de hauteur (m) toléré entre la voiture et la route à l'entrée d'un mur. */
const ENTREE_HAUTEUR = 0.6;
/** La même, pour une voiture en l'air (m) : plus haut, elle survole vraiment la section. */
const ENTREE_VOL = 2.5;

const surface = createSurface();

/** Lot TCG11 — la section d'un looping : une courbe en travers de 8 m, la boucle (décalée de 16 m de l'autre côté), la courbe qui ramène sur l'axe. */
const ENTREE_BOUCLE = 64;
const DECAL_BOUCLE = 8;

const piecesDe = (m: SectionMur): Piece[] => {
  if (m.boucle === undefined) return [{ t: "murBloc", l: m.l, virage: m.virage, roulis: m.roulis, montee: m.montee, descente: m.descente }];
  const d = m.boucle * DECAL_BOUCLE;
  // la boucle avance de 35,44 m (mesuré, R = 18) : la dernière droite complète la section
  return [{ t: "droit", l: ENTREE_BOUCLE, decal: -d }, { t: "looping", rayon: m.rayon, decalage: 2 * d }, { t: "droit", l: m.l - ENTREE_BOUCLE - 35.5, decal: -d }];
};

const rubanDe = (m: SectionMur): Ruban => construireRuban(piecesDe(m), [], { dir: m.dir, x: m.x, y: m.y, z: m.z }, m.largeur);

/** Les réglages d'une section : les murs roulent sur le modèle dynamique, un looping sur le modèle de l'essai TM3 (celui des murs décrocherait en haut de la boucle). */
const reglagesDe = (m: SectionMur): Readonly<ParamsRuban> => (m.boucle === undefined ? PARAMS_MUR : PARAMS_RUBAN);

const cache = new WeakMap<Track, readonly Ruban[]>();

/** Les rubans des sections de mur d'un circuit (construits une fois par circuit). */
export function rubansDuCircuit(track: Track): readonly Ruban[] {
  let r = cache.get(track);
  if (!r) {
    r = (track.murs ?? []).map(rubanDe);
    cache.set(track, r);
  }
  return r;
}

/** De la voiture du ruban à celle de la course (la position, la vitesse et la caisse : `race.car` reste la seule voiture que voient le rendu, le chrono et l'empreinte). */
const point = creerPoint();

function versLaCourse(v: VoitureRuban, car: CarState, r?: Ruban, capBoucle?: number): void {
  // Au sol, le cap de la voiture est celui qu'elle a **avant** l'inclinaison de la route : le cap de la route (sa tangente, horizontale) plus le cap sur le ruban. Le rendu couche la voiture
  // sur le mur par la normale, puis tourne le nez dans ce plan par ce cap : projeter l'avance réelle sur l'horizontale perdrait le virage (le nez ne tournerait plus quand il monte ou descend le mur).
  let yaw = atan2(v.fx, v.fz);
  if (capBoucle !== undefined && v.mode === 0) {
    // Lot TCG11 : dans la boucle, la tangente pointe en arrière et à la verticale ; le cap de la voiture reste celui de la section (le rendu lit le repère du ruban).
    yaw = capBoucle + v.psi;
    if (yaw > Math.PI) yaw -= 2 * Math.PI;
    else if (yaw < -Math.PI) yaw += 2 * Math.PI;
  } else if (r !== undefined && v.mode === 0) {
    pointRuban(r, v.s, 0, point);
    yaw = atan2(point.tx, point.tz) + v.psi;
    if (yaw > Math.PI) yaw -= 2 * Math.PI;
    else if (yaw < -Math.PI) yaw += 2 * Math.PI;
  }
  let dy = yaw - car.yaw;
  if (dy > Math.PI) dy -= 2 * Math.PI;
  else if (dy < -Math.PI) dy += 2 * Math.PI;
  car.yawRate = dy / DT;
  car.yaw = yaw;
  car.x = v.x;
  car.y = v.y;
  car.z = v.z;
  car.vx = v.vx;
  car.vy = v.vy;
  car.vz = v.vz;
  car.steer = v.steer;
  car.tick = v.tick;
  car.boost = v.boost;
  car.pitch = v.tangage;
  car.pitchRate = 0;
  car.roll = v.roulis;
  car.rollRate = 0;
  car.grounded = v.mode === 0 ? 1 : 0;
  car.air = v.mode === 0 ? 0 : v.air;
  car.drift = v.drift;
  car.nx = v.nx;
  car.ny = v.ny;
  car.nz = v.nz;
}

/** Sortie du ruban vers `stepCar`, au sol (le bout de la section : route plate, roulis nul) ou en vol (la vitesse en 3D est gardée). */
function sortie(v: VoitureRuban, car: CarState, auSol: boolean): void {
  versLaCourse(v, car);
  car.nx = 0;
  car.ny = 1;
  car.nz = 0;
  if (auSol) {
    car.vy = 0;
    car.grounded = 1;
    car.air = 0;
  } else {
    car.grounded = 0;
    car.air = 1;
  }
}

const capDe = (m: SectionMur): number | undefined => (m.boucle === undefined ? undefined : atan2(dirX(m.dir), dirZ(m.dir)));

function creer(track: Track): MursCourse {
  const sections = track.murs ?? [];
  const rubans = rubansDuCircuit(track);
  const v = creerVoiture();
  const etat: MursCourse = {
    rubans,
    section: -1,
    car: v,
    pas(race: RaceState, input: CarInput): boolean {
      if (etat.section < 0) return false;
      const r = rubans[etat.section]!;
      const car = race.car;
      v.tick = car.tick;
      if (v.mode === 1) {
        // Vol : si la route est là, sous la voiture (le porche d'un bout de section, la route d'après), ou si elle est perdue, `stepCar` reprend.
        race.world.sample(v.x, v.z, surface);
        const reprise = (surface.height > NO_GROUND && v.y - surface.height < REPRISE_HAUTEUR && v.vy <= 0) || v.y < race.world.voidY || v.air > VOL_MAX;
        if (reprise) {
          sortie(v, car, false);
          etat.section = -1;
          return false;
        }
      }
      const m = sections[etat.section]!;
      pasRuban(v, input, r, race.params, reglagesDe(m));
      if (v.mode === 1 && v.decroche === 3) {
        // Le bout du ruban : la route plate continue (le roulis est nul) ; `stepCar` prend la voiture au sol.
        sortie(v, car, true);
        etat.section = -1;
        return true;
      }
      versLaCourse(v, car, r, capDe(m));
      return true;
    },
    entree(race: RaceState, px: number, pz: number): void {
      const car = race.car;
      for (let k = 0; k < sections.length; k++) {
        const m = sections[k]!;
        const fx = dirX(m.dir);
        const fz = dirZ(m.dir);
        const lx = dirX(((m.dir + 1) & 3) as Dir);
        const lz = dirZ(((m.dir + 1) & 3) as Dir);
        const s0 = (px - m.x) * fx + (pz - m.z) * fz;
        const s1 = (car.x - m.x) * fx + (car.z - m.z) * fz;
        if (s0 >= 0 || s1 < 0) continue;
        const w = (car.x - m.x) * lx + (car.z - m.z) * lz;
        if (w > m.largeur / 2 || w < -m.largeur / 2) continue;
        // Lot TCG11 : une voiture encore en l'air après une bosse est prise aussi (sinon elle traverse la section, sans route sous elle).
        const hauteur = car.y - m.y;
        if (hauteur < -ENTREE_HAUTEUR || hauteur > (car.grounded === 0 ? ENTREE_VOL : ENTREE_HAUTEUR)) continue;
        const vt = car.vx * fx + car.vz * fz;
        if (vt <= 0) continue;
        // La voiture garde son nez et sa glisse : vitesse le long du nez `u` et vers sa gauche `vl`, cap contre l'axe de la section, lacet et dérapage.
        const nx = sin(car.yaw);
        const nz = cos(car.yaw);
        const u = car.vx * nx + car.vz * nz;
        const vl = car.vx * nz - car.vz * nx;
        const psi = atan2(nx * lx + nz * lz, nx * fx + nz * fz);
        // la pose (position, repère, vitesse) se lit sur le ruban ; le volant, le chrono et la plaque en cours viennent de la voiture
        poserSur(v, rubans[k]!, s1, u, w, psi, vl, car.yawRate, car.drift);
        v.steer = car.steer;
        v.dyn = m.boucle === undefined;
        v.roulis = car.roll;
        v.tangage = car.pitch;
        v.tick = car.tick;
        v.boost = car.boost;
        etat.section = k;
        versLaCourse(v, car, rubans[k]!, capDe(m));
        return;
      }
    },
    volant(params): number | null {
      return etat.section >= 0 && v.mode === 0 ? volantRuban(v, rubans[etat.section]!, params) : null;
    },
    reprise(): void {
      etat.section = -1;
      v.mode = 0;
    },
  };
  return etat;
}

/** Branche le moteur des murs sur la course : à appeler une fois, avant de créer la course d'un circuit qui a des murs (le jeu le charge à la demande, le serveur au démarrage). */
export function installerMurs(): void {
  installerMoteurMurs(creer);
}
