import { DT } from "./constants";
import { PI, TWO_PI, clamp, cos, sin } from "./math";
import { FLAT_WORLD, SURFACES, createShellHit, createSurface, createWallHit, surfaceAt, type ShellHit, type World } from "./world";
import { FX_BOUNCE, FX_BROKEN, FX_CRUISE, FX_FRAGILE, FX_JUSQUAU_POINT, FX_NO_BRAKE, FX_NO_STEER, FX_RESET, FX_SLIPPERY } from "./track";

// Voiture arcade « à la Trackmania » (lot 7). Trois étages, tous déterministes (+ − × ÷ et √ seulement) :
//
// 1. Plan horizontal : modèle « bicyclette » à deux essieux. Chaque essieu donne une force latérale qui dépend
//    de son glissement (vitesse latérale de l'essieu ÷ vitesse d'avance), saturée par une fonction rationnelle :
//    adhérence forte jusqu'à un seuil, puis glisse qui garde une fraction de l'adhérence. C'est l'équilibre entre
//    l'avant et l'arrière qui donne le caractère de la voiture (pivot franc, dérapage au frein, sortie propre).
// 2. Vertical : quatre roues sur ressorts amortis, posées sur `world` (hauteur et pente sous chaque roue) ; la
//    caisse a une hauteur, un tangage et un roulis (pentes, sans trigonométrie), et la charge de chaque essieu
//    module son adhérence. Butée de fin de course pour les grosses réceptions.
// 3. En l'air : balistique. La caisse garde la rotation que lui a donnée le décollage (amortissement faible, aucun retour à
//    l'horizontale) ; le frein la **fige** (amortissement fort, sans ralentir la voiture). Une réception absorbe la vitesse
//    normale au sol (aucun rebond) et garde la vitesse tangentielle selon l'alignement de la caisse (lot 19).
//
// Le pas de la course reste 1/120 s ; la voiture le découpe en SUBSTEPS sous-pas fixes (jamais variables).

/** Valeur maximale (en valeur absolue) d'un axe de commande entier. */
export const AXIS_MAX = 64;

/** Sous-pas fixes par pas de simulation (2 × 240 Hz : ressorts et adhérence restent stables). */
export const SUBSTEPS = 2;

/**
 * Commandes d'un pas de simulation, en entiers : c'est ce qu'on enregistre pour une rediffusion.
 * `steer` ∈ [-64, 64] (analogique, positif = à droite), `throttle` et `brake` ∈ [0, 64],
 * `respawn` ∈ {0, 1} (recommencer au dernier point de contrôle ; géré par la course, pas par la voiture).
 */
export interface CarInput {
  steer: number;
  throttle: number;
  brake: number;
  respawn: number;
}

/** Quantifie des axes flottants (steer ∈ [-1, 1], throttle/brake ∈ [0, 1]) en commandes entières. */
export function makeInput(steer: number, throttle: number, brake: number, respawn = false): CarInput {
  // « + 0 » transforme −0 en 0 : une commande enregistrée doit être identique à sa version décodée.
  return {
    steer: Math.round(clamp(steer, -1, 1) * AXIS_MAX) + 0,
    throttle: Math.round(clamp(throttle, 0, 1) * AXIS_MAX) + 0,
    brake: Math.round(clamp(brake, 0, 1) * AXIS_MAX) + 0,
    respawn: respawn ? 1 : 0,
  };
}

export const NO_INPUT: CarInput = { steer: 0, throttle: 0, brake: 0, respawn: 0 };

/**
 * Réglages de la voiture (mètres, secondes ; les forces sont des accélérations, la masse vaut 1).
 * Modifier une valeur par défaut change le résultat des courses : incrémenter `SIM_VERSION` et régénérer les
 * références. Le panneau `?debug&tune` du jeu les modifie en direct (courses alors jamais classées).
 */
export interface CarParams {
  /** Vitesse de pointe (m/s). */
  maxSpeed: number;
  /** Accélération à l'arrêt (m/s²). */
  accel: number;
  /** Forme de la courbe d'accélération : 0 = décroissance linéaire jusqu'à la pointe ; plus = poussée gardée plus longtemps. */
  accelCurve: number;
  /** Freinage (m/s²). */
  brake: number;
  reverseAccel: number;
  reverseMax: number;
  /** Décélération en roue libre (m/s²). */
  coast: number;
  /** Braquage maximal des roues avant à basse vitesse (rad). */
  steerMax: number;
  /** Braquage à haute vitesse, en multiple de celui qui atteint juste la limite d'adhérence (1 = pile la limite). */
  steerAtLimit: number;
  /** Vitesse du volant (1/s) : 1 / temps pour aller du centre à fond. */
  steerSpeed: number;
  /** Adhérence latérale de l'essieu avant, en m/s² (pour sa part du poids). */
  gripFront: number;
  /** Adhérence latérale de l'essieu arrière, en m/s². */
  gripRear: number;
  /** Glissement (rad) au pic d'adhérence : plus petit = adhérence plus « dure », limite plus franche. */
  slipPeak: number;
  /** Fraction de l'adhérence gardée en pleine glisse (0–1). */
  slideGrip: number;
  /** Perte de vitesse en glisse (m/s² par radian de dérive). */
  slideDrag: number;
  /** Adhérence arrière pendant un dérapage déclenché au frein (fraction). */
  driftGrip: number;
  /** Vitesse minimale pour déclencher un dérapage au frein (m/s). */
  driftMinSpeed: number;
  /** Durée de vie d'un dérapage tenu (s) : il s'éteint plus vite si on relâche la direction. */
  driftHold: number;
  /** Angle de dérive tenu en dérapage, braquage à fond (tangente : 0,32 ≈ 18°). */
  driftAngle: number;
  /** En dérapage, la vitesse est ramenée vers le nez (m/s² par unité de dérive) : on tourne plus serré qu'en grip, en perdant de la vitesse. */
  driftPull: number;
  /** Sensibilité de l'adhérence à la charge (0 = ignorée, 1 = proportionnelle). */
  loadSensitivity: number;
  /** Raideur d'un ressort de suspension (1/s², par roue). */
  suspStiffness: number;
  /** Amortissement d'une suspension (1/s, par roue). */
  suspDamping: number;
  /** Hauteur du centre de gravité (m) : transfert de charge, roulis et tangage. */
  cgHeight: number;
  /** Gravité (m/s²), un peu appuyée pour des sauts lisibles. */
  gravity: number;
  /** Ralentissement en montée / accélération en descente, par unité de pente (m/s²). */
  slopeGravity: number;
  /** Amortissement aérien de la rotation (1/s) : faible, la voiture garde la rotation de son décollage (lot 19). */
  airDamping: number;
  /** Force du « figer » (1/s, au frein à fond) : amortissement ajouté à la rotation en l'air, sans ralentir la voiture. */
  airFreeze: number;
  /** Part de la vitesse normale au sol absorbée à l'impact d'une réception (0–1) : 1 = aucun rebond. */
  landAbsorb: number;
  /** Écart d'alignement (pentes de tangage + roulis) toléré à la réception sans perte de vitesse. */
  landTolerance: number;
  /** Perte de vitesse tangentielle à la réception par unité d'écart au-delà de la tolérance (fraction). */
  landLoss: number;
  /** Rebond sur un rebord (coefficient de restitution, 0–1). */
  wallBounce: number;
  /** Frottement contre un rebord (coefficient de Coulomb) : fixe la perte d'un contact rasant. */
  wallFriction: number;
  /** Durée d'une plaque d'accélération (pas de simulation). */
  boostTicks: number;
  /** Poussée d'une plaque (m/s²). */
  boostAccel: number;
  /** Vitesse plafond sous l'effet d'une plaque (m/s). */
  boostMaxSpeed: number;
  /** Traînée au-delà de la pointe (m/s²) : `overspeedDrag × ((vitesse ÷ pointe)³ − 1)`. Pas de plafond dur : retombée progressive après une plaque ou un turbo. */
  overspeedDrag: number;
  /** Super turbo (bloc T) : durée (pas), poussée (m/s²) et vitesse plafond (m/s) — plus fort et plus long que la plaque. */
  turboTicks: number;
  turboAccel: number;
  turboMaxSpeed: number;
  /** Glace (lot 16), pour un revêtement dont `slick` vaut 1. Pointe sur glace, en multiple de la pointe du plat (traînée de roulement nulle, roue libre presque sans perte). */
  iceTop: number;
  /** Décélération en roue libre sur glace, en fraction de celle de la route. */
  iceCoast: number;
  /** Adhérence latérale en roue libre sur glace (multiplicateur de route : à l'accélérateur c'est `grip` de `SURFACES.ice`). */
  iceCoastGrip: number;
  /** Réalignement de la vitesse sur le cap en roue libre sur glace (1/s) : la vitesse latérale s'éteint à ce rythme. */
  iceRealign: number;
  /** Adhérence latérale sous le frein sur glace, en fraction de celle de l'accélérateur : la voiture part en glisse. */
  iceBrakeGrip: number;
  /**
   * Cuves (lot 18). Sur une paroi de cuve droite, la vitesse « colle » la voiture : sous `shellStickLo` (m/s) la pesanteur la fait
   * glisser vers le fond ; au-dessus de `shellStickHi` elle ne glisse plus (la pesanteur le long de la paroi est annulée), entre les deux
   * c'est progressif. Une cuve en virage garde la vraie pesanteur : c'est la géométrie qui tient la voiture à sa hauteur d'équilibre.
   */
  shellStickLo: number;
  shellStickHi: number;
  /** Appui aérodynamique sur une paroi (en multiple de la pesanteur, à pleine adhérence de paroi) : il charge les pneus, donc l'adhérence. */
  shellDown: number;
  /**
   * Cuves rapides (lot 18b). La pesanteur le long de la paroi n'est pas symétrique : en montant elle freine `shellClimb` fois ce qu'elle
   * ferait (< 1), en descendant elle pousse `shellDescent` fois (> 1) : monter puis redescendre fait sortir plus vite. Le surplus
   * s'éteint en approchant de `shellGainTop` (m/s) : on ne gagne pas de vitesse sans fin en zigzaguant.
   */
  shellClimb: number;
  shellDescent: number;
  shellGainTop: number;
  /** Pointe sur la paroi (multiplicateur de `maxSpeed`) : la voiture accélère et ne traîne qu'au-delà, tant qu'elle est franchement sur la paroi. */
  shellTop: number;
  /** Poussée supplémentaire sur la paroi (m/s²) tant que la vitesse est sous la pointe de paroi : la paroi est une voie rapide. */
  shellPush: number;
  /**
   * Herbe de course (lot 48), pour un revêtement dont `turf` vaut 1 (`S/z`) : adhérence latérale, motricité (et freinage), roulement (m/s²),
   * comme les trois valeurs d'un revêtement (`SURFACES.turf` en garde les défauts, lus par le pilote et le générateur).
   */
  turfGrip: number;
  turfTraction: number;
  turfRolling: number;
  /** Adhérence de l'essieu arrière sur l'herbe de course, en fraction de celle de l'avant : ≥ 1, l'arrière tient (la voiture ne pivote pas, elle suit sa ligne). */
  turfRear: number;
  /** Perte de vitesse en glisse sur l'herbe de course, en multiple de `slideDrag` : la glisse vers l'extérieur coûte. */
  turfSlideDrag: number;
  /** Ce que coûte le volant sur l'herbe de course (m/s², volant à fond, en proportion du braquage) : braquer freine, garder sa ligne garde l'élan. */
  turfSteerDrag: number;
  /** Sur l'herbe de course, force du rappel qui ramène le nez dans l'axe de la vitesse (0 = aucun, 1 = celui du dérapage) : la voiture suit sa ligne. */
  turfKeel: number;
  /** Dérive (pente : vitesse latérale ÷ vitesse) au-delà de laquelle l'herbe de course laboure. */
  turfSlideFree: number;
  /** Coût de la dérive au-delà de `turfSlideFree` sur l'herbe de course (m/s² par unité de dérive en trop, au carré). */
  turfScrub: number;
  /**
   * Lot 58 — blocs à effet : durée (pas) de la direction bloquée, des freins coupés, du régulateur et de la voiture fragile (un point de contrôle ou la
   * remise à zéro les éteint plus tôt) ; la voiture fragile casse sur une réception au-delà de `fxFragileImpact` (m/s, vitesse d'impact contre le sol)
   * ou de `fxFragileMiss` (écart d'alignement, pentes), et contre un rebord au-delà de `fxFragileWall` (m/s, vitesse d'impact contre le rebord) ; le
   * régulateur ramène la vitesse vers celle d'entrée à `fxCruiseGain` (1/s).
   */
  fxSteerTicks: number;
  fxBrakeTicks: number;
  fxCruiseTicks: number;
  fxFragileTicks: number;
  fxFragileImpact: number;
  fxFragileMiss: number;
  fxFragileWall: number;
  fxCruiseGain: number;
  /**
   * Lot TM1 — plaque glissante : adhérence latérale des deux essieux × `fxSlipGrip` (celle d'une glace, mais sur n'importe quel revêtement) et motricité (gaz et frein)
   * × `fxSlipTraction` ; plaque rebond : vitesse verticale donnée à la voiture, en m/s (`fxBounceSpeed`, ≈ 2,5 m de haut).
   */
  fxSlipGrip: number;
  fxSlipTraction: number;
  fxBounceSpeed: number;
}

