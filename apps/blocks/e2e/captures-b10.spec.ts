import { type BrowserContext, type Page, test } from "@playwright/test";
import { dailyBlocks, Partie } from "@cdj/blocks-sim";
import { jouerGlouton } from "@cdj/blocks-sim/glouton";
import { parseDay } from "@cdj/core";
import type { PorteSymboles } from "../src/porte";
import { appareil, JOUR, lancer } from "./appareil";

// Lot B10 — les images du README : `CAPTURES=<dossier> npx playwright test captures-b10` (un outil, jamais en CI).
const DOSSIER = process.env.CAPTURES;
const jouer = (page: Page, actions: readonly number[]) => page.evaluate((as) => as.forEach((a) => window.__jeu.action(`pose:${a >> 6}:${a & 7}:${(a >> 3) & 7}`)), actions);
async function planche(context: BrowserContext, images: Buffer[], nom: string): Promise<void> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 300 * images.length, height: 640 });
  await page.setContent(`<body style="margin:0;display:flex;gap:6px;background:#fff">${images.map((x) => `<img height="640" src="data:image/png;base64,${x.toString("base64")}">`).join("")}</body>`);
  await page.screenshot({ path: `${DOSSIER}/b10-${nom}.jpg`, type: "jpeg", quality: 80 });
}
const telephone = async (browser: Parameters<typeof appareil>[0], q: string) => {
  const a = await appareil(browser, `/?debug&manuel&tactile=1&${q}`);
  await a.page.setViewportSize({ width: 390, height: 844 });
  await lancer(a.page);
  await a.page.waitForTimeout(700);
  return a;
};

test("captures — une vraie partie du jour : un symbole sur une pièce, dans les six thèmes", async ({ browser }) => {
  test.skip(!DOSSIER, "CAPTURES=<dossier> pour produire les images");
  const contenu = dailyBlocks(parseDay(JOUR)!);
  const p = new Partie(contenu);
  const poses: number[] = [];
  for (const a of jouerGlouton(contenu).actions) {
    if (p.cases.some((v) => v > 15) && p.portes.some(Boolean)) break; // un symbole sur la grille et un sur une pièce
    p.jouerAction(a);
    poses.push(a);
  }
  const images: Buffer[] = [];
  let dernier: BrowserContext | null = null;
  for (const theme of ["port", "chantier", "canyon", "banquise", "jungle", "nuit"]) {
    await dernier?.close();
    const { context, page } = await telephone(browser, `theme=${theme}`);
    await jouer(page, poses);
    await page.waitForTimeout(2600);
    images.push(await page.screenshot());
    dernier = context;
  }
  await planche(dernier!, images, "themes");
  await dernier!.close();
});

test("captures — avant de poser, puis la chaîne et sa fête", async ({ browser }) => {
  test.skip(!DOSSIER, "CAPTURES=<dossier> pour produire les images");
  const { context, page } = await telephone(browser, "theme=port&scenario=fusion");
  const d = await page.evaluate(() => window.__blocks.disposition());
  const r = (await page.evaluate(() => window.__blocks.repos(0)))!.rect;
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  await page.mouse.move(d.grille.x + 7 * d.cote, d.grille.y + 7.5 * d.cote, { steps: 5 });
  await page.waitForTimeout(200);
  const images = [await page.screenshot()];
  await page.mouse.up();
  const quand = async (n: number): Promise<void> => {
    await page.waitForFunction((x) => (window as unknown as { __symboles: PorteSymboles }).__symboles.etat().symboles <= x, n, { polling: "raf" });
    await page.waitForTimeout(130);
    images.push(await page.screenshot());
  };
  await quand(0);
  await page.waitForFunction(() => (window as unknown as { __symboles: PorteSymboles }).__symboles.etat().reste === 0, undefined, { polling: "raf" });
  await page.waitForTimeout(250);
  images.push(await page.screenshot());
  await page.evaluate(() => {
    for (let n = 0; n < 400 && window.__blocks.etat().fin === null; n++) for (let e = 0; e < 3; e++) for (let i = 0; i < 64; i++) window.__jeu.action(`pose:${e}:${i % 8}:${i >> 3}`);
    window.__jeu.avancer(400);
  });
  await page.waitForTimeout(900);
  images.push(await page.screenshot());
  await planche(context, images, "chaine");
  await context.close();
});
