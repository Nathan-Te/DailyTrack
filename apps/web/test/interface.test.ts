import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lot I4 : les feuilles de DailyTrack suivent la charte « Cartouches » (docs/plateforme/identite.md, § 5 et § 11) comme celles du socle : toute couleur et toute
// police viennent des jetons de @cdj/ui (`var(--…)`), jamais de valeur en dur ; ombres nettes (aucun flou) ; aucune transparence d'arrière-plan ni dégradé de fond
// (seuls les motifs : rayures, livrée, rayons de vitesse). Une exception assumée : `opacity: 0`, l'état de départ des effets de rendu de la course (`#lines`, `#flash`,
// `#fall`), dont main.ts anime l'opacité (présentation seule).
const SRC = join(__dirname, "../src");
const feuilles = readdirSync(SRC).filter((f) => f.endsWith(".css"));

describe("feuilles de style de DailyTrack", () => {
  it("les feuilles du jeu existent (lot 41 : `garage.css`, chargée avec le Garage ; lot N2 : `annonce.css`, chargée avec le message en direct ; lot 52 : `steer*.css`, chargées avec leur mode de direction ; lot 55 : `fantomes.css`, chargée avec le choix des fantômes ; lot F2 : `amisClassement.css`, chargée avec le filtre « Amis » ; lot T-SR : `salonRobots.css`, chargée avec le Salon ; `adminTrack.css` : la page d'administration)", () => {
    expect(feuilles.sort()).toEqual(["accueil.css", "adminTrack.css", "amisClassement.css", "annonce.css", "arrivee.css", "arriveeEcran.css", "fantomes.css", "garage.css", "hud.css", "interface.css", "lobby.css", "reglages.css", "salon.css", "salonRobots.css", "steerGyro.css", "steerSlider.css", "steerWheel.css", "tactile.css"]);
  });

  for (const f of feuilles) {
    const texte = readFileSync(join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    it(`${f} : jetons seulement (aucune couleur ni police en dur), aucune ombre floue, aucune translucidité ni dégradé de fond`, () => {
      expect(texte).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(texte).not.toMatch(/\b(rgba?|hsla?|oklch|color-mix)\(/);
      expect(texte).not.toMatch(/font-family:(?!\s*var\()/);
      expect(texte).not.toMatch(/\bopacity\s*:\s*(?=\S)(?!0\s*;)/);
      expect(texte).not.toMatch(/backdrop-filter|filter:\s*blur|text-shadow/);
      expect(texte).not.toMatch(/(?<!repeating-)linear-gradient\(/);
      expect(texte).not.toMatch(/(?<!mask-image: )radial-gradient\(/);
      for (const m of texte.matchAll(/box-shadow:\s*([^;]+);/g)) expect(m[1], `${f} : ${m[1]}`).not.toMatch(/-?\d+px\s+-?\d+px\s+[1-9]\d*px/);
    });
  }

  it("les polices viennent des jetons (Archivo Black, Archivo, JetBrains Mono, Barlow Condensed) ; aucun émoji dans les feuilles", () => {
    for (const f of feuilles) {
      const texte = readFileSync(join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // les commentaires peuvent citer ◀ ▶ : seul ce qui s'affiche compte
      expect(texte, f).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  // Lot UI3-T : tous les écrans de Track sont en variante douce. L'ancien habillage « Cartouches » (asphalte, coque, rayures, ombres dures, `dj-sombre`) ne revient pas.
  // Exceptions : le fond derrière le canvas (interface.css), les échantillons de peinture du Garage (un dessin de livrée), la page d'administration (un outil).
  const ECHANTILLONS = /\.garage-(echant|plaque)[^{]*\{[^}]*\}/g;
  for (const f of feuilles.filter((n) => n !== "adminTrack.css").concat("menu/menu.css", "menu/panneauCampagne.css", "campagne/modeCampagne.css", "tutoriel/tutoriel.css")) {
    it(`${f} : rien de l'ancien habillage`, () => {
      let texte = readFileSync(join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      if (f === "garage.css") texte = texte.replace(ECHANTILLONS, "");
      if (f === "interface.css") texte = texte.replace("background: var(--track-asphalte);", "");
      expect(texte).not.toMatch(/--track-(asphalte|coque|route|piste|texte|livree|ombre|epaisseur)/);
      expect(texte).not.toMatch(/repeating-linear-gradient/);
      expect(texte).not.toMatch(/dj-sombre|dj-ombre-(bouton|dure)/);
      expect(texte).not.toMatch(/border[^;{]*var\(--dj-encre\)/);
    });
  }

  it("aucun écran ne repasse en « dj-sombre » ou sans panneau doux", () => {
    const sources = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((n) => n.endsWith(".ts") && !n.startsWith("galerie") && !n.startsWith("admin"));
    for (const n of sources.map((n) => join(SRC, n)).concat(join(SRC, "../index.html"))) expect(readFileSync(n, "utf8"), n).not.toMatch(/dj-sombre/);
    expect(readFileSync(join(SRC, "../index.html"), "utf8")).toContain('data-dj-doux="track"');
  });
});