export const DEFAULT_CAR_PARAMS: Readonly<CarParams> = Object.freeze({
  maxSpeed: 48,
  accel: 22,
  accelCurve: 0.6,
  brake: 40,
  reverseAccel: 14,
  reverseMax: 12,
  coast: 3,
  steerMax: 0.5,
  steerAtLimit: 1.2,
  steerSpeed: 14,
  gripFront: 44,
  gripRear: 47,
  slipPeak: 0.14,
  slideGrip: 0.82,
  slideDrag: 6,
  driftGrip: 0.6,
  driftMinSpeed: 15,
  driftHold: 3,
  driftAngle: 0.32,
  driftPull: 33,
  loadSensitivity: 0.5,
  suspStiffness: 62,
  suspDamping: 5,
  cgHeight: 0.35,
  gravity: 24.6,
  slopeGravity: 40,
  airDamping: 0.4,
  airFreeze: 14,
  landAbsorb: 0.95,
  landTolerance: 0.3,
  landLoss: 0.7,
  wallBounce: 0.6,
  wallFriction: 0.3,
  boostTicks: 108,
  boostAccel: 30,
  boostMaxSpeed: 66,
  overspeedDrag: 2.5,
  turboTicks: 180,
  turboAccel: 42,
  turboMaxSpeed: 88,
  iceTop: 1.2,
  iceCoast: 0.3,
  iceCoastGrip: 0.38,
  iceRealign: 0.8,
  iceBrakeGrip: 0.5,
  shellStickLo: 24,
  shellStickHi: 34,
  shellDown: 1.2,
  shellClimb: 0.4,
  shellDescent: 2.6,
  shellGainTop: 56,
  shellTop: 1.15,
  shellPush: 14,
  turfGrip: SURFACES.turf.grip,
  turfTraction: SURFACES.turf.traction,
  turfRolling: SURFACES.turf.rolling,
  turfRear: 1,
  turfSlideDrag: 1.5,
  turfSteerDrag: 8,
  turfKeel: 1,
  turfSlideFree: 0.08,
  turfScrub: 60,
  fxSteerTicks: 180,
  fxBrakeTicks: 360,
  fxCruiseTicks: 480,
  fxFragileTicks: 960,
  fxFragileImpact: 20,
  fxFragileMiss: 0.25,
  fxFragileWall: 8,
  fxCruiseGain: 6,
  fxSlipGrip: 0.35,
  fxSlipTraction: 0.55,
  fxBounceSpeed: 10,
});

/** Vrai si `p` diffère des réglages par défaut (course alors jamais classée). */
export function isDefaultParams(p: Readonly<CarParams>): boolean {
  for (const k of Object.keys(DEFAULT_CAR_PARAMS) as (keyof CarParams)[]) if (p[k] !== DEFAULT_CAR_PARAMS[k]) return false;
  return true;
}

// Géométrie (fixe) : empattement, voie, inerties (en m², masse unité).
/** Distance du centre de gravité à l'essieu avant / arrière (m). */
export const AXLE_FRONT = 1.3;
export const AXLE_REAR = 1.3;
/** Demi-voie (m). */
export const HALF_TRACK = 0.85;
const WHEELBASE = AXLE_FRONT + AXLE_REAR;
const YAW_INERTIA = 1.6;
const PITCH_INERTIA = 1.3;
const ROLL_INERTIA = 0.45;
/** Rappel (1/s²) et amortissement (1/s) de l'angle de dérive en dérapage. */
const DRIFT_SPRING = 60;
const DRIFT_DAMPING = 14;
/** Sous cette vitesse, le glissement se calcule comme à cette vitesse (pas de division par ~0). */
const MIN_SLIP_SPEED = 3;
/** Collision avec les rebords : deux disques, à l'avant et à l'arrière de la caisse. */
export const COLLIDER_OFFSET = 1.05;
export const COLLIDER_RADIUS = 1;
/** Une marche plus haute que ça sous une roue est un mur (l'arrière d'un tremplin). */
const STEP_UP = 0.6;
/** Enfoncement maximal d'une suspension avant la butée (m). */
const BUMP_TRAVEL = 0.12;
/** Durée minimale en l'air (sous-pas) pour qu'un contact compte comme une réception. */
const LANDING_MIN_AIR = 12;

/** Roues : avant gauche, avant droite, arrière gauche, arrière droite (avance f, gauche l). */
const WHEEL_F = [AXLE_FRONT, AXLE_FRONT, -AXLE_REAR, -AXLE_REAR] as const;
const WHEEL_L = [HALF_TRACK, -HALF_TRACK, HALF_TRACK, -HALF_TRACK] as const;

