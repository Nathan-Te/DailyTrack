import { AdditiveBlending, DoubleSide, Mesh, MeshBasicMaterial, type BufferGeometry, type Scene } from "three";
import type { Gate } from "@cdj/sim";
import { Builder, type V3 } from "./meshKit";
import { tube } from "./scene/outils";
import { FX_DEFAUT, chiffreDecompte, claque, coupApres, dosageJoueur, ecartVolant, lueurPorte, serieSuivante, type ReglagesFx } from "./sensationsLogique";

// Lot TCG1 — les sensations de course : le grand décompte, les portiques de contrôle qui s'allument puis éclatent (vert en avance, rouge en retard), l'écart
// en grand qui rejoint sa plaque, la série de verts, le flash coloré, le coup de champ de vision du turbo, le flou de vitesse du super turbo. **Présentation
// seule** : ce module lit l'état de la voiture que `main.ts` lui donne, il n'écrit jamais dans la simulation. Rien n'est créé à chaque image (trois éléments
// de la page et deux maillages, créés une fois) ; tout bouge sur le temps de l'image (`dt`), donc s'arrête en pause et suit le pas à pas des tests.

/** L'arche gonflable des points de contrôle (`porteP`, scene/palier1.ts) : demi-ovale « carré » |x|⁴ + |y|⁴ = 1, mis à l'échelle par le maillage. */
/** L'arche unité (super-ellipse d'exposant 4, comme l'arche gonflable de `scene/palier1.ts`) : un tube de 40 tronçons, de la gauche (−1, 0) à la droite (1, 0) par (0, 1). */
function arche(): BufferGeometry {
  const g = new Builder();
  const p = (i: number): V3 => {
    const c = Math.cos((i / 40) * Math.PI);
    return [Math.sign(c) * Math.sqrt(Math.abs(c)), Math.sqrt(Math.sin((i / 40) * Math.PI)), 0];
  };
  for (let i = 1; i <= 40; i++) tube(g, p(i - 1), p(i), 0.12, 6, 0xffffff);
  return g.geometry();
}
/** Hauteur de l'arche gonflable (`ARCHE_H` de palier1.ts). */
const ARCHE_H = 8.5;
const AMBRE = 0xf2b544;
/** Lot TCG9 : les couleurs des jetons `--track-avance` et `--track-retard` (`@cdj/ui`) ; `test/sensations.test.ts` vérifie l'accord. */
export const VERT = 0x3fd46a;
export const ROUGE = 0xff5a4f;

export type Ton = "vert" | "rouge" | "neutre";

export class Sensations {
  /** Le dosage voulu (panneau `?debug&fx`, sinon les valeurs par défaut) ; `r` : celui qui s'applique (« Réduire les effets » compris). */
  base: ReglagesFx = { ...FX_DEFAUT };
  r: ReglagesFx = { ...FX_DEFAUT };
  private reduit = false;
  /** Série de points de contrôle en avance d'affilée. */
  serie = 0;
  /** Coup de champ de vision du turbo (degrés), ajouté par `main.ts`. */
  coup = 0;
  private readonly compte = Sensations.calque("compte");
  private readonly ecart = Sensations.calque("ecart-vol");
  private readonly serieEl = Sensations.calque("serie");
  private readonly flou = Sensations.calque("flou");
  private readonly lueur: Mesh;
  private readonly eclat: Mesh;
  private ageCompte = -1;
  private dureeCompte = 0;
  private ageEcart = -1;
  private ageSerie = -1;
  private ageEclat = -1;
  private flash = 0;
  private flouNiveau = 0;
  private vise: { dx: number; dy: number } = { dx: 0, dy: 0 };
  private temps = 0;
  private largeurEclat = 1;

  constructor(
    scene: Scene,
    private readonly flashEl: HTMLElement,
    private readonly plaque: HTMLElement,
  ) {
    const geo = arche();
    const mat = () => new MeshBasicMaterial({ color: AMBRE, transparent: true, opacity: 0, blending: AdditiveBlending, side: DoubleSide, depthWrite: false, toneMapped: false });
    this.lueur = new Mesh(geo, mat());
    this.eclat = new Mesh(geo, mat());
    for (const m of [this.lueur, this.eclat]) {
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = 2;
    }
    this.attach(scene);
  }

  private static calque(id: string): HTMLElement {
    const e = document.createElement("div");
    e.id = id;
    e.className = "hud";
    e.setAttribute("aria-hidden", "true");
    document.body.append(e);
    return e;
  }

