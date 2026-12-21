import { TUTORIEL_DONNEES as D } from "@cdj/jump-sim";

// Lot JCG4 — la logique des consignes du tutoriel d'arrivée de Jump, sans DOM ni horloge (testée : `test/sensations.test.ts`, bloc « lot JCG4 »). Une consigne à la fois : elle apparaît quand le personnage arrive à son
// endroit du niveau (la colonne où il se trouve ; les repères viennent des morceaux du niveau figé, `TUTORIEL_DONNEES` de `@cdj/jump-sim`), et disparaît quand le geste est fait. Une consigne dont
// l'endroit est passé sans geste est « passée » (on ne la montre plus). Présentation seule : rien ici ne touche à la simulation. Même patron que le tutoriel de Track (TCG3).

export type IdConsigne = "courir" | "sauter" | "pointDePassage" | "maintenir" | "mur" | "accroche" | "gravite" | "danger" | "reprendre" | "voieLente" | "finir";
/** Les consignes, dans l'ordre des pastilles de la barre « Tutoriel ». */
export const CONSIGNES: readonly IdConsigne[] = ["courir", "sauter", "pointDePassage", "maintenir", "mur", "accroche", "gravite", "danger", "reprendre", "voieLente", "finir"];
export type Statut = "attente" | "montree" | "faite" | "passee";

/** Ce que le tutoriel lit de la partie, à chaque image. */
export interface EtatCourse {
  /** Le niveau est joué (ni pause, ni fenêtre ouverte, ni rediffusion ; pas encore l'arrivée). Le décompte « 3, 2, 1 » compte : la première consigne s'y montre. */
  enCourse: boolean;
  /** Le chrono tourne (le décompte est passé). */
  parti: boolean;
  /** Centre du personnage (tuiles, y vers le bas). */
  cx: number;
  cy: number;
  /** Vitesse horizontale (tuiles/s). */
  vx: number;
  vivant: boolean;
  /** Le bouton de saut est tenu. */
  saut: boolean;
  /** Points de passage franchis. */
  points: number;
  /** Morts depuis le début du tutoriel. */
  morts: number;
  /** Reprises volontaires au dernier point de passage (la touche R, Y, la plaque). */
  reprises: number;
  /** Sauts et sauts muraux faits (événements du jeu). */
  sauts: number;
  murs: number;
  /** Lot JM2 : la gravité est inversée (le personnage est au plafond, tête en bas). */
  inverse: boolean;
  /** L'arrivée est franchie. */
  fini: boolean;
}

/** Colonne depuis laquelle « Cours » est validé (le personnage a vraiment avancé de cette distance). */
export const COURIR_COLONNES = 4;
/** Un saut tenu pour qu'il compte (s) : un appui bref ne valide pas « tiens pour monter plus haut ». */
export const TENUE_SAUT = 0.22;
/** Un temps entre deux consignes (s) : la précédente a le temps de s'effacer, le « ding » de sonner. */
export const ENTRE_DEUX = 0.5;
/** À l'arrêt depuis ce temps (s) après un premier point de passage : le personnage est coincé, on montre « Reprendre au dernier fanion ». */
export const COINCE = 3;

/** Les repères du niveau (colonnes), tirés des morceaux de `TUTORIEL_DONNEES` : ils suivent le niveau s'il est reconstruit. */
const [TROUS, CORNICHES, MUR, GRIMPE, ENVERS, SCIE, GRANDE_SCIE] = D.pieces;
const ROUTE = D.voiesLentes[0]!;
/** Les points de passage `C` sont au début de chaque raccord : la colonne gauche du palier qui suit chaque morceau. */
const POINT_1 = D.paliers[1]!.col0;
export const REPERES = {
  /** Premier vide : « Saute » se montre un peu avant. */
  trous: TROUS!.col0,
  trousFin: TROUS!.col1,
  point1: POINT_1,
  corniches: CORNICHES!.col0,
  cornichesFin: CORNICHES!.col1,
  mur: MUR!.col0,
  murFin: MUR!.col1,
  /** Lot JM2 : la cheminée au mur accrocheur (`grimpe-douce`) et le couloir à portiques (`envers-decouverte`). */
  grimpe: GRIMPE!.col0,
  grimpeFin: GRIMPE!.col1,
  envers: ENVERS!.col0,
  enversFin: ENVERS!.col1,
  scie: SCIE!.col0,
  scieFin: SCIE!.col1,
  /** La scie est « passée » quand le personnage est au milieu de la portion. */
  sciePassee: SCIE!.col0 + 10,
  voieLente: ROUTE.zone,
  grandeScie: GRANDE_SCIE!.col0,
} as const;

/** Où une consigne se montre (colonne du personnage ≥ `de`) et jusqu'où elle vaut (au-delà de cette colonne sans geste : passée). Les autres (`reprendre`, `finir`) ont leur propre règle. */
const FENETRES: Partial<Record<IdConsigne, { de: number; a: number }>> = {
  sauter: { de: REPERES.trous - 14, a: REPERES.trousFin },
  pointDePassage: { de: REPERES.point1 - 6, a: REPERES.point1 + 4 },
  maintenir: { de: REPERES.corniches, a: REPERES.cornichesFin },
  mur: { de: REPERES.mur - 3, a: REPERES.murFin },
  accroche: { de: REPERES.grimpe - 3, a: REPERES.grimpeFin },
  gravite: { de: REPERES.envers - 3, a: REPERES.enversFin },
  danger: { de: REPERES.scie - 2, a: REPERES.scieFin },
  voieLente: { de: REPERES.voieLente - 6, a: REPERES.voieLente + 4 },
};