export interface CarState {
  x: number;
  z: number;
  /** Cap en radians, 0 = vers +z, positif = vers la gauche (sens trigonométrique vu de dessus). */
  yaw: number;
  vx: number;
  vz: number;
  /** Vitesse de lacet (rad/s), positive = vers la gauche. */
  yawRate: number;
  /** Braquage lissé ∈ [-1, 1], positif = à droite. */
  steer: number;
  tick: number;
  /** Hauteur de la caisse (0 = au sol, suspension au repos) et vitesse verticale. */
  y: number;
  vy: number;
  /** Tangage et roulis de la caisse, en pentes (nez levé > 0 ; côté gauche levé > 0), et leurs vitesses. */
  pitch: number;
  pitchRate: number;
  roll: number;
  rollRate: number;
  /** 1 si au moins une roue touche le sol, 0 en vol. */
  grounded: number;
  /** Sous-pas passés en l'air depuis le dernier contact. */
  air: number;
  /** Pas restants d'accélération de plaque. */
  boost: number;
  /** Pas restants de super turbo. */
  turbo: number;
  /** 1 tant que le moteur est coupé (jusqu'au prochain point de contrôle) : l'accélérateur n'agit plus. */
  cut: number;
  /** Dérapage déclenché au frein, ∈ [0, 1] (0 = adhérence normale). */
  drift: number;
  /**
   * Lot 58 — l'effet d'un bloc à effet (`FX_NO_STEER`… de track.ts, 0 = aucun : un seul à la fois, le dernier franchi remplace l'autre), ses pas
   * restants, et la vitesse que tient le régulateur.
   */
  fx: number;
  fxTicks: number;
  fxSpeed: number;
  /** Normale de la surface sous la voiture (lot 18) : (0, 1, 0) sur la route, inclinée sur la paroi d'une cuve. */
  nx: number;
  ny: number;
  nz: number;
}

export function createCar(x = 0, z = 0, yaw = 0, y = 0): CarState {
  return {
    x, z, yaw, vx: 0, vz: 0, yawRate: 0, steer: 0, tick: 0, y, vy: 0,
    pitch: 0, pitchRate: 0, roll: 0, rollRate: 0, grounded: 1, air: 0, boost: 0, turbo: 0, cut: 0, drift: 0, fx: 0, fxTicks: 0, fxSpeed: 0, nx: 0, ny: 1, nz: 0,
  };
}

const CAR_KEYS = Object.keys(createCar()) as (keyof CarState)[];

export function copyCar(from: CarState, to: CarState): void {
  for (const k of CAR_KEYS) to[k] = from[k];
}

/** Vitesse horizontale de la voiture, en m/s. */
export function carSpeed(car: CarState): number {
  return Math.sqrt(car.vx * car.vx + car.vz * car.vz);
}

/** Vitesse le long du cap (négative en marche arrière). */
export function forwardSpeed(car: CarState): number {
  return car.vx * sin(car.yaw) + car.vz * cos(car.yaw);
}

/**
 * Courbe d'adhérence : `t` = glissement ÷ glissement au pic. Linéaire au départ, plafonne à 1 vers t = 1
 * (saturation rationnelle t / ⁴√(1 + t⁴)), puis redescend vers `slideGrip` en pleine glisse.
 */
export function tireCurve(t: number, slideGrip: number): number {
  const t2 = t * t;
  const sat = t / Math.sqrt(Math.sqrt(1 + t2 * t2));
  const e = (t < 0 ? -t : t) - 1;
  if (e <= 0) return sat;
  const e2 = e * e;
  return sat * (1 - ((1 - slideGrip) * e2) / (1 + e2));
}

/** Braquage maximal (rad) à la vitesse `u` : réduit à haute vitesse pour rester près de la limite d'adhérence. */
export function steerLimit(u: number, p: Readonly<CarParams>): number {
  const a = u < 0 ? -u : u;
  const grip = (p.gripFront + p.gripRear) / 2;
  const atLimit = a > 1 ? (WHEELBASE * grip * p.steerAtLimit) / (a * a) : p.steerMax;
  return atLimit < p.steerMax ? atLimit : p.steerMax;
}

// Échantillons et contacts réutilisés (aucune allocation par pas).
const surface = createSurface();
const centre = createSurface();
const wall = createWallHit();
const shell = createShellHit();
const shell2 = createShellHit();
const gH = [0, 0, 0, 0];
const gX = [0, 0, 0, 0];
const gZ = [0, 0, 0, 0];
const gBoost = [false, false, false, false];
const gTurbo = [false, false, false, false];
const gCut = [false, false, false, false];
const gFx = [0, 0, 0, 0];
const gSteep = [false, false, false, false];
/** Revêtement sous chaque roue : adhérence, motricité, roulement (`surfaceAt`). */
const gGrip = [1, 1, 1, 1];
const gTraction = [1, 1, 1, 1];
const gRolling = [0, 0, 0, 0];
const gSlick = [0, 0, 0, 0];
const gTurf = [0, 0, 0, 0];
const load = [0, 0, 0, 0];

function sampleWheels(car: CarState, world: World, fx: number, fz: number): void {
  const lx = fz;
  const lz = -fx;
  for (let i = 0; i < 4; i++) {
    world.sample(car.x + WHEEL_F[i]! * fx + WHEEL_L[i]! * lx, car.z + WHEEL_F[i]! * fz + WHEEL_L[i]! * lz, surface);
    gH[i] = surface.height;
    gX[i] = surface.gx;
    gZ[i] = surface.gz;
    gBoost[i] = surface.boost;
    gTurbo[i] = surface.turbo;
    gCut[i] = surface.cut;
    gFx[i] = surface.fx;
    gSteep[i] = surface.steep;
    const m = surfaceAt(surface);
    gGrip[i] = m.grip;
    gTraction[i] = m.traction;
    gRolling[i] = m.rolling;
    gSlick[i] = m.slick;
    gTurf[i] = m.turf;
  }
}

/**
 * Lot 58 : la voiture franchit la bande d'un bloc à effet. La remise à zéro éteint tout (moteur coupé compris) ; une voiture cassée le reste ; un autre
 * effet remplace le précédent (jamais deux à la fois) et repart pour toute sa durée tant qu'on est sur la bande ; le régulateur retient la vitesse
 * d'entrée.
 */
function takeEffect(car: CarState, fx: number, u: number, p: Readonly<CarParams>): void {
  if (car.fx === FX_BROKEN) return;
  if (fx === FX_RESET) {
    car.fx = car.fxTicks = car.cut = 0;
    return;
  }
  // Lot TM1 : le rebond est un instant, pas un état — il lance la voiture vers le haut et laisse l'effet en cours (le dernier franchi) où il est.
  if (fx === FX_BOUNCE) {
    if (car.vy < p.fxBounceSpeed) car.vy = p.fxBounceSpeed;
    return;
  }
  if (fx === FX_CRUISE && car.fx !== FX_CRUISE) car.fxSpeed = u > 0 ? u : 0;
  car.fx = fx;
  car.fxTicks = fx === FX_NO_STEER ? p.fxSteerTicks : fx === FX_NO_BRAKE ? p.fxBrakeTicks : fx === FX_CRUISE ? p.fxCruiseTicks : fx === FX_SLIPPERY ? FX_JUSQUAU_POINT : p.fxFragileTicks;
}

/** Avance la voiture d'un pas fixe (`DT`) dans `world`. Modifie `car` en place. */
export function stepCar(car: CarState, input: CarInput, world: World = FLAT_WORLD, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS): void {
  // Volant : va vers la consigne à vitesse bornée (clavier : plein braquage en quelques centièmes).
  // Lot 58 : direction bloquée — les roues reviennent droites, le volant n'agit plus.
  const target = car.fx === FX_NO_STEER ? 0 : clamp(input.steer, -AXIS_MAX, AXIS_MAX) / AXIS_MAX;
  const steerStep = params.steerSpeed * DT;
  car.steer += clamp(target - car.steer, -steerStep, steerStep);
  // Moteur coupé : l'accélérateur n'agit plus (le frein, si).
  // Lot 58 : le régulateur tient la vitesse seul (ni gaz ni frein) ; freins coupés : ni frein, ni marche arrière, ni « figer » en l'air.
  const throttle = car.cut || car.fx === FX_CRUISE ? 0 : clamp(input.throttle, 0, AXIS_MAX) / AXIS_MAX;
  const brake = car.fx === FX_NO_BRAKE || car.fx === FX_CRUISE ? 0 : clamp(input.brake, 0, AXIS_MAX) / AXIS_MAX;

  // Dérapage : un coup de frein en virage rapide fait décrocher l'arrière ; on le tient à la direction. Lot 48 : pas sur l'herbe de course (le frein y
  // freine, c'est tout) — le sol sous la voiture n'est lu que quand le dérapage se déclencherait.
  const fwd = forwardSpeed(car);
  if (car.grounded && brake > 0 && fwd > params.driftMinSpeed && (target > 0.5 || target < -0.5)) {
    world.sample(car.x, car.z, centre);
    if (surfaceAt(centre).turf === 0) car.drift = 1;
  }

  samplesValid = false; // d'autres voitures (le fantôme) partagent les tampons d'échantillons
  for (let s = 0; s < SUBSTEPS; s++) {
    // Dans une cuve (lot 18), le contact suit la normale de la paroi ; partout ailleurs, le modèle à ressorts d'avant.
    if (world.shell !== undefined && world.shell(car.x, car.z, car.y, shell)) substepShell(car, throttle, brake, target, world, params);
    else substep(car, throttle, brake, target, world, params);
  }
  if (car.boost > 0) car.boost -= 1;
  if (car.turbo > 0) car.turbo -= 1;
  if (car.fxTicks > 0 && --car.fxTicks === 0 && car.fx !== FX_BROKEN) car.fx = 0;
  car.tick += 1;
}

