import registre from "./campagne-track.json" with { type: "json" };
import type { Mecanique } from "./mecaniques";
import type { Medals } from "./medals";
import type { ThemeName } from "./themes";

// Lots TCG4 et TCG11 — **la campagne** : 10 coupes de 5 circuits, tirés du générateur puis **figés** dans un registre (`campagne-track.json`), comme les jours protégés
// (`jours-track.json`) : graine, version du générateur (`g`) et de la simulation (`sim`), format (longueur), et ce qui en découle (temps du pilote, médailles, empreinte du
// texte). Fichier **léger** (premier écran de la campagne : liste, médailles, verrous) : il n'importe ni le générateur ni le pilote ; le circuit lui-même se calcule à la
// demande (`campagneCircuit.ts`, dans le fil de travail du jeu). Choix des 50 circuits : `npm run campagne:choisir -w @cdj/sim` (hors CI).

/**
 * Graines de la campagne : au-delà de tous les jours (≈ 20 000 aujourd'hui), en deçà du Salon (`SALON_SEED_BASE` = 2³⁰ + le numéro d'une session) — une graine de la
 * campagne ne retombe jamais sur un jour ni sur une session. Le générateur la traite comme le Salon (`themeOccurrence` : son numéro, sans compter les jours).
 */
// (`CAMPAGNE_SEED_BASE` est dans `salon.ts`, à côté de `SALON_SEED_BASE` : le générateur la lit sans tirer ce registre.)

/** Un circuit figé de la campagne. */
export interface CircuitCampagne {
  /** Graine du générateur (`CAMPAGNE_SEED_BASE` + n). */
  graine: number;
  /** Version du générateur et de la simulation qui l'ont fait : un générateur plus récent ne le change jamais (`campagne.test.ts`). */
  g: number;
  sim: number;
  /** Format (`FormatCircuit` du générateur) : l'échelle de longueur et la fenêtre du pilote (ms). */
  echelle: number;
  piloteMin: number;
  piloteMax: number;
  /** Temps du pilote automatique (ms) et seuils des médailles (ms), figés : l'écran de la campagne les lit sans calculer le circuit. */
  pilote: number;
  medailles: Medals;
  /** Empreinte (FNV-1a, 8 chiffres hexadécimaux) du texte du circuit : le test la recalcule. */
  empreinte: string;
  /** Lot TCG11 : la mécanique exigée à la génération (`FormatCircuit.mecanique`) ; absente sur les circuits qui n'en exigent aucune. */
  mecanique?: Mecanique;
  /** Lot TCG11 : un circuit **posé à la main** (les loopings) : son texte fait foi, le générateur n'intervient plus. */
  spec?: string;
  /** Mesures de l'outil de choix (pour le rapport et le README ; rien du jeu ne les lit). */
  mesure: { technicite: number; figures: number; difficulte: number };
}
export interface CoupeCampagne {
  theme: ThemeName;
  circuits: CircuitCampagne[];
}
export interface RegistreCampagne {
  format: 1;
  coupes: CoupeCampagne[];
}

export const REGISTRE_CAMPAGNE = registre as RegistreCampagne;
export const COUPES = 10;
export const CIRCUITS_PAR_COUPE = 5;

/** Une place dans la campagne : coupe (0 à 9) et circuit (0 à 4). */
export interface PlaceCampagne {
  coupe: number;
  circuit: number;
}

/** Le circuit figé d'une place, ou `null` hors de la campagne. */
export function circuitCampagne(p: PlaceCampagne): CircuitCampagne | null {
  return REGISTRE_CAMPAGNE.coupes[p.coupe]?.circuits[p.circuit] ?? null;
}
/** Le thème d'une coupe. */
export const themeDeCoupe = (coupe: number): ThemeName | null => REGISTRE_CAMPAGNE.coupes[coupe]?.theme ?? null;

/** Le nom affiché (provisoire) d'un circuit : « 1-1 » … « 10-5 ». */
export const nomCircuitCampagne = (p: PlaceCampagne): string => `${p.coupe + 1}-${p.circuit + 1}`;

/** L'identifiant d'un circuit de la campagne (records, rediffusions) : sa place et sa version du générateur, comme celui d'un jour. */
export const campagneTrackId = (p: PlaceCampagne, g: number): string => `campagne-${p.coupe + 1}-${p.circuit + 1}-g${g}`;

/** Lit une place écrite « 1-1 » (adresse `?campagne=1-1`), ou `null`. */
export function lirePlace(texte: string | null): PlaceCampagne | null {
  const m = /^(10|[1-9])-([1-5])$/.exec(texte ?? "");
  if (!m) return null;
  const p = { coupe: Number(m[1]) - 1, circuit: Number(m[2]) - 1 };
  return circuitCampagne(p) ? p : null;
}

/** La place suivante (le circuit d'après, ou le premier de la coupe suivante), ou `null` après le dernier. */
export function placeSuivante(p: PlaceCampagne): PlaceCampagne | null {
  if (p.circuit + 1 < CIRCUITS_PAR_COUPE) return { coupe: p.coupe, circuit: p.circuit + 1 };
  return p.coupe + 1 < COUPES ? { coupe: p.coupe + 1, circuit: 0 } : null;
}

/** Empreinte FNV-1a d'un texte (8 chiffres hexadécimaux). */
export function empreinteTexte(texte: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
