import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot PJ1 : le classement de chaque niveau de la campagne, du point de vue d'un joueur qui a un compte : finir le 1-1 envoie la partie (le serveur est simulé : ce test vérifie le **client** ; le rejeu, l'anti-copie
// et les routes sont testés côté serveur, `apps/api/test/jumpCampagne.test.ts`), l'arrivée affiche la place (« #87 / 4 102 »), « Leaderboard » ouvre le classement avec le podium, le panneau de la campagne
// montre la place du niveau choisi. Hors ligne, rien ne casse.

const SKIP = "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire";
const ID = "ab".repeat(16);

interface J {
  phase: string;
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}

const LIGNE = (rank: number, name: string, ticks: number) => ({ rank, name, ticks, deaths: 0, medal: rank === 1 ? "author" : "gold" });
const CLASSEMENT = { niveau: "1-1", participants: 4102, top: [LIGNE(1, "Zoé", 2400), LIGNE(2, "Max", 2500), LIGNE(3, "Lou", 2600)], me: LIGNE(87, "Nathan", 3100) };

/** Le serveur simulé : les trois routes de la campagne ; les envois reçus sont rendus au test. */
async function serveurSimule(page: Page, mode: "ok" | "hors-ligne" = "ok"): Promise<{ envois: { corps: Record<string, unknown>; entetes: Record<string, string> }[] }> {
  const envois: { corps: Record<string, unknown>; entetes: Record<string, string> }[] = [];
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const json = (corps: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(corps) });
    if (!url.pathname.startsWith("/api/jump/campagne/")) return json({ error: "not_found" }, 404);
    if (mode === "hors-ligne") return route.abort();
    if (url.pathname.endsWith("/submit")) {
      envois.push({ corps: route.request().postDataJSON() as Record<string, unknown>, entetes: route.request().headers() });
      return json({ accepted: true, improved: true, niveau: "1-1", ticks: 3100, deaths: 0, bestTicks: 3100, bestDeaths: 0, rank: 87, participants: 4102, medal: "silver", bestMedal: "silver" });
    }
    if (url.pathname.endsWith("/leaderboard")) return json(CLASSEMENT);
    if (url.pathname.endsWith("/me")) return json({ niveaux: [{ niveau: "1-1", ticks: 3100, deaths: 0, medal: "silver" }] });
    return json({ error: "not_found" }, 404);
  });
  return { envois };
}

/** Un joueur qui a un compte : un identifiant et un pseudo de la plateforme. */
async function avecCompte(page: Page): Promise<void> {
  await page.addInitScript((id) => {
    localStorage.setItem("cdj:player", id);
    localStorage.setItem("cdj:name", "Nathan");
  }, ID);
}

/** Joue le 1-1 en entier (la preuve de l'auteur, pas à pas) : l'arrivée s'ouvre. */
async function finirLe11(page: Page): Promise<void> {
  await page.goto("/?campagne=1-1&debug&api=/");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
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
  await expect(page.locator("#campagne-arrivee")).toBeVisible();
}

test("finir le 1-1 envoie la partie, affiche la place, ouvre le classement, et le panneau montre ta place", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?debug");
  test.skip(!(await hasWebGL(page)), SKIP);
  await avecCompte(page);
  const serveur = await serveurSimule(page);

  await finirLe11(page);
  // 1. La partie part au serveur : le niveau, la rediffusion, l'identifiant en en-tête (jamais dans l'adresse).
  const place = page.locator("#campagne-place");
  await expect(place).toBeVisible();
  await expect(place).toHaveAttribute("data-rang", "87");
  await expect(place).toHaveAttribute("data-total", "4102");
  await expect(place).toContainText("#87");
  expect(serveur.envois).toHaveLength(1);
  expect(serveur.envois[0]!.corps.niveau).toBe("1-1");
  expect(String(serveur.envois[0]!.corps.replay).length).toBeGreaterThan(10);
  expect(serveur.envois[0]!.entetes["x-player-id"]).toBe(ID);

  // 2. « Leaderboard » : le podium, ta ligne et le nombre de classés ; « ‹ » revient à l'arrivée.
  await page.locator("#campagne-classement-bouton").click();
  const classement = page.locator("#campagne-classement");
  await expect(classement).toBeVisible();
  await expect(classement).toContainText("Zoé");
  await expect(classement).toContainText("Nathan");
  await expect(classement.locator('[data-cle="campagne-total"]')).toBeVisible();

  // 3. Le panneau de la campagne : ta place sur le niveau choisi et le même bouton.
  await page.goto("/?menu&campagne&debug&api=/");
  await expect(page.locator("#campagne-panneau")).toBeVisible();
  await expect(page.locator("#campagne-place-niveau")).toContainText("Pas encore"); // le panneau s'ouvre sur le 1-2 (le prochain niveau) : pas encore fini, pas de place
  await page.locator('[data-place="1-1"]').click();
  await expect(page.locator("#campagne-place-niveau")).toContainText("#87");
  await page.locator("#campagne-panneau-classement").click();
  await expect(page.locator("#campagne-classement")).toContainText("Zoé");
});

test("hors ligne : l'arrivée le dit et rien ne casse", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?debug");
  test.skip(!(await hasWebGL(page)), SKIP);
  await avecCompte(page);
  await serveurSimule(page, "hors-ligne");
  await finirLe11(page);
  await expect(page.locator("#campagne-arrivee-place")).toContainText(/\S/);
  await expect(page.locator("#campagne-place")).toHaveCount(0);
  await expect(page.locator("#campagne-next")).toBeVisible();
});