export interface Evenement {
  /** La consigne dont le geste vient d'être fait (le « ding »). */
  faite?: IdConsigne;
  /** La consigne qui vient d'apparaître. */
  montree?: IdConsigne;
  /** La consigne retirée sans geste (son endroit est passé). */
  passee?: IdConsigne;
}

/** Le personnage est-il dans le cadre de l'ouverture de la seconde voie ? (Le même cadre que le son et l'éclat des sensations : `dansOuverture`, `sensationsLogique.ts`.) */
export type DansOuverture = (cx: number, cy: number) => boolean;

export class LogiqueTutoriel {
  readonly statuts: Record<IdConsigne, Statut> = Object.fromEntries(CONSIGNES.map((c) => [c, "attente"])) as Record<IdConsigne, Statut>;
  courante: IdConsigne | null = null;
  private tenu = 0;
  private repos = ENTRE_DEUX;
  private arret = 0;
  /** Les morts déjà vues par « Reprendre » (une mort avant le premier fanion n'en fait pas une raison : l'essai recommence à zéro). */
  private mortsPrises = 0;
  private reprisesAuDebut = 0;
  private sautsAuDebut = 0;
  private mursAuDebut = 0;
  /** Lot JM2 : le portique d'inversion a été franchi (la consigne attend alors le retour). */
  private retourne = false;

  constructor(private readonly dansOuverture: DansOuverture = () => false) {}

  /** Nombre de consignes faites (les pastilles pleines). */
  faites(): number {
    return CONSIGNES.filter((c) => this.statuts[c] === "faite").length;
  }

  /** Une image de jeu (`dt` en secondes de temps réel). Rend ce qui a changé. */
  pas(e: EtatCourse, dt: number): Evenement {
    const ev: Evenement = {};
    if (e.fini) {
      if (this.courante && this.courante !== "finir") this.retirer(ev);
      if (this.statuts.finir !== "faite") {
        this.statuts.finir = "faite";
        this.courante = null;
        ev.faite = "finir";
      }
      return ev;
    }
    if (!e.enCourse) return ev;
    if (e.points === 0) this.mortsPrises = e.morts;
    this.arret = e.parti && e.vivant && Math.abs(e.vx) < 0.5 ? this.arret + dt : 0;

    // 1. La consigne en cours : le geste est-il fait ? Son endroit est-il passé ?
    const c = this.courante;
    if (c) {
      if (this.geste(c, e, dt)) {
        this.statuts[c] = "faite";
        this.courante = null;
        this.repos = 0;
        this.tenu = 0;
        ev.faite = c;
      } else {
        const f = FENETRES[c];
        if (f && e.cx > f.a) this.retirer(ev);
      }
    }
    // 2. Les consignes qu'on n'a pas eu le temps de montrer et dont l'endroit est passé.
    for (const id of CONSIGNES) {
      const f = FENETRES[id];
      if (f && this.statuts[id] === "attente" && e.cx > f.a) this.statuts[id] = "passee";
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
        this.sautsAuDebut = e.sauts;
        this.mursAuDebut = e.murs;
        this.retourne = false;
        ev.montree = suivante;
      }
    }
    return ev;
  }

  private retirer(ev: Evenement): void {
    if (!this.courante) return;
    this.statuts[this.courante] = "passee";
    ev.passee = this.courante;
    this.courante = null;
    this.tenu = 0;
    this.repos = 0;
  }

  private geste(c: IdConsigne, e: EtatCourse, dt: number): boolean {
    switch (c) {
      case "courir":
        return e.cx >= COURIR_COLONNES;
      case "sauter":
        return e.sauts > this.sautsAuDebut;
      case "pointDePassage":
        return e.points >= 1;
      case "maintenir":
        // Le saut tenu, d'un seul tenant : l'appui compte tant qu'il dure (le bouton relâché remet à zéro).
        return (this.tenu = e.saut ? this.tenu + dt : 0) >= TENUE_SAUT;
      case "mur":
      case "accroche":
        return e.murs > this.mursAuDebut;
      case "gravite":
        // Franchir le premier portique (le plafond devient le sol), puis le second : la gravité revient.
        if (e.inverse) this.retourne = true;
        return this.retourne && !e.inverse;
      case "danger":
        return e.vivant && e.cx >= REPERES.sciePassee;
      case "reprendre":
        // Le joueur a demandé la reprise (celle qui suit une mort vient toute seule : elle ne compte pas).
        return e.reprises > this.reprisesAuDebut;
      case "voieLente":
        return this.dansOuverture(e.cx, e.cy);
      case "finir":
        return e.fini;
    }
  }

  private suivante(e: EtatCourse): IdConsigne | null {
    const s = this.statuts;
    // « Reprendre au dernier fanion » : quand elle sert — après une mort (l'essai a repris tout seul) ou coincé, une fois un fanion franchi (avant, un échec recommence à zéro).
    if (s.reprendre === "attente" && s.sauter !== "attente" && e.points >= 1 && e.vivant && (e.morts > this.mortsPrises || this.arret >= COINCE)) {
      this.mortsPrises = e.morts;
      return "reprendre";
    }
    // La première consigne se montre dès le décompte ; les autres, à leur endroit.
    if (s.courir === "attente") return "courir";
    for (const id of ["sauter", "pointDePassage", "maintenir", "mur", "accroche", "gravite", "danger", "voieLente"] as const) {
      const f = FENETRES[id]!;
      if (s[id] === "attente" && e.cx >= f.de && e.cx <= f.a) return id;
    }
    if (s.finir === "attente" && e.cx >= REPERES.grandeScie - 1) return "finir";
    return null;
  }
}
