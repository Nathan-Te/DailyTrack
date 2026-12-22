import { DEATH_BOULDER, DEATH_FLYER, DEATH_HOPPER, DEATH_NAMES, DEATH_SPIKY } from "@cdj/jump-sim";
import { describe, expect, it } from "vitest";
import { buildDeathMap, type StoredLife } from "../src/jumpLives";

// Lot JM3 : le Carnage compte les nouvelles morts (volant, sauteur, épineux, boulet qui roule) comme les autres : la carte des morts les agrège par tuile avec leur cause.
// Les causes elles-mêmes (et un sol en chaîne, où l'on meurt d'une « chute ») sont vérifiées dans `packages/jump-sim/test/ennemisDangers.test.ts`.

describe("le Carnage et les ennemis et dangers nouveaux (lot JM3)", () => {
  it("chaque nouvelle cause est comptée par la carte des morts, avec son nom", () => {
    const causes = [DEATH_FLYER, DEATH_HOPPER, DEATH_SPIKY, DEATH_BOULDER];
    expect(causes.map((c) => DEATH_NAMES[c])).toEqual(["volant", "sauteur", "épineux", "rocher"]);
    const lives: StoredLife[] = causes.flatMap((c, i): StoredLife[] => [
      [`a${i}`, 3 + i, 6, c, 0, "r"],
      [`b${i}`, 3 + i, 6, c, 0, "r"],
    ]);
    const map = buildDeathMap([{ lives }]);
    expect(map.deaths).toBe(8);
    expect(map.tiles).toEqual(causes.map((c, i) => [3 + i, 6, 2, c]));
  });
});
