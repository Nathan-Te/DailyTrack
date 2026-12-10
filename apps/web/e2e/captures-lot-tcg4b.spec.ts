import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { campagneCircuit, encodeReplay } from "@cdj/sim";
import { test, type Page } from "./fixtures";

// Lot TCG4b (outil, pas un test de CI) : les deux captures du README — le départ du 1-1 avec les quatre fantômes des médailles, qui sont de vraies courses.
//   CAPTURES=1 npx playwright test captures-lot-tcg4b --project=chromium
// Le joueur roule comme le pilote automatique (à fond dès le départ), joué pas à pas (`__cdj.manual`) ; une image est dessinée avant chaque capture.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(600_000);
test.use({ viewport: { width: 1280, height: 720 }, locale: "fr-FR", deviceScaleFactor: 1 });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const capture = (page: Page, nom: string) => page.screenshot({ path: join(OUT, `lot-TCG4b-${nom}.jpg`), type: "jpeg", quality: 80 });

/** Une image dessinée en temps réel, puis de nouveau figée. */
async function dessiner(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((fin) => {
        window.__cdj.manual(false);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            window.__cdj.manual(true);
            fin();
          }),
        );
      }),
  );
  await page.waitForTimeout(300);
}

const avancerJusqua = async (page: Page, pas: number) => {
  for (let garde = 0; garde < 2000 && (await page.evaluate(() => (window.__cdj.car as { tick?: number } | null)?.tick ?? 0)) < pas; garde++) await page.evaluate(() => window.__cdj.advance(4));
};

test("captures du lot TCG4b : le départ du 1-1, les fantômes ensemble puis séparés", async ({ page }) => {
  const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
  await page.goto("/?campagne=1-1&debug&api=demo");
  await page.waitForFunction(() => window.__cdj?.phase === "racing" && window.__cdj.campagne?.ecran === false, undefined, { timeout: 90_000 });
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(c.authorReplay));
  // 1,5 s après le « GO! » : tout le monde à fond sur la ligne droite, ensemble.
  await avancerJusqua(page, 180);
  await dessiner(page);
  await capture(page, "depart");
  // 7 s : après les premiers virages, les fantômes se sont séparés selon leur pilotage (le Diamant devant, le Bronze derrière).
  await avancerJusqua(page, 840);
  await dessiner(page);
  await capture(page, "virages");
  console.log(JSON.stringify(await page.evaluate(() => ({ campagne: window.__cdj.campagne }))));
});
