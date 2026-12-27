import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// Lot DA3 — **la production ne change pas d'allure** : sur une construction de production (`VITE_PRODUCTION=1`), aucun fichier ne charge le style jouets. La construction d'essai, elle, le charge : le contrôle
// n'est pas vide.
const app = join(__dirname, "..");
const tmp = mkdtempSync(join(tmpdir(), "blocks-jouets-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** Les fichiers de la construction qui en nomment un autre `jouets-*.js`. */
function quiChargeLesJouets(nom: string, production: string): string[] {
  const out = join(tmp, nom);
  execFileSync("npx", ["vite", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: app, env: { ...process.env, VITE_PRODUCTION: production }, stdio: "pipe" });
  const assets = join(out, "assets");
  const fichiers = readdirSync(assets);
  const jouets = fichiers.filter((f) => /^jouets-.*\.js$/.test(f));
  return fichiers.filter((f) => f.endsWith(".js") && !jouets.includes(f) && jouets.some((j) => readFileSync(join(assets, f), "utf8").includes(j)));
}

describe("le style jouets reste hors de la production", () => {
  it("la production ne charge aucun fichier jouets ; la recette et les aperçus, si", () => {
    expect(quiChargeLesJouets("prod", "1")).toEqual([]);
    expect(quiChargeLesJouets("essai", "").length).toBeGreaterThan(0);
  }, 60_000);
});
