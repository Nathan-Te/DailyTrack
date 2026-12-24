import { expect, test, type Page } from "./fixtures";
import { campagneCircuit, encodeReplay, replayRace, type Replay } from "@cdj/sim";

// Lot TCG4 : la campagne (`?campagne`). Un parcours de joueur nouveau : le panneau des coupes dans le menu (lot TCG10 ; le 1-1 ouvert, le 1-2 fermé), la course du 1-1 avec les fantômes des
// médailles (le bronze dépassé : « Dépassé ! »), l'arrivée (médaille, « Suivant » : retour au panneau, sur la carte du 1-2), et le 1-2 ouvert. **Rien n'est envoyé au serveur.** La logique (déblocage, fantômes,
// dépassement) est testée sans navigateur (`test/campagne.test.ts`) ; le registre figé, par `packages/sim/test/campagne-*.test.ts`.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const API = "http://127.0.0.1:8787";

/** Les envois au serveur (tout ce qui n'est pas une lecture) : la campagne n'en fait aucun. */
function envois(page: Page): string[] {
  const vus: string[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith(API) && r.method() !== "GET" && r.method() !== "OPTIONS") vus.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  return vus;
}

test("finir le 1-1 (et dépasser le fantôme bronze) ouvre le 1-2 ; rien n'est envoyé au serveur", async ({ page }) => {
  const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
  // La course du pilote, partie en retard pour finir entre l'argent et le bronze (lot TCG4b : les seuils sont les temps des fantômes, de vraies courses) : il dépasse le
  // fantôme bronze en route et finit avec le bronze.
  const retard = Math.round((((c.medals.silver + c.medals.bronze) / 2 - c.authorMs) * 120) / 1000);
  const enRetard: Replay = { ...c.authorReplay, runs: [{ count: retard, steer: 0, throttle: 0, brake: 0, respawn: 0 }, ...c.authorReplay.runs] };
  const fin = replayRace(c.track, enRetard);
  expect(fin.finished).toBe(true);
  expect(fin.finishMs).toBeLessThan(c.medals.bronze);
  expect(fin.finishMs).toBeGreaterThan(c.medals.silver);

  const vus = envois(page);
  await page.goto(`/?campagne&debug&api=${encodeURIComponent(API)}`);
  // Le panneau de la campagne : la coupe 1, le 1-1 ouvert (« Play »), le 1-2 fermé ; les temps des quatre médailles du 1-1.
  const panneau = page.locator("#campagne-panneau");
  await expect(panneau).toBeVisible({ timeout: 60_000 });
  await expect(panneau.locator('button.cp-carte[data-circuit="1-1"]')).toHaveAttribute("data-etat", "en-cours");
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).toHaveAttribute("data-etat", "verrouille");
  await expect(panneau.locator('button[data-coupe="2"]')).toHaveClass(/cp-coupe--fermee/);
  await expect(panneau.locator(".cp-temps__ligne")).toHaveCount(4);
  await expect(page.locator("#campagne-courir")).toHaveAttribute("data-circuit", "1-1");
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  // Lot TCG11 : les fantômes sont masqués par défaut ; le bouton fantôme les montre.
  expect((await page.evaluate(() => window.__cdj.campagne!.fantomes as { actif: boolean }[])).filter((f) => f.actif)).toEqual([]);
  await expect(page.locator("#btn-ghost")).toHaveAttribute("aria-pressed", "false");
  await page.locator("#btn-ghost").click();
  await expect(page.locator("#btn-ghost")).toHaveAttribute("aria-pressed", "true");
  // Les quatre fantômes des médailles roulent (aucune médaille encore) ; la prochaine médaille (une seule, lot UI2-T) est en haut à droite.
  const fantomes = await page.evaluate(() => window.__cdj.campagne!.fantomes as { medaille: string; actif: boolean }[]);
  expect(fantomes.filter((f) => f.actif).map((f) => f.medaille)).toEqual(["bronze", "silver", "gold", "author"]);
  // Lot TCG4b : les fantômes sont de vraies courses, au même pas que la course du joueur (au départ, tous sur la ligne).
  expect((await page.evaluate(() => window.__cdj.campagne!.fantomes as { pas: number }[])).map((f) => f.pas)).toEqual([0, 0, 0, 0]);
  await expect(page.locator("#medals .campagne-cibles__ligne")).toHaveAttribute("data-medaille", "bronze");
  // La course, pas à pas (indépendante de la vitesse de la machine).
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(enRetard));
  for (let i = 0; i < 80 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
  expect(await page.evaluate(() => window.__cdj.campagne!.depasses)).toEqual(["bronze"]);
  // Les fantômes des médailles plus rapides que toi ont fini au temps exact de leur médaille.
  const arrivees = await page.evaluate(() => Object.fromEntries((window.__cdj.campagne!.fantomes as { medaille: string; arriveeMs: number }[]).map((f) => [f.medaille, f.arriveeMs])));
  expect(arrivees).toMatchObject({ silver: c.medals.silver, gold: c.medals.gold, author: c.medals.author });
  expect(await page.evaluate(() => window.__cdj.audio.log)).toContain("depasse");
  // L'arrivée : la médaille de bronze, le premier temps, « Suivant » vers le 1-2 ; le 1-2 est ouvert.
  const arrivee = page.locator("#finish");
  await expect(arrivee.locator(".campagne-med--bronze")).toHaveCount(1);
  await expect(arrivee.locator(".campagne-record")).toHaveText("Circuit fini !");
  await expect(page.locator("#campagne-suivant")).toBeVisible();
  expect(await page.evaluate(() => window.__cdj.campagne!.ouverts)).toEqual(["1-1", "1-2"]);
  expect(vus).toEqual([]);
  // « Suivant » ramène au panneau, sur la carte du 1-2 (lot TCG10) ; « Play » lance le 1-2.
  await page.locator("#campagne-suivant").click();
  await expect(panneau).toBeVisible({ timeout: 60_000 });
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#campagne-courir").click();
  await page.waitForURL(/campagne=1-2/);
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-2" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  // Le bronze du 1-1 est gagné : sur le 1-1, son fantôme ne roulerait plus (le 1-2, lui, n'a encore aucune médaille : quatre fantômes).
  expect((await page.evaluate(() => window.__cdj.campagne!.fantomes as { actif: boolean }[])).filter((f) => f.actif)).toHaveLength(4);
  // De retour sur le 1-1, bronze en poche : seuls les fantômes meilleurs roulent (le choix « affichés » est gardé).
  await page.goto(`/?campagne=1-1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1", undefined, { timeout: 60_000 });
  const restants = await page.evaluate(() => window.__cdj.campagne!.fantomes as { medaille: string; actif: boolean }[]);
  expect(restants.filter((f) => f.actif).map((f) => f.medaille)).toEqual(["silver", "gold", "author"]);
  expect(vus).toEqual([]);
});
