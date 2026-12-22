// Lot JCG3 — les sensations de Daily Jump : la logique pure (testée : `test/sensationsJcg3.test.ts`). **Présentation seule** : rien ici ne lit autre chose que l'état du personnage et du niveau
// (que `main.ts` donne), rien n'écrit dans `jump-sim` (mêmes rediffusions, mêmes jours figés, même rejeu sur le serveur). Le dosage de chaque effet est un nombre (`ReglagesFx`) : les valeurs
// par défaut ci-dessous, réglables par Nathan dans le panneau `?debug&fx` (`sensationsPanneau.ts`, à la demande). Même mécanique que `apps/web/src/sensationsLogique.ts` (lot TCG1).

/** Le dosage de chaque effet (0 coupe l'effet). Règle : `docs/jump/sensations-lot-jcg3.md`. */
export interface ReglagesFx {
  /** Grand décompte « 3, 2, 1, Partez ! » : taille (× ; 0 : l'annonce du HUD, inchangée). */
  decompte: number;
  /** Volume des bips du décompte et du « Partez ! » (×). */
  bip: number;
  /** Éclat de lumière au bord de l'écran au « Partez ! » (×). */
  eclatGo: number;
  /** Coup de zoom au « Partez ! » (× ; 1 : le champ se resserre de 10 % puis revient). */
  coupGo: number;
  /** Nuage de poussière au décollage (× celui du lot 8). */
  saut: number;
  /** Nuage de poussière à la réception (× celui du lot 8). */
  atterrissage: number;
  /** Éclat, onde et son à l'entrée de la seconde voie (×). */
  voieLente: number;
  /** Tic et étincelles au passage d'un morceau à l'autre (×). */
  morceau: number;
  /** Flash du bord de l'écran à un point de passage (×). */
  flashPoint: number;
  /** Durée de l'écart en grand au milieu de l'écran (s ; 0 : coupé). */
  ecartGrand: number;
  /** Série de points de passage en avance affichée à partir de (n ; 0 : jamais). */
  serie: number;
  /** Volume du carillon des points de passage en avance (×). */
  carillon: number;
  /** Le carillon monte de tant de demi-tons à chaque point en avance d'affilée. */
  carillonPas: number;
  /** Taille des grands mots (« RECORD ! », « ARRIVÉE ! », la cause de la mort) (×). */
  grandMot: number;
  /** Confettis à l'arrivée (× ceux du lot 8). */
  confettis: number;
  /** Volume de la fanfare du record et de l'arrivée (×). */
  fanfare: number;
  /** Volume de la foule à l'arrivée (×). */
  foule: number;
  /** Durée du ralenti de l'arrivée (s ; 0 : coupé). */
  ralenti: number;
  /** Vitesse du ralenti de l'arrivée (× le temps réel). */
  ralentiVitesse: number;
  /** Zoom de l'arrivée : le champ se resserre de tant (0 à 0,4 ; 0 : aucun). */
  zoomArrivee: number;
  /** Image figée à la mort (ms ; 0 : coupé). */
  mortGel: number;
  /** Court ralenti de la mort (s de temps réel ; 0 : coupé) et sa vitesse. */
  mortRalenti: number;
  mortRalentiVitesse: number;
  /** Flash rouge du bord de l'écran à la mort (×). */
  mortFlash: number;
  /** Anneau et nom de la cause à l'endroit de la mort (×). */
  mortMarque: number;
  /** Secousse de la mort (× celle du lot 14 ; elle reste réservée aux moments forts). */
  secousseMort: number;
  /** Volume du coup de la mort (×). */
  sonMort: number;
}

