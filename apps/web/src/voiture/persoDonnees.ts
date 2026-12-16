// Lot TCG11c — **les données de la personnalisation franche** (couleurs, finitions, liseré de lisibilité, compatibilité des kits). Fichier sans géométrie ni nuanceur : le Garage le lit pour ses
// échantillons. Chargé **à la demande** (avec les pièces), jamais dans le premier chargement. Rendu seul : rien ici ne touche à la simulation.
import { PALETTE, couleursMotif, luminance, LIVREE } from "./livree";
import type { ModeleId } from "./modele";

/** Les peintures : les huit de la voiture, puis celles du lot (l'ordre est celui de `COULEURS_PIECES`, `@cdj/sim`). */
export const PEINTURES: Readonly<Record<string, number>> = {
  ...Object.fromEntries(PALETTE.map((c) => [c.id, c.hex])),
  blanc: 0xf4f2ec,
  noir: 0x17181c,
  rouge: 0xd81f2a,
  cobalt: 0x1f55c8,
  jaune: 0xf7c81e,
  sapin: 0x1f6b45,
  argent: 0xb9c0c9,
  graphite: 0x474c55,
  bordeaux: 0x6e1426,
  violet: 0x6b2fb3,
  turquoise: 0x12b5a5,
  rose: 0xff6fae,
  citron: 0xc8e62e,
  corail: 0xff6f5e,
  bleunuit: 0x14204a,
  or: 0xd6a52f,
};

/** La couleur d'une peinture, ou `defaut` (« la couleur de la voiture », « automatique »). */
export const hexPeinture = (id: string, defaut: number): number => PEINTURES[id] ?? defaut;

/** La finition d'une peinture, à un palier : rugosité, métal, vernis (facteur). `brillant` : la peinture d'avant le lot (rien à changer). */
export interface Finition {
  rang: number;
  p1: readonly [number, number];
  p2: readonly [number, number, number];
}
export const FINITIONS: Readonly<Record<string, Finition>> = {
  brillant: { rang: 0, p1: [0.42, 0.05], p2: [0.36, 0, 1] },
  mat: { rang: 1, p1: [0.88, 0], p2: [0.85, 0, 0] },
  metal: { rang: 2, p1: [0.34, 0.45], p2: [0.32, 0.65, 1] },
  nacre: { rang: 3, p1: [0.26, 0.2], p2: [0.24, 0.25, 1] },
  chrome: { rang: 4, p1: [0.2, 0.55], p2: [0.18, 0.92, 0.5] },
};

/** La teinte du liseré de lisibilité : un jaune très clair, à plus de 12 (ΔE 2000) de tous les éléments de piste des huit thèmes (vérifié par `persoLisibilite.test.ts`). */
export const LISERE = 0xfff3a0;

/** Les peintures qui ne se détachent pas seules de la piste (ΔE 2000 ≤ 12 avec un élément d'un thème, ou trop sombres la nuit) : elles portent un liseré. Vérifié par `persoLisibilite.test.ts`. */
export const PEINTURES_A_LISERE: ReadonlySet<string> = new Set<string>(["blanc", "noir", "rouge", "cobalt", "jaune", "sapin", "argent", "graphite", "bordeaux", "turquoise", "bleunuit", "or"]);

/** Ce que la lisibilité ajoute à cette peinture et cette finition : la teinte du liseré, ou `null` (la peinture se détache seule). Le chromé reflète son décor : il le porte toujours. */
export const lisereDe = (peinture: string, finition: string): number | null => (finition === "chrome" || PEINTURES_A_LISERE.has(peinture) ? LISERE : null);

/** La seconde couleur « automatique » d'un deux tons : asphalte sur une caisse claire, crème sur une caisse sombre. */
export const secondeAuto = (caisse: number): number => (luminance(caisse) > 0.3 ? LIVREE.asphalte : LIVREE.creme);

/** Les deux teintes « automatiques » d'une grande livrée : celles du motif automatique (lisibles sur la caisse). */
export const teintesAuto = (caisse: number): readonly [number, number] => {
  const c = couleursMotif(caisse, 0);
  return [c.c1, c.c2];
};

/** Le numéro et son contour : clair cerclé de sombre sur une caisse sombre, l'inverse sur une caisse claire. */
export const couleursNumero = (caisse: number): readonly [number, number] => (luminance(caisse) > 0.3 ? [LIVREE.asphalte, LIVREE.creme] : [LIVREE.creme, LIVREE.asphalte]);

/** Les kits d'une voiture : ce qui peut se poser dessus (« quand le modèle s'y prête ») et, pour le numéro et les autocollants, s'il a un toit. */
export interface Compatibilite {
  aileron: boolean;
  lame: boolean;
  jupes: boolean;
  capot: boolean;
  echappement: boolean;
  toit: boolean;
}
const tout: Compatibilite = { aileron: true, lame: true, jupes: true, capot: true, echappement: true, toit: true };
export const COMPATIBILITE: Readonly<Record<ModeleId, Compatibilite>> = {
  civile: tout,
  A: tout,
  B: tout,
  C: { ...tout, capot: false }, // le capot du proto est creux entre ses ailes
  D: tout,
  E: { ...tout, capot: false }, // la muscle a déjà son bossage et son écope
  F: { ...tout, aileron: false }, // la benne du pick-up
  G: { ...tout, toit: false }, // le roadster est ouvert
  H: { aileron: false, lame: false, jupes: false, capot: false, echappement: false, toit: false }, // la monoplace : ses ailes sont sa forme
  I: { ...tout, aileron: false, capot: false }, // le fourgon
};

/** Le modèle d'une voiture du catalogue. */
export const MODELE_DE: Readonly<Record<string, ModeleId>> = { civile: "civile", fourgon: "I", evolution: "A", rallye: "D", gt: "B", roadster: "G", pickup: "F", proto: "C", muscle: "E", monoplace: "H" };

export const compatibiliteDe = (voiture: string): Compatibilite => COMPATIBILITE[MODELE_DE[voiture] ?? "civile"];
