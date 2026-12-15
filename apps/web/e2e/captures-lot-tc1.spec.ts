import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { CELL, TECHNIQUES_TRACK_SPEC, bestPilotRun, cellKey, createAutopilot, createRace, createTechniquesTrack, encodeReplay, stepRace, type PilotRun, type Track } from "@cdj/sim";

// Lot TC1 (outil, pas un test de CI) : quatre images du scénario `?scenario=techniques` (les séquences techniques de la v24), caméra loin, la voiture conduite par la
// rediffusion du pilote d'auteur : la chicane serrée, les épingles enchaînées, le revêtement qui change (terre), le petit saut de placement.
//   CAPTURES=1 npx playwright test captures-lot-tc1 --project=chromium   → docs/lots/img/lot-TC1-*.jpg
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(900_000);
test.use({ viewport: { width: 844, height: 390 } });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
const SCENE_SEULE = "body > *:not(canvas) { visibility: hidden !important; }";

/** Le pas où le pilote arrive `avance` blocs avant le bloc `index` (on voit la séquence venir). */
function avantLeBloc(track: Track, run: PilotRun, index: number, avance = 1): number {
  const race = createRace(track);
  const drive = createAutopilot(track, { grip: run.grip, wall: run.wall, cut: run.cut });
  for (let t = 0; t < run.ticks; t++) {
    stepRace(race, drive(race));
    const b = track.cells.get(cellKey(Math.floor(race.car.x / CELL), Math.floor(race.car.z / CELL)));
    if (b && b.index >= index - avance) return t;
  }
  return Math.floor(run.ticks / 2);
}

async function image(page: Page, code: string, tick: number, file: string) {
  await page.goto("/?debug&scenario=techniques&quality=2&ghost=off&shake=0&home=0");
  await page.waitForFunction(() => window.__cdj?.phase);
  await page.keyboard.press("c");
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate((c) => window.__cdj.autoplay(c), code);
  for (let guard = 0; guard < 2400; guard++) {
    const at = await page.evaluate(() => (window.__cdj.phase === "racing" ? (window.__cdj.car as unknown as { tick: number }).tick : -1));
    if (at >= tick) break;
    await page.evaluate((n) => window.__cdj.advance(n), at < 0 ? 60 : tick - at > 120 ? Math.min(60, tick - at - 120) : Math.min(2, tick - at));
  }
  await page.keyboard.press("p");
  await page.waitForFunction(() => window.__cdj.paused);
  await page.evaluate(() => window.__cdj.manual(false));
  await page.addStyleTag({ content: SCENE_SEULE });
  await page.waitForTimeout(900);
  writeFileSync(file, await page.screenshot({ type: "jpeg", quality: 85 }));
}

const tokens = TECHNIQUES_TRACK_SPEC.split(" ");
const CAS = [
  { nom: "1-chicane-serree", index: tokens.indexOf("L") },
  { nom: "2-epingles-enchainees", index: tokens.indexOf("L", tokens.indexOf("S@cp")) },
  { nom: "3-revetement-terre", index: tokens.indexOf("R/t") - 1 },
  { nom: "4-saut-placement", index: tokens.indexOf("K") - 1 },
];

test("captures du lot TC1 : scénario des séquences techniques", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  const track = createTechniquesTrack();
  const run = bestPilotRun(track)!;
  const code = encodeReplay(run.replay);
  for (const cas of CAS) await image(page, code, avantLeBloc(track, run, cas.index), join(OUT, `lot-TC1-${cas.nom}.jpg`));
});
