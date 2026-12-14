import { sectionAt, type Level } from "@cdj/jump-sim";
import type { FeelColors, Particles } from "./feel";
import type { FeelLevels } from "./settings";
import type { Shake } from "./fx";
import type { GameEvent } from "./events";
import { SHAKES } from "./camera";
import { t } from "./i18n";
import type { SoundSpec } from "./audioLogic";
import { FX_DEFAUT, claque, coupDeZoom, dansOuverture, demiTonsCarillon, dosageJoueur, passageDeMorceau, serieSuivante, TempsVu, versLEcran, zoomDeLArrivee, type ReglagesFx } from "./sensationsLogique";
import * as sons from "./sensationsSons";
import "./sensations.css";

// Lot JCG3 — les sensations de Daily Jump : le grand décompte et son « Partez ! », la poussière du saut et de la réception, l'éclat de la seconde voie, le trait du passage d'un morceau, l'écart
// en grand et la série aux points de passage, le record et l'arrivée (ralenti, confettis, foule), la mort lisible (image figée, court ralenti, anneau et nom de la cause, retour immédiat).
// **Présentation seule** : ce module lit ce que `main.ts` lui donne (événements, position, section), il n'écrit jamais dans `jump-sim`. **Le recommencer instantané est sacré** : `reset()` éteint
// tout (temps, calques, attente d'arrivée) à chaque nouvel essai. Rien n'est créé à chaque image (sept éléments de la page créés une fois ; les particules sont celles de `feel.ts`) ; tout bouge sur
// le temps de l'image : en pause, tout s'arrête. Chargé à la demande (un seul `import()` dans `main.ts`).

/** Les couleurs des éclats : l'ambre du départ, le bleu du Diamant d'une avance, la terre cuite d'un retard, le rouge d'un danger (la mort), le blanc de l'arrivée (les mêmes que les jetons de la charte, en CSS : `sensations.css`). */
export type Ton = "ambre" | "avance" | "retard" | "danger" | "blanc";

export interface DepsSensations {
  audio: { jouer(s: SoundSpec, gain?: number): void };
  particles: Particles;
  colors: FeelColors;
  shake: Shake;
  /** Les niveaux d'effets du joueur, relus à chaque usage (ils changent avec les réglages). */
  niveaux: () => FeelLevels;
  level: Level;
  /** Les voies lentes du niveau du jour (`zone` : colonne de l'ouverture ; `entryRow` : rangée de l'entrée). */
  routes: readonly { zone: number; entryRow: number }[];
  /** Faux sous `?debug` (sauf avec le panneau `fx`) : ni image figée, ni ralenti, ni attente d'arrivée — les tests enchaînent les morts et les arrivées. */
  temps: boolean;
  /** Est-on en partie ? Faux à l'accueil, en pause, en rediffusion, au carnage : rien ne se déclenche alors. */
  actif: () => boolean;
}

/** Ce que l'arrivée montre : « RECORD ! » ou « ARRIVÉE ! », et le temps dessous. */
export interface InfoArrivee {
  record: boolean;
  temps: string;
}

const MORT_DUREE = 0.9;
const ANNEAU_DUREE = 0.55;

export class Sensations {
  /** Le dosage voulu (panneau `?debug&fx`, sinon les valeurs par défaut) ; `r` : celui qui s'applique (« Réduire les effets » compris). */
  base: ReglagesFx = { ...FX_DEFAUT };
  r: ReglagesFx = { ...FX_DEFAUT };
  private reduit = false;
  /** Série de points de passage en avance d'affilée. */
  serie = 0;
  private readonly temps = new TempsVu();
  private readonly flash = Sensations.calque("fx-flash");
  private readonly grand = Sensations.calque("fx-grand");
  private readonly ecart = Sensations.calque("fx-ecart");
  private readonly serieEl = Sensations.calque("fx-serie");
  private readonly marque = Sensations.calque("fx-marque");
  private readonly anneau = Sensations.calque("fx-anneau");
  private readonly trait = Sensations.calque("fx-trait");
  private readonly decompteEl = document.getElementById("decompte");
  private flashNiveau = 0;
  private ageGrand = -1;
  private dureeGrand = 0;
  private ageEcart = -1;
  private ageSerie = -1;
  private ageMarque = -1;
  private ageAnneau = -1;
  private ageTrait = -1;
  private ageGo = -1;
  private ageDecompte = -1;
  private texteDecompte = "";
  private chiffre = 0;
  private derniereSection = -1;
  private dedans: boolean[] = [];
  private pauseVoie = 0;
  private attente: { age: number; duree: number; suite: () => void } | null = null;
  private sauter = false;
  private zoomArrivee = 1;
  private anneauA = { px: 0, py: 0 };
  private marqueA = { px: 0, py: 0 };
  private mort: { x: number; y: number } | null = null;
  private readonly surTouche = (): void => {
    if (this.attente) this.sauter = true;
  };

