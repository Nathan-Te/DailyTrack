import type { Medal } from "./medals";
import type { PlaceCampagne } from "./campagne";

// Lot TCG4b — **les fantômes des médailles de la campagne** : pour chaque circuit, quatre vraies courses de la simulation (les rediffusions encodées, `encodeReplay`) dont les
// temps sont les seuils des médailles figés dans le registre (`campagne-track.json`). Cherchées hors ligne (`npm run campagne:fantomes -w @cdj/sim`, scripts/fantomesCampagne.ts),
// figées comme les circuits : un changement du générateur ou du pilote ne change jamais un fantôme (`test/campagne-*.test.ts` les rejoue).
//
// **Un fichier par coupe** (`campagne-fantomes/coupe-<n>.json`, 53 à 101 ko, 12 à 23 ko compressés), **chargé à la demande** (`import()`) quand la campagne s'ouvre, jamais au premier chargement :
// les 160 rediffusions pèsent 0,65 Mo (0,14 Mo compressées), et on ne court que les circuits d'une coupe à la fois. Fichier léger : il n'importe rien du générateur ni du pilote, et ce module
// n'est pas réexporté par `index.ts` (le jeu l'importe par son chemin).

export interface FantomesCircuit {
  /** Les quatre rediffusions encodées (`encodeReplay`), une par médaille. */
  replays: Record<Medal, string>;
  /** Les réglages du pilote de chaque course (adhérence, anticipation, coupe, paroi) : pour le rapport, le jeu ne les lit pas. */
  reglages: Record<Medal, string>;
}
export interface FantomesCoupe {
  format: 1;
  circuits: FantomesCircuit[];
}

const COUPES_FANTOMES: readonly (() => Promise<{ default: unknown }>)[] = [
  () => import("./campagne-fantomes/coupe-1.json"),
  () => import("./campagne-fantomes/coupe-2.json"),
  () => import("./campagne-fantomes/coupe-3.json"),
  () => import("./campagne-fantomes/coupe-4.json"),
  () => import("./campagne-fantomes/coupe-5.json"),
  () => import("./campagne-fantomes/coupe-6.json"),
  () => import("./campagne-fantomes/coupe-7.json"),
  () => import("./campagne-fantomes/coupe-8.json"),
  () => import("./campagne-fantomes/coupe-9.json"),
  () => import("./campagne-fantomes/coupe-10.json"),
];

/** Les fantômes d'une coupe (0 à 9), chargés à la demande ; `null` hors de la campagne. */
export async function fantomesDeCoupe(coupe: number): Promise<FantomesCoupe | null> {
  const charger = COUPES_FANTOMES[coupe];
  return charger ? ((await charger()).default as FantomesCoupe) : null;
}

/** Les fantômes d'un circuit, ou `null`. */
export async function fantomesDuCircuit(p: PlaceCampagne): Promise<FantomesCircuit | null> {
  return (await fantomesDeCoupe(p.coupe))?.circuits[p.circuit] ?? null;
}
