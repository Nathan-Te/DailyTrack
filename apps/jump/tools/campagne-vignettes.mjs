// Lot JCG6 — `npm run campagne:vignettes -w @cdj/jump` : une capture du départ de **chacun des 48 niveaux de la campagne**, jouée dans le vrai jeu (Chromium de Playwright, la construction
// hors production de `apps/jump`), écrite dans `apps/jump/src/campagne/vignettes/<monde>-<niveau>.jpg`. Ces images sont **figées dans le dépôt** et chargées à la demande par le menu de la campagne
// (`course-campagneMenu`) : aucune capture au chargement du jeu. Hors CI : on la relance quand l'apparence d'un thème change, jamais pour un autre motif.
//   --sans-build   ne reconstruit pas `apps/jump/dist` (déjà construit hors production) · --seulement=2-4,5-8   quelques places · --largeur=480 --qualite=60
// Lot JC2 : les mondes sont ceux du registre (un 6ᵉ monde sera capturé sans toucher à l'outil). Pour la relecture, avant qu'il existe :
//   --morceaux=desert-gue,tornade   capture des morceaux d'essai (`?module=…`) au lieu des niveaux, dans `--sortie=<dossier>` (sinon un dossier temporaire, affiché)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const JUMP = resolve(ICI, "..");
const DEPOT = resolve(JUMP, "../..");
const VIGNETTES = join(JUMP, "src/campagne/vignettes");
const arg = (nom, defaut) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split("=")[1] ?? defaut;
const largeur = Number(arg("largeur", "480"));
const hauteur = Math.round((largeur * 9) / 16);
const qualite = Number(arg("qualite", "60"));
const seulement = arg("seulement", "")
  .split(",")
  .filter(Boolean);
const morceaux = arg("morceaux", "")
  .split(",")
  .filter(Boolean);
const SORTIE = morceaux.length ? resolve(arg("sortie", "") || mkdtempSync(join(tmpdir(), "vignettes-"))) : VIGNETTES;
const inconnus = morceaux.filter((id) => !existsSync(join(DEPOT, "packages/jump-sim/modules", `${id}.txt`)));
if (inconnus.length) throw new Error(`morceau(x) inconnu(s) : ${inconnus.join(", ")} (les identifiants sont les noms des fichiers de packages/jump-sim/modules)`);
const mondes = JSON.parse(readFileSync(join(DEPOT, "packages/jump-sim/src/campagne-jump.json"), "utf8")).mondes.length;
const places = morceaux.length ? morceaux : Array.from({ length: mondes }, (_, m) => Array.from({ length: 8 }, (_, n) => `${m + 1}-${n + 1}`)).flat();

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
  for (const place of places) {
    if (seulement.length && !seulement.includes(place)) continue;
    const page = await contexte.newPage();
    // Sans `fx=off` : il allège aussi les décors (lots DA5 et DA6). Les particules et le tremblement ne se voient pas sur un départ immobile (mouvement réduit).
    await page.goto(`${origine}?${morceaux.length ? `module=${place}&accueil=0` : `campagne=${place}`}`, { waitUntil: "load" });
    // Sans `?debug` (ses cadres de sections se dessineraient dans l'image) : le titre du niveau est posé quand le jeu est prêt ; un morceau d'essai n'en a pas.
    await page.waitForSelector(morceaux.length ? "canvas" : "#campagne-titre", { state: "attached", timeout: 60_000 });
    // Les décors se construisent une étape par image après le départ : on leur laisse le temps de prendre leur place.
    await page.waitForTimeout(morceaux.length ? 5000 : 3500);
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
} finally {
  await navigateur.close();
  await serveur.close();
}
console.log(`vignettes : ${(total / 1024).toFixed(0)} Ko au total, dans ${SORTIE.replace(DEPOT + "/", "")}`);
