import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import type { GameEvent } from "../events";
import { LOOK_DEFAUT, estLookDefaut, objetsGagnes, type Look } from "@cdj/jump-sim/src/look";
import type { JumpScene } from "../scene";
import { versLEcran } from "../sensationsLogique";
import { couleurCorps, dessinerFormes, estAurore, formesPortees } from "./course-lookDessin";
import { ARRIVEES, Fx, MORTS, TRAINEES, hashTexte } from "./course-lookEffets";
import { debloques, etatLocal, lireGarde, noterChute, type HoteLook } from "./course-lookDonnees";
import "./course-look.css";

// Lot JCG7 — **le look en course** (affichage seul, comme `fx.ts` : rien n'entre dans la simulation, les rediffusions, les jours figés ; recommencer reste instantané) : la couleur du corps (et de ses
// pieds, de sa traînée de vitesse), les yeux et le chapeau (une texture posée sur l'accroche du personnage, `accessoireJoueur`), la traînée de saut, l'effet de mort et l'effet d'arrivée (une toile 2D
// par-dessus le jeu, projetée par `versLEcran`). **Le look de départ n'ajoute rien** : ni texture, ni toile, ni effet (le jeu reste celui d'avant). « Réduire les effets » et `?fx=off` coupent les effets
// (la couleur, les yeux et le chapeau restent). Seul ton propre Jumpy porte son look (fantômes et carnage : lot PE1). Chargé à la demande (`course-…`), jamais en production.

/** La largeur et la hauteur du personnage, en tuiles (celles de `scene.ts`). */
export interface OptionsLookJeu {
  scene: JumpScene;
  hote: HoteLook;
  largeur: number;
  hauteur: number;
  /** Les effets sont permis (« Réduire les effets » non coché, `?fx` ouvert, des particules). */
  effets: () => boolean;
}

export interface LookJeu {
  /** Le look porté (relu sur l'appareil). */
  readonly look: Look;
  /** Remet le look gardé sur l'appareil (après l'écran Look ou « L'essayer »). */
  porter(look?: Look): void;
  /** Les événements de la partie (`source: "jeu"` seulement). */
  surEvenement(e: GameEvent): void;
  /** L'effet de mort du look remplace l'éclatement du jeu. */
  remplaceMort(): boolean;
  /** Chaque image : la position du personnage (coin haut-gauche, tuiles, y vers le bas), la vue, l'écran. */
  image(dt: number, x: number, y: number, vivant: boolean, vue: { x: number; y: number; halfW: number; halfH: number }): void;
  /** Les objets gagnés depuis le dernier appel (le déblocage de l'arrivée), dans l'ordre de la table. */
  nouveauxObjets(): string[];
  /** Le jeu change de scène (nouveau niveau) : tout ce qui est posé dessus est retiré. */
  detruire(): void;
}

/** Repère de la maquette → accroche du personnage : le corps fait 34 × 35 unités, ses pieds touchent `y` = 41, son milieu est à `x` = 20 ; la vue SVG va de (-4, -16) à (44, 44). */
const VUE = { x: -4, y: -16, w: 48, h: 60 };
const PX_PAR_UNITE = 8;

