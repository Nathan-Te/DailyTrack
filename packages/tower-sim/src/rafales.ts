// Lot T10 — les rafales (simulation 6) : une poussée latérale sur TOUTE la tour, dans un sens puis dans l'autre, annoncée et comptée en pièces (jamais au chronomètre). Sans elles, une tour posée n'est plus
// jamais mise à l'épreuve : un mât d'une colonne montait à 100 m. Règle, mesures et réglages : `docs/regles/tower/les-rafales-lot-t10-simulation-6.md`.
//
// **La poussée est une accélération, donc une force proportionnelle à la masse** : pendant la rafale la gravité du monde a une composante horizontale (la pièce en main, sans gravité, ne la sent pas ; une pièce
// figée est un corps fixe). Tout est ENTIER : la force en millièmes de la pesanteur (‰), l'enveloppe en ticks ; ce qui entre dans Rapier est un entier ÷ 1024. Entre deux rafales la composante est nulle : rien n'est changé à la
// tour calme de la simulation 5 (aucun bloc ne bouge sans raison visible).
import { idiv } from "../lab/a/fixe";

/** Une rafale du jour : elle se lève quand `apres` pièces ont quitté la main du joueur, d'abord dans le sens `sens` (−1 : vers la gauche, 1 : vers la droite), puis dans l'autre. */
export interface Rafale {
  apres: number;
  sens: 1 | -1;
  /** La force imposée (‰ de la pesanteur), pour un scénario nommé seulement (`?scenario=mat`, `large` : la même rafale sur deux tours) ; un jour ne l'a jamais : la hauteur de la tour décide. */
  force?: number;
}

/** Les réglages des rafales (`?debug&tune` peut les essayer : une partie d'essai, jamais classée). Tous des entiers. */
export interface ParamsRafales {
  /** La courbe : la force (‰ de la pesanteur) quand la tour fait 0, 20 et 40 m ; entre deux, une droite ; au-delà de 40 m, la pente des 20 derniers mètres continue, jusqu'à `forceMax`. */
  force0: number;
  force20: number;
  force40: number;
  forceMax: number;
  /** Le rythme forcé (une rafale toutes les `periode` pièces) ; 0 : celui du jour. Un réglage d'essai seulement. */
  periode: number;
  /** Les ticks d'attente après le lâcher (la dernière pièce se pose), puis, pour CHAQUE sens, de montée, de plein souffle et de descente ; enfin le calme avant la pièce suivante. */
  attente: number;
  montee: number;
  plein: number;
  calme: number;
  /** Au plus ce nombre de vies perdues par rafale (0 : aucune limite). */
  viesMax: number;
}

/**
 * Les réglages retenus, mesurés sur 60 jours (`npm run rafales:tower`) : 1 % de la pesanteur au sol, 5,5 % à 20 m, 8 % à 40 m, jamais plus de 11 %. **C'est la durée du plein souffle (1,3 s par sens) qui abat un mât** : il bascule
 * lentement, une poussée plus courte qui change de sens le rattrape. Tout changement qui touche une partie monte `TOWER_SIM_VERSION`.
 */
export const PARAMS_RAFALES: Readonly<ParamsRafales> = { force0: 10, force20: 55, force40: 80, forceMax: 110, periode: 0, attente: 60, montee: 20, plein: 80, calme: 45, viesMax: 0 };

export function rafalesResolues(partiel: Partial<ParamsRafales> | undefined): ParamsRafales {
  return { ...PARAMS_RAFALES, ...(partiel ?? {}) };
}

/** La force (‰ de la pesanteur, entière) d'une rafale sur une tour de `hauteurMm` millimètres. */
export function forceDeRafale(hauteurMm: number, p: Readonly<ParamsRafales>): number {
  const h = Math.max(0, hauteurMm);
  const f = h <= 20_000 ? p.force0 + idiv((p.force20 - p.force0) * h, 20_000) : p.force20 + idiv((p.force40 - p.force20) * (h - 20_000), 20_000);
  return Math.max(0, Math.min(p.forceMax, f));
}

/** Les ticks d'un sens (montée, plein souffle, descente), et ceux d'une rafale entière (attente, deux sens, calme). */
export const ticksDUnSens = (p: Readonly<ParamsRafales>): number => 2 * p.montee + p.plein;
export const ticksDeRafale = (p: Readonly<ParamsRafales>): number => p.attente + 2 * ticksDUnSens(p) + p.calme;

/** Le souffle au tick `t` de la rafale (0 : le début de l'attente), en ‰ de la pesanteur, signé (positif : vers la droite). */
export function souffle(t: number, force: number, sens: number, p: Readonly<ParamsRafales>): number {
  const d = ticksDUnSens(p);
  let u = t - p.attente;
  if (u < 0 || u >= 2 * d) return 0;
  let s = sens;
  if (u >= d) {
    u -= d;
    s = -sens;
  }
  const pente = Math.min(u + 1, d - u);
  return s * (pente >= p.montee ? force : idiv(force * pente, p.montee));
}

/** L'accélération latérale donnée à Rapier (m/s²) pour un souffle en ‰ de la pesanteur : un entier ÷ 1024 (9,81 m/s² = 10 045 / 1024, donc ‰ × 10 045 / 1000). */
export const accelerationDe = (pourMille: number): number => idiv(pourMille * 10_045, 1000) / 1024;

/** Les rafales d'une partie de `total` pièces : celles du contenu, ou (réglage d'essai `periode`) une toutes les `periode` pièces, sens alternés depuis celui de la première du jour. La dernière est toujours après la dernière pièce. */
export function rafalesDeLaPartie(duJour: readonly Rafale[] | undefined, total: number, p: Readonly<ParamsRafales>): readonly Rafale[] {
  if (!duJour || duJour.length === 0) return [];
  if (p.periode <= 0) return duJour;
  const sortie: Rafale[] = [];
  let sens = duJour[0]!.sens;
  for (let n = p.periode; n < total; n += p.periode) {
    sortie.push({ apres: n, sens });
    sens = sens === 1 ? -1 : 1;
  }
  sortie.push({ apres: total, sens });
  return sortie;
}

/** Une suite de rafales est-elle bien formée (croissante, la dernière après la dernière pièce) ? Rend la règle enfreinte, ou null. */
export function problemeRafales(r: readonly Rafale[], total: number): string | null {
  let avant = 0;
  for (const x of r) {
    if (!Number.isInteger(x.apres) || x.apres <= avant) return "rafales dans le désordre";
    if (x.sens !== 1 && x.sens !== -1) return "sens de rafale illisible";
    avant = x.apres;
  }
  return avant === total ? null : "la dernière rafale doit souffler après la dernière pièce";
}
