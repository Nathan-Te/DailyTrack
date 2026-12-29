// Lot DA8 — **les paysages du contre-jour**, à la demande (morceau `decors-`, ligne `gravity.decors`) : ceux de Jump (`@cdj/visuels/decors`, lots DA5 et DA6), aux mêmes formes et aux mêmes plans, repeints dans la rampe de leur thème.
// Un paysage est écrit une fois en géométrie, un plan par image au plus ; ensuite la carte graphique ne fait que le glisser. **Seule la luminance de ses couleurs sert** : le shader la passe dans la rampe (quatre crans, 0,15 au plus),
// donc aucun pixel du fond ne dépasse le plus clair des crans — un mélange de deux couleurs n'est jamais plus clair que la plus claire (rien n'est additif). Le fondu mène chaque pixel vers le ciel de l'image (`ciel.ts`).
import { DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from "three";
import { Rng } from "@cdj/core";
import type { ThemeGravity } from "@cdj/gravity-sim";
import { Dessin } from "@cdj/visuels/decors/dessin";
import { FORET } from "@cdj/visuels/decors/foret";
import { GLACE } from "@cdj/visuels/decors/glace";
import { NEON } from "@cdj/visuels/decors/neon";
import { NUIT } from "@cdj/visuels/decors/nuit";
import type { Ligne, Plan } from "@cdj/visuels/decors/plan";
import { USINE } from "@cdj/visuels/decors/usine";
import { GLSL_CIEL, ORDRE, VOILE, type Ciel, type VueDuFond } from "./ciel";
import { CONTRE_JOUR, fonduDuPaysage, luminanceDe, rampe, rvb } from "./contreJour";

export const PAYSAGES: Readonly<Record<ThemeGravity, Ligne>> = { foret: FORET, nuit: NUIT, glace: GLACE, neon: NEON, usine: USINE };
/** La hauteur d'un paysage (ses tuiles) : il remplit la hauteur de l'écran, sans jamais dépasser `HAUTEUR_MAX` cases (téléphone en portrait : le ciel et le sol continuent). */
const TUILES = 18;
const HAUTEUR_MAX = 22;
/** Ce que chaque plan dessine en plus de part et d'autre (tuiles). */
const MARGE = 48;
/** À combien de colonnes de la frontière le paysage suivant commence à se construire, et la durée (s) de l'apparition d'un paysage construit en retard. */
const AVANCE = 140;
const APPARITION = 0.6;

/** La clarté (0 à 1) qui sera cherchée dans la rampe : `uN` est celle de la couleur la plus claire du paysage. */
const CLARTE = `vL = pow(min(1., sqrt(dot(color.rgb, vec3(.2126, .7152, .0722))) / uN), .85); vA = color.a;`;
const FIXE = `uniform float uN; varying float vL; varying float vA; void main() { ${CLARTE} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** Ce qui dérive, respire, tombe (la neige) ou tourne (les engrenages) : le mouvement de chaque forme est écrit dans `aMouv`, comme dans Jump. */
const MOBILE = `attribute vec4 aMouv; uniform float uT; uniform float uN; varying float vL; varying float vA;
void main() {
  vec3 p = position; float t = 6.2832; ${CLARTE}
  if (aMouv.w > 1.5) {
    float a = aMouv.z * uT; vec2 q = p.xy - aMouv.xy;
    p.xy = aMouv.xy + mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  } else {
    float passe = step(.001, abs(aMouv.x));
    p.x += mix(aMouv.y * sin(t * (aMouv.w + uT * .05)), mod(aMouv.w * 80. + aMouv.x * uT, 80.) - 40., passe);
    p.y += aMouv.z < 0. ? mod(aMouv.w * 28. + aMouv.z * uT, 28.) - 14. : aMouv.z * sin(t * (aMouv.w * 1.7 + uT * .08));
    vA *= 1. - (1. - passe) * step(aMouv.y, .79) * (.3 + .3 * sin(t * (aMouv.w * 3. + uT * .22)));
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
/** La rampe, avec une lueur à mi-hauteur de l'écran, puis le fondu vers le ciel. Les couleurs sont déjà en sRGB : rien à convertir. */
const PEINDRE = `${GLSL_CIEL} uniform vec3 uR[4]; uniform float uK; varying float vL; varying float vA;
void main() {
  float y = 1. - gl_FragCoord.y / uH;
  float l = (vL * .8 + .2 * clamp(1. - abs(y - .55) * 1.6, 0., 1.)) * 3.;
  vec3 c = uR[0]; for (int i = 1; i < 4; i++) c = mix(c, uR[i], clamp(l - float(i - 1), 0., 1.));
  gl_FragColor = vec4(mix(c, ciel(), uK), vA);
}`;

interface PlanVu {
  p: Plan;
  mesh: Mesh;
  leger: boolean;
}
interface Paysage {
  groupe: Group;
  plans: PlanVu[];
  etapes: (() => void)[];
  /** 0 → 1 : l'apparition, quand il est construit. */
  vu: number;
  fondu: { value: number };
  materiaux: ShaderMaterial[];
}

export class Paysages {
  private readonly bandes = new Map<number, Paysage>();
  private readonly horloge = { value: 0 };
  /** Le palier allégé (`cadence`) : les plans marqués `leger`, plus rien qui bouge. */
  leger = false;

  constructor(
    private readonly ciel: Ciel,
    private readonly jour: number,
    private readonly reduit: boolean,
  ) {}

  /** Combien de paysages sont en mémoire, et si celui de la bande `b` est entier (tests, `?debug`). */
  get etat(): { bandes: number; triangles: number } {
    let triangles = 0;
    for (const p of this.bandes.values()) for (const { mesh } of p.plans) triangles += mesh.geometry.index!.count / 3;
    return { bandes: this.bandes.size, triangles };
  }

  private preparer(b: number): Paysage {
    const nom = this.ciel.themeDeBande(b);
    const ligne = PAYSAGES[nom];
    const fondu = { value: 1 };
    const { ciel, corps, accents } = ligne.couleurs;
    const norme = Math.sqrt(Math.max(...[...ciel, ...corps, ...accents].map((c) => luminanceDe(rvb(c)))));
    const uniforms = { ...this.ciel.uniformes, uR: { value: rampe(nom).map((c) => new Vector3(...c)) }, uN: { value: norme / CONTRE_JOUR[nom].clarte }, uK: fondu, uT: this.horloge };
    const mat = (vertexShader: string, reglages: object = {}): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader, fragmentShader: PEINDRE, vertexColors: true, side: DoubleSide, ...reglages });
    const materiaux = [mat(FIXE), mat(FIXE, VOILE), mat(MOBILE, VOILE)];
    const paysage: Paysage = { groupe: new Group(), plans: [], etapes: [], vu: 0, fondu, materiaux };
    const poser = (p: Plan, i: number, d: Dessin, mobile: boolean): void =>
      d.geometries().forEach((g, voile) => {
        if (!g) return;
        const mesh = new Mesh(g, materiaux[mobile ? 2 : voile]!);
        mesh.renderOrder = mobile ? ORDRE.voiles + i * 2 + 1 : voile ? ORDRE.voiles + i * 2 : ORDRE.fond - i;
        mesh.position.z = -9.5 + i + (mobile ? 0.2 : 0);
        mesh.frustumCulled = false;
        paysage.groupe.add(mesh);
        paysage.plans.push({ p, mesh, leger: !mobile && !!p.leger });
      });
    ligne.plans.forEach((p, i) => {
      const [x0, x1] = [-MARGE, (this.ciel.colonnes + 40) * p.fx + MARGE];
      const hasard = (): (() => number) => {
        const rng = new Rng((Math.imul(this.jour * 131 + b * 17 + i, 0x9e3779b1) >>> 0) || 1);
        return () => rng.int(10_000) / 10_000;
      };
      paysage.etapes.push(() => {
        const d = new Dessin();
        p.fixe(d, hasard(), x0, x1);
        poser(p, i, d, false);
      });
      if (!p.mobile) return;
      paysage.etapes.push(() => {
        const d = new Dessin();
        d.mouvement = [0, 0, 0, 0];
        p.mobile!(d, hasard(), x0, x1);
        poser(p, i, d, true);
      });
    });
    return paysage;
  }

  maj(v: VueDuFond, bande: number, s: number): void {
    const reste = (bande + 1) * this.ciel.colonnes - v.cam - v.largeur;
    const voulues = reste < AVANCE ? [bande, bande + 1] : [bande];
    for (const [b, p] of this.bandes)
      if (!voulues.includes(b)) {
        this.liberer(p);
        this.bandes.delete(b);
      }
    this.horloge.value = v.temps;
    let construit = false;
    for (const b of voulues) {
      let p = this.bandes.get(b);
      if (!p) {
        this.bandes.set(b, (p = this.preparer(b)));
        this.ciel.groupe.add(p.groupe);
      }
      if (p.etapes.length && !construit) {
        p.etapes.shift()!();
        construit = true; // un plan par image, jamais plus
      }
      // Le mouvement réduit ne fait rien apparaître peu à peu : le paysage est là dès qu'il est construit.
      if (!p.etapes.length) p.vu = this.reduit ? 1 : Math.min(1, p.vu + v.dt / APPARITION);
      const fondu = b === bande ? fonduDuPaysage(s, false) : fonduDuPaysage(s, true);
      p.fondu.value = 1 - (1 - fondu) * p.vu;
      p.groupe.visible = p.fondu.value < 0.999;
      if (p.groupe.visible) this.placer(p, v, b);
    }
  }

  private placer(paysage: Paysage, v: VueDuFond, b: number): void {
    const e = Math.min(HAUTEUR_MAX, v.hauteur) / TUILES;
    paysage.groupe.position.set(v.centreX, v.centreY, 0);
    paysage.groupe.scale.set(e, e, 1);
    const [demiL, demiH] = [v.largeur / 2 / e, v.hauteur / 2 / e];
    const x = this.reduit ? 0 : v.cam + v.largeur / 2 - b * this.ciel.colonnes;
    for (const { p, mesh, leger } of paysage.plans) {
      mesh.visible = leger || !this.leger;
      const px = -x * p.fx - (p.coin ? demiL * 0.48 : 0);
      const py = -p.horizon + (p.coin ? demiH * 0.73 : 0);
      if (!p.fuite) {
        mesh.position.x = px;
        mesh.position.y = py;
        continue;
      }
      // Le sol défile vers son point de fuite : un cisaillement, qui se referme à chaque ligne.
      const { pas, gain, vitesse } = p.fuite;
      const t = (x * vitesse) / (pas + gain * 5.45);
      const u = t - Math.floor(t);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.set(1, u * gain, 0, px - u * pas, 0, 1, 0, py, 0, 0, 1, mesh.position.z, 0, 0, 0, 1);
      mesh.matrixWorldNeedsUpdate = true;
    }
  }

  private liberer(p: Paysage): void {
    this.ciel.groupe.remove(p.groupe);
    for (const { mesh } of p.plans) mesh.geometry.dispose();
    for (const m of p.materiaux) m.dispose();
  }
  detruire(): void {
    for (const p of this.bandes.values()) this.liberer(p);
    this.bandes.clear();
  }
}
