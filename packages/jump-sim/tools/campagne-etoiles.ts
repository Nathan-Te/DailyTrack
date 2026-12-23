import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  ATTEMPT_DEAD,
  ATTEMPT_FINISHED,
  DEFAULT_JUMP_PARAMS,
  PRESS_MIN,
  RELEASE_MIN,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  ReplayRunner,
  STAR_VERSION,
  STARS_PER_LEVEL,
  TILE_EMPTY,
  UNITS_PER_TILE,
  attemptReplay,
  decodeReplay,
  encodeReplay,
  fromRuns,
  isSpikeTile,
  parseLevel,
  replayAttempt,
  stepAttempt,
  type AttemptState,
  type JumpReplay,
  type Level,
} from "../src";
import { NIVEAUX_PAR_MONDE, degelerNiveauCampagne, etoilesDeLaPartie, fantomesDuNiveau, idCampagne, placeId, type FantomesNiveau, type PlaceCampagne } from "../src/campagne";
import { decodeAscii, encodeAscii } from "../src/frozen";
import { textHash } from "../src/texthash";
import { ACTIONS, beamSolve, bitsAt, distanceField, play } from "./beam";
import { chargerFantomes, chargerNiveaux, chargerRegistre, ecrireFantomes, ecrireNiveaux, ecrireRegistre } from "./campagne-fichiers";
import { parcourir } from "./relecture-mesures";

// Lot JCG9 — `npm run campagne:etoiles -w @cdj/jump-sim` (**hors CI**) : **place les trois étoiles de chaque niveau de la campagne**, prouve au solveur qu'on les prend, et passe le niveau en simulation v17.
//
// Pour chaque niveau :
//   1. des **candidats** : des tirages de commandes grossières (comme celles du solveur : une direction × un motif de saut, par paquets de 8 pas) lancés depuis les états de la **preuve de l'auteur**, tronçon
//      par tronçon ; une tuile vide où un tirage passe vivant, à 2,6 tuiles au moins du chemin de l'auteur (un détour, jamais sur le chemin le plus rapide), 7 au plus, **vue de la route normale**
//      (dans l'image du téléphone 16:9 quelques pas avant le point le plus proche), atteinte par plusieurs tirages (donc pas à un pas près) ;
//   2. le choix : une étoile par tiers du niveau (par morceaux), la mieux notée d'abord (distance, danger voisin, nombre de tirages) ;
//   3. la **preuve** : (a) chaque étoile **seule** : la preuve de l'auteur jusqu'au bord du détour, puis une recherche au faisceau jusqu'à l'étoile (sans mort, aucune autre étoile) ;
//      (b) les trois **dans une seule partie** : la même chose pour la première, puis le faisceau enchaîné (étoile, points de passage, étoile, …, arrivée), partie finie **sans une mort** avec le masque 7 ;
//   4. la **conversion** : le niveau passe en `version 17` avec ses lignes `etoile`, son empreinte, la preuve de l'auteur et les fantômes sont ré-encodés en v17 (même trajectoire : vérifié).
// Les preuves vont dans `test/fixtures/campagne-etoiles-preuves.json` (lues par `campagnePretAFiger.test.ts` et par le e2e ; **pas dans le jeu**, pour le budget de `jump.campagne`).
//
// Options : `--niveaux 1-1,2-4` (défaut : les 48), `--refaire` (replace les étoiles d'un niveau déjà en v17), `--graine N`, `--sans-ecrire`, `--sortie fichier.json` (le tableau des étoiles).

const args = process.argv.slice(2);
const option = (nom: string): string | null => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? (args[i + 1] ?? "") : null;
};
const sansEcrire = args.includes("--sans-ecrire");
const refaire = args.includes("--refaire");
const niveauxVoulus = option("niveaux")?.split(",") ?? null;
const graineBase = Number(option("graine") ?? 0x5e7a);
const sortie = option("sortie");
const debug = args.includes("--debug");
/** `--tenace` : plus de candidats, plus de recherches (pour les niveaux où la première passe échoue). */
const tenace = args.includes("--tenace");

const T = UNITS_PER_TILE;
const FIXTURE = fileURLToPath(new URL("../test/fixtures/campagne-etoiles-preuves.json", import.meta.url));

/** Distance mini et maxi (tuiles) entre une étoile et le chemin le plus rapide. */
const DIST_MIN = 2.6;
const DIST_MAX = 7;
/** Tirages par état de départ, paquets par tirage, pas par paquet. */
const TIRAGES = 14;
const PAQUETS = 9;
const PAS = 8;
/** Une étoile doit être atteinte par au moins ce nombre de tirages différents. */
const TIRAGES_MIN = 3;
/** Candidats gardés par tiers, et recherches au faisceau permises par niveau. */
const CANDIDATS_PAR_TIERS = args.includes("--tenace") ? 14 : 7;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Etoile {
  id: number;
  col: number;
  row: number;
}

