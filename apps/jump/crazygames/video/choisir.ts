// Lot CG2 (plateforme) — les vidéos d'aperçu de Daily Jump sur CrazyGames : le choix des passages (`npm run crazygames:video -- jump`, `scripts/crazygames-video.mjs`).
// Logique pure, lue par l'outil (Node) et par son test : rien ici n'est importé par le jeu, ni par le build de Du Jour, ni par celui de CrazyGames.
// Un passage = un jour **passé et figé** (fichier de `apps/jump/public/levels/` avec sa preuve), un pas de début dans **la rediffusion de l'auteur** et une durée :
// jamais une partie de joueur, jamais un pseudo. Le choix automatique prend, pour chaque thème, la fenêtre la plus dense en sauts, en mécaniques et en dangers frôlés.
// Règles : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu (lot CG2) ».
import { formatDay, parseDay } from "@cdj/core";
import {
  ATTEMPT_DEAD,
  DEFAULT_JUMP_PARAMS,
  JUMP_THEME_NAMES,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  TICK_RATE,
  UNITS_PER_TILE,
  declareFrozenGenerators,
  isSpikeTile,
  replayStartState,
  sawCenters,
  stepAttempt,
  thawLevel,
  type AttemptState,
  type JumpThemeName,
  type Level,
} from "@cdj/jump-sim";
import { eventsBetween, type GameEventKind } from "../../src/events";

/** Un passage du montage, tel qu'il est écrit dans `crazygames/jump/video/montage.json`. */
export interface Passage {
  theme: JumpThemeName;
  /** Le jour (AAAA-MM-JJ) : un jour passé, figé dans `apps/jump/public/levels/`. */
  jour: string;
  /** Premier pas montré de la rediffusion de l'auteur (1 pas = 1/120 s). */
  debut: number;
  /** Durée montrée, en secondes (arrondie à l'image, 60 images par seconde). */
  duree: number;
  /** Pour Nathan : ce que le passage montre (écrit par le choix automatique, ignoré par le rendu). */
  note?: string;
}

/** Le fichier de montage : la couverture, les transitions et les passages, dans l'ordre. */
export interface Montage {
  /** Couverture fixe (s), puis son fondu vers le premier passage (s). */
  couverture: { fixe: number; fondu: number };
  /** Fondu entre deux passages (s) ; 0 : coupe franche. */
  transition: number;
  passages: Passage[];
}

/** Ce qu'il faut à CrazyGames (https://docs.crazygames.com/requirements/game-covers/#preview-video) : de 15 à 20 s, 50 Mo au plus. */
export const VIDEO = {
  images: 60,
  dureeMin: 15,
  dureeMax: 20,
  octetsMax: 50 * 1024 * 1024,
  /** Notre cible : 18 s, moins de 15 Mo. */
  dureeVisee: 18,
  octetsVises: 15 * 1024 * 1024,
  formats: {
    paysage: { largeur: 1920, hauteur: 1080 },
    portrait: { largeur: 1080, hauteur: 1620 },
  },
} as const;
export type FormatVideo = keyof typeof VIDEO.formats;

/** Pas de la simulation par image : 120 pas par seconde, 60 images par seconde. */
export const PAS_PAR_IMAGE = TICK_RATE / VIDEO.images;

/** Nombre d'images d'une durée (s). */
export const images = (secondes: number): number => Math.round(secondes * VIDEO.images);

/** Durée totale de la vidéo (s) d'après le montage, à l'image près : couverture fixe, puis chaque passage, moins les fondus entre passages. */
export function dureeTotale(m: Montage): number {
  const n = m.passages.length;
  const total = images(m.couverture.fixe) + m.passages.reduce((s, p) => s + images(p.duree), 0) - Math.max(0, n - 1) * images(m.transition);
  return total / VIDEO.images;
}

