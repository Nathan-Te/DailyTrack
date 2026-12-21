import { TICK_RATE, ticksToMs } from "./constants";
import { AXIS_MAX, DEFAULT_CAR_PARAMS, steerLimit, type CarInput, type CarParams } from "./car";
import { Rng, mixSeed } from "@cdj/core";
import { clamp } from "./math";
import { ReplayPlayer, ReplayRecorder, type Replay } from "./replay";
import { PARAMS_RUBAN, vitesseMinLooping, vitesseMinMur, construireRuban, creerPoint, creerVoiture, debutsDesPieces, pasRuban, poserSur, repereEn, type Marqueur, type ParamsRuban, type Piece, type Repere, type Ruban, type VoitureRuban } from "./ruban";

// Lot TM3 — la course d'essai sur le ruban : le circuit de `?scenario=looping`, la course (points de passage, chrono, reprises, chute), la rediffusion (les mêmes commandes entières
// qu'une course du jeu : `ReplayRecorder`/`ReplayPlayer`), le pilote automatique du ruban et les mesures de vitesse minimale. Léger, hors de `index.ts`.

/** Identifiant du circuit d'essai (celui d'une rediffusion d'essai). Version de la simulation d'essai : elle change dès qu'un résultat change. */
export const RUBAN_ID = "essai-looping";
export const RUBAN_VERSION = 1;

/** Le circuit d'essai : une ligne droite d'élan avec sa plaque, un looping, un point de passage, un mur, une sortie franche et l'arrivée. */
export const PIECES_ESSAI: readonly Piece[] = [
  { t: "droit", l: 200 }, // élan
  { t: "droit", l: 8, plaque: true }, // la plaque (65 m/s au plus pendant 0,9 s)
  { t: "droit", l: 80 }, // la droite de réglage avant le looping
  { t: "looping", rayon: 18, decalage: 22 },
  { t: "droit", l: 100 }, // la sortie, droite, le point de passage au milieu
  { t: "mur", montee: 40, tenue: 70, descente: 40, angle: Math.PI / 2 },
  { t: "droit", l: 100 },
  { t: "droit", l: 160 }, // la sortie franche : une droite, puis l'arrivée, puis le dégagement
];

export interface CircuitRuban {
  ruban: Ruban;
  /** Points de passage (s) dans l'ordre, puis l'arrivée. */
  portes: number[];
  /** Où la voiture démarre (s). */
  depart: number;
}

/** Les débuts des pièces de `PIECES_ESSAI` (pour poser les repères sans recalculer). */
export function circuitEssai(vminLooping = 0, vminMur = 0): CircuitRuban {
  const d = debutsDesPieces(PIECES_ESSAI);
  const loopS = d[3]!;
  const loopFin = d[4]!;
  const murS = d[5]!;
  const murFin = d[6]!;
  const point1 = loopFin + 50;
  const arrivee = d[7]! + 120;
  const marqueurs: Marqueur[] = [
    { nom: "looping", s: loopS, fin: loopFin, vmin: vminLooping },
    { nom: "point", s: point1 },
    { nom: "mur", s: murS, fin: murFin, vmin: vminMur },
    { nom: "arrivee", s: arrivee },
  ];
  const ruban = construireRuban(PIECES_ESSAI, marqueurs);
  return { ruban, portes: [point1, arrivee], depart: 2 };
}

/**
 * Le circuit d'essai avec les vitesses minimales **mesurées**, arrondies au m/s supérieur, de quoi les afficher : à l'**entrée** du looping (à plein gaz) ; **sur** le mur (tenu à vitesse
 * constante : le moteur n'y change rien, on y tient ou on glisse).
 */
