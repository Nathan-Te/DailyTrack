// Captures du README du lot MQ2 : `node docs/track/maquettes/outil/captures-personnalisation.mjs`.
// Ouvre les deux maquettes (mode `?capture` : un écran, sans la barre ni les notes) et écrit trois JPEG dans chaque dossier `images/`.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ICI = import.meta.dirname;
const JUMP = join(ICI, "../../../jump/maquettes"), TRACK = join(ICI, "..");
// [maquette, dossier, paramètres, nom]
const LISTE = [
  [join(JUMP, "look.html"), join(JUMP, "images"), "ecran=3&vue=pc&langue=en", "mq2-a-look-ordinateur.jpg"],
  [join(JUMP, "look.html"), join(JUMP, "images"), "ecran=4&vue=tel&langue=fr", "mq2-a-deblocage-telephone-fr.jpg"],
  [join(JUMP, "look.html"), join(JUMP, "images"), "ecran=5&vue=pc&langue=en", "mq2-a-en-course-ordinateur.jpg"],
  [join(TRACK, "personnalisation.html"), join(TRACK, "images"), "ecran=2&vue=pc&langue=en", "mq2-b-garage-ordinateur.jpg"],
  [join(TRACK, "personnalisation.html"), join(TRACK, "images"), "ecran=3&vue=tel&langue=fr&etat=plusieurs", "mq2-b-arrivee-telephone-fr.jpg"],
  [join(TRACK, "personnalisation.html"), join(TRACK, "images"), "ecran=4&vue=pc&langue=en&etat=ville", "mq2-b-course-ordinateur.jpg"],
];
const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
for (const [fichier, dossier, q, nom] of LISTE) {
  mkdirSync(dossier, { recursive: true });
  await page.goto(`${pathToFileURL(fichier).href}?capture&${q}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.locator(".boite").first().screenshot({ path: join(dossier, nom), type: "jpeg", quality: 82 });
  console.log("écrit", nom);
}
await nav.close();
