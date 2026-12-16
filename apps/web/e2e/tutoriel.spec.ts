import { expect, test, type Page } from "./fixtures";
import { createTutorielTrack, encodeReplay, runPilot } from "@cdj/sim";

// Lot TCG3 : le tutoriel d'arrivée (`?tutoriel`). Un parcours de joueur nouveau : il se finit (« Prêt à courir ! », bouton vers le circuit du jour), il se passe
// (« Passer le tutoriel » : la touche, le bouton), et rien n'est envoyé au serveur. L'ordre des consignes et leurs déclencheurs sont testés sans navigateur
// (`test/tutoriel.test.ts`) ; ici, ce qui ne se voit que dans la page : le circuit, la plaque de la consigne, le bouton tactile qui pulse, l'écran de fin.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(120_000);

const API = "http://127.0.0.1:8787";

/** Les envois au serveur (tout ce qui n'est pas une lecture) : le tutoriel n'en fait aucun. */
function envois(page: Page): string[] {
  const vus: string[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith(API) && r.method() !== "GET" && r.method() !== "OPTIONS") vus.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  return vus;
}

async function ouvrir(page: Page, adresse: string) {
  await page.goto(adresse);
  await page.waitForFunction(() => window.__cdj?.tutoriel !== null && window.__cdj?.phase === "racing", undefined, { timeout: 30_000 });
}

test("le tutoriel se finit : consignes, « Prêt à courir ! », le circuit du jour ; rien n'est classé ni envoyé", async ({ page }) => {
  const pilote = runPilot(createTutorielTrack());
  expect(pilote.valid).toBe(true);
  const vus = envois(page);
  await ouvrir(page, `/?tutoriel&debug&api=${encodeURIComponent(API)}`);
  // La première consigne : accélérer, avec la touche du joueur dessinée (clavier).
  const consigne = page.locator("#tutoriel-consigne");
  await expect(consigne).toHaveAttribute("data-consigne", "accelerer");
  await expect(consigne.locator("kbd")).toHaveText("↑");
  await expect(consigne.locator("p")).toHaveText(/↑ ou [ZW]/); // les touches du joueur, jamais un paramètre laissé tel quel
  await expect(consigne).not.toContainText("{");
  await expect(page.locator("#tutoriel-passer kbd")).toHaveText("K");
  // Le pilote automatique fait le tour, pas à pas (indépendant de la vitesse de la machine).
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(pilote.replay));
  for (let i = 0; i < 60 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
  const etat = await page.evaluate(() => window.__cdj.tutoriel!);
  expect(etat.statuts.finir).toBe("faite");
  expect(etat.statuts.accelerer).toBe("faite");
  expect(await page.evaluate(() => window.__cdj.audio.log)).toContain("ding");
  // L'écran de fin : « Prêt à courir ! », pas de médaille, pas de classement ; le bouton principal mène au circuit du jour (course directe).
  const fin = page.locator("#finish");
  await expect(fin.locator("h1")).toHaveText("Prêt à courir !");
  await expect(page.locator("#tutoriel-consigne")).toBeHidden();
  await expect(page.locator("#tutoriel-fin-jour")).toBeVisible();
  expect(await page.evaluate(() => window.__cdj.ui.settingsValues.tutoriel)).toBe(true); // gardé : il ne se relance plus au lancement
  expect(await page.evaluate(() => window.__cdj.sync.best)).toBeNull(); // aucun record
  expect(vus).toEqual([]);
  await page.locator("#tutoriel-fin-jour").click();
  await page.waitForURL(/home=0/);
  expect(new URL(page.url()).searchParams.has("tutoriel")).toBe(false);
  await page.waitForFunction(() => window.__cdj?.tutoriel === null && !window.__cdj.ui.home, undefined, { timeout: 30_000 });
});

test("« Passer le tutoriel » au clavier (K, jamais Échap) mène à l'accueil de Track", async ({ page }) => {
  const vus = envois(page);
  await ouvrir(page, `/?tutoriel&debug&api=${encodeURIComponent(API)}`);
  // Échap ne passe pas le tutoriel (CrazyGames la réserve à la sortie du plein écran) : elle met en pause, comme ailleurs.
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.__cdj.paused);
  expect(new URL(page.url()).searchParams.has("tutoriel")).toBe(true);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !window.__cdj.paused);
  await page.keyboard.press("KeyK");
  await page.waitForURL(/home=1/);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
  expect(await page.evaluate(() => window.__cdj.ui.settingsValues.tutoriel)).toBe(true);
  expect(vus).toEqual([]);
});

test.describe("téléphone en paysage", () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test("le bouton tactile de la consigne pulse ; « Passer le tutoriel » au doigt ; « Comment jouer » propose « Essayer le tutoriel »", async ({ page }) => {
    await ouvrir(page, "/?tutoriel&debug&touch=1");
    await expect(page.locator("#tutoriel-consigne")).toHaveAttribute("data-consigne", "accelerer");
    await expect(page.locator("#touch .pedal-gas")).toHaveClass(/tuto-allume/);
    expect(await page.evaluate(() => window.__cdj.tutoriel!.appareil)).toBe("tactile");
    await page.locator("#tutoriel-passer").tap();
    await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
    await page.locator("#home-howto").tap();
    await page.locator("#howto-tutoriel").tap();
    await page.waitForURL(/tutoriel/);
    await page.waitForFunction(() => window.__cdj?.tutoriel !== null, undefined, { timeout: 30_000 });
  });
});
