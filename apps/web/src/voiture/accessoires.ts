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
// Lot TCG11d — les effets, plus francs : **flammes** (cinq formes : goutte, jet, torche, comète, plume ; plus longues et plus vives, un jet qui grandit à l'entrée d'un turbo, **une forme à part au
// super turbo** : cône de choc en spirale, et des **pétarades** — petites flammes et claquements — quand on lève le pied à haut régime), **traînée** (un vrai ruban lumineux, plus long et plus
// lumineux avec la vitesse : ruban, éclairs, étincelles, arc-en-ciel…) et **néons** sous caisse (un halo posé au sol, sans lumière de plus ; fixes ou pulsés au rythme du moteur ; francs la nuit,
// discrets le jour). **« Réduire les effets » atténue** les flammes et la traînée et coupe les pétarades ; les néons restent.
// Le coût a été mesuré au niveau de qualité le plus bas (README du lot) ; `regler({ legere: true })` raccourcit la traînée sous le seuil décidé par le jeu.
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
  PlaneGeometry,
  type Object3D,
} from "three";
import { FLAMMES, NEONS, PLAQUES } from "./piecesAspect";

/** Ce que l'accessoire montre : les trois pièces et le pseudo de la plaque. */
export interface ReglageAccessoires {
  flammes: string;
  plaque: string;
  trainee: string;
  pseudo: string;
  /** Faux : la traînée (le plus coûteux) est coupée. */
  traineePermise: boolean;
  /** Faux : ni flammes ni plaque ni traînée ni néons (voiture sans pièces). */
  actif: boolean;
  /** La forme des flammes (`goutte`, `jet`, `torche`, `comete`, `plume`). */
  style: string;
  /** Les néons : la couleur (`aucun` : éteints) et le mode (`fixe`, `pulse`). */
  neon: string;
  neonMode: string;
  /** « Réduire les effets » : flammes et traînée atténuées, pas de pétarades ; les néons restent. */
  attenue: boolean;
  /** Niveau de qualité le plus bas : une traînée plus courte (moins de points, moins de largeur). */
  legere: boolean;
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
  /** Le Garage montre le super turbo (la forme à part). */
  forceSuper?: boolean;
  /** L'accélérateur, 0 à 1 (les pétarades : on le lève à haut régime). */
  gaz?: number;
  /** Le régime du moteur (0 à 1, `engineSound(...).rpm`, calculé par le jeu) : le rythme des néons pulsés. */
  regime?: number;
  /** Combien la scène est sombre, 0 (plein jour) à 1 (nuit) : les néons s'y voient franchement. */
  nuit?: number;
  /** Le niveau sonore du jeu (volume général × effets) pour les claquements ; 0 : muet. */
  volume?: number;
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
const POINTS = 36;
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
  ruban: { style: 0, vie: 1, largeur: 0.2 },
  etincelles: { style: 1, vie: 0.55, largeur: 0.08 },
  filantes: { style: 2, vie: 1.5, largeur: 0.11 },
  eclairs: { style: 3, vie: 0.7, largeur: 0.13 },
  arcenciel: { style: 4, vie: 1.1, largeur: 0.26 },
};

/** Les formes des flammes : longueur, largeur, part du noyau, ondulation et grains par seconde (la `goutte` est celle de TCG11c, en plus long et plus vif). */
const FORMES: Readonly<Record<string, { long: number; large: number; noyau: number; onde: number; braises: number }>> = {
  goutte: { long: 1.25, large: 1.1, noyau: 0.62, onde: 1, braises: 34 },
  jet: { long: 1.9, large: 0.72, noyau: 0.8, onde: 0.3, braises: 20 },
  torche: { long: 1.0, large: 1.55, noyau: 0.5, onde: 1.9, braises: 58 },
  comete: { long: 1.7, large: 0.95, noyau: 0.55, onde: 0.7, braises: 44 },
  plume: { long: 1.45, large: 1.25, noyau: 0.58, onde: 1.1, braises: 30 },
};
const STYLE_FLAMME: Readonly<Record<string, number>> = { goutte: 0, jet: 1, torche: 2, comete: 3, plume: 4 };

