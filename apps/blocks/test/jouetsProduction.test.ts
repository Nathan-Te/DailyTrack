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

/** La construction avec `JOUETS_EN_PRODUCTION` réécrit à `true` (lot DA7 : la ligne que Nathan changera) ; elle échoue si la ligne n'a pas été trouvée. */
const ALLUMER = `
import { build } from "vite";
let vu = false;
await build({ logLevel: "error", build: { outDir: process.argv[1], emptyOutDir: true }, plugins: [{ name: "allumer", enforce: "pre", transform(code, id) {
  if (!id.endsWith("visuels/src/jouets/index.ts")) return;
  const neuf = code.replace("JOUETS_EN_PRODUCTION = false", "JOUETS_EN_PRODUCTION = true");
  vu ||= neuf !== code;
  return neuf;
} }] });
if (!vu) throw new Error("JOUETS_EN_PRODUCTION introuvable");
`;

/** Les fichiers de la construction qui en nomment un autre `jouets-*.js`. */
function quiChargeLesJouets(nom: string, production: string, allume = false): string[] {
  const out = join(tmp, nom);
  const args = allume ? ["node", ["--input-type=module", "-e", ALLUMER, out]] as const : ["npx", ["vite", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"]] as const;
  execFileSync(args[0], [...args[1]], { cwd: app, env: { ...process.env, VITE_PRODUCTION: production }, stdio: "pipe" });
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
  it("allumé (`JOUETS_EN_PRODUCTION` à `true`), la production les charge", () => {
    expect(quiChargeLesJouets("allume", "1", true).length).toBeGreaterThan(0);
  }, 60_000);
});
