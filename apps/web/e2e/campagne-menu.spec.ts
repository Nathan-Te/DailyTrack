import { expect, test, type Page } from "./fixtures";
import { campagneCircuit, encodeReplay, type Replay } from "@cdj/sim";

// Lot TCG10 : la campagne s'ouvre dans le menu (`?menu`), sans écran de chargement. Un parcours de joueur nouveau : le menu → « Campaign » ouvre le panneau **dans la page** (aucune
// navigation, donc aucun chargement) → une autre coupe, une autre carte (le décor suit) → « Play » : la course du 1-1 (son chargement normal) → l'arrivée → « Menu » ramène au panneau,
// sur la carte suivante (le 1-2). La mise en page du panneau (téléphone, ordinateur) : captures du lot ; les règles de la campagne : `campagne.spec.ts` et `test/campagne.test.ts`.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

/** Fait rouler une rediffusion pas à pas jusqu'à l'arrivée (indépendant de la vitesse de la machine). */
async function rouler(page: Page, replay: Replay) {
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(replay));
  for (let i = 0; i < 100 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
}

test("menu → campagne sans écran de chargement → 1-1 → retour au panneau", async ({ page }) => {
  await page.goto("/?menu&home=1&debug");
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#menu-principal")).toBeVisible();

  // Le panneau s'ouvre dans la page : la même page (aucun chargement) et un décor tout de suite (la capture du circuit).
  // (un marqueur posé dans la page : une navigation, donc un chargement, le ferait disparaître ; l'adresse, elle, change par `history.pushState`, pour le retour du navigateur)
  await page.evaluate(() => ((window as unknown as { __marqueur: number }).__marqueur = 1));
  const memePage = () => page.evaluate(() => (window as unknown as { __marqueur?: number }).__marqueur === 1);
  await page.locator("#menu-campagne").click();
  const panneau = page.locator("#campagne-panneau");
  await expect(panneau).toBeVisible({ timeout: 10_000 });
  expect(await memePage()).toBe(true);
  expect(await page.evaluate(() => window.__cdj.ui.home)).toBe(true); // le menu est toujours là, dessous
  const fond = panneau.locator(".cp-fond").first();
  await expect(fond).toHaveAttribute("src", /.+/);

  // Dix coupes en bandeau, cinq cartes ; le 1-1 est la carte en cours, le 1-2 est fermé (mais se regarde : ses temps, « Finis le 1-1 pour l'ouvrir »).
  await expect(panneau.locator("button[data-coupe]")).toHaveCount(10);
  await expect(panneau.locator("button.cp-carte")).toHaveCount(5);
  await expect(panneau.locator('button.cp-carte[data-circuit="1-1"]')).toHaveAttribute("data-etat", "en-cours");
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).toHaveAttribute("data-etat", "verrouille");
  await expect(panneau.locator(".cp-temps__ligne")).toHaveCount(4);
  await expect(page.locator("#campagne-courir")).toHaveAttribute("data-circuit", "1-1");

  // Une autre carte : le décor change (fondu), « Play » est désactivé sur un circuit fermé.
  const decorAvant = await fond.getAttribute("src");
  await panneau.locator('button.cp-carte[data-circuit="1-2"]').click();
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#campagne-courir")).toBeDisabled();
  await expect.poll(async () => (await panneau.locator(".cp-fond").evaluateAll((l) => l.map((i) => (i as HTMLImageElement).src))).some((s) => s && s !== decorAvant)).toBe(true);
  // Les coupes fermées ne se choisissent pas (la coupe 2 s'ouvre quand la coupe 1 est finie : `campagne.spec.ts`, `test/campagne.test.ts`).
  await expect(panneau.locator('button[data-coupe="2"]')).toHaveAttribute("aria-disabled", "true");
  expect(await memePage()).toBe(true);

  // Le retour du panneau : le menu revient, dans la même page ; on rouvre sur la coupe 1.
  await page.locator("#campagne-retour").click();
  await expect(panneau).toBeHidden();
  await expect(page.locator("#menu-principal")).toBeVisible();
  expect(await memePage()).toBe(true);
  await page.locator("#menu-campagne").click();
  await expect(panneau).toBeVisible();
  await expect(panneau.locator('button.cp-carte[data-circuit="1-1"]')).toHaveAttribute("aria-pressed", "true");

  // « Play » : la course du 1-1 garde son chargement normal (une autre page) ; on la finit.
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  await rouler(page, campagneCircuit({ coupe: 0, circuit: 0 })!.authorReplay);
  await expect(page.locator("#campagne-suivant")).toHaveText("Suivant");

  // « Menu » à l'arrivée : le panneau de la campagne, sur la carte suivante (le 1-2, ouvert par le 1-1), le 1-1 fini avec sa médaille.
  await page.locator("#finish-home").click();
  await expect(panneau).toBeVisible({ timeout: 60_000 });
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).toHaveAttribute("aria-pressed", "true");
  await expect(panneau.locator('button.cp-carte[data-circuit="1-1"]')).toHaveAttribute("data-etat", "fini");
  await expect(panneau.locator('button.cp-carte[data-circuit="1-2"]')).not.toHaveAttribute("data-etat", "verrouille");
  await expect(page.locator("#campagne-courir")).toHaveAttribute("data-circuit", "1-2");
});
