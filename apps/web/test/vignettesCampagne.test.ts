import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE } from "@cdj/sim";
import { prechargerVignettes, vignette } from "../src/campagne/vignettes";

// Lot TCG10 — les vignettes de la campagne : une image par circuit du registre figé (`src/campagne/vignettes/<coupe>-<n>.webp`, faites par l'outil hors CI `npm run campagne:vignettes -w @cdj/web`),
// petites, valides, et pas une de trop. Le poids total est un plafond (le README du lot donne le chiffre).
const DOSSIER = join(import.meta.dirname, "../src/campagne/vignettes");
const PLACES = REGISTRE_CAMPAGNE.coupes.flatMap((c, i) => c.circuits.map((_, n) => `${i + 1}-${n + 1}`));
const PLAFOND_UNE = 40 * 1024;
const PLAFOND_TOTAL = 1.2 * 1024 * 1024;

describe("vignettes de la campagne", () => {
  test("le registre a 10 coupes de 5 circuits : 50 places", () => {
    expect(COUPES * CIRCUITS_PAR_COUPE).toBe(50);
    expect(PLACES).toHaveLength(50);
  });

  test("il y a une vignette par circuit du registre, et aucune de trop", () => {
    const fichiers = readdirSync(DOSSIER).filter((f) => !f.startsWith("."));
    expect(PLACES.filter((p) => !fichiers.includes(`${p}.webp`))).toEqual([]);
    expect(fichiers.filter((f) => !PLACES.some((p) => `${p}.webp` === f))).toEqual([]);
  });

  test("ce sont de vrais WebP, petits (chacune sous 40 Ko, le tout sous 1,2 Mo)", () => {
    let total = 0;
    for (const p of PLACES) {
      const f = join(DOSSIER, `${p}.webp`);
      const tete = readFileSync(f).subarray(0, 12);
      expect(tete.subarray(0, 4).toString("latin1"), `${p} : RIFF`).toBe("RIFF");
      expect(tete.subarray(8, 12).toString("latin1"), `${p} : WEBP`).toBe("WEBP");
      const octets = statSync(f).size;
      expect(octets, `${p} : trop petite pour être une image`).toBeGreaterThan(2 * 1024);
      expect(octets, `${p} : trop lourde`).toBeLessThan(PLAFOND_UNE);
      total += octets;
    }
    expect(total).toBeLessThan(PLAFOND_TOTAL);
  });

  test("le module en donne l'adresse de chacune (hachée par l'empaqueteur), et rien pour un circuit inconnu", () => {
    for (const p of PLACES) expect(vignette(p), p).toMatch(/\.webp/);
    expect(vignette("9-9")).toBeUndefined();
    expect(() => prechargerVignettes(["9-9"])).not.toThrow(); // une place inconnue est ignorée, sans image demandée
  });
});
