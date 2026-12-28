import { test, type Page } from "@playwright/test";
import { API, appareil, lancer } from "./appareil";

// Lot UI4-B — outil (jamais en CI) : `CAPTURES=1 npx playwright test captures-ui4b` écrit les écrans de Blocks dans `docs/blocks/lots/ui4-b/`, au PC et au téléphone, en clair et la nuit (`AVANT=1` : dans `avant/`, sur une construction d'avant le lot).
const DOSSIER = `../../docs/blocks/lots/ui4-b${process.env.AVANT ? "/avant" : ""}`;
const FORMATS = { pc: { width: 1366, height: 768 }, tel: { width: 390, height: 844 }, couche: { width: 844, height: 390 } };

async function jouer(page: Page, poses: number): Promise<void> {
  await page.evaluate((n) => {
    for (let k = 0; k < n; k++) {
      const avant = window.__blocks.etat().poses;
      for (let i = 0; i < 3 * 64 && window.__blocks.etat().poses === avant; i++) window.__jeu.action(`pose:${i % 3}:${(i >> 2) % 8}:${7 - Math.floor(i / 24)}`);
      window.__jeu.avancer(40);
    }
  }, poses);
}

for (const [nom, taille] of Object.entries(FORMATS)) {
  for (const ambiance of ["claire", "nuit"] as const) {
    test(`captures ${nom} ${ambiance}`, async ({ browser }) => {
      const { context, page } = await appareil(browser, `/?api=${API}&debug&manuel&tactile=${nom === "pc" ? 0 : 1}`);
      await context.addInitScript((a) => localStorage.setItem("cdj:ambiance", a), ambiance);
      await page.setViewportSize(taille);
      await page.reload();
      await page.waitForSelector("#jeu-jouer");
      const voir = async (ecran: string): Promise<void> => {
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${DOSSIER}/${ecran}-${nom}-${ambiance}.jpg`, type: "jpeg", quality: 75, scale: "css" });
      };
      await voir("accueil");
      await page.locator("#jeu-bouton-aide").click();
      await voir("aide");
      await page.locator("#jeu-aide-ok").click();
      await page.locator("#jeu-bouton-reglages").click();
      await voir("reglages");
      await page.keyboard.press("Escape");
      await page.reload();
      await page.waitForSelector("#jeu-jouer");
      await lancer(page);
      await jouer(page, 7);
      await voir("partie");
      await page.locator("#jeu-hud-pause").click();
      await voir("pause");
      await page.locator("#jeu-reprendre").click();
      await jouer(page, 60);
      await page.evaluate(() => window.__jeu.avancer(200));
      if (await page.locator("#jeu-fin").isVisible()) {
        await voir("arrivee");
        await page.locator("#jeu-fin-classement").click();
        await voir("classement");
      }
      await context.close();
    });
  }
}
