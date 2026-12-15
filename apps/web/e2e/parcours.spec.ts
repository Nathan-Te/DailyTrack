import { campagneCircuit, dailyCircuit, encodeReplay, runPilot, type Replay } from "@cdj/sim";
import { expect, modeRecette, test, TODAY, type Page } from "./fixtures";

// Lot PDJ1 : le parcours de Daily Track sur Du Jour (option `parcoursDailyTrack`, **la recette** : site construit sans `VITE_PRODUCTION`). Un joueur nouveau : le tutoriel se lance au premier
// passage et se passe d'un geste, puis le menu de Du Jour (le circuit du jour en grand, Campagne, Salon, Garage, Réglages, pas d'Éditeur, « ‹ DU JOUR », titre « Track ») ; le circuit du jour et
// la campagne (le 1-1) s'y lancent ; la progression de la campagne vient du serveur et le Garage ajoute les voitures de la campagne à ses règles. La production (`prod`) garde l'accueil d'avant :
// c'est ce que vérifient les specs de l'accueil (`fixtures.ts` ajoute `parcours=0` à leurs adresses : le parcours seul est coupé). Le vrai serveur local (port 8787).
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(180_000);

const API = "http://127.0.0.1:8787";
const UN = `api=${encodeURIComponent(API)}`;

test.beforeEach(() => modeRecette());

/** Fait rouler une rediffusion pas à pas jusqu'à l'arrivée (indépendant de la vitesse de la machine). */
async function rouler(page: Page, replay: Replay | string) {
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, typeof replay === "string" ? replay : encodeReplay(replay));
  for (let i = 0; i < 120 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
}

