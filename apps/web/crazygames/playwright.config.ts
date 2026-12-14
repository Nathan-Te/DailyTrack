import { defineConfig, devices } from "@playwright/test";

// Lot CG0 (plateforme) — l'e2e du build CrazyGames de Daily Track : le zip lui-même (dézippé par `e2e/serveur.mjs`), servi sur le port 4177, avec un SDK de CrazyGames factice (`e2e/sdkFactice.ts`)
// et un serveur du jeu fictif (`https://api-cg.invalid`, intercepté). Lancé par la CI dans le job « CrazyGames » (jamais dans les parts e2e de Jump : leur budget n'a plus de marge) et par
// `npm run e2e:crazygames`. `CRAZYGAMES_ZIP=<chemin>` pour essayer un zip déjà construit ; `CHROMIUM_PATH` pour un Chromium déjà installé.
const CI = !!process.env.CI;
export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  timeout: 90_000,
  retries: CI ? 1 : 0,
  reporter: CI ? [["list"]] : "dot",
  use: {
    baseURL: "http://127.0.0.1:4177",
    locale: "en-US",
    trace: CI ? { mode: "retain-on-failure", screenshots: false, snapshots: false } : "off",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] },
      },
    },
  ],
  webServer: { command: "node e2e/serveur.mjs", url: "http://127.0.0.1:4177/", reuseExistingServer: false, timeout: 120_000, env: { PORT: "4177" } },
});
