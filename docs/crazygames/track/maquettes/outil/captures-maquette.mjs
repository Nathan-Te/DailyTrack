// Captures de la maquette (README du lot TCG0) : `node docs/crazygames/track/maquettes/outil/captures-maquette.mjs [--toutes]`.
// Ouvre `daily-track-parcours.html` (mode `?capture` : un écran, sans la barre ni les notes, à sa taille réelle) et écrit des JPEG dans `../images/` (téléphone à l'échelle 2, ordinateur à l'échelle 1).
// Par défaut : les 5 captures du README ; `--toutes` : les 8 écrans × 2 appareils × 2 langues dans le dossier de travail (`OUT=…`).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ICI = import.meta.dirname;
const PAGE = pathToFileURL(join(ICI, "../daily-track-parcours.html")).href;
const toutes = process.argv.includes("--toutes");
const OUT = process.env.OUT ?? join(ICI, "../images");
mkdirSync(OUT, { recursive: true });
// [écran, appareil, langue, délai (ms, après le chargement : les animations), nom]
const README = [
  [1, "tel", "en", 900, "1-tutoriel-telephone.jpg"],
  [2, "pc", "en", 600, "2-menu-ordinateur.jpg"],
  [4, "pc", "en", 5700, "4-course-depassement-ordinateur.jpg"],
  [5, "tel", "en", 3600, "5-arrivee-telephone.jpg"],
  [8, "pc", "fr", 600, "8-garage-ordinateur-fr.jpg"],
];
const liste = toutes ? [1, 2, 3, 4, 5, 6, 7, 8].flatMap((e) => ["pc", "tel"].flatMap((a) => ["en", "fr"].map((l) => [e, a, l, e === 5 ? 3600 : e === 4 ? 3400 : 900, `${e}-${a}-${l}.jpg`]))) : README;
const navigateur = await chromium.launch();
const pages = { pc: await navigateur.newPage({ viewport: { width: 1500, height: 1000 } }), tel: await navigateur.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: toutes ? 1 : 2 }) };
for (const [e, a, l, delai, nom] of liste) {
  const page = pages[a];
  await page.goto(`${PAGE}?capture&ecran=${e}&vue=${a}&langue=${l}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(delai);
  await page.locator(".boite").first().screenshot({ path: join(OUT, nom), type: "jpeg", quality: 82 });
  console.log("écrit", nom);
}
await navigateur.close();
