import { mixSeed } from "@cdj/core";
import { BONUS_PLATEAU_VIDE, COLONNES, NB_CASES, PLAFOND_PIECES, POINTS_EFFACEMENT, POSES_SANS_EFFACEMENT_MAX, TAILLE_SERIE } from "../constantes";
import type { ContenuJouable } from "../generateur";
import { caseOccupee, peutPoser, tientQuelquePart } from "../grille";
import { Partie, type Pose } from "../partie";
import { PIECES, type Piece } from "../pieces";
import { resoudreReglage, tirerSerie } from "../suite";
import { caseDe, casesDePiece, caseTournee, COMBINAISONS, type ConfigSurprises, configSurprises, type Element, ELEMENTS, estSpecial, FAMILLE_DEPART, numeroDeFamille, placeDeSurprise, type Pouvoir, RESERVE_MAX, ROTATION, rythmeA, type Special, TIRAGES, typeDeSurprise } from "./regles";
import { casesPleines, derouler, type Etape, grilleDeCases } from "./resoudre";

// LA PARTIE AVEC SURPRISES (lot B9) : la partie du jeu (`Partie` : même grille, même tirage des séries, même barème de base), plus les symboles et les pouvoirs. Déterministe : la graine, la configuration et les actions la rejouent entière.

/** Un symbole porté par une pièce qui attend : lequel, et sur quelle case de sa boîte (`ligne × 8 + colonne`). */
export interface Porte {
  special: Special;
  case: number;
}
/** Ce qu'une action a fait, en plus d'une pose ordinaire. */
export interface Suite {
  /** Les étapes, dans l'ordre : la première est l'effacement de départ. Vide si rien n'a disparu. */
  etapes: Etape[];
  /** Les points de toute la chaîne (étoiles comprises), sans les cases posées ni le plateau vide. */
  chaine: number;
  /** La grille est vide à la fin de la chaîne (+300). `Pose.plateauVide` ne le dit que sans chaîne : l'écran le montre alors tout de suite. */
  grilleVide: boolean;
}
export type PoseSurprises = Pose & Suite;
/** Un pouvoir joué : `suite` a des étapes s'il a fait disparaître des cases. */
export interface CoupDePouvoir extends Suite {
  pouvoir: Pouvoir;
  cible: number;
  gain: number;
}
export interface Annonce {
  element: Element;
  /** Dans combien de séries (1 : la prochaine). */
  dans: number;
  /** Le pouvoir de la réserve qui partira pour lui faire place. */
  remplace: Pouvoir | null;
}
export interface DepartSurprises {
  /** Les 64 cases de départ (`caseDe`), pour un scénario. */
  cases?: readonly number[];
}

// Les octets de la rediffusion. Une pose : 0 à 191, comme dans le jeu. Un pouvoir : `192 + rang dans la réserve`, puis sa cible. Tourner encore une pièce déjà tournée : `196 + emplacement`.
// Essai seulement : « Donner maintenant » (`200 + élément`) et un réglage changé en pleine partie (`209`, puis cinq octets).
export const OCTET_POUVOIR = 192;
export const OCTET_TOUR = 196;
export const OCTET_DONNER = 200;
export const OCTET_REGLER = 209;
export const octetsDeConfig = (c: ConfigSurprises): number[] => [c.elements & 255, c.elements >> 8, c.rythme, c.durete, c.options];

const SEL_ECHANGE = 0x5aa0;
const TOUJOURS_POSABLE = { jusqua: PLAFOND_PIECES, rang: PLAFOND_PIECES + 1, pct: 100 };

export class PartieSurprises extends Partie {
  /** Les 64 cases : famille et symbole (`caseDe`). `grille` en est toujours le masque. */
  cases: Uint8Array;
  /** Le symbole porté par la pièce de chaque emplacement. */
  portes: (Porte | null)[] = [null, null, null];
  /** Les pièces que « Tourner » a libérées : elles tournent à volonté jusqu'à leur pose. */
  tournantes: boolean[] = [false, false, false];
  /** Les pouvoirs en réserve, le plus ancien d'abord. */
  reserve: Pouvoir[] = [];
  /** Aucune pièce ne rentre, mais un pouvoir en réserve peut débloquer la partie. */
  sursis = false;
  /** La plus longue chaîne de la partie (le rang de son dernier effet ; 0 : aucune). */
  meilleureChaine = 0;
  config!: ConfigSurprises;
  /** Le nombre de surprises déjà arrivées, et la série où est arrivée la dernière. */
  private rang = 0;
  private derniereSerie = 0;
  private echanges = 0;
  /** Faux pendant le constructeur de `Partie`, qui appelle déjà `remplir` et `verifierFin`. */
  private prete = false;

