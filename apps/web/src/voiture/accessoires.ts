// Lot TCG11b, refait au lot TCG11c — **les pièces qui se voient derrière la voiture** : le turbo (les flammes), la traînée, la plaque au pseudo. Rendu seul (rien ici ne touche à la simulation),
// **chargé à la demande** (`import()` depuis `enJeu.ts`, seulement quand le parcours est actif) et posé en enfant du groupe de la voiture : il part avec elle quand le jeu change de modèle.
//   - le turbo (inspiré du « boost » de Rocket League) : par échappement, un panache en goutte (surface de révolution) dont un nuanceur fait la flamme — cœur blanc très chaud, bord de la
//     couleur choisie, ondulation qui court le long du jet, bord adouci par la vue de côté —, un noyau plus fin, un éclat lumineux (sprite additif) à la tuyère, un **flash à l'allumage**
//     (l'éclat gonfle, le jet dépasse, des braises partent) et des braises qui s'envolent tant qu'il brûle ; `arc` fait tourner la teinte ;
//   - la traînée : pour `ruban` (néon arc-en-ciel), `etincelles` (filet incandescent) et `filantes` (étoile filante) **un vrai ruban lumineux par échappement** (un seul maillage, deux rubans, 26 points
//     chacun, qui se retourne vers la caméra, s'effile et s'efface) ; `etincelles` y ajoute des étincelles et `fumee` est un nuage de bouffées douces (un seul `Points`), tous **en repère du
//     monde** (ils ne suivent pas la voiture). Au Garage, le turbo fait défiler la traînée comme si la voiture roulait ;
//   - la plaque : un petit panneau au pare-chocs arrière, le **pseudo du joueur** dessus. **Le pseudo n'est dessiné que sur ta propre voiture** (le serveur n'a pas de filtre de mots : rien
//     n'est jamais montré chez les autres, lot PE1 pour la suite) ; ce module n'est monté que pour elle (`enJeu.ts`).
// Le coût a été mesuré au niveau de qualité le plus bas (README du lot) ; `regler({ trainee: false })` coupe la traînée sous le seuil décidé par le jeu.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Points,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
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
  /** Le Garage montre le turbo (bouton « Turbo ») : les flammes s'allument, la voiture est à l'arrêt, la traînée défile. */
  force: boolean;
  /** Pixels par mètre à un mètre de la caméra (`hauteur ÷ (2 tan(fov/2))`) : la taille des grains. */
  echelle: number;
  /** La position de la caméra dans le monde : les rubans de la traînée se tournent vers elle (sans elle, ils restent à plat). */
  camera?: Vector3;
}

export interface Accessoires {
  attacher(groupe: Group): void;
  detacher(): void;
  regler(r: ReglageAccessoires): void;
  frame(dt: number, e: EtatAccessoires): void;
  dispose(): void;
}

/** Les grains de la traînée (étincelles, fumée) et ceux des braises du turbo. */
const GRAINS = 64;
const BRAISES = 24;
/** Points d'un ruban ; la durée d'un point est `vie / (POINTS − 1)`. */
const POINTS = 26;
/** Vitesse de défilement de la traînée quand le Garage montre le turbo (m/s). */
const DEFILE = 9;

interface ParamsGrains {
  /** Grains par seconde. */
  debit: number;
  vie: number;
  taille: [number, number];
  vitesse: number;
  gravite: number;
  /** Fondu additif (lumière) ou normal (fumée). */
  additif: boolean;
  couleur(age: number, t: number): Color;
  /** Opacité maximale. */
  opacite: number;
}

