import { afterEach, describe, expect, it } from "vitest";
import { parseDay } from "@cdj/core";
import {
  BASCULES_GENERATEUR,
  CANNON_VERSION,
  DESERT_VERSION,
  GRAVITY_VERSION, HAZARD_VERSION, MOBILE_VERSION,
  CHECKPOINT_ZONE_VERSION,
  GenerateurDuJourError,
  JUMP_GENERATOR_VERSION,
  PREMIER_JOUR_JUMP,
  calendrierDuCodePartout,
  calendrierPourLesTests,
  dailyLevel,
  generateurDuJour,
  problemesDuCalendrier,
  verifierGenerateurDuJour,
} from "../src/index";
import { CALENDRIER_ECHELONNE } from "./calendrierEchelonne";

// Lot 33 (incident du 06/11/2026) — le calendrier des bascules du générateur : un jour se génère avec le générateur actif à sa date, jamais avec un plus récent.

const jour = (d: string): number => parseDay(d)!;
afterEach(() => calendrierPourLesTests(null));

describe("calendrier des bascules du générateur", () => {
  it("celui du code est cohérent : croissant, et sa dernière entrée est le générateur du code", () => {
    expect(problemesDuCalendrier(BASCULES_GENERATEUR)).toEqual([]);
    expect(BASCULES_GENERATEUR.at(-1)!.generateur).toBe(JUMP_GENERATOR_VERSION);
  });

  it("chaque entrée du calendrier vaut de sa date (comprise) à la suivante (exclue) : le générateur du code seulement à partir de la dernière", () => {
    BASCULES_GENERATEUR.forEach((b, i) => {
      const du = i === 0 ? PREMIER_JOUR_JUMP : jour(b.depuis);
      const suivante = BASCULES_GENERATEUR[i + 1];
      const au = suivante ? jour(suivante.depuis) : du + 90;
      for (let d = du; d < au; d++) expect(generateurDuJour(d), `${b.depuis} + ${d - du}`).toBe(b.generateur);
    });
  });

  it("`calendrierDuCodePartout` (tests et outils) rend le générateur du code à tous les jours, et seulement pour eux", () => {
    try {
      calendrierDuCodePartout();
      for (let d = PREMIER_JOUR_JUMP; d < PREMIER_JOUR_JUMP + 90; d++) expect(generateurDuJour(d)).toBe(JUMP_GENERATOR_VERSION);
    } finally {
      calendrierPourLesTests(null);
    }
  });

  it("une entrée vaut de sa date (comprise) à la suivante (exclue) ; avant la première, celle de la première", () => {
    const cal = [
      { depuis: "2026-10-16", generateur: 25 },
      { depuis: "2026-11-08", generateur: 26 },
    ];
    expect(generateurDuJour(jour("2026-10-01"), cal)).toBe(25);
    expect(generateurDuJour(jour("2026-11-07"), cal)).toBe(25);
    expect(generateurDuJour(jour("2026-11-08"), cal)).toBe(26);
    expect(generateurDuJour(jour("2027-01-01"), cal)).toBe(26);
  });

  it("refuse un calendrier vide, une date illisible, des dates ou des générateurs qui ne croissent pas, une dernière entrée qui n'est pas le code", () => {
    expect(problemesDuCalendrier([])).toHaveLength(1);
    expect(problemesDuCalendrier([{ depuis: "demain", generateur: 26 }], 26)).toEqual([expect.stringContaining("illisible")]);
    expect(problemesDuCalendrier([{ depuis: "2026-11-08", generateur: 25 }, { depuis: "2026-11-08", generateur: 26 }], 26)).toEqual([expect.stringContaining("ne vient pas après")]);
    expect(problemesDuCalendrier([{ depuis: "2026-11-01", generateur: 26 }, { depuis: "2026-11-08", generateur: 26 }], 26)).toEqual([expect.stringContaining("ne dépasse pas")]);
    expect(problemesDuCalendrier([{ depuis: "2026-11-01", generateur: 25 }], 26)).toEqual([expect.stringContaining("la dernière entrée est g25")]);
  });
});

