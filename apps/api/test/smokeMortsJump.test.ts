import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { daysFromCivil, formatDay } from "@cdj/core";
import { declareFrozenGenerators, decodeReplay, replayAttempt } from "@cdj/jump-sim";
import { jumpDailyOf } from "../src/jump";
import { GRAINES_MORTS_MAX, GRAINE_MORTS, mortsFictives } from "../scripts/mortsFictives";
// Lot JC2 : les jours entre le dernier figé et la bascule vers g28 ne se génèrent pas avec ce code (la mise en production les figera) : le code courant partout, comme les autres tests d'API.
import "./calendrier";

// Lot D5 (Régression : une soixantaine de niveaux générés, plusieurs dizaines de secondes) : le choix des vies mortes du smoke de DailyJump.
// Le 04/12/2026 `api-image` est rouge : sur le niveau de ce jour, les six essais fictifs de la première graine ne meurent pas une fois, le smoke n'avait
// alors aucune vie à envoyer (« 0 acceptée(s) sur 1 », la vie forgée seule). Ce test rejoue le choix du smoke (`mortsFictives`, le même code) sur 60 jours
// depuis le 25/11 : chaque jour doit donner au moins une vie morte, et chaque vie doit être valide au rejeu — sinon le smoke échouerait ce jour-là.

const PREMIER = daysFromCivil(2026, 11, 25);
const JOURS = 60;

// Comme le smoke et le serveur : les jours figés (dossier du jeu) et leurs générateurs déclarés, sans quoi le thème des jours suivants n'est pas celui du serveur.
const figes: Record<string, unknown> = {};
const dossier = new URL("../../jump/public/levels/", import.meta.url);
for (const f of readdirSync(dossier)) {
  const d = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1];
  if (d) figes[d] = JSON.parse(readFileSync(new URL(f, dossier), "utf8"));
}
declareFrozenGenerators(Object.fromEntries(Object.entries(figes).map(([d, f]) => [d, (f as { generatorVersion?: number }).generatorVersion as number])));

describe("smoke de DailyJump : des vies mortes chaque jour (lot D5)", () => {
  it(`${JOURS} jours depuis le 25/11/2026 : au moins une mort, sous ${GRAINES_MORTS_MAX} graines`, { timeout: 600_000 }, () => {
    const sansMort: string[] = [];
    const graines = new Map<number, number>();
    for (let d = PREMIER; d < PREMIER + JOURS; d++) {
      const jour = jumpDailyOf(d, figes);
      const morts = mortsFictives(jour);
      if (!morts) {
        sansMort.push(formatDay(d));
        continue;
      }
      graines.set(morts.graine - GRAINE_MORTS, (graines.get(morts.graine - GRAINE_MORTS) ?? 0) + 1);
      expect(morts.vies.length).toBeGreaterThan(0);
      // Chaque vie envoyée est une vie qui finit par une mort quand on la rejoue (ce que le serveur vérifie).
      for (const code of morts.vies) {
        const rediff = decodeReplay(code);
        expect(replayAttempt(jour.level, rediff, jour.id).deaths.length, `${formatDay(d)} : une vie sans mort`).toBeGreaterThan(0);
      }
    }
    expect(sansMort, "jours sans aucune mort fictive").toEqual([]);
    // Le cas du 04/12 est bien couvert : il a fallu chercher une autre graine (sinon ce test ne prouverait rien du correctif).
    expect(graines.size, "graines utilisées (écart à la première)").toBeGreaterThan(1);
  });
});