/** Les valeurs par défaut : franchement punchy (Nathan les ajuste dans une retouche « b » à partir du JSON du panneau). */
export const FX_DEFAUT: Readonly<ReglagesFx> = Object.freeze({
  decompte: 1,
  bip: 1,
  eclatGo: 1,
  coupGo: 1,
  saut: 1.8,
  atterrissage: 1.8,
  voieLente: 1,
  morceau: 1,
  flashPoint: 1,
  ecartGrand: 1.2,
  serie: 2,
  carillon: 1,
  carillonPas: 2,
  grandMot: 1,
  confettis: 1.6,
  fanfare: 1,
  foule: 1,
  ralenti: 1.3,
  ralentiVitesse: 0.3,
  zoomArrivee: 0.16,
  mortGel: 60,
  mortRalenti: 0.22,
  mortRalentiVitesse: 0.4,
  mortFlash: 1,
  mortMarque: 1,
  secousseMort: 2.5,
  sonMort: 1,
});

/** `?fx=off` (outil d'essai) : tout ce qui se voit et tout ce qui touche au temps est coupé ; les sons gardent leur dosage. */
export const FX_COUPES: Readonly<ReglagesFx> = Object.freeze({
  ...FX_DEFAUT,
  decompte: 0,
  eclatGo: 0,
  coupGo: 0,
  saut: 1,
  atterrissage: 1,
  voieLente: 0,
  morceau: 0,
  flashPoint: 0,
  ecartGrand: 0,
  serie: 0,
  confettis: 1,
  ralenti: 0,
  zoomArrivee: 0,
  mortGel: 0,
  mortRalenti: 0,
  mortFlash: 0,
  mortMarque: 0,
  secousseMort: 1,
});

/**
 * « Réduire les effets » (réglage du joueur) : ni éclat de lumière (départ, points de passage, mort), ni coup de zoom, ni zoom d'arrivée, ni secousse de plus, ni image figée. Les grands mots,
 * les sons, les nuages de poussière (déjà réglés par « Effets visuels ») et les confettis restent.
 */
export function dosageJoueur(r: Readonly<ReglagesFx>, reduire: boolean): ReglagesFx {
  return reduire ? { ...r, eclatGo: 0, coupGo: 0, flashPoint: 0, mortFlash: 0, zoomArrivee: 0, mortGel: 0, secousseMort: 1 } : { ...r };
}

/** La série de points de passage en avance : +1 en avance (ou à égalité) sur le record, 0 en retard ; sans référence, elle ne bouge pas. */
export const serieSuivante = (serie: number, devant: boolean | null): number => (devant === null ? serie : devant ? serie + 1 : 0);

/** Demi-tons du carillon : la base, puis un cran de plus à chaque point en avance d'affilée (au plus 8 crans : il ne sort pas des oreilles). */
export const demiTonsCarillon = (serie: number, pas: number): number => Math.min(Math.max(0, serie - 1), 8) * pas;

/**
 * Un texte qui « claque » : grand à l'apparition, il retombe à sa taille en 0,18 s, tient, puis s'efface sur les 0,25 dernières secondes de `duree`.
 * Rend l'échelle et l'opacité ; `age` en secondes depuis l'apparition.
 */
export function claque(age: number, duree: number, depart = 1.8): { echelle: number; opacite: number } {
  if (age < 0 || age >= duree) return { echelle: 1, opacite: 0 };
  const entree = Math.min(1, age / 0.18);
  const echelle = 1 + (depart - 1) * (1 - entree) * (1 - entree);
  const sortie = Math.min(1, (duree - age) / 0.25);
  return { echelle, opacite: Math.min(1, entree * 3) * sortie };
}

/** Le coup de zoom du départ : le champ se resserre de `force` × 10 % au « Partez ! », puis revient en 0,4 s. Rend le facteur du champ (1 : normal ; < 1 : plus près). */
export function coupDeZoom(age: number, force: number): number {
  if (age < 0 || age >= 0.4 || force <= 0) return 1;
  const k = 1 - age / 0.4;
  return 1 - 0.1 * force * k * k;
}