const clair = new Color();
const GRAINS_PARAMS: Readonly<Record<string, ParamsGrains>> = {
  etincelles: { debit: 60, vie: 0.7, taille: [0.09, 0.025], vitesse: 2.4, gravite: 6, additif: true, opacite: 1, couleur: (a) => clair.setHSL(0.11 - 0.07 * a, 1, 0.62 + 0.25 * (1 - a)) },
  fumee: { debit: 26, vie: 1.5, taille: [0.3, 1.5], vitesse: 0.55, gravite: -0.45, additif: false, opacite: 0.5, couleur: (a, t) => clair.setHSL((t * 0.1) % 1, 0.55, 0.78 - 0.22 * a) },
  braises: { debit: 0, vie: 0.55, taille: [0.07, 0.015], vitesse: 2.2, gravite: 4, additif: true, opacite: 1, couleur: (a) => clair.setHSL(0.1 - 0.06 * a, 1, 0.7 - 0.2 * a) },
};

/** Les rubans : style du nuanceur, durée de vie (s) et demi-largeur (m). */
const RUBANS: Readonly<Record<string, { style: number; vie: number; largeur: number }>> = {
  ruban: { style: 0, vie: 1, largeur: 0.22 },
  etincelles: { style: 1, vie: 0.5, largeur: 0.07 },
  filantes: { style: 2, vie: 1.5, largeur: 0.11 },
};

