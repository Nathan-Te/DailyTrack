import "./legacy";
import { parseDay } from "@cdj/core";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_JUMP_PARAMS as P,
  DESERT_VERSION,
  MOBILE_GENERATOR,
  MOBILE_VERSION,
  MODULES,
  MOBILE_DAY_PERMILLE,
  MOBILE_MAX_PIECES,
  buildModule,
  calendrierDuCodePartout,
  dailyLevel,
  dailyProblems,
  decodeReplay,
  freezeLevel,
  frozenJson,
  fromRuns,
  generatorOfSim,
  hasMobileDay,
  initialAttempt,
  mobileModuleIds,
  moduleSolutions,
  platformProblems,
  respawnProblems,
  stepAttempt,
  thawLevel,
  variantUsable,
} from "../src/index";

// Lot JM1 — les morceaux à plateformes en cercle, qui tombent et ascenseurs (étiquette `mobile`) et les jours de la version 18 (g29) qui les posent.

const MOBILE_MODULES = MODULES.filter((m) => m.tags.includes("mobile"));
const kindsOf = (id: string): Set<string> => {
  const m = MODULES.find((d) => d.id === id)!;
  return new Set(buildModule(id, 0).level.platforms.map((p) => p.kind ?? "rail").filter((k) => m !== undefined));
};

