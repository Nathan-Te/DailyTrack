import type { Palier } from "./modules";

/** Ce que l'outil `npm run tutoriel:jump` écrit dans `tutorielDonnees.ts` (lot JCG4) : le niveau du tutoriel et ce qu'il faut pour y poser les consignes. */
export interface TutorielDonnees {
  /** Le niveau (grille et bloc annexe), à une seule horloge, à la version courante. */
  ascii: string;
  /** La preuve : la rediffusion qui le finit sans une mort (`encodeReplay`), et son temps (pas). */
  preuve: string;
  auteurTicks: number;
  /** Le départ (`S`) et l'arrivée (`F`) : colonne et rangée de leur tuile. */
  depart: { col: number; row: number };
  arrivee: { col: number; row: number };
  /** Les morceaux posés, dans l'ordre : leurs colonnes (bornes comprises, c'est leur section) et les rangées de leurs sols d'entrée et de sortie. */
  pieces: { id: string; variant: number; col0: number; col1: number; entryRow: number; exitRow: number }[];
  /** Les paliers (départ, raccords, arrivée) : un point de passage (`C`) est au début de chaque raccord. */
  paliers: Palier[];
  /** Les voies lentes (la portion dure) : le morceau contourné, la première colonne de la zone, le sol de la piste et celui de la galerie. */
  voiesLentes: { piece: number; zone: number; entryRow: number; galleryRow: number }[];
}