  constructor(private readonly d: DepsSensations) {
    this.dedans = d.routes.map(() => false);
    // Toute touche ou tout toucher coupe l'attente de l'arrivée (appliqué à l'image suivante : « Recommencer », lui, passe avant et reste instantané).
    for (const type of ["keydown", "pointerdown"] as const) window.addEventListener(type, this.surTouche, true);
  }

  private static calque(id: string): HTMLElement {
    const e = document.createElement("div");
    e.id = id;
    e.className = "fx";
    e.setAttribute("aria-hidden", "true");
    e.style.opacity = "0"; // éteint à la création (la feuille n'écrit aucune opacité : charte) ; l'animation la pose ensuite
    document.body.append(e);
    return e;
  }

  /** Le dosage (panneau `?debug&fx`) et le réglage « Réduire les effets ». */
  doser(base: ReglagesFx, reduire: boolean): void {
    this.base = base;
    this.reduit = reduire;
    this.r = dosageJoueur(base, reduire);
  }

  /** Nouvel essai, retour à l'accueil, rediffusion : tout s'éteint tout de suite (le recommencer instantané est sacré). */
  reset(): void {
    this.serie = 0;
    this.temps.clear();
    this.attente = null;
    this.sauter = false;
    this.ageGrand = this.ageEcart = this.ageSerie = this.ageMarque = this.ageAnneau = this.ageTrait = this.ageGo = this.ageDecompte = -1;
    this.flashNiveau = 0;
    this.derniereSection = -1;
    this.dedans.fill(false);
    this.pauseVoie = 0;
    this.chiffre = 0;
    this.texteDecompte = "";
    this.zoomArrivee = 1;
    this.mort = null;
    for (const e of [this.flash, this.grand, this.ecart, this.serieEl, this.marque, this.anneau, this.trait]) e.style.opacity = "0";
    this.decompteEl?.style.removeProperty("transform");
  }

  /** La mort est passée (reprise sur place ou au départ) : plus d'image figée ni de ralenti. */
  reapparition(): void {
    this.temps.clear();
  }

  /** Le facteur de temps de cette image (0 : figée, 1 : normale), pour `stepper.advance` et l'animation ; `dt` : temps réel. */
  echelleTemps(dt: number): number {
    return this.temps.echelle(dt);
  }

  /** Le facteur du champ de vision : < 1 resserre l'image (coup du départ, zoom de l'arrivée). */
  zoom(): number {
    return coupDeZoom(this.ageGo, this.r.coupGo) * this.zoomArrivee;
  }

  private vol(s: SoundSpec, gain: number): void {
    if (gain > 0) this.d.audio.jouer(s, gain);
  }

  /** Le flash du bord de l'écran, dans la couleur du moment. */
  eclair(ton: Ton, force: number): void {
    if (force <= 0) return;
    this.flash.className = `fx fx--${ton}`;
    this.flash.style.setProperty("--fx-bord", `${Math.round(10 + 16 * Math.min(2, force))}px`);
    this.flashNiveau = Math.min(1, force);
  }

  private mot(texte: string, classe: string, duree: number): void {
    this.grand.textContent = texte;
    this.grand.className = `fx fx--mot ${classe}`;
    this.ageGrand = 0;
    this.dureeGrand = duree;
  }

