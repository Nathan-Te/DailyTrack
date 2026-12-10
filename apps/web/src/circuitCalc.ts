import { ReplayPlayer, createRace, dailyCircuit, forwardSpeed, generateCircuit, stepRace, themeByName, type Medals, type PaletteName, type ThemeName, type Track, type Replay } from "@cdj/sim";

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
}
/** Valeurs par pas de la trajectoire du pilote (`trajectoire`) : position, cap, tangage, roulis, normale au sol, vitesse dans l'axe, volant. */
export const PAS_TRAJECTOIRE = 11;
export interface CampagneData {
  id: string;
  spec: string;
  theme: ThemeName;
  palette: PaletteName;
  /** Temps du pilote (ms) recalculé : le jeu le compare au registre (un écart = le circuit n'est plus celui qui a été figé). */
  authorMs: number;
  /**
   * La course du pilote automatique, pas par pas (`PAS_TRAJECTOIRE` valeurs par pas, du départ à l'arrivée) : les fantômes des médailles la rejouent ralentie ou accélérée au temps de
   * chaque médaille (présentation seule, aucune physique). Lot R9 : la rediffusion du pilote du **jour** ne quitte jamais le serveur ; celle d'un circuit de la campagne, qu'aucun
   * classement ne compte, sert ici (le classement par circuit, lot PCG1, devra refuser sa copie comme celle du jour).
   */
  trajectoire: Float32Array;
  /** Valeurs par pas de `trajectoire` (`PAS_TRAJECTOIRE`) : le module de la campagne la lit sans importer ce fichier (qui tire le générateur). */
  pas: number;
}

/** La course du pilote rejouée pas à pas : la trajectoire des fantômes des médailles. */
export function trajectoirePilote(track: Track, replay: Replay): Float32Array {
  const race = createRace(track);
  const player = new ReplayPlayer(replay);
  const out: number[] = [];
  const poser = () => {
    const c = race.car;
    out.push(c.x, c.y, c.z, c.yaw, c.pitch, c.roll, c.nx, c.ny, c.nz, forwardSpeed(c), c.steer);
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
  const c = generateCircuit(r.graine, theme, 0, r.id, r.g, { echelle: r.echelle, piloteMin: r.piloteMin, piloteMax: r.piloteMax });
  if (!c) return null;
  return { id: c.track.id, spec: c.spec, theme: theme.name, palette: theme.palette, authorMs: c.authorMs, trajectoire: trajectoirePilote(c.track, c.authorReplay), pas: PAS_TRAJECTOIRE };
}
