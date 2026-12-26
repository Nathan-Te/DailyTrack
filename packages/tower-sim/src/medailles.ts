// Lot T3 — les médailles de Tower. Le Diamant est la hauteur stable du bot de l'auteur (`bot/`) ; les trois autres en sont des pourcentages (docs/tower/seed.md § 3, à calibrer). **Tout est
// en millimètres ENTIERS**, par `idiv` (division tronquée vers zéro) : aucun flottant, le même seuil partout. Dans les données la clé du Diamant est `auteur` (comme dans les autres jeux).
import { idiv } from "../lab/a/fixe";
import { boites } from "./sommet";
import { GENERATEUR_RAFALES } from "./constantes";
import { type Contenu, GENERATEUR_TIRAGE, TOWER_GENERATOR_VERSION } from "./generateur";

/**
 * Les pourcentages du Diamant, et leur version : un recalibrage monte `MEDAILLES_VERSION` et ne touche que les jours préparés après lui (un jour préparé garde ses seuils écrits).
 * Version 2 (lot T3b, décision de Nathan) : Bronze 15 %, Argent 30 %, Or 50 % — au lot T3 les joueurs simulés étaient à 16–19 % du Diamant (médiane), le Bronze à 55 % était hors de portée.
 * **Ces pourcentages seront recalibrés au lot T5, sur des parties humaines** (les joueurs simulés ne sont qu'une première approximation).
 */
export const MEDAILLES_VERSION = 3;
/** Version 2 : les jours des générateurs 1 à 3 (sans rafales). Elle ne change plus : des jours servis sans médailles écrites s'y lisent. */
const POURCENTAGES_V2 = { or: 50, argent: 30, bronze: 15 } as const;
/** Version 3 (lot T10, les jours à rafales) : le Diamant n'est plus un mât de 60 m, les hauteurs se resserrent ; le Bronze est la hauteur d'une première partie attentive. */
export const POURCENTAGES_MEDAILLES = { or: 70, argent: 50, bronze: 30 } as const;
const pourcentages = (g: number): { or: number; argent: number; bronze: number } => (g >= GENERATEUR_RAFALES ? POURCENTAGES_MEDAILLES : POURCENTAGES_V2);

/** Le plafond du Diamant (lot T3b, générateur 3) : 60 m. Diamant = min(hauteur du bot, plafond) ; la preuve reste la vraie partie du bot (elle peut finir plus haut). */
export const PLAFOND_DIAMANT_MM = 60_000;

/** Le Diamant d'après la hauteur stable du bot : plafonné dès le générateur 3 (les versions 1 et 2 n'ont pas de plafond : leurs jours servis gardent leur Diamant). */
export function diamantDe(hauteurBotMm: number, g: number = TOWER_GENERATOR_VERSION): number {
  return g >= GENERATEUR_TIRAGE ? Math.min(hauteurBotMm, PLAFOND_DIAMANT_MM) : hauteurBotMm;
}

/** Du moins précieux au plus précieux. */
export const NOMS_MEDAILLES = ["bronze", "argent", "or", "auteur"] as const;
export type NomMedaille = (typeof NOMS_MEDAILLES)[number];

/** Les seuils d'un jour (millimètres) : `auteur` est le Diamant. */
export interface Medailles {
  auteur: number;
  or: number;
  argent: number;
  bronze: number;
}

/** Les seuils d'après le Diamant (millimètres entiers), aux pourcentages du générateur `g` du jour. */
export function medaillesDe(auteurMm: number, g: number = TOWER_GENERATOR_VERSION): Medailles {
  const p = pourcentages(g);
  return {
    auteur: auteurMm,
    or: idiv(auteurMm * p.or, 100),
    argent: idiv(auteurMm * p.argent, 100),
    bronze: idiv(auteurMm * p.bronze, 100),
  };
}

/** La médaille la plus haute dont la hauteur atteint le seuil (hauteur ≥ seuil : le Diamant s'obtient à hauteur égale ou supérieure à celle du bot) ; null sous le Bronze. */
export function medailleObtenue(hauteurMm: number, m: Medailles): NomMedaille | null {
  for (let i = NOMS_MEDAILLES.length - 1; i >= 0; i--) if (hauteurMm >= m[NOMS_MEDAILLES[i]!]) return NOMS_MEDAILLES[i]!;
  return null;
}

