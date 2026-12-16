import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { hasWebGL } from "./phone";
import { tutorielFait } from "./tutorielFait";

// Captures du lot JCG6 (outil, pas un test) : le panneau de la campagne, un niveau avec ses fantômes, « Overtake! » au premier point de passage, l'arrivée avec sa médaille.
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg6 --project=chromium` (dans `apps/jump`).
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

/** Quelques niveaux finis (temps en pas, morts, médaille 0 Diamant … 3 Bronze), pour que le panneau montre un parcours. */
const AVANCEE = { v: 1, f: true, n: { "1-1": { t: 1900, d: 0, m: 1 }, "1-2": { t: 2400, d: 2, m: 2 }, "1-3": { t: 2600, d: 1, m: 3 }, "1-4": { t: 3300, d: 4, m: 4 }, "1-5": { t: 3100, d: 0, m: 0 } } };

test("panneau de la campagne", async ({ page }) => {
  await tutorielFait(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((a) => localStorage.setItem("jump:campagne", JSON.stringify(a)), AVANCEE);
  await page.goto("/?menu&campagne");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForSelector("#campagne-panneau:not([hidden])");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, "jcg6-panneau.png") });
});

test("niveau, dépassé, arrivée", async ({ page }) => {
  await tutorielFait(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?campagne=1-1&debug");
  test.skip(!(await hasWebGL(page)), "WebGL indisponible");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await page.addStyleTag({ content: "#debug{display:none !important}" }); // `?debug` ouvre `__jump` ; sa surimpression n'est pas l'image
  await page.waitForTimeout(800);
  // La preuve de l'auteur franchit le premier point de passage avant l'or, l'argent et le bronze : « Overtake! » s'affiche.
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.autoplay();
  });
  await page.waitForTimeout(2600); // le « 3, 2, 1 » du départ s'efface (horloge murale), puis les pas se jouent
  const vu = await page.evaluate(async () => {
    const j = (window as unknown as { __jump: J }).__jump;
    for (let i = 0; i < 4000; i++) {
      j.advance(2);
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (document.getElementById("campagne-depasse")?.classList.contains("campagne-depasse--vue")) return true;
      if (j.phase === "finished") return false;
    }
    return false;
  });
  if (vu) await page.screenshot({ path: join(OUT, "jcg6-depasse.png") });
  // Plus loin dans le niveau, les fantômes sont étalés derrière lui (le départ « 3, 2, 1 » est passé).
  await page.waitForTimeout(2500);
  await page.evaluate(async () => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.advance(700);
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, "jcg6-niveau.png") });
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    for (let i = 0; i < 4000 && j.phase !== "finished"; i++) j.advance(2);
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await page.waitForSelector("#campagne-arrivee:not([hidden])");
  await page.waitForTimeout(3200);
  await page.screenshot({ path: join(OUT, "jcg6-arrivee.png") });
});
