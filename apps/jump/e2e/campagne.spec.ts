import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JCG6 : la campagne de Daily Jump, du menu au niveau suivant. Le parcours d'un joueur neuf : le menu, la tuile Campaign, le panneau (le 1-2 est verrouillé), le niveau 1-1 (les fantômes des
// médailles partent avec lui), la preuve de l'auteur rejouée pas à pas, l'arrivée (« Next »), le 1-2 qui s'ouvre. La logique (déblocage, médailles, fantômes dépassés) est testée en unitaire
// (`test/campagneLogique.test.ts`) et le registre, les fantômes et leur vitesse dans `packages/jump-sim/test/campagne.test.ts`.

const SKIP = "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire";

interface J {
  phase: string;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}
const jump = (page: Page) => page.evaluate(() => (window as unknown as { __jump: J }).__jump.phase);

test("menu → campagne → finir le 1-1 → le 1-2 s'ouvre", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?menu&debug");
  test.skip(!(await hasWebGL(page)), SKIP);
  await page.waitForFunction(() => document.getElementById("menu-principal")?.hidden === false);

  // 1. La tuile Campaign est active et ouvre le panneau, sans changer de page ; seul le premier niveau est ouvert.
  await expect(page.locator("#menu-campagne")).toBeEnabled();
  await page.locator("#menu-campagne").click();
  const panneau = page.locator("#campagne-panneau");
  await expect(panneau).toBeVisible();
  await expect(page.locator('[data-place="1-1"]')).not.toHaveAttribute("data-etat", "verrouille");
  await expect(page.locator('[data-place="1-2"]')).toHaveAttribute("data-etat", "verrouille");
  await expect(page.locator("button.cp__monde[data-monde=\"2\"]")).toHaveAttribute("aria-disabled", "true"); // le monde 2 attend la fin du monde 1
  await expect(page.locator("button.cp__monde")).toHaveCount(6); // lot JCG8 : les six mondes, le Désert est le sixième
  await expect(page.locator("button.cp__monde[data-monde=\"6\"]")).toHaveAttribute("aria-disabled", "true");
  expect(await page.evaluate(() => /Échap|\bEsc\b|Escape/.test(document.body.innerText)), "le panneau ne cite pas Échap").toBe(false);

  // 2. Jouer le 1-1 : le niveau de campagne (jamais le niveau du jour), avec son titre et ses quatre fantômes à battre.
  await page.locator("#campagne-jouer").click();
  await page.waitForURL((u) => u.search.includes("campagne=1-1"));
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await expect(page.locator("#campagne-titre")).toBeVisible();
  await expect(page.locator("#campagne-cibles li")).toHaveCount(4);

  // 3. La preuve de l'auteur, pas à pas : l'arrivée s'ouvre avec la médaille et ses boutons.
  const fini = await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    const n = j.autoplay();
    for (let t = 1; t <= n + 10; t++) {
      j.advance(1);
      if (j.phase === "finished") return true;
    }
    return false;
  });
  expect(fini).toBe(true);
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  const arrivee = page.locator("#campagne-arrivee");
  await expect(arrivee).toBeVisible();
  await expect(page.locator("#campagne-retry")).toBeVisible();
  await expect(page.locator("#campagne-menu")).toBeVisible();
  expect(await jump(page)).toBe("finished");

  // 4. « Next » : le niveau 1-2, qui vient de s'ouvrir.
  await page.locator("#campagne-next").click();
  await page.waitForURL((u) => u.search.includes("campagne=1-2"));
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await expect(page.locator("#campagne-titre")).toContainText("1-2");

  // 5. « Menu » ramène au panneau : le 1-1 est fini, le 1-2 est ouvert, le 1-3 attend.
  await page.goto("/?menu&campagne&debug");
  await expect(panneau).toBeVisible();
  await expect(page.locator('[data-place="1-1"]')).toHaveAttribute("data-etat", "fini");
  await expect(page.locator('[data-place="1-2"]')).not.toHaveAttribute("data-etat", "verrouille");
  await expect(page.locator('[data-place="1-3"]')).toHaveAttribute("data-etat", "verrouille");
});
