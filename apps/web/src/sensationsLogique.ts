// Lot TCG1 — les sensations de course : la logique pure (testée : `test/sensations.test.ts`). **Présentation seule** : rien ici ne lit autre chose que l'état
// de la voiture et de la course, rien n'écrit dans `sim` (mêmes rediffusions, mêmes jours figés, même rejeu sur le serveur). Le dosage de chaque effet est un
// nombre (`ReglagesFx`) : les valeurs par défaut ci-dessous, réglables par Nathan dans le panneau `?debug&fx` (`sensationsPanneau.ts`, à la demande).

/** Le dosage de chaque effet (0 coupe l'effet). Règle : `docs/regles/web/sensations-de-course-lot-tcg1.md`. */
export interface ReglagesFx {
  /** Grand décompte « 3, 2, 1, GO! » : taille (× ; 0 : l'ancienne annonce). */
  decompte: number;
  /** Éclat de lumière au « GO! » (×). */
  eclatGo: number;
  /** Lueur du portique de contrôle qui approche (×). */
  lueurPorte: number;
  /** Éclat du portique au passage, vert ou rouge (×). */
  eclatPorte: number;
  /** Durée de l'écart en grand au milieu de l'écran (s ; 0 : coupé). */
  ecartGrand: number;
  /** Flash du bord de l'écran au point de contrôle (×). */
  flash: number;
  /** Série de verts affichée à partir de (n ; 0 : jamais). */
  serie: number;
  /** Volume du carillon des points de contrôle (×). */
  carillon: number;
  /** Le carillon monte de tant de demi-tons à chaque vert d'affilée. */
  carillonPas: number;
  /** Coup de champ de vision à l'entrée d'un turbo (degrés). */
  coupTurbo: number;
  /** Secousse à la réception d'un saut (×). */
  secousseSaut: number;
  /** Secousse contre un mur (×). */
  secousseMur: number;
  /** Flou de vitesse au bord de l'écran au super turbo (0 à 1). */
  flou: number;
  /** Volume du souffle du turbo et du super turbo (×). */
  souffle: number;
  /** Volume de la foule à l'arrivée (×). */
  foule: number;
  /** Volume des clics de l'interface (×). */
  clics: number;
  /** Confettis à l'arrivée (×). */
  confettis: number;
  /** Fumigènes du portique d'arrivée (×). */
  fumigenes: number;
  /** Durée du ralenti de l'arrivée (s ; 0 : coupé). */
  ralenti: number;
  /** Vitesse du ralenti (× le temps réel). */
  ralentiVitesse: number;
  /** Vitesse de la caméra qui tourne autour de la voiture pendant le ralenti (radians par seconde). */
  orbite: number;
  /** Lot TCG2 — bord de route vivant : intensité (lueur des chevrons et des bandes, agitation de la foule, taille des confettis ; 0 : rien ne réagit, aucun tir). */
  bord: number;
  /** Lot TCG2 — bord de route vivant : densité (part des spectateurs et des confettis, 0 à 1). */
  bordDensite: number;
  /** Lot TCG2 — chevrons et bandes clignotent (1) ou restent allumés, fixes (0) ; « Réduire les effets » le met à 0. */
  clignotants: number;
}

/** Les valeurs par défaut : franchement punchy (Nathan les ajuste dans une retouche « b »). */
export const FX_DEFAUT: Readonly<ReglagesFx> = Object.freeze({
  decompte: 1,
  eclatGo: 1,
  lueurPorte: 1,
  eclatPorte: 1,
  ecartGrand: 1,
  flash: 1,
  serie: 2,
  carillon: 1,
  carillonPas: 2,
  coupTurbo: 12,
  secousseSaut: 1.6,
  secousseMur: 1.6,
  flou: 0.8,
  souffle: 1.2,
  foule: 1,
  clics: 1,
  confettis: 1.5,
  fumigenes: 1,
  ralenti: 2.4,
  ralentiVitesse: 0.3,
  orbite: 0.7,
  bord: 1,
  bordDensite: 1,
  clignotants: 1,
});

/** `?fx=off` (outil d'essai) : les effets visibles coupés, le ralenti aussi ; les sons gardent leur dosage. */
export const FX_COUPES: Readonly<ReglagesFx> = Object.freeze({
  ...FX_DEFAUT,
  decompte: 0,
  eclatGo: 0,
  lueurPorte: 0,
  eclatPorte: 0,
  ecartGrand: 0,
  flash: 0,
  serie: 0,
  coupTurbo: 0,
  secousseSaut: 0,
  secousseMur: 0,
  flou: 0,
  confettis: 0,
  fumigenes: 0,
  ralenti: 0,
  bord: 0,
  clignotants: 0,
});

/** « Réduire les effets » (réglage du joueur) : ni secousses, ni flash, ni flou ; lot TCG2 : ni clignotement des chevrons et des bandes (allumés, fixes). */
export function dosageJoueur(r: Readonly<ReglagesFx>, reduire: boolean): ReglagesFx {
  return reduire ? { ...r, secousseSaut: 0, secousseMur: 0, flash: 0, flou: 0, eclatGo: 0, clignotants: 0 } : { ...r };
}

/** La série de verts : +1 en avance (ou à égalité) sur la référence, 0 en retard ou sans référence. */
export const serieSuivante = (serie: number, devant: boolean | null): number => (devant ? serie + 1 : 0);

/** Demi-tons du carillon : la base, puis un cran de plus à chaque vert d'affilée (au plus 8 crans : il ne sort pas des oreilles). */
export const demiTonsCarillon = (serie: number, pas: number): number => Math.min(Math.max(0, serie - 1), 8) * pas;

/** Lueur du prochain portique selon la distance (m) : rien au-delà de 80 m, pleine à 10 m. */
export function lueurPorte(distance: number): number {
  const k = Math.min(1, Math.max(0, (80 - distance) / 70));
  return k * k * (3 - 2 * k);
}

/** Le grand décompte : ce qu'il montre pour `restant` secondes (« 3 », « 2 », « 1 »). */
export const chiffreDecompte = (restant: number): number => Math.max(1, Math.ceil(restant));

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

/** L'écart volant : en grand pendant `tenue` s, puis il rejoint la plaque du point de contrôle en 0,35 s (`vol` de 0 à 1) ; `null` quand c'est fini. */
export function ecartVolant(age: number, tenue: number): { echelle: number; vol: number; opacite: number } | null {
  const VOL = 0.35;
  if (age < 0 || age >= tenue + VOL) return null;
  if (age < tenue) return { ...claque(age, tenue + 1), vol: 0 };
  const v = (age - tenue) / VOL;
  const vol = v * v * (3 - 2 * v);
  return { echelle: 1 - 0.7 * vol, vol, opacite: 1 - v * v };
}

/** Le coup de champ de vision du turbo : `coup` degrés au front montant, qui retombe en ≈ 0,5 s. */
export const coupApres = (coup: number, dt: number): number => coup * Math.exp(-5 * dt);

/** Le champ de vision total ne dépasse jamais 105° (lot 15 : caméra proche). */
export const FOV_MAX = 105;
