// Lot TCG11b — **les pièces qui se voient derrière la voiture** : les flammes du turbo, la traînée, la plaque au pseudo. Rendu seul (rien ici ne touche à la simulation), **chargé à la demande**
// (`import()` depuis `enJeu.ts`, seulement quand le parcours est actif) et posé en enfant du groupe de la voiture : il part avec elle quand le jeu change de modèle.
//   - les flammes : deux cônes additifs (un bord et un cœur clair) à l'arrière, qui s'allument au turbo (plaque ou super turbo) et vacillent ; `arc` fait tourner la teinte ;
//   - la traînée : un seul `Points` (≤ 40 grains, un seul appel de dessin), **en repère du monde** (la matrice du nuage reste l'identité : il ne suit pas la voiture) ; quatre styles ;
//   - la plaque : un petit panneau au pare-chocs arrière, le **pseudo du joueur** dessus. **Le pseudo n'est dessiné que sur ta propre voiture** (le serveur n'a pas de filtre de mots : rien
//     n'est jamais montré chez les autres, lot PE1 pour la suite) ; ce module n'est monté que pour elle (`enJeu.ts`).
// Le coût des flammes et de la traînée a été mesuré au niveau de qualité le plus bas (README du lot) ; `regler({ trainee: false })` les coupe sous le seuil décidé par le jeu.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  Box3,
  type Object3D,
} from "three";
import { FLAMMES, PLAQUES } from "./piecesAspect";

/** Ce que l'accessoire montre : les trois pièces et le pseudo de la plaque. */
export interface ReglageAccessoires {
  flammes: string;
  plaque: string;
  trainee: string;
  pseudo: string;
  /** Faux : la traînée (le plus coûteux) est coupée — niveau de qualité le plus bas. */
  traineePermise: boolean;
  /** Faux : ni flammes ni plaque ni traînée (« Réduire les effets » ou qualité au plus bas, si la mesure l'a décidé). */
  actif: boolean;
}

export interface EtatAccessoires {
  vitesse: number;
  boost: boolean;
  turbo: boolean;
  /** Le Garage montre le turbo (bouton « Turbo ») : les flammes s'allument, la voiture est à l'arrêt. */
  force: boolean;
  /** Pixels par mètre à un mètre de la caméra (`hauteur ÷ (2 tan(fov/2))`) : la taille des grains de la traînée. */
  echelle: number;
}

export interface Accessoires {
  attacher(groupe: Group): void;
  detacher(): void;
  regler(r: ReglageAccessoires): void;
  frame(dt: number, e: EtatAccessoires): void;
  dispose(): void;
}

const GRAINS = 40;

interface ParamsTrainee {
  /** Grains par seconde. */
  debit: number;
  vie: number;
  taille: [number, number];
  vitesse: number;
  gravite: number;
  /** Fondu additif (lumière) ou normal (fumée). */
  additif: boolean;
  couleur(age: number, t: number): Color;
}

const clair = new Color();
const PARAMS: Readonly<Record<string, ParamsTrainee>> = {
  etincelles: { debit: 42, vie: 0.6, taille: [0.1, 0.03], vitesse: 1.6, gravite: 5, additif: true, couleur: (a) => clair.setHSL(0.1 - 0.05 * a, 1, 0.6 + 0.2 * (1 - a)) },
  ruban: { debit: 70, vie: 0.55, taille: [0.2, 0.06], vitesse: 0, gravite: 0, additif: true, couleur: (a, t) => clair.setHSL((t * 0.25 + a * 0.25) % 1, 1, 0.58) },
  fumee: { debit: 18, vie: 1.3, taille: [0.35, 1.5], vitesse: 0.5, gravite: -0.4, additif: false, couleur: (a, t) => clair.setHSL((t * 0.12) % 1, 0.75, 0.62 - 0.12 * a) },
  filantes: { debit: 14, vie: 1, taille: [0.2, 0.05], vitesse: 1.2, gravite: 0, additif: true, couleur: (a) => clair.setHSL(0.14, 0.4, 0.9 - 0.3 * a) },
};

