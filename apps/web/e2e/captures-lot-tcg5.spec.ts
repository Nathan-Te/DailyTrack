import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { campagneCircuit, encodeReplay } from "@cdj/sim";
import { expect, test, type Page } from "./fixtures";

// Lot TCG5 (outil, pas un test de CI) : les quatre captures du README — le menu principal sur ordinateur et sur téléphone, le Garage de CrazyGames, l'arrivée qui débloque une voiture.
//   CAPTURES=1 npx playwright test captures-lot-tcg5 --project=chromium
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(600_000);
test.use({ locale: "fr-FR", deviceScaleFactor: 1 });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const capture = (page: Page, nom: string) => page.screenshot({ path: join(OUT, `lot-TCG5-${nom}.jpg`), type: "jpeg", quality: 80 });

async function ouvrirMenu(page: Page) {
  await page.goto("/?menu&home=1&debug&api=demo");
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 90_000 });
  await expect(page.locator("#menu-principal")).toBeVisible();
  await page.waitForTimeout(1500); // la GT a tourné un peu, le studio est allumé
}

test.describe("ordinateur", () => {
  test.use({ viewport: { width: 1280, height: 720 } });
  test("captures du lot TCG5 : le menu, le Garage", async ({ page }) => {
    await ouvrirMenu(page);
    await capture(page, "menu");
    await page.locator("#menu-garage").click();
    await expect(page.locator("#garage .garage-voiture__image[src^='data:image/png']")).toHaveCount(10, { timeout: 90_000 });
    await page.locator('#garage [data-voiture="rallye"]').click();
    await page.waitForTimeout(800);
    await capture(page, "garage");
  });

  test("captures du lot TCG5 : l'arrivée du 1-5, la rallye débloquée", async ({ page }) => {
    await page.goto("/?menu&campagne=1-5&debug&ouverte&api=demo");
    await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-5" && window.__cdj.campagne.ecran === false, undefined, { timeout: 90_000 });
    await page.evaluate((code) => {
      window.__cdj.manual(true);
      window.__cdj.autoplay(code);
    }, encodeReplay(campagneCircuit({ coupe: 0, circuit: 4 })!.authorReplay));
    for (let i = 0; i < 100 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
    await page.evaluate(() => window.__cdj.manual(false));
    await expect(page.locator("#campagne-essayer")).toBeVisible();
    await page.waitForTimeout(2500); // la médaille est tombée
    await capture(page, "arrivee");
  });
});

test.describe("téléphone", () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test("captures du lot TCG5 : le menu en paysage", async ({ page }) => {
    await ouvrirMenu(page);
    await capture(page, "menu-telephone");
  });
});