  // ——— Le départ ———

  /** Le chiffre du décompte (3, 2, 1 ; 0 : fini) à chaque pas : un bip quand il change. */
  decompte(chiffre: number): void {
    if (chiffre === this.chiffre) return;
    this.chiffre = chiffre;
    if (chiffre > 0) this.vol(sons.bip(chiffre), this.r.bip);
  }

  /** « Partez ! » : un souffle, un éclat ambre, un coup de zoom et un nuage de poussière sous les pieds (`cx`, `cy` : centre du personnage, en tuiles, y vers le bas). */
  go(cx: number, cy: number): void {
    this.vol(sons.go(), this.r.bip);
    this.eclair("ambre", this.r.eclatGo * 1.2);
    if (this.r.coupGo > 0) this.ageGo = 0;
    this.d.particles.emit({ x: cx, y: -(cy + 0.5), count: 14, angle: Math.PI / 2, spread: 1.5, vmin: 2, vmax: 7, life: 0.5, size: 0.2, gravity: 3, drag: 3.5, colors: this.d.colors.dust, jitter: 0.8 });
  }

  // ——— Les événements du jeu (la partie du joueur seulement) ———

  surEvenement(e: GameEvent): void {
    if (e.source !== "jeu" || !this.d.actif()) return;
    const x = e.x;
    const y = -e.y;
    const dust = { life: 0.45, size: 0.18, gravity: 3, drag: 4, colors: this.d.colors.dust };
    switch (e.kind) {
      case "saut": {
        // Le nuage du lot 8 (6 grains) est multiplié ; le surplus part en éventail un peu plus large.
        const plus = Math.round(6 * (this.r.saut - 1));
        if (plus > 0) this.d.particles.emit({ ...dust, x, y, count: plus, angle: Math.PI / 2, spread: 1.4, vmin: 1.5, vmax: 5, jitter: 0.6 });
        break;
      }
      case "atterrissage": {
        const n = Math.round(2 + 10 * e.intensity);
        const plus = Math.round(n * (this.r.atterrissage - 1));
        if (plus > 0) this.d.particles.emit({ ...dust, x, y, count: plus, angle: Math.PI / 2, spread: 1.45, vmin: 1 + 5 * e.intensity, vmax: 3 + 8 * e.intensity, jitter: 0.6 });
        // Une grosse réception se voit sur les côtés : deux jets de poussière rasants.
        if (e.intensity >= 0.4 && this.r.atterrissage > 1) {
          const k = Math.round((2 + 4 * e.intensity) * (this.r.atterrissage - 1));
          this.d.particles.emit({ ...dust, x: x - 0.3, y: y + 0.05, count: k, angle: Math.PI, spread: 0.18, vmin: 3, vmax: 7, jitter: 0.1 });
          this.d.particles.emit({ ...dust, x: x + 0.3, y: y + 0.05, count: k, angle: 0, spread: 0.18, vmin: 3, vmax: 7, jitter: 0.1 });
        }
        break;
      }
      case "mort":
        this.surMort(e.cause, x, y);
        break;
      default:
        break;
    }
  }

  /** La mort : une image figée, un court ralenti, un flash rouge, un anneau et le nom de la cause là où l'on est mort — puis le retour tout de suite (la simulation reprend seule). */
  private surMort(cause: string, x: number, y: number): void {
    this.vol(sons.mortPlus(), this.r.sonMort);
    this.eclair("danger", this.r.mortFlash);
    // La secousse de la mort (lot 14) est renforcée : toujours bornée par « Secousses de l'écran » (`niveaux().shake`).
    if (this.r.secousseMort > 1) this.d.shake.start(SHAKES.mortAmp * this.r.secousseMort * this.d.niveaux().shake, SHAKES.mortDur * 1.4);
    if (this.d.temps) {
      this.temps.figer(this.r.mortGel);
      this.temps.ralentir(this.r.mortRalenti, this.r.mortRalentiVitesse);
    }
    if (this.r.mortMarque > 0) {
      this.mort = { x, y };
      this.marque.textContent = t(`fx.mort.${cause}`);
      this.ageMarque = 0;
      this.ageAnneau = 0;
    }
  }