/** Les reproches d'un montage (vide : il est bon). `jours` : les jours figés connus (date → nombre de pas de la rediffusion de l'auteur) ; `aujourdhui` : AAAA-MM-JJ. */
export function verifierMontage(m: unknown, jours: ReadonlyMap<string, number>, aujourdhui: string): string[] {
  const out: string[] = [];
  if (typeof m !== "object" || m === null) return ["montage illisible"];
  const x = m as Partial<Montage>;
  const c = x.couverture;
  if (!c || !(c.fixe >= 0.5) || !(c.fondu > 0) || c.fondu > 1) out.push("couverture : « fixe » ≥ 0,5 s et « fondu » entre 0 et 1 s");
  if (typeof x.transition !== "number" || x.transition < 0 || x.transition > 0.5) out.push("transition : de 0 (coupe franche) à 0,5 s");
  if (!Array.isArray(x.passages) || x.passages.length === 0) return [...out, "aucun passage"];
  for (const [i, p] of x.passages.entries()) {
    const nom = `passage ${i + 1}`;
    if (!(JUMP_THEME_NAMES as readonly string[]).includes(p.theme)) out.push(`${nom} : thème inconnu (« ${p.theme} »)`);
    if (typeof p.jour !== "string" || parseDay(p.jour) === null) {
      out.push(`${nom} : jour illisible (AAAA-MM-JJ)`);
      continue;
    }
    if (p.jour >= aujourdhui) out.push(`${nom} : ${p.jour} n'est pas un jour passé (on ne montre jamais le niveau du jour ni un niveau à venir)`);
    const pas = jours.get(p.jour);
    if (pas === undefined) out.push(`${nom} : ${p.jour} n'est pas un jour figé avec sa preuve`);
    if (!Number.isInteger(p.debut) || p.debut < 0) out.push(`${nom} : « debut » est un nombre de pas entier ≥ 0`);
    if (!(p.duree >= 1) || p.duree > 6) out.push(`${nom} : « duree » entre 1 et 6 s`);
    if (pas !== undefined && p.debut + images(p.duree) * PAS_PAR_IMAGE > pas) out.push(`${nom} : le passage dépasse la fin de la rediffusion de l'auteur (${pas} pas)`);
    if (x.transition !== undefined && images(p.duree) <= 2 * images(x.transition)) out.push(`${nom} : trop court pour ses fondus`);
  }
  if (out.length === 0) {
    const d = dureeTotale(x as Montage);
    if (d < VIDEO.dureeMin || d > VIDEO.dureeMax) out.push(`durée totale ${d.toFixed(2)} s : CrazyGames veut de ${VIDEO.dureeMin} à ${VIDEO.dureeMax} s`);
  }
  return out;
}

/** Un jour figé lu pour la vidéo : son thème, son niveau et la rediffusion de l'auteur. */
export interface JourFige {
  date: string;
  theme: JumpThemeName;
  level: Level;
  replay: NonNullable<ReturnType<typeof thawLevel> extends infer D ? (D extends { replay: infer R } ? R : never) : never>;
  /** Nombre de pas de la rediffusion de l'auteur. */
  pas: number;
}

/**
 * Les jours figés **passés** (strictement avant `aujourdhui`) d'un dossier `levels/` (`{ date → contenu JSON }`), lus comme le jeu les lit (`thawLevel` : preuve rejouée).
 * Les générateurs d'avant le sac de thèmes sont déclarés d'abord, comme le font la page et le serveur : un jour figé garde son thème.
 */
export function joursFiges(fichiers: ReadonlyMap<string, unknown>, aujourdhui: string): JourFige[] {
  declareFrozenGenerators(Object.fromEntries([...fichiers].map(([d, raw]) => [d, (raw as { generatorVersion?: number }).generatorVersion ?? 0])));
  const out: JourFige[] = [];
  for (const [date, raw] of [...fichiers].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (date >= aujourdhui) continue; // jamais le niveau du jour ni un niveau à venir
    const day = parseDay(date);
    if (day === null) continue;
    const d = thawLevel(raw, day);
    if (typeof d === "string") continue; // illisible ou sans preuve : pas pour la vidéo
    out.push({ date: formatDay(day), theme: d.theme, level: d.level, replay: d.replay, pas: d.authorTicks });
  }
  return out;
}