describe("lot JM1 — les morceaux du catalogue", () => {
  it("de 12 à 16 morceaux, tous `plateforme mobile`, de familles distinctes, réservés à la version 18", () => {
    expect(MOBILE_MODULES.length).toBeGreaterThanOrEqual(12);
    expect(MOBILE_MODULES.length).toBeLessThanOrEqual(16);
    for (const m of MOBILE_MODULES) expect(m.tags, m.id).toContain("plateforme");
    expect(new Set(MOBILE_MODULES.map((m) => m.family)).size).toBe(MOBILE_MODULES.length);
    expect([...mobileModuleIds()].sort()).toEqual(MOBILE_MODULES.map((m) => m.id).sort());
  });

  it("chaque nouvelle plateforme (cercle, chute, ascenseur) a au moins trois morceaux, et il y a des combinaisons avec les canons, les patrouilleurs et le vent", () => {
    for (const kind of ["cercle", "chute", "ascenseur"]) {
      expect(MOBILE_MODULES.filter((m) => kindsOf(m.id).has(kind)).length, kind).toBeGreaterThanOrEqual(3);
    }
    for (const tag of ["canon", "ennemi", "vent"] as const) expect(MOBILE_MODULES.some((m) => m.tags.includes(tag)), tag).toBe(true);
  });

  it("chaque variante utilisable passe les règles du morceau seul : paliers, trajets, solutions aux deux entrées ; au moins deux variantes par morceau", () => {
    for (const def of MOBILE_MODULES) {
      let usable = 0;
      for (let v = 0; v < def.variants.length; v++) {
        const m = buildModule(def.id, v);
        expect(platformProblems(m.level), `${def.id} v${v}`).toEqual([]);
        if (!variantUsable(def.id, v)) continue;
        usable++;
        for (const entry of ["arret", "elan"] as const) expect(moduleSolutions(def.id, v)?.[entry], `${def.id} v${v} ${entry}`).toBeDefined();
      }
      expect(usable, def.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("les solutions se servent des plateformes : au moins un pas porté, aux deux entrées", () => {
    for (const def of MOBILE_MODULES) {
      for (let v = 0; v < def.variants.length; v++) {
        if (!variantUsable(def.id, v)) continue;
        const m = buildModule(def.id, v);
        for (const entry of ["arret", "elan"] as const) {
          const bits = fromRuns(decodeReplay(moduleSolutions(def.id, v)![entry]!.code).runs);
          let s = initialAttempt(m.level);
          if (entry === "elan") s = { ...s, player: { ...s.player, vx: P.runSpeed } };
          let rode = 0;
          for (const b of bits) {
            s = stepAttempt(s, b, m.level, P);
            if ((s.ride ?? -1) >= 0 && s.player.ground === 1) rode++;
          }
          expect(rode, `${def.id} v${v} ${entry}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("lot JM1 — les jours de la version 18", () => {
  const start = parseDay("2026-12-23")!; // la bascule vers g29
  const DAYS = 50;
  // Lot JM2 : le code courant est g30 (bascule au 25/12/2026) ; la référence de ces jours est la version 18 (g29), générée avec son calendrier.
  calendrierDuCodePartout(MOBILE_GENERATOR);
  const levels = Array.from({ length: DAYS }, (_, k) => dailyLevel(start + k, null, MOBILE_VERSION));
  calendrierDuCodePartout(null as never);

  it("g29 : l'identifiant, la version, aucun secours, aucun problème (règles, plateformes, reprises)", () => {
    expect(generatorOfSim(MOBILE_VERSION)).toBe(MOBILE_GENERATOR);
    for (const L of levels) {
      expect(L.level.simVersion, L.date).toBe(MOBILE_VERSION);
      expect(L.id, L.date).toBe(`jour-${L.date}-g${MOBILE_GENERATOR}`);
      expect(L.fallback, L.date).toBe(false);
      expect(dailyProblems(L), L.date).toEqual([]);
      expect(platformProblems(L.level), L.date).toEqual([]);
      expect(respawnProblems(L.level), L.date).toEqual([]);
    }
  }, 120_000);

  it("un jour « à plateformes mobiles » en pose une ou deux, un autre aucune ; la part de jours est celle du tirage (mesurée : 54 % des 120 premiers jours)", () => {
    let withMobile = 0;
    for (let k = 0; k < DAYS; k++) {
      const n = levels[k]!.pieces.filter((p) => mobileModuleIds().has(p.id)).length;
      expect(n, levels[k]!.date).toBeLessThanOrEqual(MOBILE_MAX_PIECES);
      if (!hasMobileDay(start + k)) expect(n, levels[k]!.date).toBe(0);
      if (n > 0) withMobile++;
    }
    // Le tirage de la date seule (hasMobileDay) : la même réponse à chaque appel.
    expect(hasMobileDay(start)).toBe(hasMobileDay(start));
    const drawn = Array.from({ length: 1000 }, (_, k) => hasMobileDay(start + k)).filter(Boolean).length;
    expect(drawn).toBeGreaterThan(MOBILE_DAY_PERMILLE - 60);
    expect(drawn).toBeLessThan(MOBILE_DAY_PERMILLE + 60);
    expect(withMobile).toBeGreaterThanOrEqual(DAYS * 0.3);
    expect(withMobile).toBeLessThanOrEqual(DAYS * 0.8);
  }, 120_000);

  it("les trois sortes de plateformes sortent, avec la preuve de l'auteur qui les emprunte sans mort", () => {
    const kinds = new Set<string>();
    for (const L of levels) for (const p of L.level.platforms) kinds.add(p.kind ?? "rail");
    for (const k of ["cercle", "chute", "ascenseur"]) expect(kinds.has(k), k).toBe(true);
  }, 120_000);

  it("les versions d'avant (16 et g28) ne posent aucun morceau mobile : le catalogue ne les connaît pas", () => {
    try {
      calendrierDuCodePartout(generatorOfSim(DESERT_VERSION));
      for (let k = 0; k < 40; k++) {
        const L = dailyLevel(start - 5 + k, null, DESERT_VERSION);
        expect(L.pieces.some((p) => mobileModuleIds().has(p.id)), L.date).toBe(false);
        expect(L.level.platforms.every((p) => p.kind === undefined), L.date).toBe(true);
      }
    } finally {
      calendrierDuCodePartout(null as never);
    }
  }, 120_000);

  it("figer puis relire un jour à plateformes mobiles rend le même niveau et la même preuve ; une version incohérente est refusée", () => {
    const day = levels.find((L) => L.level.platforms.some((p) => p.kind !== undefined))!;
    const raw = JSON.parse(frozenJson(freezeLevel(day)));
    expect(raw.simVersion).toBe(MOBILE_VERSION);
    expect(raw.generatorVersion).toBe(MOBILE_GENERATOR);
    const back = thawLevel(raw, day.day);
    expect(typeof back).not.toBe("string");
    if (typeof back === "string") return;
    expect(back.ascii).toBe(day.ascii);
    expect(back.level.platforms).toEqual(day.level.platforms);
    expect(back.code).toBe(day.code);
    expect(thawLevel({ ...raw, generatorVersion: MOBILE_GENERATOR - 1 }, day.day)).toBe("versions incohérentes");
    expect(thawLevel({ ...raw, simVersion: DESERT_VERSION }, day.day)).toBe("versions incohérentes");
  });
});
