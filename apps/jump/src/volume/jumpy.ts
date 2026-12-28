// Lot DA4 — Jumpy en volume, dans tous les thèmes : le même cube aux angles nets et les mêmes grands yeux rectangulaires tournés vers l'avant, ni
// bouche ni joues ; en plus un trait sombre, un reflet, une épaisseur et deux petits pieds. Il tient dans sa boîte (corps et pieds), et il a le
// même contrat que `creerPersonnage` (`groupe`, `accessoire`, `poser`) et la même tenue (`teinter`, `yeuxDeBase`) : les looks se posent comme avant.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Shape, ShapeGeometry } from "three";
import type { Outils } from "./prete";
import type { OptionsPersonnage, Personnage } from "@cdj/visuels/plateformes/three";
import type { TenueJoueur } from "../tenueJoueur";

const ENCRE = 0x10141f;
const BLANC = 0xffffff;
const PUPILLE = 0x141a26;

/** Rectangle aux angles à peine adoucis, avec un dégradé vertical (facteurs appliqués à la couleur du matériau). */
function pave(w: number, h: number, r: number, bas = 1, haut = 1): BufferGeometry {
  const s = new Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new ShapeGeometry(s, 3);
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.fill(bas + (haut - bas) * (pos.getY(i) / h + 0.5), i * 3, i * 3 + 3);
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  return g;
}

