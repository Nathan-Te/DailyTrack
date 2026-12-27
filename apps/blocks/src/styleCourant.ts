import type { StyleJouet } from "./jouets";

// Lot DA3 — le style « jouets » de la partie en cours, posé par `corps.ts` avant la scène (`null` : sur la production tant que le style n'y est pas, ou s'il n'a pas pu se charger). Le module lui-même est à la demande.
let courant: StyleJouet | null = null;
export const styleCourant = (): StyleJouet | null => courant;
export function poserStyle(s: StyleJouet | null): void {
  courant = s;
}
