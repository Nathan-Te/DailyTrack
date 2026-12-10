import { CELL, TUTORIEL_REPERES as R, cellKey, type Track } from "@cdj/sim";

// Lot TCG3 — la logique des consignes du tutoriel d'arrivée, sans DOM ni horloge (testée : `test/tutoriel.test.ts`). Une consigne à la fois : elle apparaît quand la voiture
// arrive à son endroit du circuit (l'indice du bloc où elle roule, `TUTORIEL_REPERES` de `@cdj/sim`), et disparaît quand le geste est fait. Une consigne dont l'endroit est
// passé sans geste est « passée » (on ne la montre plus). Présentation seule : rien ici ne touche à la simulation.

export type IdConsigne = "accelerer" | "tourner" | "pointDePassage" | "turbo" | "freiner" | "revenir" | "finir";
/** Les consignes, dans l'ordre des barrettes de la plaque « Tutoriel ». */
export const CONSIGNES: readonly IdConsigne[] = ["accelerer", "tourner", "pointDePassage", "turbo", "freiner", "revenir", "finir"];
export type Statut = "attente" | "montree" | "faite" | "passee";

/** Ce que le tutoriel lit de la course, à chaque image. */
export interface EtatCourse {
  /** La course roule (décompte passé, ni pause ni fenêtre ouverte, arrivée pas franchie). */
  enCourse: boolean;
  /** L'indice du bloc sous la voiture (`-1` : hors du circuit, en l'air au-dessus du vide). */
  bloc: number;
  /** Points de passage franchis. */
  points: number;
  /** Retours au point de passage (volontaires ou après une chute). */
  reprises: number;
  /** La voiture tombe (sous la route). */
  chute: boolean;
  /** Vitesse (m/s). */
  vitesse: number;
  gaz: boolean;
  /** Volant, ∈ [−1, 1]. */
  volant: number;
  frein: boolean;
  /** Une plaque turbo (ou un super turbo) pousse la voiture. */
  turbo: boolean;
  /** L'arrivée est franchie. */
  fini: boolean;
}

/** Durée d'un geste tenu pour qu'il compte (s) : un effleurement ne valide pas « maintiens pour accélérer ». */
export const TENUE_GAZ = 0.4;
export const TENUE_VOLANT = 0.25;
export const TENUE_FREIN = 0.12; // cumulée
/** Un temps entre deux consignes (s) : la précédente a le temps de s'effacer, le « ding » de sonner. */
export const ENTRE_DEUX = 0.7;
/** À l'arrêt depuis ce temps (s), une fois parti : la voiture est coincée, on montre « revenir au point de passage ». */
export const COINCEE = 3;

/** Où une consigne se montre (premier bloc) et jusqu'où elle vaut (au-delà de ce bloc sans geste : passée). */
const FENETRES: Partial<Record<IdConsigne, { de: number; a: number }>> = {
  accelerer: { de: 0, a: R.virage },
  tourner: { de: R.virage - 2, a: R.pc1 },
  pointDePassage: { de: R.pc1 - 1, a: Infinity },
  turbo: { de: R.plaque - 2, a: R.plaque + 1 },
  freiner: { de: R.epingle - 2, a: R.epingle + 1 },
};

export interface Evenement {
  /** La consigne dont le geste vient d'être fait (le « ding »). */
  faite?: IdConsigne;
  /** La consigne qui vient d'apparaître. */
  montree?: IdConsigne;
  /** La consigne retirée sans geste (son endroit est passé). */
  passee?: IdConsigne;
}

export class LogiqueTutoriel {
  readonly statuts: Record<IdConsigne, Statut> = Object.fromEntries(CONSIGNES.map((c) => [c, "attente"])) as Record<IdConsigne, Statut>;
  courante: IdConsigne | null = null;
  private tenu = 0;
  private repos = ENTRE_DEUX;
  private arret = 0;
  private reprises = 0;
  private reprisesAuDebut = 0;
  /** Une chute a eu lieu : « revenir » se montre quand la voiture est revenue au point de passage. */
  private chuteVue = false;

  /** Nombre de consignes faites (les barrettes pleines). */
  faites(): number {
    return CONSIGNES.filter((c) => this.statuts[c] === "faite").length;
  }