interface Candidat extends Etoile {
  /** Pas de la preuve d'où part le détour (l'état de départ des tirages) et pas où le tirage touche l'étoile. */
  origine: number;
  tirages: number;
  distance: number;
  note: number;
  danger: number;
}

/** Le texte du niveau sans ses étoiles, en version 16 (le niveau de base) ; rend aussi sa version d'origine. */
function baseDe(ascii: string): { base: string; version: number } {
  const lignes = ascii.split("\n").filter((l) => !/^etoile /.test(l));
  let version = 3;
  const sorties = lignes.map((l) => {
    const m = /^version (\d+)$/.exec(l);
    if (!m) return l;
    version = Number(m[1]);
    return l;
  });
  return { base: sorties.join("\n"), version };
}

const versionAvecEtoiles = (version: number): number => Math.max(version, STAR_VERSION);

/** Le texte du niveau (en version `STAR_VERSION` au moins) avec ces étoiles. */
function avecEtoiles(base: string, etoiles: readonly Etoile[]): string {
  // Lot JCG12 : un niveau aux mécaniques nouvelles garde sa version (au moins celle des étoiles).
  const lignes = base.split("\n").map((l) => {
    const m = /^version (\d+)$/.exec(l);
    return m ? `version ${versionAvecEtoiles(Number(m[1]))}` : l;
  });
  if (!lignes.some((l) => /^version \d+$/.test(l))) throw new Error("le niveau n'a pas de ligne « version »");
  while (lignes.length > 0 && lignes[lignes.length - 1] === "") lignes.pop();
  for (const e of etoiles) lignes.push(`etoile ${e.id} ${e.col},${e.row}`);
  return lignes.join("\n");
}

const cx = (s: AttemptState): number => (s.player.x + PLAYER_WIDTH / 2) / T;
const cy = (s: AttemptState): number => (s.player.y + PLAYER_HEIGHT / 2) / T;

/** Le danger voisin d'une tuile : pointes et scies à moins de 2,5 tuiles. */
function dangerPres(level: Level, col: number, row: number): number {
  let n = 0;
  for (let r = row - 2; r <= row + 2; r++) {
    for (let c = col - 2; c <= col + 2; c++) {
      if (c < 0 || r < 0 || c >= level.width || r >= level.height) continue;
      if (isSpikeTile(level.tiles[r * level.width + c]!)) n++;
    }
  }
  for (const saw of level.saws) {
    for (const nd of saw.nodes) if (Math.hypot(nd.x / T - (col + 0.5), nd.y / T - (row + 0.5)) < 3 + saw.radius / T) n += 2;
  }
  return n;
}

interface Preuve {
  /** Les commandes de la partie (le préfixe de l'auteur + la recherche). */
  inputs: number[];
}

interface Contexte {
  place: PlaceCampagne;
  id: string;
  base: string;
  baseLevel: Level;
  replay: JumpReplay;
  auteurInputs: number[];
  etats: AttemptState[];
  cameras: { x: number; y: number }[];
  pieces: { start: number; end: number; col0: number; col1: number }[];
  auteurTicks: number;
  /** La version de la simulation du niveau avec ses étoiles. */
  version: number;
}

const niveauAvec = (c: Contexte, etoiles: readonly Etoile[]): Level => parseLevel(avecEtoiles(c.base, etoiles));

function repriseDe(c: Contexte, inputs: readonly number[]): JumpReplay {
  return attemptReplay(c.id, inputs, c.replay.start.held, c.replay.start.elan, c.version);
}

/** L'état d'un niveau (avec étoiles) après `n` pas de la preuve de l'auteur. */
function etatApres(c: Contexte, level: Level, n: number): AttemptState {
  const runner = new ReplayRunner(level, repriseDe(c, c.auteurInputs));
  while (runner.tick < n) if (!runner.step()) break;
  return runner.state;
}

// ——— 1. Les candidats ———

