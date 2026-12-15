import type { CategorieLook, Look } from "@cdj/jump-sim/src/look";
import { couleurFixe, estAurore, jumpySvg } from "./course-lookDessin";
import { ARRIVEES, Fx, MORTS, TRAINEES, hashTexte, type MomentTrainee } from "./course-lookEffets";

// Lot JCG7 — **Jumpy qui saute avec son look**, hors de la course (l'écran Look, la carte du déblocage) : le personnage en SVG, sa toile d'effets, ses saut, mort et arrivée (maquette `look.src.html`,
// `Acteur`). Il ne vit que tant que son écran est ouvert (`demarrer` / `arreter` : une seule boucle d'images) ; « Réduire les effets » coupe les particules (le saut reste).

const acteurs = new Set<Acteur>();
let boucle = 0;
let derniere = 0;
function image(t: number): void {
  const dt = Math.min(0.05, (t - derniere) / 1000);
  derniere = t;
  for (const a of acteurs) a.tick(dt);
  boucle = acteurs.size > 0 ? requestAnimationFrame(image) : 0;
}

export interface OptionsActeur {
  /** La largeur du corps, en pixels. */
  corps: number;
  /** Les effets sont coupés (« Réduire les effets ») : ni traînée, ni éclats, ni arrivée. */
  reduit?: () => boolean;
}

export class Acteur {
  readonly el: HTMLElement;
  readonly toile: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly fx: Fx;
  private larg: number;
  private corps: number;
  private k: number;
  private x = 0;
  private y = 0;
  private anim: { a: [number, number]; b: [number, number]; haut: number; duree: number; t: number; fini?: () => void } | null = null;
  visible = true;
  private retour = 0;

  constructor(
    private readonly hote: HTMLElement,
    private look: Look,
    private readonly o: OptionsActeur,
  ) {
    this.corps = o.corps;
    this.k = Math.min(o.corps / 37, 2.6);
    this.larg = (o.corps * 48) / 34;
    this.fx = new Fx(hashTexte(look.trainee) + 3);
    this.toile = document.createElement("canvas");
    this.toile.className = "look-acteur__fx";
    this.ctx = this.toile.getContext("2d");
    this.el = document.createElement("div");
    this.el.className = "look-acteur";
    hote.append(this.toile, this.el);
    this.dessiner();
    this.redimensionner();
  }
  /** Change le look (le dessin suit). */
  porter(look: Look): void {
    this.look = look;
    this.dessiner();
  }
  /** La taille de l'hôte a changé : la toile le suit, le personnage se repose au milieu, en bas. */
  redimensionner(corps = this.corps): void {
    this.corps = corps;
    this.k = Math.min(corps / 37, 2.6);
    this.larg = (corps * 48) / 34;
    this.el.style.width = `${this.larg}px`;
    this.el.style.height = `${this.larg * 1.25}px`;
    const w = Math.max(1, this.hote.clientWidth);
    const h = Math.max(1, this.hote.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.toile.width = Math.round(w * dpr);
    this.toile.height = Math.round(h * dpr);
    this.toile.style.width = `${w}px`;
    this.toile.style.height = `${h}px`;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.poser(w / 2, h - Math.max(8, corps * 0.25));
  }
  private dessiner(): void {
    this.el.replaceChildren(jumpySvg(this.look, { contour: true }));
  }
  private poser(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.el.style.transform = `translate(${x - this.larg / 2}px, ${y - this.larg * 1.25 * 0.95}px)`;
  }
  private couleur(): string {
    return estAurore(this.look) ? "aurore" : couleurFixe(this.look);
  }
  private centre(): number {
    return this.y - this.corps * 0.45;
  }
  private effets(): boolean {
    return !(this.o.reduit?.() ?? false);
  }
  private trainee(ev: MomentTrainee, x: number, y: number): void {
    if (this.effets()) (TRAINEES[this.look.trainee] ?? TRAINEES.poussiere!)(this.fx, ev, x, y, this.k, this.couleur());
  }
  demarrer(): void {
    acteurs.add(this);
    if (!boucle) {
      derniere = performance.now();
      boucle = requestAnimationFrame(image);
    }
  }
  arreter(): void {
    acteurs.delete(this);
    window.clearTimeout(this.retour);
    this.fx.vide();
    this.ctx?.clearRect(0, 0, this.toile.width, this.toile.height);
  }
  /** Un saut sur place. */
  sauter(haut = this.corps * 1.7, duree = 0.8, fini?: () => void): void {
    if (!this.visible || this.anim) return;
    this.anim = { a: [this.x, this.y], b: [this.x, this.y], haut, duree, t: 0, fini };
    this.trainee("decollage", this.x, this.y);
  }
  mourir(): void {
    if (!this.visible) return;
    this.anim = null;
    this.visible = false;
    this.el.style.opacity = "0";
    if (this.effets()) (MORTS[this.look.mort] ?? MORTS.pixels!)(this.fx, this.x, this.centre(), this.k, this.couleur());
    this.retour = window.setTimeout(() => this.revenir(), 950);
  }
  revenir(): void {
    this.visible = true;
    this.el.style.opacity = "1";
  }
  arriver(): void {
    if (!this.visible) return;
    if (this.effets()) (ARRIVEES[this.look.arrivee] ?? ARRIVEES.eclat!)(this.fx, this.x, this.centre(), this.k, this.couleur());
    this.sauter(this.corps * 1.2, 0.6);
  }
  /** Essaie un objet : la mort, l'arrivée, ou un saut (couleur, yeux, chapeau, traînée). */
  essayer(cat: CategorieLook): void {
    if (cat === "mort") this.mourir();
    else if (cat === "arrivee") this.arriver();
    else this.sauter();
  }
  tick(dt: number): void {
    const a = this.anim;
    if (a) {
      a.t += dt;
      const u = Math.min(1, a.t / a.duree);
      this.poser(a.a[0] + (a.b[0] - a.a[0]) * u, a.a[1] + (a.b[1] - a.a[1]) * u - 4 * a.haut * u * (1 - u));
      this.trainee("air", this.x - this.corps * 0.2, this.centre());
      const e = 1 - Math.abs(2 * u - 1);
      this.el.style.transform += ` scale(${1 - 0.05 * e}, ${1 + 0.1 * e})`;
      if (u >= 1) {
        this.anim = null;
        this.trainee("atterrissage", this.x, this.y);
        a.fini?.();
      }
    }
    this.fx.step(dt);
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.toile.width, this.toile.height);
      this.fx.draw(this.ctx);
    }
  }
}