const VERTEX_GRAIN = /* glsl */ `
attribute float aTaille; attribute vec4 aCouleur; uniform float uEchelle; varying vec4 vC;
void main() { vC = aCouleur; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aTaille * uEchelle / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FRAGMENT_GRAIN = /* glsl */ `
varying vec4 vC;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 3.2) * (1.0 - smoothstep(0.85, 1.0, d)) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }`;

/** Le panache : en goutte, un jet qui ondule ; la couleur passe du blanc très chaud (tuyère) à la couleur du bord ; le bord de côté s'efface (volume). */
const VERTEX_FLAMME = /* glsl */ `
uniform float uT; uniform float uPower; uniform float uPhase; uniform float uWob;
varying float vU; varying vec3 vN; varying vec3 vV; varying float vA;
void main() {
  float u = clamp(-position.z, 0.0, 1.0);
  vU = u;
  vA = atan(position.y, position.x);
  vec3 p = position;
  float onde = (sin(u * 11.0 - uT * 38.0 + uPhase) * 0.09 + sin(u * 23.0 - uT * 61.0 + uPhase * 2.0) * 0.05) * uWob;
  p.xy *= 1.0 + onde * u;
  p.x += sin(u * 6.0 - uT * 27.0 + uPhase) * 0.035 * u * uPower * uWob;
  p.y += cos(u * 5.0 - uT * 23.0 + uPhase) * 0.025 * u * uPower * uWob;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT_FLAMME = /* glsl */ `
uniform float uT; uniform float uPower; uniform float uPhase; uniform float uFlash; uniform vec3 uBord; uniform vec3 uCoeur; uniform float uStyle; uniform float uSuper;
varying float vU; varying vec3 vN; varying vec3 vV; varying float vA;
void main() {
  float u = vU;
  float face = abs(dot(normalize(vN), normalize(vV)));
  float volume = pow(face, 0.65);
  float vacille = 0.8 + 0.12 * sin(u * 16.0 - uT * 45.0 + uPhase) + 0.08 * sin(u * 37.0 - uT * 83.0 + uPhase);
  float chaud = pow(1.0 - u, 2.4);
  vec3 col = mix(uBord, uCoeur, chaud);
  col += uCoeur * pow(1.0 - u, 6.0) * 1.6;
  float a = pow(1.0 - u, 1.1) * volume * vacille * uPower * smoothstep(0.0, 0.05, u + 0.04);
  if (uStyle > 4.5) {
    // Le cône de choc du super turbo : des bandes en spirale et des diamants, bleu-blanc, qui entourent le jet.
    float spirale = 0.5 + 0.5 * sin(vA * 2.0 - u * 16.0 + uT * 46.0);
    float diamants = pow(abs(sin(u * 24.0 - uT * 22.0)), 4.0);
    col = mix(vec3(0.35, 0.65, 1.0), vec3(0.85, 0.95, 1.0), spirale) * (1.3 + diamants);
    a = pow(1.0 - u, 0.8) * (0.25 + 0.75 * spirale) * pow(1.0 - face, 0.4) * uPower * vacille;
  } else if (uStyle > 3.5) {
    float langue = 0.5 + 0.5 * cos(vA * 3.0 + u * 7.0 - uT * 9.0);
    a *= 0.35 + 0.9 * langue;
    col += uCoeur * langue * (1.0 - u) * 0.5;
  } else if (uStyle > 2.5) {
    float tete = exp(-pow((u - 0.13) * 8.5, 2.0));
    col = mix(col, vec3(1.0), tete * 0.8) * (1.0 + tete * 0.7);
    a *= (0.45 + 1.1 * tete) * (0.5 + 0.5 * smoothstep(1.0, 0.0, u));
  } else if (uStyle > 1.5) {
    a *= 0.62 + 0.58 * sin(vA * 5.0 + u * 10.0 - uT * 31.0) * sin(u * 7.0 - uT * 19.0);
    col *= 1.0 + 0.35 * sin(uT * 60.0 + uPhase);
  } else if (uStyle > 0.5) {
    float diamants = pow(abs(sin(u * 27.0 - uT * 17.0)), 3.0);
    col += uCoeur * diamants * (1.0 - u) * 1.1;
    a *= 0.9 + 0.35 * diamants;
  }
  // Plus vif qu'à TCG11c : le cœur sature, l'allumage éblouit ; le super turbo vire au bleu-blanc.
  col = mix(col, vec3(0.62, 0.85, 1.0) * (0.55 + 0.9 * chaud), uSuper * 0.55 * step(uStyle, 4.5));
  col *= 1.55 + 1.1 * uFlash;
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, min(1.0, a * (1.15 + 0.6 * uFlash)));
}`;

/** Les rubans de la traînée : `aUV.x` va de −1 à 1 en travers, `aUV.y` de 0 (la tête) à 1 (la fin) ; trois styles (néon, filet incandescent, étoile filante). */
const VERTEX_RUBAN = /* glsl */ `
attribute vec2 aUV; varying vec2 vUV;
void main() { vUV = aUV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT_RUBAN = /* glsl */ `
uniform float uT; uniform float uStyle; uniform vec3 uCouleur; uniform float uGlow; uniform float uOpa; varying vec2 vUV;
vec3 teinte(float h) { vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return 0.15 + 0.85 * k; }
void main() {
  float en = abs(vUV.x);
  float a = vUV.y;
  float bord = 1.0 - smoothstep(0.3, 1.0, en);
  float coeur = pow(1.0 - en, 3.0);
  float fondu = pow(1.0 - a, 1.4);
  vec3 col; float alpha;
  if (uStyle < 0.5) {
    // Le ruban : la couleur des flammes, un cœur blanc, un fondu long.
    col = mix(uCouleur, vec3(1.0), coeur * 0.75) * (1.0 + coeur * 0.9);
    alpha = bord * fondu;
  } else if (uStyle < 1.5) {
    col = mix(vec3(1.0, 0.93, 0.55), vec3(1.0, 0.3, 0.04), a) + coeur * vec3(0.9, 0.6, 0.2);
    alpha = bord * fondu * (0.7 + 0.3 * sin(a * 42.0 - uT * 34.0));
  } else if (uStyle < 2.5) {
    col = mix(vec3(1.0), vec3(1.0, 0.78, 0.4), a) * (1.0 + coeur);
    alpha = pow(coeur, 0.45) * fondu * (0.65 + 0.35 * sin(a * 64.0 - uT * 22.0));
  } else if (uStyle < 3.5) {
    // Éclairs : un filet bleu-blanc très fin qui crépite (le tracé en zigzag est dans la géométrie).
    float crepite = 0.55 + 0.45 * step(0.5, fract(sin(floor(a * 30.0) * 12.9898 + floor(uT * 24.0) * 78.233) * 43758.5453));
    col = mix(vec3(0.45, 0.62, 1.0), vec3(1.0), pow(coeur, 0.6)) * (1.2 + coeur * 1.3);
    alpha = pow(coeur, 0.35) * pow(1.0 - a, 0.9) * crepite;
  } else {
    vec3 arc = teinte(fract(uT * 0.35 - a * 0.9));
    col = mix(arc, vec3(1.0), coeur * 0.8) * (1.0 + coeur * 0.9);
    alpha = bord * fondu;
  }
  col *= uGlow;
  alpha *= uOpa;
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

/** Le halo des néons : une lueur au sol qui sort de dessous la caisse (distance à un rectangle), additive, sans lumière de plus. */
const VERTEX_NEON = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT_NEON = /* glsl */ `
uniform vec3 uCouleur; uniform float uGain; uniform vec2 uDemi; uniform vec2 uCorps; uniform float uMarge; varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * uDemi;
  vec2 q = abs(p) - uCorps;
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
  float lim = 1.0 - smoothstep(0.0, uMarge, max(d, 0.0));
  float a = pow(lim, 1.7) * uGain;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uCouleur * (0.7 + 0.9 * lim), min(1.0, a));
}`;

/** Un nombre pseudo-aléatoire de 0 à 1, fixé par (a, b) : le tracé des éclairs ne tremble que quand `b` change. */
const bruit = (a: number, b: number): number => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function creerAccessoires(): Accessoires {
  const racine = new Group();
  racine.name = "accessoires";
  let parent: Group | null = null;
  const boite = new Box3();
  const arriere = new Vector3(0, 0.4, -2);
  let largeur = 0.6;
  const echelle = { value: 600 };
  const uT = { value: 0 };

  // --- Le turbo : par échappement, un panache (bord), un noyau (cœur), un cône de choc (super turbo seulement) et un éclat ; tout en lumière additive.
  const geoPanache = geometrieGoutte(0.15);
  const geoNoyau = geometrieGoutte(0.075);
  const geoChoc = geometrieGoutte(0.22);
  const uniformesFlamme = (phase: number, style = 0) => ({ uT, uPower: { value: 0 }, uPhase: { value: phase }, uFlash: { value: 0 }, uBord: { value: new Color(0xff7a1a) }, uCoeur: { value: new Color(0xfff0b8) }, uStyle: { value: style }, uSuper: { value: 0 }, uWob: { value: 1 } });
  const matFlamme = (phase: number, style = 0) => new ShaderMaterial({ vertexShader: VERTEX_FLAMME, fragmentShader: FRAGMENT_FLAMME, uniforms: uniformesFlamme(phase, style), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const eclatTexture = textureEclat();
  const flammes = new Group();
  const tuyeres: { panache: Mesh; noyau: Mesh; choc: Mesh; matP: ShaderMaterial; matN: ShaderMaterial; matC: ShaderMaterial; eclat: Sprite; pop: number }[] = [];
  for (let i = 0; i < 2; i++) {
    const matP = matFlamme(i * 2.1);
    const matN = matFlamme(i * 2.1 + 1.3);
    const matC = matFlamme(i * 2.1 + 0.7, 5);
    const panache = new Mesh(geoPanache, matP);
    const noyau = new Mesh(geoNoyau, matN);
    const choc = new Mesh(geoChoc, matC);
    choc.visible = false;
    const eclat = new Sprite(new SpriteMaterial({ map: eclatTexture, color: 0xff9a3a, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    panache.frustumCulled = noyau.frustumCulled = choc.frustumCulled = eclat.frustumCulled = false;
    panache.renderOrder = noyau.renderOrder = 5;
    choc.renderOrder = 5;
    eclat.renderOrder = 6;
    flammes.add(panache, noyau, choc, eclat);
    tuyeres.push({ panache, noyau, choc, matP, matN, matC, eclat, pop: 0 });
  }
  flammes.visible = false;
  racine.add(flammes);

  // --- Les néons : un halo posé au sol sous la caisse (un seul plan, additif).
  const uNeon = { uCouleur: { value: new Color(0xa43cff) }, uGain: { value: 0 }, uDemi: { value: new Vector2(2, 3) }, uCorps: { value: new Vector2(0.9, 2) }, uMarge: { value: 1.7 } };
  const geoNeon = new PlaneGeometry(1, 1);
  geoNeon.rotateX(-Math.PI / 2);
  const matNeon = new ShaderMaterial({ vertexShader: VERTEX_NEON, fragmentShader: FRAGMENT_NEON, uniforms: uNeon, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const halo = new Mesh(geoNeon, matNeon);
  halo.frustumCulled = false;
  halo.renderOrder = 2;
  halo.visible = false;
  racine.add(halo);
  let phaseNeon = 0;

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
  const uCouleurRuban = { value: new Color(0xff7a1a) };
  const uGlow = { value: 1 };
  const uOpa = { value: 1 };
  const matRuban = new ShaderMaterial({ vertexShader: VERTEX_RUBAN, fragmentShader: FRAGMENT_RUBAN, uniforms: { uT, uStyle, uCouleur: uCouleurRuban, uGlow, uOpa }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const ruban = new Mesh(geoRuban, matRuban);
  ruban.frustumCulled = false;
  ruban.onBeforeRender = () => ruban.matrixWorld.identity();
  ruban.renderOrder = 4;
  ruban.visible = false;
  racine.add(ruban);
  const fils = [0, 1].map(() => ({ p: new Float32Array(POINTS * 3), age: new Float32Array(POINTS), n: 0, acc: 0 }));

  let t = 0;
  let reglage: ReglageAccessoires = { flammes: "orange", plaque: "blanche", trainee: "aucune", pseudo: "", traineePermise: true, actif: true, style: "goutte", neon: "aucun", neonMode: "fixe", attenue: false, legere: false };
  let puissance = 0; // 0 à 1 : l'intensité du turbo, lissée
  let superTurbo = 0; // 0 à 1 : la forme à part du super turbo, lissée
  let flash = 0; // 1 à l'allumage, retombe en un demi-seconde
  let gazAvant = 0;
  let forceAvant = false;
  let popsRestants = 0;
  let popDelai = 0;
  let sonCharge: Promise<typeof import("./petarades")> | null = null;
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
      tu.choc.position.copy(tu.panache.position);
      tu.eclat.position.set(s * x, arriere.y - 0.06, arriere.z - 0.05);
    });
    plaque.position.set(0, arriere.y - 0.2, arriere.z - 0.01);
    // Le halo des néons : centré sous la caisse, le corps = l'empreinte de la voiture, la marge = jusqu'où la lueur porte.
    const demiX = (boite.max.x - boite.min.x) * 0.5;
    const demiZ = (boite.max.z - boite.min.z) * 0.5;
    const marge = 1.7;
    uNeon.uCorps.value.set(Math.max(0.2, demiX - 0.25), Math.max(0.5, demiZ - 0.45));
    uNeon.uDemi.value.set(demiX + marge, demiZ + marge);
    uNeon.uMarge.value = marge;
    halo.scale.set((demiX + marge) * 2, 1, (demiZ + marge) * 2);
    halo.position.set((boite.max.x + boite.min.x) * 0.5, boite.min.y + 0.05, (boite.max.z + boite.min.z) * 0.5);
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
    uCouleurRuban.value.setHex(def.bord);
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

  /** Les néons : la couleur (l'arc-en-ciel tourne), le gain (francs la nuit, discrets le jour) et, en mode pulsé, le rythme du moteur. */
  function majNeons(dt: number, e: EtatAccessoires) {
    const id = reglage.neon;
    if (id === "aucun") {
      halo.visible = false;
      return;
    }
    if (id === "arc") uNeon.uCouleur.value.setHSL((t * 0.25) % 1, 1, 0.55);
    else uNeon.uCouleur.value.setHex(NEONS[id] ?? NEONS.violet!);
    const rpm = e.regime ?? 0;
    phaseNeon += dt * Math.PI * 2 * (1.4 + 5.2 * rpm);
    const pouls = reglage.neonMode === "pulse" ? 0.5 + 0.5 * Math.sin(phaseNeon) : 1;
    const nuit = Math.min(1, Math.max(0, e.nuit ?? 0.35));
    uNeon.uGain.value = (0.28 + 0.9 * nuit) * (reglage.neonMode === "pulse" ? 0.3 + 0.7 * pouls : 1);
    halo.visible = true;
  }

  /** Une pétarade : une petite flamme à une tuyère, des braises, et (si le son est permis) un claquement. */
  function petarade(volume: number) {
    const i = Math.random() < 0.5 ? 0 : 1;
    tuyeres[i]!.pop = 1;
    if (parent) {
      tuyereMonde(i, point);
      for (let k = 0; k < 6; k++) braises.emettre(GRAINS_PARAMS.braises!, point.x, point.y, point.z, 0, 0.3, 0);
    }
    if (volume > 0) {
      sonCharge ??= import("./petarades");
      void sonCharge.then((m) => m.claquement(volume), () => undefined);
    }
  }

  function majFlammes(dt: number, cible: number, super_: boolean, e: EtatAccessoires) {
    if (cible - puissance > 0.5 && puissance < 0.15) {
      flash = 1; // l'allumage : un éclat qui gonfle, un jet qui dépasse, des braises
      for (let k = 0; k < 14 && parent; k++) {
        tuyereMonde(k % 2, point);
        braises.emettre(GRAINS_PARAMS.braises!, point.x, point.y, point.z, 0, 0.4, 0);
      }
    }
    // Le jet grandit à l'entrée d'un turbo (un peu plus d'un dixième de seconde) puis se resserre sur son régime.
    puissance += (cible - puissance) * Math.min(1, dt * (cible > puissance ? 7 : 12));
    superTurbo += ((super_ ? 1 : 0) - superTurbo) * Math.min(1, dt * 9);
    flash = Math.max(0, flash - dt * 2.4);
    let popMax = 0;
    for (const tu of tuyeres) {
      tu.pop = Math.max(0, tu.pop - dt * 9);
      popMax = Math.max(popMax, tu.pop);
    }
    flammes.visible = puissance > 0.04 || popMax > 0.04;
    if (!flammes.visible) {
      if (braises.nuage.visible && !reglage.actif) braises.vider();
      for (const tu of tuyeres) tu.choc.visible = false;
      return;
    }
    const forme = FORMES[reglage.style] ?? FORMES.goutte!;
    const att = reglage.attenue ? 0.5 : 1;
    const arc = reglage.flammes === "arc";
    tuyeres.forEach((tu, i) => {
      if (arc) {
        tu.matP.uniforms.uBord!.value.setHSL((t * 0.6) % 1, 1, 0.5);
        tu.matP.uniforms.uCoeur!.value.setHSL((t * 0.6 + 0.12) % 1, 0.9, 0.85);
        tu.matN.uniforms.uBord!.value.setHSL((t * 0.6 + 0.12) % 1, 0.9, 0.85);
        (tu.eclat.material as SpriteMaterial).color.setHSL((t * 0.6) % 1, 1, 0.55);
      }
      const pw = Math.max(puissance, tu.pop * 0.65);
      const flou = 0.88 + 0.12 * Math.sin(t * 52 + i * 2.1) + 0.06 * Math.sin(t * 91 + i);
      // Plus longues et plus vives qu'à TCG11c ; le super turbo allonge encore ; « Réduire les effets » les ramène à moitié.
      const longueur = (0.5 + 2.4 * pw + 1.0 * flash) * flou * forme.long * (0.5 + 0.5 * att) * (1 + 0.4 * superTurbo);
      const gros = (0.55 + 0.7 * pw + 0.4 * flash) * forme.large * (0.55 + 0.45 * att) * (1 + 0.15 * superTurbo);
      tu.panache.scale.set(gros, gros, longueur);
      tu.noyau.scale.set(gros * 0.95, gros * 0.95, longueur * forme.noyau);
      const puiss = Math.min(1, pw * 1.1) * att;
      for (const m of [tu.matP, tu.matN]) {
        m.uniforms.uPower!.value = puiss;
        m.uniforms.uFlash!.value = flash * att;
        m.uniforms.uStyle!.value = STYLE_FLAMME[reglage.style] ?? 0;
        m.uniforms.uSuper!.value = superTurbo;
        m.uniforms.uWob!.value = forme.onde;
      }
      // La forme à part du super turbo : un cône de choc en spirale autour du jet.
      tu.choc.visible = superTurbo > 0.05 && puissance > 0.3;
      if (tu.choc.visible) {
        tu.choc.scale.set(gros * 1.35, gros * 1.35, longueur * 1.3);
        tu.matC.uniforms.uPower!.value = Math.min(1, superTurbo * puissance * 1.2) * att;
      }
      const eclat = tu.eclat;
      const dim = (0.45 + 0.65 * pw + 1.3 * flash) * (0.92 + 0.08 * Math.sin(t * 70 + i)) * (0.6 + 0.4 * att);
      eclat.scale.set(dim, dim, 1);
      (eclat.material as SpriteMaterial).opacity = Math.min(1, 0.4 + 0.65 * pw) * att;
    });
    // Des braises qui s'envolent tant que le turbo brûle franchement.
    if (puissance > 0.6 && parent) {
      resteBraises += dt * forme.braises * puissance * att;
      while (resteBraises >= 1) {
        resteBraises -= 1;
        tuyereMonde(Math.random() < 0.5 ? 0 : 1, point);
        braises.emettre(GRAINS_PARAMS.braises!, point.x, point.y, point.z);
      }
    }
    void e;
  }

  /** Les pétarades : on lève le pied à haut régime (ou, au Garage, on éteint le turbo) ; coupées par « Réduire les effets ». */
  function majPetarades(dt: number, e: EtatAccessoires) {
    const gaz = e.gaz ?? 0;
    const leve = gazAvant > 0.6 && gaz < 0.15 && e.vitesse > 24 && !e.force;
    const relache = forceAvant && !e.force;
    gazAvant = gaz;
    forceAvant = !!e.force;
    if (reglage.attenue || !reglage.actif) {
      popsRestants = 0;
      return;
    }
    if (leve || relache) {
      popsRestants = 5 + Math.floor(Math.random() * 4);
      popDelai = 0;
    }
    if (popsRestants > 0) {
      popDelai -= dt;
      if (popDelai <= 0) {
        popsRestants--;
        popDelai = 0.045 + Math.random() * 0.085;
        petarade(e.volume ?? 0);
      }
    }
  }

  function majRubans(dt: number, e: EtatAccessoires, p: { style: number; vie: number; largeur: number }) {
    if (!parent) return;
    uStyle.value = p.style;
    // Plus long, plus large et plus lumineux avec la vitesse ; atténué et plus court sous « Réduire les effets » et au niveau de qualité le plus bas.
    const v = Math.min(1, Math.max(0, e.vitesse) / 45);
    const att = reglage.attenue ? 0.5 : 1;
    const vie = p.vie * (0.55 + 0.95 * v) * (0.45 + 0.55 * att) * (reglage.legere ? 0.6 : 1);
    const larg = p.largeur * (0.8 + 0.5 * v) * (0.6 + 0.4 * att);
    uGlow.value = (0.75 + 0.9 * v) * (0.5 + 0.5 * att);
    uOpa.value = 0.35 + 0.65 * att;
    if (reglage.flammes === "arc") uCouleurRuban.value.setHSL((t * 0.6) % 1, 1, 0.55);
    const roule = e.vitesse > 4;
    const intervalle = vie / (POINTS - 1);
    const saut = Math.floor(t * 22);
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
      while (f.n > 0 && f.age[f.n - 1]! > vie) f.n--;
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
        let decale = 0;
        const a = n > 1 ? Math.min(1, f.age[kk]! / vie) : 1;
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
          demi = larg * Math.pow(1 - a, 0.55) * (p.style === 0 || p.style === 4 ? 1 + 0.5 * Math.sin(a * 6) : 1);
          // Éclairs : le tracé part en zigzag (de plus en plus loin de la tuyère), il change vingt-deux fois par seconde.
          if (p.style === 3 && k > 0) decale = (bruit(k + r * 41, saut) - 0.5) * 0.9 * Math.min(1, k / 4) * (0.4 + 0.6 * v);
        }
        const o = (base + k * 2) * 3;
        const cx = x + lateral.x * decale;
        const cy = y + lateral.y * decale;
        const cz = z + lateral.z * decale;
        posR[o] = cx + lateral.x * demi;
        posR[o + 1] = cy + lateral.y * demi;
        posR[o + 2] = cz + lateral.z * demi;
        posR[o + 3] = cx - lateral.x * demi;
        posR[o + 4] = cy - lateral.y * demi;
        posR[o + 5] = cz - lateral.z * demi;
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
    // Les étincelles s'ajoutent au filet incandescent ; la fumée de la traînée est un nuage seul.
    if (!gr) {
      if (traine.nuage.visible) traine.vider();
      return;
    }
    if (e.vitesse > 4 && parent) {
      reste += dt * gr.debit * (reglage.attenue ? 0.5 : 1);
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
      halo.visible = false;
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
      majNeons(dt, e);
      majPetarades(dt, e);
      const superCourant = e.turbo || !!e.forceSuper;
      const cible = !reglage.actif ? 0 : e.forceSuper || e.turbo ? 1 : e.force ? 0.85 : e.boost ? 0.55 : 0;
      majFlammes(dt, cible, superCourant, e);
      if (braises.nuage.visible || flammes.visible) braises.maj(GRAINS_PARAMS.braises!, dt, t);
      majTraine(dt, e);
    },
    dispose() {
      this.detacher();
      for (const g of [geoPanache, geoNoyau, geoChoc, geoPlaque, geoRuban, geoNeon, traine.geo, braises.geo]) g.dispose();
      for (const m of [matPlaque, matCote, matRuban, matNeon, traine.mat, braises.mat]) m.dispose();
      for (const tu of tuyeres) {
        tu.matP.dispose();
        tu.matN.dispose();
        tu.matC.dispose();
        (tu.eclat.material as SpriteMaterial).dispose();
      }
      eclatTexture.dispose();
      textePlaque.dispose();
    },
  };
}

/** Le groupe d'accessoires d'un objet (outil des tests). */
export const accessoiresDe = (o: Object3D): Object3D | undefined => o.children.find((c) => c.name === "accessoires");