const H = DT / SUBSTEPS;

/**
 * Les échantillons de sol pris en fin de sous-pas (butée) valent pour le début du suivant : même position, même cap.
 * Pure économie de calcul — les valeurs sont identiques à un nouvel échantillonnage.
 */
let samplesValid = false;
let headX = 0;
let headZ = 1;

function substep(car: CarState, throttle: number, brake: number, steerTarget: number, world: World, p: Readonly<CarParams>): void {
  if (car.ny !== 1) {
    car.nx = 0;
    car.ny = 1;
    car.nz = 0;
  }
  const fx = samplesValid ? headX : sin(car.yaw);
  const fz = samplesValid ? headZ : cos(car.yaw);
  const lx = fz; // gauche = (cos ψ, −sin ψ)
  const lz = -fx;
  const u = car.vx * fx + car.vz * fz;
  const v = car.vx * lx + car.vz * lz;
  const r = car.yawRate;
  const g = p.gravity;

  // --- Suspension : charge de chaque roue ------------------------------------------------------
  if (!samplesValid) sampleWheels(car, world, fx, fz);
  samplesValid = false;
  // Herbe de course (lot 48) : ses valeurs sont des réglages de la voiture (clés `turf*`, panneau `?debug&tune`), pas celles de la table.
  let turfWheels = 0;
  for (let i = 0; i < 4; i++) {
    if (gTurf[i]! > 0) {
      gGrip[i] = p.turfGrip;
      gTraction[i] = p.turfTraction;
      gRolling[i] = p.turfRolling;
      turfWheels++;
    }
  }
  const k = p.suspStiffness;
  const rest = g / (4 * k); // affaissement statique : au repos, la caisse est à y = sol
  let contacts = 0;
  let slope = 0;
  let onBoost = false;
  let onTurbo = false;
  let onCut = false;
  let onFx = 0;
  let steep = false;
  let slopeSide = 0;
  let traction = 0;
  let rolling = 0;
  let slick = 0;
  let turf = 0;
  for (let i = 0; i < 4; i++) {
    const f = WHEEL_F[i]!;
    const l = WHEEL_L[i]!;
    const gap = car.y + f * car.pitch + l * car.roll - gH[i]!;
    load[i] = 0;
    if (gap >= rest) continue;
    // Vitesse d'écrasement : caisse moins sol (pente sous la roue × vitesse), sans différence de hauteurs ÷ DT.
    const gapRate = car.vy + f * car.pitchRate + l * car.rollRate - (gX[i]! * car.vx + gZ[i]! * car.vz);
    const force = k * (rest - gap) - p.suspDamping * gapRate;
    load[i] = force > 0 ? force : 0;
    contacts++;
    slope += gX[i]! * fx + gZ[i]! * fz;
    slopeSide += gX[i]! * lx + gZ[i]! * lz;
    traction += gTraction[i]!;
    rolling += gRolling[i]!;
    slick += gSlick[i]!;
    turf += gTurf[i]!;
    if (gBoost[i]) onBoost = true;
    if (gTurbo[i]) onTurbo = true;
    if (gCut[i]) onCut = true;
    if (gFx[i]) onFx = gFx[i]!;
    if (gSteep[i]) steep = true;
  }
  const grounded = contacts > 0;
  if (grounded) {
    slope /= contacts;
    slopeSide /= contacts;
    traction /= contacts;
    rolling /= contacts;
    slick /= contacts;
    turf /= contacts;
  }

  // Réception : premier contact après un vol. À plat (caisse alignée sur le sol) on garde la vitesse.
  if (grounded && car.air >= LANDING_MIN_AIR) land(car, fx, fz, lx, lz, p);
  car.air = grounded ? 0 : car.air + 1;
  car.grounded = grounded ? 1 : 0;
  if (onBoost) car.boost = p.boostTicks;
  if (onTurbo) car.turbo = p.turboTicks;
  if (onCut) car.cut = 1;
  if (onFx) takeEffect(car, onFx, u, p);

  let ax = 0; // accélérations le long du cap et vers la gauche
  let ay = 0;
  let yawAcc = 0;

  if (grounded) {
    const half = g / 2;
    const loadF = (load[0]! + load[1]!) / half;
    const loadR = (load[2]! + load[3]!) / half;
    const ls = p.loadSensitivity;
    const kf = loadF > 0 ? clamp(1 + ls * (loadF - 1), 0, 1.6) : 0;
    const kr = loadR > 0 ? clamp(1 + ls * (loadR - 1), 0, 1.6) : 0;

    // --- Pneus : forces latérales des deux essieux (modèle bicyclette) ---------------------------
    const U = u > MIN_SLIP_SPEED ? u : u < -MIN_SLIP_SPEED ? -u : MIN_SLIP_SPEED;
    const delta = -car.steer * steerLimit(u, p); // angle des roues avant, positif = à gauche
    const slipF = (v + AXLE_FRONT * r - delta * u) / U;
    const slipR = (v - AXLE_REAR * r) / U;
    // Herbe de course (lot 48) : part des roues arrière sur l'herbe de course (un dérapage venu de la route s'y éteint aussitôt).
    const turfR = turfWheels > 0 ? (gTurf[2]! + gTurf[3]!) / 2 : 0;
    // Dérapage : l'arrière perd de l'adhérence tant qu'il dure ; il s'éteint vite si on relâche la direction
    // ou si la voiture a retrouvé son axe, lentement si on le tient.
    if (car.drift > 0) {
      const held = (steerTarget > 0.2 || steerTarget < -0.2) && (slipR > 0.06 || slipR < -0.06);
      car.drift -= (held && turfR === 0 ? 1 / p.driftHold : 6) * H;
      if (car.drift < 0) car.drift = 0;
    }
    // Adhérence de chaque essieu : réglage × revêtement sous ses deux roues × charge.
    // Glace : à l'accélérateur le grip est celui du revêtement ; en roue libre il revient à `iceCoastGrip` (la voiture
    // pivote et se redresse), sous le frein il tombe à une fraction (elle part en glisse).
    const coasting = throttle === 0 && brake === 0;
    let surfF = (gGrip[0]! + gGrip[1]!) / 2;
    let surfR = (gGrip[2]! + gGrip[3]!) / 2;
    if (slick > 0) {
      const slickF = (gSlick[0]! + gSlick[1]!) / 2;
      const slickR = (gSlick[2]! + gSlick[3]!) / 2;
      if (coasting) {
        surfF += slickF * (p.iceCoastGrip - surfF);
        surfR += slickR * (p.iceCoastGrip - surfR);
      } else if (brake > 0) {
        surfF -= slickF * (1 - p.iceBrakeGrip) * surfF;
        surfR -= slickR * (1 - p.iceBrakeGrip) * surfR;
      }
    }
    // Lot TM1 : la plaque glissante fait tomber l'adhérence de la route comme sur une glace extrême, sur n'importe quel revêtement.
    if (car.fx === FX_SLIPPERY) {
      surfF *= p.fxSlipGrip;
      surfR *= p.fxSlipGrip;
    }
    // Herbe de course : l'arrière tient au moins autant que l'avant (la voiture suit sa ligne d'entrée au lieu de pivoter).
    if (turfR > 0) surfR -= turfR * (1 - p.turfRear) * surfR;
    const rearGrip = p.gripRear * (1 - (1 - p.driftGrip) * car.drift);
    const peakF = ((p.gripFront * AXLE_REAR) / WHEELBASE) * surfF * kf;
    const peakR = ((rearGrip * AXLE_FRONT) / WHEELBASE) * surfR * kr;
    const forceF = -peakF * tireCurve(slipF / p.slipPeak, p.slideGrip);
    const forceR = -peakR * tireCurve(slipR / p.slipPeak, p.slideGrip);
    ay = forceF + forceR;
    ax = -forceF * delta; // la roue braquée freine un peu
    yawAcc = (AXLE_FRONT * forceF - AXLE_REAR * forceR) / YAW_INERTIA;
    if (car.drift > 0) {
      // En dérapage, la direction règle l'angle de dérive (−driftAngle … +driftAngle) au lieu du braquage :
      // un rappel amorti tient la glisse sans tête-à-queue.
      const beta = v / U;
      const dBeta = (ay - u * r) / U;
      yawAcc += car.drift * (-DRIFT_SPRING * (steerTarget * p.driftAngle - beta) + DRIFT_DAMPING * dBeta);
      ay -= car.drift * p.driftPull * beta;
    }
    if (turfR > 0) {
      // Herbe de course : un rappel amorti ramène le nez dans l'axe de la vitesse (le rappel du dérapage, visé à 0) — la voiture suit sa trajectoire
      // d'entrée et glisse un peu vers l'extérieur au lieu de pivoter, même au frein volant à fond.
      const beta = v / U;
      const dBeta = (ay - u * r) / U;
      yawAcc += turfR * p.turfKeel * (DRIFT_SPRING * beta + DRIFT_DAMPING * dBeta);
    }

    // --- Moteur, freins, pente ------------------------------------------------------------------
    const grip = clamp(1 + p.loadSensitivity * ((loadF + loadR) / 2 - 1), 0, 1) * traction * (car.fx === FX_SLIPPERY ? p.fxSlipTraction : 1);
    const flatTop = p.maxSpeed * (1 + slick * (p.iceTop - 1));
    const top = car.turbo > 0 ? p.turboMaxSpeed : car.boost > 0 ? p.boostMaxSpeed : flatTop;
    let drive = 0;
    if (throttle > 0) {
      if (u < -0.5) drive += p.brake * throttle;
      else {
        const ratio = u > 0 ? u / top : 0;
        const left = ratio < 1 ? 1 - ratio : 0;
        drive += p.accel * throttle * left * (1 + p.accelCurve * ratio);
      }
    }
    if (brake > 0) {
      if (u > 0.5) drive -= p.brake * brake;
      else if (u > -p.reverseMax) drive -= p.reverseAccel * brake;
    }
    if (throttle === 0 && brake === 0) {
      const coast = p.coast * (1 - slick * (1 - p.iceCoast));
      drive -= u > 0 ? coast : u < 0 ? -coast : 0;
    }
    if (car.boost > 0 && u < p.boostMaxSpeed) drive += p.boostAccel;
    if (car.turbo > 0 && u < p.turboMaxSpeed) drive += p.turboAccel;
    ax += drive * grip;
    ax -= u > 0 ? rolling : u < 0 ? -rolling : 0;
    // Au-delà de la pointe (descente, plaque, turbo) : une traînée en cube du rapport vitesse ÷ pointe, nulle à la pointe.
    // Ce n'est plus un plafond dur : la gravité et les poussées vont plus haut, et la voiture retombe progressivement.
    if (u > flatTop) {
      const ratio = u / flatTop;
      ax -= p.overspeedDrag * (ratio * ratio * ratio - 1);
    }
    ax -= p.slopeGravity * slope;
    // Pente latérale (virage relevé) : la pesanteur pousse vers le bas de la pente, donc vers l'intérieur du virage.
    ay -= p.gravity * slopeSide;
    // Glace en roue libre : la vitesse latérale s'éteint (le vecteur vitesse se réaligne sur le cap), sans freiner.
    if (coasting && slick > 0) ay -= p.iceRealign * slick * v;
    // Une glisse coûte de la vitesse, en proportion de son angle (dérive = vitesse latérale ÷ vitesse).
    const drift = v / U;
    const slide = drift < 0 ? -drift : drift;
    const sign = u > 0 ? 1 : u < 0 ? -1 : 0;
    if (turf > 0) {
      // Herbe de course : braquer freine (`turfSteerDrag`), la glisse vers l'extérieur aussi, et au-delà de `turfSlideFree` on laboure. Qui garde sa
      // ligne garde son élan.
      const over = slide - p.turfSlideFree;
      const steered = car.steer < 0 ? -car.steer : car.steer;
      ax -= (p.slideDrag * (1 + turf * (p.turfSlideDrag - 1)) * slide + turf * p.turfSteerDrag * steered + (over > 0 ? turf * p.turfScrub * over * over : 0)) * sign;
    } else ax -= p.slideDrag * slide * sign;
    // Lot 58 : le régulateur remplace tout ce qui pousse ou retient la voiture dans l'axe.
    if (car.fx === FX_CRUISE) ax = clamp((car.fxSpeed - u) * p.fxCruiseGain, -p.brake, p.brake);
  }

  // --- Intégration horizontale (Euler semi-implicite) --------------------------------------------
  const prevU = u;
  let vx = car.vx + (ax * fx + ay * lx) * H;
  let vz = car.vz + (ax * fz + ay * lz) * H;
  if (grounded) {
    // Pas d'oscillation autour de l'arrêt : sans gaz, le frein ou la roue libre s'arrêtent à 0.
    const nu = vx * fx + vz * fz;
    if ((prevU > 0 && nu < 0 && throttle === 0) || (prevU < 0 && nu > 0 && brake === 0)) {
      vx -= nu * fx;
      vz -= nu * fz;
    }
    if (prevU < -p.reverseMax && brake > 0) {
      // Marche arrière plafonnée.
      const over = vx * fx + vz * fz + p.reverseMax;
      if (over < 0) {
        vx -= over * fx;
        vz -= over * fz;
      }
    }
  }
  car.vx = vx;
  car.vz = vz;
  // En l'air la rotation (lacet compris) est gardée, amortie faiblement ; le frein la fige.
  const airDamp = airDamping(car.air, brake, p);
  car.yawRate = grounded ? r + yawAcc * H : r * airDamp;
  if (grounded && throttle === 0 && brake === 0 && vx * vx + vz * vz < 1e-4 && slope === 0) {
    // À l'arrêt sur le plat : on s'arrête vraiment (pas de reste de glissement infinitésimal).
    car.vx = 0;
    car.vz = 0;
    car.yawRate = 0;
  }

  // --- Vertical : ressorts, transfert de charge, gravité ------------------------------------------
  let sumF = 0;
  let pitchM = 0;
  let rollM = 0;
  for (let i = 0; i < 4; i++) {
    sumF += load[i]!;
    pitchM += WHEEL_F[i]! * load[i]!;
    rollM += WHEEL_L[i]! * load[i]!;
  }
  car.vy += (sumF - g) * H;
  if (grounded) {
    // L'inertie de la caisse, au-dessus des roues : accélérer lève le nez, tourner penche vers l'extérieur.
    car.pitchRate += ((pitchM + p.cgHeight * ax) / PITCH_INERTIA) * H;
    // Lot 58 : sur un virage très relevé, seule la force des pneus fait rouler la caisse (la pesanteur le long de la pente, comptée dans `ay`, ne la
    // couche pas vers l'extérieur) ; partout ailleurs, le calcul d'avant.
    car.rollRate += ((rollM + p.cgHeight * (steep ? ay + p.gravity * slopeSide : ay)) / ROLL_INERTIA) * H;
  } else {
    car.pitchRate *= airDamp;
    car.rollRate *= airDamp;
  }

  // --- Déplacement -------------------------------------------------------------------------------
  const prevX = car.x;
  const prevZ = car.z;
  car.x += car.vx * H;
  car.z += car.vz * H;
  let yaw = car.yaw + car.yawRate * H;
  if (yaw > PI) yaw -= TWO_PI;
  else if (yaw < -PI) yaw += TWO_PI;
  car.yaw = yaw;
  car.y += car.vy * H;
  car.pitch += car.pitchRate * H;
  car.roll += car.rollRate * H;
  if (!grounded) limitAirTilt(car);

  headX = sin(yaw);
  headZ = cos(yaw);
  collideWalls(car, world, p, headX, headZ);
  samplesValid = bumpStop(car, world, prevX, prevZ, headX, headZ);
}

