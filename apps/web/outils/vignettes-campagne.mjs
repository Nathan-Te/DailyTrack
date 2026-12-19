// Lot TCG10 — l'outil des vignettes de la campagne (hors CI) : une image de chaque circuit du registre figé (`campagne-track.json`), la même pour la carte du circuit, la
// carte de sa coupe et le décor du panneau. Usage (depuis la racine) :
//   npm run campagne:vignettes -w @cdj/web                       → construit le jeu, le sert, photographie les 40 circuits, écrit `src/campagne/vignettes/<coupe>-<n>.webp`
//   npm run campagne:vignettes -w @cdj/web -- --circuits 1-1,3-3  → seulement ceux-là
//   … -- --sans-construire (le `dist` est à jour) · --port 4175 · --qualite 62 (WebP) · --largeur 768
//   … -- --theme volcan --jours 2026-12-20,2026-12-27   → lot TT1 : la vignette de circuits du jour d'un thème imposé (le Volcan ou le Port-Plage, hors rotation, pour la relecture de sa future
//   coupe), écrites dans `docs/lots/img/vignettes-<thème>/<jour>.webp` (jamais dans `src/campagne/vignettes`, qui ne garde que les circuits du registre)
// **Le même point de vue pour chaque circuit** : la page d'une course de la campagne (`?campagne=<c>-<n>&debug&ouverte`, la GT livrée « course », la qualité 2, sans secousse),
// la simulation tenue à la main (`__cdj.manual`), l'image prise au départ (le « GO » vient de passer : la voiture sur la ligne, la caméra de poursuite par défaut, le portique devant) ;
// l'interface est cachée par une feuille injectée. Aucun fichier du jeu n'est modifié ; seuls des paramètres d'adresse qui existent. L'encodage WebP se fait dans Chromium (canvas) :
// aucune dépendance de plus.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const ici = import.meta.dirname;
const RACINE_WEB = join(ici, "..");
const arg = (nom, defaut) => (process.argv.includes(nom) ? process.argv[process.argv.indexOf(nom) + 1] : defaut);
const THEME = arg("--theme", null);
const JOURS = arg("--jours", null)?.split(",");
if (THEME && !JOURS?.every((j) => /^\d{4}-\d{2}-\d{2}$/.test(j))) throw new Error("--theme demande --jours AAAA-MM-JJ,…");
const SORTIE = THEME ? join(RACINE_WEB, `../../docs/lots/img/vignettes-${THEME}`) : join(RACINE_WEB, "src/campagne/vignettes");
const PORT = Number(arg("--port", "4175"));
const QUALITE = Number(arg("--qualite", "62")) / 100;
const LARGEUR = Number(arg("--largeur", "768"));
const HAUTEUR = Math.round((LARGEUR * 9) / 16);
const CIRCUITS = arg("--circuits", null)?.split(",");
const VOITURE = "voiture=gt&couleur=0&motif=course"; // la GT (Moray), livrée orange de Track à double bande : la voiture de départ de la campagne
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;

if (!process.argv.includes("--sans-construire")) {
  const r = spawnSync("npm", ["run", "build", "-w", "@cdj/web"], { cwd: join(RACINE_WEB, "../.."), stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
const serveur = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: RACINE_WEB, stdio: "ignore", detached: true }); // son propre groupe : `npx` lance un shell qui lance Vite, tout s'arrête ensemble
const BASE = `http://localhost:${PORT}`;
for (let i = 0; ; i++) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch {
    /* pas encore */
  }
  if (i > 60) throw new Error("le serveur de l'aperçu ne répond pas");
  await new Promise((r) => setTimeout(r, 500));
}

