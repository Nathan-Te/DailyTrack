import type { Level } from "@cdj/jump-sim";
import { chargerNiveauxDuMonde, chargerRegistre, degelerNiveauCampagne, parsePlace } from "@cdj/jump-sim/src/campagne";

// Les vrais niveaux de la campagne en Forêt (monde 1) et en Néon (monde 5), pour les tests du dessin (lot DA5).
const registre = await chargerRegistre();
const mondes = new Map([0, 4].map((m) => [m, chargerNiveauxDuMonde(m)] as const));
const figes = new Map(await Promise.all([...mondes].map(async ([m, p]) => [m, (await p)!] as const)));

export function niveauDeCampagne(id: string): Level {
  const p = parsePlace(id)!;
  const n = degelerNiveauCampagne(p, registre.mondes[p.monde]!.niveaux[p.niveau]!, figes.get(p.monde)!.niveaux[p.niveau]!);
  if (typeof n === "string") throw new Error(`${id} : ${n}`);
  return n.level;
}
