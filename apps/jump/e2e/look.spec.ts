import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JCG7 : le look de Jumpy, « équiper, jouer, débloquer ». Un joueur qui a fini les quatre premiers niveaux de la campagne a gagné la casquette (1-1) et les yeux ronds (3 niveaux) : le menu dit
// « 2 / 34 », l'écran Look les équipe (un objet verrouillé ne s'équipe pas), le niveau du jour se joue avec ce look (`__jump.apparence`), puis finir le 1-5 débloque la couleur Menthe : la carte de
// l'arrivée la montre, « L'essayer » l'équipe tout de suite. Sans serveur : le calcul de l'appareil (le serveur, qui fait foi avec un compte, est testé par `apps/api/test/jumpLook.test.ts`). La table et
// le calcul des déblocages : `packages/jump-sim/test/look.test.ts` ; le contraste des couleurs : `test/look.test.ts`.

const SKIP = "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire";

interface J {
  phase: string;
  apparence: Record<string, string> | null;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}

/** Quatre niveaux finis (1-1 à 1-4) : le 1-5 est ouvert. */
const CAMPAGNE = { v: 1, n: { "1-1": { t: 2000, d: 0, m: 2 }, "1-2": { t: 2000, d: 1, m: 3 }, "1-3": { t: 2000, d: 0, m: 3 }, "1-4": { t: 2000, d: 2, m: 4 } } };

async function preparer(page: Page): Promise<void> {
  await page.addInitScript((campagne) => {
    if (sessionStorage.getItem("look-e2e")) return; // une seule fois : la suite du test lit ce que le jeu a écrit
    sessionStorage.setItem("look-e2e", "1");
    localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true }));
    localStorage.setItem("jump:campagne", JSON.stringify(campagne));
  }, CAMPAGNE);
}

const lookGarde = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem("jump:look") ?? "{}") as { look?: Record<string, string> }).look ?? null);

test("équiper, jouer, débloquer : le look de Jumpy", async ({ page }) => {
  test.setTimeout(120_000);
  await preparer(page);
  await page.goto("/?menu&debug");
  test.skip(!(await hasWebGL(page)), SKIP);
  await page.waitForFunction(() => document.getElementById("menu-principal")?.hidden === false);

  // 1. La tuile Look du menu : le compte des objets gagnés et « Nouveau ! ».
  const tuile = page.locator("#menu-look");
  await expect(tuile).toHaveAttribute("data-nombre", "2");
  await expect(page.locator("#menu-look-neuf")).toBeVisible();
  // Le personnage du menu est celui du jeu (sa toile WebGL), pas un dessin à part.
  await expect(page.locator("#menu-heros .menu__acteur")).toHaveAttribute("data-portrait", "jeu");

  // 2. L'écran Look : un objet verrouillé ne s'équipe pas ; la casquette et les yeux ronds, si.
  await tuile.click();
  const ecran = page.locator("#look");
  await expect(ecran).toHaveAttribute("data-pret", "1");
  const scene = page.locator("#look .lk__zone");
  await expect(scene).toHaveAttribute("data-portrait", "jeu"); // le personnage du jeu
  // Il ne saute que quand on le lui demande : ni une catégorie, ni un objet, ni « Équiper » (retour de Nathan) ; « Saut », si.
  await page.locator("#look-cat-chapeau").click();
  await page.locator("#look-objet-couronne").click();
  await expect(scene).not.toHaveAttribute("data-saute", "1");
  await expect(page.locator("#look-equiper")).toHaveAttribute("data-etat", "verrou");
  await expect(page.locator("#look-equiper")).toBeDisabled();
  await page.locator("#look-objet-casquette").click();
  await page.locator("#look-equiper").click();
  await expect(page.locator("#look-equiper")).toHaveAttribute("data-etat", "equipe");
  await expect(scene).not.toHaveAttribute("data-saute", "1");
  await page.locator("#look-essai-saut").click();
  await expect(scene).toHaveAttribute("data-saute", "1");
  await page.locator("#look-cat-yeux").click();
  await page.locator("#look-objet-ronds").click();
  await page.locator("#look-equiper").click();
  await expect(page.locator("#look-equiper")).toHaveAttribute("data-etat", "equipe");
  expect(await lookGarde(page)).toMatchObject({ chapeau: "casquette", yeux: "ronds", corps: "jaune" });
  await page.locator("#look-retour").click();
  await expect(ecran).toBeHidden();
  await expect(page.locator("#menu-look-neuf")).toBeHidden(); // les objets gagnés ont été vus

  // 3. Le niveau du jour se joue avec ce look (affichage seul : la partie est la même).
  await page.locator("#menu-jour").click();
  await page.waitForFunction(() => (window as unknown as { __jump: J }).__jump.apparence !== null);
  expect(await page.evaluate(() => (window as unknown as { __jump: J }).__jump.apparence)).toMatchObject({ chapeau: "casquette", yeux: "ronds" });

  // 4. Finir le 1-5 : la couleur Menthe se débloque à l'arrivée ; « L'essayer » l'équipe.
  await page.goto("/?campagne=1-5&debug");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await page.waitForFunction(() => (window as unknown as { __jump: J }).__jump.apparence !== null);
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
  const carte = page.locator("#campagne-arrivee #look-deblocage");
  await expect(carte).toBeVisible();
  await expect(carte).toHaveAttribute("data-objet", "menthe");
  await page.locator("#look-deblocage-essayer").click();
  await expect(page.locator("#look-deblocage-essayer")).toHaveAttribute("data-etat", "equipe");
  expect(await lookGarde(page)).toMatchObject({ corps: "menthe", chapeau: "casquette", yeux: "ronds" });
  expect(await page.evaluate(() => (window as unknown as { __jump: J }).__jump.apparence)).toMatchObject({ corps: "menthe" });
  await page.locator("#look-deblocage-continuer").click();
  await expect(carte).toBeHidden();
});
