import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// Lots DA3 et VP2 — **le style jouets est allumé en production**, et une ligne l'éteint : `JOUETS_EN_PRODUCTION` à `false` rend une construction de production (`VITE_PRODUCTION=1`) qui n'en charge plus aucun
// fichier (le retour en arrière promis). La recette et les aperçus l'ont toujours.
const app = join(__dirname, "..");
const tmp = mkdtempSync(join(tmpdir(), "blocks-jouets-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** La construction avec `JOUETS_EN_PRODUCTION` réécrit à `false` (le retour en arrière) ; elle échoue si la ligne n'a pas été trouvée. */
const ETEINDRE = `
import { build } from "vite";
let vu = false;
await build({ logLevel: "error", build: { outDir: process.argv[1], emptyOutDir: true }, plugins: [{ name: "eteindre", enforce: "pre", transform(code, id) {
  if (!id.endsWith("visuels/src/jouets/index.ts")) return;
  const neuf = code.replace("JOUETS_EN_PRODUCTION = true", "JOUETS_EN_PRODUCTION = false");
  vu ||= neuf !== code;
  return neuf;
} }] });
if (!vu) throw new Error("JOUETS_EN_PRODUCTION introuvable");
`;

/** Les fichiers de la construction qui en nomment un autre `jouets-*.js`. */
function quiChargeLesJouets(nom: string, production: string, eteint = false): string[] {
  const out = join(tmp, nom);
  const args = eteint ? ["node", ["--input-type=module", "-e", ETEINDRE, out]] as const : ["npx", ["vite", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"]] as const;
  execFileSync(args[0], [...args[1]], { cwd: app, env: { ...process.env, VITE_PRODUCTION: production }, stdio: "pipe" });
  const assets = join(out, "assets");
  const fichiers = readdirSync(assets);
  const jouets = fichiers.filter((f) => /^jouets-.*\.js$/.test(f));
  return fichiers.filter((f) => f.endsWith(".js") && !jouets.includes(f) && jouets.some((j) => readFileSync(join(assets, f), "utf8").includes(j)));
}

describe("le style jouets en production", () => {
  it("la production le charge, la recette et les aperçus aussi", () => {
    expect(quiChargeLesJouets("prod", "1").length).toBeGreaterThan(0);
    expect(quiChargeLesJouets("essai", "").length).toBeGreaterThan(0);
  }, 60_000);
  it("éteint (`JOUETS_EN_PRODUCTION` à `false`), la production n'en charge plus aucun fichier", () => {
    expect(quiChargeLesJouets("eteint", "1", true)).toEqual([]);
  }, 60_000);
});
