import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DT, encodeReplay, parseTrack, runPilot } from "../../../packages/sim/src/index";
import { installerMurs } from "../../../packages/sim/src/murs";
import { modeRecette, newClockedContext, test } from "./fixtures";

// Captures du lot TR5 (outil, pas un test) : `CAPTURES=1 npx playwright test captures-lot-tr5 --project=chromium`. Les dix thèmes sur **le même circuit**
// (le 8-1 de la campagne, qui a un looping), aux mêmes points de vue, **caméra de course derrière la voiture**. 844 × 390, en français, GT.
// `OUT` : le dossier ; `THEMES` : la liste ; `POINTS` : « nom:secondes » après le départ ; `ADRESSE` : des paramètres ajoutés (`rendu=ancien`) ;
// `OBSTACLES=0` : sans la vue du scénario des obstacles.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(1_800_000);
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../test-results/tr5");
const ADRESSE = process.env.ADRESSE ? `&${process.env.ADRESSE}` : "";
const THEMES = (process.env.THEMES ?? "stade,campagne,rallye,ville,canyon,banquise,lagon,col,nuit,volcan").split(",");
const POINTS = (process.env.POINTS ?? "depart:0.8,route:9").split(",").filter(Boolean).map((p) => p.split(":") as [string, string]);
const OBSTACLES = process.env.OBSTACLES !== "0";

const SPEC: string = JSON.parse(readFileSync(new URL("../../../packages/sim/src/campagne-track.json", import.meta.url), "utf8")).coupes[7].circuits[0].spec;

test("captures du lot TR5", async ({ browser }) => {
  mkdirSync(OUT, { recursive: true });
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, locale: "fr-FR" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
  installerMurs(); // le 8-1 a un looping
  const run = runPilot(parseTrack("test", SPEC), { grip: 0.9 });
  const ouvrir = async (query: string) => {
    await page.goto(`/?home=0&debug&fps=0&api=demo&ghost=off&fx=off&timescale=0.0001&voiture=gt&quality=2&palier=3&${query}${ADRESSE}`);
    await page.waitForFunction(() => window.__cdj?.phase === "countdown", undefined, { timeout: 180_000 });
    await page.addStyleTag({ content: "#rendu-doux { display: none }" });
    // Le décor n'est posé qu'à l'arrêt : en pause le temps qu'il entre dans la scène.
    await page.keyboard.press("KeyP");
    await page.waitForFunction(() => window.__cdj.decor.dansScene, undefined, { timeout: 180_000 });
    await page.keyboard.press("KeyP");
    await page.evaluate(() => window.__cdj.manual(true));
  };
  const avancer = (n: number) => page.evaluate((k) => window.__cdj.advance(k), n);
  const depart = async () => {
    while ((await page.evaluate(() => window.__cdj.phase)) === "countdown") await avancer(6);
  };
  const prendre = async (nom: string) => {
    const vues = await page.evaluate(() => window.__cdj.render.renderFrames);
    await page.evaluate(() => window.__cdj.manual(false));
    await page.waitForFunction((n) => window.__cdj.render.renderFrames >= n + 6, vues, { timeout: 180_000 });
    await page.evaluate(() => window.__cdj.manual(true));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, `${nom}.png`) });
  };

  for (const theme of THEMES) {
    await ouvrir(`spec=${encodeURIComponent(SPEC)}&theme=${theme}`);
    await page.evaluate((c) => window.__cdj.autoplay(c), encodeReplay(run.replay));
    await depart();
    let pas = 0;
    for (const [nom, secondes] of POINTS) {
      const cible = Math.round(Number(secondes) / DT);
      while (pas < cible) {
        const n = Math.min(60, cible - pas);
        await avancer(n);
        pas += n;
      }
      await prendre(`${theme}-${nom}`);
    }
    if (OBSTACLES) {
      await ouvrir(`scenario=obstacles&theme=${theme}`);
      await depart();
      await page.keyboard.down("ArrowUp");
      for (let k = 0; k < 6; k++) await avancer(30);
      await prendre(`${theme}-obstacles`);
      await page.keyboard.up("ArrowUp");
    }
  }
  await context.close();
});
