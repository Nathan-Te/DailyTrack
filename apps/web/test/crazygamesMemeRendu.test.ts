import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { REMPLACEMENTS } from "../crazygames/modules";
import { RETOUCHES } from "../crazygames/retouches";

// Lot TR7 — **Du Jour et CrazyGames ont le même rendu** (décision de Nathan, 28/12). Le build CrazyGames ne se distingue que par ses options de compilation et ses modules remplacés : ce test tient la liste
// de tout endroit qui lit une de ces options, et interdit aux fichiers du rendu d'en dépendre. Il échoue dès qu'une condition sur ce build apparaît, disparaît ou change. L'e2e du zip
// (`crazygames/e2e/build.spec.ts`) vérifie, lui, que le rendu doux et l'ambiance sont bien chargés.
const WEB = join(__dirname, "..");
const lire = (chemin: string): string => readFileSync(join(WEB, chemin), "utf8");
const fichiers = (dossier: string): string[] =>
  readdirSync(join(WEB, dossier), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fichiers(`${dossier}/${e.name}`) : e.name.endsWith(".ts") ? [`${dossier}/${e.name}`] : []));
/** Les lignes de code (commentaires retirés) qui lisent une option propre au build CrazyGames. */
const OPTION = /VITE_(MENU_PRINCIPAL|SALON_ROBOTS|CAMPAGNE|TUTORIEL_AU_LANCEMENT)/;
const lignesDuBuild = (source: string): string[] => source.split("\n").map((l) => l.replace(/(^|\s)\/\/.*$/, "").trim()).filter((l) => OPTION.test(l) && !l.startsWith("*") && !l.startsWith("/*"));

/** Les conditions permises : parcours, menu, tutoriel, campagne, Garage, Live Lobby. **Aucune ne touche à la scène** : en ajouter une se décide, elle ne doit rien changer à ce qui est dessiné. */
const PERMISES: Record<string, string[]> = {
  "src/main.ts": [
    'const PARCOURS = (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) !== "1" && parcoursDailyTrack(location.search);',
    'const TUTORIEL_AU_LANCEMENT = (import.meta.env.VITE_TUTORIEL_AU_LANCEMENT as string | undefined) === "1" || PARCOURS;',
    'const CAMPAGNE_OPTION = (import.meta.env.VITE_CAMPAGNE as string | undefined) === "1";',
    'const menuMod = (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) === "1" || params.has("menu") || PARCOURS || (params.has("campagne") && !campagne) ? await import("./menu/menu") : null;',
    'const PIECES_ACTIVES = PARCOURS || (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) === "1";',
  ],
  "src/parcours.ts": ["export function parcoursDailyTrack(search: string, menuCrazyGames: string | undefined = import.meta.env.VITE_MENU_PRINCIPAL as string | undefined): boolean {"],
  "src/salonMode.ts": ['const lobby = ((import.meta.env.VITE_SALON_ROBOTS as string | undefined) === "1" || params.has("robots")) && !opts.spectator;'],
};

describe("le même rendu sur CrazyGames que sur Du Jour (lot TR7)", () => {
  it("aucune condition sur le build CrazyGames hors de la liste permise", () => {
    const trouvees: Record<string, string[]> = {};
    for (const f of fichiers("src")) {
      const l = lignesDuBuild(lire(f));
      if (l.length) trouvees[relative(WEB, join(WEB, f))] = l;
    }
    expect(trouvees).toEqual(PERMISES);
  });

  it("le rendu doux ne dépend d'aucune option de ce build", () => {
    const ligne = lire("src/main.ts").split("\n").find((l) => l.startsWith("const rendu = "));
    expect(ligne).toBe('const rendu = (DOUX_EN_PRODUCTION || ((import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && !restricted)) && params.get("rendu") !== "ancien" ? await import("./scene/douxJeu") : null;');
    expect(lire("src/main.ts")).toContain("const DOUX_EN_PRODUCTION = true;");
  });

  it("le build ne remplace ni ne retouche aucun fichier du rendu, et son habillage ne redéfinit aucune couleur", () => {
    const rendu = /\/(scene|voiture|campagne)\/|themes|palette|lumiere|trackMesh|carMesh/;
    for (const chemin of [...Object.keys(REMPLACEMENTS), ...RETOUCHES.map((r) => r.fichier)]) expect(chemin).not.toMatch(rendu);
    const css = lire("crazygames/habillage.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/--(dj|doux|track)-[a-z0-9-]*\s*:/); // aucun jeton redéfini
    expect(css).not.toMatch(/\bcanvas\b|filter\s*:/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i); // les couleurs viennent des jetons de l'interface du jeu
  });
});
