import { ReplayPlayer, SIM_VERSION, copyCar, createCar, createRace, decodeReplay, stepRace, type CarState, type Medal, type RaceState, type Replay, type Track } from "@cdj/sim";

// Lot TCG4b — **les courses des fantômes des médailles**, rejouées par la simulation comme les fantômes du classement (`GhostField`, salonGhosts.ts) : chaque fantôme est une
// vraie course figée (`campagne-fantomes/coupe-<n>.json` de `@cdj/sim`), avancée **au même pas que la course du joueur** (`avancer(pas)`) ; au « GO! », toutes les voitures
// partent ensemble, puis se séparent selon leur pilotage. Pur et testé (`test/campagne.test.ts`) : aucun rendu ici (`fantomesMedailles.ts` les dessine).

export interface CourseMedaille {
  medaille: Medal;
  race: RaceState;
  /** L'état au pas précédent (interpolation de l'affichage). */
  previous: CarState;
  /** Pas courus depuis la ligne d'arrivée (le fantôme s'efface peu après). */
  apresArrivee: number;
}

export class CoursesMedailles {
  readonly courses: CourseMedaille[] = [];
  private pas = 0;
  private readonly replays = new Map<Medal, Replay>();
  private readonly lecteurs = new Map<Medal, ReplayPlayer>();

  /** `replays` : les rediffusions encodées ; une illisible, d'un autre circuit ou d'une autre version de la simulation est écartée (on ne plante jamais pour un fantôme). */
  constructor(
    private readonly track: Track,
    replays: Partial<Record<Medal, string>>,
    medailles: readonly Medal[],
  ) {
    for (const medaille of medailles) {
      const code = replays[medaille];
      if (!code) continue;
      try {
        const r = decodeReplay(code);
        if (r.trackId !== track.id || r.simVersion !== SIM_VERSION) continue;
        this.courses.push({ medaille, race: createRace(track), previous: createCar(), apresArrivee: 0 });
        this.replays.set(medaille, r);
      } catch {
        /* écarté */
      }
    }
    this.repartir();
  }

  /** Toutes les courses reviennent sur la ligne de départ (un nouveau départ). */
  repartir(): void {
    this.pas = 0;
    for (const c of this.courses) {
      c.race = createRace(this.track);
      copyCar(c.race.car, c.previous);
      c.apresArrivee = 0;
      this.lecteurs.set(c.medaille, new ReplayPlayer(this.replays.get(c.medaille)!));
    }
  }

  /** Le pas où en sont les fantômes. */
  get pasCourus(): number {
    return this.pas;
  }

  /** Avance chaque course jusqu'au pas `pas` de la course du joueur (`race.car.tick`) ; un pas plus petit (un nouveau départ) les fait repartir. */
  avancer(pas: number): void {
    if (pas < this.pas) this.repartir();
    while (this.pas < pas) {
      for (const c of this.courses) {
        copyCar(c.race.car, c.previous);
        stepRace(c.race, this.lecteurs.get(c.medaille)!.next());
        if (c.race.finishMs >= 0) c.apresArrivee++;
      }
      this.pas++;
    }
  }

  course(m: Medal): CourseMedaille | null {
    return this.courses.find((c) => c.medaille === m) ?? null;
  }
}