function candidats(c: Contexte, graine: number): Candidat[][] {
  const alea = rng(graine);
  const { baseLevel: L, etats, cameras } = c;
  // Le chemin de l'auteur, échantillonné tous les 3 pas.
  const chemin: { x: number; y: number; t: number }[] = [];
  for (let t = 0; t < etats.length; t += 3) chemin.push({ x: cx(etats[t]!), y: cy(etats[t]!), t });
  const tiers: [number, number][] = [];
  const n = c.pieces.length;
  for (let g = 0; g < 3; g++) {
    const a = c.pieces[Math.floor((g * n) / 3)]!;
    const b = c.pieces[Math.max(Math.floor(((g + 1) * n) / 3) - 1, Math.floor((g * n) / 3))]!;
    tiers.push([Math.max(a.start, g === 0 ? 40 : 0), Math.min(b.end, etats.length - 1)]);
  }
  const bornes = (col: number, row: number): boolean => col >= 3 && row >= 1 && col < L.width - 3 && row < L.height - 1;
  const sortie: Candidat[][] = [];
  for (let g = 0; g < 3; g++) {
    const [t0, t1] = tiers[g]!;
    const vus = new Map<string, { col: number; row: number; tirages: Set<number>; origine: number }>();
    let numTirage = 0;
    for (let ts = t0; ts < t1; ts += 6) {
      for (let r = 0; r < TIRAGES; r++) {
        numTirage++;
        let s = etats[ts]!;
        const passes: { col: number; row: number }[] = [];
        let vivant = true;
        for (let p = 0; p < PAQUETS && vivant; p++) {
          const u = alea();
          // Plutôt vers la droite, parfois à gauche ou sur place ; le motif de saut au hasard.
          const dir = u < 0.5 ? 0 : u < 0.8 ? 6 : 3;
          const action = dir + Math.floor(alea() * 3);
          for (let k = 0; k < PAS; k++) {
            s = stepAttempt(s, bitsAt(action % ACTIONS.length, k), L, DEFAULT_JUMP_PARAMS);
            if (s.status === ATTEMPT_DEAD || s.status === ATTEMPT_FINISHED) {
              vivant = false;
              break;
            }
            passes.push({ col: Math.floor(cx(s)), row: Math.floor(cy(s)) });
          }
        }
        if (!vivant) continue;
        for (const q of passes) {
          if (!bornes(q.col, q.row) || L.tiles[q.row * L.width + q.col] !== TILE_EMPTY) continue;
          const k = `${q.col},${q.row}`;
          const e = vus.get(k) ?? { col: q.col, row: q.row, tirages: new Set<number>(), origine: ts };
          e.tirages.add(numTirage);
          vus.set(k, e);
        }
      }
    }
    const liste: Candidat[] = [];
    for (const e of vus.values()) {
      if (e.tirages.size < TIRAGES_MIN) continue;
      const px = e.col + 0.5;
      const py = e.row + 0.5;
      let dmin = Infinity;
      let tProche = 0;
      for (const q of chemin) {
        const d = Math.hypot(q.x - px, q.y - py);
        if (d < dmin) {
          dmin = d;
          tProche = q.t;
        }
      }
      if (dmin < DIST_MIN || dmin > DIST_MAX) continue;
      // Ni sur le départ, ni sur l'arrivée, ni près d'un point de passage ; pas dans la dernière tuile avant l'arrivée.
      if (Math.hypot(L.finish.col - e.col, L.finish.row - e.row) < 4 || Math.hypot(L.start.col - e.col, L.start.row - e.row) < 4) continue;
      if (L.checkpoints.some((k) => Math.hypot(k.col - e.col, k.row - e.row) < 3)) continue;
      // Vue de la route normale : dans l'image 16:9 du téléphone, avec une tuile de marge, quelques pas avant le point le plus proche.
      let vue = false;
      for (let t = Math.max(0, tProche - 150); t <= Math.max(0, tProche - 15) && !vue; t += 3) {
        const cam = cameras[t]!;
        if (Math.abs(px - cam.x) < 6.5 * (16 / 9) - 1 && Math.abs(-py - cam.y) < 6.5 - 1) vue = true;
      }
      if (!vue) continue;
      const danger = dangerPres(L, e.col, e.row);
      // Une bonne étoile : à 3 ou 5 tuiles du chemin, près d'un danger (une prise de risque), prise par beaucoup de tirages.
      const note = -Math.abs(dmin - 4) + Math.min(danger, 6) * 0.25 + Math.log(e.tirages.size) * 0.4 + alea() * 0.5;
      liste.push({ id: g + 1, col: e.col, row: e.row, origine: e.origine, tirages: e.tirages.size, distance: dmin, note, danger });
    }
    liste.sort((a, b) => b.note - a.note);
    // Pas deux candidats à moins de 3 tuiles l'un de l'autre dans la liste gardée (de la variété).
    const gardes: Candidat[] = [];
    for (const k of liste) {
      if (gardes.some((o) => Math.hypot(o.col - k.col, o.row - k.row) < 3)) continue;
      gardes.push(k);
      if (gardes.length >= CANDIDATS_PAR_TIERS) break;
    }
    sortie.push(gardes);
  }
  return sortie;
}

