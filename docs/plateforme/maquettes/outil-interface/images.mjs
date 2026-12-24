// Lot MQ3 — les six images du README, prises sur les maquettes assemblées : `node docs/plateforme/maquettes/outil-interface/images.mjs`.
// Chaque image met deux vues côte à côte (aujourd'hui / proposé, ou claire / nuit).
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const RACINE = resolve(fileURLToPath(import.meta.url), "../../../../..");
const DOSSIER = resolve(RACINE, "docs/plateforme/lots/lot-MQ3");
mkdirSync(DOSSIER, { recursive: true });
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1600, height: 1200 } });
const IMAGES = [
  ["1-track-menu", "track", "ecran=1&vue=pc", "cote"],
  ["2-track-course", "track", "ecran=3&vue=tel", "cote"],
  ["3-track-arrivee", "track", "ecran=4&vue=tel", "cote"],
  ["4-jump-menu", "jump", "ecran=1&vue=pc", "cote"],
  ["5-jump-arrivee", "jump", "ecran=4&vue=tel", "cote"],
  ["6-jump-ambiances", "jump", "ecran=4&vue=tel&o.quoi=jour&amb=deux", "propose"],
];
for (const [nom, jeu, q, mode] of IMAGES) {
  await page.goto(`file://${RACINE}/docs/${jeu}/maquettes/interface-moderne.html?capture&${q}&mode=${mode}&langue=fr`);
  await page.evaluate(async () => { await document.fonts.ready; for (const e of document.querySelectorAll(".arrive,.med.grand")) e.style.animation = "none"; });
  await page.waitForTimeout(600);
  const vues = [];
  for (const b of await page.locator(".boite").all()) vues.push((await b.screenshot()).toString("base64"));
  const url = await page.evaluate(async (liste) => {
    const images = await Promise.all(liste.map(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); return i; }));
    const l = 760, marge = 10, h = Math.round((images[0].height * l) / images[0].width);
    const c = new OffscreenCanvas(images.length * l + (images.length - 1) * marge, h), x = c.getContext("2d");
    x.fillStyle = "#ff3d81";
    x.fillRect(0, 0, c.width, c.height);
    images.forEach((i, k) => x.drawImage(i, k * (l + marge), 0, l, h));
    const octets = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.82 })).arrayBuffer());
    let s = "";
    for (const o of octets) s += String.fromCharCode(o);
    return btoa(s);
  }, vues);
  writeFileSync(resolve(DOSSIER, `${nom}.jpg`), Buffer.from(url, "base64"));
  console.log("écrit", nom);
}
await navigateur.close();
