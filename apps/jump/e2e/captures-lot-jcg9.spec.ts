import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JCG9 (outil, pas un test) : le panneau de la campagne avec ses étoiles et ses totaux, et l'écran Look aux paliers d'étoiles (dont le Désert).
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg9 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

/** Monde 1 fini avec ses 24 étoiles, monde 2 à moitié (5 niveaux, 11 étoiles), 3-1 avec une étoile : 24 + 11 + 1 = 36 étoiles. */
function progression(): Record<string, { t: number; d: number; m: number; e: number }> {
  const n: Record<string, { t: number; d: number; m: number; e: number }> = {};
  for (let k = 1; k <= 8; k++) n[`1-${k}`] = { t: 2400 + k * 40, d: k % 3, m: 3, e: 7 };
  [7, 3, 6, 7, 1].forEach((e, i) => (n[`2-${i + 1}`] = { t: 2900 + i * 30, d: 1, m: 3, e }));
  n["3-1"] = { t: 3300, d: 2, m: 3, e: 1 };
  return n;
}

async function preparer(page: Page, n: object): Promise<void> {
  await page.addInitScript((p) => {
    if (sessionStorage.getItem("cap")) return;
    sessionStorage.setItem("cap", "1");
    localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true }));
    localStorage.setItem("jump:campagne", JSON.stringify({ v: 1, n: p }));
  }, n);
}

test("le panneau de la campagne : étoiles des cartes, « 2 / 3 », totaux", async ({ page }) => {
  await preparer(page, progression());
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?menu&campagne");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForSelector("#campagne-panneau:not([hidden])");
  await page.locator('[data-place="2-2"]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, "jcg9-panneau.png") });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, "jcg9-panneau-telephone.png") });
});

test("l'écran Look aux paliers d'étoiles et le Désert", async ({ page }) => {
  const tout: Record<string, { t: number; d: number; m: number; e: number }> = {};
  for (let m = 1; m <= 6; m++) for (let k = 1; k <= 8; k++) tout[`${m}-${k}`] = { t: 3000, d: 0, m: 1, e: m <= 3 || (m === 4 && k <= 4) ? 7 : 0 };
  await preparer(page, tout); // 3 × 24 + 12 = 84 étoiles : les paliers 24, 48 et 72 ; les six mondes finis (le Désert : mirage, scarabées, momie, turban)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?menu");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForSelector("#menu-look");
  await page.locator("#menu-look").click();
  await page.waitForSelector('#look[data-pret="1"]');
  await page.locator("#look-cat-chapeau").click();
  await page.locator("#look-objet-croissant").click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, "jcg9-look-etoiles.png") });
  await page.locator("#look-cat-arrivee").click();
  await page.locator("#look-objet-scarabees").click();
  await page.locator("#look-essai-arrivee").click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, "jcg9-look-desert.png") });
});