/** Ce qui fait un bon passage, pas à pas (le poids de chaque événement). Les mécaniques de chaque thème comptent plus que la course simple. */
const POIDS: Partial<Record<GameEventKind, number>> = {
  saut: 2,
  sautMural: 3,
  ressort: 3,
  champignon: 4,
  tapisDebut: 4,
  glaceDebut: 4,
  glaceFrein: 1,
  bascule: 3,
  blocApparait: 2,
  blocDisparait: 2,
  pontAllume: 5,
  stalactiteTremble: 3,
  stalactiteCasse: 2,
  friableTombe: 2,
  ventDebut: 2,
  derapage: 1,
};
/** La mécanique propre à chaque thème (lot 11 et 12) : un bonus de plus, pour que chaque séquence montre ce qui fait son thème. */
const SIGNATURE: Record<JumpThemeName, readonly GameEventKind[]> = {
  foret: ["ventDebut", "champignon"],
  usine: ["tapisDebut"],
  glace: ["glaceDebut", "glaceFrein"],
  nuit: ["blocApparait", "blocDisparait"],
  neon: ["bascule"],
  desert: ["sableSort", "tourbillonEntre", "dardTir", "scorpionDard"],
};
const POIDS_SIGNATURE = 4;
/** Un danger frôlé : à moins de cette distance (tuiles) du centre du personnage. */
const FROLE_TUILES = 2.5;
/** Points par seconde passée à frôler un danger. */
const POIDS_FROLE = 25;
/** Pas de marge au début (le départ) et avant l'arrivée (le personnage s'arrête) : jamais dans un passage choisi. */
const MARGE_DEBUT = TICK_RATE;
const MARGE_FIN = TICK_RATE;

/** Pour chaque pas de la rediffusion de l'auteur : la note du pas (événements, danger frôlé) et ce qui s'y passe. */
export interface PasNote {
  note: number;
  sauts: number;
  muraux: number;
  mecaniques: number;
  frole: boolean;
  mort: boolean;
}

/** Les cellules dangereuses fixes d'un niveau (pics, lasers fixes, presses) : leurs centres, en tuiles (y vers le bas). */
function dangersFixes(level: Level): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < level.height; r++) for (let c = 0; c < level.width; c++) if (isSpikeTile(level.tiles[r * level.width + c]!)) out.push({ x: c + 0.5, y: r + 0.5 });
  for (const l of level.lasers) for (let k = 0; k < l.length; k++) out.push(l.axis === "h" ? { x: l.col + k + 0.5, y: l.row + 0.5 } : { x: l.col + 0.5, y: l.row + k + 0.5 });
  for (const p of level.presses) for (let k = 0; k < p.width; k++) for (let t = 0; t <= p.travel; t++) out.push({ x: p.col + k + 0.5, y: p.row + t + 0.5 });
  for (const b of level.laserBars) out.push({ x: (b.a.col + b.b.col) / 2 + 0.5, y: (b.a.row + b.b.row) / 2 + 0.5 });
  return out;
}

/** Rejoue la rediffusion de l'auteur d'un jour figé et note chaque pas. */
export function noterLesPas(j: Pick<JourFige, "level" | "replay" | "theme">): PasNote[] {
  const { level, replay } = j;
  const signature = SIGNATURE[j.theme];
  const fixes = dangersFixes(level);
  const T = UNITS_PER_TILE;
  let s: AttemptState = replayStartState(level, replay.start);
  let prevBits = 0;
  const out: PasNote[] = [];
  for (const run of replay.runs) {
    for (let k = 0; k < run.count; k++) {
      const prev = s;
      s = stepAttempt(prev, run.bits, level, DEFAULT_JUMP_PARAMS);
      const ev = eventsBetween(prev, s, level, DEFAULT_JUMP_PARAMS, out.length, "jeu", { bits: run.bits, prevBits });
      prevBits = run.bits;
      const cx = (s.player.x + PLAYER_WIDTH / 2) / T;
      const cy = (s.player.y + PLAYER_HEIGHT / 2) / T;
      const pres = (x: number, y: number) => Math.hypot(x - cx, y - cy) < FROLE_TUILES;
      const frole = s.status !== ATTEMPT_DEAD && (fixes.some((d) => pres(d.x, d.y)) || sawCenters(level, s).some((p) => pres(p.x / T, p.y / T)));
      let note = frole ? POIDS_FROLE / TICK_RATE : 0;
      let sauts = 0;
      let muraux = 0;
      let mecaniques = 0;
      for (const e of ev) {
        note += (POIDS[e.kind] ?? 0) + (signature.includes(e.kind) ? POIDS_SIGNATURE : 0);
        if (e.kind === "saut") sauts++;
        else if (e.kind === "sautMural") muraux++;
        else if ((POIDS[e.kind] ?? 0) >= 3 || signature.includes(e.kind)) mecaniques++;
      }
      out.push({ note, sauts, muraux, mecaniques, frole, mort: s.status === ATTEMPT_DEAD });
    }
  }
  return out;
}

