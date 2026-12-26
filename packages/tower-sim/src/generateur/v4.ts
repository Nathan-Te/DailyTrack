// Lot T10 — générateur du contenu du jour, version 4 : la version 3 (sa suite, sa plateforme, ses paliers, son thème, son tirage), sur sa propre graine, et **les rafales du jour** : leur rythme et leur sens, les
// mêmes pour tous. Ce fichier ne change plus une fois qu'un jour servi l'a utilisé.
import { mixSeed, Rng } from "@cdj/core";
import { PALIERS_METRES_V3 } from "../paliers";
import type { Rafale } from "../rafales";
import { themeDuJour } from "../themes";
import type { Contenu } from "./index";
import { corpsDuJour, NB_PIECES } from "./v1";

const SUJET_RAFALES = 5;

/** Les rafales d'un jour : toutes les cinq pièces, une pièce plus tôt ou plus tard selon le jour, chacune d'abord d'un côté tiré ; la dernière après la dernière pièce (la précédente l'est d'au moins quatre). */
export function tirerRafales(graine: number, total: number = NB_PIECES): Rafale[] {
  const rng = new Rng(graine);
  const sens = (): 1 | -1 => (rng.int(2) === 0 ? -1 : 1);
  const sortie: Rafale[] = [];
  for (let n = 5; n <= total - 5; n += 5) sortie.push({ apres: n + rng.int(3) - 1, sens: sens() });
  sortie.push({ apres: total, sens: sens() });
  return sortie;
}

export const dailyTowerV4 = (jour: number, tirage: number): Contenu => {
  const graine = mixSeed(mixSeed(jour, 0x70e14), 0x7a11 + tirage);
  return { ...corpsDuJour(jour, graine, PALIERS_METRES_V3), rafales: tirerRafales(mixSeed(graine, SUJET_RAFALES)), g: 4, tirage, theme: themeDuJour(jour) };
};