const VERTEX = /* glsl */ `
attribute float aTaille; attribute vec4 aCouleur; uniform float uEchelle; varying vec4 vC;
void main() { vC = aCouleur; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aTaille * uEchelle / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FRAGMENT = /* glsl */ `
varying vec4 vC;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, d) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }`;

/** Le panneau de la plaque : un canvas 256 × 80 (fond, liseré, pseudo en capitales condensées, réduit pour tenir). */
function dessinerPlaque(toile: HTMLCanvasElement, style: string, pseudo: string) {
  const x = toile.getContext("2d");
  if (!x) return;
  const def = PLAQUES[style] ?? PLAQUES.blanche!;
  const W = toile.width;
  const H = toile.height;
  x.clearRect(0, 0, W, H);
  const cr = (a: number) => `#${a.toString(16).padStart(6, "0")}`;
  if (Array.isArray(def.fond)) {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, cr(def.fond[0]));
    g.addColorStop(1, cr(def.fond[1]));
    x.fillStyle = g;
  } else x.fillStyle = cr(def.fond);
  x.beginPath();
  x.roundRect(2, 2, W - 4, H - 4, 12);
  x.fill();
  if (def.damier) {
    x.save();
    x.clip();
    const c = 10;
    x.fillStyle = "#16181d";
    for (let i = 0; i * c < W; i++) for (const y of [0, H - c]) if ((i + (y ? 1 : 0)) % 2 === 0) x.fillRect(i * c, y, c, c);
    x.restore();
  }
  x.lineWidth = 4;
  x.strokeStyle = def.lisere;
  x.beginPath();
  x.roundRect(5, 5, W - 10, H - 10, 10);
  x.stroke();
  x.fillStyle = def.encre;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const texte = pseudo.toUpperCase();
  let taille = 46;
  x.font = `800 ${taille}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  while (taille > 18 && x.measureText(texte).width > W - 44) {
    taille -= 2;
    x.font = `800 ${taille}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  }
  x.fillText(texte, W / 2, H / 2 + 2);
}

