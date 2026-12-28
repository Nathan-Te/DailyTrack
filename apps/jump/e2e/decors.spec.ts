import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lots DA5 et DA6 : les décors et la lumière des six thèmes. **Les pièces du jeu ne changent pas d'un pixel** (Jumpy, pics, champignons, blocs, étoile, drapeaux, scies, lasers, ennemis), à plusieurs
// moments de deux vrais niveaux de la campagne ; `?rendu=ancien` ne charge rien. Le reste (contrastes, faux signaux, distances, bascule) est en unitaire (`test/decors.test.ts`).

interface J {
  phase: string;
  decors: { pret: boolean; comparer?: () => { pieces: number; differents: number } } | null;
  manual(on: boolean): void;
  advance(n: number): unknown;
  autoplay(): number;
}

async function ouvrir(page: Page, adresse: string): Promise<void> {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true })));
  await page.goto(adresse);
  test.skip(!(await hasWebGL(page)), "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
}

for (const [niveau, theme] of [["1-3", "Forêt"], ["5-2", "Néon"], ["2-4", "Glace"], ["3-6", "Usine"], ["4-3", "Nuit"], ["6-2", "Désert"]] as const) {
  test(`${theme} : les décors arrivent en jeu, et aucune pièce ne change d'un pixel`, async ({ page }) => {
    await ouvrir(page, `/?campagne=${niveau}&debug&ouverte&pieces=off`);
    await page.waitForFunction(() => ((d) => d?.pret && d.comparer)((window as unknown as { __jump: J }).__jump.decors));
    const mesures = await page.evaluate(async () => {
      const j = (window as unknown as { __jump: J }).__jump;
      j.manual(true);
      j.autoplay();
      const out: { pieces: number; differents: number }[] = [];
      for (let i = 0; i < 5; i++) {
        j.advance(320);
        for (let k = 0; k < 3; k++) await new Promise((r) => requestAnimationFrame(() => r(null)));
        out.push(j.decors!.comparer!());
      }
      return out;
    });
    for (const m of mesures) {
      expect(m.pieces, "des pièces sont à l'écran").toBeGreaterThan(300);
      expect(m.differents, JSON.stringify(mesures)).toBe(0);
    }
  });
}

test("`?rendu=ancien` garde le rendu de base, sans rien charger", async ({ page }) => {
  const charges: string[] = [];
  page.on("request", (r) => void (r.url().includes("course-decors") && charges.push(r.url())));
  for (const adresse of ["/?campagne=1-3&debug&ouverte&rendu=ancien", "/?campagne=6-2&debug&ouverte&rendu=ancien"]) {
    await ouvrir(page, adresse);
    expect(await page.evaluate(() => (window as unknown as { __jump: J }).__jump.decors), adresse).toBeNull();
  }
  expect(charges).toEqual([]);
});
