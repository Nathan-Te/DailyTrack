import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { modeRecette, newClockedContext, test } from "./fixtures";

// Captures du lot TR6 (outil, pas un test) : `CAPTURES=1 npx playwright test captures-lot-tr6 --project=chromium`. La vitrine des voitures avant et après, les vignettes du Garage, et la GT au
// départ avec le bouton « Avant / Après » touché en course. La GT sur les dix thèmes : `captures-lot-tr5` (`POINTS=route:9 OBSTACLES=0`). `OUT` : le dossier.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(900_000);
test.beforeEach(() => modeRecette());
const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../test-results/tr6");

test("la vitrine, avant et après", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.setViewportSize({ width: 2000, height: 1100 });
  await page.goto("/vitrine/?planche=voiture");
  await page.waitForFunction(() => window.__vitrine);
  const dessiner = () => page.evaluate(async () => void (await (await window.__vitrine!.voiture())!.toutDessiner("theme-canyon")));
  await dessiner();
  await page.locator(".voiture-grille").screenshot({ path: join(OUT, "vitrine-apres.png") });
  await page.locator("#voiture-doux").click();
  await dessiner();
  await page.locator(".voiture-grille").screenshot({ path: join(OUT, "vitrine-avant.png") });
});

test("la course (Avant / Après touché en roulant)", async ({ browser }) => {
  mkdirSync(OUT, { recursive: true });
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
  await page.goto("/?home=0&debug&fps=0&api=demo&ghost=off&fx=off&timescale=0.0001&voiture=gt&quality=2&palier=3&theme=canyon");
  await page.waitForFunction(() => window.__cdj?.phase === "countdown", undefined, { timeout: 180_000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: join(OUT, "course-apres.png") });
  await page.locator("#rendu-doux").click();
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(OUT, "course-avant.png") });
  await context.close();
});

test("le Garage", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.goto("/?api=demo&debug&home=1&parcours=0");
  await page.waitForSelector("#splash", { state: "detached", timeout: 60_000 });
  await page.locator("#home-garage").click();
  await page.locator("#garage").waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => document.querySelectorAll(".garage-voiture__image[src^='data:image/png']").length >= 10, undefined, { timeout: 120_000 });
  await page.waitForTimeout(1000);
  await page.locator(".garage-voitures").screenshot({ path: join(OUT, "garage.png") });
});
