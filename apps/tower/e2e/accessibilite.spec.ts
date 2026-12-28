import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { auditAxe } from "./axe";

// Lot UI4-T : axe (e2e/axe.ts : WCAG 2.x A et AA) sur chaque écran de Tower, dans les deux ambiances (claire et nuit, variante douce) : accueil, « Comment jouer », Réglages, Archives, la partie (HUD),
// la pause, « Un bug ? Une idée ? », l'arrivée, le classement et « Bientôt ». **Une seule partie** (le spec tient dans le budget des PR) : chaque écran est audité en clair puis en nuit. Le vrai serveur d'essai (port 8791) et le jour préparé du 06/11/2026, comme classement.spec.ts.
test.setTimeout(240_000);

const API = "http://127.0.0.1:8791";
const JOUR = "2026-11-06";
const FICHIER = readFileSync(new URL(`../../../packages/tower-sim/test/fixtures/jours/${JOUR}.json`, import.meta.url), "utf8");

async function ouvrir(page: Page): Promise<void> {
  await page.goto(`/?api=${API}`);
  await page.waitForSelector("#accueil-jouer");
}

test("Tower : axe sur chaque écran, dans les deux ambiances", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: "http://localhost:4175", locale: "fr-FR", reducedMotion: "reduce" });
  const decalage = Date.UTC(2026, 10, 6, 12) - Date.now();
  await context.addInitScript(
    (decalage) => {
      const Reel = Date;
      class Decale extends Reel {
        constructor(...args: unknown[]) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          super(...((args.length === 0 ? [Reel.now() + decalage] : args) as [any]));
        }
        static override now() {
          return Reel.now() + decalage;
        }
      }
      (globalThis as { Date: DateConstructor }).Date = Decale as unknown as DateConstructor;
      localStorage.setItem("cdj:ambiance", "claire");
      localStorage.setItem("tower:aide:vu", "1");
    },
    decalage,
  );
  await context.route(`**/jours/${JOUR}.json`, (r) => r.fulfill({ contentType: "application/json", body: FICHIER }));
  const page = await context.newPage();
  // L'ambiance n'est qu'un attribut de la page (les jetons en dépendent) : on l'audite dans les deux sans rejouer.
  const audit = async (nom: string, zone?: string) => {
    for (const ambiance of ["claire", "nuit"]) {
      await page.evaluate((a) => document.documentElement.setAttribute("data-ambiance", a), ambiance);
      await auditAxe(page, `tower-${nom}-${ambiance}`, zone);
    }
    await page.evaluate(() => document.documentElement.setAttribute("data-ambiance", "claire"));
  };

  await ouvrir(page);
  await expect(page.locator("html")).toHaveAttribute("data-ambiance", "claire");
  await expect(page.locator("#accueil-paliers li").first()).toBeVisible();
  await audit("accueil");

  await page.locator("#accueil-aide").click();
  await expect(page.locator("#aide-ecran")).toBeVisible();
  await audit("aide", "#aide-ecran");
  await page.locator("#aide-ok").click();

  for (const ecran of ["reglages", "archives"]) {
    await page.locator(`#accueil-${ecran}`).click();
    await expect(page.locator(`#${ecran}-ecran`)).toBeVisible();
    await audit(ecran, `#${ecran}-ecran`);
    await page.keyboard.press("Escape");
    await expect(page.locator(`#${ecran}-ecran`)).toBeHidden();
  }

  await page.locator("#accueil-jouer").click();
  await page.waitForSelector("html[data-ready=true] .tower__scene");
  await expect(page.locator(".suivante canvas")).toBeVisible();
  await audit("partie");

  await page.locator("#pause").click();
  await expect(page.locator("#pause-ecran")).toBeVisible();
  await audit("pause", "#pause-ecran");
  await page.locator("#pause-retours").click();
  await expect(page.locator(".dj-retour")).toBeVisible();
  await audit("retours", ".dj-retour");
  await page.keyboard.press("Escape");
  await expect(page.locator(".dj-retour")).toBeHidden();
  await page.locator("#pause-reprendre").click();

  // La partie menée au bout, tout droit, chute accélérée (commande 8 = descendre), par la porte de test.
  await page.evaluate(() => {
    const T = (window as unknown as { __tower: { manuel(o: boolean): void; avancer(n: number, c?: number): void; vue(): { phase: string } } }).__tower;
    T.manuel(true);
    for (let i = 0; i < 4000 && T.vue().phase !== "fini"; i++) T.avancer(10, 8);
  });
  await expect(page.locator("#fin-ecran")).toBeVisible({ timeout: 40_000 });
  await expect(page.locator("#fin-medailles .dj-medaille")).toHaveCount(4);
  // Un toucher (ou une touche) passe la fête : plus aucune animation en cours.
  await page.keyboard.press("Shift");
  await expect.poll(() => page.evaluate(() => document.querySelector("#fin-ecran")!.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length)).toBe(0);
  await audit("arrivee", "#fin-ecran");
  await page.locator("#fin-voir-classement").click();
  await expect(page.locator("#classement-ecran")).toBeVisible();
  await audit("classement", "#classement-ecran");

  // « Bientôt » : l'interrupteur dit que le jeu est fermé.
  await context.route("**/api/jeux", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ jeux: [{ id: "tower", etat: "off" }] }) }));
  await page.goto(`/?api=${API}`);
  await expect(page.locator(".dj-bientot")).toBeVisible();
  await audit("bientot");
  await context.close();
});
