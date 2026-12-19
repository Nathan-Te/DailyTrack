import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JCG9 : les étoiles de la campagne. Parcours d'un joueur : le 1-1 avec une première étoile (compteur de la partie « ★ »), l'arrivée « 1 / 3 » où l'étoile nouvelle tombe, puis **une partie plus lente sans
// l'étoile** (le fantôme Bronze, une vraie partie du joueur fictif) : l'arrivée dit toujours « 1 / 3 » — **une étoile ramassée reste acquise, même si la partie n'est pas la meilleure en temps**. Les rediffusions
// viennent des preuves du solveur (`packages/jump-sim/test/fixtures/campagne-etoiles-preuves.json` : `seules[0]` ramasse la première étoile et rien d'autre ; la preuve de toutes les étoiles est vérifiée par
// `packages/jump-sim/test/campagneEtoiles.test.ts`) et des fantômes de la campagne. Le ramassage, l'union des masques et l'effet de l'arrivée sont testés en unitaire (`test/etoilesJeu.test.ts`).

const SKIP = "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire";

interface J {
  phase: string;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}

const PREUVES = JSON.parse(readFileSync(new URL("../../../packages/jump-sim/test/fixtures/campagne-etoiles-preuves.json", import.meta.url), "utf8")) as Record<string, { toutes: string; seules: string[] }>;
const FANTOMES = JSON.parse(readFileSync(new URL("../../../packages/jump-sim/src/campagne-fantomes/monde-1.json", import.meta.url), "utf8")) as { niveaux: { bronze: { code: string; ticks: number } }[] };

/** Joue une rediffusion comme le ferait le joueur, pas à pas, jusqu'à l'arrivée (l'écran s'ouvre). */
async function jouer(page: Page, code: string): Promise<void> {
  const fini = await page.evaluate((c) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    const n = j.autoplay(c);
    for (let t = 1; t <= n + 10; t++) {
      j.advance(1);
      if (j.phase === "finished") return true;
    }
    return false;
  }, code);
  expect(fini).toBe(true);
  // Les sensations de l'arrivée (ralenti, confettis) se passent d'une touche : un pas de plus, puis l'écran.
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await expect(page.locator("#campagne-arrivee")).toBeVisible();
}

const ouvrir = async (page: Page): Promise<void> => {
  await page.goto("/?campagne=1-1&debug");
  test.skip(!(await hasWebGL(page)), SKIP);
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
};

test("ramasser une étoile, la garder après une partie plus lente", async ({ page }) => {
  test.setTimeout(120_000);
  const preuve = PREUVES["1-1"]!;
  await ouvrir(page);
  await expect(page.locator("#campagne-etoiles .campagne-etoiles__etoile")).toHaveCount(3);
  await expect(page.locator('#campagne-etoiles [data-prise="1"]')).toHaveCount(0);

  // 1. Première partie : la première étoile, rien d'autre. Le compteur de la partie la montre prise ; l'arrivée dit « 1 / 3 » et l'étoile nouvelle tombe.
  await jouer(page, preuve.seules[0]!);
  await expect(page.locator('#campagne-etoiles [data-prise="1"]')).toHaveCount(1);
  await expect(page.locator('#campagne-arrivee-etoiles [data-etat="nouvelle"]')).toHaveCount(1);
  await expect(page.locator('#campagne-arrivee-etoiles [data-etat="vide"]')).toHaveCount(2);
  await expect(page.locator('[data-ligne="etoiles"]')).toHaveText("1 / 3");

  // 2. Seconde partie, plus lente (le fantôme Bronze : jamais sur une étoile) : le temps reste celui de la première, l'étoile est toujours acquise.
  await ouvrir(page);
  await jouer(page, FANTOMES.niveaux[0]!.bronze.code);
  await expect(page.locator('#campagne-etoiles [data-prise="1"]')).toHaveCount(0); // aucune étoile prise dans cette partie
  await expect(page.locator('#campagne-arrivee-etoiles [data-etat="acquise"]')).toHaveCount(1); // celle d'avant reste allumée, sans tomber
  await expect(page.locator('#campagne-arrivee-etoiles [data-etat="nouvelle"]')).toHaveCount(0);
  await expect(page.locator('[data-ligne="etoiles"]')).toHaveText("1 / 3");
  const etat = await page.evaluate(() => JSON.parse(localStorage.getItem("jump:campagne") ?? "{}").n?.["1-1"] as { t: number; e: number });
  expect(etat.e).toBe(1);
});
