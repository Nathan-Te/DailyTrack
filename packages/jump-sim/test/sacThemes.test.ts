import "./legacy";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { daysFromCivil, formatDay, parseDay } from "@cdj/core";
import {
  JUMP_GENERATOR_SAC,
  JUMP_GENERATOR_VERSION,
  JUMP_THEME_NAMES,
  calendrierPourLesTests,
  DESERT_GENERATOR,
  DESERT_VERSION,
  generateurDuJour,
  PREMIER_JOUR_JUMP,
  declareFrozenGenerators,
  declareOldFrozenDays,
  jumpThemeAncien,
  jumpThemeForDay,
  jumpThemeOfGenerator,
  jumpThemeOfSim,
  thawLevel,
} from "../src/index";

// Lot JC2 : le Désert entre dans le sac avec g28 (six thèmes) ; chaque propriété se vérifie sur les deux règles (cinq : g23 à g27 ; six : depuis g28).
// Lot V1 (plateforme) : le sac de thèmes de Jump (cinq thèmes, cycles de cinq jours). La règle commune est testée dans `packages/core/test/sacThemes.test.ts` ; ici ce qui est propre
// à Jump : les cinq thèmes, les jours figés d'avant (leur générateur dit leur thème), le premier jour du sac, et le thème de chaque niveau figé du dépôt.

const D0 = daysFromCivil(2026, 11, 20);
/** Les deux règles du sac : ses thèmes, un générateur qui la suit, un premier jour d'observation et le générateur des jours figés juste avant elle. */
const REGLES = [
  { nom: "cinq thèmes (g23 à g27)", themes: JUMP_THEME_NAMES.slice(0, 5), generateur: 27, debut: D0, figeAvant: 22 },
  { nom: "six thèmes (g28, lot JC2 : le Désert)", themes: [...JUMP_THEME_NAMES], generateur: DESERT_GENERATOR, debut: daysFromCivil(2027, 1, 4), figeAvant: DESERT_GENERATOR - 1 },
] as const;
type Regle = (typeof REGLES)[number];
const suite = (r: Regle, depuis: number, jours: number): string[] => Array.from({ length: jours }, (_, i) => jumpThemeOfGenerator(depuis + i, r.generateur));
const ecartMax = (r: Regle, s: readonly string[]): number => {
  let max = 0;
  for (const t of r.themes) {
    let dernier = -1;
    s.forEach((x, i) => {
      if (x !== t) return;
      if (dernier >= 0) max = Math.max(max, i - dernier);
      dernier = i;
    });
  }
  return max;
};

afterEach(() => {
  declareOldFrozenDays([]);
  calendrierPourLesTests(null);
});

