import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { FIXED_NOW, atInstant } from "./clock";
import { hasWebGL } from "./phone";
import { tutorielFait } from "./tutorielFait";

// Captures du lot JCG5 (outil, pas un test) : le menu principal de Jump sur Du Jour (ordinateur ; téléphone en paysage, le personnage en plein saut ; téléphone en portrait).
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg5 --project=chromium` (dans `apps/jump`). La capture CrazyGames vient de `crazygames/e2e/build.spec.ts` (`CAPTURES=1`, `captures/menu-*.png`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

for (const [nom, w, h, saute] of [["ordinateur", 1440, 900, false], ["paysage", 844, 390, true], ["portrait", 390, 844, false]] as const) {
  test(`menu ${nom}`, async ({ browser }) => {
    await atInstant(browser, FIXED_NOW, async (page) => {
      await tutorielFait(page);
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/?menu");
      test.skip(!(await hasWebGL(page)), "WebGL indisponible");
      await page.waitForSelector("#menu-principal:not([hidden])");
      await page.waitForTimeout(600);
      if (saute) {
        await page.locator("#menu-heros").click();
        await page.waitForTimeout(260); // au sommet du saut
      }
      await page.screenshot({ path: join(OUT, `jcg5-menu-${nom}.png`) });
    }, { deviceScaleFactor: 2 });
  });
}
