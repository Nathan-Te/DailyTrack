import { expect, test } from "@playwright/test";
import { encodeReplay, runPilot, salonCircuit } from "@cdj/sim";

// Lot TCG6 : le Live Lobby de Daily Track (`?mode=salon&robots`, ce que le menu de CrazyGames ouvre). Un parcours de joueur nouveau : les robots roulent sur le circuit de la session
// (cinq voitures en piste, nommées et marquées « Robot »), ton temps entre au classement parmi eux, puis le podium tombe à la fin de la session. Salon de démonstration (`api=demo`,
// sessions de 2 minutes, horloge pilotable : outils `?debug`). Le calcul des robots et leur absence du serveur sont testés sans navigateur (`test/salonRobots.test.ts`).
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(240_000);

const LEN = 2 * 60_000;
const T0 = 1791549980000;
const SESSION = Math.floor(T0 / LEN);
const START = SESSION * LEN;
const END = START + LEN;
const circuit = salonCircuit(SESSION);
const pilot = runPilot(circuit.track, { grip: 0.9, wall: circuit.track.blocks.some((b) => b.floorless) });
const code = encodeReplay(pilot.replay);

test("Live Lobby : les robots roulent, ton temps entre au classement, le podium tombe à la fin", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => localStorage.setItem("cdj:name", "Testeur"));
  await page.goto(`/?mode=salon&api=demo&robots&debug&salonMinutes=2&salonAt=${START + 30_000}&timescale=4`);
  await page.waitForFunction(() => window.__cdj?.salon?.trackId, undefined, { timeout: 60_000 });
  expect(await page.evaluate(() => document.body.classList.contains("lobby"))).toBe(true);
  await expect(page.locator("#medals")).toContainText("LIVE");

  // Cinq robots au classement (le fil de travail les calcule un à un), aucun joueur : la démonstration du Live Lobby n'a pas de faux pilotes.
  await page.waitForFunction(() => (window.__cdj.salon!.board?.rows.filter((r) => r.robot).length ?? 0) >= 5, undefined, { timeout: 120_000, polling: 500 });
  const board = await page.evaluate(() => window.__cdj.salon!.board!);
  expect(board.rows).toHaveLength(5);
  expect(board.rows.every((r) => r.robot && /^Robot /.test(r.name))).toBe(true);
  expect(board.rows.map((r) => r.ms)).toEqual([...board.rows.map((r) => r.ms)].sort((a, b) => a - b));
  await expect(page.locator("#board .ligne--robot")).toHaveCount(5);
  await expect(page.locator("#board .ligne--robot svg.salon-robot")).toHaveCount(5);

  // En piste : cinq voitures de robots, étiquetées. Une course déjà partie garde ses fantômes : un nouveau départ prend les cinq.
  await expect
    .poll(
      async () => {
        const g = await page.evaluate(() => window.__cdj.salon!.ghosts?.count ?? 0);
        if (g < 5 && (await page.evaluate(() => window.__cdj.phase)) === "racing") await page.keyboard.press("Enter");
        return g;
      },
      { timeout: 120_000, intervals: [1500] },
    )
    .toBe(5);
  const g = await page.evaluate(() => window.__cdj.salon!.ghosts!);
  expect(g.names.every((n) => /^Robot /.test(n))).toBe(true);
  expect(g.rejected).toBe(0);
  await page.waitForFunction(() => window.__cdj.salon!.ghosts!.labels >= 1, undefined, { timeout: 30_000 });

  // Ton temps entre au classement, parmi les robots (jamais à leur place dans le serveur : il n'y est pas).
  await page.evaluate((c) => window.__cdj.autoplay(c), code);
  await expect(page.locator("#finish")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator("#finish .rank")).toContainText(/\d+(er|e) sur 6/, { timeout: 20_000 });
  const apres = await page.evaluate(() => window.__cdj.salon!);
  expect(apres.stats.submits).toBe(1);
  expect(apres.board!.rows).toHaveLength(6);
  expect(apres.board!.rows.filter((r) => r.robot)).toHaveLength(5);
  expect(apres.board!.me).toMatchObject({ name: "Testeur", ms: pilot.finishMs });
  // Le classement affiché est compact (les premiers et tes voisins) : tes robots y restent marqués, ta ligne est là.
  expect(await page.locator("#board .ligne--robot").count()).toBeGreaterThanOrEqual(3);
  expect(await page.locator("#board .row.me").count()).toBe(1);

  // La fin de la session : le podium en marches, un robot y garde son icône et son nom, pas de ligne à partager.
  await page.evaluate((ms) => window.__cdj.salon!.setNow(ms), END - 800);
  await expect(page.locator("#podium")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("#podium .marche")).toHaveCount(3);
  await expect(page.locator("#podium")).toContainText("Robot ");
  await expect(page.locator("#podium .marche svg.salon-robot").first()).toBeVisible();
  expect(errors).toEqual([]);
});

