import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { REGISTRE_CAMPAGNE, campagneTrackId } from "@cdj/sim";
import { expect, test, type Page } from "./fixtures";

// Lot TCG10 (outil, pas un test de CI) : les quatre captures du README — le panneau de la campagne sur ordinateur (coupe 1, coupe 4) et sur téléphone en paysage (coupe 1, coupe 4).
//   CAPTURES=1 npx playwright test captures-lot-tcg10 --project=chromium
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(300_000);
test.use({ locale: "fr-FR", deviceScaleFactor: 1 });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const capture = (page: Page, nom: string) => page.screenshot({ path: join(OUT, `lot-TCG10-${nom}.jpg`), type: "jpeg", quality: 78 });

/** Une partie de la campagne déjà avancée : les coupes 1 à 3 finies (médailles variées) et deux circuits de la coupe 4, pour que les états se voient. */
async function posterLaProgression(page: Page) {
  const records: Record<string, string> = {};
  const facteurs = [0.95, 1.0, 1.03, 0.97, 1.06];
  REGISTRE_CAMPAGNE.coupes.slice(0, 4).forEach((coupe, c) =>
    coupe.circuits.forEach((e, n) => {
      if (c === 3 && n > 1) return;
      records[`cdj:best:${campagneTrackId({ coupe: c, circuit: n }, e.g)}`] = JSON.stringify({ ms: Math.round(e.pilote * facteurs[(n + c) % 5]!), splits: [], replay: "", simVersion: e.sim, medal: null });
    }),
  );
  await page.addInitScript((r) => {
    if (sessionStorage.getItem("capture")) return;
    sessionStorage.setItem("capture", "1");
    for (const [k, v] of Object.entries(r)) localStorage.setItem(k, v);
  }, records);
}

async function ouvrir(page: Page, coupe: number, carte: string) {
  await posterLaProgression(page);
  await page.goto("/?menu&campagne&debug&api=demo");
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 90_000 });
  await page.locator(`button[data-coupe="${coupe}"]`).click();
  await page.locator(`button.cp-carte[data-circuit="${carte}"]`).click();
  await page.waitForTimeout(1200); // le fondu du décor
}

for (const [nom, taille] of [["ordinateur", { width: 1440, height: 900 }], ["telephone", { width: 844, height: 390 }]] as const) {
  test.describe(nom, () => {
    test.use({ viewport: taille });
    test(`captures du lot TCG10 : ${nom}, coupe 1 et coupe 4`, async ({ page }) => {
      await ouvrir(page, 1, "1-3");
      await capture(page, `${nom}-coupe1`);
      await page.locator('button[data-coupe="4"]').click();
      await page.locator('button.cp-carte[data-circuit="4-3"]').click();
      await page.waitForTimeout(1200);
      await capture(page, `${nom}-coupe4`);
    });
  });
}