const VERTEX_GRAIN = /* glsl */ `
attribute float aTaille; attribute vec4 aCouleur; uniform float uEchelle; varying vec4 vC;
void main() { vC = aCouleur; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aTaille * uEchelle / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FRAGMENT_GRAIN = /* glsl */ `
varying vec4 vC;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 3.2) * (1.0 - smoothstep(0.85, 1.0, d)) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }`;

/** Le panache : en goutte, un jet qui ondule ; la couleur passe du blanc très chaud (tuyère) à la couleur du bord ; le bord de côté s'efface (volume). */
const VERTEX_FLAMME = /* glsl */ `
uniform float uT; uniform float uPower; uniform float uPhase;
varying float vU; varying vec3 vN; varying vec3 vV;
void main() {
  float u = clamp(-position.z, 0.0, 1.0);
  vU = u;
  vec3 p = position;
  float onde = sin(u * 11.0 - uT * 38.0 + uPhase) * 0.09 + sin(u * 23.0 - uT * 61.0 + uPhase * 2.0) * 0.05;
  p.xy *= 1.0 + onde * u;
  p.x += sin(u * 6.0 - uT * 27.0 + uPhase) * 0.035 * u * uPower;
  p.y += cos(u * 5.0 - uT * 23.0 + uPhase) * 0.025 * u * uPower;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT_FLAMME = /* glsl */ `
uniform float uT; uniform float uPower; uniform float uPhase; uniform float uFlash; uniform vec3 uBord; uniform vec3 uCoeur;
varying float vU; varying vec3 vN; varying vec3 vV;
void main() {
  float u = vU;
  float face = abs(dot(normalize(vN), normalize(vV)));
  float volume = pow(face, 0.65);
  float vacille = 0.8 + 0.12 * sin(u * 16.0 - uT * 45.0 + uPhase) + 0.08 * sin(u * 37.0 - uT * 83.0 + uPhase);
  float chaud = pow(1.0 - u, 2.4);
  vec3 col = mix(uBord, uCoeur, chaud);
  col += uCoeur * pow(1.0 - u, 6.0) * 1.6;
  col *= 1.25 + 0.9 * uFlash;
  float a = pow(1.0 - u, 1.1) * volume * vacille * uPower * smoothstep(0.0, 0.05, u + 0.04);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, min(1.0, a * (1.0 + 0.6 * uFlash)));
}`;

/** Les rubans de la traînée : `aUV.x` va de −1 à 1 en travers, `aUV.y` de 0 (la tête) à 1 (la fin) ; trois styles (néon, filet incandescent, étoile filante). */
const VERTEX_RUBAN = /* glsl */ `
attribute vec2 aUV; varying vec2 vUV;
void main() { vUV = aUV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT_RUBAN = /* glsl */ `
uniform float uT; uniform float uStyle; varying vec2 vUV;
vec3 teinte(float h) { vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return 0.15 + 0.85 * k; }
void main() {
  float en = abs(vUV.x);
  float a = vUV.y;
  float bord = 1.0 - smoothstep(0.3, 1.0, en);
  float coeur = pow(1.0 - en, 3.0);
  float fondu = pow(1.0 - a, 1.4);
  vec3 col; float alpha;
  if (uStyle < 0.5) {
    vec3 arc = teinte(fract(uT * 0.35 - a * 0.9));
    col = mix(arc, vec3(1.0), coeur * 0.8) * (1.0 + coeur * 0.9);
    alpha = bord * fondu;
  } else if (uStyle < 1.5) {
    col = mix(vec3(1.0, 0.93, 0.55), vec3(1.0, 0.3, 0.04), a) + coeur * vec3(0.9, 0.6, 0.2);
    alpha = bord * fondu * (0.7 + 0.3 * sin(a * 42.0 - uT * 34.0));
  } else {
    col = mix(vec3(1.0), vec3(1.0, 0.78, 0.4), a) * (1.0 + coeur);
    alpha = pow(coeur, 0.45) * fondu * (0.65 + 0.35 * sin(a * 64.0 - uT * 22.0));
  }
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}`;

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


/** Un nuage de grains en repère du monde : un seul `Points`, `n` grains, dessinés en lumière ou en fumée. */
function creerGrains(n: number, echelle: { value: number }) {
  const geo = new BufferGeometry();
  const pos = new Float32Array(n * 3);
  const taille = new Float32Array(n);
  const couleur = new Float32Array(n * 4);
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("aTaille", new BufferAttribute(taille, 1));
  geo.setAttribute("aCouleur", new BufferAttribute(couleur, 4));
  const mat = new ShaderMaterial({ vertexShader: VERTEX_GRAIN, fragmentShader: FRAGMENT_GRAIN, uniforms: { uEchelle: echelle }, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const nuage = new Points(geo, mat);
  nuage.frustumCulled = false;
  // En repère du monde : le nuage ne suit pas la voiture. Sa matrice est remise à l'identité juste avant le dessin (la mise à jour des matrices de la voiture la recalcule à chaque image).
  nuage.onBeforeRender = () => nuage.matrixWorld.identity();
  nuage.renderOrder = 4;
  nuage.visible = false;
  const grain = Array.from({ length: n }, () => ({ vivant: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, vie: 1 }));
  let curseur = 0;
  return {
    nuage,
    mat,
    geo,
    emettre(p: ParamsGrains, x: number, y: number, z: number, ax = 0, ay = 0, az = 0) {
      const g = grain[curseur]!;
      curseur = (curseur + 1) % n;
      g.vivant = true;
      g.x = x;
      g.y = y;
      g.z = z;
      g.vx = (Math.random() - 0.5) * p.vitesse + ax;
      g.vy = Math.random() * p.vitesse * 0.6 + ay;
      g.vz = (Math.random() - 0.5) * p.vitesse + az;
      g.age = 0;
      g.vie = p.vie * (0.8 + Math.random() * 0.4);
    },
    vider() {
      nuage.visible = false;
      for (const g of grain) g.vivant = false;
    },
    maj(p: ParamsGrains, dt: number, t: number) {
      mat.blending = p.additif ? AdditiveBlending : NormalBlending;
      let vivants = 0;
      for (let i = 0; i < n; i++) {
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
        couleur[i * 4 + 3] = g.vivant ? (1 - a) * p.opacite : 0;
        if (g.vivant) vivants++;
      }
      nuage.visible = vivants > 0;
      geo.getAttribute("position").needsUpdate = true;
      geo.getAttribute("aTaille").needsUpdate = true;
      geo.getAttribute("aCouleur").needsUpdate = true;
    },
  };
}

/** L'éclat à la tuyère : un disque de lumière doux (dégradé radial), dessiné une seule fois. */
function textureEclat(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const d = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, "rgba(255,255,255,1)");
  d.addColorStop(0.25, "rgba(255,255,255,0.55)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = d;
  x.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Le panache : une goutte (rayon qui gonfle puis se resserre), le long de −z, de la tuyère (u = 0) à la pointe (u = 1). */
function geometrieGoutte(rayon: number): LatheGeometry {
  const profil: Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const r = rayon * (0.42 + 0.58 * Math.sin(Math.PI * Math.pow(u, 0.6))) * Math.pow(1 - u, 0.55);
    profil.push(new Vector2(Math.max(0, r), u));
  }
  const g = new LatheGeometry(profil, 14);
  g.rotateX(-Math.PI / 2); // y → −z : la pointe vers l'arrière
  return g;
}

export function creerAccessoires(): Accessoires {
  const racine = new Group();
  racine.name = "accessoires";
  let parent: Group | null = null;
  const boite = new Box3();
  const arriere = new Vector3(0, 0.4, -2);
  let largeur = 0.6;
  const echelle = { value: 600 };
  const uT = { value: 0 };

  // --- Le turbo : par échappement, un panache (bord) et un noyau (cœur), un éclat ; tout en lumière additive.
  const geoPanache = geometrieGoutte(0.15);
  const geoNoyau = geometrieGoutte(0.075);
  const uniformesFlamme = (phase: number) => ({ uT, uPower: { value: 0 }, uPhase: { value: phase }, uFlash: { value: 0 }, uBord: { value: new Color(0xff7a1a) }, uCoeur: { value: new Color(0xfff0b8) } });
  const matFlamme = (phase: number) => new ShaderMaterial({ vertexShader: VERTEX_FLAMME, fragmentShader: FRAGMENT_FLAMME, uniforms: uniformesFlamme(phase), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const eclatTexture = textureEclat();
  const flammes = new Group();
  const tuyeres: { panache: Mesh; noyau: Mesh; matP: ShaderMaterial; matN: ShaderMaterial; eclat: Sprite }[] = [];
  for (let i = 0; i < 2; i++) {
    const matP = matFlamme(i * 2.1);
    const matN = matFlamme(i * 2.1 + 1.3);
    const panache = new Mesh(geoPanache, matP);
    const noyau = new Mesh(geoNoyau, matN);
    const eclat = new Sprite(new SpriteMaterial({ map: eclatTexture, color: 0xff9a3a, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    panache.frustumCulled = noyau.frustumCulled = eclat.frustumCulled = false;
    panache.renderOrder = noyau.renderOrder = 5;
    eclat.renderOrder = 6;
    flammes.add(panache, noyau, eclat);
    tuyeres.push({ panache, noyau, matP, matN, eclat });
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

  // --- La traînée : des grains (étincelles, fumée) et des rubans, dans le repère du monde.
  const traine = creerGrains(GRAINS, echelle);
  racine.add(traine.nuage);
  const braises = creerGrains(BRAISES, echelle);
  braises.nuage.renderOrder = 6;
  racine.add(braises.nuage);
  let reste = 0;
  let resteBraises = 0;

  /** Deux rubans (un par échappement) dans un seul maillage : 2 × POINTS × 2 sommets ; les points en trop se replient sur le dernier (triangles vides). */
  const SOMMETS = 2 * POINTS * 2;
  const posR = new Float32Array(SOMMETS * 3);
  const uvR = new Float32Array(SOMMETS * 2);
  const geoRuban = new BufferGeometry();
  geoRuban.setAttribute("position", new BufferAttribute(posR, 3));
  geoRuban.setAttribute("aUV", new BufferAttribute(uvR, 2));
  const indices: number[] = [];
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < POINTS - 1; k++) {
      const a = r * POINTS * 2 + k * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geoRuban.setIndex(indices);
  const uStyle = { value: 0 };
  const matRuban = new ShaderMaterial({ vertexShader: VERTEX_RUBAN, fragmentShader: FRAGMENT_RUBAN, uniforms: { uT, uStyle }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const ruban = new Mesh(geoRuban, matRuban);
  ruban.frustumCulled = false;
  ruban.onBeforeRender = () => ruban.matrixWorld.identity();
  ruban.renderOrder = 4;
  ruban.visible = false;
  racine.add(ruban);
  const fils = [0, 1].map(() => ({ p: new Float32Array(POINTS * 3), age: new Float32Array(POINTS), n: 0, acc: 0 }));

  let t = 0;
  let reglage: ReglageAccessoires = { flammes: "orange", plaque: "blanche", trainee: "aucune", pseudo: "", traineePermise: true, actif: true };
  let puissance = 0; // 0 à 1 : l'intensité du turbo, lissée
  let flash = 0; // 1 à l'allumage, retombe en un quart de seconde
  const point = new Vector3();
  const avant = new Vector3();
  const lateral = new Vector3();
  const tangente = new Vector3();
  const versCamera = new Vector3();
  const sortie = new Vector3();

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

  const xTuyere = () => Math.min(0.32, largeur);
  function poser() {
    const x = xTuyere();
    tuyeres.forEach((tu, i) => {
      const s = i === 0 ? 1 : -1;
      tu.panache.position.set(s * x, arriere.y - 0.06, arriere.z);
      tu.noyau.position.copy(tu.panache.position);
      tu.eclat.position.set(s * x, arriere.y - 0.06, arriere.z - 0.05);
    });
    plaque.position.set(0, arriere.y - 0.2, arriere.z - 0.01);
  }

  function colorerFlammes(id: string) {
    const def = FLAMMES[id] ?? FLAMMES.orange!;
    if (!def) return;
    for (const tu of tuyeres) {
      tu.matP.uniforms.uBord!.value.setHex(def.bord);
      tu.matP.uniforms.uCoeur!.value.setHex(def.coeur);
      tu.matN.uniforms.uBord!.value.setHex(def.coeur);
      tu.matN.uniforms.uCoeur!.value.setHex(0xffffff);
      (tu.eclat.material as SpriteMaterial).color.setHex(def.bord);
    }
  }

  function majPlaque() {
    if (reglage.plaque === stylePlaque && reglage.pseudo === pseudoPlaque) return;
    stylePlaque = reglage.plaque;
    pseudoPlaque = reglage.pseudo;
    dessinerPlaque(toile, stylePlaque, pseudoPlaque || "TRACK");
    textePlaque.needsUpdate = true;
  }

  /** La sortie d'une tuyère dans le monde (`i` : 0 à droite, 1 à gauche). */
  function tuyereMonde(i: number, v: Vector3): Vector3 {
    v.set((i === 0 ? 1 : -1) * xTuyere(), arriere.y - 0.06, arriere.z - 0.04);
    return parent!.localToWorld(v);
  }

  function majFlammes(dt: number, cible: number) {
    if (cible - puissance > 0.5 && puissance < 0.15) {
      flash = 1; // l'allumage : un éclat qui gonfle, un jet qui dépasse, des braises
      for (let k = 0; k < 10 && parent; k++) {
        tuyereMonde(k % 2, point);
        braises.emettre(GRAINS_PARAMS.braises!, point.x, point.y, point.z, 0, 0.4, 0);
      }
    }
    puissance += (cible - puissance) * Math.min(1, dt * 14);
    flash = Math.max(0, flash - dt * 4);
    flammes.visible = puissance > 0.04;
    if (!flammes.visible) {
      if (braises.nuage.visible && !reglage.actif) braises.vider();
      return;
    }
    const arc = reglage.flammes === "arc";
    tuyeres.forEach((tu, i) => {
      if (arc) {
        tu.matP.uniforms.uBord!.value.setHSL((t * 0.6) % 1, 1, 0.5);
        tu.matP.uniforms.uCoeur!.value.setHSL((t * 0.6 + 0.12) % 1, 0.9, 0.85);
        tu.matN.uniforms.uBord!.value.setHSL((t * 0.6 + 0.12) % 1, 0.9, 0.85);
        (tu.eclat.material as SpriteMaterial).color.setHSL((t * 0.6) % 1, 1, 0.55);
      }
      const flou = 0.88 + 0.12 * Math.sin(t * 52 + i * 2.1) + 0.06 * Math.sin(t * 91 + i);
      const longueur = (0.45 + 1.7 * puissance + 0.7 * flash) * flou;
      const gros = 0.55 + 0.65 * puissance + 0.35 * flash;
      tu.panache.scale.set(gros, gros, longueur);
      tu.noyau.scale.set(gros * 0.95, gros * 0.95, longueur * 0.62);
      for (const m of [tu.matP, tu.matN]) {
        m.uniforms.uPower!.value = Math.min(1, puissance * 1.1);
        m.uniforms.uFlash!.value = flash;
      }
      const eclat = tu.eclat;
      const dim = (0.38 + 0.55 * puissance + 1.1 * flash) * (0.92 + 0.08 * Math.sin(t * 70 + i));
      eclat.scale.set(dim, dim, 1);
      (eclat.material as SpriteMaterial).opacity = Math.min(1, 0.35 + 0.65 * puissance);
    });
    // Des braises qui s'envolent tant que le turbo brûle franchement.
    if (puissance > 0.6 && parent) {
      resteBraises += dt * 34 * puissance;
      while (resteBraises >= 1) {
        resteBraises -= 1;
        tuyereMonde(Math.random() < 0.5 ? 0 : 1, point);
        braises.emettre(GRAINS_PARAMS.braises!, point.x, point.y, point.z);
      }
    }
  }

  function majRubans(dt: number, e: EtatAccessoires, p: { style: number; vie: number; largeur: number }) {
    if (!parent) return;
    uStyle.value = p.style;
    const roule = e.vitesse > 4;
    const intervalle = p.vie / (POINTS - 1);
    let visible = false;
    for (let r = 0; r < 2; r++) {
      const f = fils[r]!;
      // Les points déjà posés vieillissent ; au Garage le turbo les fait défiler vers l'arrière.
      for (let i = f.n === 0 ? 0 : roule ? 1 : 0; i < f.n; i++) {
        f.age[i] = f.age[i]! + dt;
        if (e.force && i > 0) {
          f.p[i * 3] = f.p[i * 3]! - avant.x * DEFILE * dt;
          f.p[i * 3 + 1] = f.p[i * 3 + 1]! - avant.y * DEFILE * dt;
          f.p[i * 3 + 2] = f.p[i * 3 + 2]! - avant.z * DEFILE * dt;
        }
      }
      while (f.n > 0 && f.age[f.n - 1]! > p.vie) f.n--;
      if (roule) {
        tuyereMonde(r, point);
        if (f.n === 0) f.n = 1;
        f.p[0] = point.x; // la tête reste collée à la tuyère
        f.p[1] = point.y;
        f.p[2] = point.z;
        f.age[0] = 0;
        f.acc += dt;
        if (f.acc >= intervalle) {
          f.acc %= intervalle;
          f.n = Math.min(POINTS, f.n + 1);
          f.p.copyWithin(3, 0, (f.n - 1) * 3);
          f.age.copyWithin(1, 0, f.n - 1);
          f.age[1] = 0;
        }
      } else f.acc = 0;
      // Le maillage : à chaque point, un côté et l'autre, tournés vers la caméra.
      const base = r * POINTS * 2;
      const n = f.n;
      for (let k = 0; k < POINTS; k++) {
        const kk = Math.min(k, Math.max(0, n - 1));
        const x = f.p[kk * 3]!;
        const y = f.p[kk * 3 + 1]!;
        const z = f.p[kk * 3 + 2]!;
        let demi = 0;
        const a = n > 1 ? Math.min(1, f.age[kk]! / p.vie) : 1;
        if (k < n && n > 1) {
          const k0 = Math.max(0, kk - 1);
          const k1 = Math.min(n - 1, kk + 1);
          tangente.set(f.p[k0 * 3]! - f.p[k1 * 3]!, f.p[k0 * 3 + 1]! - f.p[k1 * 3 + 1]!, f.p[k0 * 3 + 2]! - f.p[k1 * 3 + 2]!);
          if (tangente.lengthSq() < 1e-8) tangente.copy(avant);
          if (e.camera) versCamera.set(e.camera.x - x, e.camera.y - y, e.camera.z - z);
          else versCamera.set(0, 1, 0);
          lateral.crossVectors(tangente, versCamera);
          if (lateral.lengthSq() < 1e-10) lateral.set(0, 1, 0).cross(tangente);
          lateral.normalize();
          demi = p.largeur * Math.pow(1 - a, 0.55) * (p.style === 0 ? 1 + 0.5 * Math.sin(a * 6) : 1);
        }
        const o = (base + k * 2) * 3;
        posR[o] = x + lateral.x * demi;
        posR[o + 1] = y + lateral.y * demi;
        posR[o + 2] = z + lateral.z * demi;
        posR[o + 3] = x - lateral.x * demi;
        posR[o + 4] = y - lateral.y * demi;
        posR[o + 5] = z - lateral.z * demi;
        const u = (base + k * 2) * 2;
        const ay = k < n ? a : 1;
        uvR[u] = -1;
        uvR[u + 1] = ay;
        uvR[u + 2] = 1;
        uvR[u + 3] = ay;
      }
      if (n > 1) visible = true;
    }
    ruban.visible = visible;
    geoRuban.getAttribute("position").needsUpdate = true;
    geoRuban.getAttribute("aUV").needsUpdate = true;
  }

  function majTraine(dt: number, e: EtatAccessoires) {
    if (parent) {
      avant.set(0, 0, 1); // l'avant de la voiture dans le monde
      parent.localToWorld(avant);
      parent.localToWorld(sortie.set(0, 0, 0));
      avant.sub(sortie).normalize();
    }
    const id = reglage.trainee;
    const permise = id !== "aucune" && reglage.traineePermise && reglage.actif;
    const rub = permise ? RUBANS[id] : undefined;
    const gr = permise ? GRAINS_PARAMS[id] : undefined;
    if (rub) majRubans(dt, e, rub);
    else if (ruban.visible) {
      ruban.visible = false;
      for (const f of fils) f.n = 0;
    }
    if (!gr) {
      if (traine.nuage.visible) traine.vider();
      return;
    }
    if (e.vitesse > 4 && parent) {
      reste += dt * gr.debit;
      while (reste >= 1) {
        reste -= 1;
        point.set(arriere.x + (Math.random() - 0.5) * 0.4, arriere.y - 0.05 + Math.random() * 0.2, arriere.z - 0.15);
        parent.localToWorld(point);
        if (e.force) traine.emettre(gr, point.x, point.y, point.z, -avant.x * DEFILE, -avant.y * DEFILE, -avant.z * DEFILE); // au Garage : les grains partent vers l'arrière, comme en roulant
        else traine.emettre(gr, point.x, point.y, point.z);
      }
    }
    traine.maj(gr, dt, t);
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
      traine.vider();
      braises.vider();
      ruban.visible = false;
      for (const f of fils) f.n = 0;
    },
    regler(r) {
      reglage = r;
      colorerFlammes(r.flammes);
      plaque.visible = r.actif;
      majPlaque();
    },
    frame(dt, e) {
      t += dt;
      uT.value = t;
      echelle.value = e.echelle;
      if (!parent) return;
      const cible = !reglage.actif ? 0 : e.force || e.turbo ? 1 : e.boost ? 0.55 : 0;
      majFlammes(dt, cible);
      if (braises.nuage.visible || flammes.visible) braises.maj(GRAINS_PARAMS.braises!, dt, t);
      majTraine(dt, e);
    },
    dispose() {
      this.detacher();
      for (const g of [geoPanache, geoNoyau, geoPlaque, geoRuban, traine.geo, braises.geo]) g.dispose();
      for (const m of [matPlaque, matCote, matRuban, traine.mat, braises.mat]) m.dispose();
      for (const tu of tuyeres) {
        tu.matP.dispose();
        tu.matN.dispose();
        (tu.eclat.material as SpriteMaterial).dispose();
      }
      eclatTexture.dispose();
      textePlaque.dispose();
    },
  };
}

/** Le groupe d'accessoires d'un objet (outil des tests). */
export const accessoiresDe = (o: Object3D): Object3D | undefined => o.children.find((c) => c.name === "accessoires");
