import { NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, indiceCampagne, parsePlace, placeDeIndice, placeId, placeSuivante, type PlaceCampagne } from "@cdj/jump-sim/src/campagne";
import type { JumpMedal, JumpMedals } from "@cdj/jump-sim";
import { storageKey } from "../storage";
/** Ce que la progression demande au stockage : lire et écrire une clé (le `Storage` du navigateur, ou rien). */
export type StockageCampagne = Pick<Storage, "getItem" | "setItem">;

// Lot JCG6 — la campagne de Daily Jump, **logique seule** (testée sous Node) : la progression gardée sur l'appareil, le déblocage, les médailles, et les fantômes des médailles
// (lesquels sont montrés, lequel vient d'être dépassé). Rien ici ne touche la simulation du joueur, ni le serveur : la campagne ne compte ni dans la journée, ni dans le cumul,
// ni dans la série, et rien n'en est envoyé.
//
//   - **Déblocage** : finir un niveau ouvre le suivant, finir un monde ouvre le monde suivant (le suivant du huitième niveau est le premier du monde d'après : une seule règle).
//     Les médailles sont le défi, **jamais la clé**. `?debug&ouverte` ouvre tout (essai).
//   - **Mémorisé** sous `jump:campagne` (une donnée de jeu : le « Nouveau départ » l'efface, comme les records du jour). **Pas** dans `DayMemory` : il balaie ce qui n'est pas du jour.
//   - Les médailles de la campagne (Diamant < Or < Argent < Bronze, en temps) sont les temps des quatre fantômes ; `JumpMedals` en est la forme.

export { NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, indiceCampagne, parsePlace, placeDeIndice, placeId, placeSuivante, type PlaceCampagne };

/** L'ordre des quatre médailles, de la plus belle à la plus modeste (aussi celui des fantômes). */
export const ORDRE_MEDAILLES = ["author", "gold", "silver", "bronze"] as const satisfies readonly (keyof JumpMedals)[];
export type CleMedaille = (typeof ORDRE_MEDAILLES)[number];

/** Ce qui est gardé d'un niveau fini : son meilleur temps (pas), ses morts à cet essai, et la médaille qu'il vaut. */
export interface RecordNiveau {
  /** Meilleur temps, en pas de simulation. */
  t: number;
  /** Morts de cet essai. */
  d: number;
  /** La médaille, de 0 (Diamant) à 3 (Bronze), ou 4 : aucune (fini, sans médaille). */
  m: number;
}

export interface Progression {
  /** Les niveaux finis, par place (`"2-4"`). */
  niveaux: Record<string, RecordNiveau>;
  /** Les fantômes des médailles sont montrés (oui par défaut) : le réglage du bouton fantôme de la partie. */
  fantomes: boolean;
}

export const PROGRESSION_VERSION = 1;
export const CLE_CAMPAGNE = "campagne";
export const progressionVide = (): Progression => ({ niveaux: {}, fantomes: true });

const entier = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9;

/** Lit l'enregistrement (texte JSON ou rien) : tout champ illisible est ignoré, jamais une exception. */
export function lireProgression(brut: string | null | undefined): Progression {
  const p = progressionVide();
  if (!brut) return p;
  try {
    const o = JSON.parse(brut) as { v?: unknown; n?: unknown; f?: unknown };
    if (!o || typeof o !== "object" || o.v !== PROGRESSION_VERSION) return p;
    if (typeof o.f === "boolean") p.fantomes = o.f;
    if (o.n && typeof o.n === "object") {
      for (const [id, r] of Object.entries(o.n as Record<string, Partial<RecordNiveau>>)) {
        if (!parsePlace(id) || !r || !entier(r.t) || r.t < 1 || !entier(r.d) || !entier(r.m) || r.m > 4) continue;
        p.niveaux[id] = { t: r.t, d: r.d, m: r.m };
      }
    }
  } catch {
    /* illisible : on repart de zéro */
  }
  return p;
}

export const ecrireProgression = (p: Progression): string => JSON.stringify({ v: PROGRESSION_VERSION, n: p.niveaux, f: p.fantomes });

export function chargerProgression(store: StockageCampagne | null): Progression {
  try {
    return lireProgression(store?.getItem(storageKey(CLE_CAMPAGNE)));
  } catch {
    return progressionVide();
  }
}

export function garderProgression(store: StockageCampagne | null, p: Progression): void {
  try {
    store?.setItem(storageKey(CLE_CAMPAGNE), ecrireProgression(p));
  } catch {
    /* pas de stockage : la campagne se joue, sans mémoire */
  }
}

/** La médaille d'un temps (0 Diamant … 3 Bronze, 4 aucune) : les seuils sont des temps, le plus petit est le meilleur ; un temps égal au seuil l'obtient. */
export function indiceMedaille(ticks: number, m: JumpMedals): number {
  return ticks <= m.author ? 0 : ticks <= m.gold ? 1 : ticks <= m.silver ? 2 : ticks <= m.bronze ? 3 : 4;
}
export const medailleDeIndice = (i: number): JumpMedal | null => (i === 0 ? "author" : i === 1 ? "gold" : i === 2 ? "silver" : i === 3 ? "bronze" : null) as JumpMedal | null;

/** Une place est ouverte : la première, ou celle dont la précédente est finie (le monde suivant s'ouvre avec le huitième niveau). `tout` : l'essai `?debug&ouverte`. */
export function placeOuverte(p: Progression, place: PlaceCampagne, tout = false): boolean {
  const i = indiceCampagne(place);
  return tout || i === 0 || p.niveaux[placeId(placeDeIndice(i - 1))] !== undefined;
}

