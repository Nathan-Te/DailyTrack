import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { CELL, OBSTACLES_TRACK_SPEC, bestPilotRun, cellKey, createAutopilot, createObstaclesTrack, createRace, encodeReplay, stepRace, type PilotRun, type Track } from "@cdj/sim";

// Lot TM2 (outil, pas un test de CI) : quatre images — trois obstacles du scénario `?scenario=obstacles` (barrière, pistons, pont-levis), vus de loin pendant que le pilote d'auteur les approche, et
// l'accueil d'un jour qui met les obstacles à l'honneur (« Aujourd'hui : obstacles »).
//   CAPTURES=1 npx playwright test captures-lot-tm2 --project=chromium   → docs/lots/img/lot-TM2-*.jpg
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(900_000);
test.use({ viewport: { width: 844, height: 390 } });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
const SCENE_SEULE = "body > *:not(canvas) { visibility: hidden !important; }";

/** Le pas où le pilote arrive `avance` blocs avant le bloc `index`. */
function avantLeBloc(track: Track, run: PilotRun, index: number, avance: number): number {
  const race = createRace(track);
  const drive = createAutopilot(track, { grip: run.grip, wall: run.wall, cut: run.cut });
  for (let t = 0; t < run.ticks; t++) {
    stepRace(race, drive(race));
    const b = track.cells.get(cellKey(Math.floor(race.car.x / CELL), Math.floor(race.car.z / CELL)));
    if (b && b.index >= index - avance) return t;
  }
  return Math.floor(run.ticks / 2);
}

async function image(page: Page, code: string, tick: number, file: string, premier: boolean) {
  await page.goto("/?debug&scenario=obstacles&quality=2&ghost=off&shake=0&home=0");
  await page.waitForFunction(() => window.__cdj?.phase);
  if (premier) await page.keyboard.press("c"); // la caméra choisie est gardée d'une page à l'autre : un seul appui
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
  await page.waitForTimeout(1200); // le rendu des obstacles se charge à la demande
  writeFileSync(file, await page.screenshot({ type: "jpeg", quality: 85 }));
}

const tokens = OBSTACLES_TRACK_SPEC.split(" ");
const CAS = [
  { nom: "1-barriere", index: tokens.findIndex((t) => t.startsWith("Ob")), avance: 0 },
  { nom: "2-pistons", index: tokens.findIndex((t) => t.startsWith("Op")), avance: 1 },
  { nom: "3-pont-levis", index: tokens.findIndex((t) => t.startsWith("Ol")), avance: 0 },
];

test("captures du lot TM2 : les obstacles du scénario, puis l'accueil d'un jour d'obstacles", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  const track = createObstaclesTrack();
  const run = bestPilotRun(track)!;
  const code = encodeReplay(run.replay);
  for (const [i, cas] of CAS.entries()) await image(page, code, avantLeBloc(track, run, cas.index, cas.avance), join(OUT, `lot-TM2-${cas.nom}.jpg`), i === 0);
  // Le 21/12/2026 est un jour des obstacles (sac de la v26) : l'accueil l'annonce. L'horloge de la page est posée ce jour-là (l'accueil ne s'ouvre que sur le circuit d'aujourd'hui) ; l'aide est déjà lue.
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "99"));
  await page.clock.install({ time: new Date("2026-12-21T12:00:00+01:00") });
  await page.goto("/?home=1&quality=2");
  await page.waitForSelector(".home-mecanique", { timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(1200);
  writeFileSync(join(OUT, "lot-TM2-4-accueil.jpg"), await page.screenshot({ type: "jpeg", quality: 85 }));
});