  /** Le Salon change de scène : les deux maillages passent dans la nouvelle. */
  attach(scene: Scene) {
    scene.add(this.lueur, this.eclat);
  }

  /** Le dosage (panneau `?debug&fx`) et le réglage « Réduire les effets ». */
  doser(base: ReglagesFx, reduire: boolean) {
    this.base = base;
    this.reduit = reduire;
    this.r = dosageJoueur(base, reduire);
  }

  /** Nouvelle tentative, retour à l'accueil, rediffusion : tout s'éteint tout de suite (le recommencer instantané est sacré). */
  reset() {
    this.serie = 0;
    this.coup = 0;
    this.ageCompte = this.ageEcart = this.ageSerie = this.ageEclat = -1;
    this.flash = this.flouNiveau = 0;
    for (const e of [this.compte, this.ecart, this.serieEl, this.flou, this.flashEl]) e.style.opacity = "0";
    this.lueur.visible = this.eclat.visible = false;
  }

  private montrer(e: HTMLElement, texte: string, classe = "") {
    if (e.textContent !== texte) e.textContent = texte;
    e.className = `hud ${classe}`;
  }

  /** Le grand décompte : vrai s'il s'affiche (sinon `main.ts` garde l'ancienne annonce). */
  decompte(restant: number): boolean {
    if (this.r.decompte <= 0) return false;
    const texte = String(chiffreDecompte(restant));
    if (this.compte.textContent !== texte || this.ageCompte < 0) {
      this.montrer(this.compte, texte);
      this.ageCompte = 0;
      this.dureeCompte = 0.95;
    }
    return true;
  }

  /** « GO! » en très grand, avec un éclat ambre au bord de l'écran. */
  go(texte: string): boolean {
    this.eclair("neutre", this.r.eclatGo * 1.4);
    if (this.r.decompte <= 0) return false;
    this.montrer(this.compte, texte, "go");
    this.ageCompte = 0;
    this.dureeCompte = 0.9;
    return true;
  }

  /** Le flash du bord de l'écran, dans la couleur du passage. */
  eclair(ton: Ton, force: number) {
    if (force <= 0) return;
    this.flashEl.className = ton;
    this.flashEl.style.setProperty("--flash-bord", `${Math.round(8 + 14 * Math.min(2, force))}px`);
    this.flash = Math.min(1, force);
  }

  /**
   * Passage d'un point de contrôle (`devant` : en avance sur la référence ; `null` sans référence) : éclat du portique, flash, écart en grand, série.
   * Rend la série (le carillon monte avec elle).
   */
  pointDeControle(gate: Gate | undefined, devant: boolean | null, ecart: string | null, serieTexte: (n: number) => string): number {
    const ton: Ton = devant === null ? "neutre" : devant ? "vert" : "rouge";
    this.serie = serieSuivante(this.serie, devant);
    if (gate && this.r.eclatPorte > 0) {
      this.largeurEclat = this.poser(this.eclat, gate);
      (this.eclat.material as MeshBasicMaterial).color.setHex(ton === "vert" ? VERT : ton === "rouge" ? ROUGE : AMBRE);
      this.ageEclat = 0;
    }
    this.eclair(ton, this.r.flash);
    if (ecart && this.r.ecartGrand > 0) {
      this.montrer(this.ecart, ecart, ton);
      this.ageEcart = 0;
      // La plaque du point de contrôle : où l'écart va se poser (une mesure par passage, pas par image).
      const p = this.plaque.getBoundingClientRect();
      this.vise = p.width > 0 ? { dx: p.left + p.width / 2 - innerWidth / 2, dy: p.top + p.height / 2 - innerHeight * 0.3 } : { dx: 0, dy: 0 };
    }
    if (this.r.serie > 0 && this.serie >= this.r.serie) {
      this.montrer(this.serieEl, serieTexte(this.serie));
      this.ageSerie = 0;
    }
    return this.serie;
  }

  /** Entrée d'un turbo (front montant) : un coup de champ de vision. */
  turbo() {
    this.coup = Math.max(this.coup, this.r.coupTurbo);
  }

  private poser(m: Mesh, g: Gate): number {
    const w = 1.08 * g.halfWidth + 2.4;
    m.position.set(g.x, g.y - 0.3, g.z);
    m.rotation.set(0, Math.atan2(g.fx, g.fz), 0);
    m.scale.set(w, ARCHE_H + 0.3, w);
    m.visible = true;
    return w;
  }