  constructor(contenu: ContenuJouable, config: ConfigSurprises = configSurprises(), depart: DepartSurprises = {}) {
    super(contenu);
    this.regler(config);
    this.cases = depart.cases ? Uint8Array.from(depart.cases) : Uint8Array.from({ length: NB_CASES }, (_, i) => (caseOccupee(this.grille, i % COLONNES, i >> 3) ? FAMILLE_DEPART : 0));
    this.grille = grilleDeCases(this.cases);
    this.prete = true;
    this.fin = null;
    if (depart.cases) this.remplir(); // la première série se tire pour cette grille
    this.verifierFin();
  }

  /** Une copie indépendante (pour essayer un coup). */
  copie(): PartieSurprises {
    const c = Object.assign(Object.create(PartieSurprises.prototype) as PartieSurprises, this);
    c.cases = this.cases.slice();
    c.portes = [...this.portes];
    c.tournantes = [...this.tournantes];
    c.reserve = [...this.reserve];
    c.restantes = [...this.restantes];
    return c;
  }

  // --- Les surprises ---
  private get serieSuivante(): number {
    return Math.max(this.serie + 1, this.echeance);
  }
  /** La série de la prochaine surprise : le rythme est celui de la série où la dernière est arrivée. */
  private get echeance(): number {
    return this.derniereSerie + rythmeA(this.config, this.derniereSerie) / TAILLE_SERIE;
  }
  /** La prochaine surprise, annoncée à l'avance ; `null` si rien n'est actif. */
  annonce(): Annonce | null {
    const element = typeDeSurprise(this.contenu.graine, this.rang, this.config.elements);
    if (element === null) return null;
    return { element, dans: this.serieSuivante - this.serie, remplace: !estSpecial(element) && this.reserve.length >= RESERVE_MAX ? this.reserve[0]! : null };
  }
  protected override remplir(): void {
    if (this.prete && this.serie > 0) {
      const due = this.echeance;
      super.remplir();
      this.portes = [null, null, null];
      this.tournantes = [false, false, false];
      if (this.serie >= due) this.livrer();
    } else super.remplir();
  }
  private livrer(): void {
    const element = typeDeSurprise(this.contenu.graine, this.rang, this.config.elements);
    this.derniereSerie = this.serie;
    if (element === null) return;
    const { emplacement, choix } = placeDeSurprise(this.contenu.graine, this.rang++);
    this.recevoir(element, emplacement, choix);
  }
  private recevoir(element: Element, emplacement: number, choix: number): void {
    if (!estSpecial(element)) {
      this.reserve.push(element);
      if (this.reserve.length > RESERVE_MAX) this.reserve.shift();
      return;
    }
    const p = this.restantes[emplacement];
    if (!p) return;
    const cases = casesDePiece(p);
    this.portes[emplacement] = { special: element, case: cases[choix % cases.length]! };
  }
  /** Essai : « Donner maintenant ». Un symbole va sur la première pièce restante qui n'en a pas (sinon la première). */
  donner(element: Element): boolean {
    if (this.fin !== null) return false;
    let e = this.restantes.findIndex((p, i) => p !== null && this.portes[i] === null);
    if (e < 0) e = this.restantes.findIndex((p) => p !== null);
    this.recevoir(element, e, 1);
    this.verifierFin();
    return true;
  }
  /** Essai : change les éléments actifs ou le rythme en pleine partie. */
  regler(config: ConfigSurprises): void {
    this.config = config;
    this.reglage = resoudreReglage({ ...this.contenu.reglage, ...TIRAGES[config.durete] });
  }

