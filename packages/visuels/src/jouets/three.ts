import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { LARGEUR_BOUCHE, type Image, imageVisage, type Visage } from "./canvas";
import type { PoseYeuxJouet } from "./index";

// Le dessinateur THREE.JS des blocs jouets (lot DA3) : les images du peintre Canvas (`./canvas`) posées sur des rectangles. Aucune lumière, aucune ombre calculée : une image par trame.
const plan = new PlaneGeometry(1, 1);
const matieres = new WeakMap<HTMLCanvasElement, MeshBasicMaterial>();

/** La matière d'une image (partagée par tous les maillages qui la montrent). */
export function matiereImage(c: HTMLCanvasElement): MeshBasicMaterial {
  let m = matieres.get(c);
  if (!m) {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    matieres.set(c, (m = new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
  }
  return m;
}

/** Un rectangle qui montre l'image d'un jouet, placé dans le repère de sa forme (une unité = une case). */
export function maillageImage(i: Image, z: number): Mesh {
  const m = new Mesh(plan, matiereImage(i.canvas));
  m.position.set(i.x + i.l / 2, i.y - i.h / 2, z);
  m.scale.set(i.l, i.h, 1);
  return m;
}

/** Le visage d'un jouet en maillages ; `appliquer` pose une pose (`disposerYeuxJouet`) à chaque image. */
export class VisageJouet {
  private readonly yeux: { blanc: Mesh; pupille: Mesh; sourcil: Mesh }[] = [];
  private readonly bouche: Mesh;
  constructor(parent: Group, z: number) {
    const faire = (v: Visage, dz: number): Mesh => {
      const m = new Mesh(plan, matiereImage(imageVisage(v)));
      m.position.z = z + dz;
      parent.add(m);
      return m;
    };
    for (let i = 0; i < 2; i++) this.yeux.push({ blanc: faire("blanc", 0), pupille: faire("pupille", 0.004), sourcil: faire("sourcil", 0.006) });
    this.bouche = faire("content", 0.002);
  }

  appliquer(p: PoseYeuxJouet): void {
    p.yeux.forEach((o, i) => {
      const y = this.yeux[i]!;
      const d = 2 * o.rBlanc;
      y.blanc.material = matiereImage(imageVisage(o.ferme ? "ferme" : "blanc"));
      y.blanc.position.set(o.x, o.y, y.blanc.position.z);
      y.blanc.scale.set(d * o.sx, d * (o.ferme ? o.sx : o.sy), 1);
      y.pupille.visible = !o.ferme;
      const r = 2 * o.pupille.r;
      y.pupille.position.set(o.x + o.pupille.x * o.sx, o.y + o.pupille.y * o.sy, y.pupille.position.z);
      y.pupille.scale.set(r * o.sx, r * Math.min(o.sx * 1.12, o.sy), 1);
      y.sourcil.visible = o.sourcil.visible;
      y.sourcil.position.set(o.sourcil.x, o.sourcil.y + 0.03, y.sourcil.position.z);
      y.sourcil.scale.set(o.sourcil.w, o.sourcil.h * 3, 1);
      y.sourcil.rotation.z = o.sourcil.rot;
    });
    const b = p.bouche;
    this.bouche.material = matiereImage(imageVisage(b.genre));
    this.bouche.position.set(b.x, b.y, this.bouche.position.z);
    this.bouche.scale.set(LARGEUR_BOUCHE * b.taille, LARGEUR_BOUCHE * b.taille, 1);
  }
}