describe("un jour ne se génère pas avec un générateur plus récent que celui de sa date", () => {
  it("l'incident : un générateur g27 déployé alors qu'aujourd'hui n'est pas figé ne génère ni aujourd'hui ni aucun jour passé", () => {
    // Le 06/11/2026 : le code déployé est g27, qui n'entre en vigueur que demain (07/11). Aujourd'hui (06/11) et les jours passés sans fichier figé NE SE GÉNÈRENT PAS (g26 les a servis).
    calendrierPourLesTests([
      { depuis: "2026-10-16", generateur: 26 },
      { depuis: "2026-11-07", generateur: 27 },
    ]);
    for (const d of ["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"]) {
      expect(() => verifierGenerateurDuJour(jour(d), 27), d).toThrow(GenerateurDuJourError);
    }
    expect(() => verifierGenerateurDuJour(jour("2026-11-07"), 27)).not.toThrow();
    expect(() => verifierGenerateurDuJour(jour("2026-11-30"), 27)).not.toThrow();
    // Et le code g26 d'avant ne génère pas les jours de g27.
    expect(() => verifierGenerateurDuJour(jour("2026-11-07"), 26)).toThrow(GenerateurDuJourError);
  });

  it("dailyLevel s'arrête (au lieu de servir un autre niveau) pour un jour d'un générateur que ce code ne rend pas, et génère ceux de son générateur", () => {
    calendrierPourLesTests([
      { depuis: "2026-10-16", generateur: JUMP_GENERATOR_VERSION - 1 },
      { depuis: "2026-11-07", generateur: JUMP_GENERATOR_VERSION },
    ]);
    const erreur = (() => {
      try {
        dailyLevel(jour("2026-11-06"));
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect(erreur).toBeInstanceOf(GenerateurDuJourError);
    expect((erreur as GenerateurDuJourError).attendu).toBe(JUMP_GENERATOR_VERSION - 1);
    expect(() => dailyLevel(jour("2026-11-07"))).not.toThrow();
  });

  it("lot JC1 : la version 14 (g26) se rend encore pour les jours de g26 après la bascule vers g27, et refuse ceux de g27 ; la version 15 refuse ceux de g26", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g27 = parseDay(CALENDRIER_ECHELONNE.at(-6)!.depuis)!;
    expect(() => dailyLevel(g27 - 1, null, CHECKPOINT_ZONE_VERSION)).not.toThrow();
    expect(() => dailyLevel(g27, null, CHECKPOINT_ZONE_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g27 - 1, null, CANNON_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g27, null, CANNON_VERSION)).not.toThrow();
  });

  it("lot JC2 : la version 15 (g27) se rend encore pour les jours de g27 après la bascule vers g28, et refuse ceux de g28 ; la version 16 refuse ceux de g27", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g28 = parseDay(CALENDRIER_ECHELONNE.at(-5)!.depuis)!;
    expect(() => dailyLevel(g28 - 1, null, CANNON_VERSION)).not.toThrow();
    expect(() => dailyLevel(g28, null, CANNON_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g28 - 1, null, DESERT_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g28, null, DESERT_VERSION)).not.toThrow();
  });

  it("lot JM1 : la version 16 (g28) se rend encore pour les jours de g28 après la bascule vers g29, et refuse ceux de g29 ; la version 18 refuse ceux de g28", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g29 = parseDay(CALENDRIER_ECHELONNE.at(-4)!.depuis)!;
    expect(() => dailyLevel(g29 - 1, null, DESERT_VERSION)).not.toThrow();
    expect(() => dailyLevel(g29, null, DESERT_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g29 - 1, null, MOBILE_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g29, null, MOBILE_VERSION)).not.toThrow();
  });

  it("lot JM2 : la version 18 (g29) se rend encore pour les jours de g29 après la bascule vers g30, et refuse ceux de g30 ; la version 19 refuse ceux de g29", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g30 = parseDay(CALENDRIER_ECHELONNE.at(-3)!.depuis)!;
    expect(() => dailyLevel(g30 - 1, null, MOBILE_VERSION)).not.toThrow();
    expect(() => dailyLevel(g30, null, MOBILE_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g30 - 1, null, GRAVITY_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g30, null, GRAVITY_VERSION)).not.toThrow();
  });

  it("lot JM3 : la version 19 (g30) se rend encore pour les jours de g30 après la bascule vers g31, et refuse ceux de g31 ; la version 20 refuse ceux de g30", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g31 = parseDay(CALENDRIER_ECHELONNE.at(-2)!.depuis)!;
    expect(() => dailyLevel(g31 - 1, null, GRAVITY_VERSION)).not.toThrow();
    expect(() => dailyLevel(g31, null, GRAVITY_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g31 - 1, null, HAZARD_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g31, null, HAZARD_VERSION)).not.toThrow();
  });

  it("lot JM4 : la version 20 (g31) se rend encore pour les jours de g31 après la bascule vers g32, et refuse ceux de g32 ; la version 21 refuse ceux de g31", () => {
    calendrierPourLesTests(CALENDRIER_ECHELONNE);
    const g32 = parseDay(CALENDRIER_ECHELONNE.at(-1)!.depuis)!;
    expect(() => dailyLevel(g32 - 1, null, HAZARD_VERSION)).not.toThrow();
    expect(() => dailyLevel(g32, null, HAZARD_VERSION)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g32 - 1)).toThrow(GenerateurDuJourError);
    expect(() => dailyLevel(g32)).not.toThrow();
  });

  it("les références des versions d'avant (simVersion < 14) sont des rendus à part : le calendrier ne les concerne pas", () => {
    calendrierPourLesTests([{ depuis: "2026-10-16", generateur: JUMP_GENERATOR_VERSION - 1 }, { depuis: "2099-01-01", generateur: JUMP_GENERATOR_VERSION }]);
    expect(() => dailyLevel(jour("2026-10-20"), null, CHECKPOINT_ZONE_VERSION - 1)).not.toThrow();
  });
});
