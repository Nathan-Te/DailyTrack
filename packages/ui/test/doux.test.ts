import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { rapportContraste } from "../src/contraste";
import { APLATS, FIXES, JEUX_DOUX, PANNEAUX, TAILLES, cssDesJetonsDoux } from "../src/douxJetons";
import { COULEURS, valeurJeton } from "../src/jetons";

// Lot UI1 (charte rév. 23) : la variante douce des jeux. Une feuille de jetons produite et à jour, des contrastes AA dans les deux ambiances, des cibles de 44 px,
// et la preuve qu'un jeu qui ne l'active pas ne reçoit rien.
const SRC = join(__dirname, "../src");
const APPS = join(__dirname, "../../../apps");
// Chargé par chemin calculé (comme `applications.ts`) : les outils de construction n'entrent pas dans le projet TypeScript du paquet.
const outils = async () => (await import(join(__dirname, "../outils/vite.ts"))) as { ajouterAmbiance(html: string, adresse: string): string; scriptAmbiance(): string };
const lire = (f: string) => readFileSync(join(SRC, f), "utf8");
const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");

/** La couleur vue d'un aplat translucide posé sur un fond opaque. */
function sur(rgba: string, fond: string): string {
  const [r, g, b, a] = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(rgba)!.slice(1).map(Number) as [number, number, number, number];
  const f = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16));
  return `#${[r, g, b].map((c, i) => Math.round(c * a + f[i]! * (1 - a)).toString(16).padStart(2, "0")).join("")}`;
}

