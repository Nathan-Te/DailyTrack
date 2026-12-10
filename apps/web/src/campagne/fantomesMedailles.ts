import { Group } from "three";
import { DEFAULT_CAR_PARAMS, forwardSpeed, steerLimit, wrapAngle, type Medal, type Track } from "@cdj/sim";
import type { CarModel, WheelPose } from "../carMesh";
import type { CarPose } from "../carPose";
import type { NameLabel } from "../salonGhosts";
import { MEDAILLES } from "./campagneLogique";
import { CoursesMedailles } from "./coursesMedailles";

// Lot TCG4 — les fantômes des médailles (Bronze, Argent, Or, Diamant). **Lot TCG4b : chacun est une vraie course de la simulation** (une rediffusion figée, cherchée hors ligne :
// `campagne-fantomes/` de `@cdj/sim`), rejouée **au même pas que la course du joueur** (`CoursesMedailles`, comme les fantômes du classement) : ils partent ensemble au « GO! »,
// puis se séparent selon leur pilotage ; aucun n'accélère mieux que la voiture. Chaque fantôme est la civile translucide (la version simple des fantômes du Salon), teintée de la
// couleur de sa médaille (jetons `--dj-bronze`, `--dj-argent`, `--dj-or`, `--dj-diamant` du socle) et nommée au-dessus. Présentation seule : rien ici ne touche à la course du joueur.

/**
 * Les outils prêtés par le jeu (comme au tutoriel) : un module que le premier chargement importe déjà (la pose, le modèle du fantôme), importé aussi d'ici, serait
 * sorti de son morceau par l'empaqueteur (mesuré : +1,2 Ko au premier chargement) ; l'étiquette vient du morceau du Salon (`salonBundle`, chargé à la demande).
 */
export interface OutilsFantomes {
  pose: () => CarPose;
  modele: (couleur: number) => CarModel;
  etiquette: () => NameLabel;
}

/** Le pas (s) après l'arrivée d'un fantôme où il s'efface (comme ceux du Salon). */
const EFFACE_APRES_S = 2;
const LABEL_NEAR = 9;

const JETON: Record<Medal, string> = { bronze: "--dj-bronze", silver: "--dj-argent", gold: "--dj-or", author: "--dj-diamant" };

/** La couleur d'une médaille, lue dans les jetons du socle (aucune couleur écrite ici) ; blanc si la feuille n'est pas là. */
export function couleurMedaille(m: Medal): number {
  const v = typeof getComputedStyle === "function" ? getComputedStyle(document.documentElement).getPropertyValue(JETON[m]).trim() : "";
  const hex = /^#([0-9a-f]{6})$/i.exec(v);
  return hex ? parseInt(hex[1]!, 16) : 0xffffff;
}

interface Fantome {
  medaille: Medal;
  modele: CarModel;
  pose: CarPose;
  roue: WheelPose;
  etiquette: NameLabel;
  couleur: number;
  /** Le fantôme roule (médaille pas encore gagnée, fantômes voulus). */
  actif: boolean;
}

export interface Oeil {
  x: number;
  y: number;
  z: number;
  pixelAtOneMeter: number;
  /** Vue capot : un fantôme plus près de l'œil n'est pas dessiné. */
  clearance: number;
}

export class FantomesMedailles {
  readonly group = new Group();
  private readonly fantomes: Fantome[];
  private readonly courses: CoursesMedailles;

  constructor(
    track: Track,
    replays: Partial<Record<Medal, string>>,
    private readonly nom: (m: Medal) => string,
    outils: OutilsFantomes,
  ) {
    this.courses = new CoursesMedailles(track, replays, MEDAILLES);
    // Un fantôme par course lisible (le fichier des fantômes manque : aucun, la course se joue sans eux).
    this.fantomes = this.courses.courses.map(({ medaille }) => {
      const couleur = couleurMedaille(medaille);
      const modele = outils.modele(couleur);
      const etiquette = outils.etiquette();
      modele.group.add(etiquette.sprite);
      modele.group.visible = false;
      this.group.add(modele.group);
      return { medaille, modele, pose: outils.pose(), roue: { forward: 0, steerAngle: 0, braking: false, droop: [0, 0, 0, 0], dt: 0 }, etiquette, couleur, actif: true };
    });
  }

  /** Les fantômes qui roulent : ceux des médailles pas encore gagnées (et aucun si le joueur les a coupés). Ils repartent de la ligne avec la course suivante. */
  activer(actives: ReadonlySet<Medal>): void {
    for (const f of this.fantomes) {
      f.actif = actives.has(f.medaille);
      f.pose.reset();
      if (!f.actif) f.modele.group.visible = false;
    }
  }

  actifs(): Medal[] {
    return this.fantomes.filter((f) => f.actif).map((f) => f.medaille);
  }

  /** La voiture d'un fantôme (position interpolée) au dernier `place`, ou `null`. */
  position(m: Medal): { x: number; y: number; z: number } | null {
    const f = this.fantomes.find((x) => x.medaille === m);
    return f ? f.modele.group.position : null;
  }

  /**
   * Avance les courses jusqu'au pas `pas` de la course du joueur (`race.car.tick` : un pas plus petit les fait repartir de la ligne) et place les fantômes, interpolés de `alpha`
   * entre le pas précédent et celui-ci, comme la voiture du joueur ; `dt` : secondes de l'image.
   */
  place(pas: number, alpha: number, dt: number, oeil: Oeil): void {
    this.courses.avancer(pas);
    for (const f of this.fantomes) {
      const c = this.courses.course(f.medaille)!;
      const g = f.modele.group;
      if (!f.actif || c.apresArrivee >= EFFACE_APRES_S * 120) {
        g.visible = false;
        continue;
      }
      const a = c.race.car;
      const p = c.previous;
      g.position.set(p.x + (a.x - p.x) * alpha, p.y + (a.y - p.y) * alpha, p.z + (a.z - p.z) * alpha);
      f.pose.follow(a.nx, a.ny, a.nz, dt);
      f.pose.apply(g, p.pitch + (a.pitch - p.pitch) * alpha, p.yaw + wrapAngle(a.yaw - p.yaw) * alpha, p.roll + (a.roll - p.roll) * alpha);
      f.roue.forward = forwardSpeed(a);
      f.roue.steerAngle = -a.steer * steerLimit(f.roue.forward, DEFAULT_CAR_PARAMS);
      f.roue.dt = dt;
      f.modele.update(f.roue);
      const dist = Math.hypot(g.position.x - oeil.x, g.position.y - oeil.y, g.position.z - oeil.z);
      g.visible = dist >= oeil.clearance;
      f.etiquette.set(this.nom(f.medaille), f.couleur);
      f.etiquette.place(dist, oeil.pixelAtOneMeter, LABEL_NEAR);
    }
  }

  /** Les fantômes ne se voient pas (Garage, écran de la campagne) ; `place` les remontre. */
  cacher(): void {
    for (const f of this.fantomes) f.modele.group.visible = false;
  }

  /** L'état, pour les essais (`__cdj.campagne`). */
  etat(): { medaille: Medal; actif: boolean; visible: boolean; couleur: string; pas: number; arriveeMs: number }[] {
    return this.fantomes.map((f) => {
      const c = this.courses.course(f.medaille)!;
      return { medaille: f.medaille, actif: f.actif, visible: f.modele.group.visible, couleur: `#${f.couleur.toString(16).padStart(6, "0")}`, pas: c.race.car.tick, arriveeMs: c.race.finishMs };
    });
  }
}
