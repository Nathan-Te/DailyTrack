import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JM1 (outil, pas un test) : un cercle et son orbite, un ascenseur en route, une dalle qui tremble puis qui tombe, un cercle sous le tir d'un canon.
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jm1 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

interface J {
  phase: string;
  platforms: { kind: string[]; shake: number[]; visible: boolean[]; y: number[]; ride: number } | null;
  attempt: { status: string; time: number };
  manual(on: boolean): void;
  advance(n: number): unknown;
}

async function ouvrir(page: Page, search: string): Promise<boolean> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/${search}`);
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => ["ready", "playing", "finished"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  return true;
}

test("un cercle et son orbite", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=manege&variante=0&theme=neon&debug&accueil=0")), "WebGL indisponible");
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.advance(150);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, "jm1-cercle.png") });
});

test("un ascenseur en route", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=tour-ascenseurs&variante=0&theme=usine&solution&debug&accueil=0")), "WebGL indisponible");
  await page.waitForFunction(() => {
    const p = (window as unknown as { __jump: J }).__jump.platforms;
    return !!p && p.ride >= 0 && p.kind[p.ride] === "ascenseur" && p.y[p.ride]! < 12;
  }, undefined, { timeout: 60_000, polling: 16 });
  await page.screenshot({ path: join(OUT, "jm1-ascenseur.png") });
});

test("une dalle qui tremble, puis qui tombe", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=dalles&variante=0&theme=glace&solution&debug&accueil=0")), "WebGL indisponible");
  await page.waitForFunction(() => {
    const p = (window as unknown as { __jump: J }).__jump.platforms;
    return !!p && p.shake.some((s, i) => p.kind[i] === "chute" && Math.abs(s) > 0.03);
  }, undefined, { timeout: 60_000, polling: 8 });
  await page.screenshot({ path: join(OUT, "jm1-dalle-tremble.png") });
});

test("un cercle sous le tir d'un canon", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=manege-canon&variante=2&theme=nuit&debug&accueil=0")), "WebGL indisponible");
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.advance(290);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, "jm1-cercle-canon.png") });
});
