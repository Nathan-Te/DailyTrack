// Vignettes des circuits (Track), et de la voiture du Garage, reprises du jeu pour le « Proposé » : `node docs/plateforme/maquettes/outil-interface/vignettes.mjs` (jeux servis comme pour `captures.mjs`).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { enWebp } from "./webp.mjs";

const RACINE = join(import.meta.dirname, "../../../..");
const navigateur = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const page = await navigateur.newPage({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
await page.addInitScript(() => { for (const k of ["cdj:howto", "cdj:tutoriel", "jump:aide"]) localStorage.setItem(k, "1"); });
async function vignettes(jeu, adresse, attendre, selecteur, prefixe, n) {
  await page.goto(adresse);
  await page.waitForSelector(attendre, { state: "visible", timeout: 180_000 });
  await page.waitForTimeout(8000);
  const trouves = await page.locator(selecteur).all();
  for (const [i, e] of trouves.slice(0, n).entries()) {
    writeFileSync(join(RACINE, `docs/${jeu}/maquettes/captures/interface/${prefixe}-${i + 1}.webp`), await enWebp(navigateur, await e.screenshot({ type: "jpeg", quality: 90 }), 260));
  }
  console.log(jeu, prefixe, Math.min(n, trouves.length));
}
await vignettes("track", "http://localhost:4173/?menu&campagne&debug&shake=0&fps=0&api=demo", "#campagne-courir", "button.cp-carte canvas, button.cp-carte img", "vignette-circuit", 5);
await navigateur.close();
