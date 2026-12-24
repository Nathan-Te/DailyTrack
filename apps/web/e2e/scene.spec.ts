import { expect, test, newClockedContext, type Page } from "./fixtures";
import { boxes, expectNoOverlap } from "./layout";

// Lot I4b (charte rév. 8 § 9, règle de Nathan : « quand on entre dans un jeu, on y reste tant qu'on ne choisit pas de le quitter ») : tous les écrans de Track
// sont posés sur la scène sous l'aplat uni de la variante douce (lot UI2-T ; cadre commun de @cdj/ui), la barre des jeux en panneau clair ; un seul voile (l'écran du dessous s'efface) ;
// Échap ou « ‹ TRACK » ferment l'écran du dessus. Formats : paysage 844 × 390 (le jeu), portrait 390 × 844, ordinateur 1280 × 720 (lot R13 : 740 × 360 retiré) ; police large
// de la CI imposée. Le jeu en démonstration (`?api=demo`). Le rendu 3D demande WebGL : Chromium seulement.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(150_000);

const WIDE_FONT = "* { font-family: 'DejaVu Sans', Verdana, sans-serif !important; }";

/** L'écran est posé sur la scène : l'aplat uni et translucide de la variante douce (jamais opaque), la barre des jeux en panneau clair, la scène 3D dessous. */
async function surLaScene(page: Page, id: string) {
  const r = await page.locator(`#${id}`).evaluate((e) => {
    const s = getComputedStyle(e);
    const barre = e.querySelector(":scope > .dj-barre-jeu");
    return { fond: s.backgroundImage, aplat: s.backgroundColor, barre: barre ? getComputedStyle(barre).backgroundColor : null };
  });
  expect(r.fond, `#${id} : plus de voile à rayures`).toBe("none");
  expect(r.aplat, `#${id} : l'aplat translucide, la scène se voit`).toBe("rgba(16, 20, 30, 0.34)");
  expect(r.barre, `#${id} : la barre en panneau clair`).toBe("rgb(255, 250, 240)");
  await expect(page.locator("canvas").first()).toBeVisible();
}

/** Les blocs de l'écran (barre, étiquette, pied) dans l'écran sans se chevaucher ; chaque bouton et lien visible fait au moins 44 px de haut. */
async function tientDansLEcran(page: Page, id: string, viewport: { width: number; height: number }) {
  const blocs = await boxes(page, [`#${id} > .dj-barre-jeu`, `#${id} .etiquette`, `#${id} .cadre__pied`]);
  expect(blocs.length, `#${id} : la barre et l'étiquette`).toBeGreaterThanOrEqual(2);
  expectNoOverlap(blocs, viewport);
  for (const b of await page.locator(`#${id} > .dj-barre-jeu a:visible, #${id} > .dj-barre-jeu button:visible, #${id} .etiquette button:visible`).all()) {
    const box = await b.boundingBox();
    if (box && box.width > 0) expect(box.height, `#${id} : « ${(await b.textContent())?.trim()} » trop petit`).toBeGreaterThanOrEqual(43.5);
  }
}

/** Accueil (lot S1b) : l'étiquette n'est jamais rognée (elle garde sa hauteur de contenu), l'écran défile jusqu'à son bas, la barre des jeux et l'étiquette ne se chevauchent pas. */
async function etiquetteIntacte(page: Page, id: string) {
  const m = await page.evaluate((id) => {
    const e = document.querySelector<HTMLElement>(`#${id} .etiquette`)!;
    const d = document.querySelector<HTMLElement>(`#${id} .cadre__defile`)!;
    const barre = document.querySelector<HTMLElement>(`#${id} > .dj-barre-jeu`)!.getBoundingClientRect();
    d.scrollTo(0, 0);
    const haut = e.getBoundingClientRect().top; // en haut du défilement, l'étiquette commence sous la barre des jeux
    d.scrollTo(0, 1e5);
    return { rogne: e.scrollHeight - e.clientHeight, atteignable: d.scrollHeight - d.clientHeight - d.scrollTop <= 1, bas: e.getBoundingClientRect().bottom, haut, barreBas: barre.bottom, vueH: innerHeight };
  }, id);
  expect(m.rogne, `#${id} .etiquette rognée`).toBeLessThanOrEqual(1);
  expect(m.atteignable, `#${id} : l'écran défile jusqu'au bout`).toBe(true);
  expect(m.bas, `#${id} .etiquette : son bas se voit au bas du défilement`).toBeLessThanOrEqual(m.vueH + 1);
  expect(m.haut, `#${id} .etiquette sous la barre des jeux`).toBeGreaterThanOrEqual(m.barreBas - 1);
}

