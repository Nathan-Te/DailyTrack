import { expect, test, type Browser, type Page } from "@playwright/test";
import { API, appareil, lancer } from "./appareil";
import { auditAxe } from "./axe";

// Lot UI4-B (importé par `partie.spec.ts`, le spec de fumée : ces vérifications tournent à chaque PR qui touche Blocks) — la variante douce de Blocks : chaque écran passe axe dans les deux ambiances (au téléphone ; la partie jouée et l'arrivée aussi au PC) ; l'arrivée laisse la grille finale en vue et n'a qu'une action forte.
const FORMATS = { pc: { width: 1366, height: 768 }, tel: { width: 390, height: 844 }, couche: { width: 844, height: 390 } } as const;

const finir = (page: Page): Promise<void> =>
  page.evaluate(() => {
    for (let k = 0; k < 200 && window.__jeu.phase() === "jeu"; k++) {
      const avant = window.__blocks.etat().poses;
      for (let i = 0; i < 3 * 64 && window.__blocks.etat().poses === avant; i++) window.__jeu.action(`pose:${i % 3}:${(i >> 2) % 8}:${7 - Math.floor(i / 24)}`);
      window.__jeu.avancer(60);
    }
  });

/** L'aire commune de deux rectangles de la page. */
const commun = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; width: number; height: number }): number => Math.max(0, Math.min(a.x + a.w, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.height) - Math.max(a.y, b.y));

/** La partie jouée jusqu'au bout, la fête passée d'un toucher : la grille finale reste en vue, « Rejouer » est la seule action forte. */
async function arriver(page: Page): Promise<void> {
  await finir(page);
  const fin = page.locator("#jeu-fin");
  await expect(fin).toBeVisible();
  await fin.click({ position: { x: 2, y: 2 } }); // un toucher passe la fête
  await expect(fin).toHaveClass(/doux-passe/);
  await expect(page.locator("#jeu-fin .jeu-jouer")).toHaveCount(1);
  await expect(page.locator("#jeu-rejouer")).toBeInViewport();
  await expect(page.locator("#jeu-fin-encore")).toHaveText(/^Encore [\d\s]+ points pour (le|l')/);
  // Ni la carte de l'arrivée ni sa barre ne couvrent la grille.
  await expect
    .poll(async () => {
      const g = await page.evaluate(() => window.__blocks.disposition().grille);
      const cartes = [await page.locator("#jeu-fin .cadre__defile").boundingBox(), await page.locator("#jeu-fin .dj-barre-jeu").boundingBox()];
      return cartes.reduce((n, c) => n + (c ? commun(g, c) : 0), 0);
    })
    .toBe(0);
}

async function ouvrir(browser: Browser, format: keyof typeof FORMATS) {
  const d = await appareil(browser, `/?api=${API}&debug&manuel&tactile=${format === "pc" ? 0 : 1}`);
  await d.page.setViewportSize(FORMATS[format]);
  await d.page.waitForSelector("#jeu-jouer");
  return d;
}

for (const format of ["tel", "pc"] as const) {
  test(`${format} : axe sur chaque écran, dans les deux ambiances`, async ({ browser }) => {
    const { context, page } = await ouvrir(browser, format);
    /** L'écran tel qu'il est, de jour puis de nuit (l'ambiance n'est qu'un attribut de la page). */
    const audit = async (ecran: string, zone?: string): Promise<void> => {
      for (const ambiance of ["claire", "nuit"]) {
        await page.addStyleTag({ content: "*{transition:none!important}" }); // l'ambiance change d'un coup, jamais mesurée à mi-chemin
        await page.evaluate((a) => (document.documentElement.dataset.ambiance = a), ambiance);
        await auditAxe(page, `blocks-${ecran}-${format}-${ambiance}`, zone);
      }
    };
    const ecrans = format === "tel"; // les écrans sont les mêmes aux deux formats ; la partie et l'arrivée changent de disposition
    if (ecrans) {
      await audit("accueil", "#jeu-accueil");
      await page.locator("#jeu-bouton-aide").click();
      await audit("aide", "#jeu-aide");
      await page.locator("#jeu-aide-ok").click();
      await page.locator("#jeu-bouton-reglages").click();
      await audit("reglages", "#jeu-reglages");
      await page.reload();
      await page.waitForSelector("#jeu-jouer");
    }
    await lancer(page);
    for (const id of ["#jeu-hud-plein-ecran", "#jeu-hud-pause"]) {
      const b = await page.locator(id).boundingBox();
      if (b) expect(Math.min(b.width, b.height), id).toBeGreaterThanOrEqual(44);
    }
    if (ecrans) {
      await audit("partie");
      await page.locator("#jeu-hud-pause").click();
      await audit("pause", "#jeu-pause");
      await page.locator("#jeu-reprendre").click();
    }
    await arriver(page);
    await audit("arrivee", "#jeu-fin");
    if (ecrans) {
      await page.locator("#jeu-fin-classement").click();
      await expect(page.locator("#jeu-classement-ecran")).toBeVisible();
      await audit("classement", "#jeu-classement-ecran");
    }
    await context.close();
  });
}

test("téléphone couché : l'arrivée laisse la grille finale entière en vue", async ({ browser }) => {
  const { context, page } = await ouvrir(browser, "couche");
  await lancer(page);
  await arriver(page);
  await context.close();
});
