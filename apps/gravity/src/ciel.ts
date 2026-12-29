// Lot DA8 — le ciel du contre-jour, dessiné tout de suite (un seul rectangle derrière tout), et **les paysages posés devant dès qu'ils sont chargés** (`decors.ts`, à la demande : la partie ne les attend jamais). Le passage d'un thème
// à l'autre fond les deux ciels ; les blocs, eux, gardent leur frontière exacte (`monde3d.ts`). Lecture seule : la caméra et l'ordre des thèmes.
import { CustomBlending, DoubleSide, Group, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import type { ThemeGravity } from "@cdj/gravity-sim";
import { cielFondu, passage } from "./contreJour";
import type { Paysages } from "./decors";

/** Ce qui est peint après les blocs, du plus proche au plus lointain, puis ce qui se mélange au fond. */
export const ORDRE = { fond: 20, ciel: 40, voiles: 41, ombre: 60, halos: 61 } as const;

/** Un voile : opaque pour Three (il garde sa place dans l'ordre ci-dessus), mélangé par la carte, jamais additif. L'opacité du canevas reste entière : sans cela, la page se verrait au travers. */
export const VOILE = { blending: CustomBlending, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor, side: DoubleSide, depthWrite: false } as const;

/** Ce que le fond lit à chaque image : la vue (cases), son centre, et le temps écoulé (s). */
export interface VueDuFond {
  cam: number;
  largeur: number;
  hauteur: number;
  centreX: number;
  centreY: number;
  /** Secondes de pas (la pause fige) ; 0 avec « réduire les animations ». */
  temps: number;
  dt: number;
}
export interface Fond {
  readonly groupe: Group;
  maj(v: VueDuFond): void;
  detruire(): void;
}

/** La couleur du ciel à la hauteur du pixel : lue par le ciel et par les paysages qui s'y fondent. */
export const GLSL_CIEL = `uniform vec3 uC[5]; uniform float uH;
vec3 ciel() { float y = (1. - gl_FragCoord.y / uH) * 4.; vec3 c = uC[0]; for (int i = 1; i < 5; i++) c = mix(c, uC[i], clamp(y - float(i - 1), 0., 1.)); return c; }`;

export class Ciel implements Fond {
  readonly groupe = new Group();
  /** Partagés avec les paysages : les cinq couleurs du ciel de l'image, et la hauteur du tampon (pixels). */
  readonly uniformes = { uC: { value: Array.from({ length: 5 }, () => new Vector3()) }, uH: { value: 1 } };
  private readonly mat = new ShaderMaterial({ uniforms: this.uniformes, vertexShader: "void main() { gl_Position = vec4(position.xy * 2., .999, 1.); }", fragmentShader: `${GLSL_CIEL} void main() { gl_FragColor = vec4(ciel(), 1.); }`, side: DoubleSide, depthWrite: false });
  private readonly geo = new PlaneGeometry(1, 1);
  paysages: Paysages | null = null;

  constructor(
    /** Le thème de la bande `b`, et la longueur d'une bande (colonnes). */
    readonly themeDeBande: (b: number) => ThemeGravity,
    readonly colonnes: number,
  ) {
    const m = new Mesh(this.geo, this.mat);
    m.frustumCulled = false;
    m.renderOrder = ORDRE.ciel;
    this.groupe.add(m);
  }

  /** La bande à gauche de l'écran, et l'avancement du passage à la suivante. */
  passage(v: Pick<VueDuFond, "cam" | "largeur">): { bande: number; s: number } {
    const bande = Math.max(0, Math.floor(v.cam / this.colonnes));
    return { bande, s: passage((bande + 1) * this.colonnes, v.cam, v.largeur) };
  }

  maj(v: VueDuFond): void {
    const { bande, s } = this.passage(v);
    cielFondu(this.themeDeBande(bande), this.themeDeBande(bande + 1), s).forEach((c, i) => this.uniformes.uC.value[i]!.set(...c));
    this.paysages?.maj(v, bande, s);
  }

  detruire(): void {
    this.paysages?.detruire();
    this.geo.dispose();
    this.mat.dispose();
  }
}
