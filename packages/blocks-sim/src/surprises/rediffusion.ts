import { decoderEnveloppe, encoderEnveloppe } from "@cdj/core/enveloppe";
import { BLOCKS_GENERATOR_VERSION } from "../constantes";
import type { Contenu } from "../generateur";
import { ErreurRejeu, type Resultat } from "../partie";
import { octetsDeConfig, PartieSurprises } from "./partie";
import { BLOCKS_SURPRISES_VERSION, type ConfigSurprises, configSurprises } from "./regles";
import { DEPART_CHAINE, NOM_CHAINE } from "./scenario";

// La rediffusion d'une partie avec surprises : l'enveloppe commune, sous sa propre version de règles, et pour charge la configuration (4 octets) puis les actions (`partie.ts`). Le serveur du jeu ne connaît pas cette version : il la refuse.
const MAX_CARACTERES = 12000;

export const enregistrerSurprises = (contenu: Contenu, config: ConfigSurprises, actions: readonly number[]): string =>
  encoderEnveloppe({ sim: BLOCKS_SURPRISES_VERSION, g: contenu.g, contenu: contenu.scenario !== undefined ? { scenario: contenu.scenario } : { jour: contenu.jour }, charge: [...octetsDeConfig(config), ...actions] });

/** Rejoue une partie avec surprises sur le contenu donné ; lève `ErreurRejeu` (ou l'erreur de l'enveloppe) si elle n'est pas valide. */
export function rejouerSurprises(contenu: Contenu, texte: string): Resultat {
  const { charge } = decoderEnveloppe(texte, { maxCaracteres: MAX_CARACTERES, sims: [BLOCKS_SURPRISES_VERSION], generateurs: [BLOCKS_GENERATOR_VERSION] });
  const p = new PartieSurprises(contenu, configSurprises(charge[0]! | (charge[1]! << 8), charge[2]!, charge[3]!), contenu.scenario === NOM_CHAINE ? { cases: DEPART_CHAINE } : {});
  for (let i = 4; i < charge.length; ) {
    if (p.finie) throw new ErreurRejeu("apres_la_fin", `octet ${i} après la fin de la partie`);
    i = p.jouerOctets(charge, i);
    if (i < 0) throw new ErreurRejeu("action_illegale", "action illégale");
  }
  const r = p.resultat();
  if (r === null) throw new ErreurRejeu("non_terminee", "la partie n'est pas terminée");
  return r;
}