export function creerJumpy(options: OptionsPersonnage, { STEP, squashScale }: Pick<Outils, "STEP" | "squashScale">): { personnage: Personnage; tenue: TenueJoueur } {
  const { couleur, largeur: PW, hauteur: PH } = options;
  /** Les matières teintées : la couleur du corps, mêlée de noir (`t` < 0) ou de blanc (`t` > 0). */
  const teintees: [MeshBasicMaterial, number][] = [];
  const teintee = (t: number, vertexColors = true): MeshBasicMaterial => {
    const m = new MeshBasicMaterial({ vertexColors });
    teintees.push([m, t]);
    return m;
  };
  const appliquer = (c: number): void => {
    for (const [m, t] of teintees) m.color.setHex(c).lerp(new Color(t < 0 ? 0 : 0xffffff), Math.abs(t));
  };
  const unie = (c: number): MeshBasicMaterial => new MeshBasicMaterial({ color: c });
  const plan = (w: number, h: number, m: MeshBasicMaterial, x: number, y: number, z: number): Mesh => {
    const p = new Mesh(new PlaneGeometry(w, h), m);
    p.position.set(x, y, z);
    return p;
  };

  const groupe = new Group();
  const feet = new Group();
  const torso = new Group();
  const bodyH = PH - STEP.leg;
  const u = PW / 36;
  const encre = unie(ENCRE);
  // Le trait (la boîte entière), l'épaisseur, la face, le reflet et la bande basse.
  const trait = new Mesh(pave(PW, bodyH, 3.5 * u, 1, 1), new MeshBasicMaterial({ color: ENCRE, vertexColors: true }));
  trait.position.set(0, bodyH / 2, 0);
  const tranche = new Mesh(pave(PW - 4.4 * u, bodyH - 4.4 * u, 2 * u), teintee(-0.42));
  tranche.position.set(0, bodyH / 2, 0.004);
  const face = new Mesh(pave(PW - 6 * u, bodyH - 6.4 * u, 2 * u, 0.9, 1.08), teintee(0));
  face.position.set(-0.8 * u, bodyH / 2 + 1 * u, 0.008);
  torso.add(trait, tranche, face);
  torso.add(plan(PW - 11 * u, 2.4 * u, teintee(0.6, false), -1.4 * u, bodyH - 5 * u, 0.012));
  torso.add(plan(PW - 9 * u, 3 * u, teintee(-0.12, false), -0.8 * u, 6.4 * u, 0.012));
  torso.position.y = STEP.leg;

  // Les yeux : deux rectangles blancs, leur ombre derrière, des pupilles ; fermés, un trait.
  const eyes = new Group();
  eyes.position.set(0, PH * 0.62 - STEP.leg, 0.05);
  const ombreYeux = teintee(-0.45);
  const blanc = unie(BLANC);
  const pupille = unie(PUPILLE);
  const yeuxDeBase: Mesh[] = [];
  const pupils: Mesh[] = [];
  const geoOmbre = pave(0.215, 0.275, 1.5 * u);
  for (const dx of [-0.16, 0.16]) {
    const ombre = new Mesh(geoOmbre, ombreYeux);
    ombre.position.set(dx - 0.012, -0.004, -0.002);
    const white = plan(0.2, 0.26, blanc, dx, 0, 0);
    const pupil = plan(0.095, 0.14, pupille, dx, 0, 0.01);
    pupil.userData.baseX = dx;
    pupils.push(pupil);
    yeuxDeBase.push(ombre, white, pupil);
    eyes.add(ombre, white, pupil);
  }
  // Fermés : la paupière remplace l'œil (le clignement écrase le groupe des yeux, elle reste lisible).
  const accessoire = new Group();
  accessoire.position.y = -STEP.leg;
  torso.add(eyes, accessoire);
  feet.add(torso);

  const corpsPieds = teintee(-0.3);
  const geoPiedTrait = pave(STEP.footW, STEP.footH, 2.5 * u);
  const geoPied = pave(STEP.footW - 3 * u, STEP.footH - 2.6 * u, 1.2 * u, 0.75, 1.15);
  const traitPied = new MeshBasicMaterial({ color: ENCRE, vertexColors: true });
  const footMeshes = [0, 1].map(() => {
    const pied = new Group();
    const dedans = new Mesh(geoPied, corpsPieds);
    dedans.position.z = 0.002;
    pied.add(new Mesh(geoPiedTrait, traitPied), dedans);
    feet.add(pied);
    return pied;
  });
  groupe.add(feet);
  appliquer(couleur);

  let vuVivant = false;
  let rateJusqua = 0;
  const personnage: Personnage = {
    groupe,
    accessoire,
    poser(pose) {
      // « Il rate » : il reste un instant sur place, penché, les yeux fermés, avant de disparaître (la scène vient de poser sa visibilité).
      const vivant = (pose as { visible?: boolean }).visible !== false;
      if (vivant) vuVivant = true;
      else if (vuVivant) {
        vuVivant = false;
        rateJusqua = performance.now() + 160;
      }
      const rate = !vivant && performance.now() < rateJusqua;
      if (rate) groupe.visible = true;
      groupe.rotation.z = rate ? -0.28 : 0;
      const look = pose.look;
      const { sx, sy } = squashScale(look.squash, pose.squashAmount ?? 1);
      feet.scale.set(sx, sy, 1);
      torso.position.y = STEP.leg + look.bob;
      torso.rotation.z = -look.lean;
      torso.scale.y = look.breath;
      // Les pieds restent dans la boîte au sol ; pendants, ils suivent l'animation.
      for (let i = 0; i < 2; i++) footMeshes[i]!.position.set(look.feet[i * 2]!, look.feet[i * 2 + 1]! + STEP.footH / 2, 0.02);
      // L'émotion passe par le regard : vers le haut en sautant, les yeux agrandis vers le bas en tombant.
      const chute = look.pose === "chute";
      const monte = look.pose === "montee";
      eyes.scale.set(chute ? 1.08 : 1, (chute ? 1.14 : 1) * (1 - 0.88 * (rate ? 1 : (pose.blink ?? 0))), 1);
      const lookX = look.eyeX;
      eyes.position.x = lookX * 0.05;
      const regard = chute ? -0.06 : monte ? 0.055 : look.eyeY * 0.055;
      for (const p of pupils) {
        p.position.x = (p.userData.baseX as number) + lookX * 0.045;
        p.position.y = regard;
      }
    },
  };
  const tenue: TenueJoueur = {
    teinter(teinte) {
      appliquer(teinte ?? couleur);
    },
    yeuxDeBase(visibles) {
      for (const m of yeuxDeBase) m.visible = visibles;
    },
  };
  return { personnage, tenue };
}
