import type { CategorieLook, Look } from "@cdj/jump-sim/src/look";
import { couleurFixe, estAurore, jumpySvg } from "./course-lookDessin";
import { ARRIVEES, Fx, MORTS, TRAINEES, hashTexte, type MomentTrainee } from "./course-lookEffets";
import { Portrait, type FabriquePerso } from "./course-lookPortrait";
import "./course-look.css";

// Lot JCG7 — **Jumpy avec son look, hors de la course** (le menu, l'écran Look, la carte du déblocage) : **le personnage du jeu** (`Portrait` : `creerPersonnage`, l'habit et l'allure de la course),
// sa toile d'effets, ses saut, mort et arrivée. **Il ne bouge que quand on le lui demande** (`sauter`, `essayer`, un toucher sur lui) : au repos il respire et cligne des yeux, comme en course.
// Il ne vit que tant que son écran est ouvert (`demarrer` / `arreter` : une seule boucle d'images) ; « Réduire les effets » coupe les particules (le saut reste). Sans WebGL : le dessin SVG.

const acteurs = new Set<Acteur>();
let boucle = 0;
let derniere = 0;
function image(t: number): void {
  const dt = Math.min(0.05, (t - derniere) / 1000);
  derniere = t;
  for (const a of acteurs) {
    if (a.retire()) a.detruire(); // sa carte a quitté la page sans être fermée (une nouvelle arrivée) : sa toile WebGL est rendue
    else a.tick(dt);
  }
  boucle = acteurs.size > 0 ? requestAnimationFrame(image) : 0;
}

/** La largeur du corps à l'écran, en tuiles du jeu (`PLAYER_WIDTH`) : 0,75. */
const CORPS_TUILES = 0.75;

export interface OptionsActeur {
  /** La largeur du corps, en pixels. */
  corps: number;
  /** Les effets sont coupés (« Réduire les effets ») : ni traînée, ni éclats, ni arrivée. */
  reduit?: () => boolean;
  /** Le personnage du jeu, prêté par le jeu (`HoteLook.perso`) ; sans lui (ou sans WebGL), le dessin SVG. */
  perso?: FabriquePerso;
  /** Où sont ses pieds, en pixels depuis le haut de l'hôte (le dessus d'un socle) ; sans réponse, un peu au-dessus du bas. */
  sol?: () => number | null;
}

export class Acteur {
  readonly el: HTMLElement;
  readonly toile: HTMLCanvasElement;
  private readonly portrait: Portrait | null;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly fx: Fx;
  private larg: number;
  private corps: number;
  private k: number;
  private x = 0;
  private y = 0;
  private anim: { y0: number; haut: number; duree: number; t: number; fini?: () => void } | null = null;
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
    this.portrait = Portrait.creer(o.perso);
    this.toile = document.createElement("canvas");
    this.toile.className = "look-acteur__fx";
    this.ctx = this.toile.getContext("2d");
    this.el = document.createElement("div");
    this.el.className = "look-acteur";
    hote.dataset.portrait = this.portrait ? "jeu" : "svg"; // lu par l'e2e : le personnage du jeu (WebGL), ou le dessin SVG faute de WebGL
    if (this.portrait) hote.append(this.portrait.toile, this.toile);
    else hote.append(this.toile, this.el);
    this.dessiner();
    this.redimensionner();
  }
  /** Change le look (le dessin suit). */
  porter(look: Look): void {
    this.look = look;
    this.dessiner();
  }
  /** La taille de l'hôte a changé : les toiles le suivent, le personnage se repose au milieu, sur son sol. */
  redimensionner(corps = this.corps): void {
    this.corps = corps;
    this.k = Math.min(corps / 37, 2.6);
    this.larg = (corps * 48) / 34;
    const w = Math.max(1, this.hote.clientWidth);
    const h = Math.max(1, this.hote.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.toile.width = Math.round(w * dpr);
    this.toile.height = Math.round(h * dpr);
    this.toile.style.width = `${w}px`;
    this.toile.style.height = `${h}px`;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.portrait?.cadrer(w, h, corps / CORPS_TUILES);
    if (!this.portrait) {
      this.el.style.width = `${this.larg}px`;
      this.el.style.height = `${this.larg * 1.25}px`;
    }
    const sol = this.o.sol?.();
    this.x = w / 2;
    this.y = sol ?? h - Math.max(8, corps * 0.25);
    if (this.anim) this.anim.y0 = this.y;
    this.placer(this.y);
    this.tick(0);
  }
  private dessiner(): void {
    if (this.portrait) this.portrait.porter(this.look);
    else this.el.replaceChildren(jumpySvg(this.look));
  }
  /** Le dessin SVG (sans WebGL) : posé par une transformation. */
  private placer(y: number, etire = 0): void {
    if (this.portrait) return;
    this.el.style.transform = `translate(${this.x - this.larg / 2}px, ${y - this.larg * 1.25 * 0.95}px) scale(${1 - 0.05 * etire}, ${1 + 0.1 * etire})`;
  }
  private couleur(): string {
    return estAurore(this.look) ? "aurore" : couleurFixe(this.look);
  }
  private centre(y = this.y): number {
    return y - this.corps * 0.45;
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
  /** Son hôte a quitté la page. */
  retire(): boolean {
    return !this.hote.isConnected;
  }
  /** Ferme l'acteur pour de bon (sa toile WebGL est rendue). */
  detruire(): void {
    this.arreter();
    this.portrait?.detruire();
    this.toile.remove();
    this.el.remove();
  }
  /** Un saut sur place. */
  sauter(haut = this.corps * 1.7, duree = 0.8, fini?: () => void): void {
    if (!this.visible || this.anim) return;
    this.anim = { y0: this.y, haut, duree, t: 0, fini };
    this.hote.dataset.saute = "1"; // lu par l'e2e : il ne saute que quand on le lui demande
    this.portrait?.decoller();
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
    let y = this.y;
    const a = this.anim;
    if (a) {
      a.t += dt;
      const u = Math.min(1, a.t / a.duree);
      y = a.y0 - 4 * a.haut * u * (1 - u);
      this.trainee("air", this.x - this.corps * 0.2, this.centre(y));
      this.placer(y, 1 - Math.abs(2 * u - 1));
      if (u >= 1) {
        this.anim = null;
        delete this.hote.dataset.saute;
        y = this.y;
        this.portrait?.atterrir((4 * a.haut) / a.duree);
        this.trainee("atterrissage", this.x, this.y);
        a.fini?.();
      }
    }
    this.portrait?.image(dt, this.x, y, this.anim !== null, this.visible);
    this.fx.step(dt);
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.toile.width, this.toile.height);
      this.fx.draw(this.ctx);
    }
  }
}
