// Captures du vrai jeu pour la maquette « Le menu et la campagne de Daily Jump » (lot MQ1) — un outil, pas un test, hors de la CI ; il ne modifie aucun fichier du jeu.
// Usage (les images sont déjà dans le dépôt ; à relancer seulement pour les refaire) : `npm run build -w @cdj/jump`, puis `(cd apps/jump && npx vite preview --port 4174)`, puis
//   node docs/jump/maquettes/outil/captures.mjs [--seul accueil|niveaux] [--themes foret,neon]
// Seuls des paramètres d'adresse qui existent (hors production) : `seed`, `theme`, `accueil`, `debug`, `pieces=off`, `fx=off`, `ghost=off` ; le monde est avancé pas à pas
// (`__jump.manual`, `autoplay` : la preuve de l'auteur, `advance`), et une feuille injectée cache l'interface (seule la toile reste).
// Les images vont dans `docs/jump/maquettes/captures/` (JPEG) ; `outil/assembler.mjs` les embarque dans la maquette.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = join(import.meta.dirname, "../captures");
mkdirSync(OUT, { recursive: true });
const arg = (n) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : null);
const seul = arg("seul");
const JOUR = "2026-12-09"; // un jour passé, figé
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const LARGE = { width: 1600, height: 900 };

const navigateur = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const ecrire = async (page, nom) => {
  writeFileSync(join(OUT, nom), await page.screenshot({ type: "jpeg", quality: 82 }));
  console.log("écrit", nom);
};
const images = (page, n = 3) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

async function ouvrir(url, taille = LARGE) {
  const page = await navigateur.newPage({ viewport: taille, locale: "en-US" });
  page.on("pageerror", (e) => console.warn("  erreur de page :", e.message));
  await page.addInitScript(() => localStorage.setItem("jump:aide", "1"));
  await page.goto(`${BASE}${url}`);
  await page.waitForFunction(() => ["ready", "playing"].includes(window.__jump?.phase ?? ""), undefined, { timeout: 180_000 });
  return page;
}

if (!seul || seul === "accueil") {
  // L'accueil d'aujourd'hui (lot I5) : ce que le menu remplacerait sur CrazyGames.
  const page = await navigateur.newPage({ viewport: LARGE, locale: "en-US" });
  await page.addInitScript(() => localStorage.setItem("jump:aide", "1"));
  await page.goto(`${BASE}/`); // le niveau du jour, sans « debug » : l’accueil, sans surimpression
  await page.waitForTimeout(12000);
  await page.waitForTimeout(4000);
  await ecrire(page, "accueil-aujourdhui.jpg");
  await page.close();
}

if (!seul || seul === "niveaux") {
  // Le niveau du jour dans trois thèmes (forcés : un essai, jamais classé), le personnage en course : la preuve de l'auteur jouée jusqu'à une part du niveau.
  const themes = arg("themes")?.split(",") ?? ["foret", "usine", "glace", "nuit", "neon"];
  const PART = { foret: 0.42, usine: 0.3, glace: 0.55, nuit: 0.36, neon: 0.48 };
  for (const theme of themes) {
    const page = await ouvrir(`/?seed=${JOUR}&theme=${theme}&accueil=0&debug&pieces=off&ghost=off`);
    await page.evaluate((part) => {
      const j = window.__jump;
      j.manual(true);
      j.restart();
      const n = j.autoplay();
      j.advance(Math.round(n * part));
    }, PART[theme] ?? 0.4);
    await page.addStyleTag({ content: SANS_INTERFACE });
    await images(page, 4);
    await ecrire(page, `niveau-${theme}.jpg`);
    await page.close();
  }
}
await navigateur.close();
