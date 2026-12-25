import { newClockedContext, test, TODAY, type Page } from "./fixtures";
import { campagneCircuit, dailyCircuit, encodeReplay, runPilot } from "@cdj/sim";

// Lot UI2-T : captures de la course et de l'arrivée (ordinateur, téléphone, portrait, claire et nuit). Outil (`CAPTURES=1 npx playwright test captures-lot-ui2`), jamais en CI.
test.setTimeout(600_000);
const DOSSIER = process.env.CAPTURES_DOSSIER ?? "../../docs/lots/lot-UI2-T";

const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
const campagne = encodeReplay(c.authorReplay);
const jour = encodeReplay(runPilot(dailyCircuit(TODAY).track, { grip: 0.9 }).replay);
const FORMATS = {
  ordinateur: { viewport: { width: 1280, height: 720 } },
  telephone: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};

async function course(page: Page, url: string, code: string, prefixe: string) {
  await page.goto(url);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 120_000 });
  await page.evaluate((r) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(r);
  }, code);
  for (let i = 0; i < 8; i++) await page.evaluate(() => window.__cdj.advance(120));
  await page.screenshot({ path: `${DOSSIER}/${prefixe}-course.jpg`, type: "jpeg", quality: 80 });
  for (let i = 0; i < 200 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(120));
  await page.evaluate(() => window.__cdj.manual(false)); // la boucle repart : la vue de l'arrivée se cadre
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${DOSSIER}/${prefixe}-arrivee.jpg`, type: "jpeg", quality: 80 });
}

for (const [format, options] of Object.entries(FORMATS))
  for (const ambiance of ["claire", "nuit"]) {
    if (format === "portrait" && ambiance === "nuit") continue;
    test(`${format} ${ambiance}`, async ({ browser }) => {
      for (const [nom, url, code] of [
        ["campagne", "/?campagne=1-1&debug&api=demo", campagne],
        ["jour", `/?debug&api=${encodeURIComponent("http://127.0.0.1:8787")}`, jour],
      ] as const) {
        const context = await newClockedContext(browser, { ...options, locale: "fr-FR" });
        await context.addInitScript((a) => localStorage.setItem("cdj:ambiance", a), ambiance);
        const page = await context.newPage();
        await course(page, url, code, `${nom}-${format}-${ambiance}`);
        await context.close();
      }
    });
  }
