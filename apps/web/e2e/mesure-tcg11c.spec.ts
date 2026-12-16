import { writeFileSync } from "node:fs";
import { CATEGORIES_PIECES, PIECES, clePiece, estDeDepart } from "@cdj/sim";
import { test } from "@playwright/test";

// Mesure du lot TCG11c (outil, pas un test) : ce que coûte la personnalisation franche, au profil téléphone (844 × 390 @2, processeur ×4), sur chaque niveau de qualité (`?quality=1|2|3`), la voiture
// roulant (`?demo`) : voiture d'origine, puis tout à la fois (finition, deux tons, grande livrée, numéro, autocollants, kit, jantes) avec les livrées les plus chères à calculer. Images par seconde,
// temps d'envoi d'une image, appels de rendu et triangles. Au Salon, ta voiture n'a pas de pièces (`pieces()` rend `null`) : rien à mesurer de plus.
//   MESURE=1 PERF_OUT=scratch/mesure-tcg11c.json npx playwright test mesure-tcg11c --project=chromium
// Rendu logiciel : les images par seconde ne disent rien d'un téléphone ; l'écart avec « sans pièce » est ce qui compte.
test.skip(!process.env.MESURE, "outil de mesure : MESURE=1");
test.skip(({ browserName }) => browserName !== "chromium", "CDP : Chromium seulement");
test.setTimeout(900_000);

const BASE = process.env.PERF_BASE ?? "http://localhost:4173";
const TOUTES = CATEGORIES_PIECES.flatMap((c) => PIECES[c].filter((id) => !estDeDepart(c, id)).map((id) => clePiece(c, id)));
const TOUT = { peinture: "cobalt", finition: "metal", deuxTons: "toit", numero: 72, numeroZone: "portieres", numeroTaille: "grand", stickerC: "crane", stickerT: "couronne", autocollantTaille: "grand", aileron: "haut", lame: "lame", jupes: "jupes", capot: "prises", echappement: "quad", roue: "nervures", janteFini: "chrome" };
const CAS: Record<string, Record<string, unknown>> = {
  "sans pièce": {},
  "tout + éclaboussures": { ...TOUT, livree: "eclaboussures" },
  "tout + camouflage": { ...TOUT, livree: "camouflage" },
};

test("personnalisation : images par seconde et triangles par niveau de qualité", async ({ browser }) => {
  const out: Record<string, number> = {};
  const passes = Number(process.env.PASSES ?? 2);
  for (const niveau of (process.env.NIVEAUX ?? "1,3").split(",").map(Number)) {
    for (let passe = 0; passe < passes; passe++)
      for (const [nom, pieces] of Object.entries(CAS)) {
        const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await page.addInitScript(([v]) => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem("cdj:track:garage", v); }, [JSON.stringify({ id: "gt", couleur: 0, motif: "course", teinteMotif: 0, debloquees: ["gt"], pieces, piecesGagnees: TOUTES })] as const);
        await page.goto(`${BASE}/?debug&fps=0&seed=2026-10-08&quality=${niveau}&ghost=off&fx=off&shake=0&home=0&api=demo&demo`);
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
