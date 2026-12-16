// Captures de la maquette (README du lot MQ1) : `node docs/track/maquettes/outil/captures-maquette.mjs [--toutes]`.
// Ouvre `campagne-dans-le-menu.html` (mode `?capture` : un écran, sans la barre ni les notes, à sa taille réelle) et écrit des JPEG dans `../images/`.
// Par défaut : les captures du README ; `--toutes` : tous les écrans × 2 appareils × 2 langues (et les 4 états) dans le dossier `OUT=…`.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ICI = import.meta.dirname;
const PAGE = pathToFileURL(join(ICI, "../campagne-dans-le-menu.html")).href;
const toutes = process.argv.includes("--toutes");
const OUT = process.env.OUT ?? join(ICI, "../images");
mkdirSync(OUT, { recursive: true });
// [écran, appareil, langue, autres paramètres, nom]
const README = [
  [2, "pc", "en", "", "a-grille-ordinateur.jpg"],
  [3, "tel", "en", "", "b-cartes-telephone.jpg"],
  [4, "pc", "fr", "", "c-panneau-ordinateur-fr.jpg"],
];
const liste = toutes
  ? [1, 2, 3, 4, 5].flatMap((e) => ["pc", "tel"].flatMap((a) => ["en", "fr"].flatMap((l) => (e === 5 ? ["ferme", "cours", "coupe", "fin"] : e === 1 ? ["menu", "campagne"] : [""]).map((x) => [e, a, l, x ? (e === 5 ? `&etat=${x}` : `&v=${x}`) : "", `${e}-${a}-${l}${x ? `-${x}` : ""}.jpg`]))))
  : README;
const navigateur = await chromium.launch();
const pages = { pc: await navigateur.newPage({ viewport: { width: 1500, height: 1000 } }), tel: await navigateur.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: toutes ? 1 : 2 }) };
for (const [e, a, l, autres, nom] of liste) {
  const page = pages[a];
  await page.goto(`${PAGE}?capture&ecran=${e}&vue=${a}&langue=${l}${autres}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1400);
  await page.locator(".boite").first().screenshot({ path: join(OUT, nom), type: "jpeg", quality: 82 });
  console.log("écrit", nom);
}
await navigateur.close();
