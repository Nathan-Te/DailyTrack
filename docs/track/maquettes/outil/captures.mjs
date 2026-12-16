// Captures du vrai jeu pour la maquette « La campagne dans le menu » (lot MQ1) — un outil, pas un test, hors de la CI ; il ne modifie aucun fichier du jeu.
// Usage (les images sont déjà dans le dépôt ; à relancer seulement pour les refaire) : `npm run build -w @cdj/web`, puis `(cd apps/web && npx vite preview --port 4173)`, puis
//   node docs/track/maquettes/outil/captures.mjs [--seul menu|large|campagne|themes] [--themes canyon,col]
// Même méthode que l'outil du lot TCG0 (`docs/crazygames/track/maquettes/outil/captures.mjs`) : seuls des paramètres d'adresse qui existent (hors production) —
// `menu`, `home`, `debug`, `shake`, `quality`, `api=demo`, `theme`, `today`, `voiture`, `couleur`, `motif`, `campagne`, `ouverte` — et une feuille injectée qui cache l'interface.
// Les images vont dans `docs/track/maquettes/captures/` (JPEG) ; `outil/assembler.mjs` les embarque dans la maquette.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = join(import.meta.dirname, "../captures");
mkdirSync(OUT, { recursive: true });
const seul = process.argv.includes("--seul") ? process.argv[process.argv.indexOf("--seul") + 1] : null;
const VOITURE = "voiture=gt&couleur=0&motif=course"; // la GT (Moray), livrée orange de Track à double bande
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const LARGE = { width: 1600, height: 900 };

const navigateur = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const ecrire = async (page, nom) => {
  writeFileSync(join(OUT, nom), await page.screenshot({ type: "jpeg", quality: 80 }));
  console.log("écrit", nom);
};
const images = (page, n = 3) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

async function nouvellePage(taille = LARGE) {
  const page = await navigateur.newPage({ viewport: taille, locale: "en-US" });
  page.on("pageerror", (e) => console.warn("  erreur de page :", e.message));
  await page.addInitScript(() => { localStorage.setItem("cdj:howto", "1"); localStorage.setItem("cdj:tutoriel", "1"); });
  return page;
}

if (!seul || seul === "menu") {
  // Le menu principal (lot TCG5, décor fixe du lot TCG9) : la GT posée sur la route, au soleil. Une image avec l'interface (l'état d'aujourd'hui), une sans (le fond de la maquette).
  for (const [taille, suffixe] of [[LARGE, "ordinateur"], [{ width: 844, height: 390 }, "telephone"]]) {
    const page = await nouvellePage(taille);
    await page.goto(`${BASE}/?menu&home=1&debug&shake=0&quality=2&${VOITURE}`);
    await page.waitForFunction(() => window.__cdj?.ui?.home === true, undefined, { timeout: 180_000 });
    await page.waitForTimeout(5000);
    await images(page, 4);
    await ecrire(page, `menu-aujourdhui-${suffixe}.jpg`);
    await page.addStyleTag({ content: SANS_INTERFACE });
    await images(page, 4);
    await ecrire(page, `menu-gt-${suffixe}.jpg`);
    await page.close();
  }
}

if (!seul || seul === "large") {
  // Le décor du menu en très large (même hauteur, deux fois la largeur) : la maquette le fait glisser pour mimer la caméra qui va vers la GT, sans bord vide.
  for (const [taille, suffixe] of [[{ width: 2880, height: 900 }, "ordinateur"], [{ width: 1688, height: 390 }, "telephone"]]) {
    const page = await nouvellePage(taille);
    await page.goto(`${BASE}/?menu&home=1&debug&shake=0&quality=2&${VOITURE}`);
    await page.waitForFunction(() => window.__cdj?.ui?.home === true, undefined, { timeout: 180_000 });
    await page.waitForTimeout(5000);
    await page.addStyleTag({ content: SANS_INTERFACE });
    await images(page, 4);
    await ecrire(page, `menu-large-${suffixe}.jpg`);
    await page.close();
  }
}

if (!seul || seul === "campagne") {
  // L'écran de la campagne d'aujourd'hui (lot TCG4, `?campagne`) : ce que la maquette remplace.
  const page = await nouvellePage();
  await page.goto(`${BASE}/?menu&campagne&debug&shake=0&quality=2&${VOITURE}`);
  await page.waitForSelector("#campagne", { state: "visible", timeout: 180_000 });
  await page.waitForTimeout(4000);
  await ecrire(page, "campagne-aujourdhui.jpg");
  await page.close();
}

/** Une course : la GT pied au plancher pendant `pas` pas de simulation (1/120 s), puis l'image figée, interface cachée. */
async function course(theme, pas, nom) {
  const page = await nouvellePage();
  await page.goto(`${BASE}/?debug&home=0&shake=0&api=demo&quality=2&theme=${theme}&today=2026-12-10&${VOITURE}`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate(async () => { for (let g = 0; g < 3000 && window.__cdj.phase !== "racing"; g++) await window.__cdj.advance(1); });
  await page.keyboard.down("ArrowUp");
  for (let n = 0; n < pas; n += 20) await page.evaluate((m) => window.__cdj.advance(m), 20);
  await page.addStyleTag({ content: SANS_INTERFACE });
  await page.evaluate(() => window.__cdj.manual(false));
  await images(page, 4);
  await page.keyboard.up("ArrowUp");
  await page.evaluate(() => window.__cdj.manual(true));
  await images(page, 2);
  await ecrire(page, nom);
  await page.close();
}

if (!seul || seul === "themes") {
  // Deux thèmes clairs (fonds des coupes 1 et 3), plus les six autres coupes en vignettes (un peu après le départ).
  // Le canyon commence par une boucle : l'image est prise plus tôt.
  const PAS = { canyon: 100 };
  const themes = process.argv.includes("--themes") ? process.argv[process.argv.indexOf("--themes") + 1].split(",") : ["campagne", "stade", "rallye", "nuit", "ville", "banquise", "canyon", "col"];
  for (const t of themes) await course(t, PAS[t] ?? 420, `theme-${t}.jpg`);
}
await navigateur.close();
