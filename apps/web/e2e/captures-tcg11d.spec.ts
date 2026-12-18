import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart, etatGarage, type PiecesEquipees } from "@cdj/sim";
import { expect, modeRecette, newClockedContext, test } from "./fixtures";

// Captures du README du lot TCG11d (outil, pas un test) : `CAPTURES=1 npx playwright test captures-tcg11d --project=chromium` (`OUT=…` change le dossier ; `SEULE=1` : une seule vue).
// La planche : la GT de nuit (néons violets pulsés, flammes de super turbo en jet, traînée), la fumée de pneus rose au dérapage, un effet d'arrivée. Un serveur simulé dans la page donne tout.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(900_000);
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/plateforme/lots/img");
mkdirSync(OUT, { recursive: true });
const API = "https://api.effets.test";
const TOUTES = CATEGORIES_PIECES.flatMap((cat) => PIECES[cat].filter((id) => !estDeDepart(cat, id)).map((id) => clePiece(cat, id)));
const PROGRES = { jours: 999, or: 99, auteur: 99, serie: 99 };

interface Vue {
  nom: string;
  tourne: number;
  pieces: Partial<PiecesEquipees>;
  /** Ce qu'on montre : le turbo (1) ou le super turbo (2), le dérapage, un effet d'arrivée. */
  turbo?: 1 | 2;
  drift?: boolean;
  arrivee?: string;
  theme?: string;
}

const GT = "gt";
const VUES: readonly Vue[] = [
  { nom: "nuit-super", tourne: 6, theme: "nuit", turbo: 2, pieces: { neon: "violet", neonMode: "pulse", flammes: "bleue", flammeStyle: "jet", trainee: "ruban", peinture: "noir", finition: "metal" } },
  { nom: "nuit-eclairs", tourne: 5, theme: "nuit", turbo: 1, pieces: { neon: "cyan", flammes: "violette", flammeStyle: "torche", trainee: "eclairs", peinture: "blanc" } },
  { nom: "nuit-arc", tourne: 6, theme: "nuit", turbo: 1, pieces: { neon: "arc", flammes: "arc", flammeStyle: "comete", trainee: "arcenciel", peinture: "rouge" } },
  { nom: "fumee-rose", tourne: 6, theme: "stade", drift: true, pieces: { fumee: "rose", neon: "rose", peinture: "bleunuit" } },
  { nom: "arrivee-feu", tourne: 0, theme: "nuit", arrivee: "feu", pieces: { arrivee: "feu", neon: "vert" } },
  { nom: "arrivee-eclair", tourne: 0, theme: "nuit", arrivee: "eclair", pieces: { arrivee: "eclair", neon: "bleu" } },
];

const CADRE = { x: 190, y: 160, width: 620, height: 400 };

test("captures : la planche des effets", async ({ browser }) => {
  const seule = process.env.SEULE === undefined ? null : Number(process.env.SEULE);
  const images: Buffer[] = [];
  const erreurs: string[] = [];
  for (const [i, v] of VUES.entries()) {
    if (seule !== null && i !== seule) continue;
    const context = await newClockedContext(browser, { viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1, locale: "fr-FR", reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", (e) => erreurs.push(`${v.nom} ${e.message}`));
    page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && erreurs.push(`${v.nom} ${m.text().slice(0, 600)}`));
    await page.route(`${API}/**`, async (route) => {
      const url = new URL(route.request().url());
      const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" } });
      if (route.request().method() === "OPTIONS") return json({});
      if (route.request().method() === "PUT") return json({ error: "not_found" }, 404);
      if (url.pathname === "/api/garage") return json({ progres: PROGRES, voitures: etatGarage(PROGRES), choix: null, pieces: { gagnees: TOUTES } });
      return json({ error: "not_found" }, 404);
    });
    await page.addInitScript(
      ({ pieces, gagnees }) => {
        localStorage.setItem("cdj:howto", "1");
        localStorage.setItem("cdj:track:garage", JSON.stringify({ id: "gt", couleur: 0, motif: "unie", teinteMotif: 0, debloquees: ["gt"], pieces, piecesGagnees: gagnees, piecesVues: gagnees, vues: ["gt"] }));
      },
      { pieces: v.pieces, gagnees: TOUTES },
    );
    // De nuit : le Garage est toujours de jour, donc la voiture est vue en course, sur le circuit de nuit (`?theme=`) ; sinon dans le Garage.
    const course = v.theme === "nuit";
    if (course) {
      await page.goto(`/?debug&theme=nuit&api=${encodeURIComponent(API)}`);
      await page.waitForFunction(() => window.__cdj?.ui.home === false && window.__cdj.voiture.piecesChargees, undefined, { timeout: 60_000 });
    } else {
      await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
      await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
      await page.locator("#menu-garage").click();
      await expect(page.locator("#garage-pieces-compteur")).toBeVisible({ timeout: 60_000 });
      for (let k = 0; k < Math.abs(v.tourne); k++) await page.keyboard.press(v.tourne > 0 ? "ArrowRight" : "ArrowLeft");
      await page.waitForFunction(() => window.__cdj.voiture.piecesChargees, undefined, { timeout: 60_000 });
      expect(await page.evaluate(() => window.__cdj.voiture.affichee?.id)).toBe(GT);
      await page.mouse.move(740, 270);
      await page.mouse.wheel(0, -600);
    }
    if (course) {
      await page.evaluate(() => window.__cdj.cycleCamera());
      if (!v.arrivee) {
        await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 30_000 });
        await page.keyboard.down("ArrowUp"); // la voiture roule : la traînée a de la vitesse à montrer
        await page.waitForTimeout(3500);
      }
    }
    await page.evaluate((turbo) => {
      if (turbo) window.__cdj.turbo(true, turbo === 2);
    }, v.turbo ?? 0);
    if (v.drift) await page.locator("#garage-drift").click(); // le bouton « Drift » du Garage
    await page.addStyleTag({ content: "body > :not(canvas), #garage { visibility: hidden !important; }" });
    await page.waitForTimeout(1500);
    if (v.arrivee) {
      await page.evaluate((id) => window.__cdj.arrivee(id), v.arrivee);
      await page.waitForTimeout(v.arrivee === "feu" ? 650 : 120);
    } else await page.waitForTimeout(1200);
    const image = await page.screenshot({ clip: v.arrivee ? { ...CADRE, y: 20 } : CADRE });
    images.push(image);
    if (seule !== null) {
      const { writeFileSync } = await import("node:fs");
      writeFileSync(join(OUT, `tcg11d-${v.nom}.png`), image);
    }
    await context.close();
  }
  expect(erreurs).toEqual([]);
  if (seule !== null) return;
  const planche = await browser.newPage({ viewport: { width: 1280, height: 512 } });
  await planche.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,640px);grid-auto-rows:400px;transform-origin:0 0;transform:scale(0.66)">${images.map((i) => `<img width="640" height="400" src="data:image/png;base64,${i.toString("base64")}">`).join("")}</body>`);
  await planche.screenshot({ path: join(OUT, "tcg11d-planche.jpg"), type: "jpeg", quality: 86 });
  await planche.close();
});
