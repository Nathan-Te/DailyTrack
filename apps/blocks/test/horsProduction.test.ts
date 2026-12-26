import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Lot B9 — la **vraie construction de production** de Blocks (`VITE_PRODUCTION=1`, comme `deploy-site.yml`) ne contient ni le panneau d'essai ni les règles des surprises ; la construction ordinaire (l'aperçu d'une PR), elle, les contient : le contrôle n'est pas vide.
const APP = join(__dirname, "..");
/** Des chaînes que la construction garde telles quelles : le nom des éléments, un texte de l'écran, le panneau, la porte de test, le paramètre d'adresse. */
const TEMOINS = ["marteau", "echanger", "peinture", "Donner maintenant", "surprises-panneau", "__surprises", "pouvoirs"];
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

describe("les surprises à l'essai ne partent pas en production", () => {
  it("production : aucun fichier `tune-…`, aucun témoin des règles ni du panneau, dans aucun fichier", () => {
    expect(fichiers.production.length).toBeGreaterThan(20);
    expect(fichiers.production.filter((f) => /tune-|surprise/i.test(f.nom)).map((f) => f.nom)).toEqual([]);
    for (const t of [...TEMOINS, "scenario=chaine"]) expect(fichiers.production.filter((f) => f.texte.includes(t)).map((f) => f.nom), t).toEqual([]);
  });
  it("aperçu : tout y est, dans le seul morceau à la demande `tune-surprises`, que la page d'accueil ne demande pas", () => {
    const js = fichiers.apercu.find((f) => /tune-surprises-.*\.js$/.test(f.nom))!;
    for (const t of TEMOINS) expect(js.texte.includes(t), t).toBe(true);
    for (const t of ["marteau", "Donner maintenant", "surprises-panneau"]) expect(fichiers.apercu.filter((f) => f.nom.endsWith(".js") && f.texte.includes(t)).map((f) => f.nom), t).toEqual([js.nom]);
    expect(fichiers.apercu.find((f) => f.nom === "index.html")!.texte).not.toContain("tune-");
  });
});
