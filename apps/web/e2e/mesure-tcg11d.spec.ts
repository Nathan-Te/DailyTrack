import { writeFileSync } from "node:fs";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart } from "@cdj/sim";
import { test, type Browser, type Page } from "@playwright/test";

// Mesure du lot TCG11d (outil, pas un test) : ce que coûtent les effets (néons pulsés, flammes en jet, traînée en éclairs, fumée arc-en-ciel), au profil téléphone (844 × 390 @2, processeur ×4), sur chaque
// niveau de qualité (`?quality=1|2|3`), la voiture roulant (`?demo`, les particules allumées : pas de `fx=off`) ; puis le Salon avec ses cinq robots, au niveau le plus bas. Images par seconde, temps d'envoi d'une image,
// appels de rendu et triangles.
//   MESURE=1 PERF_OUT=scratch/mesure-tcg11d.json npx playwright test mesure-tcg11d --project=chromium
// Rendu logiciel : les images par seconde ne disent rien d'un téléphone ; l'écart avec « sans effet » est ce qui compte.
test.skip(!process.env.MESURE, "outil de mesure : MESURE=1");
test.skip(({ browserName }) => browserName !== "chromium", "CDP : Chromium seulement");
test.setTimeout(900_000);

const BASE = process.env.PERF_BASE ?? "http://localhost:4173";
const TOUTES = CATEGORIES_PIECES.flatMap((c) => PIECES[c].filter((id) => !estDeDepart(c, id)).map((id) => clePiece(c, id)));
const EFFETS = { neon: "arc", neonMode: "pulse", flammes: "arc", flammeStyle: "jet", trainee: "eclairs", fumee: "arc", arrivee: "feu" };
const CAS: Record<string, Record<string, unknown>> = {
  "sans effet": {},
  "tous les effets": EFFETS,
};

test("effets : images par seconde et triangles par niveau de qualité", async ({ browser }) => {
  const out: Record<string, number> = {};
  const passes = Number(process.env.PASSES ?? 2);
  for (const niveau of (process.env.NIVEAUX ?? "0,2").split(",").map(Number)) {
    for (let passe = 0; passe < passes; passe++)
      for (const [nom, pieces] of Object.entries(CAS)) {
        const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await page.addInitScript(([v]) => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem("cdj:track:garage", v); }, [JSON.stringify({ id: "gt", couleur: 0, motif: "course", teinteMotif: 0, debloquees: ["gt"], pieces, piecesGagnees: TOUTES })] as const);
        await page.goto(`${BASE}/?debug&fps=0&seed=2026-10-08&quality=${niveau}&ghost=off&shake=0&home=0&api=demo&demo`);
        await page.waitForFunction(() => window.__cdj?.phase);
        await page.evaluate(() => window.__cdj.manual(false));
        await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 90_000 });
        await page.waitForTimeout(3000);
        const lire = () => page.evaluate(() => ({ ms: window.__cdj.render.renderMs, n: window.__cdj.render.renderFrames, t: performance.now(), calls: window.__cdj.render.calls, triangles: window.__cdj.render.triangles, id: window.__cdj.voiture.affichee?.id, charge: window.__cdj.voiture.piecesChargees }));
        const a = await lire();
        await page.waitForTimeout(8000);
        const b = await lire();
        const ips = ((b.n - a.n) * 1000) / (b.t - a.t);
        const envoi = (b.ms - a.ms) / Math.max(1, b.n - a.n);
        const cle = `Q${niveau} ${nom}${passes > 1 ? ` #${passe + 1}` : ""}`;
        Object.assign(out, { [`${cle} images/s`]: Math.round(ips * 10) / 10, [`${cle} envoi ms`]: Math.round(envoi * 100) / 100, [`${cle} appels`]: b.calls, [`${cle} triangles`]: b.triangles });
        console.info(`${cle} : ${ips.toFixed(1)} images/s, envoi ${envoi.toFixed(2)} ms, ${b.calls} appels, ${b.triangles} triangles, voiture ${b.id}, pièces chargées ${b.charge}`);
        await context.close();
      }
  }
  if (process.env.PERF_OUT) writeFileSync(process.env.PERF_OUT, JSON.stringify(out, null, 1));
});

/** La page au profil téléphone, avec une voiture et des pièces. */
async function telephone(browser: Browser, pieces: Record<string, unknown>) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(([v]) => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem("cdj:name", "Testeur"); localStorage.setItem("cdj:track:garage", v); }, [JSON.stringify({ id: "gt", couleur: 0, motif: "course", teinteMotif: 0, debloquees: ["gt"], pieces, piecesGagnees: TOUTES })] as const);
  return { context, page };
}
/** Note la durée de chaque image affichée, avec la phase. */
const noterLesImages = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __images: [number, string][] };
    w.__images = [];
    let avant = 0;
    const suivre = (t: number) => {
      if (avant) w.__images.push([t - avant, window.__cdj.phase]);
      avant = t;
      requestAnimationFrame(suivre);
    };
    requestAnimationFrame(suivre);
  });
const lireLesImages = (page: Page) => page.evaluate(() => (window as unknown as { __images: [number, string][] }).__images);
const mediane = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

test("Salon avec ses robots, au niveau le plus bas : images par seconde", async ({ browser }) => {
  const debut = Math.floor(1791549980000 / 600_000) * 600_000;
  for (let passe = 0; passe < Number(process.env.PASSES ?? 2); passe++)
    for (const [nom, pieces] of Object.entries(CAS)) {
      const t = await telephone(browser, pieces);
      await t.page.goto(`${BASE}/?mode=salon&api=demo&robots&debug&salonMinutes=10&salonAt=${debut + 30_000}&fps=0&quality=${process.env.NIVEAU_SALON ?? 0}&shake=0`);
      await t.page.waitForFunction(() => (window.__cdj?.salon?.board?.rows.filter((r) => r.robot).length ?? 0) >= 5, undefined, { timeout: 200_000, polling: 500 });
      for (let i = 0; i < 40 && (await t.page.evaluate(() => window.__cdj.salon!.ghosts?.count ?? 0)) < 5; i++) {
        if ((await t.page.evaluate(() => window.__cdj.phase)) === "racing") await t.page.keyboard.press("Enter");
        await t.page.waitForTimeout(1500);
      }
      await t.page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 90_000 });
      await noterLesImages(t.page);
      await t.page.waitForTimeout(8000);
      const images = (await lireLesImages(t.page)).map(([d]) => d);
      const robots = await t.page.evaluate(() => window.__cdj.salon!.ghosts?.count ?? 0);
      const pieces_ = await t.page.evaluate(() => window.__cdj.voiture.piecesChargees);
      console.info(`Salon Q0 ${nom} #${passe + 1} : ${((images.length * 1000) / images.reduce((a, b) => a + b, 0)).toFixed(1)} images/s, ${robots} robots, pièces chargées ${pieces_}`);
      await t.context.close();
    }
});
