import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart, etatGarage, type PiecesEquipees } from "@cdj/sim";
import { expect, modeRecette, newClockedContext, test } from "./fixtures";

// Captures du README du lot TCG11c (outil, pas un test) : `CAPTURES=1 npx playwright test captures-tcg11c --project=chromium` (`OUT=…` change le dossier ; `SEULE=2` : une seule configuration).
// La planche : la GT et deux autres voitures, chacune en quatre configurations franches, au Garage. Un serveur simulé dans la page donne tout ; une erreur de la page (nuanceur compris) fait échouer.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(900_000);
test.beforeEach(() => modeRecette());

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/plateforme/lots/img");
mkdirSync(OUT, { recursive: true });
const API = "https://api.perso.test";
const TOUTES = CATEGORIES_PIECES.flatMap((cat) => PIECES[cat].filter((id) => !estDeDepart(cat, id)).map((id) => clePiece(cat, id)));
const PROGRES = { jours: 999, or: 99, auteur: 99, serie: 99 };

interface Config {
  voiture: string;
  /** Pressions de la flèche droite depuis la vue de départ (2,4 rad ; 0,25 rad par pression). */
  tourne: number;
  pieces: Partial<PiecesEquipees>;
}

const CONFIGS: readonly Config[] = [
  { voiture: "gt", tourne: 6, pieces: { peinture: "noir", finition: "mat", deuxTons: "capot", couleur2: "rouge", livree: "flammes", teinte1: "corail", teinte2: "jaune", numero: 72, numeroZone: "portieres", numeroTaille: "grand", police: "carree", aileron: "gt", roue: "branches", janteFini: "mat", jantes: "noir" } },
  { voiture: "gt", tourne: 6, pieces: { peinture: "blanc", livree: "rallye", teinte1: "rouge", teinte2: "cobalt", numero: 7, numeroZone: "capot", numeroTaille: "grand", aileron: "becquet", lame: "lame", jupes: "jupes", roue: "multi", jantes: "or" } },
  { voiture: "gt", tourne: 0, pieces: { peinture: "bleunuit", finition: "nacre", livree: "circuit", teinte1: "turquoise", teinte2: "rose", capot: "prises", echappement: "quad", aileron: "haut", roue: "turbine", janteFini: "chrome" } },
  { voiture: "gt", tourne: 4, pieces: { peinture: "argent", finition: "chrome", livree: "vitesse", teinte1: "noir", teinte2: "rouge", stickerT: "couronne", autocollantTaille: "grand", roue: "etoile", jantes: "noir", aileron: "gt", lame: "lame" } },
  { voiture: "rallye", tourne: 6, pieces: { peinture: "olive", finition: "mat", livree: "camouflage", teinte1: "sapin", teinte2: "noir", numero: 13, numeroZone: "toit", numeroTaille: "grand", police: "pochoir", roue: "disque", jantes: "noir" } },
  { voiture: "rallye", tourne: 4, pieces: { peinture: "jaune", livree: "eclaboussures", teinte1: "fuchsia", teinte2: "violet", stickerP: "etoile", autocollantTaille: "grand", roue: "cinq", jantes: "blanc", lame: "lame", jupes: "jupes" } },
  { voiture: "rallye", tourne: 0, pieces: { peinture: "rouge", deuxTons: "toit", couleur2: "blanc", livree: "damier", teinte1: "noir", teinte2: "blanc", numero: 99, numeroZone: "portieres", numeroTaille: "moyen", aileron: "gt", echappement: "double" } },
  { voiture: "rallye", tourne: 5, pieces: { peinture: "cobalt", finition: "metal", livree: "pixels", teinte1: "citron", teinte2: "turquoise", roue: "nervures", janteFini: "satine", aileron: "haut" } },
  { voiture: "muscle", tourne: 4, pieces: { peinture: "orange", finition: "metal", livree: "tigre", teinte1: "noir", teinte2: "blanc", numero: 5, numeroZone: "portieres", numeroTaille: "grand", police: "pochoir", roue: "branches", jantes: "noir" } },
  { voiture: "muscle", tourne: 6, pieces: { peinture: "turquoise", finition: "nacre", livree: "vagues", teinte1: "blanc", teinte2: "bleunuit", aileron: "becquet", roue: "multi", janteFini: "chrome" } },
  { voiture: "muscle", tourne: 6, pieces: { peinture: "violet", finition: "metal", livree: "eclairs", teinte1: "jaune", teinte2: "blanc", stickerC: "eclair", autocollantTaille: "grand", echappement: "quad", lame: "lame", jupes: "jupes", roue: "etoile", jantes: "or" } },
  { voiture: "muscle", tourne: 0, pieces: { peinture: "rose", livree: "degrade", teinte1: "violet", teinte2: "bleunuit", deuxTons: "bas", couleur2: "noir", aileron: "haut", roue: "cinq", janteFini: "chrome" } },
];