  // ——— Les points de passage ———

  /**
   * Un point de passage atteint. `devant` : en avance sur le record du jour (ou à égalité) ; `null` sans référence. `ecart` : l'écart signé déjà écrit (« −0,420 »), ou `null`.
   * Le flash prend la couleur du passage ; l'écart se lit en grand ; la série de points en avance fait monter le carillon.
   */
  pointDePassage(devant: boolean | null, ecart: string | null): void {
    if (!this.d.actif()) return;
    this.serie = serieSuivante(this.serie, devant);
    this.eclair(devant === null ? "ambre" : devant ? "avance" : "retard", this.r.flashPoint);
    if (devant === true) this.vol(sons.carillon(demiTonsCarillon(this.serie, this.r.carillonPas)), this.r.carillon);
    else if (devant === false) this.vol(sons.retard(), this.r.carillon);
    if (ecart && this.r.ecartGrand > 0) {
      this.ecart.textContent = ecart;
      this.ecart.className = `fx fx--ecart fx--${devant === null ? "ambre" : devant ? "avance" : "retard"}`;
      this.ageEcart = 0;
    }
    if (this.r.serie > 0 && this.serie >= this.r.serie) {
      this.serieEl.textContent = t("fx.serie", { n: this.serie });
      this.ageSerie = 0;
    }
  }

  // ——— L'arrivée ———

  /**
   * L'arrivée : un grand mot (« RECORD ! » ou « ARRIVÉE ! »), la fanfare et la foule, des confettis des deux bords de l'écran, un zoom. Avec `ralenti` > 0 (et hors outils d'essai), le monde
   * ralentit ; `suite` (le carnage, puis l'écran d'arrivée) est alors appelée à la fin — ou dès qu'une touche est pressée. Rend vrai si `suite` est reportée.
   */
  arrivee(info: InfoArrivee, vue: { x: number; y: number; halfW: number; halfH: number }, suite: () => void): boolean {
    this.mot(info.record ? t("fx.record") : t("fx.arrivee"), info.record ? "fx--record" : "fx--arrivee", Math.max(1.6, this.r.ralenti + 0.6));
    this.grand.dataset.temps = info.temps;
    this.vol(info.record ? sons.record() : sons.go(), this.r.fanfare);
    this.vol(sons.foule(), this.r.foule);
    this.eclair("blanc", this.r.eclatGo);
    // Confettis : deux jets qui partent des coins bas de l'écran vers le centre (en plus de la gerbe du lot 8, qui part du personnage).
    const n = Math.round(34 * this.r.confettis);
    if (n > 0) {
      const c = { life: 2.2, size: 0.22, gravity: -18, drag: 1.2, colors: this.d.colors.confetti, jitter: 0.6 };
      const bas = vue.y - vue.halfH * 0.85;
      this.d.particles.emit({ ...c, x: vue.x - vue.halfW * 0.92, y: bas, count: n, angle: 1.05, spread: 0.3, vmin: 11, vmax: 21 });
      this.d.particles.emit({ ...c, x: vue.x + vue.halfW * 0.92, y: bas, count: n, angle: Math.PI - 1.05, spread: 0.3, vmin: 11, vmax: 21 });
    }
    if (!this.d.temps || this.r.ralenti <= 0) return false;
    this.temps.ralentir(this.r.ralenti, this.r.ralentiVitesse);
    this.attente = { age: 0, duree: this.r.ralenti, suite };
    return true;
  }

  // ——— Une image ———