/** La prochaine médaille à atteindre (la plus basse que la hauteur n'atteint pas encore) et ce qu'il en reste en millimètres ; null si le Diamant est atteint. */
export function medailleVisee(hauteurMm: number, m: Medailles): { nom: NomMedaille; seuil: number; reste: number } | null {
  for (const nom of NOMS_MEDAILLES) if (hauteurMm < m[nom]) return { nom, seuil: m[nom], reste: m[nom] - hauteurMm };
  return null;
}

/**
 * Le repli (seed § 5) : l'estimation GÉOMÉTRIQUE du Diamant, sans bot — l'aire des pièces du jour divisée par la largeur de la plateforme, multipliée par un coefficient mesuré
 * contre le bot sur 30 jours (`npm run mesures-t3:tower`, rapport du lot T3 : la médiane du rapport bot / estimation : 195 % au lot T3, **165 % au lot T3b** sur le contenu retenu (g3), valeur adoptée au lot T4 sur décision de Nathan ; l'écart est très grand d'un jour à l'autre — sept jours sur trente à moins de 25 % :
 * c'est un repli de dernier recours, d'où le mot « provisoires »). Entiers : l'aire en huitièmes de mètre carré, le résultat en millimètres. Le jeu marque ces médailles
 * « provisoires » ; seul un jour préparé (`bot/`) en a de fiables.
 */
export const COEFFICIENT_GEOMETRIQUE_PCT = 165;
/** Lot T10 : le même coefficient pour un jour à rafales (la médiane, sur 60 jours, du rapport entre la meilleure partie du bot et l'estimation à 100 % ; le précédent reste celui des générateurs 1 à 3). */
export const COEFFICIENT_GEOMETRIQUE_V4_PCT = 125;

/** L'aire des pièces du jour, en huitièmes de mètre au carré (somme des boîtes, tailles normales). */
export function aireDuJour(pieces: Contenu["pieces"]): number {
  let aire = 0;
  for (const kind of pieces) for (const b of boites(kind, 0)) aire += 4 * b.hw * b.hh;
  return aire;
}

/** Les médailles provisoires d'un jour sans fichier préparé : l'estimation, plafonnée comme le Diamant (lot T3b ; à 100 % elle ne dépasse jamais 32 m, le plafond ne joue que pour un coefficient plus grand). */
export function estimationGeometrique(c: Pick<Contenu, "pieces" | "plateformeDemi8"> & { g?: number }, coefficientPct?: number): Medailles {
  const g = c.g ?? TOWER_GENERATOR_VERSION;
  const pct = coefficientPct ?? (g >= GENERATEUR_RAFALES ? COEFFICIENT_GEOMETRIQUE_V4_PCT : COEFFICIENT_GEOMETRIQUE_PCT);
  // aire (huitièmes²) / largeur (huitièmes) = hauteur en huitièmes de mètre ; × 125 = millimètres.
  return medaillesDe(diamantDe(idiv(aireDuJour(c.pieces) * 125 * pct, 2 * c.plateformeDemi8 * 100)), g);
}

/**
 * **Les seuils d'un jour tel qu'on le sert** (lot TW-S) : ceux **écrits dans le fichier du jour** (`medailles`, le Diamant du bot et ses fractions, ou `lu.medailles` d'un fichier de `jours.ts`) s'il en a ;
 * sinon seulement, l'estimation géométrique du contenu, avec les règles de sa version `g` (provisoire : un jour sans fichier préparé). Le serveur, le jeu et l'empreinte des jours passent par cette seule fonction : monter
 * `MEDAILLES_VERSION`, changer les pourcentages, le coefficient ou le bot ne change donc jamais les seuils d'un jour qui porte les siens (règle commune « un jour figé fige aussi ses seuils »).
 */
export function seuilsDuJour(jour: { contenu: Pick<Contenu, "pieces" | "plateformeDemi8"> & { g?: number }; medailles: Medailles | null }): Medailles {
  return jour.medailles ?? estimationGeometrique(jour.contenu);
}