// ——— 2. Les preuves ———

type But = { kind: "etoile"; bit: number; col: number; row: number } | { kind: "point"; index: number; col: number; row: number } | { kind: "arrivee" };

function atteint(b: But, s: AttemptState): boolean {
  if (b.kind === "etoile") return ((s.stars ?? 0) & b.bit) !== 0;
  if (b.kind === "point") return s.checkpoint >= b.index;
  return s.status === ATTEMPT_FINISHED;
}

/** Les pas qu'on se donne pour aller de `s` au but : la distance à vol de tuiles (la carte des distances) à 22 pas la tuile, plus une marge ; sans chemin, tout ce qu'il y a. */
function bornePour(level: Level, s: AttemptState, b: But): number {
  if (b.kind === "arrivee") return 1800;
  const d = distanceField(level, { col: b.col, row: b.row })[Math.floor(cy(s)) * level.width + Math.floor(cx(s))] ?? -1;
  return d < 0 ? 1800 : Math.min(1800, Math.max(300, d * 22 + 240));
}

/** Une recherche au faisceau de `start` jusqu'au but : les commandes, ou null. */
function chercher(level: Level, start: AttemptState, b: But, fort: boolean, maxTicks = 1800, lost?: (s: AttemptState) => boolean): number[] | null {
  const target = b.kind === "arrivee" ? undefined : { col: b.col, row: b.row };
  const goal = (s: AttemptState) => atteint(b, s);
  const base = { start, goal, lost, target, changePenalty: 128, pressMin: PRESS_MIN, releaseMin: RELEASE_MIN, maxTicks };
  let f = beamSolve(level, { ...base, beam: fort ? 1200 : 400, chunk: 4 });
  if (!f) f = beamSolve(level, { ...base, beam: fort ? 3000 : 1200, chunk: 3 });
  // Dernier recours (un passage qui demande d'attendre un bon moment de l'horloge) : plus de pas, un faisceau large.
  if (!f && maxTicks < 1800 && tenace) f = beamSolve(level, { ...base, beam: 1500, chunk: 4, maxTicks: Math.min(1800, maxTicks * 2) });
  return f;
}

/** L'étoile prise seule : la preuve de l'auteur jusqu'à l'origine du détour, puis le faisceau jusqu'à l'étoile. */
function preuveSeule(c: Contexte, cand: Candidat): { inputs: number[]; fin: AttemptState; level: Level } | null {
  const level = niveauAvec(c, [cand]);
  const depart = etatApres(c, level, cand.origine);
  const f = chercher(level, depart, { kind: "etoile", bit: 1 << (cand.id - 1), col: cand.col, row: cand.row }, false, 320);
  if (!f) return null;
  const inputs = [...c.auteurInputs.slice(0, cand.origine), ...f];
  const r = rejouer(level, repriseDe(c, inputs), c.id);
  if (!r || r.deaths.length > 0 || etoilesDeLaPartie(r.final) !== 1 << (cand.id - 1)) return null;
  // Une étoile n'est pas un cul-de-sac : de là on rejoint le but suivant (point de passage ou arrivée).
  const suivant = buts(c, level, [cand], cand.origine - 1).find((b) => b.kind !== "etoile" && !atteint(b, r.final));
  if (suivant) {
    const g = chercher(level, r.final, suivant, false, bornePour(level, r.final, suivant));
    const jeu = g ? play(level, r.final, g) : null;
    if (!g || !jeu || jeu.died) return null;
  }
  return { inputs, fin: r.final, level };
}

function rejouer(level: Level, replay: JumpReplay, id: string) {
  try {
    return replayAttempt(level, replay, id);
  } catch {
    return null;
  }
}

/** Les buts d'un niveau après l'état `depuis` : les points de passage et les étoiles, dans l'ordre de la route, puis l'arrivée. */
function buts(c: Contexte, level: Level, etoiles: readonly Candidat[], apresPas: number): But[] {
  const clefs: { clef: number; but: But }[] = [];
  level.checkpoints.forEach((k, index) => {
    // Le pas de la preuve où l'auteur franchit ce point : la clé du point.
    const pas = c.etats.findIndex((e) => e.checkpoint >= index);
    clefs.push({ clef: pas < 0 ? 1e9 : pas, but: { kind: "point", index, col: k.col, row: k.row } });
  });
  for (const e of etoiles) clefs.push({ clef: e.origine + 0.5, but: { kind: "etoile", bit: 1 << (e.id - 1), col: e.col, row: e.row } });
  return [...clefs.filter((k) => k.clef > apresPas).sort((a, b) => a.clef - b.clef).map((k) => k.but), { kind: "arrivee" }];
}

