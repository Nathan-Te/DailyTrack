// Captures du vrai jeu pour les maquettes de Daily Track (lot TCG0) — un outil, pas un test, hors de la CI ; il ne modifie aucun fichier du jeu.
// Usage (les images sont déjà dans le dépôt ; à relancer seulement pour les refaire) : `npm run build`, puis `(cd apps/web && npx vite preview --port 4173)`, puis
//   node docs/crazygames/track/maquettes/outil/captures.mjs [--seul course|themes|garage|arrivee|voitures]
// La démo (`?demo`) roule en vue capot : l'outil repasse en vue proche (`__cdj.cycleCamera`). `?theme=` force un circuit d'essai : il coupe l'accueil
// et la rediffusion de la démo ; le Garage s'ouvre donc sans thème forcé, sans serveur, sur le choix gardé dans le navigateur (la GT).
// Il n'emploie que des paramètres d'adresse qui existent (hors production) : `debug`, `home`, `fx`, `shake`, `api=demo`, `theme`, `today`,
// `voiture`, `couleur`, `motif`, `quality`, `demo` ; l'interface est cachée par une feuille injectée dans la page (seule la toile 3D reste).
// Les images vont dans `docs/crazygames/track/maquettes/captures/` (JPEG), et la maquette les embarque (`outil/assembler.mjs`).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = join(import.meta.dirname, "../captures");
mkdirSync(OUT, { recursive: true });
const seul = process.argv.includes("--seul") ? process.argv[process.argv.indexOf("--seul") + 1] : null;
const VOITURE = "voiture=gt&couleur=0&motif=course"; // la GT (Moray), livrée orange de Track à double bande
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const LARGE = { width: 1600, height: 800 };

const navigateur = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const ecrire = async (page, nom) => {
  writeFileSync(join(OUT, nom), await page.screenshot({ type: "jpeg", quality: 80 }));
  console.log("écrit", nom);
};
const images = (page, n = 3) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

