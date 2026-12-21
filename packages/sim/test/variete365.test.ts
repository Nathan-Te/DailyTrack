import { describe, expect, it } from "vitest";
import { auteurMaxMs, AUTHOR_MIN_MS, GENERATOR_VERSION, dailyCircuit, daysFromCivil, formatDay } from "../src/index";

// Lot V2 (Track) : la validité du générateur v21 sur 365 graines (un an de jours, loin devant : le registre ne les nommera pas avant longtemps, la version est imposée).
// Le pilote de l'auteur finit chacun des 365 circuits (jamais le circuit de secours), dans la fenêtre de 30 à 40 s.
// Lot TT2 : la **mesure du temps de génération** n'est plus ici (une durée mesurée sur une machine de CI partagée n'est pas un test fiable : elle avait échoué sur TCG11c,
// TCG11d et TT1b) ; elle est dans `variete365-temps.test.ts` (famille Régression : la nuit et la CI complète) et dans `npm run measure:generator`. C'est un rangement : les
// limites sont les mêmes, le contenu ci-dessous reste dans l'Essentiel.
const DEBUT = daysFromCivil(2029, 1, 1);

describe("générateur v21 : 365 graines", () => {
  it("le pilote de l'auteur finit 365 circuits sur 365, dans la fenêtre 30–40 s (44 s un jour à mécanique, v26)", { timeout: 900_000 }, () => {
    const secours: string[] = [];
    for (let i = 0; i < 365; i++) {
      const c = dailyCircuit(DEBUT + i, 0, null, GENERATOR_VERSION);
      if (c.fallback) secours.push(formatDay(c.day));
      else {
        expect(c.authorMs, c.date).toBeGreaterThanOrEqual(AUTHOR_MIN_MS);
        expect(c.authorMs, c.date).toBeLessThanOrEqual(auteurMaxMs(c.day, GENERATOR_VERSION));
      }
    }
    expect(secours).toEqual([]);
  });
});
