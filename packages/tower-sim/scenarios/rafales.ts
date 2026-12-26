// Lot T10 — pour VOIR ce que font les rafales (`?scenario=mat` et `?scenario=large`, hors production) : deux tours déjà montées, de même masse (douze pièces), et la même rafale — la même force, celle qu'une tour de 30 m
// reçoit — après la première pièce posée. Le mât (une seule colonne, 30 m) s'abat ; la tour large (8 m, chaque rang à cheval sur le précédent) ne bronche pas. Ni palier, ni date, ni hasard.
import type { PieceKind } from "../lab/interface";
import type { PieceDepart, Scenario } from "../src/partie";
import { forceDeRafale, PARAMS_RAFALES, type Rafale } from "../src/rafales";

const force = forceDeRafale(30_000, PARAMS_RAFALES);
const PIECES = [..."OILJTOSZIO"] as PieceKind[];
const RAFALES: readonly Rafale[] = [
  { apres: 1, sens: 1, force },
  { apres: 5, sens: -1, force },
  { apres: PIECES.length, sens: 1, force },
];

/** Bords gauche et bas, en mètres. */
const O = (x: number, y: number): PieceDepart => ({ kind: "O", rot: 0, x8: (x + 1) * 8, y8: (y + 1) * 8 });
const I = (x: number, y: number): PieceDepart => ({ kind: "I", rot: 0, x8: (x + 2) * 8, y8: y * 8 + 4 });
const rang = (y: number, i: number): PieceDepart[] => (i % 2 === 0 ? [I(-3, y), I(-3, y + 1), O(1, y)] : [O(-3, y), I(-1, y), I(-1, y + 1)]);

/** Le mât : neuf carrés et trois bâtons debout (2 et 4 m) : 30 m de haut, douze pièces, une seule colonne — ce qu'un joueur montait jusqu'à cent mètres avant la simulation 6. */
const mat = (): PieceDepart[] => {
  let y = 0;
  return [..."OOIOOIOOIOOO"].map((k) => {
    const d: PieceDepart = k === "O" ? O(-1, y) : { kind: "I", rot: 1, x8: 0, y8: (y + 2) * 8 };
    y += k === "O" ? 2 : 4;
    return d;
  });
};

export const SCENARIO_MAT: Scenario = { nom: "mat", pieces: PIECES, plateformeDemi8: 24, rafales: RAFALES, depart: mat() };
/** La tour large : les mêmes douze pièces de quatre cases (quatre rangs de deux mètres), 8 m de haut sur 6 m de large. */
export const SCENARIO_LARGE: Scenario = { nom: "large", pieces: PIECES, plateformeDemi8: 24, rafales: RAFALES, depart: Array.from({ length: 4 }, (_, i) => rang(2 * i, i)).flat() };