  /**
   * À chaque image (`dt` : temps réel) : les calques bougent, l'attente de l'arrivée avance, et les deux moments lus dans l'état — le passage d'un morceau, l'entrée de la seconde voie.
   * `cx`, `cy` : centre du personnage (tuiles, y vers le bas) ; `x` : sa position en unités de la simulation ; `vue` : le champ affiché (tuiles, y vers le haut).
   */
  frame(dt: number, o: { x: number; cx: number; cy: number; vivant: boolean; vue: { x: number; y: number; halfW: number; halfH: number } }): void {
    const largeur = window.innerWidth;
    const hauteur = window.innerHeight;
    // Le décompte : un chiffre qui claque à chaque changement (c'est l'élément du HUD, que `hud.decompte` écrit : on ne fait que le grossir).
    const dec = this.decompteEl;
    if (dec) {
      if (dec.hidden || this.r.decompte <= 0) {
        if (this.ageDecompte >= 0) dec.style.removeProperty("transform");
        this.ageDecompte = -1;
        this.texteDecompte = "";
      } else {
        const go = dec.classList.contains("decompte--go");
        if (dec.textContent !== this.texteDecompte) {
          this.texteDecompte = dec.textContent ?? "";
          this.ageDecompte = 0;
        }
        this.ageDecompte += dt;
        const c = claque(this.ageDecompte, go ? 0.7 : 0.5, go ? 2.3 : 1.9);
        dec.style.transform = `translateX(-50%) rotate(-2deg) scale(${(c.echelle * (0.8 + 0.5 * this.r.decompte)).toFixed(3)})`;
        dec.style.opacity = go ? c.opacite.toFixed(2) : "1";
      }
    }
    if (this.ageGo >= 0) {
      this.ageGo += dt;
      if (this.ageGo >= 0.4) this.ageGo = -1;
    }
    // Le grand mot de l'arrivée (« RECORD ! » / « ARRIVÉE ! »), centré dans le premier tiers.
    if (this.ageGrand >= 0) {
      this.ageGrand += dt;
      const c = claque(this.ageGrand, this.dureeGrand, 2.2);
      this.grand.style.transform = `translate(-50%,-50%) rotate(-3deg) scale(${(c.echelle * this.r.grandMot).toFixed(3)})`;
      this.grand.style.opacity = c.opacite.toFixed(2);
      if (this.ageGrand >= this.dureeGrand) this.ageGrand = -1;
    }
    if (this.ageEcart >= 0) {
      this.ageEcart += dt;
      const c = claque(this.ageEcart, this.r.ecartGrand, 1.7);
      this.ecart.style.transform = `translate(-50%,-50%) scale(${c.echelle.toFixed(3)})`;
      this.ecart.style.opacity = c.opacite.toFixed(2);
      if (this.ageEcart >= this.r.ecartGrand) this.ageEcart = -1;
    }
    if (this.ageSerie >= 0) {
      this.ageSerie += dt;
      const c = claque(this.ageSerie, 1.3, 1.5);
      this.serieEl.style.transform = `translate(-50%,-50%) scale(${c.echelle.toFixed(3)}) rotate(-4deg)`;
      this.serieEl.style.opacity = c.opacite.toFixed(2);
      if (this.ageSerie >= 1.3) this.ageSerie = -1;
    }
    if (this.flashNiveau > 0) {
      this.flashNiveau = Math.max(0, this.flashNiveau - dt * 2.6);
      this.flash.style.opacity = this.flashNiveau.toFixed(2);
    }
    // La mort : l'anneau s'ouvre et le nom de la cause monte, à l'endroit où l'on est mort (le champ ne bouge pas).
    if ((this.ageMarque >= 0 || this.ageAnneau >= 0) && this.mort) {
      const p = versLEcran(this.mort.x, this.mort.y, o.vue, largeur, hauteur);
      if (this.ageAnneau >= 0) {
        this.ageAnneau += dt;
        const k = this.ageAnneau / ANNEAU_DUREE;
        if (k >= 1) {
          this.ageAnneau = -1;
          this.anneau.style.opacity = "0";
        } else {
          this.anneauA = p;
          this.anneau.style.transform = `translate(${p.px.toFixed(1)}px,${p.py.toFixed(1)}px) translate(-50%,-50%) scale(${(0.3 + 2.6 * k * (2 - k) * this.r.mortMarque).toFixed(3)})`;
          this.anneau.style.opacity = ((1 - k) * (1 - k)).toFixed(2);
        }
      }
      if (this.ageMarque >= 0) {
        this.ageMarque += dt;
        const c = claque(this.ageMarque, MORT_DUREE, 1.6);
        this.marqueA = p;
        this.marque.style.transform = `translate(${p.px.toFixed(1)}px,${(p.py - 36 - 26 * Math.min(1, this.ageMarque / MORT_DUREE)).toFixed(1)}px) translate(-50%,-50%) scale(${(c.echelle * this.r.mortMarque).toFixed(3)})`;
        this.marque.style.opacity = c.opacite.toFixed(2);
        if (this.ageMarque >= MORT_DUREE) this.ageMarque = -1;
      }
    }
    if (this.ageTrait >= 0) {
      this.ageTrait += dt;
      const k = this.ageTrait / 0.45;
      if (k >= 1) {
        this.ageTrait = -1;
        this.trait.style.opacity = "0";
      } else {
        this.trait.style.transform = `translateX(${((k - 0.5) * 60).toFixed(1)}vw)`;
        this.trait.style.opacity = (0.55 * (1 - k)).toFixed(2);
      }
    }
    // L'attente de l'arrivée : le ralenti dure `duree`, puis la suite ; une touche l'abrège. Le zoom suit.
    const a = this.attente;
    if (a) {
      a.age += dt;
      this.zoomArrivee = zoomDeLArrivee(a.age, this.r.zoomArrivee);
      if (a.age >= a.duree || this.sauter) {
        this.attente = null;
        this.sauter = false;
        this.temps.clear();
        this.zoomArrivee = 1;
        a.suite();
      }
    }
    this.pauseVoie = Math.max(0, this.pauseVoie - dt);
    if (!this.d.actif() || !o.vivant) return;
    // Le passage d'un morceau : la section du personnage augmente (jamais en revenant, jamais deux fois la même).
    if (this.r.morceau > 0) {
      const m = passageDeMorceau(this.derniereSection, sectionAt(this.d.level, o.x));
      this.derniereSection = m.derniere;
      if (m.fete) {
        this.ageTrait = 0;
        this.vol(sons.morceau(), this.r.morceau);
        this.d.particles.emit({ x: o.cx, y: -o.cy, count: Math.round(6 * this.r.morceau), angle: Math.PI / 2, spread: Math.PI, vmin: 1.5, vmax: 4, life: 0.4, size: 0.1, gravity: -2, drag: 3, colors: this.d.colors.spark, jitter: 0.8 });
      }
    }
    // La seconde voie : l'entrée dans l'ouverture (une onde, des étincelles, un son), une fois par passage.
    if (this.r.voieLente > 0) {
      for (let i = 0; i < this.d.routes.length; i++) {
        const dans = dansOuverture(this.d.routes[i]!, o.cx, o.cy);
        if (dans && !this.dedans[i] && this.pauseVoie === 0) {
          this.pauseVoie = 1.5;
          this.vol(sons.voieLente(), this.r.voieLente);
          this.eclair("blanc", 0.45 * this.r.voieLente);
          this.d.particles.emit({ x: o.cx, y: -o.cy, count: Math.round(12 * this.r.voieLente), angle: Math.PI / 2, spread: Math.PI, vmin: 2, vmax: 6, life: 0.55, size: 0.1, gravity: -3, drag: 2.5, colors: this.d.colors.spark.concat(this.d.colors.confetti), jitter: 0.6 });
        }
        this.dedans[i] = dans;
      }
    }
  }

  /** Pour l'outil `?debug` (`__jump.sensations`). */
  etat(): { serie: number; temps: boolean; attente: boolean; zoom: number; reduit: boolean; section: number; r: ReglagesFx; marque: { px: number; py: number } | null; anneau: { px: number; py: number } | null } {
    return { serie: this.serie, temps: this.temps.actif, attente: this.attente !== null, zoom: this.zoom(), reduit: this.reduit, section: this.derniereSection, r: this.r, marque: this.ageMarque >= 0 ? this.marqueA : null, anneau: this.ageAnneau >= 0 ? this.anneauA : null };
  }
}