  // --- Poser ---
  /** Ces cases disparaissent, puis la chaîne se déroule. Ne touche pas au combo. */
  private effacer(depart: readonly number[], points: number): Suite {
    const { etapes, total } = derouler(this.cases, depart, points, Math.max(1, this.combo), (this.config.options & COMBINAISONS) !== 0);
    this.meilleureChaine = Math.max(this.meilleureChaine, etapes.at(-1)!.rang);
    this.grille = grilleDeCases(this.cases);
    const plateauVide = this.grille.lo === 0 && this.grille.hi === 0;
    this.score += total + (plateauVide ? BONUS_PLATEAU_VIDE : 0);
    return { etapes, chaine: total, grilleVide: plateauVide };
  }
  private effacerPleines(): Suite & { n: number; lignes: number; colonnes: number; effacement: number } {
    this.grille = grilleDeCases(this.cases);
    const p = casesPleines(this.cases);
    if (p.n === 0) return { etapes: [], chaine: 0, grilleVide: false, n: 0, lignes: 0, colonnes: 0, effacement: 0 };
    this.combo++;
    this.sansEffacement = 0;
    if (this.combo > this.comboMax) this.comboMax = this.combo;
    const effacement = POINTS_EFFACEMENT * p.n * p.n * this.combo;
    return { ...this.effacer(p.liste, effacement), n: p.n, lignes: p.lignes, colonnes: p.colonnes, effacement };
  }

  override poser(emplacement: number, col: number, ligne: number): PoseSurprises | null {
    const p = this.piece(emplacement);
    if (p === null || !peutPoser(this.grille, p, col, ligne)) return null;
    const avant = this.score;
    const porte = this.portes[emplacement];
    for (const c of casesDePiece(p)) this.cases[ligne * COLONNES + col + c] = caseDe(numeroDeFamille(p.famille), porte?.case === c ? porte.special : null);
    this.score += p.cases;
    const s = this.effacerPleines();
    let comboPerdu = false;
    if (s.n === 0) {
      this.sansEffacement++;
      if (this.sansEffacement >= POSES_SANS_EFFACEMENT_MAX && this.combo > 0) {
        this.combo = 0;
        comboPerdu = true;
      }
    }
    const gain = this.score - avant;
    this.poses++;
    this.restantes[emplacement] = null;
    this.portes[emplacement] = null;
    this.tournantes[emplacement] = false;
    const serieNouvelle = this.restantes.every((x) => x === null);
    if (serieNouvelle) {
      this.serie++;
      this.remplir();
    }
    this.verifierFin();
    return { emplacement, col, ligne, piece: p, cases: p.cases, gain, combo: this.combo, comboPerdu, serieNouvelle, ...s, plateauVide: s.grilleVide && s.etapes.length === 1 };
  }

