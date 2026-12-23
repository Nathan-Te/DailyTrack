import { ReplayPlayer, circuitPose, createRace, dailyCircuit, generateCircuit, stepRace, themeByName, type Mecanique, type Medals, type PaletteName, type ThemeName, type Track, type Replay } from "@cdj/sim";

// Le calcul d'un circuit du jour (générateur, figures, pilote de validation) : lot 36. Il ne tourne jamais dans le paquet du premier chargement : le fil de
// travail des circuits (`circuitWorker.ts`) l'appelle, et `circuitEngine.ts` ne le charge (`import()`) que si le navigateur n'a pas de fil de travail. Le même
// `dailyCircuit` que le serveur et la page de vérification : aucun écart possible. Ce qui en sort est du texte et des nombres (`CircuitData`) : le jeu en refait le
// circuit (`parseTrack`) sans le générateur.

/** Un circuit du jour tel qu'il voyage entre le fil de travail et le jeu. */
export interface CircuitData {
  day: number;
  /** « AAAA-MM-JJ ». */
  date: string;
  number: number;
  attempt: number;
  variant: number;
  /** Identifiant du circuit (`jour-AAAA-MM-JJ-g<G>[-v<N>][-<thème>]`) ; « essai » pour le circuit de secours. */
  id: string;
  spec: string;
  palette: PaletteName;
  theme: ThemeName;
  forcedTheme: boolean;
  /** Vrai si aucune tentative n'a abouti : le circuit d'essai a servi de secours (ne doit jamais arriver). */
  fallback: boolean;
  authorMs: number;
  medals: Medals;
  /** Noms des figures du circuit, dans l'ordre (lot 20). */
  figures: string[];
}

export function computeDaily(day: number, theme: ThemeName | null, variant: number): CircuitData {
  // Lot R9 : `authorReplay` (la rediffusion du pilote, que le serveur seul garde pour refuser les copies) ne voyage jamais vers la page.
  const { track, figures, authorReplay: _authorReplay, ...c } = dailyCircuit(day, variant, theme);
  return { ...c, id: track.id, figures: figures.map((f) => f.name) };
}

/**
 * Lot TCG4 — un circuit de la campagne, tel que le jeu le demande au fil de travail : la recette figée du registre (graine, version du générateur, format, thème), lue par le
 * module de la campagne (le registre n'entre jamais dans ce fil : il voyage dans la demande).
 */
export interface RecetteCampagne {
  id: string;
  graine: number;
  g: number;
  echelle: number;
  piloteMin: number;
  piloteMax: number;
  theme: ThemeName;
  /** Lot TCG11 : la mécanique exigée à la génération, et le texte d'un circuit posé à la main (les loopings) : sans eux, le jeu tirerait un autre circuit que le serveur. */
  mecanique?: Mecanique;
  spec?: string;
  medailles: Medals;
}
/** Valeurs par pas du tracé du pilote (`trajectoire`) : la position (x, y, z). */
export const PAS_TRAJECTOIRE = 3;
export interface CampagneData {
  id: string;
  spec: string;
  theme: ThemeName;
  palette: PaletteName;
  /** Temps du pilote (ms) recalculé : le jeu le compare au registre (un écart = le circuit n'est plus celui qui a été figé). */
  authorMs: number;
  /**
   * Le tracé du pilote automatique, pas par pas (`PAS_TRAJECTOIRE` valeurs par pas, du départ à l'arrivée) : la règle de l'avancée du joueur et des fantômes des médailles
   * (« Dépassé ! »). Lot TCG4b : les fantômes ne la rejouent plus (ce sont de vraies courses, `campagne/coursesMedailles.ts`). Lot R9 : la rediffusion du pilote du **jour** ne
   * quitte jamais le serveur ; ici seules ses positions sortent du fil de travail, pour un circuit de la campagne qu'aucun classement ne compte.
   */
  trajectoire: Float32Array;
  /** Valeurs par pas de `trajectoire` (`PAS_TRAJECTOIRE`) : le module de la campagne la lit sans importer ce fichier (qui tire le générateur). */
  pas: number;
}

/** La course du pilote rejouée pas à pas : son tracé (les positions), la règle de l'avancée de la campagne. */
export function trajectoirePilote(track: Track, replay: Replay): Float32Array {
  const race = createRace(track);
  const player = new ReplayPlayer(replay);
  const out: number[] = [];
  const poser = () => {
    const c = race.car;
    out.push(c.x, c.y, c.z);
  };
  poser();
  for (let i = 0; i < 120 * 300 && race.finishMs < 0; i++) {
    stepRace(race, player.next());
    poser();
  }
  return new Float32Array(out);
}

export function computeCampagne(r: RecetteCampagne): CampagneData | null {
  const theme = themeByName(r.theme);
  if (!theme) return null;
  const c = r.spec
    ? circuitPose(r.id, r.spec, r.medailles)
    : generateCircuit(r.graine, theme, 0, r.id, r.g, { echelle: r.echelle, piloteMin: r.piloteMin, piloteMax: r.piloteMax, ...(r.mecanique ? { mecanique: r.mecanique } : {}) });
  if (!c) return null;
  return { id: c.track.id, spec: c.spec, theme: theme.name, palette: theme.palette, authorMs: c.authorMs, trajectoire: trajectoirePilote(c.track, c.authorReplay), pas: PAS_TRAJECTOIRE };
}