describe("variante douce des jeux", () => {
  it("douxJetons.css est généré depuis douxJetons.ts (MAJ_JETONS=1 pour le réécrire)", () => {
    const fichier = join(SRC, "douxJetons.css");
    if (process.env.MAJ_JETONS) writeFileSync(fichier, cssDesJetonsDoux());
    expect(readFileSync(fichier, "utf8")).toBe(cssDesJetonsDoux());
  });

  it.each(["blocks", "gravity"] as const)("douxJetons.%s.css : les valeurs communes et celles du jeu, sans celles des autres jeux", (jeu) => {
    const fichier = join(SRC, `douxJetons.${jeu}.css`);
    if (process.env.MAJ_JETONS) writeFileSync(fichier, cssDesJetonsDoux(jeu));
    const css = readFileSync(fichier, "utf8");
    expect(css).toBe(cssDesJetonsDoux(jeu));
    for (const autre of Object.keys(JEUX_DOUX).filter((id) => id !== jeu)) expect(css).not.toContain(`data-dj-doux="${autre}"`);
  });

  it("contrastes AA des panneaux, claire et nuit, et des boutons d'action", () => {
    for (const [jeu, j] of Object.entries(JEUX_DOUX)) {
      for (const [ambiance, p] of [["claire", j.claire], ["nuit", j.nuit]] as const) {
        const paires: [string, string, string][] = [
          ["texte/carte", p["dj-texte"], p["dj-carte"]],
          ["doux/carte", p["dj-doux"], p["dj-carte"]],
          ["texte/creux", p["dj-texte"], p["dj-creux"]],
          ["doux/creux", p["dj-doux"], p["dj-creux"]],
          ["accent/carte", p["doux-accent"], p["dj-carte"]],
          ["accent/creux", p["doux-accent"], p["dj-creux"]],
          ["choix", p["dj-onglet-texte"], p["dj-onglet"]],
        ];
        for (const [nom, texte, fond] of paires) expect(rapportContraste(texte, fond), `${jeu}, ${ambiance}, ${nom}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(rapportContraste(j.propres["dj-action-texte"]!, j.propres["dj-action"]!), `${jeu}, action`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("contrastes AA de ce qui est posé sur le décor : plaques, boutons tactiles et aplat, sur un ciel clair comme sur un fond sombre", () => {
    expect(rapportContraste(FIXES["doux-plaque-texte"], FIXES["doux-plaque"])).toBeGreaterThanOrEqual(4.5);
    expect(rapportContraste(FIXES["doux-moi-texte"], FIXES["doux-moi"])).toBeGreaterThanOrEqual(4.5);
    for (const decor of ["#FFFFFF", "#BFE6FF", "#14233B", "#000000"]) {
      expect(rapportContraste(FIXES["doux-doigt-texte"], sur(FIXES["doux-doigt"], decor)), `bouton tactile sur ${decor}`).toBeGreaterThanOrEqual(4.5);
    }
    // L'aplat assombrit le décor, un peu en clair et davantage la nuit ; le panneau posé dessus reste opaque.
    expect(APLATS.claire).toContain("0.34");
    expect(APLATS.nuit).toContain("0.55");
    // Les métaux du podium et des médailles portent un chiffre ou un nom foncé.
    for (const m of ["dj-or", "dj-argent", "dj-bronze"] as const) expect(rapportContraste(valeurJeton("dj-medaille-texte"), valeurJeton(m)), m).toBeGreaterThanOrEqual(4.5);
    expect(rapportContraste(valeurJeton("dj-diamant-texte"), valeurJeton("dj-diamant"))).toBeGreaterThanOrEqual(4.5);
    expect(Object.keys(COULEURS)).toContain("dj-medaille-texte");
  });

  it("le podium des classements : le chiffre des pastilles est foncé, plus précis que le gris du rang d'une ligne", () => {
    expect(sansCommentaires(lire("classement.css"))).toMatch(/\.classement-podium \.classement-place \.classement-badge \{\s*color: var\(--dj-medaille-texte\);/);
  });

  it("cibles de 44 px au moins : boutons tactiles, barre du bas, rail, tuiles, plaques", () => {
    for (const t of Object.values(TAILLES)) {
      expect(parseInt(t["doux-doigt-cote"], 10)).toBeGreaterThanOrEqual(44);
      expect(parseInt(t["doux-action"], 10)).toBeGreaterThanOrEqual(44);
    }
    const css = sansCommentaires(lire("doux.css"));
    const regle = (selecteur: string) => css.slice(css.indexOf(`${selecteur} {`)).split("}")[0]!;
    expect(regle("[data-dj-doux] .doux-barre-bas > *")).toMatch(/min-width: 56px;\s*min-height: 46px/);
    for (const s of ["[data-dj-doux] :is(.dj-choix-langue__bouton, .doux-rail > button)", "[data-dj-doux] .doux-plaque > button", "[data-dj-doux] .doux-tuile"]) expect(regle(s), s).toContain("var(--dj-cible)");
  });

  it("toute règle de la variante demande l'attribut : sans lui, rien ne change", () => {
    const regles = sansCommentaires(lire("doux.css"))
      .replace(/@import[^;]+;|@media[^{]+\{/g, "")
      .split("}")
      .map((r) => r.split("{")[0]!.trim())
      .filter(Boolean);
    expect(regles.length).toBeGreaterThan(40);
    for (const s of regles) expect(s, s).toMatch(/^\[data-dj-doux\]/);
    for (const s of sansCommentaires(cssDesJetonsDoux()).matchAll(/^([^\s@}][^{]*)\{/gm)) expect(s[1], s[1]).toContain("[data-dj-doux");
    // Les panneaux de la feuille produite sont ceux de la feuille écrite.
    expect(lire("doux.css")).toContain(`:is(${PANNEAUX.join(", ")})`);
  });

  it("seuls les jeux attendus activent la variante, aucun par mégarde : ni feuille importée, ni attribut, ni pièces ; le socle commun ne la tire pas", () => {
    for (const f of ["styles.css", "composants.css", "cadre.css", "jetons.css", "classement.css", "index.ts"]) expect(lire(f), f).not.toMatch(/doux(Jetons)?\.css|grammaireDouce|ambianceJeu|["']\.\/doux["']/);
    const actifs: string[] = [];
    for (const app of readdirSync(APPS).filter((a) => a !== "portail" && a !== "api")) {
      const html = readFileSync(join(APPS, app, "index.html"), "utf8");
      const sources = readdirSync(join(APPS, app, "src"), { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|css)$/.test(f));
      const importe = sources.some((f) => /@cdj\/(ui\/src\/(doux|grammaireDouce)|kit\/jeu-doux)/.test(readFileSync(join(APPS, app, "src", f), "utf8")));
      // Un jeu l'active en entier (attribut et feuille) ou pas du tout.
      expect(importe, app).toBe(/data-dj-doux=/.test(html));
      if (importe) actifs.push(app);
    }
    // Lot UI1 : le socle seulement. Le lot qui active un jeu l'ajoute ici (UI2-J : Jump ; UI2-T : Track ; UI4-B : Blocks ; UI4-T : Tower ; DA8 : Gravity).
    expect(actifs.sort()).toEqual(["blocks", "gravity", "jump", "tower", "web"]);
  });

  it("le script d'ambiance n'arrive que dans une page qui active la variante, au début de <head>", async () => {
    const { ajouterAmbiance, scriptAmbiance } = await outils();
    const page = (body: string) => `<head>\n    <meta charset="UTF-8" />\n    <title>x</title>\n  </head>\n  ${body}`;
    expect(ajouterAmbiance(page("<body>"), "./assets/a.js")).toBe(page("<body>"));
    const active = ajouterAmbiance(page('<body data-dj-doux="track">'), "./assets/a.js");
    expect(active.indexOf('<script src="./assets/a.js"></script>')).toBeLessThan(active.indexOf("<title>"));
    const script = scriptAmbiance();
    expect(script).toContain('"cdj:ambiance"');
    expect(script).not.toContain("setItem");
    expect(script.length).toBeLessThan(700);
  });

  it("le script d'ambiance : le choix gardé, sinon le réglage de l'appareil ; stockage refusé toléré", async () => {
    const { scriptAmbiance } = await outils();
    const essayer = (garde: string | null | Error, sombre: boolean) => {
      const attrs: Record<string, string> = {};
      const window = {
        matchMedia: () => ({ matches: sombre }),
        addEventListener: () => {},
        localStorage: { getItem: () => (garde instanceof Error ? (() => { throw garde; })() : garde) },
      };
      new Function("window", "document", scriptAmbiance())(window, { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } });
      return attrs["data-ambiance"];
    };
    expect(essayer("nuit", false)).toBe("nuit");
    expect(essayer("claire", true)).toBe("claire");
    expect(essayer(null, true)).toBe("nuit");
    expect(essayer("autre", false)).toBe("claire");
    expect(essayer(new Error("refusé"), true)).toBe("nuit");
  });
});
