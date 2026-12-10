import { Group } from "three";
import { DEFAULT_CAR_PARAMS, steerLimit, wrapAngle, type Medal, type Medals } from "@cdj/sim";
import type { CarModel, WheelPose } from "../carMesh";
import type { CarPose } from "../carPose";
import type { NameLabel } from "../salonGhosts";
import { MEDAILLES, pasArriveeFantome, pasDuFantome } from "./campagneLogique";

// Lot TCG4 — les fantômes des médailles : la course du pilote automatique (sa trajectoire, calculée une fois par le fil de travail : `trajectoirePilote`, circuitCalc.ts)
// rejouée **ralentie ou accélérée au temps de chaque médaille** (Bronze, Argent, Or, Diamant). **Aucune physique** : une pose lue dans la trajectoire, à l'avancée que
// donne le temps de la course (`pasDuFantome`). Chaque fantôme est la civile translucide (la version simple des fantômes du Salon), teintée de la couleur de sa médaille
// (jetons `--dj-bronze`, `--dj-argent`, `--dj-or`, `--dj-diamant` du socle) et nommée au-dessus. Présentation seule : rien ici ne touche à la course du joueur.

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
  ms: number;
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
  private readonly n: number;

  constructor(
    private readonly traj: Float32Array,
    private readonly pas: number,
    private readonly piloteMs: number,
    seuils: Medals,
    private readonly nom: (m: Medal) => string,
    outils: OutilsFantomes,
  ) {
    this.n = Math.floor(traj.length / pas);
    this.fantomes = MEDAILLES.map((medaille) => {
      const couleur = couleurMedaille(medaille);
      const modele = outils.modele(couleur);
      const etiquette = outils.etiquette();
      modele.group.add(etiquette.sprite);
      modele.group.visible = false;
      this.group.add(modele.group);
      return { medaille, ms: seuils[medaille], modele, pose: outils.pose(), roue: { forward: 0, steerAngle: 0, braking: false, droop: [0, 0, 0, 0], dt: 0 }, etiquette, couleur, actif: true };
    });
  }

  /** Le dernier pas de la trajectoire (l'arrivée du pilote). */
  get pasPilote(): number {
    return Math.max(0, this.n - 1);
  }

  /** Les fantômes qui roulent : ceux des médailles pas encore gagnées (et aucun si le joueur les a coupés). */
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

  /** L'avancée (pas du pilote) du fantôme d'une médaille au pas `tick` de la course. */
  avancee(m: Medal, tick: number): number {
    return pasDuFantome(tick, this.pasPilote, this.piloteMs, this.fantomes[MEDAILLES.indexOf(m)]!.ms);
  }

  /** Place les fantômes au pas `tick` (fractionnaire : interpolé) de la course ; `dt` : secondes de l'image. */
  place(tick: number, dt: number, oeil: Oeil): void {
    const pasParSeconde = 120;
    for (const f of this.fantomes) {
      const fin = pasArriveeFantome(this.pasPilote, this.piloteMs, f.ms);
      const visible = f.actif && tick < fin + EFFACE_APRES_S * pasParSeconde && this.n > 1;
      if (!visible) {
        f.modele.group.visible = false;
        continue;
      }
      const a = this.avancee(f.medaille, tick);
      const i = Math.min(this.n - 2, Math.floor(a));
      const k = a - i;
      const p = i * this.pas;
      const q = p + this.pas;
      const T = this.traj;
      const lerp = (j: number) => T[p + j]! + (T[q + j]! - T[p + j]!) * k;
      const g = f.modele.group;
      g.position.set(lerp(0), lerp(1), lerp(2));
      f.pose.follow(lerp(6), lerp(7), lerp(8), dt);
      f.pose.apply(g, lerp(4), T[p + 3]! + wrapAngle(T[q + 3]! - T[p + 3]!) * k, lerp(5));
      f.roue.forward = lerp(9);
      f.roue.steerAngle = -lerp(10) * steerLimit(f.roue.forward, DEFAULT_CAR_PARAMS);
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
  etat(): { medaille: Medal; actif: boolean; visible: boolean; couleur: string }[] {
    return this.fantomes.map((f) => ({ medaille: f.medaille, actif: f.actif, visible: f.modele.group.visible, couleur: `#${f.couleur.toString(16).padStart(6, "0")}` }));
  }
}
