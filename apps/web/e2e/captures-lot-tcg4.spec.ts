import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { REGISTRE_CAMPAGNE, campagneCircuit, campagneTrackId, encodeReplay, type Replay } from "@cdj/sim";
import { test, type Page } from "./fixtures";

// Lot TCG4 (outil, pas un test de CI) : les quatre captures du README — l'écran de la campagne, la course avec les fantômes des médailles, « Dépassé ! », l'arrivée.
//   CAPTURES=1 npx playwright test captures-lot-tcg4 --project=chromium
// La course est celle du pilote partie une seconde en retard (elle dépasse le fantôme bronze), jouée pas à pas (`__cdj.manual`) ; une image est dessinée avant chaque capture.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(600_000);
test.use({ viewport: { width: 1280, height: 720 }, locale: "fr-FR", deviceScaleFactor: 1 });

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const capture = (page: Page, nom: string) => page.screenshot({ path: join(OUT, `lot-TCG4-${nom}.jpg`), type: "jpeg", quality: 80 });

/** Une image dessinée en temps réel, puis de nouveau figée ; `attente` laisse finir une animation de l'interface. */
async function dessiner(page: Page, attente = 400) {
  await page.evaluate(
    () =>
      new Promise<void>((fin) => {
        window.__cdj.manual(false);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            window.__cdj.manual(true);
            fin();
          }),
        );
      }),
  );
  await page.waitForTimeout(attente);
}

test("captures du lot TCG4 : l'écran de la campagne", async ({ page }) => {
  // Une coupe 1 finie avec des médailles variées (records posés dans le navigateur, au format des records) : la coupe 2 est ouverte.
  const records: Record<string, string> = {};
  const facteurs = [0.95, 1.0, 1.03, 0.97, 1.06];
  REGISTRE_CAMPAGNE.coupes[0]!.circuits.forEach((e, n) => {
    const ms = Math.round(e.pilote * facteurs[n]!);
    records[`cdj:best:${campagneTrackId({ coupe: 0, circuit: n }, e.g)}`] = JSON.stringify({ ms, splits: [], replay: "", simVersion: e.sim, medal: null });
  });
  await page.addInitScript((r) => {
    if (sessionStorage.getItem("capture")) return;
    sessionStorage.setItem("capture", "1");
    for (const [k, v] of Object.entries(r)) localStorage.setItem(k, v);
  }, records);
  await page.goto("/?campagne&debug&api=demo");
  await page.locator("#campagne-panneau").waitFor({ state: "visible", timeout: 90_000 }); // lot TCG10 : le panneau dans le menu
  await page.locator('button[data-coupe="2"]').click();
  await page.locator('button.cp-carte[data-circuit="1-3"]').click();
  await page.waitForTimeout(400);
  await capture(page, "campagne");
});

test("captures du lot TCG4 : la course, « Dépassé ! », l'arrivée", async ({ page }) => {
  const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
  const enRetard: Replay = { ...c.authorReplay, runs: [{ count: 60, steer: 0, throttle: 0, brake: 0, respawn: 0 }, ...c.authorReplay.runs] };
  await page.goto("/?campagne=1-1&debug&api=demo");
  await page.waitForFunction(() => window.__cdj?.phase === "racing" && !!window.__cdj.campagne, undefined, { timeout: 90_000 });
  await page.locator("#btn-ghost").click(); // lot TCG11 : les fantômes sont masqués par défaut
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(enRetard));
  // La course : les quatre fantômes devant (le départ passé, quatre secondes de course).
  for (let garde = 0; garde < 400 && (await page.evaluate(() => (window.__cdj.car as { tick?: number } | null)?.tick ?? 0)) < 240; garde++) await page.evaluate(() => window.__cdj.advance(20));
  await dessiner(page);
  await capture(page, "course");
  // « Dépassé ! » : juste après le dépassement du fantôme bronze.
  for (let garde = 0; garde < 2000 && (await page.evaluate(() => window.__cdj.campagne!.depasses.length)) === 0; garde++) await page.evaluate(() => window.__cdj.advance(4));
  await dessiner(page, 350);
  await capture(page, "depasse");
  // L'arrivée : la médaille tombée, « Circuit fini ! », Suivant / Rejouer / Menu (le ralenti fini, en temps réel).
  for (let garde = 0; garde < 200 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; garde++) await page.evaluate(() => window.__cdj.advance(60));
  await page.evaluate(() => window.__cdj.manual(false));
  await page.locator("#campagne-suivant").waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(2500);
  await capture(page, "arrivee");
});
