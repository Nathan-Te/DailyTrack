import { buildFigure, type Figure } from "./figures";
import { trackJumps } from "./jump";
import { classerTransitions, combinaison, classerSauts, sautDansLAxe, type SautClasse } from "./sautsClasse";
import { isCurve, isWide, parseTrack, type Track, type WidthLetter } from "./track";

// Lot 57b (générateur v23) : ce qu'une figure fait du point de vue de la grammaire des sauts — combien de ses sauts sont « ligne droite → tremplin → réception dans l'axe », quelles
// combinaisons elle pose, combien de gestes elle demande (la technicité, que le budget d'un circuit additionne). Tout est lu sur la figure posée seule dans un cadre d'essai (cinq
// droites avant, deux après), sur ses variantes : un rangement de la figure seule, pas celui d'un circuit précis (le circuit fini est vérifié, `fauteSauts`, generator.ts). Pur, mis en cache.

/** Le circuit d'essai d'une figure (même cadre que `createFigureTrack`, mais à la largeur et au sens donnés), ou `null` si la variante est impossible. */
function cadre(f: Figure, left: boolean, width: WidthLetter, variant: number) {
  const body = buildFigure(f, left, width, variant);
  if (!body) return null;
  return parseTrack(`technicite-${f.name}`, [`S/${width}@start`, "S", "S", "S", "S", "S", ...(body[0] === "S" ? body.slice(1) : body), "S", "S@finish"].join(" "));
}

const classes = new Map<string, SautClasse[][]>();
/**
 * Les sauts de la figure, rangés par parties, pour chaque variante qui se construit (route normale, premier virage à gauche — le miroir et la largeur ne changent pas le rangement ;
 * route large puis étroite si la normale est impossible) ; aucun pour une figure sans saut (`jump` faux).
 */
export function sautsDeLaFigure(f: Figure): SautClasse[][] {
  let out = classes.get(f.name);
  if (!out) {
    out = [];
    if (f.jump)
      for (let v = 0; v < f.variants; v++) {
        const t = cadre(f, true, "n", v) ?? cadre(f, true, "l", v) ?? cadre(f, true, "e", v);
        if (t) out.push(classerSauts(t));
      }
    classes.set(f.name, out);
  }
  return out;
}

/** Le plus de sauts « droite → tremplin → axe » que la figure peut poser (au pire de ses variantes) et le moins (au mieux : une variante qui n'en pose aucun suffit). */
export function sautsDansLAxe(f: Figure): { min: number; max: number } {
  const n = sautsDeLaFigure(f).map((l) => l.filter(sautDansLAxe).length);
  return n.length ? { min: Math.min(...n), max: Math.max(...n) } : { min: 0, max: 0 };
}

/** Les gestes qu'un saut demande en plus du tremplin droit : approche, appel, vol, réception, sortie (sans compter une réception « plus basse », qui ne demande que de la vitesse). */
export const gestesDuSaut = (s: SautClasse): number =>
  (s.approche !== "droite" ? 1 : 0) + (s.appel !== "plat" ? 1 : 0) + (s.vol !== "axe" ? 1 : 0) + s.reception.filter((r) => r !== "axe" && r !== "basse").length + (s.sortie !== "droite" ? 1 : 0);

/** La technicité d'une figure : celle qu'elle déclare (la grammaire), sinon la somme des gestes de ses sauts (le pire de ses variantes). */
export function technicite(f: Figure): number {
  if (f.technicite !== undefined) return f.technicite;
  return Math.max(0, ...sautsDeLaFigure(f).map((l) => l.reduce((n, s) => n + gestesDuSaut(s), 0)));
}

/** Les combinaisons de la figure sur sa première variante, route normale, premier virage à gauche : sert à refuser deux sauts de même combinaison avant de poser quoi que ce soit. */
export function combinaisonsDeBase(f: Figure): string[] {
  const t = cadre(f, true, "n", 0) ?? cadre(f, true, "l", 0) ?? cadre(f, true, "e", 0);
  return t ? classerSauts(t).map(combinaison) : [];
}

// --- Lot TC1 (générateur v24) : les sauts longs et la technicité d'un circuit -------------------------------------------------------------------------------------------------