async function ouvrir(url, taille = LARGE) {
  const page = await navigateur.newPage({ viewport: taille, locale: "en-US" });
  page.on("pageerror", (e) => console.warn("  erreur de page :", e.message));
  await page.goto(`${BASE}${url}`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.waitForFunction(() => window.__cdj.voiture?.aJour ?? true, undefined, { timeout: 90_000 }).catch(() => {});
  return page;
}

/** Une course : la GT pied au plancher pendant `pas` pas de simulation (1/120 s), puis l'image figée, interface cachée. */
async function course(theme, pas, nom, braquage = []) {
  const page = await ouvrir(`/?debug&home=0&shake=0&api=demo&quality=2&theme=${theme}&today=2026-10-20&${VOITURE}`);
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate(async () => { for (let g = 0; g < 3000 && window.__cdj.phase !== "racing"; g++) await window.__cdj.advance(1); });
  await page.keyboard.down("ArrowUp");
  for (let n = 0; n < pas; n += 20) {
    const touche = braquage.find(([a, b]) => n >= a && n < b)?.[2];
    if (touche) await page.keyboard.down(touche);
    await page.evaluate((m) => window.__cdj.advance(m), 20);
    if (touche) await page.keyboard.up(touche);
  }
  await page.addStyleTag({ content: SANS_INTERFACE });
  await page.evaluate(() => window.__cdj.manual(false));
  await images(page, 4);
  await page.keyboard.up("ArrowUp");
  await page.evaluate(() => window.__cdj.manual(true));
  await images(page, 2);
  await ecrire(page, nom);
  await page.close();
}

if (!seul || seul === "course") {
  await course("stade", 700, "course-stade.jpg");
  await course("canyon", 900, "course-canyon.jpg");
  await course("banquise", 700, "course-banquise.jpg");
  await course("ville", 800, "course-ville.jpg");
}
if (!seul || seul === "themes") {
  // Une image par grand thème (les coupes de la campagne) : peu après le départ.
  for (const t of ["rallye", "campagne", "col", "nuit"]) await course(t, 420, `theme-${t}.jpg`);
}

if (!seul || seul === "garage") {
  // Le Garage : la GT sur son plateau, lumière de présentation. Le statut du Garage est simulé dans la page (toutes débloquées) : rien n'est demandé à un serveur.
  const page = await navigateur.newPage({ viewport: LARGE, locale: "en-US" });
  await page.route("**/api/garage**", (r) =>
    r.fulfill({ contentType: "application/json", body: JSON.stringify({ progres: { jours: 40, or: 12, auteur: 4 }, voitures: ["civile", "fourgon", "evolution", "rallye", "gt", "roadster", "pickup", "proto", "muscle", "monoplace"].map((id) => ({ id, debloquee: true, progres: null })) }) }),
  );
  await page.addInitScript(() => localStorage.setItem("cdj:howto", "1")); // « Comment jouer » déjà vu : rien ne couvre l'accueil
  await page.addInitScript(() => localStorage.setItem("cdj:track:garage", JSON.stringify({ id: "gt", couleur: 0, motif: "course", teinteMotif: 1, debloquees: ["civile", "fourgon", "evolution", "rallye", "gt", "roadster", "pickup", "proto", "muscle", "monoplace"] })));
  // Sans serveur (ni `api=demo`, qui impose le joueur fictif du lot 41, sans la GT) : le Garage s'ouvre sur ce que le navigateur sait (le choix gardé).
  await page.goto(`${BASE}/?debug&home=1&quality=2`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.locator("#home-garage").click({ timeout: 60_000 });
  await page.waitForTimeout(6000);
  await page.addStyleTag({ content: SANS_INTERFACE });
  await images(page, 4);
  await ecrire(page, "garage-gt.jpg");
  console.log("  voiture du Garage :", await page.evaluate(() => JSON.stringify(window.__cdj.voiture?.garage ?? null)).catch(() => "?"));
  await page.close();
}

if (!seul || seul === "arrivee") {
  // L’arrivée : la démo du pilote (`?demo`, circuit du jour de la démonstration : sa rediffusion ne vaut que pour lui) menée jusqu’à la ligne, la GT, confettis compris.
  // Premier passage : compter les pas jusqu'à la ligne ; puis rejouer et figer l'image un peu avant (le portique « FINISH » en vue).
  const url = `/?debug&demo&home=0&shake=0&api=demo&quality=2&${VOITURE}`;
  let page = await ouvrir(url);
  await page.evaluate(() => window.__cdj.manual(true));
  const total = await page.evaluate(async () => {
    let n = 0;
    while (n < 40000 && window.__cdj.phase !== "racing") { await window.__cdj.advance(1); n++; }
    while (n < 40000 && window.__cdj.phase !== "finished") { await window.__cdj.advance(1); n++; }
    return n;
  });
  console.log("  pas jusqu'à la ligne :", total);
  await page.close();
  for (const [decalage, nom] of [[-50, "arrivee-ligne.jpg"]]) {
    page = await ouvrir(url);
    await page.evaluate(() => window.__cdj.manual(true));
    await page.evaluate(async (k) => { for (let i = 0; i < k; i++) await window.__cdj.advance(1); }, total + decalage);
    console.log("  caméra :", await page.evaluate(() => JSON.stringify(window.__cdj.camera)));
    for (let i = 0; i < 3 && (await page.evaluate(() => window.__cdj.camera.name)) !== "proche"; i++) await page.evaluate(() => window.__cdj.cycleCamera());
    await page.addStyleTag({ content: SANS_INTERFACE });
    await page.evaluate(() => window.__cdj.manual(false));
    await images(page, 2);
    await page.evaluate(() => window.__cdj.manual(true));
    await ecrire(page, nom);
    await page.close();
  }
}

if (!seul || seul === "voitures") {
  // Les dix voitures du Garage, rendues par la vitrine (même plan que le jeu, palier 2), trois quarts avant, et la GT en grand pour le menu.
  const page = await navigateur.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(`${BASE}/vitrine/?planche=voiture`);
  await page.waitForFunction(() => window.__vitrine, undefined, { timeout: 180_000 });
  await page.evaluate(() => window.__vitrine.voiture());
  const cols = { civile: "civile", fourgon: "I", evolution: "A", rallye: "D", gt: "B", roadster: "G", pickup: "F", proto: "C", muscle: "E", monoplace: "H" };
  for (const [id, col] of Object.entries(cols)) {
    const url = await page.evaluate(async ([c]) => { const m = await window.__vitrine.voiture(); m.reglerTheme("theme-stade"); return m.apercu(c, 2, 215, 12, 6.6, 480, 270); }, [col]);
    writeFileSync(join(OUT, `voiture-${id}.jpg`), Buffer.from(url.split(",")[1], "base64"));
    console.log("écrit", `voiture-${id}.jpg`);
  }
  for (const [theme, nom] of [["theme-stade", "gt-hero-stade.jpg"]]) {
    const url = await page.evaluate(async ([t]) => { const m = await window.__vitrine.voiture(); m.reglerTheme(t); return m.apercu("B", 2, 220, 9, 7.2, 1600, 800); }, [theme]);
    writeFileSync(join(OUT, nom), Buffer.from(url.split(",")[1], "base64"));
    console.log("écrit", nom);
  }
  await page.close();
}
await navigateur.close();
