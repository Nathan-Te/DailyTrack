import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DT, dailyCircuit, encodeReplay, parseDay, runPilot, type ThemeName } from "@cdj/sim";
import { modeRecette, newClockedContext, test } from "./fixtures";

// Captures du lot TR2 (outil, pas un test) : `CAPTURES=1 npx playwright test captures-lot-tr2 --project=chromium`. 844 × 390 @2, en français, GT.
// `OUT` : le dossier ; `ADRESSE` : des paramètres ajoutés (`rendu=ancien`) ; `THEME` : le thème ; `POINTS` : « nom:part » du tour du pilote (0 = sur la grille).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(600_000);
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../test-results/tr2");
const DATE = "2026-10-06";
const THEME = (process.env.THEME ?? "canyon") as ThemeName;
const ADRESSE = process.env.ADRESSE ? `&${process.env.ADRESSE}` : "";
const POINTS = (process.env.POINTS ?? "depart:0,arche:0.3,virage:0.62").split(",").map((p) => p.split(":") as [string, string]);
const SCENARIOS = (process.env.SCENARIOS ?? "plaques,obstacles").split(",").filter(Boolean);
const ROULE = Number(process.env.ROULE ?? 90);
const VUES_SCENARIO = Number(process.env.VUES ?? 4);
const QUALITE = process.env.PALIER ?? "3";

test(`captures du thème ${THEME}`, async ({ browser }) => {
  mkdirSync(OUT, { recursive: true });
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
  const run = runPilot(dailyCircuit(parseDay(DATE)!, 0, THEME).track, { grip: 0.9 });
  const ouvrir = async (query: string) => {
    await page.goto(`/?home=0&debug&fps=0&api=demo&ghost=off&fx=off&timescale=0.0001&voiture=gt&theme=${THEME}&quality=2&palier=${QUALITE}${query}${ADRESSE}`);
    await page.waitForFunction(() => window.__cdj?.phase === "countdown", undefined, { timeout: 120_000 });
    await page.addStyleTag({ content: "#rendu-doux { display: none }" });
    // Le décor du thème arrive à la demande et n'est posé qu'à l'arrêt : en pause le temps qu'il entre dans la scène (lot TR3 : sans cela, pas de décor).
    await page.keyboard.press("KeyP");
    await page.waitForFunction(() => window.__cdj.decor.dansScene, undefined, { timeout: 120_000 });
    await page.keyboard.press("KeyP");
    await page.evaluate(() => window.__cdj.manual(true));
  };
  const avancer = (n: number) => page.evaluate((k) => window.__cdj.advance(k), n);
  // Le pas à pas ne dessine pas : on le lève le temps de quelques images (le temps est presque arrêté, `timescale`).
  const prendre = async (nom: string) => {
    const vues = await page.evaluate(() => window.__cdj.render.renderFrames);
    await page.evaluate(() => window.__cdj.manual(false));
    await page.waitForFunction((n) => window.__cdj.render.renderFrames >= n + 4, vues, { timeout: 120_000 });
    await page.evaluate(() => window.__cdj.manual(true));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, `${nom}.png`) });
  };

  await ouvrir(`&seed=${DATE}`);
  await page.evaluate((c) => window.__cdj.autoplay(c), encodeReplay(run.replay));
  await avancer(30);
  let pas = 0; // pas de course déjà joués (le décompte se joue d'abord)
  for (const [nom, part] of POINTS) {
    const cible = Math.round((run.finishMs / 1000 / DT) * Number(part));
    if (cible > 0) {
      if (pas === 0) {
        while ((await page.evaluate(() => window.__cdj.phase)) === "countdown") await avancer(6);
      }
      while (pas < cible) {
        const n = Math.min(60, cible - pas);
        await avancer(n);
        pas += n;
      }
    }
    await prendre(nom);
  }

  for (const scenario of SCENARIOS) {
    await ouvrir(`&scenario=${scenario}`);
    while ((await page.evaluate(() => window.__cdj.phase)) === "countdown") await avancer(30);
    // Tout droit, l'accélérateur tenu : une vue tous les `ROULE` pas (les plaques et les obstacles sont le long de la ligne droite).
    await page.keyboard.down("ArrowUp");
    for (let i = 1; i <= VUES_SCENARIO; i++) {
      for (let k = 0; k < ROULE; k += 30) await avancer(30);
      await prendre(`${scenario}-${i}`);
    }
    await page.keyboard.up("ArrowUp");
  }
  await context.close();
});
