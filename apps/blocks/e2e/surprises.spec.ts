import { expect, type Page, test } from "@playwright/test";
import type { PorteSurprises } from "../src/tune-surprises";
import { appareil, lancer } from "./appareil";

// Lot B9 — les surprises à l'essai (`?debug&pouvoirs`, `?scenario=chaine`) : la chaîne, le panneau, un pouvoir joué au doigt. Les règles ont leurs tests (`packages/blocks-sim/test/surprises.test.ts`).
const etat = (page: Page) => page.evaluate(() => (window as unknown as { __surprises: PorteSurprises }).__surprises.etat());
const donner = async (page: Page, nom: string): Promise<void> => {
  await page.locator(".surprises-ouvrir").click();
  await page.getByRole("button", { name: `Donner maintenant : ${nom}` }).click();
};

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
    const reste = (window as unknown as { __surprises: PorteSurprises }).__surprises.etat().reste;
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

test("le panneau : familles, éléments, « Donner maintenant » ; la réserve garde deux pouvoirs ; le réglage reste dans l'adresse", async ({ browser }) => {
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0&pouvoirs=AB");
  await lancer(page);
  expect(await etat(page)).toMatchObject({ elements: 511, rythme: 9, reserve: [], annonce: { dans: 3 } });
  await donner(page, "Bombe");
  expect((await etat(page)).portes).toEqual(["bombe", null, null]);
  for (const nom of ["Marteau", "Tourner", "Échanger"]) await donner(page, nom);
  expect((await etat(page)).reserve).toEqual(["tourner", "echanger"]);
  await page.locator(".surprises-ouvrir").click();
  await page.getByRole("button", { name: "Pouvoirs", exact: true }).click();
  await page.getByLabel("Marteau", { exact: true }).uncheck();
  expect((await etat(page)).elements).toBe(0b101100000);
  expect(new URL(page.url()).searchParams.get("pouvoirs")).toBe("B");
  expect(new URL(page.url()).searchParams.get("sans")).toBe("marteau");
  await context.close();
});

test("un pouvoir se joue en deux touchers : le marteau retire la case choisie, « Tourner » fait pivoter la pièce", async ({ browser }) => {
  const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0&pouvoirs=B");
  await lancer(page);
  const scene = (await page.locator("canvas").first().boundingBox())!;
  const toucher = (r: { x: number; y: number; w: number; h: number }) => page.mouse.click(scene.x + r.x + r.w / 2, scene.y + r.y + r.h / 2);
  const reserve = () => page.evaluate(() => (window as unknown as { __surprises: PorteSurprises }).__surprises.reserve());
  await page.evaluate(() => window.__jeu.action("pose:0:0:0"));
  const avant = (await page.evaluate(() => window.__blocks.grille())).join("").split("X").length - 1;
  expect(avant).toBeGreaterThan(0);
  await donner(page, "Marteau");
  await toucher((await reserve())[0]!);
  expect((await etat(page)).arme).toBe("marteau");
  const i = (await page.evaluate(() => window.__blocks.grille())).join("").indexOf("X");
  const d = await page.evaluate(() => window.__blocks.disposition()); // en coordonnées de page
  await page.mouse.click(d.grille.x + ((i % 8) + 0.5) * d.cote, d.grille.y + (Math.floor(i / 8) + 0.5) * d.cote);
  expect((await page.evaluate(() => window.__blocks.grille())).join("").split("X").length - 1).toBe(avant - 1);
  expect((await etat(page)).reserve).toEqual([]);
  await donner(page, "Tourner");
  await toucher((await reserve())[0]!);
  const pieces = await page.evaluate(() => window.__blocks.pieces());
  const e = 1 + [pieces[1], pieces[2]].findIndex((x) => x && !x.startsWith("carre"));
  const r = d.emplacements[e]!;
  await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
  expect((await page.evaluate(() => window.__blocks.pieces()))[e]).not.toBe(pieces[e]);
  expect(await etat(page)).toMatchObject({ reserve: [], arme: null });
  await context.close();
});