/** Repère de la voiture dans le plan tangent d'une paroi : `f` = vers l'avant, `l` = vers la gauche (vecteurs unitaires du monde). */
export interface TangentFrame {
  fx: number;
  fy: number;
  fz: number;
  lx: number;
  ly: number;
  lz: number;
}

export const createTangentFrame = (): TangentFrame => ({ fx: 0, fy: 0, fz: 1, lx: 1, ly: 0, lz: 0 });
const frame = createTangentFrame();

/**
 * Repère de la voiture (cap `yaw`) sur une paroi dont la surface est `h` (normale `n`, avance de la route `eq`, gauche `n × eq`) : le cap
 * `yaw` est l'angle d'un cap « à plat » ; la voiture tourne de l'angle `yaw − cap de la route` autour de la normale. Sur le sol plat,
 * `f = (sin yaw, 0, cos yaw)` et `l = (cos yaw, 0, −sin yaw)` : le modèle ordinaire. Lecture seule, partagée avec le rendu.
 */
export function tangentFrame(yaw: number, h: Pick<ShellHit, "nx" | "ny" | "nz" | "qx" | "qz">, out: TangentFrame): TangentFrame {
  const { nx, ny, nz, qx, qz } = h;
  const elx = ny * qz;
  const ely = nz * qx - nx * qz;
  const elz = -ny * qx;
  const sy = sin(yaw);
  const cy = cos(yaw);
  const ca = cy * qz + sy * qx;
  const sa = sy * qz - cy * qx;
  out.fx = ca * qx + sa * elx;
  out.fy = sa * ely;
  out.fz = ca * qz + sa * elz;
  out.lx = -sa * qx + ca * elx;
  out.ly = ca * ely;
  out.lz = -sa * qz + ca * elz;
  return out;
}

