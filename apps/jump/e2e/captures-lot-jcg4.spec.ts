import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { hasWebGL, withPhone } from "./phone";

// Captures du lot JCG4 (outil, pas un test) : le tutoriel d'arrivée de Jump — « Saute » au clavier, « Garde le doigt sur SAUT » sur téléphone (le bouton pulse), « Danger » et « Prêt à sauter ! ».
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg4 --project=chromium` (dans `apps/jump`). Pas à pas (`manual`, `advance`) : aucune image ne dépend du temps réel.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(300_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });
const PREUVE = /"preuve":\s*"([^"]+)"/.exec(readFileSync(new URL("../../../packages/jump-sim/src/tutorielDonnees.ts", import.meta.url), "utf8"))?.[1] ?? "";

interface J {
  tutoriel: { courante: string | null; fin: boolean } | null;
  manual(on: boolean): void;
  advance(n: number): unknown;
  autoplay(code?: string): number;
}

/** Joue la preuve du niveau, pas à pas, jusqu'à ce que la consigne `id` soit à l'écran (ou, pour `fin`, l'écran de fin). */
async function jusqua(page: Page, id: string): Promise<void> {
  await page.evaluate(
    async ([cible]) => {
      const j = (window as unknown as { __jump: J }).__jump;
      const image = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      for (let i = 0; i < 600; i++) {
        const t = j.tutoriel;
        if (cible === "fin" ? t?.fin : t?.courante === cible) break;
        j.advance(6);
        await image();
      }
      for (let i = 0; i < 4; i++) await image();
    },
    [id] as const,
  );
}

async function ouvrir(page: Page, langue = "fr"): Promise<boolean> {
  await page.addInitScript((l) => localStorage.setItem("jump:lang", l), langue);
  await page.goto("/?tutoriel&debug");
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => (window as unknown as { __jump?: { phase: string } }).__jump?.phase === "ready");
  await page.evaluate((code) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.autoplay(code);
  }, PREUVE);
  await page.addStyleTag({ content: "#debug, #stamp, #touchdebug { display: none !important; }" }); // l'outil de débogage (`?debug`) sert à piloter, pas à montrer (après le pas à pas : le décompte ne tourne pas en temps réel entre-temps)
  return true;
}

test("ordinateur : « Saute », « Danger », « Prêt à sauter ! »", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  test.skip(!(await ouvrir(page)), "WebGL indisponible");
  await jusqua(page, "sauter");
  await page.screenshot({ path: join(OUT, "jcg4-1-saute-clavier.png") });
  await jusqua(page, "danger");
  await page.screenshot({ path: join(OUT, "jcg4-3-danger.png") });
  await jusqua(page, "fin");
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, "jcg4-4-fin.png") });
  await context.close();
});

test("téléphone : « Garde le doigt sur SAUT », le bouton pulse", async ({ browser }) => {
  await withPhone(browser, { width: 844, height: 390 }, async (page) => {
    test.skip(!(await ouvrir(page)), "WebGL indisponible");
    await jusqua(page, "maintenir");
    await page.screenshot({ path: join(OUT, "jcg4-2-maintenir-tactile.png") });
  });
});