/** La meilleure fenêtre de `longueur` pas d'une liste de pas notés (hors départ et arrivée, sans mort), au pas de `grain` pas ; null si la rediffusion est trop courte. */
export function meilleureFenetre(notes: readonly PasNote[], longueur: number, grain = 30): { debut: number; note: number } | null {
  const fin = notes.length - MARGE_FIN;
  if (fin - MARGE_DEBUT < longueur) return null;
  const cumul = [0];
  const morts = [0];
  for (const n of notes) {
    cumul.push(cumul[cumul.length - 1]! + n.note);
    morts.push(morts[morts.length - 1]! + (n.mort ? 1 : 0));
  }
  let best: { debut: number; note: number } | null = null;
  for (let d = MARGE_DEBUT; d + longueur <= fin; d += grain) {
    if (morts[d + longueur]! - morts[d]! > 0) continue;
    const note = cumul[d + longueur]! - cumul[d]!;
    if (!best || note > best.note) best = { debut: d, note };
  }
  return best;
}

/** Ce que montre une fenêtre, en mots (pour la note du montage). */
export function resume(notes: readonly PasNote[], debut: number, longueur: number): string {
  let sauts = 0;
  let muraux = 0;
  let mecaniques = 0;
  let frole = 0;
  for (let i = debut; i < debut + longueur; i++) {
    const n = notes[i]!;
    sauts += n.sauts;
    muraux += n.muraux;
    mecaniques += n.mecaniques;
    if (n.frole) frole++;
  }
  return `${sauts} sauts, ${muraux} sauts muraux, ${mecaniques} mécaniques, ${(frole / TICK_RATE).toFixed(1).replace(".", ",")} s près d'un danger`;
}

/** Les durées par défaut : 18 s en tout, la couverture 0,7 s ; le reste partagé entre les cinq thèmes (3,5 s, 3,5 s, 3,5 s, 3,4 s, 3,4 s). */
export const MONTAGE_PAR_DEFAUT = { couverture: { fixe: 0.7, fondu: 0.3 }, transition: 0, durees: [3.5, 3.5, 3.5, 3.4, 3.4], durees6: [2.9, 2.9, 2.9, 2.9, 2.9, 2.8] } as const;

/**
 * Le choix automatique : pour chaque thème (dans l'ordre forêt, usine, glace, nuit, néon, désert), le jour passé et la fenêtre de sa rediffusion d'auteur les plus denses.
 * Lot JC2 : un thème qui n'a encore **aucun** jour passé et figé (le Désert avant sa mise en production) n'est pas monté ; à six passages, chacun est plus court (18 s en tout dans les deux cas).
 * Déterministe : les mêmes fichiers et le même « aujourd'hui » donnent le même montage.
 */
export function choisirLesPassages(jours: readonly JourFige[]): Montage {
  const passages: Passage[] = [];
  const themes = JUMP_THEME_NAMES.filter((theme) => jours.some((j) => j.theme === theme));
  const durees: readonly number[] = themes.length > MONTAGE_PAR_DEFAUT.durees.length ? MONTAGE_PAR_DEFAUT.durees6 : MONTAGE_PAR_DEFAUT.durees;
  for (const [i, theme] of themes.entries()) {
    const duree = durees[i] ?? 3.4;
    const longueur = images(duree) * PAS_PAR_IMAGE;
    let best: { jour: JourFige; debut: number; note: number; notes: PasNote[] } | null = null;
    for (const j of jours) {
      if (j.theme !== theme) continue;
      const notes = noterLesPas(j);
      const f = meilleureFenetre(notes, longueur);
      if (f && (!best || f.note > best.note)) best = { jour: j, debut: f.debut, note: f.note, notes };
    }
    if (!best) throw new Error(`Aucun jour passé et figé avec sa preuve pour le thème « ${theme} » : impossible de choisir son passage.`);
    passages.push({ theme, jour: best.jour.date, debut: best.debut, duree, note: resume(best.notes, best.debut, longueur) });
  }
  return { couverture: { ...MONTAGE_PAR_DEFAUT.couverture }, transition: MONTAGE_PAR_DEFAUT.transition, passages };
}