for (const vp of [
  { name: "paysage", width: 844, height: 390, touch: true },
  { name: "portrait", width: 390, height: 844, touch: true },
  { name: "ordinateur", width: 1280, height: 720, touch: false },
]) {
  test(`${vp.name} (${vp.width}×${vp.height}) : accueil, classement, archives, réglages, « Comment jouer » sur la scène ; un seul voile ; Échap et « ‹ TRACK »`, async ({ browser }) => {
    const ctx = await newClockedContext(browser, { viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch, isMobile: vp.touch });
    await ctx.addInitScript(() => localStorage.setItem("cdj:howto", "1"));
    const page = await ctx.newPage();
    await page.goto("/?home=1&debug&api=demo");
    await page.waitForSelector("#splash", { state: "detached", timeout: 60_000 });
    await page.addStyleTag({ content: WIDE_FONT });
    await expect(page.locator("#home .board-card .row, #home .home-classement .ligne").first()).toBeVisible({ timeout: 15_000 });
    await surLaScene(page, "home");
    // L'accueil suit la règle du lot S1b (charte rév. 15) : l'étiquette garde toute sa hauteur et c'est l'écran qui défile quand la hauteur manque ; elle n'est donc plus
    // « dans l'écran » sans défiler (paysage, portrait). Ses invariants complets (blocs non écrasés, plaques de 44 px dehors, anneau de focus) sont dans `accueil.spec.ts`
    // (« téléphone en portrait », Essentiel) ; ici, seule la superposition sur la scène compte : l'étiquette n'est pas rognée et l'écran va jusqu'au bout.
    await etiquetteIntacte(page, "home");

    // Sous-écrans de l'accueil : chacun sur la scène, l'accueil s'efface dessous ; Échap (au clavier) ou « ‹ TRACK » (au doigt) y ramène.
    for (const [bouton, id] of [["#home-board-all", "board-screen"], ["#home-archive", "archive"], ["#home-settings", "settings"]] as const) {
      await page.locator(bouton).click();
      await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator("#home"), `un seul voile : l'accueil s'efface sous #${id}`).toBeHidden();
      await surLaScene(page, id);
      await tientDansLEcran(page, id, vp);
      await expect(page.locator(`#${id} > .dj-barre-jeu`)).toContainText("TRACK");
      if (vp.touch) await page.locator(`#${id} .dj-barre-jeu__retour`).click();
      else await page.keyboard.press("Escape");
      await expect(page.locator(`#${id}`)).toBeHidden();
      await expect(page.locator("#home")).toBeVisible();
    }

    // « Comment jouer » : un dialogue sur la scène, seul voile (l'accueil s'efface) ; Échap le ferme.
    await page.locator("#home-howto").click();
    await expect(page.locator("#howto")).toBeVisible();
    await expect(page.locator("#home")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(page.locator("#howto")).toBeHidden();
    await expect(page.locator("#home")).toBeVisible();

    // En course, depuis la pause : les réglages effacent la pause et les plaques de la course ; Échap rend la pause.
    await page.locator("#home-daily").click();
    await page.waitForFunction(() => window.__cdj.phase === "countdown" || window.__cdj.phase === "racing");
    await page.locator("#btn-pause").click();
    await expect(page.locator("#pause")).toBeVisible();
    await page.locator("#pause-settings").click();
    await expect(page.locator("#settings")).toBeVisible();
    for (const sel of ["#pause", "#hud-centre", "#menu"]) await expect(page.locator(sel), `${sel} effacé sous les réglages`).toBeHidden();
    await surLaScene(page, "settings");
    await page.keyboard.press("Escape");
    await expect(page.locator("#settings")).toBeHidden();
    await expect(page.locator("#pause")).toBeVisible();
    await ctx.close();
  });
}
