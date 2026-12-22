import type { Rng } from "@cdj/core";
import {
  FAMILLES_SPECIALES,
  FINAL_EXIGENCE,
  HORS_MECANIQUE_MAX,
  MONTEE_MORCEAUX,
  MONTEE_PAR_MORCEAU,
  MONTEE_TOTALE,
  RESPIRATION_APRES,
  CHOIX_BRANCHES,
  combine,
  convientAuTemps,
  estDeLaMecanique,
  formeTenue,
  mecaniqueTenue,
  type Forme,
  type MecaniqueDuJour,
  type MorceauForme,
} from "./dispositions";
import type { ModuleEntry, ModuleTag } from "./modules";

// Lot JM4 (version 21) — **la composition d'un niveau**. Les morceaux s'enchaînent dans n'importe quel ordre (les paliers s'alignent par leur rangée) : on **choisit** d'abord les morceaux dont le jour a
// besoin (mécanique en trois temps, forme, quotas), on complète jusqu'à la durée, puis on les **range** (montée et branches d'un bloc, respiration après un passage dur, dernier morceau marquant). Les
// jours d'avant gardent le composeur glouton de `daily.ts`. Pur : tout vient des arguments.

/** Ce qu'il faut d'une variante du catalogue pour composer. */
export interface Variante {
  id: string;
  variant: number;
  tags: readonly ModuleTag[];
  mechanic: string | null;
  family: string;
  long: boolean;
  exigence: number;
  arret: number;
  elan: number;
  height: number;
  entryRow: number;
  exitRow: number;
  hard: boolean;
}

export interface Pose<V extends Variante> {
  choice: V;
  entry: ModuleEntry;
}

/** Les règles du générateur dont la composition a besoin (elles restent définies dans `daily.ts`). */
export interface ReglesComposition<V extends Variante> {
  minTicks: number;
  maxTicks: number;
  minPieces: number;
  maxPieces: number;
  /** Exigence visée, en dixièmes de point par minute. */
  rate: number;
  peak: number;
  maxLong: number;
  maxPrecisionRun: number;
  /** Morceaux de la mécanique du thème : au moins, et part du temps (‰). `null` : thème sans mécanique. */
  signature: { min: number; shareMin: number; shareMax: number } | null;
  /** Équilibre du thème à élément : au plus `max` morceaux à élément ; un morceau d'origine sans élément ; au moins un élément si `voulu`. */
  equilibre: { estElement(v: V): boolean; estOrigine(v: V): boolean; max: number; voulu: boolean } | null;
  /** Le niveau ainsi rangé est-il acceptable (hauteur, exigence et tension estimées, respiration au milieu) ? */
  refus(picks: readonly Pose<V>[]): string | null;
  /** La découverte de cette mécanique peut-elle être ce morceau (un morceau simple qui l'enseigne) ? */
  enseigne(famille: MecaniqueDuJour, v: V, choisis: readonly V[]): boolean;
  /** Ce morceau (hors mécanique du jour) peut-il être choisi après ceux-là sans enseigner une capacité par un morceau difficile ? */
  capacite(v: V, choisis: readonly V[]): boolean;
  /** Met en tête de chaque capacité son morceau de découverte (change `ordre` sur place). */
  apprendre(ordre: V[]): void;
  /** Les tiers d'exigence estimés. */
  tiers(picks: readonly Pose<V>[]): readonly [number, number, number];
}

const RANGEMENTS = 60;

const has = (v: Variante, t: ModuleTag) => v.tags.includes(t);
const montee = (v: Variante) => v.entryRow - v.exitRow;
const ticks = (v: Variante, k: number) => (k === 0 ? v.arret : v.elan);