describe("le sac de thèmes de Jump (lot V1)", () => {
  it("un sac demande au moins cinq thèmes (la jonction de cycles n'a pas toujours de solution sinon ; le code ne le vérifie pas à l'exécution)", () => {
    for (const r of REGLES) expect(r.themes.length).toBeGreaterThanOrEqual(5);
  });

  it("le générateur g23 est celui du sac ; la simulation ne change pas", () => {
    expect(JUMP_GENERATOR_SAC).toBe(23);
    // Lot 30 : g24 (le maintien minimal du saut) suit ; g23 reste le dernier générateur de la version 12 (`THEME_BAG_GENERATOR`).
    expect(JUMP_GENERATOR_VERSION).toBeGreaterThanOrEqual(JUMP_GENERATOR_SAC);
  });

  describe.each(REGLES)("$nom", (r) => {
    const n = r.themes.length;

    it("365 jours : 0 répétition d'un jour à l'autre, 0 alternance A B A, tous les thèmes, aucun ne tarde plus de 2n − 1 jours", () => {
      const s = suite(r, r.debut, 365);
      expect(s.filter((x, i) => i > 0 && x === s[i - 1])).toEqual([]);
      expect(s.filter((x, i) => i > 1 && x === s[i - 2])).toEqual([]);
      expect(new Set(s).size).toBe(n);
      expect(ecartMax(r, s)).toBeLessThanOrEqual(2 * n - 1);
    });

    it("chaque cycle de n jours (alignés sur le numéro de jour) contient tous les thèmes, chacun une fois", () => {
      const debut = Math.ceil(r.debut / n) * n;
      for (let c = 0; c < 70; c++) expect([...suite(r, debut + c * n, n)].sort(), `cycle ${c}`).toEqual([...r.themes].sort());
    });

    it("la jonction de deux cycles : le dernier thème d'un cycle ne revient pas avant le 3ᵉ jour du suivant, l'avant-dernier pas le 1ᵉʳ", () => {
      const debut = Math.ceil(r.debut / n) * n;
      for (let c = 0; c < 400; c++) {
        const avant = suite(r, debut + c * n, n);
        const apres = suite(r, debut + (c + 1) * n, n);
        expect(apres.indexOf(avant[n - 1]!), `cycle ${c + 1}`).toBeGreaterThanOrEqual(2);
        expect(apres[0]).not.toBe(avant[n - 2]);
      }
    });

    it("la jonction avec le dernier jour figé : à chaque position possible du premier jour du sac, ni répétition ni A B A avec les jours figés d'avant (leur thème est celui de leur règle)", () => {
      for (let decalage = 0; decalage < 4 * n; decalage++) {
        for (let k = 0; k < 20; k++) {
          const premier = r.debut + decalage + k * 13 * n; // le premier jour de la règle
          // Le sac à cinq a commencé après des jours figés d'un générateur d'avant : leurs fichiers le disent. Le sac à six commence à une bascule du calendrier : la veille est à cinq thèmes.
          if (r.generateur === DESERT_GENERATOR) calendrierPourLesTests([{ depuis: "2026-10-16", generateur: r.figeAvant }, { depuis: formatDay(premier), generateur: r.generateur }]);
          else declareFrozenGenerators(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [formatDay(premier - 1 - i), r.figeAvant])));
          const veille = jumpThemeForDay(premier - 1);
          const avantVeille = jumpThemeForDay(premier - 2);
          expect(veille, formatDay(premier - 1)).toBe(jumpThemeOfGenerator(premier - 1, r.figeAvant));
          expect(avantVeille, formatDay(premier - 2)).toBe(jumpThemeOfGenerator(premier - 2, r.figeAvant));
          const s = suite(r, premier, 60);
          expect(s[0], `le premier jour répète la veille (${formatDay(premier)})`).not.toBe(veille);
          expect(s[0], `A B A (${formatDay(premier)})`).not.toBe(avantVeille);
          expect(s[1], `le deuxième jour répète la veille du premier (${formatDay(premier)})`).not.toBe(veille);
          expect(s[1]).not.toBe(s[0]);
          expect(s.filter((x, i) => i > 0 && x === s[i - 1])).toEqual([]);
          expect(s.filter((x, i) => i > 1 && x === s[i - 2])).toEqual([]);
          expect(ecartMax(r, s)).toBeLessThanOrEqual(2 * n - 1);
        }
      }
    });
  });

  it("un jour figé par un générateur du sac (g23 et plus) n'est pas « ancien » : il suit le sac ; un jour figé en g22 garde l'ancienne règle", () => {
    declareFrozenGenerators({ [formatDay(D0)]: 22, [formatDay(D0 + 1)]: JUMP_GENERATOR_SAC, [formatDay(D0 + 2)]: JUMP_GENERATOR_SAC + 1 });
    expect(jumpThemeForDay(D0)).toBe(jumpThemeAncien(D0));
    // D0 + 1 est le premier jour du sac : il évite le thème de la veille figée.
    expect(jumpThemeForDay(D0 + 1)).not.toBe(jumpThemeAncien(D0));
    expect(jumpThemeForDay(D0 + 2)).not.toBe(jumpThemeForDay(D0 + 1));
  });

  it("la version de la simulation et le générateur du niveau choisissent la règle : l'ancienne avant la version 12 et avant g23, le sac à cinq jusqu'à g27, à six ensuite", () => {
    for (let d = D0; d < D0 + 120; d++) {
      expect(jumpThemeOfSim(d, 11), formatDay(d)).toBe(jumpThemeAncien(d));
      expect(jumpThemeOfSim(d, 12), formatDay(d)).toBe(jumpThemeOfGenerator(d, 23));
      expect(jumpThemeOfSim(d, DESERT_VERSION - 1), formatDay(d)).toBe(jumpThemeOfGenerator(d, 23));
      expect(jumpThemeOfSim(d, DESERT_VERSION), formatDay(d)).toBe(jumpThemeOfGenerator(d, DESERT_GENERATOR));
      expect(jumpThemeOfGenerator(d, 22), formatDay(d)).toBe(jumpThemeAncien(d));
      expect(jumpThemeForDay(d), formatDay(d)).toBe(jumpThemeOfGenerator(d, generateurDuJour(d) >= DESERT_GENERATOR ? DESERT_GENERATOR : 23));
    }
  });

  it("chaque niveau figé du dépôt se relit avec le thème de son générateur : l'ancienne règle pour g22 et avant, le sac sinon (aucun jour servi ne change)", () => {
    const dossier = join(import.meta.dirname, "../../../apps/jump/public/levels");
    const fichiers = readdirSync(dossier).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f));
    expect(fichiers.length).toBeGreaterThan(0);
    const anciens: string[] = [];
    for (const f of fichiers) {
      const raw = JSON.parse(readFileSync(join(dossier, f), "utf8")) as { generatorVersion: number };
      if (raw.generatorVersion < JUMP_GENERATOR_SAC) anciens.push(f.slice(0, 10));
      const jour = parseDay(f.slice(0, 10))!;
      const niveau = thawLevel(raw, jour);
      expect(typeof niveau, f).not.toBe("string");
      if (typeof niveau === "string") continue;
      // Un jour figé garde le thème de SON générateur : les 21 et 22/12 sont de l'ère g28 du calendrier mais figés avec le code en production (g26, lot JM1), donc au sac à cinq.
      expect(niveau.theme, f).toBe(raw.generatorVersion < JUMP_GENERATOR_SAC ? jumpThemeAncien(jour) : jumpThemeOfGenerator(jour, raw.generatorVersion >= DESERT_GENERATOR ? DESERT_GENERATOR : 23));
    }
    // Déclarés comme le fait le jeu (la construction) et le serveur : la page, l'archive et la palette de ces jours-là gardent leur thème.
    declareOldFrozenDays(anciens);
    for (const f of fichiers) {
      const raw = JSON.parse(readFileSync(join(dossier, f), "utf8")) as { generatorVersion: number };
      if (raw.generatorVersion < JUMP_GENERATOR_SAC) expect(jumpThemeForDay(parseDay(f.slice(0, 10))!), f).toBe(jumpThemeAncien(parseDay(f.slice(0, 10))!));
    }
  });

  it("le premier jour de la liste du dépôt n'est pas touché : PREMIER_JOUR_JUMP garde son ancien thème une fois déclaré", () => {
    declareOldFrozenDays([formatDay(PREMIER_JOUR_JUMP)]);
    expect(jumpThemeForDay(PREMIER_JOUR_JUMP)).toBe(jumpThemeAncien(PREMIER_JOUR_JUMP));
  });
});
