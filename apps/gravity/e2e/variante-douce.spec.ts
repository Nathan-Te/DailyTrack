import { expect, test, type Browser } from "@playwright/test";
import { API, appareil, lancer } from "./appareil";
import { auditAxe } from "./axe";

// Lot DA8 (importé par `partie.spec.ts`, le spec de fumée) — la variante douce de Gravity : chaque écran passe axe dans les deux ambiances (au téléphone ; l'arrivée aussi à l'ordinateur) ; l'arrivée dit combien il manque.
const FORMATS = { pc: { width: 1366, height: 768 }, tel: { width: 390, height: 844 } } as const;

async function ouvrir(browser: Browser, format: keyof typeof FORMATS) {
  const d = await appareil(browser, `/?api=${API}&debug&manuel&tactile=${format === "pc" ? 0 : 1}`);
  await d.page.setViewportSize(FORMATS[format]);
  await d.page.waitForSelector("#jeu-jouer");
  return d;
}

for (const format of ["tel", "pc"] as const) {
  test(`lot DA8 — ${format} : axe sur chaque écran, dans les deux ambiances`, async ({ browser }) => {
    const { context, page } = await ouvrir(browser, format);
    /** L'écran tel qu'il est, de jour puis de nuit (l'ambiance n'est qu'un attribut de la page). */
    const audit = async (ecran: string, zone?: string): Promise<void> => {
      for (const ambiance of ["claire", "nuit"]) {
        await page.addStyleTag({ content: "*{transition:none!important}" }); // l'ambiance change d'un coup, jamais mesurée à mi-chemin
        await page.evaluate((a) => (document.documentElement.dataset.ambiance = a), ambiance);
        await auditAxe(page, `gravity-${ecran}-${format}-${ambiance}`, zone);
      }
    };
    if (format === "tel") {
      await expect(page.locator(".g-seuils__case")).toHaveCount(4, { timeout: 30_000 });
      await audit("accueil", "#jeu-accueil");
      await page.locator("#jeu-bouton-aide").click();
      await audit("aide", "#jeu-aide");
      await page.locator("#jeu-aide-ok").click();
      await page.locator("#jeu-bouton-reglages").click();
      await expect(page.locator("#jeu-reglages")).toBeVisible();
      await audit("reglages", "#jeu-reglages");
      await page.reload();
      await page.waitForSelector("#jeu-jouer");
    }
    await lancer(page);
    if (format === "tel") {
      await page.evaluate(() => window.__jeu.avancer(200));
      await audit("partie");
      await page.locator("#jeu-hud-pause").click();
      await expect(page.locator("#jeu-pause")).toContainText(/\d+ m · \d+ pièce/); // la distance et les pièces sont ici, plus à l'écran
      await audit("pause", "#jeu-pause");
      await page.locator("#jeu-reprendre").click();
    }
    await page.evaluate(() => window.__jeu.avancer(80_000));
    const fin = page.locator("#jeu-fin");
    await expect(fin).toBeVisible({ timeout: 30_000 });
    await fin.click({ position: { x: 2, y: 2 } }); // un toucher passe la fête
    await expect(page.locator("#jeu-rejouer")).toBeInViewport();
    await expect(page.locator("#jeu-fin-encore")).toHaveText(/^Encore [\d\s]+ points pour (le|l')/);
    await expect(fin).toContainText("Distance");
    await audit("arrivee", "#jeu-fin");
    if (format === "tel") {
      await page.locator("#jeu-fin-classement").click();
      await expect(page.locator("#jeu-classement-ecran")).toBeVisible();
      await audit("classement", "#jeu-classement-ecran");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await context.close();
  });
}
