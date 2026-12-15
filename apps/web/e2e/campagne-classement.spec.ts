import { expect, test, type Page } from "./fixtures";
import { campagneCircuit, encodeReplay, runPilot } from "@cdj/sim";

// Lot PCG2 (famille Régression : le budget de 900 s de la CI de PR est plein ; la nuit, la CI complète de main et le bouton de mise en production le lancent) : le classement de chaque circuit de la campagne. Un joueur nouveau finit le 1-1 (`?campagne`), choisit un pseudo, voit sa place (« #1 / 1 ») ; le bouton « Classement » montre
// les premiers et sa ligne ; il le refait, et le meilleur temps est gardé. Avec le VRAI serveur local (port 8787) : il rejoue la course sur le circuit refait depuis le registre.
// Les courses sont celles du pilote avec des réglages que les fantômes des médailles n'ont pas (une copie d'un fantôme est refusée : `apps/api/test/campagne.test.ts`).
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(180_000);

const API = "http://127.0.0.1:8787";

/** Fait courir le pilote (pas à pas, indépendant de la vitesse de la machine) jusqu'à l'arrivée. */
async function courir(page: Page, replay: string): Promise<void> {
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, replay);
  for (let i = 0; i < 120 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
}

test("finir le 1-1 : le pseudo, la place « #1 / 1 », le classement du circuit ; un second tour garde le meilleur temps", async ({ page }) => {
  const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
  const course = (grip: number) => {
    const run = runPilot(c.track, { grip });
    expect(run.valid).toBe(true);
    return { code: encodeReplay(run.replay), ms: run.finishMs };
  };
  const rapide = course(0.9);
  const lente = course(0.6);

  await page.goto(`/?campagne&debug&api=${encodeURIComponent(API)}`);
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 60_000 });
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  await courir(page, rapide.code);

  // Pas de compte : l'arrivée demande un pseudo (la course reste locale tant qu'il n'est pas choisi).
  const arrivee = page.locator("#finish");
  const pseudo = `Pilote${Date.now() % 100000}`;
  await expect(arrivee.locator("#campagne-pseudo")).toBeVisible();
  await expect(page.locator("#campagne-place")).toHaveCount(0);
  await arrivee.locator("#campagne-pseudo").fill(pseudo);
  await arrivee.locator(".campagne-pseudo button[type=submit]").click();

  // La place : « #1 / 1 » (un seul joueur sur ce circuit de ce serveur).
  const place = arrivee.locator("#campagne-place");
  await expect(place).toBeVisible({ timeout: 30_000 });
  await expect(place.locator(".campagne-place__valeur")).toHaveText(/^#\d+ \/ \d+$/);
  const premiere = await place.getAttribute("data-rang");

  // Le classement du circuit : les premiers et ta ligne (la tienne est marquée).
  await page.locator("#campagne-classement-bouton").click();
  const panneau = page.locator("#campagne-classement");
  await expect(panneau).toBeVisible();
  await expect(panneau.locator('[data-moi="oui"]')).toHaveCount(1, { timeout: 30_000 });
  await expect(panneau.locator('[data-moi="oui"]')).toContainText(pseudo);
  await expect(panneau.locator("[data-cle=campagne-total]")).toContainText(/\d/);
  await panneau.locator(".dj-barre-jeu__retour").click();
  await expect(panneau).toBeHidden();

  // Un second tour, plus lent : le meilleur temps est gardé, la place reste celle du meilleur, plus de pseudo demandé.
  await page.locator("#campagne-rejouer").click();
  await page.waitForFunction(() => window.__cdj.phase !== "finished");
  await courir(page, lente.code);
  await expect(arrivee.locator("#campagne-pseudo")).toHaveCount(0);
  await expect(arrivee.locator("#campagne-place")).toBeVisible({ timeout: 30_000 });
  expect(await arrivee.locator("#campagne-place").getAttribute("data-rang")).toBe(premiere);
  // Le serveur n'a gardé qu'une ligne pour ce joueur et le meilleur temps (rapide < lente).
  const lb = (await (await fetch(`${API}/api/campagne/1-1/leaderboard?limit=50`)).json()) as { top: { name: string; ms: number }[] };
  const miens = lb.top.filter((l) => l.name === pseudo);
  expect(miens).toHaveLength(1);
  expect(miens[0]!.ms).toBe(rapide.ms);
  expect(rapide.ms).toBeLessThan(lente.ms);
});
