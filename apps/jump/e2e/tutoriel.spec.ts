import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JCG4 : le tutoriel d'arrivée de Daily Jump (`?tutoriel`). Il se finit (la preuve du niveau, rejouée pas à pas : toutes les consignes se
// montrent, dans l'ordre, puis « Prêt à sauter ! »), il se passe (bouton, touche K ; jamais Échap), il se lance seul sur la page nue d'un joueur
// qui n'a rien joué, et **rien n'est envoyé au serveur ni gardé** (ni classement, ni historique, ni record) : seul le passage est retenu.

const donnees = readFileSync(new URL("../../../packages/jump-sim/src/tutorielDonnees.ts", import.meta.url), "utf8");
const PREUVE = /"preuve":\s*"([^"]+)"/.exec(donnees)?.[1] ?? "";

interface J {
  phase: string;
  tutoriel: { courante: string | null; statuts: Record<string, string>; appareil: string; faites: number; fin: boolean } | null;
  manual(on: boolean): void;
  advance(n: number): unknown;
  autoplay(code?: string): number;
}

/** Les appels au serveur de la plateforme (ils n'existent pas dans un jeu sans `?api=`, mais rien ne doit en partir). */
function surveillerLeReseau(page: Page): string[] {
  const appels: string[] = [];
  page.on("request", (q) => {
    const u = new URL(q.url());
    if (u.pathname.startsWith("/api/") || u.pathname.includes("/api/") || q.method() !== "GET") appels.push(`${q.method()} ${u.pathname}`);
  });
  return appels;
}

async function ouvrir(page: Page, extra = ""): Promise<boolean> {
  await page.goto(`/?tutoriel&debug${extra}`);
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  return true;
}

test("le tutoriel se finit : les consignes se montrent une à une, puis « Prêt à sauter ! », sans rien envoyer ni garder", async ({ page }) => {
  const appels = surveillerLeReseau(page);
  test.skip(!(await ouvrir(page)), "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire");
  expect(PREUVE.length).toBeGreaterThan(10);
  await expect(page.locator("body.tutoriel")).toBeVisible();
  await expect(page.locator("#tutoriel-passer")).toBeVisible();

  // La preuve du niveau, jouée comme si c'était les doigts du joueur, par paquets de pas : chaque image voit la partie et fait avancer les consignes.
  await page.evaluate(([code]) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.autoplay(code);
  }, [PREUVE] as const);
  const vues: string[] = [];
  const consignes = await page.evaluate(async () => {
    const j = (window as unknown as { __jump: J }).__jump;
    const vues: string[] = [];
    const image = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    for (let i = 0; i < 400 && !j.tutoriel?.fin; i++) {
      j.advance(24);
      await image();
      const c = j.tutoriel?.courante;
      if (c && vues[vues.length - 1] !== c) vues.push(c);
    }
    return vues;
  });
  vues.push(...consignes);
  // Une consigne à la fois, jamais deux fois la même, et celles que le niveau enseigne en ordre (la seconde voie et la reprise sont facultatives).
  expect(new Set(vues).size).toBe(vues.length);
  for (const id of ["courir", "sauter", "pointDePassage", "maintenir", "mur", "danger"]) expect(vues, `la consigne « ${id} » s'est montrée`).toContain(id);
  const ordre = ["courir", "sauter", "pointDePassage", "maintenir", "mur", "danger"].map((id) => vues.indexOf(id));
  expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);

  await expect(page.locator("#tutoriel-fin")).toBeVisible();
  await expect(page.locator("#tutoriel-fin")).toContainText(/Prêt à sauter|You're ready/);
  await expect(page.locator("#tutoriel-fin-jour")).toBeVisible();
  await expect(page.locator("#tutoriel-fin-rejouer")).toBeVisible();

  // Rien n'est envoyé, rien n'est classé ni gardé : seul le réglage « tutoriel fait » est écrit.
  expect(appels).toEqual([]);
  const cles = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("jump:")));
  expect(cles.filter((k) => !["jump:settings", "jump:aide", "jump:identite:vue"].includes(k))).toEqual([]);
  const reglages = await page.evaluate(() => JSON.parse(localStorage.getItem("jump:settings") ?? "{}") as { tutoriel?: boolean });
  expect(reglages.tutoriel).toBe(true);
});

test("le tutoriel se passe par le bouton « Passer » et par K, jamais par Échap ; il mène au niveau du jour", async ({ page }) => {
  const appels = surveillerLeReseau(page);
  test.skip(!(await ouvrir(page)), "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire");
  await page.keyboard.press("Escape"); // la pause du jeu, pas la sortie du tutoriel
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator("body.tutoriel")).toBeVisible();
  expect(new URL(page.url()).search).toContain("tutoriel");
  await page.keyboard.press("Escape"); // referme la pause : on attend qu'elle le soit, un « Passer » pressé dans la pause ne compte pas
  await expect(page.locator("#menu")).toBeHidden();
  await expect(page.locator("body.tutoriel")).toBeVisible();

  await page.keyboard.press("KeyK");
  await page.waitForURL((u) => u.search.includes("accueil=0"), { waitUntil: "commit" });
  expect(new URL(page.url()).search).toContain("accueil=0"); // le niveau du jour, joué tout de suite
  const reglages = await page.evaluate(() => JSON.parse(localStorage.getItem("jump:settings") ?? "{}") as { tutoriel?: boolean });
  expect(reglages.tutoriel).toBe(true);

  // Le bouton fait la même chose.
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?tutoriel&debug");
  await page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.phase === "ready");
  await page.locator("#tutoriel-passer").click();
  await page.waitForURL((u) => u.search.includes("accueil=0"), { waitUntil: "commit" });
  expect(appels).toEqual([]);
});

test("une page nue sur un stockage vierge tombe dans le tutoriel, une seule fois", async ({ page }) => {
  const appels = surveillerLeReseau(page);
  await page.goto("/");
  if (!(await hasWebGL(page))) test.skip(true, "WebGL indisponible dans ce navigateur : la scène ne peut pas se construire");
  await expect(page.locator("body.tutoriel")).toBeVisible();
  await expect(page.locator("#tutoriel-consigne")).toBeVisible();
  await page.keyboard.press("KeyK"); // passé : le tutoriel ne revient plus tout seul
  await page.waitForURL((u) => u.search.includes("menu"), { waitUntil: "domcontentloaded" }); // lot JCG5 : la page nue (hors production) mène au menu principal
  await page.goto("/");
  await expect(page.locator("#menu-principal")).toBeVisible();
  await expect(page.locator("body.tutoriel")).toHaveCount(0);
  expect(appels).toEqual([]);
});
