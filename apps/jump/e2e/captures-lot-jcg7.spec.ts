import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JCG7 (outil, pas un test) : le menu avec la tuile Look, l'écran Look (ordinateur et téléphone en paysage), le déblocage à l'arrivée d'un niveau de campagne avec « Try it ».
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg7 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

interface J {
  phase: string;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}

/** Le monde 1 fini, puis 2-1 et 2-2 (10 niveaux) : la casquette, les yeux ronds, Menthe, Pousse, Étincelles. */
const DIX = ["1-1", "1-2", "1-3", "1-4", "1-5", "1-6", "1-7", "1-8", "2-1", "2-2"];
const NIVEAUX = Object.fromEntries(DIX.map((id, i) => [id, { t: 2400 + i * 50, d: i % 3, m: 3 }]));
/** Quatre niveaux finis : finir le 1-5 débloque Menthe (5 niveaux). */
const QUATRE = Object.fromEntries(DIX.slice(0, 4).map((id) => [id, { t: 2000, d: 0, m: 3 }]));
const LOOK = { v: 1, look: { corps: "menthe", yeux: "ronds", chapeau: "casquette", trainee: "poussiere", mort: "pixels", arrivee: "eclat" }, chutes: 0, vus: [], attente: false };

async function preparer(page: Page, niveaux: object, look = true): Promise<void> {
  await page.addInitScript(
    ([n, l]) => {
      if (sessionStorage.getItem("cap")) return;
      sessionStorage.setItem("cap", "1");
      localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true }));
      localStorage.setItem("jump:campagne", JSON.stringify({ v: 1, n }));
      if (l) localStorage.setItem("jump:look", JSON.stringify(l));
    },
    [niveaux, look ? LOOK : null] as const,
  );
}

test("menu et écran Look", async ({ page }) => {
  await preparer(page, NIVEAUX);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?menu");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForSelector("#menu-look");
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, "jcg7-menu.png") });
  await page.locator("#menu-look").click();
  await page.waitForSelector('#look[data-pret="1"]');
  await page.locator("#look-cat-chapeau").click();
  await page.locator("#look-objet-pousse").click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, "jcg7-look.png") });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator("#look-cat-trainee").click();
  await page.locator("#look-objet-etincelles").click();
  await page.locator("#look-essai-saut").click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(OUT, "jcg7-look-telephone.png") });
});

test("déblocage à l'arrivée", async ({ page }) => {
  await preparer(page, QUATRE, false);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?campagne=1-5&debug");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await page.waitForFunction(() => (window as unknown as { __jump: { apparence: unknown } }).__jump.apparence !== null);
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    const n = j.autoplay();
    for (let t = 1; t <= n + 10 && j.phase !== "finished"; t++) j.advance(1);
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await page.waitForSelector("#look-deblocage");
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, "jcg7-deblocage.png") });
});