/** Une voiture à cette distance (m) de la paroi ou moins la touche (roule dessus). */
const SHELL_TOUCH = 0.08;
/** Elle reste collée à la paroi qui s'éloigne de moins que ça en un sous-pas (fin de rampe, creux) : m. */
const SHELL_SNAP = 0.1;
/** ... et seulement si elle ne s'en écarte pas plus vite que ça (m/s) : un vrai décollage n'est pas rattrapé. */
const SHELL_SNAP_SPEED = 2;
/** Vitesse verticale (m/s) à partir de laquelle la pesanteur reprend ses droits sur une paroi, et largeur de la transition. */
/** Vitesse verticale (m/s) à partir de laquelle la montée ou la descente compte comme telle pour l'asymétrie du lot 18b, et sa progressivité. */
const SHELL_PUMP_FROM = 0.5;
const SHELL_PUMP_SPAN = 2.5;
/** Largeur (m/s) sous `shellGainTop` sur laquelle le surplus de descente s'éteint. */
const SHELL_GAIN_SPAN = 6;
/** Largeur (m/s) sous la pointe de paroi sur laquelle la poussée de paroi s'éteint. */
const SHELL_PUSH_SPAN = 4;
/** Traînée (1/s) sur la vitesse au-delà de `shellGainTop` quand la voiture est sur une paroi. */
const SHELL_LIMIT_DRAG = 3;
const SHELL_HOLD_CLIMB = 3;
const SHELL_HOLD_CLIMB_SPAN = 6;

const smoothstep = (t: number): number => {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
};

/**
 * Sous-pas dans une cuve (lot 18). La voiture est ici un point posé sur la paroi : on la repère dans le plan tangent (cap `f`, gauche
 * `l`, normale `n`), les pneus et le moteur donnent les mêmes accélérations qu'à plat (mêmes formules que `substep`), la pesanteur
 * se projette sur le plan tangent, et la paroi retient la voiture (position repoussée le long de la normale, vitesse normale
 * rentrante supprimée). En l'air : balistique. Le cap `yaw` reste l'angle d'un cap « à plat » : la voiture tourne autour de la normale.
 */
function substepShell(car: CarState, throttle: number, brake: number, steerTarget: number, world: World, p: Readonly<CarParams>): void {
  const h = shell;
  const nx = h.nx;
  const ny = h.ny;
  const nz = h.nz;
  tangentFrame(car.yaw, h, frame);
  const fx = frame.fx;
  const fy = frame.fy;
  const fz = frame.fz;
  const lx = frame.lx;
  const ly = frame.ly;
  const lz = frame.lz;
  const u = car.vx * fx + car.vy * fy + car.vz * fz;
  const v = car.vx * lx + car.vy * ly + car.vz * lz;
  const r = car.yawRate;
  const g = p.gravity;
  const grounded = h.d < SHELL_TOUCH;
  const wasGrounded = car.grounded === 1;

  // Sur la paroi, la caisse est à plat sur la surface (la pose suit la normale). En vol dans la cuve elle garde sa rotation (lot 19), le
  // « haut » redevient la verticale du monde.
  if (grounded) {
    car.pitch = 0;
    car.pitchRate = 0;
    car.roll = 0;
    car.rollRate = 0;
    car.nx = nx;
    car.ny = ny;
    car.nz = nz;
  } else {
    car.nx = 0;
    car.ny = 1;
    car.nz = 0;
  }

  let ax = 0;
  let ay = 0;
  let yawAcc = 0;

  if (grounded) {
    const m = SURFACES[h.kind];
    // Herbe de course (lot 48) sur une paroi : ses trois valeurs seulement (le générateur n'en met jamais dans une cuve).
    const traction = m.turf > 0 ? p.turfTraction : m.traction;
    const rolling = m.turf > 0 ? p.turfRolling : m.rolling;
    const slick = m.slick;
    // Adhérence : la charge des pneus vient de la pesanteur contre la paroi (ny) et de l'appui de la vitesse.
    const speed = Math.sqrt(u * u + v * v);
    const stick = smoothstep((speed - p.shellStickLo) / (p.shellStickHi - p.shellStickLo));
    const tilt = Math.sqrt(Math.max(0, 1 - ny * ny));
    const loadRatio = (ny > 0 ? ny : 0) + p.shellDown * stick * tilt;
    // Sur une paroi, l'adhérence suit la charge presque en proportion (une paroi sans appui n'a pas d'adhérence) : sans cela, un pneu
    // sans charge garderait la moitié de son adhérence et la voiture ne décrocherait jamais franchement.
    const ls = p.loadSensitivity + (1 - p.loadSensitivity) * tilt * tilt;
    const kLoad = loadRatio > 0 ? clamp(1 + ls * (loadRatio - 1), 0, 1.6) : 0;

    const U = u > MIN_SLIP_SPEED ? u : u < -MIN_SLIP_SPEED ? -u : MIN_SLIP_SPEED;
    const delta = -car.steer * steerLimit(u, p);
    const slipF = (v + AXLE_FRONT * r - delta * u) / U;
    const slipR = (v - AXLE_REAR * r) / U;
    if (car.drift > 0) {
      const held = (steerTarget > 0.2 || steerTarget < -0.2) && (slipR > 0.06 || slipR < -0.06);
      car.drift -= (held ? 1 / p.driftHold : 6) * H;
      if (car.drift < 0) car.drift = 0;
    }
    const coasting = throttle === 0 && brake === 0;
    let surfF = m.turf > 0 ? p.turfGrip : m.grip;
    let surfR = surfF;
    if (slick > 0) {
      if (coasting) {
        surfF += slick * (p.iceCoastGrip - surfF);
        surfR += slick * (p.iceCoastGrip - surfR);
      } else if (brake > 0) {
        surfF -= slick * (1 - p.iceBrakeGrip) * surfF;
        surfR -= slick * (1 - p.iceBrakeGrip) * surfR;
      }
    }
    const rearGrip = p.gripRear * (1 - (1 - p.driftGrip) * car.drift);
    const peakF = ((p.gripFront * AXLE_REAR) / WHEELBASE) * surfF * kLoad;
    const peakR = ((rearGrip * AXLE_FRONT) / WHEELBASE) * surfR * kLoad;
    const forceF = -peakF * tireCurve(slipF / p.slipPeak, p.slideGrip);
    const forceR = -peakR * tireCurve(slipR / p.slipPeak, p.slideGrip);
    ay = forceF + forceR;
    ax = -forceF * delta;
    yawAcc = (AXLE_FRONT * forceF - AXLE_REAR * forceR) / YAW_INERTIA;
    if (car.drift > 0) {
      const beta = v / U;
      const dBeta = (ay - u * r) / U;
      yawAcc += car.drift * (-DRIFT_SPRING * (steerTarget * p.driftAngle - beta) + DRIFT_DAMPING * dBeta);
      ay -= car.drift * p.driftPull * beta;
    }

    const grip = clamp(1 + ls * (loadRatio - 1), 0, 1) * traction;
    // Lot 18b : sur la paroi (loin de l'horizontale) la pointe monte de `shellTop` : la voiture y reste en accélération là où le sol plafonne.
    const onWall = smoothstep((0.8 - ny) / 0.4);
    const flatTop = p.maxSpeed * (1 + slick * (p.iceTop - 1)) * (1 + (p.shellTop - 1) * onWall);
    const top = car.turbo > 0 ? p.turboMaxSpeed : car.boost > 0 ? p.boostMaxSpeed : flatTop;
    let drive = 0;
    if (throttle > 0) {
      if (u < -0.5) drive += p.brake * throttle;
      else {
        const ratio = u > 0 ? u / top : 0;
        const left = ratio < 1 ? 1 - ratio : 0;
        drive += p.accel * throttle * left * (1 + p.accelCurve * ratio);
      }
    }
    if (brake > 0) {
      if (u > 0.5) drive -= p.brake * brake;
      else if (u > -p.reverseMax) drive -= p.reverseAccel * brake;
    }
    if (throttle === 0 && brake === 0) {
      const coast = p.coast * (1 - slick * (1 - p.iceCoast));
      drive -= u > 0 ? coast : u < 0 ? -coast : 0;
    }
    if (car.boost > 0 && u < p.boostMaxSpeed) drive += p.boostAccel;
    if (car.turbo > 0 && u < p.turboMaxSpeed) drive += p.turboAccel;
    if (throttle > 0 && onWall > 0) drive += p.shellPush * onWall * throttle * clamp((flatTop - u) / SHELL_PUSH_SPAN, 0, 1);
    ax += drive * grip;
    ax -= u > 0 ? rolling : u < 0 ? -rolling : 0;
    if (u > flatTop) {
      const ratio = u / flatTop;
      ax -= p.overspeedDrag * (ratio * ratio * ratio - 1);
    }
    // Pesanteur dans le plan tangent : le long du cap (côte) et sur le côté (la paroi). Sur une cuve droite, la vitesse l'annule.
    // La vitesse « colle » la voiture à sa hauteur : tant qu'elle ne monte ni ne descend franchement. Au-delà de `SHELL_HOLD_CLIMB` m/s
    // de vitesse verticale, la pesanteur revient (une voiture lancée vers la crête ralentit et retombe, au lieu de monter sans fin).
    const climb = smoothstep((Math.abs(car.vy) - SHELL_HOLD_CLIMB) / SHELL_HOLD_CLIMB_SPAN);
    const gravityLeft = h.straight ? 1 - stick * (1 - climb) : 1;
    // Lot 18b : asymétrie montée / descente. La montée (vitesse verticale > 0) coûte `shellClimb` de la pesanteur ; la descente pousse
    // `shellDescent` fois, avec un surplus qui s'éteint entre `shellGainTop − SHELL_GAIN_SPAN` et `shellGainTop` (borne du gain).
    let pull = gravityLeft;
    if (ny < 1) {
      const rising = smoothstep((car.vy - SHELL_PUMP_FROM) / SHELL_PUMP_SPAN);
      const falling = smoothstep((-car.vy - SHELL_PUMP_FROM) / SHELL_PUMP_SPAN);
      const room = clamp((p.shellGainTop - Math.sqrt(car.vx * car.vx + car.vy * car.vy + car.vz * car.vz)) / SHELL_GAIN_SPAN, 0, 1);
      // La remise sur la montée s'éteint quand la montée est franche (même seuil que la tenue) : une voiture lancée vers la crête retombe.
      pull = gravityLeft * (1 - rising * (1 - p.shellClimb) * (1 - climb));
      pull += falling * (1 + (p.shellDescent - 1) * room - pull);
    }
    ax -= p.slopeGravity * fy * pull;
    ay -= g * ly * pull;
    if (coasting && slick > 0) ay -= p.iceRealign * slick * v;
    const drift = v / U;
    ax -= p.slideDrag * (drift < 0 ? -drift : drift) * (u > 0 ? 1 : u < 0 ? -1 : 0);
  }

  // --- Intégration -------------------------------------------------------------------------------
  const prevU = u;
  let vx = car.vx;
  let vy = car.vy;
  let vz = car.vz;
  if (grounded) {
    vx += (ax * fx + ay * lx) * H;
    vy += (ax * fy + ay * ly) * H;
    vz += (ax * fz + ay * lz) * H;
    const nu = vx * fx + vy * fy + vz * fz;
    if ((prevU > 0 && nu < 0 && throttle === 0) || (prevU < 0 && nu > 0 && brake === 0)) {
      vx -= nu * fx;
      vy -= nu * fy;
      vz -= nu * fz;
    }
    if (prevU < -p.reverseMax && brake > 0) {
      const over = vx * fx + vy * fy + vz * fz + p.reverseMax;
      if (over < 0) {
        vx -= over * fx;
        vy -= over * fy;
        vz -= over * fz;
      }
    }
    // Lot 18b : la paroi ne stocke pas d'énergie sans fin. Une montée que la poussée de paroi a payée se rend en vitesse à la descente ; au-delà
    // de `shellGainTop` (vitesse totale), une traînée progressive ramène la voiture : le gain d'un passage est borné, quoi qu'on fasse.
    const total = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (total > p.shellGainTop) {
      const k = 1 - Math.min(0.5, (SHELL_LIMIT_DRAG * (total - p.shellGainTop) * H) / total);
      vx *= k;
      vy *= k;
      vz *= k;
    }
  } else vy -= g * H;
  car.vx = vx;
  car.vy = vy;
  car.vz = vz;
  const airDamp = airDamping(car.air, brake, p);
  car.yawRate = grounded ? r + yawAcc * H : r * airDamp;
  if (!grounded) {
    car.pitchRate *= airDamp;
    car.rollRate *= airDamp;
    car.pitch += car.pitchRate * H;
    car.roll += car.rollRate * H;
    limitAirTilt(car);
  }
  if (grounded && throttle === 0 && brake === 0 && vx * vx + vy * vy + vz * vz < 1e-4 && ny === 1) {
    car.vx = 0;
    car.vy = 0;
    car.vz = 0;
    car.yawRate = 0;
  }

  car.x += car.vx * H;
  car.y += car.vy * H;
  car.z += car.vz * H;
  let yaw = car.yaw + car.yawRate * H;
  if (yaw > PI) yaw -= TWO_PI;
  else if (yaw < -PI) yaw += TWO_PI;
  car.yaw = yaw;

  // --- Contact : la paroi repousse la voiture et supprime la vitesse qui y entre ----------------------
  let touching = false;
  const inShell = world.shell !== undefined && world.shell(car.x, car.z, car.y, shell2);
  if (inShell) {
    const hit = shell2;
    let d = hit.d;
    const vn = car.vx * hit.nx + car.vy * hit.ny + car.vz * hit.nz;
    // Pénétration : repoussée. Tout près et sans vitesse qui s'en éloigne franchement : elle suit la paroi (fin de rampe).
    if (d < 0 || (wasGrounded && d < SHELL_SNAP && vn < SHELL_SNAP_SPEED)) {
      car.x += hit.nx * -d;
      car.y += hit.ny * -d;
      car.z += hit.nz * -d;
      d = 0;
      if (vn < SHELL_SNAP_SPEED) {
        // La vitesse normale s'annule (impact sans rebond) ; la vitesse le long de la paroi reste.
        car.vx -= vn * hit.nx;
        car.vy -= vn * hit.ny;
        car.vz -= vn * hit.nz;
      }
    }
    touching = d < SHELL_TOUCH;
    if (touching) {
      car.nx = hit.nx;
      car.ny = hit.ny;
      car.nz = hit.nz;
      if (car.air >= LANDING_MIN_AIR) landOnShell(car, hit, p);
    }
  }
  if (wasGrounded && !touching) leaveShell(car, world, h, inShell ? shell2 : null);
  car.air = touching ? 0 : car.air + 1;
  car.grounded = touching ? 1 : 0;
  samplesValid = false;
}

