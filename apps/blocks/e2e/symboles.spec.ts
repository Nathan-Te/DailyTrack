import { expect, type Page, test } from "@playwright/test";
import type { PorteSymboles } from "../src/porte";
import { appareil, lancer } from "./appareil";

// Lot B10 — les symboles dans le jeu : la chaîne montrée étape par étape, l'aperçu avant de poser, un jour d'avant qui n'en a pas. Les règles ont leurs tests (`packages/blocks-sim/test/symboles.test.ts`).
const etat = (page: Page) => page.evaluate(() => (window as unknown as { __symboles: PorteSymboles }).__symboles.etat());

test("chaine : une seule pose, toute la chaîne ; la pose suivante n'attend pas sa fin", async ({ browser }) => {
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0&scenario=chaine");
  await expect(page.locator("#jeu-archive")).toBeVisible(); // un essai : jamais classé
  await lancer(page);
  expect((await etat(page)).symboles).toBe(5);
  // Avant de poser : tenir le domino au-dessus du trou annonce toute la chaîne ; un symbole touché s'explique.
  const d = await page.evaluate(() => window.__blocks.disposition());
  await page.mouse.click(d.grille.x + 2.5 * d.cote, d.grille.y + 7.5 * d.cote);
  expect((await etat(page)).bande).toContain("tout autour");
  const r = (await page.evaluate(() => window.__blocks.repos(0)))!.rect;
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  await page.mouse.move(d.grille.x + 7 * d.cote, d.grille.y + 7.5 * d.cote, { steps: 5 });
  expect((await etat(page)).prevision).toEqual(["lignes", "etoile", "bombe", "peinture", "aimant", "lignes", "eclair"]);
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2); // reposée : rien n'est joué
  await page.mouse.up();
  // La pose, puis tout de suite la suivante : la chaîne se termine aussitôt, la partie n'a pas attendu.
  const apres = await page.evaluate(() => {
    window.__jeu.action("pose:0:6:7");
    const reste = (window as unknown as { __symboles: PorteSymboles }).__symboles.etat().reste;
    window.__jeu.action("pose:1:0:0");
    return { reste, etat: window.__blocks.etat() };
  });
  expect(apres.reste).toBeGreaterThan(1);
  expect(apres.etat).toMatchObject({ poses: 2, score: 2922 + 4, fin: null });
  expect((await etat(page)).symboles).toBe(0);
  await context.close();
});

test("fusion : les paires s'annoncent, partent en une étape ; la meilleure chaîne est dans l'écran de fin", async ({ browser }) => {
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0&scenario=fusion");
  await lancer(page);
  const d = await page.evaluate(() => window.__blocks.disposition());
  await page.mouse.click(d.grille.x + 3.5 * d.cote, d.grille.y + 6.5 * d.cote);
  expect((await etat(page)).bande).toContain("trois lignes et trois colonnes");
  await page.evaluate(() => window.__jeu.action("pose:0:6:7"));
  expect((await etat(page)).meilleure).toBe(6);
  // La partie se finit : on pose tout ce qui rentre, dans l'ordre.
  await page.evaluate(() => {
    for (let n = 0; n < 400 && window.__blocks.etat().fin === null; n++) for (let e = 0; e < 3; e++) for (let i = 0; i < 64; i++) window.__jeu.action(`pose:${e}:${i % 8}:${i >> 3}`);
  });
  expect((await page.evaluate(() => window.__blocks.etat())).fin).toBe("bloquee");
  await page.evaluate(() => window.__jeu.avancer(400));
  await expect(page.locator("#jeu-fin-bilan")).toContainText("Meilleure chaîne");
  await expect(page.locator("#jeu-fin-bilan")).toContainText(/×\d+/);
  await context.close();
});

test("la partie du jour annonce sa prochaine surprise ; un jour figé avant les symboles n'en a aucune et garde son aide", async ({ browser }) => {
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0"); 
  await lancer(page);
  expect(await etat(page)).toMatchObject({ portes: [null, null, null], symboles: 0, annonce: { dans: 3 } });
  await page.evaluate(() => window.__jeu.action("pose:0:0:0"));
  await expect.poll(async () => (await etat(page)).bande).toMatch(/^(Bombe|Éclair|Étoile|Peinture|Aimant) dans 3 séries$/);
  await context.close();
  const { context: c2, page: p2 } = await appareil(browser, "/?debug&manuel&tactile=0", true, true, "fr-FR", true);
  await lancer(p2);
  expect(await p2.evaluate(() => "__symboles" in window)).toBe(false);
  await p2.evaluate(() => window.__jeu.action("pose:0:0:0"));
  expect(await p2.evaluate(() => window.__blocks.etat().poses)).toBe(1);
  await c2.close();
});

for (const [langue, largeur, hauteur] of [["fr", 320, 568], ["en", 320, 568], ["fr", 844, 390], ["en", 390, 844]] as const) {
  test(`la bande se lit à ${largeur} × ${hauteur} en ${langue} : jamais sous 12 px`, async ({ browser }) => {
    const { context, page } = await appareil(browser, `/?debug&manuel&tactile=1&scenario=fusion`, true, true, langue === "en" ? "en-US" : "fr-FR");
    await page.setViewportSize({ width: largeur, height: hauteur });
    await lancer(page);
    await page.waitForTimeout(200);
    expect((await etat(page)).police).toBeGreaterThanOrEqual(12);
    const d = await page.evaluate(() => window.__blocks.disposition());
    for (const [col, ligne] of [[3, 6], [0, 7]]) {
      await page.mouse.click(d.grille.x + (col! + 0.5) * d.cote, d.grille.y + (ligne! + 0.5) * d.cote);
      await page.waitForTimeout(120);
      expect((await etat(page)).police).toBeGreaterThanOrEqual(12);
    }
    await context.close();
  });
}