export function composer<V extends Variante>(rng: Rng, pool: readonly (readonly V[])[], famille: MecaniqueDuJour | null, formes: readonly Forme[], R: ReglesComposition<V>): Pose<V>[] | string {
  const choisis: V[] = [];
  const pris = new Set<string>();
  const familles = new Set<string>();
  const duree = () => choisis.reduce((n, v) => n + v.elan, 0);
  const somme = () => choisis.reduce((n, v) => n + v.exigence, 0);
  /** Les trois morceaux de la mécanique, dans l'ordre du niveau : découverte, maîtrise, retournement. */
  const temps: V[] = [];
  const estMien = (v: V) => famille !== null && estDeLaMecanique(famille, v.tags, v.mechanic);
  const estHors = (v: V) => !estMien(v) && FAMILLES_SPECIALES.some((f) => f !== famille && estDeLaMecanique(f, v.tags));

  const permis = (v: V, mien: boolean): boolean => {
    if (pris.has(v.id) || familles.has(v.family)) return false;
    if (choisis.length >= R.maxPieces || duree() + v.elan > R.maxTicks) return false;
    if (v.long && choisis.filter((c) => c.long).length >= R.maxLong) return false;
    if (has(v, "respiration") && choisis.some((c) => has(c, "respiration"))) return false;
    // La mécanique du jour : trois morceaux, pas un de plus ; des autres familles à part, un seul.
    if (!mien && estMien(v)) return false;
    if (!(mien && (famille === "gravite" || famille === "mural")) && !R.capacite(v, choisis)) return false;
    if (estHors(v) && choisis.filter(estHors).length >= HORS_MECANIQUE_MAX) return false;
    if (R.equilibre && R.equilibre.estElement(v) && choisis.filter((c) => R.equilibre!.estElement(c)).length >= R.equilibre.max) return false;
    if (v.mechanic !== null && R.signature) {
      const t = choisis.filter((c) => c.mechanic !== null).reduce((n, c) => n + c.elan, 0) + v.elan;
      if (t * 1000 > R.signature.shareMax * R.maxTicks) return false;
    }
    return true;
  };

  /** Ajoute un morceau qui passe `filtre`, de préférence proche de l'exigence visée ; faux s'il n'y en a pas. */
  const ajouter = (filtre: (v: V) => boolean, mien = false, visee?: number): boolean => {
    const reste = Math.max(1, Math.round((R.minTicks - duree()) / 340));
    const cible = visee ?? Math.max(1, Math.min(5, (R.rate * ((R.minTicks + R.maxTicks) / 2) / 72_000 - somme()) / reste));
    const cands: { v: V[]; poids: number }[] = [];
    for (const list of pool) {
      const ok = list.filter((v) => filtre(v) && permis(v, mien));
      if (ok.length === 0) continue;
      let ecart = Infinity;
      let best: V[] = [];
      for (const v of ok) {
        const g = Math.abs(v.exigence - cible);
        if (g < ecart - 0.001) {
          ecart = g;
          best = [v];
        } else if (g <= ecart + 0.001) best.push(v);
      }
      cands.push({ v: best, poids: ecart <= 0.5 ? 8 : ecart <= 1 ? 5 : ecart <= 2 ? 2 : 1 });
    }
    if (cands.length === 0) return false;
    let r = rng.int(cands.reduce((n, c) => n + c.poids, 0));
    let c = cands[0]!;
    for (const x of cands) {
      if (r < x.poids) {
        c = x;
        break;
      }
      r -= x.poids;
    }
    const v = c.v.length === 1 ? c.v[0]! : rng.pick(c.v);
    choisis.push(v);
    pris.add(v.id);
    familles.add(v.family);
    return true;
  };

  // 1. La mécanique du jour, en trois temps : le retournement d'abord (le plus rare), puis une découverte pas plus dure que lui, puis la maîtrise. Pour les dangers, la découverte et la maîtrise
  // sont ceux du thème quand il en a (ils comptent aussi pour le quota du thème).
  if (famille) {
    const duTheme = (v: V) => famille !== "danger" || R.signature === null || v.mechanic !== null;
    if (!ajouter((v) => estMien(v) && combine(famille, v.tags), true, 2.5)) return "mécanique : pas de retournement";
    const t = choisis[0]!.exigence;
    if (!ajouter((v) => estMien(v) && duTheme(v) && R.enseigne(famille, v, choisis) && v.exigence <= t && convientAuTemps(famille, 0, v, 0) && !v.hard, true, 1)) return "mécanique : pas de découverte";
    const d = choisis[1]!.exigence;
    if (!ajouter((v) => estMien(v) && duTheme(v) && convientAuTemps(famille, 1, v, d), true, d + 1)) return "mécanique : pas de maîtrise";
    temps.push(choisis[1]!, choisis[2]!, choisis[0]!);
  }
  // 2. Le thème : sa mécanique, son morceau d'origine, son élément.
  if (R.signature) while (choisis.filter((v) => v.mechanic !== null).length < R.signature.min) if (!ajouter((v) => v.mechanic !== null)) return "pas la mécanique du thème";
  const E = R.equilibre;
  if (E && !choisis.some((v) => E.estOrigine(v)) && !ajouter((v) => E.estOrigine(v))) return "pas de morceau d'origine";
  if (E && E.voulu && !choisis.some((v) => E.estElement(v)) && !ajouter((v) => E.estElement(v))) return "pas d'élément du thème";
  // 3. La forme.
  if (formes.includes("montee")) {
    for (;;) {
      const m = choisis.filter((v) => montee(v) >= MONTEE_PAR_MORCEAU);
      if (m.length >= MONTEE_MORCEAUX && m.reduce((n, v) => n + montee(v), 0) >= MONTEE_TOTALE) break;
      if (!ajouter((v) => montee(v) >= (m.length >= 1 ? 6 : MONTEE_PAR_MORCEAU))) return "montée : pas assez de morceaux qui grimpent";
    }
  }
  if (formes.includes("choix")) {
    while (choisis.filter((v) => v.hard).length < CHOIX_BRANCHES) if (!ajouter((v) => v.hard, false, 4)) return "choix : pas de portion dure";
  }
  // Un passage dur avant la respiration, un autre pour finir.
  const durs = (formes.includes("respiration") ? 1 : 0) + (formes.includes("final") ? 1 : 0);
  while (choisis.filter((v) => v.exigence >= RESPIRATION_APRES).length < durs) if (!ajouter((v) => v.exigence >= Math.max(RESPIRATION_APRES, FINAL_EXIGENCE), false, 4)) return "pas de passage marquant";
  // Les autres quotas.
  if (!choisis.some((v) => has(v, "respiration")) && !ajouter((v) => has(v, "respiration"))) return "pas de respiration";
  if (!choisis.some((v) => v.exigence >= R.peak) && !ajouter((v) => v.exigence >= R.peak, false, R.peak)) return "pas de pointe";
  if (!choisis.some((v) => has(v, "mural")) && !ajouter((v) => has(v, "mural"))) return "pas de mural";
  if (!choisis.some((v) => has(v, "scie")) && !ajouter((v) => has(v, "scie"))) return "pas de scie";
  if (!choisis.some((v) => v.long) && !ajouter((v) => v.long)) return "pas d'enchaînement long";
  // 4. Jusqu'à la durée : la mécanique du thème tant qu'elle est sous sa part, et pas plus de morceaux de précision qu'on ne peut en séparer.
  const partDuTheme = () => (choisis.filter((v) => v.mechanic !== null).reduce((n, v) => n + v.elan, 0) * 1000) / Math.max(1, duree());
  while (duree() < R.minTicks || choisis.length < R.minPieces) {
    const precis = choisis.filter((v) => has(v, "precision")).length;
    const assez = precis >= R.maxPrecisionRun * (choisis.length - precis);
    const filtre = (v: V) => !has(v, "respiration") && !(assez && has(v, "precision"));
    if (R.signature && partDuTheme() < R.signature.shareMin + 30 && ajouter((v) => filtre(v) && v.mechanic !== null)) continue;
    if (!ajouter(filtre)) return "impossible de compléter la durée";
  }
  if (R.signature) {
    const t = choisis.filter((v) => v.mechanic !== null).reduce((n, v) => n + v.elan, 0);
    if (t * 1000 < R.signature.shareMin * duree() || t * 1000 > R.signature.shareMax * duree()) return "part de la mécanique du thème";
  }
  return ranger(rng, choisis, temps, famille, formes, R);
}