export function circuitEssaiMesure(): CircuitRuban {
  const brut = circuitEssai();
  return circuitEssai(Math.ceil(vitesseMinimale(brut, "looping")), Math.ceil(vitesseMinimaleMur(brut)));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Un circuit tiré d'une graine (retour de Nathan : « des portions plus longues de cette mécanique sur un vrai seed »). Même grammaire que le circuit d'essai, composée par le tirage du
// jour : un élan, puis cinq ou six figures (au moins deux loopings et deux murs, jamais deux figures pareilles de suite, au moins un virage), chacune précédée de sa droite d'élan (la
// plaque avant un looping : sans elle la vitesse minimale n'est pas tenue), un point de passage derrière chaque looping et chaque mur, une arrivée franche. Ce n'est PAS le générateur
// du jour : le ruban n'est lu par aucun circuit de Track (verdict du lot TM3).

const SEL_RUBAN = 0x7a11;
type Figure = "looping" | "mur" | "virage";

export interface CircuitDeGraine {
  circuit: CircuitRuban;
  /** Les figures dans l'ordre, pour l'affichage et les tests. */
  figures: Figure[];
}

export function circuitDeGraine(jour: number): CircuitDeGraine {
  const rng = new Rng(mixSeed(jour, SEL_RUBAN));
  const bassin: Figure[] = ["looping", "looping", "mur", "mur", "virage", (["looping", "mur", "virage"] as const)[rng.int(3)]!];
  if (rng.chance(50)) bassin.push("virage");
  let figures = bassin;
  for (let essai = 0; essai < 60; essai++) {
    const m = rng.shuffle([...bassin]);
    if (m.every((f, i) => i === 0 || f !== m[i - 1])) {
      figures = m;
      break;
    }
  }
  const signe = () => (rng.chance(50) ? 1 : -1);
  const entre = (a: number, b: number) => a + rng.int(b - a + 1);
  const pieces: Piece[] = [{ t: "droit", l: 140 }];
  // Pour chaque figure : début de sa pièce principale (repère) et fin ; les points de passage sont posés au milieu de la droite qui suit looping et mur.
  const reperes: { nom: "looping" | "mur"; piece: number; vmin: number }[] = [];
  const points: number[] = [];
  for (const f of figures) {
    if (f === "looping") {
      const rayon = entre(16, 20);
      pieces.push({ t: "droit", l: 40 }, { t: "droit", l: 8, plaque: true }, { t: "droit", l: 70 });
      reperes.push({ nom: "looping", piece: pieces.length, vmin: Math.ceil(vitesseMinLooping(rayon) + 1.5) });
      pieces.push({ t: "looping", rayon, decalage: signe() * entre(20, 26) }, { t: "droit", l: 80 });
      points.push(pieces.length - 1);
    } else if (f === "mur") {
      const angle = (signe() * Math.PI) / 2;
      const montee = entre(36, 44);
      pieces.push({ t: "droit", l: 60 });
      reperes.push({ nom: "mur", piece: pieces.length, vmin: Math.ceil(vitesseMinMur(Math.abs(angle))) });
      pieces.push({ t: "mur", montee, tenue: entre(50, 110), descente: montee, angle }, { t: "droit", l: 80 });
      points.push(pieces.length - 1);
    } else {
      pieces.push({ t: "droit", l: 30 }, { t: "virage", l: entre(70, 110), angle: (signe() * entre(35, 80) * Math.PI) / 180 }, { t: "droit", l: 40 });
    }
  }
  pieces.push({ t: "droit", l: 160 });
  const d = debutsDesPieces(pieces);
  const marqueurs: Marqueur[] = [];
  for (const r of reperes) marqueurs.push({ nom: r.nom, s: d[r.piece]!, fin: d[r.piece + 1]!, vmin: r.vmin });
  const portes = points.map((i) => d[i]! + 40);
  for (const s of portes) marqueurs.push({ nom: "point", s });
  const arrivee = d[pieces.length - 1]! + 120;
  marqueurs.push({ nom: "arrivee", s: arrivee });
  marqueurs.sort((a, b) => a.s - b.s);
  return { circuit: { ruban: construireRuban(pieces, marqueurs), portes: [...portes, arrivee], depart: 2 }, figures };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// La course.

export interface CourseRuban {
  circuit: CircuitRuban;
  car: VoitureRuban;
  params: Readonly<CarParams>;
  par: Readonly<ParamsRuban>;
  prochaine: number;
  splits: number[];
  finishMs: number;
  respawns: number;
  /** Points de passage : l'état de la voiture en les franchissant (la reprise repart de là, avec sa vitesse). */
  reprises: VoitureRuban[];
  /** Le départ de la course (la reprise d'avant le premier point). */
  depart: VoitureRuban;
  /** Une empreinte de la course (somme de positions arrondies, comme un test de déterminisme) ; 0 au départ. */
  empreinte: number;
}

export function creerCourse(circuit: CircuitRuban, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS, par: Readonly<ParamsRuban> = PARAMS_RUBAN): CourseRuban {
  const car = creerVoiture();
  poserSur(car, circuit.ruban, circuit.depart, 0);
  const depart = { ...car };
  return { circuit, car, params, par, prochaine: 0, splits: [], finishMs: -1, respawns: 0, reprises: [], depart, empreinte: 0 };
}

/** Remet la voiture au dernier point de passage (ou au départ), avec la vitesse et le cap de son passage ; le chrono ne s'arrête pas. */
function reprendre(c: CourseRuban): void {
  const de = c.reprises.length ? c.reprises[c.reprises.length - 1]! : c.depart;
  const tick = c.car.tick;
  Object.assign(c.car, de);
  c.car.tick = tick;
  c.car.mode = 0;
  c.car.air = 0;
  c.car.decroche = 0;
  c.respawns += 1;
}

/** Un pas de la course. Les commandes sont les entiers de toute course du jeu. */
export function pasCourse(c: CourseRuban, input: CarInput): void {
  const fini = c.finishMs >= 0;
  const entree = fini ? { steer: 0, throttle: 0, brake: AXIS_MAX, respawn: 0 } : input;
  if (!fini && entree.respawn) {
    reprendre(c);
    return;
  }
  pasRuban(c.car, entree, c.circuit.ruban, c.params, c.par);
  const car = c.car;
  if (!fini && car.mode === 1 && car.y < c.circuit.ruban.videY) {
    reprendre(c);
    return;
  }
  if (!fini && car.mode === 0 && c.prochaine < c.circuit.portes.length && car.s >= c.circuit.portes[c.prochaine]!) {
    const ms = ticksToMs(car.tick);
    if (c.prochaine === c.circuit.portes.length - 1) c.finishMs = ms;
    else {
      c.splits.push(ms);
      c.reprises.push({ ...car });
    }
    c.prochaine += 1;
  }
  c.empreinte = (c.empreinte + Math.round(car.x * 1000) * 3 + Math.round(car.y * 1000) * 5 + Math.round(car.z * 1000) * 7 + car.mode) % 1000003;
}

/** Rejoue une rediffusion sur le circuit : le résultat recalculé (le serveur ne croit jamais un temps annoncé). */
export function rejouerRuban(circuit: CircuitRuban, replay: Replay, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS): { finishMs: number; respawns: number; empreinte: number; ticks: number } {
  const c = creerCourse(circuit, params);
  const lecteur = new ReplayPlayer(replay);
  let ticks = 0;
  while (!lecteur.done && c.finishMs < 0) {
    pasCourse(c, lecteur.next());
    ticks += 1;
  }
  return { finishMs: c.finishMs, respawns: c.respawns, empreinte: c.empreinte, ticks };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Le pilote automatique du ruban.

export interface OptionsPilote {
  /** Vitesse voulue (m/s) : au-dessus on lève, bien au-dessus on freine. `Infinity` = plein gaz. */
  cible?: number;
}

const pp = creerPoint();

/**
 * Le pilote du ruban : le volant qui suit la courbure en travers du ruban (anticipée, sans quoi la voiture part au bord d'un looping qui décale sa sortie), puis l'écart et le cap
 * ramenés à zéro ; le pied : plein gaz, ou la vitesse `cible`. Pas de mémoire : une fonction de l'état, comme le pilote du jeu.
 */
export function piloteRuban(car: VoitureRuban, ruban: Ruban, params: Readonly<CarParams> = DEFAULT_CAR_PARAMS, opt: OptionsPilote = {}): CarInput {
  const cible = opt.cible ?? Infinity;
  if (car.mode === 1) return { steer: 0, throttle: AXIS_MAX, brake: 0, respawn: 0 };
  repereEn(ruban, car.s + car.v * 0.12, car.w, pp);
  const lim = steerLimit(car.v > 1 ? car.v : 1, params) || 1;
  const volant = clamp((-pp.kg * 2.6) / lim + 0.35 * car.w + 2.2 * car.psi, -1, 1);
  return {
    steer: Math.round(volant * AXIS_MAX),
    throttle: car.v < cible ? AXIS_MAX : 0,
    brake: car.v > cible + 3 ? AXIS_MAX : 0,
    respawn: 0,
  };
}

/** Une course entière au pilote : ses commandes (une rediffusion), le temps, le nombre de reprises. `null` s'il ne finit pas en `maxSecondes`. */
export function courseDuPilote(circuit: CircuitRuban, opt: OptionsPilote = {}, maxSecondes = 90): { replay: Replay; finishMs: number; respawns: number; empreinte: number; vmax: number; ticks: number } | null {
  const c = creerCourse(circuit);
  const rec = new ReplayRecorder();
  let vmax = 0;
  const maxTicks = maxSecondes * TICK_RATE;
  while (c.finishMs < 0 && rec.ticks < maxTicks) {
    const input = piloteRuban(c.car, circuit.ruban, c.params, opt);
    rec.record(input);
    pasCourse(c, input);
    if (c.car.v > vmax) vmax = c.car.v;
  }
  if (c.finishMs < 0) return null;
  return { replay: rec.toReplay(RUBAN_ID), finishMs: c.finishMs, respawns: c.respawns, empreinte: c.empreinte, vmax, ticks: rec.ticks };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Les vitesses minimales, mesurées en simulant (pas par une formule).

/** Le repère nommé du ruban. */
export function repereNomme(ruban: Ruban, nom: Repere["nom"]): Repere {
  const r = ruban.reperes.find((x) => x.nom === nom);
  if (!r) throw new Error(`repère inconnu : ${nom}`);
  return r;
}

/**
 * La voiture, posée 10 m avant le repère `nom`, au milieu, à la vitesse `v0`, **plein gaz** (ou en roue libre : `gaz` faux), traverse-t-elle toute la pièce sans décrocher ?
 * Le pilote du ruban conduit (volant) ; seul le pied est fixé.
 */
export function traverse(circuit: CircuitRuban, nom: "looping" | "mur", v0: number, gaz = true): { ok: boolean; decroche: number; sMax: number } {
  const rp = repereNomme(circuit.ruban, nom);
  const c = creerCourse(circuit);
  poserSur(c.car, circuit.ruban, rp.s - 10, v0);
  let sMax = 0;
  for (let i = 0; i < TICK_RATE * 20; i++) {
    const input = piloteRuban(c.car, circuit.ruban, c.params);
    input.throttle = gaz ? AXIS_MAX : 0;
    input.brake = 0;
    pasRuban(c.car, input, circuit.ruban, c.params, c.par);
    if (c.car.mode === 1) return { ok: false, decroche: c.car.decroche, sMax };
    if (c.car.s > sMax) sMax = c.car.s;
    if (c.car.s >= rp.fin + 15) return { ok: true, decroche: 0, sMax };
  }
  return { ok: false, decroche: 0, sMax };
}

/** La vitesse d'entrée minimale (m/s) qui passe, par dichotomie (le résultat est monotone : plus vite passe toujours si moins vite passe). */
export function vitesseMinimale(circuit: CircuitRuban, nom: "looping" | "mur", gaz = true): number {
  let lo = 0;
  let hi = 90;
  if (traverse(circuit, nom, lo, gaz).ok) return 0;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (traverse(circuit, nom, mid, gaz).ok) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * Le mur tenu à vitesse constante : la voiture, posée au milieu de la partie à 90° à la vitesse `v`, qu'un régulateur (le pilote, `cible = v`) maintient, reste-t-elle collée jusqu'à
 * la fin de la partie à 90° ? C'est la vitesse qu'**il faut sur** le mur, indépendante du moteur (la traversée, elle, se fait en accélérant).
 */
export function tientSurLeMur(circuit: CircuitRuban, v: number): boolean {
  const d = debutsDesPieces(PIECES_ESSAI);
  const [montee, tenue] = [40, 70];
  const debut = d[5]! + montee + 5;
  const fin = d[5]! + montee + tenue - 5;
  const c = creerCourse(circuit);
  poserSur(c.car, circuit.ruban, debut, v);
  for (let i = 0; i < TICK_RATE * 10; i++) {
    const input = piloteRuban(c.car, circuit.ruban, c.params, { cible: v });
    pasRuban(c.car, input, circuit.ruban, c.params, c.par);
    if (c.car.mode === 1) return false;
    if (c.car.s >= fin) return true;
  }
  return false;
}

/** La vitesse minimale (m/s) pour tenir sur le mur à 90°, par dichotomie. */
export function vitesseMinimaleMur(circuit: CircuitRuban): number {
  let lo = 0;
  let hi = 90;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (tientSurLeMur(circuit, mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}