const frameA = createTangentFrame();
const frameB = createTangentFrame();

/** Pente du nez (> 0 = levé) et pente du côté gauche (> 0 = levé) d'un repère de paroi, comme `car.pitch` / `car.roll` en l'air. */
function frameSlopes(f: TangentFrame, out: { pitch: number; roll: number }): void {
  const hf = Math.sqrt(f.fx * f.fx + f.fz * f.fz);
  const hl = Math.sqrt(f.lx * f.lx + f.lz * f.lz);
  out.pitch = hf > 1e-6 ? f.fy / hf : f.fy > 0 ? AIR_TILT_MAX : -AIR_TILT_MAX;
  out.roll = hl > 1e-6 ? f.ly / hl : f.ly > 0 ? AIR_TILT_MAX : -AIR_TILT_MAX;
}

const slopesA = { pitch: 0, roll: 0 };
const slopesB = { pitch: 0, roll: 0 };

/**
 * La voiture quitte la paroi d'une cuve (lot 19) : elle emporte la vitesse de rotation que lui donnait la courbure de la paroi pendant ce
 * sous-pas (crête, bord de cuve), qui se poursuit en vol comme au sol. Son inclinaison repart de zéro (voir plus bas).
 */
function leaveShell(car: CarState, world: World, from: ShellHit, to: ShellHit | null): void {
  if (to === null) {
    // Hors du volume de la cuve : si la route ordinaire est là, juste dessous, la voiture roule (rien à hériter) ; sinon c'est un envol.
    world.sample(car.x, car.z, surface);
    if (car.y - surface.height < LEAVE_CLEARANCE) return;
  }
  tangentFrame(car.yaw, from, frameA);
  frameSlopes(frameA, slopesA);
  if (to !== null) {
    tangentFrame(car.yaw, to, frameB);
    frameSlopes(frameB, slopesB);
  } else {
    slopesB.pitch = slopesA.pitch;
    slopesB.roll = slopesA.roll;
  }
  // Pas d'inclinaison de départ : une paroi verticale ne doit pas coucher la caisse (ses roues sous la route liraient un mur) et la route
  // en dessous est plate. Seule la rotation est héritée : celle que donne la courbure de la paroi pendant ce sous-pas (crête, bord de
  // cuve), bornée à `LEAVE_RATE` pente/s.
  car.pitch = 0;
  car.roll = 0;
  car.pitchRate = clamp((slopesB.pitch - slopesA.pitch) / H, -LEAVE_RATE, LEAVE_RATE);
  car.rollRate = clamp((slopesB.roll - slopesA.roll) / H, -LEAVE_RATE, LEAVE_RATE);
  car.nx = 0;
  car.ny = 1;
  car.nz = 0;
}

/** Vitesse de rotation (pente/s) maximale héritée en quittant une paroi. */
const LEAVE_RATE = 1.5;

/** Hauteur (m) au-dessus de la route ordinaire à partir de laquelle une voiture qui sort d'une cuve vole. */
const LEAVE_CLEARANCE = 0.6;