// Les places du registre figé (lot TT1 : lues du registre, plus « 8 coupes » en dur : une coupe de plus y entrera seule).
const REGISTRE = JSON.parse(readFileSync(join(RACINE_WEB, "../../packages/sim/src/campagne-track.json"), "utf8"));
const places = REGISTRE.coupes.flatMap((coupe, c) => coupe.circuits.map((_, n) => `${c + 1}-${n + 1}`));
const voulues = THEME ? JOURS : (CIRCUITS ?? places);
mkdirSync(SORTIE, { recursive: true });

const navigateur = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const encodeur = await navigateur.newPage();
/** Une capture PNG → un WebP à la taille de la vignette (rééchantillonné par le canvas de Chromium, lissage haute qualité). */
async function enWebp(png) {
  const b64 = await encodeur.evaluate(
    async ({ png, l, h, q }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = l;
      c.height = h;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, l, h);
      return c.toDataURL("image/webp", q).split(",")[1];
    },
    { png: png.toString("base64"), l: LARGEUR, h: HAUTEUR, q: QUALITE },
  );
  return Buffer.from(b64, "base64");
}

const images = (page, n = 3) =>
  page.evaluate(
    (k) =>
      new Promise((r) => {
        let i = 0;
        const f = () => (++i >= k ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );

let total = 0;
try {
  for (const place of voulues) {
    const page = await navigateur.newPage({ viewport: { width: 1280, height: 720 }, locale: "en-US" });
    page.on("pageerror", (e) => console.warn(`  ${place} : erreur de page : ${e.message}`));
    await page.addInitScript(() => {
      localStorage.setItem("cdj:howto", "1");
      localStorage.setItem("cdj:tutoriel", "1");
      localStorage.setItem("cdj:settings", JSON.stringify({ fantomesMedailles: false, tutoriel: true, version: 1 })); // pas de fantômes ni d'étiquettes sur la ligne
    });
    if (THEME) {
      // Un circuit du jour au thème imposé (démonstration, sans accueil) : même point de vue que ceux de la campagne.
      await page.goto(`${BASE}/?seed=${place}&today=${place}&theme=${THEME}&api=demo&home=0&debug&shake=0&quality=2&${VOITURE}`);
      await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
    } else {
      await page.goto(`${BASE}/?campagne=${place}&debug&ouverte&shake=0&quality=2&${VOITURE}`);
      await page.waitForFunction(() => window.__cdj?.campagne?.place, undefined, { timeout: 180_000 });
    }
    await page.evaluate(() => window.__cdj.manual(true));
    // Le décompte passe, le départ est donné : on s'arrête au premier pas de course.
    await page.evaluate(async () => {
      for (let g = 0; g < 4000 && window.__cdj.phase !== "racing"; g++) await window.__cdj.advance(1);
    });
    await page.evaluate(() => window.__cdj.cycleCamera()); // « loin » : la voiture plus haut dans l'image, les cartes du panneau la laissent libre
    await page.evaluate(async () => {
      for (let g = 0; g < 120; g++) await window.__cdj.advance(1); // la caméra se pose (retard de position et de lacet)
    });
    await page.addStyleTag({ content: SANS_INTERFACE });
    await images(page, 5);
    const png = await page.screenshot({ type: "png" });
    const webp = await enWebp(png);
    writeFileSync(join(SORTIE, `${place}.webp`), webp);
    total += webp.length;
    console.log(`${place}.webp  ${(webp.length / 1024).toFixed(1)} Ko`);
    await page.close();
  }
} finally {
  await navigateur.close();
  try {
    process.kill(-serveur.pid, "SIGTERM");
  } catch {
    serveur.kill();
  }
}

const tous = readdirSync(SORTIE).filter((f) => f.endsWith(".webp"));
const poids = tous.reduce((s, f) => s + statSync(join(SORTIE, f)).size, 0);
console.log(`${voulues.length} vignette(s) écrites (${(total / 1024).toFixed(0)} Ko) ; le dossier en compte ${tous.length} : ${(poids / 1024).toFixed(0)} Ko (${(poids / 1048576).toFixed(2)} Mo)`);