/** Range les morceaux choisis jusqu'à trouver un ordre qui tient toutes les règles. */
function ranger<V extends Variante>(rng: Rng, choisis: readonly V[], temps: readonly V[], famille: MecaniqueDuJour | null, formes: readonly Forme[], R: ReglesComposition<V>): Pose<V>[] | string {
  let raison = "aucun rangement";
  const alea = () => rng.int(1000) / 1000;
  for (let essai = 0; essai < RANGEMENTS; essai++) {
    const cle = new Map<V, number>();
    for (const v of choisis) cle.set(v, ((v.exigence - 1) / 4) * 0.6 + alea() * 0.6);
    const repos = choisis.find((v) => has(v, "respiration"))!;
    cle.set(repos, 0.4 + alea() * 0.25);
    // Les trois temps : au début, au milieu, vers la fin.
    temps.forEach((v, k) => cle.set(v, [0.05, 0.4, 0.75][k]! + alea() * 0.25));
    const libres = () => choisis.filter((v) => v !== repos);
    const durs = libres().filter((v) => v.exigence >= RESPIRATION_APRES);
    const fin = formes.includes("final") && durs.length > 0 ? durs[rng.int(durs.length)]! : null;
    if (formes.includes("respiration")) {
      const avant = durs.filter((v) => v !== fin);
      if (avant.length > 0) cle.set(avant[rng.int(avant.length)]!, cle.get(repos)! - 0.0001);
    }
    // La montée et les deux branches : chacune d'un bloc.
    const grouper = (membres: readonly V[], ou: number) => membres.forEach((v, i) => cle.set(v, ou + i * 0.00001));
    if (formes.includes("montee")) grouper(libres().filter((v) => v !== fin && montee(v) >= MONTEE_PAR_MORCEAU).sort((a, b) => a.exigence - b.exigence), 0.15 + alea() * 0.55);
    if (formes.includes("choix")) grouper(libres().filter((v) => v !== fin && v.hard).slice(0, CHOIX_BRANCHES), 0.45 + alea() * 0.4);
    if (fin) cle.set(fin, 10);
    const ordre = [...choisis].sort((a, b) => cle.get(a)! - cle.get(b)!);
    // Trois morceaux de précision de suite : le troisième change de place avec un morceau sans précision tiré au hasard (le rangement est rejugé ensuite).
    for (let passe = 0; passe < 3; passe++) {
      for (let i = R.maxPrecisionRun; i < ordre.length; i++) {
        if (!ordre.slice(i - R.maxPrecisionRun, i + 1).every((v) => has(v, "precision"))) continue;
        const autres = ordre.map((v, j) => (has(v, "precision") || v === repos || v === fin ? -1 : j)).filter((j) => j >= 0);
        if (autres.length === 0) break;
        const j = autres[rng.int(autres.length)]!;
        [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!];
      }
    }
    // Apprentissage : la découverte d'une capacité passe avant les autres morceaux de cette capacité ; un morceau dur ne part jamais à l'arrêt.
    R.apprendre(ordre);
    if (ordre[0]!.hard) {
      const j = ordre.findIndex((v) => !v.hard);
      if (j > 0) [ordre[0], ordre[j]] = [ordre[j]!, ordre[0]!];
    }
    if (formes.includes("respiration")) {
      // Le passage dur juste avant la respiration.
      const i = ordre.indexOf(repos);
      if (i > 0 && ordre[i - 1]!.exigence < RESPIRATION_APRES) {
        const j = ordre.findIndex((v) => v.exigence >= RESPIRATION_APRES && v !== fin && v !== repos);
        if (j >= 0) {
          const [dur] = ordre.splice(j, 1);
          ordre.splice(ordre.indexOf(repos), 0, dur!);
        }
      }
    }
    const picks: Pose<V>[] = ordre.map((choice, k) => ({ choice, entry: k === 0 ? "arret" : "elan" }));
    const p = problemes(picks, famille, formes, R);
    if (p === null) return picks;
    raison = p;
  }
  return `rangement : ${raison}`;
}