const CADRE = { x: 490, y: 110, width: 500, height: 320 };

test("captures : la planche des configurations", async ({ browser }) => {
  const seule = process.env.SEULE === undefined ? null : Number(process.env.SEULE);
  const images: string[] = [];
  const erreurs: string[] = [];
  for (const [i, c] of CONFIGS.entries()) {
    if (seule !== null && i !== seule) continue;
    const context = await newClockedContext(browser, { viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1, locale: "fr-FR", reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", (e) => erreurs.push(`${i} ${e.message}`));
    page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && erreurs.push(`${i} ${m.text().slice(0, 600)}`));
    await page.route(`${API}/**`, async (route) => {
      const url = new URL(route.request().url());
      const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" } });
      if (route.request().method() === "OPTIONS") return json({});
      if (route.request().method() === "PUT") return json({ error: "not_found" }, 404); // joueur inconnu : il garde son choix
      if (url.pathname === "/api/garage") return json({ progres: PROGRES, voitures: etatGarage(PROGRES), choix: null, pieces: { gagnees: TOUTES } });
      return json({ error: "not_found" }, 404);
    });
    await page.addInitScript(
      ({ voiture, pieces, gagnees }) => {
        localStorage.setItem("cdj:howto", "1");
        localStorage.setItem("cdj:track:garage", JSON.stringify({ id: voiture, couleur: 0, motif: "unie", teinteMotif: 0, debloquees: [voiture], pieces, piecesGagnees: gagnees, piecesVues: gagnees, vues: [voiture] }));
      },
      { voiture: c.voiture, pieces: c.pieces, gagnees: TOUTES },
    );
    await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
    await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
    await page.locator("#menu-garage").click();
    await expect(page.locator("#garage-pieces-compteur")).toBeVisible({ timeout: 60_000 });
    const tourne = Number(process.env.TOURNE ?? c.tourne);
    for (let k = 0; k < Math.abs(tourne); k++) await page.keyboard.press(tourne > 0 ? "ArrowRight" : "ArrowLeft");
    await page.waitForFunction(() => window.__cdj.voiture.piecesChargees, undefined, { timeout: 60_000 });
    await expect(page.locator("#garage-pieces-compteur")).toContainText("80");
    expect(await page.evaluate(() => window.__cdj.voiture.affichee?.id)).toBe(c.voiture);
    // Près de la voiture (la molette), sans l'interface (la mise en page reste : le cadrage en dépend).
    await page.mouse.move(740, 270);
    await page.mouse.wheel(0, -600);
    if (process.env.DESSUS) {
      await page.mouse.down();
      await page.mouse.move(740, 370, { steps: 8 });
      await page.mouse.up();
    }
    await page.addStyleTag({ content: "body > :not(canvas), #garage { visibility: hidden !important; }" });
    await page.waitForTimeout(2500);
    const image = await page.screenshot({ clip: CADRE });
    if (seule !== null) writeFileSync(join(OUT, "tcg11c-essai-ecran.png"), image);
    images.push(image.toString("base64"));
    await context.close();
  }
  expect(erreurs).toEqual([]);
  if (seule !== null) return;
  // La planche : quatre colonnes, une voiture par ligne.
  const planche = await browser.newPage({ viewport: { width: 1600, height: 768 } });
  await planche.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,400px);grid-auto-rows:256px">${images.map((i) => `<img width="400" height="256" src="data:image/png;base64,${i}">`).join("")}</body>`);
  await planche.screenshot({ path: join(OUT, "tcg11c-planche.jpg"), type: "jpeg", quality: 86 });
  await planche.close();
});