/**
 * Lot TC1 : vitesse plancher (m/s) au-delà de laquelle un saut « se prend à fond pour aller loin » : la pointe du plat est de 48 m/s ; un petit saut (un vide, réception un niveau
 * plus bas) demande 33 m/s, un vide à niveau après une plaque 40, les sauts longs 52 à 58.
 */
export const SAUT_LONG_VITESSE = 45;

/**
 * Lot TC1 : les sauts longs d'un circuit — un saut qui se prend à pleine vitesse pour aller loin : deux cellules de vide ou plus, une fenêtre qui commence au-delà de
 * `SAUT_LONG_VITESSE`, ou une plaque ou un super turbo dans les cinq blocs d'avant l'appel (`classerSauts` : vitesse « boost »). Rend l'indice du bloc d'appel de chacun.
 */
export function sautsLongs(track: Track): number[] {
  const boost = new Set(classerSauts(track).filter((s) => s.vitesse === "boost").map((s) => s.appelBloc));
  return trackJumps(track)
    .filter((j) => j.gapCells >= 2 || j.minSpeed >= SAUT_LONG_VITESSE || boost.has(j.kick))
    .map((j) => j.kick);
}

/** Lot TC1 : les sauts longs d'une suite de blocs (un circuit en cours de pose ou fini, avec ou sans ses repères). */
export function sautsLongsDesBlocs(tokens: readonly string[]): number[] {
  if (!tokens.some((t) => /^G/.test(t))) return [];
  // Comme `fauteSauts` (generator.ts) : un repère de départ, et l'arrivée sur la dernière droite (ajouter une droite pourrait retomber sur une cellule prise).
  const t = tokens.map((x) => x.replace(/@(start|finish)$/, ""));
  while (t.length > 1 && !/^S(\/[^@]*)?(@[a-z]+)?$/.test(t[t.length - 1]!)) t.pop();
  t[0] = `${t[0]!}@start`;
  t[t.length - 1] = `${t[t.length - 1]!.split("@")[0]!}@finish`;
  return sautsLongs(parseTrack("longs", t.join(" ")));
}

const longs = new Map<string, { min: number; max: number }>();
/** Lot TC1 : le moins et le plus de sauts longs que la figure pose, sur ses variantes (même cadre d'essai que les sauts dans l'axe). */
export function sautsLongsDeLaFigure(f: Figure): { min: number; max: number } {
  let out = longs.get(f.name);
  if (!out) {
    const n: number[] = [];
    if (f.jump)
      for (let v = 0; v < f.variants; v++) {
        const t = cadre(f, true, "n", v) ?? cadre(f, true, "l", v) ?? cadre(f, true, "e", v);
        if (t) n.push(sautsLongs(t).length);
      }
    out = n.length ? { min: Math.min(...n), max: Math.max(...n) } : { min: 0, max: 0 };
    longs.set(f.name, out);
  }
  return out;
}

/**
 * Lot TC1 — **la technicité d'un circuit** (une mesure, pas une règle du générateur) : le nombre de gestes que son tracé demande au-delà de « tout droit, à fond ». Comptent :
 * chaque virage serré ; chaque virage qui suit un autre virage à au plus un bloc droit d'écart (un enchaînement) ; chaque raccord qui rétrécit la route, change le revêtement,
 * fait monter ou descendre un virage ou change le dévers (`classerTransitions`, sautsClasse.ts) ; les gestes de chaque saut (`gestesDuSaut`). Mesurée par
 * `npm run measure:generator` (section « Lot TC1 »), avant et après la v24.
 */
export function techniciteCircuit(track: Track): number {
  const b = track.blocks;
  let n = 0;
  let depuis = Infinity; // blocs droits depuis le dernier virage
  for (const x of b) {
    if (isCurve(x.kind)) {
      if (!isWide(x.kind)) n++;
      if (depuis <= 1) n++;
      depuis = 0;
    } else depuis++;
  }
  for (const t of classerTransitions(track)) {
    if (t.kind === "largeur") n += b[t.bloc]!.w1 < b[t.bloc]!.w0 ? 1 : 0;
    else if (t.kind === "surface" || t.kind === "virage-pente" || t.kind === "devers") n++;
  }
  for (const s of classerSauts(track)) n += gestesDuSaut(s);
  return n;
}
