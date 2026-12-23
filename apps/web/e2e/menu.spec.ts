import { expect, test, type Page } from "./fixtures";
import { campagneCircuit, createTutorielTrack, daysFromCivil, encodeReplay, formatDay, runPilot, themeForDay, type Replay } from "@cdj/sim";

// Lot TCG5 : le menu principal de CrazyGames (`?menu`). Un parcours de joueur nouveau : tutoriel → « Aller au menu » → le menu (tuiles, la GT au départ) → le Garage
// (voitures gagnées dans la campagne, vignettes distinctes) → la campagne → finir le 1-1 ; puis finir le 1-5 (`&debug&ouverte`) débloque la rallye et « Essayer » l'équipe.
// La règle des déblocages est testée sans navigateur (`test/menu.test.ts`, `packages/sim/test/garageCrazyGames.test.ts`).
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(180_000);

const API = "http://127.0.0.1:8787";

/** Fait rouler une rediffusion pas à pas jusqu'à l'arrivée (indépendant de la vitesse de la machine). */
async function rouler(page: Page, replay: Replay) {
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(replay));
  for (let i = 0; i < 100 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
}

test("tutoriel → menu → Garage → campagne : finir le 1-1", async ({ page }) => {
  await page.goto(`/?menu&tutoriel&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.tutoriel !== null && window.__cdj?.phase === "racing", undefined, { timeout: 30_000 });
  await rouler(page, runPilot(createTutorielTrack()).replay);
  // « Prêt à courir ! » : avec le menu, le bouton principal y mène.
  await expect(page.locator("#tutoriel-fin-jour")).toHaveText("Aller au menu");
  await page.locator("#tutoriel-fin-jour").click();
  await page.waitForURL(/home=1/);
  expect(new URL(page.url()).searchParams.has("menu")).toBe(true);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });

  // Le menu : le titre, les six tuiles (seul l'Éditeur est grisé : le Live Lobby est actif depuis le lot TCG6), la GT au départ ; l'accueil de Du Jour n'est pas là.
  const menu = page.locator("#menu-principal");
  await expect(menu).toBeVisible();
  await expect(page.locator("#home")).toBeHidden();
  await expect(menu.locator(".menu-titre")).toHaveText(/Daily\s*Track/i);
  await expect(page.locator("#menu-campagne")).toContainText(/Coupe 1 · .+ — circuit 1\/5/);
  await expect(page.locator("#menu-jour")).toContainText(/·/);
  await expect(page.locator("#menu-salon")).toBeEnabled(); // lot TCG6 : le Live Lobby est actif
  await expect(page.locator("#menu-editeur")).toBeDisabled();
  await expect(page.locator("#menu-garage")).toContainText("2 / 10 voitures");
  await expect(menu.locator(".menu-voiture b")).toHaveText("Moray");
  expect(await page.evaluate(() => window.__cdj.voiture.choix.id)).toBe("gt");
  // La pause dit « Menu » (pas d'Échap pour y revenir).
  await expect(page.locator("#pause-home")).toHaveText("Menu");

  // Le Garage, à la place du menu : la GT et la civile, les autres à gagner dans la campagne ; une vignette par voiture, toutes différentes.
  await page.locator("#menu-garage").click();
  const garage = page.locator("#garage");
  await expect(garage).toBeVisible();
  await expect(menu).toBeHidden();
  await expect(garage.locator('[data-voiture="rallye"]')).toContainText("Finir la coupe 1 · 0/5");
  await expect(garage.locator('[data-voiture="proto"]')).toContainText("10 Diamants · 0/10");
  await expect(garage.locator('[data-voiture="gt"]')).not.toHaveClass(/verrouillee/);
  await expect(garage.locator('[data-voiture="civile"]')).not.toHaveClass(/verrouillee/);
  await expect(garage.locator(".garage-couleur")).toHaveCount(8);
  await expect(garage.locator(".garage-motif")).toHaveCount(8);
  await expect(garage.locator(".garage-voiture__image[src^='data:image/png']")).toHaveCount(10, { timeout: 60_000 });
  const images = await garage.locator(".garage-voiture__image").evaluateAll((l) => l.map((i) => (i as HTMLImageElement).src));
  expect(new Set(images).size).toBe(10);
  await garage.locator('[data-voiture="rallye"]').click();
  await expect(garage.locator(".garage-fiche__condition")).toHaveText("Finis les cinq circuits de la coupe 1 de la campagne.");
  await page.keyboard.press("Escape");
  await expect(garage).toBeHidden();
  await expect(menu).toBeVisible();

  // La campagne : son panneau dans le menu (sans changer de page), puis le 1-1.
  await page.locator("#menu-campagne").click();
  expect(new URL(page.url()).searchParams.has("menu")).toBe(true);
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 60_000 });
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  // Retouche de TCG4b : juste après le départ, les quatre fantômes roulent ensemble devant la voiture arrêtée ; leurs étiquettes s'empilent au lieu de se chevaucher.
  await page.locator("#btn-ghost").click(); // lot TCG11 : les fantômes sont masqués par défaut
  await page.evaluate(() => window.__cdj.manual(true));
  let empilees = false;
  for (let i = 0; i < 16 && !empilees; i++) {
    await page.evaluate(() => window.__cdj.advance(60));
    empilees = (await page.evaluate(() => (window.__cdj.campagne!.fantomes as { etage: number }[]).map((f) => f.etage).sort().join())) === "0,1,2,3";
  }
  expect(empilees).toBe(true);
  await rouler(page, campagneCircuit({ coupe: 0, circuit: 0 })!.authorReplay);
  await expect(page.locator("#campagne-suivant")).toHaveText("Suivant");
  await expect(page.locator("#campagne-essayer")).toHaveCount(0); // le 1-1 ne débloque rien
  expect(await page.evaluate(() => window.__cdj.campagne!.finis)).toEqual(["1-1"]);
});

test("finir le 1-5 débloque la rallye ; « Essayer » l'équipe ; « Suivant : coupe 2 »", async ({ page }) => {
  await page.goto(`/?menu&campagne=1-5&debug&ouverte&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-5" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__cdj.voiture.choix.id)).toBe("gt");
  await rouler(page, campagneCircuit({ coupe: 0, circuit: 4 })!.authorReplay);
  const essayer = page.locator("#campagne-essayer");
  await expect(essayer).toHaveAttribute("data-voiture", "rallye");
  await expect(page.locator(".campagne-arrivee__voiture")).toContainText("Nouvelle voiture : Badger !");
  await expect(page.locator("#campagne-suivant")).toHaveText("Suivant : coupe 2");
  await essayer.click();
  await expect(essayer).toBeDisabled();
  expect(await page.evaluate(() => window.__cdj.voiture.choix.id)).toBe("rallye");
  // « Menu » de l'arrivée ramène au panneau de la campagne ; le menu principal montre ensuite la rallye équipée et 3 voitures sur 10.
  await page.goto(`/?menu&home=1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
  await expect(page.locator("#menu-garage")).toContainText("3 / 10 voitures");
  await expect(page.locator("#menu-principal .menu-voiture b")).toHaveText("Badger");
});

test("Du Jour sans `?menu` ni `?campagne` : ni menu, ni campagne, rien de leurs morceaux", async ({ page }) => {
  const morceaux: string[] = [];
  page.on("request", (r) => {
    const nom = new URL(r.url()).pathname.split("/").pop() ?? "";
    if (/^(menu|modeCampagne|campagne|campagneLogique)-/.test(nom)) morceaux.push(nom);
  });
  await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#home-daily")).toBeVisible();
  await expect(page.locator("#menu-principal, #home-campagne, #campagne, .campagne-cibles")).toHaveCount(0);
  await expect(page.locator("#pause-home")).toHaveText("Accueil de Track");
  expect(await page.evaluate(() => window.__cdj.campagne)).toBeNull();
  expect(morceaux).toEqual([]);
});

for (const taille of [
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test(`le menu tient sur un téléphone ${taille.width} × ${taille.height} : tuiles et titre dans l'écran, sans chevauchement`, async ({ browser }) => {
    const contexte = await browser.newContext({ viewport: taille, hasTouch: true, isMobile: true, locale: "fr-FR" });
    const page = await contexte.newPage();
    await page.goto(`/?menu&home=1&debug&api=${encodeURIComponent(API)}`);
    await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
    await expect(page.locator("#menu-principal")).toBeVisible();
    const boites = await page.locator("#menu-principal :is(.menu-titre, .menu-tuile)").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
    expect(boites).toHaveLength(7);
    for (const b of boites) {
      expect(b.left).toBeGreaterThanOrEqual(0);
      expect(b.top).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(taille.width + 0.5);
      expect(b.bottom).toBeLessThanOrEqual(taille.height + 0.5);
    }
    for (let i = 0; i < boites.length; i++)
      for (let j = i + 1; j < boites.length; j++) {
        const a = boites[i]!;
        const b = boites[j]!;
        expect(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, `${i} et ${j} se chevauchent`).toBe(true);
      }
    await contexte.close();
  });
}

test("le menu a un décor fixe, clair et sans phares, même un jour de nuit ; la course reprend le décor du circuit (lot TCG9)", async ({ page }) => {
  let d = daysFromCivil(2026, 10, 10);
  while (themeForDay(d).name !== "nuit") d++;
  await page.goto(`/?menu&home=1&debug&today=${formatDay(d)}&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 30_000 });
  // Le circuit du jour est de nuit, le menu est posé sur le stade en plein jour : plus de phares (le cône qui débordait).
  expect(await page.evaluate(() => window.__cdj.circuit?.palette)).toBe("nuit");
  expect(await page.evaluate(() => window.__cdj.decor.palette)).toBe("stade");
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate(() => window.__cdj.advance(4));
  const menu = await page.evaluate(() => window.__cdj.render);
  expect(menu.headlights).toBe(0);
  // Le Défi du jour : la scène de son circuit.
  await page.locator("#menu-jour").click();
  await page.waitForFunction(() => window.__cdj.ui.home === false);
  expect(await page.evaluate(() => window.__cdj.decor.palette)).toBe("nuit");
  await page.evaluate(() => window.__cdj.advance(4));
  expect((await page.evaluate(() => window.__cdj.render)).headlights).toBeGreaterThan(0);
  // Retour au menu (la pause) : le décor fixe revient.
  await page.keyboard.press("KeyP");
  await page.locator("#pause-home").click();
  await page.waitForFunction(() => window.__cdj.ui.home === true);
  expect(await page.evaluate(() => window.__cdj.decor.palette)).toBe("stade");
  await page.evaluate(() => window.__cdj.advance(4));
  expect((await page.evaluate(() => window.__cdj.render)).headlights).toBe(0);
});
