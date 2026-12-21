import { expect, test } from "@playwright/test";
import { bestPilotRun, createObstaclesTrack, encodeReplay } from "@cdj/sim";

// Lot TM2 (spec tout entier « Régression » : la CI de nuit et la CI complète ; la CI de PR a les tests de simulation) — les obstacles animés dans le vrai jeu : le scénario `?scenario=obstacles` (barrière, pistons, portes, pont-levis) se finit par la rediffusion du pilote d'auteur, sans toucher un seul
// obstacle (`race.hits`) ; le rendu (chargé à la demande) est dans la scène, avec ses feux ; une voiture lâchée à fond droit dans le premier obstacle est arrêtée net (le compteur monte).
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(240_000);

const URL = "/?debug&scenario=obstacles&quality=2&ghost=off&shake=0&home=0";

test("le pilote d'auteur finit le scénario des obstacles sans en toucher un", async ({ page }) => {
  const track = createObstaclesTrack();
  const run = bestPilotRun(track)!;
  expect(run.hits).toBe(0);
  await page.goto(URL);
  await page.waitForFunction(() => window.__cdj?.phase);
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate((c) => window.__cdj.autoplay(c), encodeReplay(run.replay));
  for (let guard = 0; guard < 3000; guard++) {
    const fini = await page.evaluate(() => {
      window.__cdj.advance(120);
      return (window.__cdj.race as unknown as { finishMs: number }).finishMs >= 0;
    });
    if (fini) break;
  }
  const etat = await page.evaluate(() => {
    const r = window.__cdj.race as unknown as { hits: number; finishMs: number };
    return { hits: r.hits, finishMs: r.finishMs };
  });
  expect(etat.finishMs).toBeGreaterThan(0);
  expect(etat.hits).toBe(0);
});

test("lâchée à fond droit, la voiture est arrêtée net par le premier obstacle qu'elle trouve fermé", async ({ page }) => {
  await page.goto(URL);
  await page.waitForFunction(() => window.__cdj?.phase);
  await page.evaluate(() => window.__cdj.manual(true));
  await page.keyboard.down("ArrowUp");
  let hits = 0;
  for (let guard = 0; guard < 600 && hits === 0; guard++) {
    hits = await page.evaluate(() => {
      window.__cdj.advance(60);
      return (window.__cdj.race as unknown as { hits: number }).hits;
    });
  }
  await page.keyboard.up("ArrowUp");
  expect(hits).toBeGreaterThan(0);
});
