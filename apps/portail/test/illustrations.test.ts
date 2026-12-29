import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ILLUSTRATIONS_FONCEES, choisirIllustration } from "../src/illustrations";

// Lot U7 : l'image du thème du jour si elle existe, sinon celle du jeu ; des fichiers légers, en deux tailles.
const adresses = { "track-400": "a", "track-784": "b", "track.canyon-400": "c", "track.canyon-784": "d", "tower-256": "e", "tower-508": "f" };
const DOSSIER = join(__dirname, "../illustrations");

describe("illustrations de l'accueil", () => {
  it("le thème du jour d'abord, sinon le jeu, sinon rien", () => {
    expect(choisirIllustration(adresses, "track", "canyon")).toEqual({ src: "c", srcset: "c 400w, d 784w", largeur: 784 });
    expect(choisirIllustration(adresses, "track", "port")).toEqual({ src: "a", srcset: "a 400w, b 784w", largeur: 784 });
    expect(choisirIllustration(adresses, "track", null)?.src).toBe("a");
    expect(choisirIllustration(adresses, "rush", "nuit")).toBeNull();
  });

  it("lot DA8 : une illustration foncée (Gravity) a le voile et le texte clair des grandes cartes ; les autres petites cartes gardent leur texte foncé", () => {
    expect(ILLUSTRATIONS_FONCEES).toEqual(["gravity"]);
    const css = readFileSync(join(__dirname, "../src/accueil.css"), "utf8");
    expect(css).toMatch(/\.carte:is\(\.carte--jour, \.carte--sombre\)::after \{[^}]*--dj-image-voile/);
    expect(css).toMatch(/\.carte--sombre \.carte__tete \{[^}]*--dj-sur-image/);
  });

  it("chaque image du dépôt a deux tailles et pèse 24 Ko au plus", () => {
    const parBase = new Map<string, number>();
    for (const f of readdirSync(DOSSIER)) {
      expect(f).toMatch(/^[a-z]+(\.[a-z]+)?-\d+\.webp$/);
      const base = f.slice(0, f.lastIndexOf("-"));
      parBase.set(base, (parBase.get(base) ?? 0) + 1);
      expect(statSync(join(DOSSIER, f)).size, f).toBeLessThanOrEqual(24 * 1024);
    }
    for (const [base, n] of parBase) expect(n, base).toBe(2);
  });
});
