import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Lots B9 et B10 — la **vraie construction de production** de Blocks (`VITE_PRODUCTION=1`, comme `deploy-site.yml`) : les cinq symboles choisis par Nathan y sont, dans le corps du jeu (à la demande, jamais dans le premier chargement) ;
// rien ne reste du panneau d'essai ni des pouvoirs qu'il a écartés, ni en production ni sur l'aperçu.
const APP = join(__dirname, "..");
/** Ce que le lot B9 essayait et que le lot B10 a retiré. */
const RETIRES = ["marteau", "echanger", "Donner maintenant", "surprises-panneau", "__surprises", "pouvoirs"];
/** Des textes et des noms que la construction garde tels quels. */
const PRESENTS = ["Superéclair", "Grande chaîne ×{n} !", "symbole.peinture.aide", "megabombe"];
let tmp = "";
const fichiers: Record<"production" | "apercu", { nom: string; texte: string }[]> = { production: [], apercu: [] };

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "blocks-prod-"));
  for (const [nom, production] of [["production", "1"], ["apercu", ""]] as const) {
    const sortie = join(tmp, nom);
    execFileSync("npx", ["vite", "build", "--logLevel", "error", "--outDir", sortie, "--emptyOutDir"], { cwd: APP, env: { ...process.env, VITE_PRODUCTION: production }, stdio: "pipe" });
    fichiers[nom] = readdirSync(sortie, { recursive: true, encoding: "utf8" }).filter((f) => /\.(js|css|html|json)$/.test(f)).map((f) => ({ nom: f, texte: readFileSync(join(sortie, f), "utf8") }));
  }
}, 120_000);
afterAll(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

describe("les symboles partent en production, l'essai non", () => {
  it.each(["production", "apercu"] as const)("%s : aucun reste du panneau ni des pouvoirs", (nom) => {
    expect(fichiers[nom].length).toBeGreaterThan(20);
    expect(fichiers[nom].filter((f) => /surprise/i.test(f.nom)).map((f) => f.nom)).toEqual([]);
    for (const t of RETIRES) expect(fichiers[nom].filter((f) => f.texte.includes(t)).map((f) => f.nom), t).toEqual([]);
  });
  it.each(["production", "apercu"] as const)("%s : les symboles sont dans le seul corps du jeu, que la page d'accueil ne demande pas", (nom) => {
    const corps = fichiers[nom].filter((f) => /corps-.*\.js$/.test(f.nom)).map((f) => f.nom);
    expect(corps).toHaveLength(1);
    for (const t of PRESENTS) expect(fichiers[nom].filter((f) => /\.js$/.test(f.nom) && !/catalogue\.en-/.test(f.nom) && f.texte.includes(t)).map((f) => f.nom), t).toEqual(corps);
    expect(fichiers[nom].find((f) => f.nom === "index.html")!.texte).not.toContain("corps-");
    // Les essais locaux (scénarios, bot, porte des tests) sont dans leur morceau, jamais dans celui que le joueur charge.
    const essais = fichiers[nom].filter((f) => f.texte.includes("__blocks")).map((f) => f.nom);
    expect(essais.every((f) => f.includes("tune-essais-")), essais.join()).toBe(true);
  });
});