/**
 * Réception sur la paroi d'une cuve (lot 19). La vitesse normale est déjà supprimée sans rebond par le contact ; ici la vitesse restante
 * (tangentielle) perd `landLoss` par unité d'écart d'alignement entre la caisse (inclinaison héritée du vol) et la paroi, au-delà de
 * `landTolerance` : de travers ou sur le nez, la perte est graduée comme au sol. La caisse se pose ensuite à plat sur la paroi.
 */
function landOnShell(car: CarState, hit: ShellHit, p: Readonly<CarParams>): void {
  tangentFrame(car.yaw, hit, frameA);
  frameSlopes(frameA, slopesA);
  const dp = car.pitch - slopesA.pitch;
  const dr = car.roll - slopesA.roll;
  const miss = (dp < 0 ? -dp : dp) + (dr < 0 ? -dr : dr) - p.landTolerance;
  const keep = miss > 0 ? clamp(1 - p.landLoss * miss, 0.4, 1) : 1;
  car.vx *= keep;
  car.vy *= keep;
  car.vz *= keep;
  car.yawRate *= keep;
  car.pitch = 0;
  car.roll = 0;
  car.pitchRate = 0;
  car.rollRate = 0;
}

/** Un hop plus court que ça (sous-pas : une bosse, un frôlement de paroi) garde l'ancien amortissement fort : seul un vrai vol garde sa rotation. */
const HOP_SUBSTEPS = 6;
/** Amortissement d'un hop (1/s). */
const HOP_DAMPING = 6;

/** Facteur d'amortissement de la rotation pour un sous-pas en l'air, `air` sous-pas après le dernier contact (lot 19). */
function airDamping(air: number, brake: number, p: Readonly<CarParams>): number {
  const base = air < HOP_SUBSTEPS ? HOP_DAMPING : p.airDamping;
  return 1 - (base + p.airFreeze * (brake > 0 ? brake : 0)) * H;
}

/** Inclinaison maximale (pente) de la caisse en l'air : au-delà, elle bute (la pente n'est pas un angle, elle ne tourne pas sans fin). */
const AIR_TILT_MAX = 1.6;

function limitAirTilt(car: CarState): void {
  if (car.pitch > AIR_TILT_MAX) {
    car.pitch = AIR_TILT_MAX;
    if (car.pitchRate > 0) car.pitchRate = 0;
  } else if (car.pitch < -AIR_TILT_MAX) {
    car.pitch = -AIR_TILT_MAX;
    if (car.pitchRate < 0) car.pitchRate = 0;
  }
  if (car.roll > AIR_TILT_MAX) {
    car.roll = AIR_TILT_MAX;
    if (car.rollRate > 0) car.rollRate = 0;
  } else if (car.roll < -AIR_TILT_MAX) {
    car.roll = -AIR_TILT_MAX;
    if (car.rollRate < 0) car.rollRate = 0;
  }
}

/**
 * Réception après un vol (lot 19). La vitesse **normale** au sol est absorbée (`landAbsorb` : la suspension encaisse, aucun rebond) ;
 * la vitesse **tangentielle** est gardée en entier quand la caisse est alignée sur le sol, et perd `landLoss` par unité d'écart d'alignement
 * (pentes de tangage et de roulis) au-delà de `landTolerance` quand elle arrive de travers ou sur le nez. Les vitesses de rotation de la
 * caisse sont amorties de la même façon : la roue qui touche ne la relance pas vers le haut.
 */
function land(car: CarState, fx: number, fz: number, lx: number, lz: number, p: Readonly<CarParams>): void {
  let gp = 0;
  let gr = 0;
  let sx = 0;
  let sz = 0;
  for (let i = 0; i < 4; i++) {
    gp += gX[i]! * fx + gZ[i]! * fz;
    gr += gX[i]! * lx + gZ[i]! * lz;
    sx += gX[i]!;
    sz += gZ[i]!;
  }
  gp /= 4;
  gr /= 4;
  sx /= 4;
  sz /= 4;
  const dp = car.pitch - gp;
  const dr = car.roll - gr;
  const miss = (dp < 0 ? -dp : dp) + (dr < 0 ? -dr : dr) - p.landTolerance;
  const keep = miss > 0 ? clamp(1 - p.landLoss * miss, 0.4, 1) : 1;
  // Normale du sol (unitaire) ; la vitesse se décompose en normale (absorbée) et tangentielle (gardée selon l'alignement).
  const inv = 1 / Math.sqrt(1 + sx * sx + sz * sz);
  const nx = -sx * inv;
  const ny = inv;
  const nz = -sz * inv;
  const vn = car.vx * nx + car.vy * ny + car.vz * nz;
  // Une vitesse qui s'éloigne déjà du sol (contact rasant d'une roue) est laissée telle quelle.
  const rest = vn < 0 ? (1 - p.landAbsorb) * vn : vn;
  const tx = car.vx - vn * nx;
  const ty = car.vy - vn * ny;
  const tz = car.vz - vn * nz;
  car.vx = tx * keep + rest * nx;
  car.vy = ty * keep + rest * ny;
  car.vz = tz * keep + rest * nz;
  car.yawRate *= keep;
  // Lot 58 : la voiture fragile casse sur une réception brutale (trop vite contre le sol, ou de travers).
  if (car.fx === FX_FRAGILE && (vn < -p.fxFragileImpact || miss > p.fxFragileMiss)) car.fx = FX_BROKEN;
  const calm = 1 - p.landAbsorb;
  car.pitchRate *= calm;
  car.rollRate *= calm;
}

/** Rebords : deux disques (avant, arrière) ; choc par impulsion avec rebond et frottement de Coulomb. */
function collideWalls(car: CarState, world: World, p: Readonly<CarParams>, fx: number, fz: number): void {
  for (let c = 0; c < 2; c++) {
    const off = c === 0 ? COLLIDER_OFFSET : -COLLIDER_OFFSET;
    const cx = car.x + off * fx;
    const cz = car.z + off * fz;
    if (!world.collide(cx, cz, car.y, COLLIDER_RADIUS, wall)) continue;
    const nx = wall.nx;
    const nz = wall.nz;
    car.x += nx * wall.depth;
    car.z += nz * wall.depth;
    // Point de contact, relatif au centre de gravité ; vitesse du point = v + ω × r.
    const rx = off * fx - nx * COLLIDER_RADIUS;
    const rz = off * fz - nz * COLLIDER_RADIUS;
    const px = rz; // ∂(vitesse du point)/∂(lacet)
    const pz = -rx;
    const vpx = car.vx + car.yawRate * px;
    const vpz = car.vz + car.yawRate * pz;
    const vn = vpx * nx + vpz * nz;
    if (vn >= 0) continue;
    // Lot 58 : la voiture fragile casse contre un rebord pris trop franchement (un frôlement ne la casse pas).
    if (car.fx === FX_FRAGILE && vn < -p.fxFragileWall) car.fx = FX_BROKEN;
    const pn = px * nx + pz * nz;
    const jn = (-(1 + p.wallBounce) * vn) / (1 + (pn * pn) / YAW_INERTIA);
    const tx = -nz;
    const tz = nx;
    const vt = vpx * tx + vpz * tz;
    const pt = px * tx + pz * tz;
    const limit = p.wallFriction * jn;
    const jt = clamp(-vt / (1 + (pt * pt) / YAW_INERTIA), -limit, limit);
    const jx = jn * nx + jt * tx;
    const jz = jn * nz + jt * tz;
    car.vx += jx;
    car.vz += jz;
    car.yawRate += (px * jx + pz * jz) / YAW_INERTIA;
    car.drift = 0;
  }
}

/**
 * Butée de suspension (grosse réception, haut d'une rampe) et marche trop haute (mur). Renvoie vrai si les
 * échantillons de sol restent valables pour la position finale (faux si la voiture a été ramenée en arrière).
 */
function bumpStop(car: CarState, world: World, prevX: number, prevZ: number, fx: number, fz: number): boolean {
  sampleWheels(car, world, fx, fz);
  let worst = 0;
  let wi = -1;
  for (let i = 0; i < 4; i++) {
    const gap = car.y + WHEEL_F[i]! * car.pitch + WHEEL_L[i]! * car.roll - gH[i]!;
    if (gap < -STEP_UP) {
      // Une marche trop haute (l'arrière d'un tremplin) : c'est un mur.
      car.x = prevX;
      car.z = prevZ;
      car.vx = 0;
      car.vz = 0;
      return false;
    }
    if (gap + BUMP_TRAVEL < worst) {
      worst = gap + BUMP_TRAVEL;
      wi = i;
    }
  }
  if (wi < 0) return true;
  car.y -= worst;
  // La roue en butée ne s'enfonce plus : sa vitesse rejoint celle du sol (choc sans rebond).
  const rate = car.vy + WHEEL_F[wi]! * car.pitchRate + WHEEL_L[wi]! * car.rollRate - (gX[wi]! * car.vx + gZ[wi]! * car.vz);
  if (rate < 0) car.vy -= rate;
  return true;
}
