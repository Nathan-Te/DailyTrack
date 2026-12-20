import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { CELL, PLAQUES_TRACK_SPEC, bestPilotRun, cellKey, createAutopilot, createPlaquesTrack, createRace, encodeReplay, stepRace, type PilotRun, type Track } from "@cdj/sim";

// Lot TM1 (outil, pas un test de CI) : quatre images du scénario `?scenario=plaques` (les plaques spéciales de la v25), caméra loin, la voiture conduite par la rediffusion du
// pilote d'auteur : la plaque glissante qui approche, le rebond (la voiture en l'air), le moteur coupé avant la descente, la direction bloquée avant le saut.
//   CAPTURES=1 npx playwright test captures-lot-tm1 --project=chromium   → docs/lots/img/lot-TM1-*.jpg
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

/** Le pas où la voiture est au plus haut dans la seconde qui suit son passage sur le bloc `index` (le rebond, vu en l'air). */
function auPlusHaut(track: Track, run: PilotRun, index: number): number {
  const race = createRace(track);
  const drive = createAutopilot(track, { grip: run.grip, wall: run.wall, cut: run.cut });
  let depuis = -1;
  let meilleur = { y: -Infinity, t: 0 };
  for (let t = 0; t < run.ticks; t++) {
    stepRace(race, drive(race));
    const b = track.cells.get(cellKey(Math.floor(race.car.x / CELL), Math.floor(race.car.z / CELL)));
    if (depuis < 0 && b && b.index >= index) depuis = t;
    if (depuis >= 0 && t - depuis < 120 && race.car.y > meilleur.y) meilleur = { y: race.car.y, t };
  }
  return meilleur.t;
}

async function image(page: Page, code: string, tick: number, file: string, premier: boolean) {
  await page.goto("/?debug&scenario=plaques&quality=2&ghost=off&shake=0&home=0");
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
  await page.waitForTimeout(900);
  writeFileSync(file, await page.screenshot({ type: "jpeg", quality: 85 }));
}

const tokens = PLAQUES_TRACK_SPEC.split(" ");
const CAS = [
  { nom: "1-glissante", index: tokens.indexOf("Eg"), avance: 2 },
  { nom: "2-rebond", index: tokens.indexOf("Eb"), avance: -2 },
  { nom: "3-moteur-coupe", index: tokens.indexOf("C"), avance: 2 },
  { nom: "4-direction-bloquee", index: tokens.indexOf("Ed"), avance: 2 },
];

test("captures du lot TM1 : scénario des plaques spéciales", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  const track = createPlaquesTrack();
  const run = bestPilotRun(track)!;
  const code = encodeReplay(run.replay);
  for (const [i, cas] of CAS.entries()) await image(page, code, cas.nom.includes("rebond") ? auPlusHaut(track, run, cas.index) : avantLeBloc(track, run, cas.index, cas.avance), join(OUT, `lot-TM1-${cas.nom}.jpg`), i === 0);
});