/** Un monde est ouvert quand son premier niveau l'est. */
export const mondeOuvert = (p: Progression, monde: number, tout = false): boolean => placeOuverte(p, { monde, niveau: 0 }, tout);

/** Le nombre de niveaux finis d'un monde (le compte du monde, « 3/8 »). */
export function finisDuMonde(p: Progression, monde: number): number {
  let n = 0;
  for (let k = 0; k < NIVEAUX_PAR_MONDE; k++) if (p.niveaux[placeId({ monde, niveau: k })]) n++;
  return n;
}

/** Les médailles gagnées en tout (Diamant, Or, Argent, Bronze), pour le total de l'en-tête. */
export function totalMedailles(p: Progression): [number, number, number, number] {
  const t: [number, number, number, number] = [0, 0, 0, 0];
  for (const r of Object.values(p.niveaux)) if (r.m < 4) t[r.m]!++;
  return t;
}

/** Le niveau à proposer à l'ouverture : le premier non fini (le « courant », où le personnage se tient) ; tout fini : le dernier. */
export function niveauCourant(p: Progression): PlaceCampagne {
  for (let i = 0; i < NIVEAUX_CAMPAGNE; i++) if (!p.niveaux[placeId(placeDeIndice(i))]) return placeDeIndice(i);
  return placeDeIndice(NIVEAUX_CAMPAGNE - 1);
}

/** L'état d'une case du chemin : fini (avec sa médaille), courant, ouvert, ou verrouillé. */
export type EtatCase = "fini" | "courant" | "ouvert" | "verrouille";
export function etatCase(p: Progression, place: PlaceCampagne, tout = false): EtatCase {
  if (p.niveaux[placeId(place)]) return "fini";
  if (!placeOuverte(p, place, tout)) return "verrouille";
  const c = niveauCourant(p);
  return c.monde === place.monde && c.niveau === place.niveau ? "courant" : "ouvert";
}

export interface ResultatEssai {
  /** Le record de ce niveau change (premier temps, ou meilleur). */
  record: boolean;
  /** Le record d'avant (pas), ou `null` à la première arrivée. */
  avant: number | null;
  /** La médaille de l'essai (0 à 4) et celle du niveau après lui (jamais pire qu'avant). */
  medaille: number;
  meilleure: number;
  /** Une médaille de plus que ce que tu avais. */
  nouvelleMedaille: boolean;
}

/** Garde une arrivée : le meilleur temps reste (un temps égal n'est pas un record) ; la progression est modifiée en place. */
export function noterArrivee(p: Progression, place: PlaceCampagne, ticks: number, morts: number, medals: JumpMedals): ResultatEssai {
  const id = placeId(place);
  const ancien = p.niveaux[id];
  const medaille = indiceMedaille(ticks, medals);
  const record = !ancien || ticks < ancien.t;
  const meilleure = ancien ? Math.min(ancien.m, medaille) : medaille;
  if (record) p.niveaux[id] = { t: ticks, d: morts, m: meilleure };
  else if (ancien && meilleure !== ancien.m) p.niveaux[id] = { ...ancien, m: meilleure };
  return { record, avant: ancien?.t ?? null, medaille, meilleure, nouvelleMedaille: !ancien ? medaille < 4 : meilleure < ancien.m };
}

// ——— Les fantômes des médailles ———

/** Un fantôme montré : sa médaille, son nom, son temps final (pas). */
export interface CibleFantome {
  medaille: CleMedaille;
  ticks: number;
}

/**
 * Les fantômes qui courent avec le joueur : tous ceux **que sa médaille actuelle ne dépasse pas déjà** — le fantôme d'une médaille gagnée s'efface (il ne reste que les cibles
 * à battre). Une médaille est gagnée quand le meilleur temps du niveau la vaut : `meilleure` (0 Diamant … 3 Bronze, 4 aucune) ; le fantôme de la médaille `k` reste tant que `k < meilleure`.
 * Le Bronze d'un joueur sans médaille court donc avec les quatre ; un niveau en Diamant n'en a aucun.
 */
export function fantomesMontres(meilleure: number | null): CleMedaille[] {
  const m = meilleure ?? 4;
  return ORDRE_MEDAILLES.filter((_, k) => k < m);
}

/**
 * Les points de passage d'un fantôme (le chrono, en pas, à chaque point franchi, puis l'arrivée en dernier) : de quoi savoir, **sans le rejouer**, si le joueur le dépasse. Voir
 * `checkpointTimes` (`ghost.ts`) pour leur calcul.
 */
export type Reperes = (number | undefined)[];

/**
 * Le joueur franchit le point `index` au chrono `temps` : quels fantômes (parmi `reperes`, par clé, ceux pas encore dépassés) sont-ils dépassés ? Dépasser, c'est franchir un point
 * **strictement avant** lui (à égalité, personne ne dépasse). L'arrivée est le repère d'indice `reperes.length - 1` (voir `repereArrivee`).
 */
export function depasses(reperes: Partial<Record<CleMedaille, Reperes>>, dejaDepasses: ReadonlySet<CleMedaille>, index: number, temps: number): CleMedaille[] {
  const out: CleMedaille[] = [];
  for (const cle of ORDRE_MEDAILLES) {
    const r = reperes[cle];
    if (!r || dejaDepasses.has(cle)) continue;
    const ref = r[index];
    if (ref !== undefined && temps < ref) out.push(cle);
  }
  return out;
}

/** Les repères d'un fantôme : ceux de ses points de passage, puis son temps d'arrivée. */
export const avecArrivee = (points: Reperes, ticks: number): Reperes => [...points, ticks];