/** Le zoom de l'arrivée : le champ se resserre de `serre` en 0,5 s et y reste (lissé). Rend le facteur du champ. */
export function zoomDeLArrivee(age: number, serre: number): number {
  if (age <= 0 || serre <= 0) return 1;
  const k = Math.min(1, age / 0.5);
  return 1 - serre * k * k * (3 - 2 * k);
}

/**
 * Le temps vu par l'affichage : une image figée (`gel`, hit-stop), puis un ralenti, comptés en **temps réel**. Il ne touche jamais à la simulation : il décide seulement de combien de temps
 * l'horloge du jeu avance à cette image (comme la pause, qui n'en avance aucun). Un « recommencer » l'éteint (`clear`) : il reste instantané.
 */
export class TempsVu {
  private gel = 0;
  private ralenti = 0;
  private vitesse = 1;

  /** Fige l'image `ms` millisecondes (la plus longue des demandes). */
  figer(ms: number): void {
    if (ms > 0) this.gel = Math.max(this.gel, ms / 1000);
  }

  /** Ralentit `duree` secondes de temps réel à `vitesse` fois le temps (la plus longue des demandes ; la plus lente des vitesses). */
  ralentir(duree: number, vitesse: number): void {
    if (!(duree > 0)) return;
    this.vitesse = this.ralenti > 0 ? Math.min(this.vitesse, Math.max(0, vitesse)) : Math.max(0, vitesse);
    this.ralenti = Math.max(this.ralenti, duree);
  }

  /** Avance de `dt` secondes réelles et rend le facteur de temps de cette image (0 : figée, 1 : normale). */
  echelle(dt: number): number {
    if (this.gel > 0) {
      this.gel = Math.max(0, this.gel - dt);
      return 0;
    }
    if (this.ralenti > 0) {
      this.ralenti = Math.max(0, this.ralenti - dt);
      return this.vitesse;
    }
    return 1;
  }

  get actif(): boolean {
    return this.gel > 0 || this.ralenti > 0;
  }

  clear(): void {
    this.gel = this.ralenti = 0;
    this.vitesse = 1;
  }
}

/** Les trois moments qu'on ne regarde pas deux fois : la cause d'une mort lisible, son nom court (clé de catalogue `fx.mort.<cause>`). */
export const CAUSES_MORT = ["pic", "scie", "chute", "presse", "stalactite", "laser", "boulet", "ennemi", "dard", "scorpion", "sable", "volant", "sauteur", "epineux", "rocher"] as const;

/**
 * Le passage d'une section à une autre : vrai quand la section du personnage **augmente** (un retour en arrière, une mort puis la reprise n'en font pas un). `derniere` : la plus avancée
 * déjà fêtée dans cet essai (−1 au départ) ; rend la nouvelle valeur de `derniere` et si l'on fête.
 */
export function passageDeMorceau(derniere: number, section: number): { derniere: number; fete: boolean } {
  if (section > derniere) return { derniere: section, fete: derniere >= 0 };
  return { derniere, fete: false };
}

/** Le centre de l'ouverture de la seconde voie est-il franchi (le personnage est dans le cadre de l'ouverture : colonne `zone`, trois rangées au-dessus du toit de la piste) ? */
export function dansOuverture(route: { zone: number; entryRow: number }, cx: number, cy: number): boolean {
  const haut = route.entryRow - 5;
  return cx >= route.zone - 0.2 && cx <= route.zone + 1.4 && cy >= haut - 0.2 && cy <= haut + 3.2;
}

/** Position d'un point du monde (tuiles, y vers le haut) à l'écran (px), pour poser un texte ou un anneau à l'endroit d'un événement. */
export function versLEcran(x: number, y: number, vue: { x: number; y: number; halfW: number; halfH: number }, largeur: number, hauteur: number): { px: number; py: number } {
  return { px: ((x - (vue.x - vue.halfW)) / (2 * vue.halfW)) * largeur, py: ((vue.y + vue.halfH - y) / (2 * vue.halfH)) * hauteur };
}