/** Les morceaux posés d'une composition, tels que les formes les jugent (durs : jamais le premier, qui n'a pas de voie lente). */
export const posesDe = (picks: readonly Pose<Variante>[]): MorceauForme[] => picks.map((q, k) => ({ tags: q.choice.tags, exigence: q.choice.exigence, montee: montee(q.choice), dure: k > 0 && q.choice.hard }));

function problemes<V extends Variante>(picks: readonly Pose<V>[], famille: MecaniqueDuJour | null, formes: readonly Forme[], R: ReglesComposition<V>): string | null {
  if (picks[0]!.choice.hard) return "le premier morceau est dur";
  let run = 0;
  for (const q of picks) {
    run = has(q.choice, "precision") ? run + 1 : 0;
    if (run > R.maxPrecisionRun) return "trop de précision d'affilée";
  }
  const t = picks.reduce((n, q, k) => n + ticks(q.choice, k), 0);
  if (t < R.minTicks - 2 * 120 || t > R.maxTicks) return "durée";
  if (famille && !mecaniqueTenue(famille, picks.map((q) => ({ tags: q.choice.tags, mechanic: q.choice.mechanic, exigence: q.choice.exigence })))) return "les trois temps ne sont pas dans l'ordre";
  const poses = posesDe(picks);
  const tiers = R.tiers(picks);
  const manque = formes.find((f) => !formeTenue(f, poses, tiers));
  if (manque) return `forme ${manque}`;
  return R.refus(picks);
}