  /** Une image de course (`dt` en secondes de temps réel). Rend ce qui a changé. */
  pas(e: EtatCourse, dt: number): Evenement {
    const ev: Evenement = {};
    const reprise = e.reprises > this.reprises;
    this.reprises = e.reprises;
    if (e.chute) this.chuteVue = true;
    if (e.fini) {
      if (this.courante && this.courante !== "finir") this.retirer("passee", ev);
      if (this.statuts.finir !== "faite") {
        this.statuts.finir = "faite";
        this.courante = null;
        ev.faite = "finir";
      }
      return ev;
    }
    if (!e.enCourse) return ev;
    this.arret = e.vitesse < 1 ? this.arret + dt : 0;

    // 1. La consigne en cours : le geste est-il fait ? Son endroit est-il passé ?
    const c = this.courante;
    if (c) {
      if (this.geste(c, e, dt, reprise)) {
        this.statuts[c] = "faite";
        this.courante = null;
        this.repos = 0;
        this.tenu = 0;
        ev.faite = c;
        if (c === "revenir") this.chuteVue = false;
      } else {
        const f = FENETRES[c];
        if (f && e.bloc > f.a) this.retirer("passee", ev);
      }
    }
    // 2. Les consignes qu'on n'a pas eu le temps de montrer et dont l'endroit est passé.
    for (const id of CONSIGNES) {
      const f = FENETRES[id];
      if (f && this.statuts[id] === "attente" && e.bloc > f.a) this.statuts[id] = "passee";
    }
    if (this.statuts.pointDePassage === "attente" && e.points > 0) this.statuts.pointDePassage = "passee";
    // 3. Une nouvelle consigne, après un court repos.
    this.repos += dt;
    if (!this.courante && this.repos >= ENTRE_DEUX) {
      const suivante = this.suivante(e);
      if (suivante) {
        this.courante = suivante;
        this.statuts[suivante] = "montree";
        this.tenu = 0;
        this.reprisesAuDebut = e.reprises;
        ev.montree = suivante;
      }
    }
    return ev;
  }

  private retirer(statut: "passee", ev: Evenement) {
    if (!this.courante) return;
    this.statuts[this.courante] = statut;
    ev.passee = this.courante;
    this.courante = null;
    this.tenu = 0;
    this.repos = 0;
  }

  private geste(c: IdConsigne, e: EtatCourse, dt: number, reprise: boolean): boolean {
    const tenir = (ok: boolean, duree: number) => (this.tenu = ok ? this.tenu + dt : 0) >= duree;
    switch (c) {
      case "accelerer":
        return tenir(e.gaz, TENUE_GAZ);
      case "tourner":
        return tenir(Math.abs(e.volant) > 0.1, TENUE_VOLANT);
      case "pointDePassage":
        return e.points >= 1;
      case "turbo":
        return e.turbo;
      case "freiner":
        // Des coups de frein comptent ensemble : on freine par à-coups dans une épingle.
        return (this.tenu += e.frein ? dt : 0) >= TENUE_FREIN;
      case "revenir":
        // Le joueur a demandé le retour (la reprise qui suit une chute vient avant la consigne : elle ne compte pas).
        return reprise && e.reprises > this.reprisesAuDebut && !e.chute;
      case "finir":
        return e.fini;
    }
  }

  private suivante(e: EtatCourse): IdConsigne | null {
    const s = this.statuts;
    // « Revenir au dernier point de passage » : après une chute (la voiture est revenue), coincé à l'arrêt, ou au 3ᵉ point de passage.
    if (s.revenir === "attente" && s.accelerer !== "attente" && !e.chute && ((this.chuteVue && !e.chute) || this.arret >= COINCEE || e.points >= 3)) return "revenir";
    for (const id of ["accelerer", "tourner", "pointDePassage", "turbo", "freiner"] as const) {
      const f = FENETRES[id]!;
      if (s[id] === "attente" && e.bloc >= f.de && e.bloc <= f.a) return id;
    }
    if (s.finir === "attente" && s.revenir !== "attente" && s.revenir !== "montree" && e.bloc >= R.pc3 - 1) return "finir";
    return null;
  }
}

/** L'indice du bloc sous un point (`-1` hors du circuit). */
export function blocSous(track: Track, x: number, z: number): number {
  return track.cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)))?.index ?? -1;
}
