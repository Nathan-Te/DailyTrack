import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { rapportContraste } from "../src/contraste";
import { valeurJeton } from "../src/jetons";
import { METAUX, NUANCES, cssDesJetonsMedailles } from "../src/medaillesJetons";

// Lot UI3-J — les médailles dessinées : nuances produites et à jour, un signe propre à chaque métal, l'éclat coupé en mouvement réduit, et rien au premier
// chargement d'un jeu qui ne tire que `doux.css`.
const SRC = join(__dirname, "../src");
const lire = (f: string) => readFileSync(join(SRC, f), "utf8");

describe("médailles dessinées", () => {
  it("medaillesJetons.css est généré depuis medaillesJetons.ts (MAJ_JETONS=1 pour le réécrire)", () => {
    const fichier = join(SRC, "medaillesJetons.css");
    if (process.env.MAJ_JETONS) writeFileSync(fichier, cssDesJetonsMedailles());
    expect(readFileSync(fichier, "utf8")).toBe(cssDesJetonsMedailles());
  });

  it("chaque métal a son signe (chevron, deux chevrons, étoile) et le Diamant sa forme taillée : la couleur seule ne porte rien", () => {
    const css = lire("medailles.css");
    const signes = ["bronze", "argent", "or"].map((m) => new RegExp(`\\.dj-medaille--${m} \\{\\s*--medaille-signe: url\\("([^"]+)"\\)`).exec(css)?.[1]);
    expect(signes.every(Boolean)).toBe(true);
    expect(new Set(signes).size).toBe(3);
    expect(css).toContain("--medaille-facettes");
    expect(css).toContain("clip-path: polygon(");
  });

  it("le relief se voit : le bord sombre tranche sur le métal (3:1 au moins avec le reflet)", () => {
    for (const m of METAUX) {
      expect(rapportContraste(NUANCES[m].clair, NUANCES[m].sombre), m).toBeGreaterThanOrEqual(3);
      expect(rapportContraste(m === "diamant" ? valeurJeton("dj-diamant-texte") : valeurJeton("dj-medaille-texte"), valeurJeton(`dj-${m}`)), m).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("l'éclat : sur la grande médaille seulement, coupé en mouvement réduit ; la feuille vient avec doux.ts, jamais avec doux.css", () => {
    const css = lire("medailles.css");
    expect(css).toContain(".doux-medaille--heros::after");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\[data-dj-doux\] \.doux-medaille--heros::after \{\s*display: none;/);
    expect(lire("doux.ts")).toContain('import "./medailles.css"');
    expect(lire("doux.css")).not.toMatch(/@import[^;]*medailles|\.doux-medaille/);
  });
});