export function monterLookJeu(o: OptionsLookJeu): LookJeu {
  const { scene, largeur: PW, hauteur: PH } = o;
  let look: Look = lireGarde(o.hote.store).look;
  let gagnesAvant = new Set(objetsGagnes(etatLocal(o.hote).progres));
  let horloge = 0;
  let enLair = false;

  // ——— Les yeux et le chapeau : une texture sur l'accroche (rien sans eux) ———
  const toileTex = document.createElement("canvas");
  toileTex.width = VUE.w * PX_PAR_UNITE;
  toileTex.height = VUE.h * PX_PAR_UNITE;
  const texture = new CanvasTexture(toileTex);
  texture.colorSpace = SRGBColorSpace;
  const plan = new Mesh(new PlaneGeometry((VUE.w * PW) / 34, (VUE.h * PH) / 35), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  plan.position.set(((VUE.x + VUE.w / 2 - 20) * PW) / 34, ((41 - (VUE.y + VUE.h / 2)) * PH) / 35, 0.08);
  plan.visible = false;
  scene.accessoireJoueur.add(plan);

  // ——— Les effets : une toile 2D par-dessus le jeu (créée au premier effet) ———
  let toile: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  const fx = new Fx(hashTexte(look.trainee) + 11);
  let px = 0;
  let k = 1;
  const pos = { x: 0, y: 0, cx: 0, cy: 0, pieds: 0 };

  function surface(): CanvasRenderingContext2D | null {
    if (ctx) return ctx;
    toile = document.createElement("canvas");
    toile.className = "look-jeu";
    toile.setAttribute("aria-hidden", "true");
    document.body.append(toile);
    ctx = toile.getContext("2d");
    return ctx;
  }

  function appliquer(): void {
    const defaut = estLookDefaut(look);
    scene.teinterJoueur(look.corps === LOOK_DEFAUT.corps ? null : Number.parseInt(couleurCorps(look, horloge).slice(1), 16));
    scene.yeuxDeBase(look.yeux === LOOK_DEFAUT.yeux);
    const formes = formesPortees(look);
    plan.visible = !defaut && formes.length > 0;
    if (plan.visible) {
      const c = toileTex.getContext("2d");
      if (c) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, toileTex.width, toileTex.height);
        c.setTransform(PX_PAR_UNITE, 0, 0, PX_PAR_UNITE, -VUE.x * PX_PAR_UNITE, -VUE.y * PX_PAR_UNITE);
        dessinerFormes(c, formes);
        texture.needsUpdate = true;
      }
    }
  }

  const couleurFx = (): string => (estAurore(look) ? "aurore" : couleurCorps(look, 0));
  const trainee = (ev: "air" | "decollage" | "atterrissage", x: number, y: number): void => {
    if (look.trainee === LOOK_DEFAUT.trainee || !o.effets()) return; // la poussière de départ : celle du jeu
    TRAINEES[look.trainee]?.(fx, ev, x, y, k, couleurFx());
    surface();
  };

  appliquer();

  const remplaceMort = (): boolean => o.effets() && (look.mort !== LOOK_DEFAUT.mort || look.corps !== LOOK_DEFAUT.corps);

  return {
    get look() {
      return look;
    },
    porter(l) {
      look = l ?? lireGarde(o.hote.store).look;
      appliquer();
    },
    surEvenement(e) {
      if (e.source !== "jeu") return;
      if (e.kind === "saut" || e.kind === "sautMural") {
        enLair = true;
        trainee("decollage", pos.x, pos.pieds);
      } else if (e.kind === "atterrissage") {
        if (enLair) trainee("atterrissage", pos.x, pos.pieds);
        enLair = false;
      } else if (e.kind === "mort") {
        enLair = false;
        noterChute(o.hote.store);
        if (remplaceMort()) {
          MORTS[look.mort]?.(fx, pos.cx, pos.cy, k, couleurFx());
          surface();
        }
      } else if (e.kind === "reapparition") {
        enLair = false;
      } else if (e.kind === "arrivee") {
        enLair = false;
        if (look.arrivee !== LOOK_DEFAUT.arrivee && o.effets()) {
          ARRIVEES[look.arrivee]?.(fx, pos.cx, pos.cy, k, couleurFx());
          surface();
        }
      }
    },
    remplaceMort,
    image(dt, x, y, vivant, vue) {
      horloge += dt;
      if (estAurore(look)) scene.teinterJoueur(Number.parseInt(couleurCorps(look, horloge).slice(1), 16));
      const w = window.innerWidth;
      const h = window.innerHeight;
      px = w / (2 * vue.halfW);
      k = Math.min(2.6, (PW * px) / 37);
      const c = versLEcran(x + PW / 2, -(y + PH / 2), vue, w, h);
      pos.cx = c.px;
      pos.cy = c.py;
      pos.x = c.px;
      pos.pieds = c.py + (PH * px) / 2;
      if (enLair && vivant) trainee("air", pos.x - PW * px * 0.2, pos.cy);
      if (!ctx || !toile) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (toile.width !== Math.round(w * dpr) || toile.height !== Math.round(h * dpr)) {
        toile.width = Math.round(w * dpr);
        toile.height = Math.round(h * dpr);
      }
      fx.step(dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      fx.draw(ctx);
    },
    nouveauxObjets() {
      const apres = new Set(objetsGagnes(etatLocal(o.hote).progres));
      const n = debloques(gagnesAvant, apres);
      gagnesAvant = apres;
      return n;
    },
    detruire() {
      scene.accessoireJoueur.remove(plan);
      plan.geometry.dispose();
      (plan.material as MeshBasicMaterial).dispose();
      texture.dispose();
      toile?.remove();
      toile = null;
      ctx = null;
    },
  };
}
