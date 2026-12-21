import type { CarInput, CarParams } from "./car";
import type { RaceState } from "./race";
import type { Ruban, VoitureRuban } from "./ruban";
import type { Track } from "./track";

// Lot TM4 — **la prise des murs sur la course** (léger : `race.ts` l'importe, donc le premier chargement aussi). La course d'un circuit sans mur n'y touche pas : `createMurs` rend `null` sans
// lire le moteur. Le moteur lui-même (le modèle du ruban, ≈ 10 Ko) est `murs.ts`, chargé à la demande : un circuit qui a des murs l'installe (`installerMurs()`) avant de créer sa course,
// la fonction renvoie sinon une erreur qui le dit. Un type seulement est importé ici : aucun import de valeur vers le ruban.

/** Ce que la course sait de la voiture sur un mur. */
export interface MursCourse {
  /** Le ruban de chaque section de `track.murs`. */
  readonly rubans: readonly Ruban[];
  /** La section où roule la voiture (indice de `track.murs`), −1 quand elle roule sur le champ de hauteurs. */
  section: number;
  /** L'état de la voiture sur le ruban, valable quand `section ≥ 0`. */
  readonly car: VoitureRuban;
  /** Un pas sur le ruban si la voiture y roule : vrai (la voiture de la course est mise à jour), faux sinon. */
  pas(race: RaceState, input: CarInput): boolean;
  /** Après un pas ordinaire : la voiture, passée de (`px`, `pz`) à sa position, entre-t-elle dans un mur ? */
  entree(race: RaceState, px: number, pz: number): void;
  /** Le volant du pilote automatique (−1 à 1, positif : à droite) quand la voiture roule sur le ruban ; `null` sinon (au sol sur la route, ou en vol). */
  volant(params: Readonly<CarParams>): number | null;
  /** Une reprise : la voiture revient sur le champ de hauteurs. */
  reprise(): void;
}

type Moteur = (track: Track) => MursCourse;
let moteur: Moteur | null = null;

/** Branche le moteur des murs (appelé par `installerMurs`, `murs.ts`). */
export function installerMoteurMurs(m: Moteur): void {
  moteur = m;
}

/** Vrai si le circuit a des murs. */
export const aDesMurs = (track: Track): boolean => track.murs !== undefined;

/** Les murs de la course d'un circuit : `null` sans mur ; une erreur si le circuit en a et que le moteur n'est pas installé (le jeu le charge à la demande : `await import("…/murs")`). */
export function createMurs(track: Track): MursCourse | null {
  if (!track.murs) return null;
  if (!moteur) throw new Error(`Le circuit « ${track.id} » a des murs : installer le moteur d'abord (installerMurs, murs.ts)`);
  return moteur(track);
}
