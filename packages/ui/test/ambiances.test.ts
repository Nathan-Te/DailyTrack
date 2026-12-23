import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AMBIANCES, COMMUNS, ILOT, cssDesAmbiances } from "../src/ambiances";
import { rapportContraste as contraste } from "../src/contraste";
import { valeurJeton, type NomJeton } from "../src/jetons";

// Lot U7 : les deux ambiances du portail. Une seule source (ambiances.ts), une feuille générée et à jour, des contrastes AA dans les deux, et les jetons des jeux intouchés.
const SRC = join(__dirname, "../src");

describe("ambiances du portail", () => {
  it("ambiances.css est généré depuis ambiances.ts (MAJ_JETONS=1 pour le réécrire)", () => {
    const fichier = join(SRC, "ambiances.css");
    if (process.env.MAJ_JETONS) writeFileSync(fichier, cssDesAmbiances());
    expect(readFileSync(fichier, "utf8")).toBe(cssDesAmbiances());
  });

  it("les deux ambiances ont les mêmes jetons ; les jeux ne les lisent pas (jetons.css et styles.css inchangés par elles)", () => {
    expect(Object.keys(AMBIANCES.nuit)).toEqual(Object.keys(AMBIANCES.claire));
    for (const f of ["jetons.css", "styles.css", "socle.css"]) expect(readFileSync(join(SRC, f), "utf8"), f).not.toMatch(/ambiances\.css|--dj-fond:/);
  });

  it("un îlot clair reprend les valeurs de la charte", () => {
    for (const [nom, v] of Object.entries(ILOT)) expect(v, nom).toBe(valeurJeton(nom as NomJeton));
  });

  it.each(["claire", "nuit"] as const)("contraste AA du texte en ambiance %s", (nom) => {
    const a = AMBIANCES[nom];
    const paires: [string, string, string][] = [
      ["texte sur fond", a["dj-texte"], a["dj-fond"]],
      ["texte sur carte", a["dj-texte"], a["dj-carte"]],
      ["texte sur creux", a["dj-texte"], a["dj-creux"]],
      ["doux sur fond", a["dj-doux"], a["dj-fond"]],
      ["doux sur carte", a["dj-doux"], a["dj-carte"]],
      ["doux sur creux", a["dj-doux"], a["dj-creux"]],
      ["bande", a["dj-bande-texte"], a["dj-bande"]],
      ["ambre sur la bande", COMMUNS["dj-pastille-fond"], a["dj-bande"]],
      ["onglet", a["dj-onglet-texte"], a["dj-onglet"]],
      ["logo", a["dj-logo-texte"], a["dj-logo-fond"]],
      ["bouton rouge", COMMUNS["dj-action-texte"], COMMUNS["dj-action"]],
      ["bouton rouge survolé", COMMUNS["dj-action-texte"], COMMUNS["dj-action-survol"]],
      ["pastille ambre", COMMUNS["dj-pastille-texte"], COMMUNS["dj-pastille-fond"]],
      ["carte d'arcade", COMMUNS["dj-clair-texte"], COMMUNS["dj-clair-bouton"]],
    ];
    for (const [quoi, texte, fond] of paires) expect(contraste(texte, fond), `${nom} : ${quoi}`).toBeGreaterThanOrEqual(4.5);
  });
});
