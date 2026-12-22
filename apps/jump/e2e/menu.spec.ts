import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { FIXED_NOW, atInstant } from "./clock";
import { hasWebGL } from "./phone";

// Lot JCG5 : le menu principal de Daily Jump (`?menu` ; sur Du Jour hors production, la page nue du niveau du jour). Le parcours d'un joueur neuf : le tutoriel (la preuve du niveau rejouée pas à pas),
// puis « Menu » (et non le niveau du jour), le personnage qui saute au toucher, « Défi du jour » qui lance le niveau, l'arrivée, « Menu » : le menu montre le jour fini. Aucun écran ne cite Échap.
// L'option elle-même (production, CrazyGames, `?menu=0`) est testée en unitaire (`test/manette.test.ts`, bloc « lot JCG5 ») ; le build CrazyGames par `crazygames/e2e/build.spec.ts`.

const SKIP = "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire";
const donnees = readFileSync(new URL("../../../packages/jump-sim/src/tutorielDonnees.ts", import.meta.url), "utf8");
const PREUVE = /"preuve":\s*"([^"]+)"/.exec(donnees)?.[1] ?? "";

interface J {
  phase: string;
  tutoriel: { fin: boolean } | null;
  home: { ready: boolean; open: boolean; menu: boolean };
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}
const prete = (page: Page) => page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.home.ready === true);

test("tutoriel → menu → niveau du jour → menu : le jour fini se lit sur le menu, le personnage saute au toucher", async ({ browser }) => {
  test.setTimeout(120_000);
  await atInstant(browser, FIXED_NOW, async (page) => {
    // 1. Un joueur neuf sur la page nue : le tutoriel, qu'il finit (la preuve rejouée comme ses doigts).
    await page.goto("/?tutoriel&menu&debug");
    test.skip(!(await hasWebGL(page)), SKIP);
    await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
    await expect(page.locator("body.tutoriel")).toBeVisible();
    await page.evaluate((code) => {
      const j = (window as unknown as { __jump: J }).__jump;
      j.manual(true);
      j.autoplay(code);
    }, PREUVE);
    await page.evaluate(async () => {
      const j = (window as unknown as { __jump: J }).__jump;
      const image = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      for (let i = 0; i < 400 && !j.tutoriel?.fin; i++) {
        j.advance(24);
        await image();
      }
    });
    // 2. La fin du tutoriel mène au menu : le bouton dit « Menu », l'adresse garde `?menu`.
    await expect(page.locator("#tutoriel-fin-jour")).toHaveText("Menu");
    await expect(page.locator("#tutoriel-fin")).toContainText("Direction le menu");
    await page.locator("#tutoriel-fin-jour").click();
    await page.waitForURL((u) => u.search.includes("menu"), { waitUntil: "domcontentloaded" });
    const menu = page.locator("#menu-principal");
    await expect(menu).toBeVisible();
    await page.waitForFunction(() => document.getElementById("menu-principal")?.hidden === false);
    await expect(page.locator("body.tutoriel")).toHaveCount(0);
    await expect(page.locator("#help")).toBeHidden(); // le tutoriel a remplacé l'ouverture automatique de « Comment jouer »

    // 3. Le menu : la campagne ouverte (lot JCG6 : elle était grisée « Bientôt »), le défi du jour, le carnage verrouillé, les réglages ; pas de tuile « Look » ; la barre de Du Jour.
    await expect(page.locator("#menu-campagne")).toBeEnabled();
    await expect(page.locator("#menu-campagne")).not.toContainText("Bientôt");
    await expect(page.locator("#menu-jour")).toContainText("Défi du jour");
    await expect(page.locator("#menu-jour-niveau")).toContainText(/Niveau n°\s5/);
    await expect(page.locator("#menu-jour-statut")).toHaveText("Pas encore joué");
    await expect(page.locator("#menu-carnage")).toBeDisabled();
    await expect(page.locator("#menu-reglages")).toBeVisible();
    await expect(menu).not.toContainText(/\bLook\b/i);
    await expect(page.locator("#home-portail")).toBeVisible(); // « ‹ DU JOUR »
    await expect(page.locator("#menu-archives")).toBeVisible();
    await expect(page.locator("#menu-profil")).toBeVisible();
    await expect(page.locator("#menu-aide")).toBeVisible();
    expect(await page.evaluate(() => /Échap|\bEsc\b|Escape/.test(document.body.innerText)), "le menu ne cite pas Échap").toBe(false);

    // 4. Le personnage saute au toucher (un toucher pendant le saut est gardé, un seul).
    const heros = page.locator("#menu-heros");
    await expect(heros).toHaveAttribute("data-sauts", "0");
    await heros.click();
    await expect(heros).toHaveAttribute("data-sauts", "1");
    await expect(heros).toHaveClass(/menu__heros--saute/);

    // 5. Le défi du jour : le niveau se joue (la preuve de l'auteur, pas à pas), l'arrivée s'ouvre, « Menu » revient au menu.
    await page.goto("/?menu&debug");
    await prete(page);
    expect(await page.evaluate(() => (window as unknown as { __jump: J }).__jump.home.menu)).toBe(true);
    await page.locator("#menu-jour").click();
    await expect(menu).toBeHidden();
    const fini = await page.evaluate(() => {
      const j = (window as unknown as { __jump: J }).__jump;
      j.manual(true);
      const n = j.autoplay();
      for (let t = 1; t <= n + 10; t++) {
        j.advance(1);
        if (j.phase === "carnage" || j.phase === "finished") return true;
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
    await expect(page.locator("#arrival")).toBeVisible();
    await expect(page.locator("#arrival-home")).toHaveText("Menu");
    await page.locator("#arrival-home").click();
    await expect(menu).toBeVisible();
    await expect(page.locator("#menu-jour-statut")).toContainText("Meilleur");
    await expect(page.locator("#menu-jour-statut")).not.toContainText("Pas encore joué");
  });
});

// Lot JM4 : la tuile « Défi du jour » annonce la mécanique du jour. Le menu s'ouvre **avant** que le niveau soit chargé : sans serveur, rien d'autre ne le redessine.
test("menu : la mécanique du jour est annoncée une fois le niveau prêt, et tue les jours d'avant", async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [instant, mecanique] of [
    [Date.parse("2027-01-06T12:00:00Z"), "gravite"],
    [FIXED_NOW, ""],
  ] as const) {
    await atInstant(browser, instant, async (page) => {
      await page.goto("/?menu&debug");
      test.skip(!(await hasWebGL(page)), SKIP);
      await prete(page);
      const ligne = page.locator(".menu-tuile__mecanique");
      await expect(ligne).toHaveAttribute("data-mecanique", mecanique);
      await expect(ligne).toBeVisible({ visible: mecanique !== "" });
    });
  }
});