test("joueur nouveau : le tutoriel au premier passage, passé d'un geste, puis le menu de Du Jour", async ({ page }) => {
  await page.goto(`/?${UN}`);
  // Aucun record, aucun choix d'adresse : le tutoriel se lance, avec son bouton « Passer ».
  await expect(page.locator("#tutoriel-passer")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#menu-principal")).toBeHidden();
  await page.locator("#tutoriel-passer").click(); // un geste
  const menu = page.locator("#menu-principal");
  await expect(menu).toBeVisible({ timeout: 60_000 });
  await expect(menu).toHaveClass(/menu--dujour/);
  await expect(page.locator("#home")).toBeHidden();

  // Le menu : « Du Jour Track » (jamais « DAILY TRACK »), le circuit du jour est la plus grande tuile, puis Campagne, Salon, Garage, Réglages ; pas d'Éditeur.
  await expect(menu.locator(".menu-titre")).toHaveText(/Du\s*Jour\s*Track/i);
  await expect(menu).not.toContainText(/daily track/i);
  const tuiles = await menu.locator(".menu-tuile").evaluateAll((l) => l.map((e) => ({ id: e.id, aire: e.getBoundingClientRect().width * e.getBoundingClientRect().height })));
  expect(tuiles.map((t) => t.id).sort()).toEqual(["menu-campagne", "menu-garage", "menu-jour", "menu-reglages", "menu-salon"]);
  expect(tuiles.reduce((a, b) => (b.aire > a.aire ? b : a)).id).toBe("menu-jour");
  await expect(page.locator("#menu-editeur")).toHaveCount(0);
  await expect(page.locator("#menu-salon")).toBeEnabled();

  // Tout ce que l'accueil offrait reste là : le retour au portail, le profil, le classement, les jours passés, « Comment jouer ».
  await expect(page.locator("#home-portail")).toHaveText(/‹\s*DU JOUR/i);
  await expect(page.locator("#home-portail")).toHaveAttribute("href", "../");
  for (const id of ["menu-profil", "menu-classement", "menu-archives", "menu-aide"]) await expect(page.locator(`#${id}`)).toBeVisible();

  // Passé une fois, le tutoriel ne revient pas tout seul (« Comment jouer » le propose).
  await page.goto(`/?${UN}`);
  await expect(menu).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#tutoriel-passer")).toHaveCount(0);
  await page.locator("#menu-aide").click();
  await expect(page.locator("#howto")).toBeVisible();
});

test("l'anglais : « Du Jour Track », « Daily circuit », « How to play », les mêmes tuiles", { tag: "@regression" }, async ({ browser }) => {
  const contexte = await browser.newContext({ locale: "en-US" });
  const page = await contexte.newPage();
  await page.goto(`/?home=1&debug&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  const menu = page.locator("#menu-principal");
  await expect(menu).toBeVisible();
  await expect(menu.locator(".menu-titre")).toHaveText(/Du\s*Jour\s*Track/i);
  await expect(page.locator("#menu-jour")).toContainText("Daily circuit");
  await expect(page.locator("#menu-aide")).toHaveText("How to play");
  await contexte.close();
});

test("le circuit du jour depuis le menu : la course, puis « Menu » à l'arrivée", { tag: "@regression" }, async ({ page }) => {
  await page.goto(`/?home=1&debug&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#menu-jour")).toContainText(/·/); // le thème et le compte à rebours jusqu'au prochain circuit
  await expect(page.locator("#menu-jour")).toContainText("Pas encore couru aujourd'hui");
  await page.locator("#menu-jour").click();
  await page.waitForFunction(() => window.__cdj.ui.home === false && window.__cdj.phase !== "finished");
  await expect(page.locator("#pause-home")).toHaveText("Menu");
  await rouler(page, runPilot(dailyCircuit(TODAY).track).replay);
  await expect(page.locator("#finish-home")).toHaveText("Menu");
});

test("la campagne depuis le menu : finir le 1-1, puis « ‹ DU JOUR » ramène au portail", async ({ page }) => {
  await page.goto(`/?home=1&debug&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#menu-campagne")).toContainText(/Coupe 1 · .+ — circuit 1\/5/);
  await page.locator("#menu-campagne").click();
  await page.waitForURL(/campagne/);
  await page.waitForFunction(() => window.__cdj?.campagne?.ecran === true, undefined, { timeout: 60_000 });
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj.campagne?.ecran === false && window.__cdj.phase !== "finished");
  await rouler(page, campagneCircuit({ coupe: 0, circuit: 0 })!.authorReplay);
  await expect(page.locator("#campagne-suivant")).toHaveText("Suivant");
  expect(await page.evaluate(() => window.__cdj.campagne!.finis)).toEqual(["1-1"]);
  // La campagne ne compte pas dans la journée : le menu dit toujours « Pas encore couru aujourd'hui ».
  await page.goto(`/?home=1&debug&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#menu-jour")).toContainText("Pas encore couru aujourd'hui");
  await expect(page.locator("#menu-campagne")).toContainText(/circuit 2\/5/);
  // Le retour au portail : « ‹ DU JOUR » est un lien vers la racine du site.
  await expect(page.locator("#home-portail")).toHaveAttribute("href", "../");
});

test("la progression de la campagne vient du serveur, et le Garage y gagne ses voitures (appareil neuf)", { tag: "@regression" }, async ({ browser, request }) => {
  // Un joueur qui a fini la coupe 1 sur un autre appareil : ses cinq temps sont chez le serveur (il les rejoue), cet appareil n'a rien.
  const id = Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  const pseudo = `Pilote${Date.now() % 100000}`;
  for (let n = 0; n < 5; n++) {
    const run = runPilot(campagneCircuit({ coupe: 0, circuit: n })!.track, { grip: 0.9 });
    expect(run.valid).toBe(true);
    const r = await request.post(`${API}/api/campagne/submit`, { headers: { "X-Player-Id": id }, data: { circuit: `1-${n + 1}`, replay: encodeReplay(run.replay), name: pseudo } });
    expect(r.status(), await r.text()).toBe(200);
  }
  const contexte = await browser.newContext({ locale: "fr-FR" });
  await contexte.addInitScript((pid) => {
    if (!localStorage.getItem("cdj:player")) localStorage.setItem("cdj:player", pid);
  }, id);
  const page = await contexte.newPage();
  await page.goto(`/?home=1&debug&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  // Le menu se redessine quand la progression arrive : la coupe 1 est finie, la 2 commence.
  await expect(page.locator("#menu-campagne")).toContainText(/Coupe 2 · .+ — circuit 1\/5/, { timeout: 30_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cdj:campagne:serveur") ?? "[]").map((t: { circuit: string }) => t.circuit))).toEqual(["1-1", "1-2", "1-3", "1-4", "1-5"]);
  // Le Garage garde ses règles (jours joués, médailles) et ajoute la campagne : la voiture de la coupe 1 est débloquée ; la GT reste à gagner (10 jours joués).
  await page.locator("#menu-garage").click();
  const garage = page.locator("#garage");
  await expect(garage).toBeVisible();
  await expect(garage.locator('[data-voiture="rallye"]')).not.toHaveClass(/verrouillee/);
  await expect(garage.locator('[data-voiture="gt"]')).toHaveClass(/verrouillee/);
  await expect(garage.locator('[data-voiture="gt"]')).toContainText(/10/);
  await expect(garage.locator('[data-voiture="fourgon"]')).toHaveClass(/verrouillee/);
  await garage.locator('[data-voiture="fourgon"]').click(); // sa fiche dit les deux chemins : les jours joués (Du Jour) ou la coupe 2 de la campagne
  await expect(garage.locator(".garage-fiche__condition--campagne")).toContainText(/Ou : .*coupe 2/);
  await contexte.close();
});

for (const taille of [
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test(`le menu de Du Jour tient sur un téléphone ${taille.width} × ${taille.height} : tuiles, titre et liens dans l'écran`, async ({ browser }) => {
    const contexte = await browser.newContext({ viewport: taille, hasTouch: true, isMobile: true, locale: "fr-FR" });
    const page = await contexte.newPage();
    await page.goto(`/?home=1&debug&${UN}`);
    await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
    await expect(page.locator("#menu-principal")).toBeVisible();
    const boites = await page.locator("#menu-principal :is(.menu-titre, .menu-tuile, .menu-lien, .menu-retour)").evaluateAll((l) => l.map((e) => ({ id: e.id || e.className, ...(e.getBoundingClientRect().toJSON() as DOMRect) })));
    expect(boites.length).toBeGreaterThanOrEqual(10);
    for (const b of boites) {
      expect(b.left, b.id).toBeGreaterThanOrEqual(0);
      expect(b.top, b.id).toBeGreaterThanOrEqual(0);
      expect(b.right, b.id).toBeLessThanOrEqual(taille.width + 0.5);
      expect(b.bottom, b.id).toBeLessThanOrEqual(taille.height + 0.5);
    }
    await contexte.close();
  });
}

test("la production garde l'accueil d'avant (`prod`) : ni menu de Du Jour, ni tutoriel, rien de leurs morceaux", async ({ page }) => {
  const morceaux: string[] = [];
  page.on("request", (r) => {
    const nom = new URL(r.url()).pathname.split("/").pop() ?? "";
    if (/^(menu|parcoursDuJour|modeCampagne|campagne|campagneLogique|tutoriel)-/.test(nom)) morceaux.push(nom);
  });
  await page.goto(`/?home=1&debug&prod&${UN}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#menu-principal")).toHaveCount(0);
  await expect(page.locator("#pause-home")).toHaveText("Accueil de Track");
  expect(morceaux).toEqual([]);
  // Sans adresse de test, un joueur nouveau arrive à l'accueil, pas au tutoriel.
  await page.goto(`/?prod&${UN}`);
  await expect(page.locator("#home")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#tutoriel-passer")).toHaveCount(0);
});

