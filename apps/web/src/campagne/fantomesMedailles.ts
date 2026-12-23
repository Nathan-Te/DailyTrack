import { Group } from "three";
import { DEFAULT_CAR_PARAMS, forwardSpeed, steerLimit, wrapAngle, type Medal, type Track } from "@cdj/sim";
import type { CarModel, WheelPose } from "../carMesh";
import type { CarPose } from "../carPose";
import { moduleMurs } from "../murs/charge";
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

/** Distance (m, au sol) en deçà de laquelle deux étiquettes se chevauchent : la plus lente monte d'un étage (lot TCG5). */
export const ECART_ETIQUETTES_M = 6;

/**
 * Lot TCG5 (retouche de TCG4b) : l'étage de l'étiquette de chaque fantôme (0 = à sa place), pour que les noms ne se chevauchent pas quand les voitures sont proches
 * (au départ, les quatre partent ensemble). Dans l'ordre donné, chacun prend le plus bas étage qu'aucun fantôme déjà placé à moins de `ecart` mètres n'occupe ;
 * `null` : fantôme caché, sans étage.
 */
export function etagesEtiquettes(positions: readonly ({ x: number; z: number } | null)[], ecart = ECART_ETIQUETTES_M): number[] {
  const etages: number[] = [];
  positions.forEach((p, i) => {
    if (!p) return void (etages[i] = 0);
    const pris = new Set<number>();
    for (let j = 0; j < i; j++) {
      const q = positions[j];
      if (q && Math.hypot(p.x - q.x, p.z - q.z) < ecart) pris.add(etages[j]!);
    }
    let e = 0;
    while (pris.has(e)) e++;
    etages[i] = e;
  });
  return etages;
}

interface Fantome {
  medaille: Medal;
  modele: CarModel;
  pose: CarPose;
  roue: WheelPose;
  etiquette: NameLabel;
  couleur: number;
  /** Le fantôme roule (médaille pas encore gagnée, fantômes montrés). */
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

  /** Le fantôme de cette médaille existe (sa course est lisible). */
  a(m: Medal): boolean {
    return !!this.courses.course(m);
  }

  /** La voiture de la course d'un fantôme (au dernier `place`), visible ou non. */
  position(m: Medal): { x: number; y: number; z: number } | null {
    return this.courses.course(m)?.race.car ?? null;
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
      if (c.race.murs) moduleMurs()?.orienterDansLaBoucle(c.race.track, g, a, f.pose); // lot TCG11
      f.roue.forward = forwardSpeed(a);
      f.roue.steerAngle = -a.steer * steerLimit(f.roue.forward, DEFAULT_CAR_PARAMS);
      f.roue.dt = dt;
      f.modele.update(f.roue);
      const dist = Math.hypot(g.position.x - oeil.x, g.position.y - oeil.y, g.position.z - oeil.z);
      g.visible = dist >= oeil.clearance;
      f.etiquette.set(this.nom(f.medaille), f.couleur);
      f.etiquette.place(dist, oeil.pixelAtOneMeter, LABEL_NEAR);
    }
    // Les étiquettes de fantômes proches s'empilent (un étage = la hauteur de l'étiquette, un peu plus) au lieu de se chevaucher.
    const etages = etagesEtiquettes(this.fantomes.map((f) => (f.modele.group.visible && f.etiquette.sprite.visible ? f.modele.group.position : null)));
    this.fantomes.forEach((f, i) => {
      if (etages[i]) f.etiquette.sprite.position.y += etages[i]! * f.etiquette.sprite.scale.y * 1.15;
    });
    this.etagesVus = etages;
  }

  /** Les étages des étiquettes à la dernière image (essais). */
  private etagesVus: number[] = [];

  /** Les fantômes ne se voient pas (Garage, écran de la campagne) ; `place` les remontre. */
  cacher(): void {
    for (const f of this.fantomes) f.modele.group.visible = false;
  }

  /** L'état, pour les essais (`__cdj.campagne`). */
  etat(): { medaille: Medal; actif: boolean; visible: boolean; couleur: string; pas: number; arriveeMs: number; etage: number }[] {
    return this.fantomes.map((f, i) => {
      const c = this.courses.course(f.medaille)!;
      return { medaille: f.medaille, actif: f.actif, visible: f.modele.group.visible, couleur: `#${f.couleur.toString(16).padStart(6, "0")}`, pas: c.race.car.tick, arriveeMs: c.race.finishMs, etage: this.etagesVus[i] ?? 0 };
    });
  }
}
