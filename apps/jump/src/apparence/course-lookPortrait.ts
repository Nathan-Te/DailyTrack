import { OrthographicCamera, Scene, WebGLRenderer } from "three";
import type { Look as LookJumpy } from "@cdj/jump-sim/src/look";
import type { Personnage } from "@cdj/visuels/plateformes/three";
import type { Look as Allure, animateLook, restLook } from "../look";
import type { TenueJoueur } from "../tenueJoueur";
import { habiller, type Habit } from "./course-lookHabit";

// Lot JCG7 (retouche) — **le personnage du jeu, hors de la course** (menu, écran Look, carte du déblocage) : `creerPersonnage` de `@cdj/visuels` (celui de `scene.ts`), habillé par le même habit que
// la course (`course-lookHabit.ts` : couleur, yeux, chapeau) et animé par la même allure (`animateLook` : respiration, clignement, étirement au saut, pieds repliés en l'air, écrasement à
// l'atterrissage). **On voit exactement le personnage du jeu**, à une autre taille. Une toile WebGL par portrait, dessinée seulement quand son écran l'anime (`image`) ; sans WebGL, `creer` rend `null`.
// **Le jeu fournit le personnage et son allure** (`FabriquePerso`, construite par `main.ts` avec ses propres modules) : ce morceau à la demande n'importe aucun module du premier chargement (sinon
// l'outil de construction découpe le morceau principal et le premier chargement grossit).

/** Ce que le jeu prête au portrait : son personnage, sa tenue et son allure (les mêmes qu'en course). */
export interface FabriquePerso {
  /** Un personnage du jeu (`creerPersonnage`, la couleur de départ) et sa tenue (`tenueDuJoueur`). */
  creer(): { personnage: Personnage; tenue: TenueJoueur };
  animer: typeof animateLook;
  repos: typeof restLook;
  /** Clignement des yeux (`Blink` de la course). */
  cligne(): { update(dt: number): number };
  /** Étirement au décollage et écrasement maximal à l'atterrissage (`LOOK.takeoff`, `LOOK.landing`). */
  etirement: number;
  ecrasement: number;
  /** La boîte du personnage (tuiles) ; la course et la chute maximales (tuiles par seconde). */
  largeur: number;
  hauteur: number;
  course: number;
  chute: number;
}

export class Portrait {
  readonly toile: HTMLCanvasElement;
  private readonly rendu: WebGLRenderer;
  private readonly camera = new OrthographicCamera(0, 1, 0, -1, -10, 10);
  private readonly scene = new Scene();
  private readonly perso: Personnage;
  private readonly habit: Habit;
  private readonly cligne: { update(dt: number): number };
  private allure: Allure;
  private horloge = 0;
  /** Pixels (CSS) par tuile. */
  private ppt = 100;
  private dernierY: number | null = null;

  /** Le portrait, ou `null` sans personnage prêté ou si la page n'a pas de WebGL. */
  static creer(fab: FabriquePerso | undefined): Portrait | null {
    if (!fab) return null;
    try {
      return new Portrait(fab);
    } catch {
      return null;
    }
  }

  private constructor(private readonly fab: FabriquePerso) {
    this.toile = document.createElement("canvas");
    this.toile.className = "look-portrait";
    this.toile.setAttribute("aria-hidden", "true");
    this.rendu = new WebGLRenderer({ canvas: this.toile, alpha: true, antialias: true, powerPreference: "low-power" });
    this.rendu.setClearColor(0x000000, 0);
    this.rendu.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const { personnage, tenue } = fab.creer();
    this.perso = personnage;
    this.habit = habiller({ accessoire: personnage.accessoire, teinter: (c) => tenue.teinter(c), yeuxDeBase: (v) => tenue.yeuxDeBase(v) }, fab.largeur, fab.hauteur, 16);
    this.cligne = fab.cligne();
    this.allure = fab.repos();
    this.scene.add(this.perso.groupe);
  }

  /** Habille le personnage de ce look. */
  porter(look: LookJumpy): void {
    this.habit.porter(look);
  }

  /** La taille de la toile (pixels CSS) et la taille du personnage (pixels CSS par tuile). */
  cadrer(largeur: number, hauteur: number, pxParTuile: number): void {
    const w = Math.max(1, Math.round(largeur));
    const h = Math.max(1, Math.round(hauteur));
    this.rendu.setSize(w, h, true);
    this.camera.right = w;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
    this.ppt = pxParTuile;
    this.perso.groupe.scale.set(pxParTuile, pxParTuile, 1);
  }

  /** Il quitte le sol (le saut) : l'étirement du décollage, comme en course (`onStep`). */
  decoller(): void {
    this.allure = { ...this.allure, squash: this.fab.etirement, squashVel: 0 };
  }

  /** Il touche le sol à cette vitesse (pixels CSS par seconde, vers le bas) : l'écrasement de l'atterrissage, comme en course. */
  atterrir(vitesse: number): void {
    const v = vitesse / this.ppt;
    this.allure = { ...this.allure, squash: Math.max(this.allure.squash, this.fab.ecrasement * Math.min(1, Math.max(0.25, v / this.fab.chute))), squashVel: 0 };
  }

  /** Une image : les pieds au milieu-bas en (`x`, `y`) pixels CSS de la toile, en l'air ou au sol, visible ou non. */
  image(dt: number, x: number, y: number, enLair: boolean, visible: boolean): void {
    this.horloge += dt;
    const vyUp = this.dernierY === null || dt <= 0 ? 0 : (this.dernierY - y) / dt / this.ppt;
    this.dernierY = y;
    this.allure = this.fab.animer(this.allure, dt, { vx: 0, vyUp: enLair ? vyUp : 0, ground: !enLair, slide: 0, runSpeed: this.fab.course, fallSpeed: this.fab.chute });
    this.perso.poser({ look: this.allure, blink: this.cligne.update(dt), squashAmount: 1 });
    this.habit.tick(this.horloge);
    this.perso.groupe.position.set(x, -y, 0);
    this.perso.groupe.visible = visible;
    this.rendu.render(this.scene, this.camera);
  }

  detruire(): void {
    this.habit.detruire();
    this.rendu.dispose();
    this.rendu.forceContextLoss();
    this.toile.remove();
  }
}
