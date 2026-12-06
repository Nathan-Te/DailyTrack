import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CLES_NOM_DU_JEU, neutraliserCatalogue, neutraliserObjet } from "../crazygames/neutraliser";
import { titreEnDeuxLignes } from "../crazygames/titre";

// Lot CG1b (plateforme) — le nom affiché dans le jeu est celui de la page CrazyGames, « Daily Jump » : le build l'écrit par la surcharge des catalogues (jamais en dur) et coupe le titre de
// l'accueil en « DAILY » / « JUMP ». Le zip lui-même est lu par `crazygamesAucuneTrace.test.ts` et `crazygames/e2e/build.spec.ts`.
describe("le nom du jeu dans le build CrazyGames (lot CG1b)", () => {
  it("écrit « Daily Jump » dans les clés qui nomment le jeu, et laisse les mots d'action", () => {
    const source = [
      '  "jeu.jump.titre": "JUMP",',
      '  "accueil.aria": "Accueil de Jump",',
      '  "accueil.serie.legende": "Jump streak",',
      '  "tactile.saut": "JUMP",',
      '  "tactile.saut.aria": "Jump",',
      '  "commandes.action.sauter": "Jump",',
      '  "aide.point3": "Hold jump to go higher.",',
    ].join("\n");
    expect(neutraliserCatalogue(source).split("\n")).toEqual([
      '  "jeu.jump.titre": "DAILY JUMP",',
      '  "accueil.aria": "Accueil de Daily Jump",',
      '  "accueil.serie.legende": "Daily Jump streak",',
      '  "tactile.saut": "JUMP",',
      '  "tactile.saut.aria": "Jump",',
      '  "commandes.action.sauter": "Jump",',
      '  "aide.point3": "Hold jump to go higher.",',
    ]);
  });

  it("le HTML pré-rempli reçoit les mêmes noms ; le nom de Du Jour reste remplacé par la surcouche", () => {
    expect(neutraliserObjet({ "jeu.jump.titre": "JUMP", "jeu.jump.nom": "Jump", "page.titre": "Jump — Du Jour", "tactile.saut": "JUMP" })).toEqual({
      "jeu.jump.titre": "DAILY JUMP",
      "jeu.jump.nom": "Daily Jump",
      "page.titre": "Daily Jump",
      "tactile.saut": "JUMP",
    });
    expect(CLES_NOM_DU_JEU.has("tactile.saut")).toBe(false);
  });

  it("coupe le titre de l'accueil en deux lignes dans home.ts, et s'arrête si le code du jeu a changé", () => {
    const home = readFileSync(join(__dirname, "../src/home.ts"), "utf8");
    const sortie = titreEnDeuxLignes(home);
    expect(sortie).toContain("accueil__titre-serie");
    expect(sortie).toContain("accueil__titre-nom");
    expect(sortie).not.toContain("title.textContent = v.title;");
    expect(() => titreEnDeuxLignes("const x = 1;")).toThrow(/titre\.ts/);
  });
});
