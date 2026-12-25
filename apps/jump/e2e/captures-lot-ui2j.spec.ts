import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";
import { tutorielFait } from "./tutorielFait";

// Captures du lot UI2-J (outil, pas un test) : la partie et les deux arrivées, puis les écrans qui n'ont pas été refaits, dans les deux ambiances.
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-ui2j --project=chromium` (dans `apps/jump`). `TOUT=1` ajoute les écrans non refaits.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.describe.configure({ mode: "serial" });
test.setTimeout(400_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img/ui2j");
mkdirSync(OUT, { recursive: true });

interface J {
  phase: string;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}
const AVANCEE = { v: 1, f: true, n: Object.fromEntries([1, 2, 3, 4, 5].flatMap((m) => Array.from({ length: 8 }, (_, i) => [`${m}-${i + 1}`, { t: 90000, d: 3, m: 4 }]))) };

const ORDI = { viewport: { width: 1280, height: 720 } };
const TEL = { viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 };
const PORTRAIT = { viewport: { width: 390, height: 844 }, hasTouch: true };

async function page1(browser: Browser, f: object, ambiance: "claire" | "nuit"): Promise<Page> {
  const ctx = await browser.newContext({ ...f, locale: "fr-FR", baseURL: "http://localhost:4174" });
  const page = await ctx.newPage();
  await tutorielFait(page);
  await page.addInitScript(
    ([a, p]) => {
      localStorage.setItem("cdj:ambiance", a as string);
      localStorage.setItem("jump:campagne", JSON.stringify(p));
      localStorage.setItem("jump:aide", "1");
    },
    [ambiance, AVANCEE] as const,
  );
  return page;
}
const pret = (page: Page) => page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
const nette = async (page: Page) => {
  await page.addStyleTag({ content: "#debug,#tuned,#stamp,#touchdebug{display:none !important}" });
  if (await page.evaluate(() => "ontouchstart" in window)) await page.evaluate(() => document.body.classList.add("touch", "touch-seen"));
};
/** Avance la preuve de l'auteur de `n` pas (ou jusqu'à la fin), à l'écran. */
async function jouer(page: Page, n: number, depart = false): Promise<void> {
  if (depart) {
    await page.evaluate(() => {
      const j = (window as unknown as { __jump: J }).__jump;
      j.manual(true);
      j.autoplay();
    });
    await page.waitForTimeout(2600);
  }
  await page.evaluate(async (pas) => {
    const j = (window as unknown as { __jump: J }).__jump;
    for (let i = 0; i < pas && j.phase !== "finished" && j.phase !== "carnage"; i += 4) {
      j.advance(4);
      if (i % 40 === 0) await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
  }, n);
  await page.waitForTimeout(500);
}
async function passer(page: Page): Promise<void> {
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
}

for (const [nom, f, ambiance] of [
  ["ordi-claire", ORDI, "claire"],
  ["ordi-nuit", ORDI, "nuit"],
  ["tel-claire", TEL, "claire"],
  ["tel-nuit", TEL, "nuit"],
  ["portrait", PORTRAIT, "claire"],
] as const) {
  test(`campagne 1-1 et défi du jour (${nom})`, async ({ browser }) => {
    const page = await page1(browser, f, ambiance);
    await page.goto("/?campagne=1-1&debug");
    test.skip(!(await hasWebGL(page)), "WebGL indisponible");
    await pret(page);
    await nette(page);
    await jouer(page, 600, true);
    await page.screenshot({ path: join(OUT, `${nom}-partie.png`) });
    await jouer(page, 100_000);
    await passer(page);
    await page.waitForSelector("#campagne-arrivee:not([hidden])");
    await page.waitForTimeout(3000);
    await page.screenshot({ path: join(OUT, `${nom}-arrivee-campagne.png`) });
    await page.goto("/?debug");
    await page.locator("#home-play").click({ timeout: 60_000 });
    await nette(page);
    await jouer(page, 600, true);
    await page.screenshot({ path: join(OUT, `${nom}-partie-jour.png`) });
    await jouer(page, 100_000);
    await passer(page);
    await page.waitForSelector("#arrival:not([hidden])");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(OUT, `${nom}-arrivee-jour.png`) });
    await page.context().close();
  });
}

test("les niveaux qui montent et la gravité inversée (téléphone)", async ({ browser }) => {
  for (const id of ["1-6", "4-5", "5-2"]) {
    const page = await page1(browser, TEL, "claire");
    await page.goto(`/?campagne=${id}&debug`);
    await pret(page);
    await nette(page);
    let n = 0;
    for (const pas of [700, 800, 900]) {
      await jouer(page, pas, n === 0);
      await page.screenshot({ path: join(OUT, `niveau-${id}-${++n}.png`) });
    }
    await page.context().close();
  }
});

test("les écrans pas encore refaits", async ({ browser }) => {
  test.skip(!process.env.TOUT, "TOUT=1");
  for (const ambiance of (process.env.AMB ? [process.env.AMB as "claire" | "nuit"] : (["claire", "nuit"] as const))) {
    for (const [nom, url, clic] of [
      ["accueil", "/", null],
      ["menu", "/?menu", null],
      ["campagne", "/?menu&campagne", null],
      ["classement", "/?menu&classement", null],
      ["reglages", "/?menu&reglages", null],
      ["look", "/?menu&look", null],
      ["archives", "/?menu&archives", null],
      ["pause", "/?debug", "#home-play"],
    ] as const) {
      const page = await page1(browser, ORDI, ambiance);
      await page.goto(url);
      await page.waitForTimeout(3500);
      if (clic) {
        await page.locator(clic).click();
        await page.waitForTimeout(1500);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
      }
      await page.screenshot({ path: join(OUT, `ecran-${nom}-${ambiance}.png`) });
      await page.context().close();
    }
  }
});
