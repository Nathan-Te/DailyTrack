import { writeFileSync } from "node:fs";
import { test } from "@playwright/test";

// Mesure du lot TCG11b (outil, pas un test) : ce que coûtent les flammes du turbo et la traînée, au profil téléphone (844 × 390 @2, processeur ×4), sur chaque niveau de qualité
// (`?quality=1|2|3`), la voiture roulant (`?demo` : le pilote boucle sur le circuit ; la traînée ne naît qu'en roulant) : sans pièce, flammes seules (turbo allumé), flammes + plaque, et — pour savoir s'il faut la couper — la traînée forcée même au niveau 1 (`?traine=1`).
// Temps d'envoi d'une image (`renderer.render`, le fil principal), appels de rendu et triangles par image.
//   MESURE=1 PERF_OUT=scratch/mesure-tcg11b.json npx playwright test mesure-tcg11b --project=chromium
// Rendu logiciel : le temps d'image ne dit rien d'un téléphone ; le surcoût (la différence avec « sans pièce ») est ce qui compte.
test.skip(!process.env.MESURE, "outil de mesure : MESURE=1");
test.skip(({ browserName }) => browserName !== "chromium", "CDP : Chromium seulement");
test.setTimeout(900_000);

const BASE = process.env.PERF_BASE ?? "http://localhost:4173";
const GARAGE = (pieces: Record<string, string | null>, gagnees: string[]) =>
  JSON.stringify({ pieces, piecesGagnees: gagnees });
const BASE_PIECES: Record<string, string | null> = { flammes: "orange", plaque: "blanche", trainee: "aucune", stickerP: "aucun", stickerM: "aucun", numero: null, jantes: "argent", klaxon: "duo" };
const CAS: Record<string, { pieces: Record<string, string | null>; gagnees: string[]; turbo: boolean }> = {
  "sans pièce": { pieces: BASE_PIECES, gagnees: [], turbo: false },
  "flammes (turbo)": { pieces: { ...BASE_PIECES, flammes: "violette" }, gagnees: ["flammes:violette"], turbo: true },
  "flammes + plaque": { pieces: { ...BASE_PIECES, flammes: "violette", plaque: "noire" }, gagnees: ["flammes:violette", "plaque:noire"], turbo: true },
  "traînée seule": { pieces: { ...BASE_PIECES, trainee: "etincelles" }, gagnees: ["trainee:etincelles"], turbo: false },
  "flammes + traînée": { pieces: { ...BASE_PIECES, flammes: "violette", trainee: "etincelles" }, gagnees: ["flammes:violette", "trainee:etincelles"], turbo: true },
};

test("flammes et traînée : envoi d'une image par niveau de qualité", async ({ browser }) => {
  const out: Record<string, number> = {};
  for (const niveau of (process.env.NIVEAUX ?? "1,2,3").split(",").map(Number)) {
    for (const [nom, cas] of Object.entries(CAS)) {
      if (process.env.CAS && !process.env.CAS.split(",").includes(nom)) continue;
      const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript(([cle, v]) => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem(cle, v); }, ["cdj:track:garage", GARAGE(cas.pieces, cas.gagnees)] as const);
      await page.goto(`${BASE}/?debug&fps=0&seed=2026-10-08&quality=${niveau}&ghost=off&fx=off&shake=0&home=0&api=demo&demo`);
      await page.waitForFunction(() => window.__cdj?.phase);
      await page.evaluate(() => window.__cdj.manual(false));
      await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 60_000 }); // la voiture roule (la traînée ne naît qu'en roulant)
      if (cas.turbo) await page.evaluate(() => window.__cdj.turbo(true));
      await page.waitForTimeout(3000);
      const a = await page.evaluate(() => ({ ms: window.__cdj.render.renderMs, n: window.__cdj.render.renderFrames }));
      await page.waitForTimeout(6000);
      const m = await page.evaluate(() => ({ calls: window.__cdj.render.calls, triangles: window.__cdj.render.triangles, ms: window.__cdj.render.renderMs, n: window.__cdj.render.renderFrames, phase: window.__cdj.phase, pieces: window.__cdj.voiture.pieces, charge: window.__cdj.voiture.piecesChargees }));
      const envoi = (m.ms - a.ms) / Math.max(1, m.n - a.n);
      const cle = `Q${niveau} ${nom}`;
      out[`${cle} envoi ms`] = Math.round(envoi * 100) / 100;
      out[`${cle} appels`] = m.calls;
      out[`${cle} triangles`] = m.triangles;
      console.info(`${cle} : envoi ${envoi.toFixed(2)} ms/image, ${m.calls} appels, ${m.triangles} triangles, ${m.n - a.n} images, phase ${m.phase}, pièces ${m.pieces ? m.pieces.flammes + "/" + m.pieces.plaque + "/" + m.pieces.trainee : "∅"}, chargé ${m.charge}`);
      await context.close();
    }
  }
  if (process.env.PERF_OUT) writeFileSync(process.env.PERF_OUT, JSON.stringify(out, null, 1));
});