// Lot T-SR : les robots roulent aussi sur Du Jour — le Salon de Du Jour garde son habillage (pas de `body.lobby`, pas de plaque LIVE), des robots marqués complètent la piste, ton temps entre au
// classement, le podium tombe. Même scénario que celui de l'aperçu (`/?mode=salon&salonMinutes=2` : sans `?api=`, la démonstration, sans joueur fictif).
test("Du Jour : des robots marqués roulent avec toi, ton temps entre au classement, le podium tombe à la fin", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => localStorage.setItem("cdj:name", "Testeur"));
  await page.goto(`/?mode=salon&debug&salonMinutes=2&salonAt=${START + 30_000}&timescale=4`);
  await page.waitForFunction(() => window.__cdj?.salon?.trackId, undefined, { timeout: 60_000 });
  // L'habillage de Du Jour : ni l'écran du Live Lobby ni sa plaque.
  expect(await page.evaluate(() => document.body.classList.contains("lobby"))).toBe(false);
  await expect(page.locator("#medals")).not.toContainText("LIVE");

  await page.waitForFunction(() => (window.__cdj.salon!.board?.rows.filter((r) => r.robot).length ?? 0) >= 5, undefined, { timeout: 120_000, polling: 500 });
  const board = await page.evaluate(() => window.__cdj.salon!.board!);
  expect(board.rows).toHaveLength(5);
  expect(board.rows.every((r) => r.robot && /^Robot /.test(r.name) && /^robot-\d$/.test(r.ref))).toBe(true);
  await expect(page.locator("#board .ligne--robot svg.salon-robot")).toHaveCount(5);
  // Un robot est en retrait (italique, couleur atténuée) : on ne le prend pas pour un joueur.
  await expect(page.locator("#board .ligne--robot .ligne__nom").first()).toHaveCSS("font-style", "italic"); // (le classement se redessine : l'attente refait la lecture)

  await expect
    .poll(
      async () => {
        const g = await page.evaluate(() => window.__cdj.salon!.ghosts?.count ?? 0);
        if (g < 5 && (await page.evaluate(() => window.__cdj.phase)) === "racing") await page.keyboard.press("Enter");
        return g;
      },
      { timeout: 120_000, intervals: [1500] },
    )
    .toBe(5);
  expect((await page.evaluate(() => window.__cdj.salon!.ghosts!)).names.every((n) => /^Robot /.test(n))).toBe(true);

  await page.evaluate((c) => window.__cdj.autoplay(c), code);
  await expect(page.locator("#finish")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator("#finish .rank")).toContainText(/\d+(er|e) sur 6/, { timeout: 20_000 });
  const apres = await page.evaluate(() => window.__cdj.salon!);
  expect(apres.stats.submits).toBe(1); // ton temps seul part au serveur : aucun robot
  expect(apres.board!.rows.filter((r) => r.robot)).toHaveLength(5);
  expect(apres.board!.me).toMatchObject({ name: "Testeur", ms: pilot.finishMs });

  // Le podium de Du Jour : la liste, un robot qui monte reste marqué (icône, nom « Robot … »).
  await page.evaluate((ms) => window.__cdj.salon!.setNow(ms), END - 800);
  await expect(page.locator("#podium")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("#podium .marche")).toHaveCount(0);
  await expect(page.locator("#podium .place")).toHaveCount(3);
  await expect(page.locator("#podium")).toContainText("Robot ");
  expect(await page.locator("#podium .ligne--robot svg.salon-robot").count()).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});