  // --- Les pouvoirs ---
  /** Les cibles permises du pouvoir de ce rang : un emplacement (tourner), 0 (échanger) ou une case (marteau, case seule). */
  cibles(rang: number): number[] {
    const pouvoir = this.fin === null ? this.reserve[rang] : undefined;
    if (pouvoir === undefined) return [];
    if (pouvoir === "echanger") return [0];
    if (pouvoir === "tourner") return [0, 1, 2].filter((e) => this.restantes[e] && !this.tournantes[e] && ROTATION[this.restantes[e]!.id] !== this.restantes[e]!.id);
    const out: number[] = [];
    for (let i = 0; i < NB_CASES; i++) if ((this.cases[i] !== 0) === (pouvoir === "marteau")) out.push(i);
    return out;
  }
  /** Joue un pouvoir de la réserve ; `null` (sans rien changer) si la cible n'est pas permise. */
  jouerPouvoir(rang: number, cible: number): CoupDePouvoir | null {
    if (!this.cibles(rang).includes(cible)) return null;
    const pouvoir = this.reserve.splice(rang, 1)[0]!;
    const avant = this.score;
    let suite: Suite = { etapes: [], chaine: 0, grilleVide: false };
    if (pouvoir === "tourner") {
      this.tournantes[cible] = true;
      this.pivoter(cible);
    } else if (pouvoir === "echanger") this.echanger();
    else if (pouvoir === "marteau") suite = this.effacer([cible], 0);
    else {
      this.cases[cible] = caseDe(numeroDeFamille("petite"), null);
      this.score += 1;
      suite = this.effacerPleines(); // elle peut remplir une ligne et faire monter le combo ; sans effacement, elle n'use pas le combo
    }
    this.verifierFin();
    return { pouvoir, cible, gain: this.score - avant, ...suite };
  }
  private pivoter(e: number): void {
    const p = this.restantes[e]!;
    const porte = this.portes[e];
    if (porte) this.portes[e] = { special: porte.special, case: caseTournee(p, porte.case) };
    this.restantes[e] = PIECES[ROTATION[p.id]!]!;
  }
  /** Un quart de tour de plus pour une pièce que « Tourner » a libérée. */
  tournerEncore(e: number): boolean {
    if (this.fin !== null || !this.tournantes[e] || !this.restantes[e]) return false;
    this.pivoter(e);
    this.verifierFin();
    return true;
  }
  /** De nouvelles pièces pour les emplacements restants : une série toujours posable, tirée de la graine, du rang de la série et de la grille ; celles qui rentrent tout de suite d'abord. Un symbole reste à son emplacement. */
  private echanger(): void {
    const tirees = tirerSerie(mixSeed(this.contenu.graine, SEL_ECHANGE + this.echanges++), this.serie, this.grille, { ...this.reglage, posable: TOUJOURS_POSABLE }).pieces;
    const rentre = (p: Piece): boolean => tientQuelquePart(this.grille, p);
    const nouvelles = [...tirees.filter(rentre), ...tirees.filter((p) => !rentre(p))];
    this.restantes = this.restantes.map((p, e) => {
      if (p === null) return null;
      const q = nouvelles.shift()!;
      const porte = this.portes[e];
      const cases = casesDePiece(q);
      if (porte) this.portes[e] = { special: porte.special, case: cases[Math.max(0, casesDePiece(p).indexOf(porte.case)) % cases.length]! };
      this.tournantes[e] = false;
      return q;
    });
  }

  // --- La fin ---
  /** Une pièce restante rentre-t-elle, dans son sens ou dans un autre si « Tourner » l'a libérée ? */
  private uneRentre(): boolean {
    return this.restantes.some((p, e) => {
      if (p === null) return false;
      for (let q = p, k = 0; k < (this.tournantes[e] ? 4 : 1); k++, q = PIECES[ROTATION[q.id]!]!) if (tientQuelquePart(this.grille, q)) return true;
      return false;
    });
  }
  /** La partie n'est pas finie tant qu'un pouvoir en réserve (ou deux, l'un après l'autre) peut encore faire rentrer une pièce. */
  protected override verifierFin(): void {
    if (!this.prete) return super.verifierFin();
    this.sursis = false;
    if (this.poses >= PLAFOND_PIECES) this.fin = "plafond";
    else if (!this.uneRentre()) {
      this.sursis = this.reserve.some((pouvoir, rang) =>
        this.reserve.indexOf(pouvoir) === rang && this.cibles(rang).some((cible) => {
          const c = this.copie();
          const coup = c.jouerPouvoir(rang, cible)!;
          // Une case seule qui n'efface rien ne fait qu'encombrer : elle ne débloque jamais.
          return c.fin === null && (pouvoir !== "case" || coup.etapes.length > 0);
        }),
      );
      if (!this.sursis) this.fin = "bloquee";
    }
  }

  // --- La rediffusion ---
  /** Joue la prochaine action d'une suite d'octets, à partir de `i` ; rend l'indice de la suivante, ou -1 si elle est illégale. */
  jouerOctets(o: readonly number[], i: number): number {
    const a = o[i]!;
    if (a < OCTET_POUVOIR) return this.jouerAction(a) ? i + 1 : -1;
    if (a < OCTET_TOUR) return this.jouerPouvoir(a - OCTET_POUVOIR, o[i + 1] ?? -1) ? i + 2 : -1;
    if (a < OCTET_DONNER) return this.tournerEncore(a - OCTET_TOUR) ? i + 1 : -1;
    if (a < OCTET_REGLER) return this.donner(ELEMENTS[a - OCTET_DONNER]!) ? i + 1 : -1;
    if (a !== OCTET_REGLER || i + 5 >= o.length || this.fin !== null) return -1;
    this.regler(configSurprises(o[i + 1]! | (o[i + 2]! << 8), o[i + 3]!, o[i + 4]!, o[i + 5]!));
    return i + 6;
  }
}
