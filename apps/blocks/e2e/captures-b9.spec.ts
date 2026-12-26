import { type BrowserContext, type Page, test } from "@playwright/test";
import { dailyBlocks } from "@cdj/blocks-sim";
import { configSurprises, type Element, ELEMENTS, estSpecial, PartieSurprises } from "@cdj/blocks-sim/surprises";
import { parseDay } from "@cdj/core";
import type { PorteSurprises } from "../src/tune-surprises";
import { appareil, JOUR, lancer } from "./appareil";

// Lot B9 — une image par élément (avant | l'effet), pour le README : `CAPTURES=<dossier> npx playwright test captures-b9` (un outil, jamais en CI). La partie est la vraie partie du jour, jouée jusqu'à ce que l'élément serve.
const DOSSIER = process.env.CAPTURES;
const NOMS: Record<Element, string> = { bombe: "Bombe", eclair: "Éclair", etoile: "Étoile", peinture: "Peinture", aimant: "Aimant", tourner: "Tourner", echanger: "Échanger", marteau: "Marteau", case: "Case seule" };
const contenu = dailyBlocks(parseDay(JOUR)!);

/** Des poses qui remplissent la grille sans la bloquer ; pour un symbole, la dernière le fait partir (et détruit au moins deux cases, si c'est son affaire). */
function poses(element: Element): number[] {
  for (let essai = 0; essai < 400; essai++) {
    const p = new PartieSurprises(contenu, configSurprises(0));
    p.donner(element);
    const out: number[] = [];
    let etat = essai + 1;
    while (!p.finie && out.length < 40) {
      const legales = Array.from({ length: 192 }, (_, a) => a).filter((a) => p.copie().jouerAction(a));
      if (legales.length === 0) break;
      if (!estSpecial(element) && out.length >= 10) return out;
      const part = legales.find((a) => p.copie().jouerAction(a)!.etapes.some((e) => e.genre === element && (element === "etoile" || e.cases.length >= 3 || e.chutes.length >= 5)));
      if (part !== undefined && out.length >= 6) return [...out, part];
      const sages = legales.filter((a) => p.copie().jouerAction(a)!.n === 0);
      const bas = (sages.length > 0 ? sages : legales).sort((a, b) => (b & 56) - (a & 56) || a - b).slice(0, 6);
      etat = (etat * 48271) % 2147483647;
      const a = bas[etat % bas.length]!;
      p.jouerAction(a);
      out.push(a);
    }
  }
  throw new Error(`aucune partie ne montre ${element}`);
}
const poser = (page: Page, actions: readonly number[]) => page.evaluate((as) => as.forEach((a) => window.__jeu.action(`pose:${a >> 6}:${a & 7}:${(a >> 3) & 7}`)), actions);

/** Deux images côte à côte, dans un seul fichier. */
async function planche(context: BrowserContext, images: Buffer[], nom: string): Promise<void> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 600, height: 640 });
  await page.setContent(`<body style="margin:0;display:flex;gap:10px">${images.map((x) => `<img height="640" src="data:image/png;base64,${x.toString("base64")}">`).join("")}</body>`);
  await page.screenshot({ path: `${DOSSIER}/b9-${nom}.jpg`, type: "jpeg", quality: 80 });
}

for (const element of ELEMENTS) {
  test(`captures — ${element}`, async ({ browser }) => {
    test.skip(!DOSSIER, "CAPTURES=<dossier> pour produire les images");
    const { context, page } = await appareil(browser, `/?debug&manuel&tactile=1&theme=port&pouvoirs=AB&sans=${ELEMENTS.join(",")}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await lancer(page);
    await page.locator(".surprises-ouvrir").click();
    await page.getByRole("button", { name: `Donner maintenant : ${NOMS[element]}` }).click();
    const actions = poses(element);
    const special = estSpecial(element);
    await poser(page, special ? actions.slice(0, -1) : actions);
    await page.waitForTimeout(2500);
    const d = await page.evaluate(() => window.__blocks.disposition());
    if (!special) {
      const scene = (await page.locator("canvas").first().boundingBox())!;
      const r = await page.evaluate(() => (window as unknown as { __surprises: PorteSurprises }).__surprises.reserve()[0]!);
      await page.mouse.click(scene.x + r.x + r.w / 2, scene.y + r.y + r.h / 2);
      await page.waitForTimeout(200);
    }
    const images = [await page.screenshot()];
    if (special) {
      await poser(page, actions.slice(-1));
      await page.waitForTimeout(element === "aimant" ? 480 : 520);
    } else {
      const g = (await page.evaluate(() => window.__blocks.grille())).join("");
      const pieces = await page.evaluate(() => window.__blocks.pieces());
      const i = element === "marteau" ? g.indexOf("X", 40) : g.lastIndexOf(".");
      const e = d.emplacements[Math.max(0, pieces.findIndex((x) => x && !x.startsWith("carre")))]!;
      if (element === "tourner" || element === "echanger") await page.mouse.click(e.x + e.w / 2, e.y + e.h / 2);
      else await page.mouse.click(d.grille.x + ((i % 8) + 0.5) * d.cote, d.grille.y + (Math.floor(i / 8) + 0.5) * d.cote);
      await page.waitForTimeout(150);
    }
    images.push(await page.screenshot());
    await planche(context, images, element);
    await context.close();
  });
}

test("captures — la prévision : ce que la pose va déclencher", async ({ browser }) => {
  test.skip(!DOSSIER, "CAPTURES=<dossier> pour produire les images");
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=1&theme=port&scenario=chaine");
  await page.setViewportSize({ width: 390, height: 844 });
  await lancer(page);
  await page.waitForTimeout(900);
  const d = await page.evaluate(() => window.__blocks.disposition());
  await page.mouse.click(d.grille.x + 2.5 * d.cote, d.grille.y + 7.5 * d.cote);
  await page.waitForTimeout(200);
  const images = [await page.screenshot()];
  const r = (await page.evaluate(() => window.__blocks.repos(0)))!.rect;
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  await page.mouse.move(d.grille.x + 7 * d.cote, d.grille.y + 7.5 * d.cote, { steps: 5 });
  await page.waitForTimeout(200);
  images.push(await page.screenshot());
  await planche(context, images, "prevision");
  await context.close();
});

test("captures — les symboles collés, la chaîne et sa fête", async ({ browser }) => {
  test.skip(!DOSSIER, "CAPTURES=<dossier> pour produire les images");
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=1&theme=port&scenario=fusion");
  await page.setViewportSize({ width: 390, height: 844 });
  await lancer(page);
  await page.waitForTimeout(900);
  const images = [await page.screenshot()];
  await page.evaluate(() => window.__jeu.action("pose:0:6:7"));
  const quand = async (n: number): Promise<void> => {
    await page.waitForFunction((x) => (window as unknown as { __surprises: PorteSurprises }).__surprises.etat().symboles <= x, n, { polling: "raf" });
    await page.waitForTimeout(130);
    images.push(await page.screenshot());
  };
  await quand(2); // le superéclair
  await quand(0); // la mégabombe
  await page.waitForFunction(() => (window as unknown as { __surprises: PorteSurprises }).__surprises.etat().reste === 0, undefined, { polling: "raf" });
  await page.waitForTimeout(250);
  images.push(await page.screenshot());
  await planche(context, images.slice(0, 2), "fusion");
  await planche(context, images.slice(2), "grande-chaine");
  await context.close();
});
