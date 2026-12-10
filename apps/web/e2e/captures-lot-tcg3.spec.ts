import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createTutorielTrack, encodeReplay, runPilot } from "@cdj/sim";
import { test, newClockedContext, type Page } from "./fixtures";

// Lot TCG3 (outil, pas un test de CI) : les captures du README — deux consignes du tutoriel (« Tourner », « Freiner » dans l'épingle), sur ordinateur et sur téléphone.
//   CAPTURES=1 npx playwright test captures-lot-tcg3 --project=chromium
// Le pilote automatique fait le tour pas à pas (`__cdj.manual`) jusqu'à la consigne voulue ; une seule image est dessinée au moment de la capture.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(600_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const code = encodeReplay(runPilot(createTutorielTrack()).replay);

async function jusqua(page: Page, consigne: string) {
  await page.evaluate((c) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(c);
  }, code);
  for (let garde = 0; garde < 2000 && (await page.evaluate(() => window.__cdj.tutoriel?.courante)) !== consigne; garde++) await page.evaluate(() => window.__cdj.advance(4));
  // Une image dessinée (temps réel, une image d'écart), puis de nouveau figée ; l'entrée de la plaque a le temps de finir.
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
  await page.waitForTimeout(400);
}

for (const appareil of [
  { nom: "ordinateur", viewport: { width: 1280, height: 720 }, adresse: "/?tutoriel&debug&appareil=ordinateur", touch: false },
  { nom: "telephone", viewport: { width: 844, height: 390 }, adresse: "/?tutoriel&debug&touch=1&appareil=telephone", touch: true },
]) {
  test(`captures du lot TCG3 : ${appareil.nom}`, async ({ browser }) => {
    const context = await newClockedContext(browser, { viewport: appareil.viewport, locale: "fr-FR", deviceScaleFactor: 1, hasTouch: appareil.touch, isMobile: appareil.touch });
    const page = await context.newPage();
    for (const consigne of ["tourner", "freiner"]) {
      await page.goto(appareil.adresse);
      await page.waitForFunction(() => window.__cdj?.phase === "racing" && window.__cdj.tutoriel !== null, undefined, { timeout: 90_000 });
      await jusqua(page, consigne);
      await page.screenshot({ path: join(OUT, `lot-TCG3-${consigne}-${appareil.nom}.jpg`), type: "jpeg", quality: 80 });
    }
  });
}
