import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Group } from "three";
import { LOOK_DEFAUT, estLookDefaut, type Look } from "@cdj/jump-sim/src/look";
import type { TenueJoueur } from "../tenueJoueur";
import { couleurCorps, dessinerFormes, estAurore, formesPortees } from "./course-lookDessin";

// Lot JCG7 — **l'habit du look sur le personnage du jeu** (affichage seul) : la couleur du corps et des pieds (`TenueJoueur`), les yeux de base cachés quand le look en porte d'autres, et les yeux et le
// chapeau du look sur une texture posée sur l'accroche du personnage (`accessoire` de `creerPersonnage`). **Une seule règle** pour le personnage de la course (`course-lookJeu.ts`) et celui du menu, de
// l'écran Look et de la carte du déblocage (`course-lookPortrait.ts`) : hors de la course, on voit exactement le personnage du jeu. Le look de départ n'ajoute rien (ni texture ni teinte).

/** Repère de la maquette → accroche du personnage : le corps fait 34 × 35 unités, ses pieds touchent `y` = 41, son milieu est à `x` = 20 ; la vue SVG va de (-4, -16) à (44, 44). */
const VUE = { x: -4, y: -16, w: 48, h: 60 };

export interface CibleHabit extends TenueJoueur {
  /** L'accroche d'un accessoire du personnage (elle suit le corps). */
  readonly accessoire: Group;
}

export interface Habit {
  /** Habille le personnage de ce look. */
  porter(look: Look): void;
  /** Chaque image (`horloge` en secondes) : l'Aurore change de teinte. */
  tick(horloge: number): void;
  detruire(): void;
}

/** `largeur`, `hauteur` : la boîte du personnage (tuiles) ; `pxParUnite` : la finesse de la texture (8 en course, plus pour un grand portrait). */
export function habiller(cible: CibleHabit, largeur: number, hauteur: number, pxParUnite = 8): Habit {
  const PW = largeur;
  const PH = hauteur;
  let look: Look = { ...LOOK_DEFAUT };
  const toileTex = document.createElement("canvas");
  toileTex.width = VUE.w * pxParUnite;
  toileTex.height = VUE.h * pxParUnite;
  const texture = new CanvasTexture(toileTex);
  texture.colorSpace = SRGBColorSpace;
  const plan = new Mesh(new PlaneGeometry((VUE.w * PW) / 34, (VUE.h * PH) / 35), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  plan.position.set(((VUE.x + VUE.w / 2 - 20) * PW) / 34, ((41 - (VUE.y + VUE.h / 2)) * PH) / 35, 0.08);
  plan.visible = false;
  cible.accessoire.add(plan);
  const teinte = (t: number): number => Number.parseInt(couleurCorps(look, t).slice(1), 16);

  return {
    porter(l) {
      look = l;
      cible.teinter(look.corps === LOOK_DEFAUT.corps ? null : teinte(0));
      cible.yeuxDeBase(look.yeux === LOOK_DEFAUT.yeux);
      const formes = formesPortees(look);
      plan.visible = !estLookDefaut(look) && formes.length > 0;
      if (!plan.visible) return;
      const c = toileTex.getContext("2d");
      if (!c) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, toileTex.width, toileTex.height);
      c.setTransform(pxParUnite, 0, 0, pxParUnite, -VUE.x * pxParUnite, -VUE.y * pxParUnite);
      dessinerFormes(c, formes);
      texture.needsUpdate = true;
    },
    tick(horloge) {
      if (estAurore(look)) cible.teinter(teinte(horloge));
    },
    detruire() {
      cible.accessoire.remove(plan);
      plan.geometry.dispose();
      (plan.material as MeshBasicMaterial).dispose();
      texture.dispose();
    },
  };
}
