import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, modeRecette, test, type Page } from "./fixtures";

// Lot PDJ1 (outil, pas un test de CI) : les quatre captures du README — le menu de Du Jour sur téléphone et sur ordinateur, la campagne, le Garage (la rallye gagnée dans la campagne : la copie du serveur).
//   CAPTURES=1 npx playwright test captures-lot-pdj1 --project=chromium
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(600_000);
test.use({ locale: "fr-FR", deviceScaleFactor: 1 });
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/plateforme/lots/lot-PDJ1-parcours-du-jour");
mkdirSync(OUT, { recursive: true });
const capture = (page: Page, nom: string) => page.screenshot({ path: join(OUT, `${nom}.jpg`), type: "jpeg", quality: 80 });
const COUPE_1 = JSON.stringify(["1-1", "1-2", "1-3", "1-4", "1-5", "2-1"].map((circuit, i) => ({ circuit, ms: 36_000 + i * 700 })));

async function ouvrirMenu(page: Page) {
  await page.addInitScript((copie) => localStorage.setItem("cdj:campagne:serveur", copie), COUPE_1);
  await page.goto("/?home=1&debug&api=demo");
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 90_000 });
  await expect(page.locator("#menu-principal")).toBeVisible();
  await page.waitForTimeout(1500);
}

test.describe("ordinateur", () => {
  test.use({ viewport: { width: 1280, height: 720 } });
  test("menu, campagne, Garage", async ({ page }) => {
    await ouvrirMenu(page);
    await capture(page, "menu-ordinateur");
    await page.locator("#menu-garage").click();
    await expect(page.locator("#garage .garage-voiture__image[src^='data:image/png']")).toHaveCount(10, { timeout: 90_000 });
    await page.locator('#garage [data-voiture="fourgon"]').click();
    await page.waitForTimeout(800);
    await capture(page, "garage");
    await page.goto("/?campagne&debug&api=demo");
    await page.locator("#campagne-panneau").waitFor({ state: "visible", timeout: 90_000 }); // lot TCG10 : le panneau dans le menu
    await page.waitForTimeout(1200);
    await capture(page, "campagne");
  });
});

test.describe("téléphone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("menu en portrait", async ({ page }) => {
    await ouvrirMenu(page);
    await capture(page, "menu-telephone");
  });
});
