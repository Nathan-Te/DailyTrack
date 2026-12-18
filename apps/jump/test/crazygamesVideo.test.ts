import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { JUMP_THEME_NAMES } from "@cdj/jump-sim";
import { PAS_PAR_IMAGE, choisirLesPassages, dureeTotale, images, joursFiges, noterLesPas, verifierMontage, type Montage } from "../crazygames/video/choisir";

// Lot CG2 (plateforme) — les vidéos d'aperçu de CrazyGames : le choix des passages et la vérification du fichier de montage (`crazygames/jump/video/montage.json`).
// Le rendu lui-même (Chromium, ffmpeg) est un outil hors CI : `npm run crazygames:video -- jump`, workflow « Vidéos CrazyGames ».
const racine = join(import.meta.dirname, "../../..");
const dossier = join(racine, "apps/jump/public/levels");
const fichiers = new Map(
  readdirSync(dossier)
    .map((f) => /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1])
    .filter((d): d is string => d !== undefined)
    .map((d) => [d, JSON.parse(readFileSync(join(dossier, `${d}.json`), "utf8")) as unknown]),
);
const dates = [...fichiers.keys()].sort();
// « Aujourd'hui » pris parmi les jours figés du dépôt (jamais une date du calendrier en dur) : assez loin pour que chaque thème ait des jours passés.
const aujourdhui = dates[Math.min(dates.length - 1, 30)]!;
const jours = joursFiges(fichiers, aujourdhui);
const pas = new Map(jours.map((j) => [j.date, j.pas]));

describe("vidéos CrazyGames : le choix des passages (lot CG2)", () => {
  const choix = choisirLesPassages(jours);

  it("un passage par thème, dans l'ordre, d'un jour passé et figé, dans la rediffusion de l'auteur, sans mort", () => {
    // Lot JC2 : un thème sans aucun jour passé et figé (le Désert avant sa mise en production) n'est pas monté ; les cinq d'avant le sont toujours.
    const presents = JUMP_THEME_NAMES.filter((t) => jours.some((j) => j.theme === t));
    expect(presents).toEqual(expect.arrayContaining(["foret", "usine", "glace", "nuit", "neon"]));
    expect(choix.passages.map((p) => p.theme)).toEqual(presents);
    for (const p of choix.passages) {
      expect(p.jour < aujourdhui).toBe(true);
      const j = jours.find((x) => x.date === p.jour)!;
      expect(j.theme).toBe(p.theme);
      const n = images(p.duree) * PAS_PAR_IMAGE;
      expect(p.debut % 2).toBe(0);
      expect(p.debut + n).toBeLessThanOrEqual(j.pas);
      expect(noterLesPas(j).slice(p.debut, p.debut + n).some((x) => x.mort)).toBe(false);
    }
    expect(verifierMontage(choix, pas, aujourdhui)).toEqual([]);
  });

  it("18 s en tout (couverture 0,7 s, fondu 0,3 s), déterministe", () => {
    expect(dureeTotale(choix)).toBe(18);
    expect(choix.couverture).toEqual({ fixe: 0.7, fondu: 0.3 });
    expect(choisirLesPassages(jours)).toEqual(choix);
  });

  it("lot JC2 : dès qu'un jour de Désert est figé, il a son passage et le montage reste à 18 s", () => {
    const desert = { ...jours[0]!, date: jours[0]!.date, theme: "desert" as const };
    const six = choisirLesPassages([...jours, desert]);
    expect(six.passages.map((p) => p.theme)).toEqual([...JUMP_THEME_NAMES]);
    expect(dureeTotale(six)).toBe(18);
  });

  it("refuse le niveau du jour, un niveau à venir, un jour non figé, un passage trop long et une durée hors des 15 à 20 s", () => {
    const avec = (p: Partial<Montage["passages"][number]>, m: Partial<Montage> = {}): Montage => ({ ...choix, ...m, passages: [{ ...choix.passages[0]!, ...p }, ...choix.passages.slice(1)] });
    expect(verifierMontage(avec({ jour: aujourdhui }), pas, aujourdhui).join()).toMatch(/pas un jour passé/);
    expect(verifierMontage(avec({ jour: "2099-01-01" }), pas, aujourdhui).join()).toMatch(/pas un jour passé/);
    expect(verifierMontage(avec({ jour: "2020-01-01" }), pas, aujourdhui).join()).toMatch(/pas un jour figé/);
    expect(verifierMontage(avec({ debut: 1e6 }), pas, aujourdhui).join()).toMatch(/dépasse la fin/);
    expect(verifierMontage(avec({ duree: 6 }), pas, aujourdhui).join()).toMatch(/durée totale/);
    expect(verifierMontage({ ...choix, passages: choix.passages.slice(0, 3) }, pas, aujourdhui).join()).toMatch(/durée totale/);
  });

  it("le montage du dépôt est valable (jours figés, passages dans la rediffusion de l'auteur, 15 à 20 s)", () => {
    const m = JSON.parse(readFileSync(join(racine, "crazygames/jump/video/montage.json"), "utf8")) as Montage;
    const tous = joursFiges(fichiers, "9999-12-31");
    expect(verifierMontage(m, new Map(tous.map((j) => [j.date, j.pas])), "9999-12-31")).toEqual([]);
    for (const p of m.passages) expect(tous.find((j) => j.date === p.jour)?.theme).toBe(p.theme);
  });

  it("le module de capture n'entre dans aucune construction publiée (Du Jour, recette, aperçus, CrazyGames)", () => {
    for (const f of ["apps/jump/vite.config.ts", "apps/jump/vite.crazygames.config.ts", "apps/jump/index.html"]) expect(readFileSync(join(racine, f), "utf8")).not.toMatch(/video\/capture|vite\.video/);
    for (const f of readdirSync(join(racine, "apps/jump/src")).filter((n) => /\.\w+$/.test(n))) expect(readFileSync(join(racine, "apps/jump/src", f), "utf8")).not.toMatch(/crazygames\/video/);
    expect(readFileSync(join(racine, "apps/jump/vite.video.config.ts"), "utf8")).toMatch(/VITE_PRODUCTION === "1"\) throw/);
  });
});