/** Les segments déjà cherchés : la clé est le préfixe de la combinaison (les étoiles déjà prises) et le but ; null : rien trouvé. */
const memo = new Map<string, { f: number[]; fin: AttemptState } | null>();

/** Les trois étoiles en une partie : la même route que `preuveSeule` pour la première, puis le faisceau enchaîné (les segments communs à deux combinaisons ne sont cherchés qu'une fois). */
function preuveToutes(c: Contexte, tiers: readonly Candidat[]): number[] | null {
  const level = niveauAvec(c, tiers);
  const premier = tiers[0]!;
  let inputs = c.auteurInputs.slice(0, premier.origine);
  let s = etatApres(c, level, premier.origine);
  let prefixe = `${c.id}`;
  for (const b of buts(c, level, tiers, premier.origine - 1)) {
    if (b.kind !== "arrivee" && atteint(b, s)) continue;
    const nom = b.kind === "arrivee" ? "F" : b.kind === "point" ? `P${b.index}` : `E${b.bit}@${b.col},${b.row}`;
    const clef = `${prefixe}/${nom}`;
    let seg = memo.get(clef);
    if (seg === undefined) {
      const f = chercher(level, s, b, false, bornePour(level, s, b));
      const jeu = f ? play(level, s, f) : null;
      seg = f && jeu && !jeu.died && (b.kind === "arrivee" || !jeu.finished) ? { f, fin: jeu.final } : null;
      memo.set(clef, seg);
      if (!seg && debug) console.log(`    échec du but ${nom} depuis le pas ${s.time}`);
    }
    if (!seg) return null;
    inputs = [...inputs, ...seg.f];
    s = seg.fin;
    prefixe = clef;
    if (b.kind === "arrivee") break;
  }
  const r = rejouer(level, repriseDe(c, inputs), c.id);
  if (!r || !r.finished || r.deaths.length > 0 || etoilesDeLaPartie(r.final) !== (1 << STARS_PER_LEVEL) - 1) return null;
  return inputs;
}

// ——— Le niveau ———

interface Resultat {
  etoiles: Candidat[];
  toutes: number[];
  seules: number[][];
  tempsToutes: number;
}

function traiter(place: PlaceCampagne, c: Contexte): Resultat | string {
  const id = placeId(place);
  const alea = rng(graineBase + place.monde * 100 + place.niveau);
  const graine = Math.floor(alea() * 2 ** 31);
  const parTiers = candidats(c, graine);
  if (parTiers.some((l) => l.length === 0)) return `pas de candidat dans le tiers ${parTiers.findIndex((l) => l.length === 0) + 1}`;
  console.log(`  ${id} : candidats ${parTiers.map((l) => l.length).join(" / ")}`);
  // Les preuves seules d'abord (courtes) : on ne garde que les candidats qui en ont une.
  const prouves: { cand: Candidat; seule: number[] }[][] = [[], [], []];
  for (let g = 0; g < 3; g++) {
    for (const cand of parTiers[g]!) {
      const p = preuveSeule(c, cand);
      if (p) prouves[g]!.push({ cand, seule: p.inputs });
      if (prouves[g]!.length >= 4) break;
    }
    console.log(`  ${id} : tiers ${g + 1} : ${prouves[g]!.length} étoile(s) prouvée(s) seule(s)`);
    if (prouves[g]!.length === 0) return `aucune étoile prouvée seule dans le tiers ${g + 1}`;
  }
  // Puis les trois ensemble : la combinaison la mieux notée qui s'enchaîne.
  const combos: Candidat[][] = [];
  // Deux étoiles ne sont jamais à moins de 8 tuiles l'une de l'autre.
  const loin = (a: Candidat, b: Candidat) => Math.hypot(a.col - b.col, a.row - b.row) >= 8;
  for (const a of prouves[0]!) for (const b of prouves[1]!) for (const d of prouves[2]!) if (loin(a.cand, b.cand) && loin(b.cand, d.cand) && loin(a.cand, d.cand)) combos.push([a.cand, b.cand, d.cand]);
  combos.sort((x, y) => y.reduce((s, k) => s + k.note, 0) - x.reduce((s, k) => s + k.note, 0));
  let essais = 0;
  let meilleur: Resultat | null = null;
  // Lot JCG12 : une étoile qui fait échouer trois combinaisons (un détour sans retour) est écartée, sinon la mieux notée occupe tous les essais.
  const echecs = new Map<Candidat, number>();
  for (const combo of combos) {
    if (combo.some((k) => (echecs.get(k) ?? 0) >= 3)) continue;
    if (++essais > 20) break;
    const inputs = preuveToutes(c, combo);
    if (!inputs) {
      console.log(`  ${id} : combinaison ${combo.map((k) => `${k.col},${k.row}`).join(" ")} : ne s'enchaîne pas`);
      for (const k of combo) echecs.set(k, (echecs.get(k) ?? 0) + 1);
      continue;
    }
    const seules = combo.map((k) => prouves[k.id - 1]!.find((p) => p.cand === k)!.seule);
    const r: Resultat = { etoiles: combo, toutes: inputs, seules, tempsToutes: inputs.length };
    if (!meilleur || r.tempsToutes < meilleur.tempsToutes) meilleur = r;
    // Un détour de 7,5 s au plus pour les trois étoiles : on s'arrête là ; sinon on cherche une combinaison moins longue, dans la limite des essais.
    if (r.tempsToutes <= c.auteurTicks + 900) break;
    console.log(`  ${id} : combinaison ${combo.map((k) => `${k.col},${k.row}`).join(" ")} : ${r.tempsToutes - c.auteurTicks} pas de détour, on cherche mieux`);
    essais += 4;
  }
  if (meilleur) return meilleur;
  return "aucune combinaison de trois étoiles ne s'enchaîne";
}