  /** Une image : `prochaine` est le portique visé (sa lueur monte à l'approche), `superTurbo` allume le flou du bord de l'écran. */
  frame(dt: number, x: number, z: number, prochaine: Gate | undefined, superTurbo: boolean, enCourse: boolean) {
    this.temps += dt;
    this.coup = coupApres(this.coup, dt);
    // Le grand décompte et le « GO! ».
    if (this.ageCompte >= 0) {
      this.ageCompte += dt;
      const c = claque(this.ageCompte, this.dureeCompte, this.compte.classList.contains("go") ? 2.4 : 1.9);
      this.compte.style.transform = `translate(-50%,-50%) scale(${(c.echelle * this.r.decompte).toFixed(3)})`;
      this.compte.style.opacity = c.opacite.toFixed(2);
      if (this.ageCompte >= this.dureeCompte) this.ageCompte = -1;
    }
    // L'écart en grand, puis son vol jusqu'à la plaque.
    if (this.ageEcart >= 0) {
      this.ageEcart += dt;
      const e = ecartVolant(this.ageEcart, this.r.ecartGrand);
      if (!e) {
        this.ageEcart = -1;
        this.ecart.style.opacity = "0";
      } else {
        this.ecart.style.transform = `translate(calc(-50% + ${(this.vise.dx * e.vol).toFixed(1)}px),calc(-50% + ${(this.vise.dy * e.vol).toFixed(1)}px)) scale(${e.echelle.toFixed(3)})`;
        this.ecart.style.opacity = e.opacite.toFixed(2);
      }
    }
    if (this.ageSerie >= 0) {
      this.ageSerie += dt;
      const c = claque(this.ageSerie, 1.3, 1.5);
      this.serieEl.style.transform = `translate(-50%,-50%) scale(${c.echelle.toFixed(3)}) rotate(-4deg)`;
      this.serieEl.style.opacity = c.opacite.toFixed(2);
      if (this.ageSerie >= 1.3) this.ageSerie = -1;
    }
    // Le flash du bord de l'écran.
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 2.4);
      this.flashEl.style.opacity = this.flash.toFixed(2);
    }
    // Le flou de vitesse du super turbo : il monte vite, retombe moins vite ; les traînées tremblent un peu (motion).
    const flouVise = enCourse && superTurbo ? this.r.flou : 0;
    if (flouVise > 0 || this.flouNiveau > 0) {
      this.flouNiveau += (flouVise - this.flouNiveau) * (1 - Math.exp(-(flouVise > this.flouNiveau ? 9 : 4) * dt));
      if (this.flouNiveau < 0.01 && flouVise === 0) this.flouNiveau = 0;
      this.flou.style.opacity = this.flouNiveau.toFixed(2);
      this.flou.style.transform = `rotate(${(((this.temps * 97) % 1) * 4).toFixed(2)}deg) scale(${(1 + 0.04 * Math.sin(this.temps * 40)).toFixed(3)})`;
    }
    // Le portique visé s'allume à l'approche (et respire de plus en plus vite).
    const lueur = enCourse && prochaine?.kind === "checkpoint" ? lueurPorte(Math.hypot(prochaine.x - x, prochaine.z - z)) * this.r.lueurPorte : 0;
    if (lueur > 0.01 && prochaine) {
      this.poser(this.lueur, prochaine);
      (this.lueur.material as MeshBasicMaterial).opacity = Math.min(1, lueur * (0.55 + 0.25 * Math.sin(this.temps * (4 + 8 * lueur))));
    } else this.lueur.visible = false;
    // L'éclat du portique passé : il grandit et s'efface en 0,6 s.
    if (this.ageEclat >= 0) {
      this.ageEclat += dt;
      const k = this.ageEclat / 0.6;
      if (k >= 1) {
        this.ageEclat = -1;
        this.eclat.visible = false;
      } else {
        const s = 1 + 0.5 * k;
        this.eclat.scale.set(this.largeurEclat * s, (ARCHE_H + 0.3) * s, this.largeurEclat * s);
        (this.eclat.material as MeshBasicMaterial).opacity = Math.min(1, this.r.eclatPorte) * (1 - k) * (1 - k);
      }
    }
  }

  /** Pour l'outil `?debug` (`__cdj.sensations`). */
  etat() {
    return { serie: this.serie, coup: this.coup, flou: this.flouNiveau, lueur: this.lueur.visible, eclat: this.eclat.visible, compte: this.compte.textContent, reduit: this.reduit, r: this.r };
  }
}
