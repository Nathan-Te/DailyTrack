import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES_PIECES, PIECES, clePiece, dailyCircuit, dailyTrackId, encodeReplay, etatGarage, formatDay, runPilot } from "@cdj/sim";
import { expect, modeRecette, newClockedContext, test, TODAY, type Page } from "./fixtures";

// Captures du README du lot TCG11b (outil, pas un test) : `CAPTURES=1 npx playwright test captures-tcg11b` (`OUT=…` change le dossier). Chromium, paysage 844 × 390 @2, en français.
// Un serveur simulé dans la page (aucune base partagée) qui donne **toutes** les pièces : (1) flammes violettes au bouton « Turbo », (2) la plaque noire derrière la voiture, (3) autocollants et
// jantes de profil, (4) l'arrivée du circuit du jour : la ligne « Nouvelle pièce » et « Essayer ».
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(300_000);
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/plateforme/lots/img");
mkdirSync(OUT, { recursive: true });
const API = "https://api.pieces.test";
const TOUTES = CATEGORIES_PIECES.flatMap((cat) => PIECES[cat].slice(1).map((id) => clePiece(cat, id)));

async function serveur(page: Page, nouvelles: string[] = [], gagnees: string[] = TOUTES) {
  const circuit = dailyCircuit(TODAY);
  const run = runPilot(circuit.track, { grip: 0.9 });
  const date = formatDay(TODAY);
  const progres = { jours: 60, or: 12, auteur: 6, serie: 30 };
  await page.route(`${API}/**`, async (route) => {
    const url = new URL(route.request().url());
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } });
    if (route.request().method() === "OPTIONS") return json({});
    if (url.pathname === `/api/day/${date}`) return json({ date, number: circuit.number, trackId: dailyTrackId(TODAY), variant: 0, theme: null });
    if (url.pathname === "/api/submit")
      return json({ accepted: true, improved: true, ms: run.finishMs, splits: [], respawns: 0, bestMs: run.finishMs, rank: 1, participants: 1, medal: "gold", garage: { progres, voitures: etatGarage(progres), nouvelles: [], pieces: { nouvelles } } });
    if (url.pathname.endsWith("/leaderboard")) return json({ date, participants: 1, top: [], me: null });
    if (url.pathname === "/api/garage") return json({ progres, voitures: etatGarage(progres), choix: null, pieces: { gagnees } });
    return json({ error: "not_found" }, 404);
  });
  return run;
}

async function ouvrirGarage(page: Page) {
  await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await page.locator("#menu-garage").click();
  await expect(page.locator("#garage")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#garage-pieces-compteur")).toHaveText(/\d+ \/ \d+/, { timeout: 30_000 });
}

const choisir = async (page: Page, onglet: string, cle: string) => {
  await page.locator(`#garage-onglet-${onglet}`).click();
  await page.locator(`[data-piece="${cle}"]`).click();
  await page.waitForTimeout(700);
};

test("captures : le Garage enrichi et l'arrivée", async ({ browser }) => {
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: "fr-FR", isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
  await serveur(page);
  await ouvrirGarage(page);
  await page.waitForTimeout(1500);

  await choisir(page, "flammes", "flammes:violette");
  await page.locator("#garage-turbo").click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, "tcg11b-1-flammes-turbo.png") });
  await page.locator("#garage-turbo").click();

  await choisir(page, "plaque", "plaque:noire");
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, "tcg11b-2-plaque.png") });

  await choisir(page, "sticker", "sticker:eclair");
  await choisir(page, "jantes", "jantes:or");
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, "tcg11b-3-autocollants-jantes.png") });
  await page.keyboard.press("Escape");
  await context.close();
});

test("captures : l'arrivée « Nouvelle pièce »", async ({ browser }) => {
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: "fr-FR", isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem("cdj:name", "Garagiste"); });
  const run = await serveur(page, ["flammes:violette"]);
  await page.goto(`/?debug&timescale=6&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.phase === "countdown" || window.__cdj?.phase === "racing");
  await page.evaluate((c) => window.__cdj.autoplay(c), encodeReplay(run.replay));
  await page.waitForFunction(() => window.__cdj.phase === "finished", undefined, { timeout: 90_000 });
  await expect(page.locator(".arrivee__piece")).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, "tcg11b-4-arrivee.png") });
  await context.close();
});

test("captures : l'aperçu d'une pièce pas encore gagnée", async ({ browser }) => {
  const context = await newClockedContext(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: "fr-FR", isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
  await serveur(page, [], []);
  await ouvrirGarage(page);
  await page.waitForTimeout(1500);
  await page.locator('#garage-onglet-flammes').click();
  await page.locator('[data-piece="flammes:violette"]').click({ force: true });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(OUT, "tcg11b-5-apercu-verrouillee.png") });
  await context.close();
});