// ——— Mode `--finir` : chaque étoile seule, **en une partie finie** ———
//
// Les preuves « seules » du premier passage s'arrêtent à l'étoile (elles prouvent qu'on l'atteint). Ce mode les **prolonge jusqu'à l'arrivée** sans prendre une autre étoile (une branche qui en prend une est
// perdue) et sans mort : la partie d'un joueur qui ne veut que cette étoile. Les fichiers des niveaux ne bougent pas, seules les preuves du fichier de test sont réécrites.
if (args.includes("--finir")) {
  const courant = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, { toutes: string; seules: string[] }>;
  const registre0 = chargerRegistre();
  let manques = 0;
  for (let m = 0; m < registre0.mondes.length; m++) {
    const niveaux0 = chargerNiveaux(m);
    for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
      const place: PlaceCampagne = { monde: m, niveau: n };
      const id = placeId(place);
      if (niveauxVoulus && !niveauxVoulus.includes(id)) continue;
      const niveau = degelerNiveauCampagne(place, registre0.mondes[m]!.niveaux[n]!, niveaux0.niveaux[n]!);
      if (typeof niveau === "string") throw new Error(`${id} : ${niveau}`);
      const t0 = Date.now();
      const nouvelles: string[] = [];
      for (let k = 0; k < STARS_PER_LEVEL; k++) {
        const bit = 1 << k;
        const dejaFinie = replayAttempt(niveau.level, decodeReplay(courant[id]!.seules[k]!), idCampagne(place));
        if (dejaFinie.finished && dejaFinie.deaths.length === 0 && etoilesDeLaPartie(dejaFinie.final) === bit) {
          nouvelles.push(courant[id]!.seules[k]!);
          continue;
        }
        const jusque = fromRuns(decodeReplay(courant[id]!.seules[k]!).runs);
        const runner = new ReplayRunner(niveau.level, decodeReplay(courant[id]!.seules[k]!));
        while (runner.tick < jusque.length) if (!runner.step()) break;
        // D'abord **seule** (une branche qui prend une autre étoile est perdue) ; si l'étoile est dans un passage qu'on ne quitte qu'en prenant une voisine, une partie finie sans mort qui la prend suffit
        // (c'est dit : `seulesStrictes`).
        let essai: { inputs: number[]; r: NonNullable<ReturnType<typeof rejouer>> } | null = null;
        for (const strict of [true, false]) {
          const sansAutre = strict ? (x: AttemptState) => ((x.stars ?? 0) & ~bit) !== 0 : undefined;
          let s = runner.state;
          let inputs = [...jusque];
          const cibles: But[] = [];
          niveau.level.checkpoints.forEach((cp, index) => {
            if (index > s.checkpoint) cibles.push({ kind: "point", index, col: cp.col, row: cp.row });
          });
          cibles.push({ kind: "arrivee" });
          let ok = true;
          for (const b of cibles) {
            if (b.kind !== "arrivee" && atteint(b, s)) continue;
            let f = chercher(niveau.level, s, b, false, bornePour(niveau.level, s, b), sansAutre);
            if (!f && tenace) f = chercher(niveau.level, s, b, true, 1800, sansAutre);
            const jeu = f ? play(niveau.level, s, f) : null;
            if (!f || !jeu || jeu.died || (b.kind !== "arrivee" && jeu.finished)) {
              ok = false;
              break;
            }
            inputs = [...inputs, ...f];
            s = jeu.final;
          }
          if (!ok) continue;
          const rep = { ...repriseDe({ replay: niveau.replay, version: niveau.level.simVersion } as Contexte, inputs), levelId: idCampagne(place) };
          const r = rejouer(niveau.level, rep, idCampagne(place));
          if (r && r.finished && r.deaths.length === 0 && (etoilesDeLaPartie(r.final) & bit) !== 0 && (!strict || etoilesDeLaPartie(r.final) === bit)) {
            essai = { inputs, r };
            if (!strict) console.log(`${id} : étoile ${k + 1} : pas seule (masque ${etoilesDeLaPartie(r.final)}), mais une partie finie sans mort`);
            break;
          }
        }
        if (!essai) {
          // L'étoile est dans un passage qu'on ne quitte qu'en prenant une voisine (ou le départ de la preuve est une chute sans retour) : la preuve est alors la partie aux trois étoiles (elle la prend, finie, sans mort).
          console.log(`${id} : étoile ${k + 1} : pas de partie finie qui ne prenne qu'elle ; repli : la partie aux trois étoiles`);
          manques++;
          nouvelles.push(courant[id]!.toutes);
          continue;
        }
        const rep = { ...repriseDe({ replay: niveau.replay, version: niveau.level.simVersion } as Contexte, essai.inputs), levelId: idCampagne(place) };
        nouvelles.push(encodeReplay({ ...rep, levelId: idCampagne(place) }));
      }
      courant[id] = { toutes: courant[id]!.toutes, seules: nouvelles };
      console.log(`${id} : étoiles seules finies (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      // Relire le fichier juste avant d'écrire : d'autres processus travaillent sur d'autres niveaux.
      if (!sansEcrire) {
        const frais = JSON.parse(readFileSync(FIXTURE, "utf8")) as typeof courant;
        frais[id] = courant[id]!;
        writeFileSync(FIXTURE, `${JSON.stringify(Object.fromEntries(Object.entries(frais).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`);
      }
    }
  }
  console.log(`${manques} étoile(s) sans partie finie qui ne prenne qu'elle`);
  process.exit();
}

// ——— Programme ———

const fixture: Record<string, { toutes: string; seules: string[] }> = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as typeof fixture) : {};
const mes: typeof fixture = {};
const tableau: Record<string, { etoiles: { col: number; row: number; distance: number; danger: number }[]; tempsAuteur: number; tempsToutes: number }> = {};

let echecs = 0;
const registre = chargerRegistre();
for (let m = 0; m < registre.mondes.length; m++) {
  const niveaux = chargerNiveaux(m);
  const fantomes = chargerFantomes(m);
  const entrees = registre.mondes[m]!.niveaux;
  const fantomesSortis: FantomesNiveau[] = [];
  let modifie = false;
  for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
    const place: PlaceCampagne = { monde: m, niveau: n };
    const id = placeId(place);
    if (fantomes.niveaux[n]) fantomesSortis[n] = fantomes.niveaux[n]!;
    if (niveauxVoulus && !niveauxVoulus.includes(id)) continue;
    const entree = entrees[n]!;
    const niveau = degelerNiveauCampagne(place, entree, niveaux.niveaux[n]!);
    if (typeof niveau === "string") throw new Error(`${id} : ${niveau}`);
    if (niveau.level.stars.length > 0 && !refaire) {
      console.log(`${id} : a déjà ses étoiles (--refaire pour replacer)`);
      continue;
    }
    const t0 = Date.now();
    const { base, version } = baseDe(niveau.ascii);
    // La base se rejoue en sa version d'origine (14 ou 16) : on mesure ses états telle qu'elle était.
    const baseLevel = parseLevel(base);
    const replayBase: JumpReplay = { ...niveau.replay, simVersion: baseLevel.simVersion };
    const course = parcourir(baseLevel, replayBase);
    const auteurInputs = fromRuns(niveau.replay.runs);
    const c: Contexte = {
      place,
      id: idCampagne(place),
      base,
      baseLevel,
      replay: niveau.replay,
      auteurInputs,
      etats: course.etats,
      cameras: course.cameras.map((k) => ({ x: k.x, y: k.y })),
      pieces: niveau.pieces.map((p) => ({ start: p.start, end: p.end, col0: p.col0, col1: p.col1 })),
      auteurTicks: niveau.authorTicks,
      version: versionAvecEtoiles(version),
    };
    console.log(`${id} (v${version}, ${niveau.pieces.length} morceaux, ${niveau.authorTicks} pas)`);
    const r = traiter(place, c);
    if (typeof r === "string") {
      echecs++;
      console.log(`${id} : ÉCHEC : ${r}`);
      continue;
    }
    // Le niveau avec ses étoiles : texte, empreinte, preuve de l'auteur et fantômes ré-encodés, tout rejoué.
    const ascii = avecEtoiles(base, r.etoiles);
    const level = parseLevel(ascii);
    const proofV17: JumpReplay = { ...niveau.replay, simVersion: c.version };
    const ra = replayAttempt(level, proofV17, c.id);
    if (!ra.finished || ra.deaths.length > 0 || ra.time !== niveau.authorTicks) throw new Error(`${id} : la preuve de l'auteur ne se rejoue pas à l'identique en v${STAR_VERSION}`);
    if (etoilesDeLaPartie(ra.final) !== 0) throw new Error(`${id} : la preuve de l'auteur ramasse une étoile (elle doit rester hors du chemin le plus rapide)`);
    const nouvelleEntree = { ...entree, simVersion: c.version, hash: textHash(ascii) };
    const figeAscii = encodeAscii(ascii);
    niveaux.niveaux[n] = { ...niveaux.niveaux[n]!, grille: figeAscii.grille, annexe: figeAscii.annexe, preuve: encodeReplay(proofV17) };
    const f = fantomes.niveaux[n];
    if (f) {
      const recode = (g: { code: string; ticks: number; morts: number }) => {
        const rep = { ...decodeReplay(g.code), simVersion: c.version };
        const rr = replayAttempt(level, rep, c.id);
        if (!rr.finished || rr.time !== g.ticks || rr.deaths.length !== g.morts) throw new Error(`${id} : un fantôme ne se rejoue pas à l'identique en v${STAR_VERSION}`);
        return { ...g, code: encodeReplay(rep) };
      };
      fantomesSortis[n] = { or: { ...f.or, ...recode(f.or) }, argent: { ...f.argent, ...recode(f.argent) }, bronze: { ...f.bronze, ...recode(f.bronze) } };
    }
    entrees[n] = nouvelleEntree;
    modifie = true;
    // Les preuves pour les tests.
    const code = (inputs: number[]) => encodeReplay(attemptReplay(c.id, inputs, c.replay.start.held, c.replay.start.elan, c.version));
    mes[id] = { toutes: code(r.toutes), seules: r.seules.map(code) };
    tableau[id] = { etoiles: r.etoiles.map((e) => ({ col: e.col, row: e.row, distance: Math.round(e.distance * 10) / 10, danger: e.danger })), tempsAuteur: niveau.authorTicks, tempsToutes: r.tempsToutes };
    console.log(`${id} : étoiles ${r.etoiles.map((e) => `${e.col},${e.row} (${e.distance.toFixed(1)} t.)`).join(" ")} ; toutes en ${r.tempsToutes} pas (auteur ${niveau.authorTicks}) ; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  if (modifie && !sansEcrire) {
    // Tout est revérifié sur les fichiers qu'on va écrire.
    for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
      const place: PlaceCampagne = { monde: m, niveau: n };
      const niv = degelerNiveauCampagne(place, entrees[n]!, niveaux.niveaux[n]!);
      if (typeof niv === "string") throw new Error(`${placeId(place)} : ${niv}`);
      if (fantomesSortis[n]) {
        const v = fantomesDuNiveau(place, niv, fantomesSortis[n]!);
        if (typeof v === "string") throw new Error(`${placeId(place)} : ${v}`);
      }
    }
    ecrireNiveaux(m, niveaux);
    ecrireFantomes(m, { format: 1, niveaux: fantomesSortis });
    const frais = chargerRegistre();
    frais.mondes[m]!.niveaux = entrees;
    ecrireRegistre(frais);
    // Plusieurs processus peuvent tourner (un par groupe de mondes) : on relit le fichier des preuves juste avant de l'écrire et on y met les nôtres.
    const courant = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as typeof fixture) : {};
    for (const k of Object.keys(mes)) courant[k] = mes[k]!;
    const trie = Object.fromEntries(Object.entries(courant).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(FIXTURE, `${JSON.stringify(trie, null, 1)}\n`);
    console.log(`monde ${m + 1} écrit`);
  }
}
if (sortie) writeFileSync(sortie, `${JSON.stringify(tableau, null, 1)}\n`);
if (echecs > 0) {
  console.log(`${echecs} niveau(x) sans étoiles placées`);
  process.exitCode = 1;
}
void decodeAscii;
