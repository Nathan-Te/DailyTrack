import { campagneTrackId, circuitCampagne, themeDeCoupe, type CircuitCampagne, type PlaceCampagne } from "./campagne";
import { circuitPose } from "./campagnePose";
import { generateCircuit, type FormatCircuit, type GeneratedCircuit } from "./generator";
import { themeByName, type PaletteName, type ThemeName } from "./themes";

// Lot TCG4 — le circuit d'une place de la campagne, refait depuis le registre figé (`campagne-track.json`) : sa graine, sa version du générateur et son format. Fichier
// **lourd** (le générateur, le pilote) : le jeu ne l'atteint que par son fil de travail (`circuitCalc.ts`), comme le Salon (`salonCircuit.ts`).

export interface CampagneCircuit extends GeneratedCircuit {
  place: PlaceCampagne;
  id: string;
  theme: ThemeName;
  palette: PaletteName;
  /** L'entrée du registre (seuils des médailles figés, temps du pilote). */
  entree: CircuitCampagne;
}

/** Le format d'une entrée du registre. */
export const formatDe = (e: CircuitCampagne): FormatCircuit => ({ echelle: e.echelle, piloteMin: e.piloteMin, piloteMax: e.piloteMax, ...(e.mecanique ? { mecanique: e.mecanique } : {}) });

/** Le circuit d'une place, tel que le registre l'a figé ; `null` hors de la campagne (ou si le générateur n'en trouve plus : le test du registre l'interdit). */
export function campagneCircuit(place: PlaceCampagne): CampagneCircuit | null {
  const entree = circuitCampagne(place);
  const nom = themeDeCoupe(place.coupe);
  const theme = nom ? themeByName(nom) : null;
  if (!entree || !theme) return null;
  const id = campagneTrackId(place, entree.g);
  const found = entree.spec ? circuitPose(id, entree.spec, entree.medailles) : generateCircuit(entree.graine, theme, 0, id, entree.g, formatDe(entree));
  if (!found) return null;
  // Les seuils figés font foi (règle des jours figés : un calcul qui changerait ne change jamais un circuit déjà servi).
  return { ...found, medals: { ...entree.medailles }, place, id, theme: theme.name, palette: theme.palette, entree };
}
