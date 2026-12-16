// Lot JCG6 — `npm run campagne:vignettes -w @cdj/jump` : une capture du départ de **chacun des 40 niveaux de la campagne**, jouée dans le vrai jeu (Chromium de Playwright, la construction
// hors production de `apps/jump`), écrite dans `apps/jump/src/campagne/vignettes/<monde>-<niveau>.jpg`. Ces images sont **figées dans le dépôt** et chargées à la demande par le menu de la campagne
// (`course-campagneMenu`) : aucune capture au chargement du jeu. Hors CI : on la relance quand l'apparence d'un thème change, jamais pour un autre motif.
//   --sans-build   ne reconstruit pas `apps/jump/dist` (déjà construit hors production) · --seulement=2-4,5-8   quelques places · --largeur=480 --qualite=60
import { spawnSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const JUMP = resolve(ICI, "..");
const DEPOT = resolve(JUMP, "../..");
const SORTIE = join(JUMP, "src/campagne/vignettes");
const arg = (nom, defaut) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split("=")[1] ?? defaut;
const largeur = Number(arg("largeur", "480"));
const hauteur = Math.round((largeur * 9) / 16);
const qualite = Number(arg("qualite", "60"));
const seulement = arg("seulement", "")
  .split(",")
  .filter(Boolean);

if (!process.argv.includes("--sans-build")) {
  const r = spawnSync("npm", ["run", "build", "-w", "@cdj/jump"], { cwd: DEPOT, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, VITE_PRODUCTION: "" } });
  if (r.status !== 0) throw new Error("la construction de apps/jump a échoué");
}

const { preview } = await import("vite");
const { chromium } = await import("playwright");
const serveur = await preview({ root: JUMP, preview: { port: 4175, strictPort: false, host: "127.0.0.1" } });
const origine = serveur.resolvedUrls?.local?.[0] ?? "http://127.0.0.1:4175/";
const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
mkdirSync(SORTIE, { recursive: true });
let total = 0;
try {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, locale: "en", reducedMotion: "reduce" });
  // Sans les fantômes des médailles (leurs étiquettes se superposent au départ) : le réglage du bouton fantôme est gardé dans `jump:campagne`.
  await contexte.addInitScript(() => localStorage.setItem("jump:campagne", JSON.stringify({ v: 1, n: {}, f: false })));
  for (let monde = 1; monde <= 5; monde++) {
    for (let niveau = 1; niveau <= 8; niveau++) {
      const place = `${monde}-${niveau}`;
      if (seulement.length && !seulement.includes(place)) continue;
      const page = await contexte.newPage();
      await page.goto(`${origine}?campagne=${place}&fx=off`, { waitUntil: "load" });
      // Sans `?debug` (ses cadres de sections se dessineraient dans l'image) : le titre du niveau est posé quand le jeu est prêt.
      await page.waitForSelector("#campagne-titre", { state: "attached", timeout: 60_000 });
      await page.waitForTimeout(1200);
      // Tout ce qui n'est pas le dessin du niveau (HUD, titre, cibles, astuces) est caché : la vignette est le niveau seul.
      await page.evaluate(() => {
        const toile = document.querySelector("canvas");
        for (const el of document.body.querySelectorAll("*")) {
          if (el === toile || el.contains(toile)) continue;
          el.style.visibility = "hidden";
        }
      });
      await page.waitForTimeout(400);
      const octets = await page.screenshot({ type: "jpeg", quality: qualite });
      writeFileSync(join(SORTIE, `${place}.jpg`), octets);
      total += statSync(join(SORTIE, `${place}.jpg`)).size;
      await page.close();
      process.stdout.write(`${place} ${octets.length} o\n`);
    }
  }
} finally {
  await navigateur.close();
  await serveur.close();
}
console.log(`vignettes : ${(total / 1024).toFixed(0)} Ko au total, dans ${SORTIE.replace(DEPOT + "/", "")}`);