export function creerAccessoires(): Accessoires {
  const racine = new Group();
  racine.name = "accessoires";
  let parent: Group | null = null;
  const boite = new Box3();
  const arriere = new Vector3(0, 0.4, -2);
  let largeur = 0.6;

  // --- Les flammes : deux cônes (bord + cœur) par échappement, pointe vers l'arrière (−z).
  const geoBord = new ConeGeometry(0.13, 1, 10, 1, true);
  geoBord.rotateX(-Math.PI / 2); // pointe vers −z
  geoBord.translate(0, 0, -0.5);
  const geoCoeur = new ConeGeometry(0.06, 0.62, 8, 1, true);
  geoCoeur.rotateX(-Math.PI / 2);
  geoCoeur.translate(0, 0, -0.31);
  const matBord = new MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false });
  const matCoeur = new MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false });
  const flammes = new Group();
  const cones: { bord: Mesh; coeur: Mesh }[] = [];
  for (let i = 0; i < 2; i++) {
    const bord = new Mesh(geoBord, matBord);
    const coeur = new Mesh(geoCoeur, matCoeur);
    bord.frustumCulled = coeur.frustumCulled = false;
    bord.renderOrder = coeur.renderOrder = 5;
    flammes.add(bord, coeur);
    cones.push({ bord, coeur });
  }
  flammes.visible = false;
  racine.add(flammes);

  // --- La plaque : un panneau fin au pare-chocs arrière, texture refaite quand le style ou le pseudo change.
  const toile = document.createElement("canvas");
  toile.width = 256;
  toile.height = 80;
  const textePlaque = new CanvasTexture(toile);
  textePlaque.colorSpace = SRGBColorSpace;
  const matPlaque = new MeshBasicMaterial({ map: textePlaque, transparent: true });
  const geoPlaque = new BoxGeometry(0.5, 0.156, 0.012);
  const matCote = new MeshBasicMaterial({ color: 0x20232a });
  const plaque = new Mesh(geoPlaque, [matCote, matCote, matCote, matCote, matPlaque, matCote]);
  plaque.rotation.y = Math.PI; // la face lisible (+z de la boîte) regarde en arrière
  plaque.visible = false;
  racine.add(plaque);
  let stylePlaque = "";
  let pseudoPlaque = "";

  // --- La traînée : des grains dans le repère du monde, un seul `Points`.
  const geo = new BufferGeometry();
  const pos = new Float32Array(GRAINS * 3);
  const taille = new Float32Array(GRAINS);
  const couleur = new Float32Array(GRAINS * 4);
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("aTaille", new BufferAttribute(taille, 1));
  geo.setAttribute("aCouleur", new BufferAttribute(couleur, 4));
  const uEchelle = { value: 600 };
  const matGrain = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uEchelle }, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const nuage = new Points(geo, matGrain);
  nuage.frustumCulled = false;
  // En repère du monde : le nuage ne suit pas la voiture. Sa matrice est remise à l'identité juste avant le dessin (la mise à jour des matrices de la voiture la recalcule à chaque image).
  nuage.onBeforeRender = () => nuage.matrixWorld.identity();
  nuage.renderOrder = 4;
  nuage.visible = false;
  racine.add(nuage);
  const grain = Array.from({ length: GRAINS }, () => ({ vivant: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, vie: 1 }));
  let reste = 0;
  let curseur = 0;
  let t = 0;
  let reglage: ReglageAccessoires = { flammes: "orange", plaque: "blanche", trainee: "aucune", pseudo: "", traineePermise: true, actif: true };
  let puissance = 0; // 0 à 1 : l'intensité des flammes, lissée
  const point = new Vector3();

  function mesurer(groupe: Group) {
    // Les mesures se font sans nos propres enfants (ils ne sont pas encore là, ou on les retire un instant).
    const etait = racine.parent === groupe;
    if (etait) groupe.remove(racine);
    groupe.updateMatrixWorld(true);
    boite.makeEmpty();
    boite.setFromObject(groupe);
    // Le groupe est posé dans la scène : la boîte est en monde ; on la ramène dans le repère de la voiture.
    const inv = groupe.matrixWorld.clone().invert();
    boite.applyMatrix4(inv);
    arriere.set(0, boite.min.y + 0.36, boite.min.z - 0.02);
    largeur = Math.max(0.3, (boite.max.x - boite.min.x) * 0.5 - 0.35);
    if (etait) groupe.add(racine);
  }

  function poser() {
    const x = Math.min(0.32, largeur);
    cones[0]!.bord.position.set(x, arriere.y - 0.06, arriere.z);
    cones[0]!.coeur.position.copy(cones[0]!.bord.position);
    cones[1]!.bord.position.set(-x, arriere.y - 0.06, arriere.z);
    cones[1]!.coeur.position.copy(cones[1]!.bord.position);
    plaque.position.set(0, arriere.y - 0.2, arriere.z - 0.01);
  }

  function colorerFlammes(id: string) {
    const def = FLAMMES[id] ?? FLAMMES.orange!;
    if (def) {
      matBord.color.setHex(def.bord);
      matCoeur.color.setHex(def.coeur);
    }
  }

  function majPlaque() {
    if (reglage.plaque === stylePlaque && reglage.pseudo === pseudoPlaque) return;
    stylePlaque = reglage.plaque;
    pseudoPlaque = reglage.pseudo;
    dessinerPlaque(toile, stylePlaque, pseudoPlaque || "TRACK");
    textePlaque.needsUpdate = true;
  }

  function emettre(p: ParamsTrainee, vitesse: number) {
    const g = grain[curseur]!;
    curseur = (curseur + 1) % GRAINS;
    point.set(arriere.x + (Math.random() - 0.5) * 0.4, arriere.y - 0.05 + Math.random() * 0.2, arriere.z - 0.15);
    parent!.localToWorld(point);
    g.vivant = true;
    g.x = point.x;
    g.y = point.y;
    g.z = point.z;
    g.vx = (Math.random() - 0.5) * p.vitesse;
    g.vy = Math.random() * p.vitesse * 0.6;
    g.vz = (Math.random() - 0.5) * p.vitesse;
    g.age = 0;
    g.vie = p.vie * (0.8 + Math.random() * 0.4);
    void vitesse;
  }

  function majGrains(dt: number, e: EtatAccessoires) {
    const p = reglage.trainee !== "aucune" && reglage.traineePermise && reglage.actif ? PARAMS[reglage.trainee] : undefined;
    if (!p) {
      if (nuage.visible) {
        nuage.visible = false;
        for (const g of grain) g.vivant = false;
      }
      return;
    }
    nuage.visible = true;
    matGrain.blending = p.additif ? AdditiveBlending : NormalBlending;
    if (e.vitesse > 4 && parent) {
      reste += dt * p.debit;
      while (reste >= 1) {
        reste -= 1;
        emettre(p, e.vitesse);
      }
    }
    for (let i = 0; i < GRAINS; i++) {
      const g = grain[i]!;
      if (g.vivant) {
        g.age += dt;
        if (g.age >= g.vie) g.vivant = false;
        else {
          g.vy -= p.gravite * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.z += g.vz * dt;
        }
      }
      const a = g.vivant ? g.age / g.vie : 1;
      pos[i * 3] = g.x;
      pos[i * 3 + 1] = g.y;
      pos[i * 3 + 2] = g.z;
      taille[i] = g.vivant ? p.taille[0] + (p.taille[1] - p.taille[0]) * a : 0;
      const c = p.couleur(a, t);
      couleur[i * 4] = c.r;
      couleur[i * 4 + 1] = c.g;
      couleur[i * 4 + 2] = c.b;
      couleur[i * 4 + 3] = g.vivant ? (1 - a) * (p.additif ? 0.9 : 0.55) : 0;
    }
    geo.getAttribute("position").needsUpdate = true;
    geo.getAttribute("aTaille").needsUpdate = true;
    geo.getAttribute("aCouleur").needsUpdate = true;
  }

  return {
    attacher(groupe) {
      if (parent === groupe) return;
      this.detacher();
      parent = groupe;
      mesurer(groupe);
      poser();
      groupe.add(racine);
    },
    detacher() {
      parent?.remove(racine);
      parent = null;
      for (const g of grain) g.vivant = false;
    },
    regler(r) {
      reglage = r;
      colorerFlammes(r.flammes);
      plaque.visible = r.actif;
      majPlaque();
    },
    frame(dt, e) {
      t += dt;
      uEchelle.value = e.echelle;
      if (!parent) return;
      const cible = !reglage.actif ? 0 : e.force || e.turbo ? 1 : e.boost ? 0.55 : 0;
      puissance += (cible - puissance) * Math.min(1, dt * 14);
      flammes.visible = puissance > 0.04;
      if (flammes.visible) {
        const vif = reglage.flammes === "arc";
        if (vif) {
          matBord.color.setHSL((t * 0.6) % 1, 1, 0.5);
          matCoeur.color.setHSL((t * 0.6 + 0.12) % 1, 0.9, 0.85);
        }
        cones.forEach((c, i) => {
          const flou = 0.85 + 0.15 * Math.sin(t * 52 + i * 2.1) + 0.08 * Math.sin(t * 91 + i);
          const longueur = (0.35 + 1.25 * puissance) * flou;
          c.bord.scale.set(0.6 + 0.6 * puissance, 0.6 + 0.6 * puissance, longueur);
          c.coeur.scale.set(0.7 + 0.4 * puissance, 0.7 + 0.4 * puissance, longueur * 0.9);
        });
      }
      majGrains(dt, e);
    },
    dispose() {
      this.detacher();
      for (const g of [geoBord, geoCoeur, geoPlaque, geo]) g.dispose();
      for (const m of [matBord, matCoeur, matPlaque, matCote, matGrain]) m.dispose();
      textePlaque.dispose();
    },
  };
}

/** Le groupe d'accessoires d'un objet (outil des tests). */
export const accessoiresDe = (o: Object3D): Object3D | undefined => o.children.find((c) => c.name === "accessoires");
