// Lot TT1b (outil, pas un test de CI) : les six vues de la planche de TT1 (mêmes jours, mêmes caméras, la GT), prises sur la version construite, et la planche
// avant/après (six paires, « avant » à gauche, « après » à droite). Palier 3, qualité 2, interface cachée ; la course roule en temps réel.
//   npm run build ; (cd apps/web && npx vite preview --port 4173 &)
//   PREFIXE=avant OUT=/chemin node apps/web/e2e/captures-lot-tt1b.mjs     → <OUT>/avant-<vue>.jpg  (à faire avant de toucher au thème)
//   node apps/web/e2e/captures-lot-tt1b.mjs                               → docs/lots/img/tt1b-<vue>.jpg et la planche docs/lots/img/tt1b-planche.jpg
// Options : `BASE=http://localhost:4173`, `SEULE=saut` (une seule vue), `PLANCHE=1` (la planche seule : `AVANT=<dossier>` des vues « avant », préfixe `avant-`),
// `QUALITE=0|1|2` (le niveau de qualité du jeu, 2 par défaut), `THEME=volcan`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
const PREFIXE = process.env.PREFIXE ?? "tt1b";
const AVANT = process.env.AVANT ?? OUT;
const QUALITE = process.env.QUALITE ?? "2";
const THEME = process.env.THEME ?? "volcan";
mkdirSync(OUT, { recursive: true });
const VOITURE = "voiture=gt&couleur=0&motif=course";
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const TAILLE = { width: 1600, height: 800 };
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"];

/** Les vues de TT1 (`captures-lot-tt1.mjs`) : le jour (thème imposé), le pilote ou le pied au plancher, la caméra, et quand figer l'image. */
const VUES = [
  { nom: "scene-1", titre: "GT · orgues et cônes fumants", jour: "2026-12-20", demo: true, secondes: 9 },
  { nom: "scene-2", titre: "GT · saut au-dessus d'une coulée", jour: "2026-12-27", demo: true, secondes: 16 },
  { nom: "scene-3", titre: "GT · chevrons avant le cratère", jour: "2027-01-05", demo: true, secondes: 24 },
  { nom: "large", titre: "vue large", jour: "2026-12-20", demo: true, secondes: 13, camera: "loin" },
  { nom: "saut", titre: "GT · réception balisée", jour: "2026-12-27", demo: true, saut: true },
  { nom: "chute", titre: "GT · route bordée de lave", jour: "2027-01-05", chute: true, camera: "loin" },
];

async function vue(navigateur, v) {
  const page = await navigateur.newPage({ viewport: TAILLE, locale: "fr-FR", deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.warn("  erreur de page :", e.message));
  const extra = `${v.demo ? "&demo" : ""}${v.camera ? `&camera=${v.camera}` : ""}`;
  await page.goto(`${BASE}/?debug&home=0&shake=0&api=demo&quality=${QUALITE}&palier=3&theme=${THEME}&seed=${v.jour}&today=${v.jour}&${VOITURE}${extra}`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.waitForFunction(() => window.__cdj.socle.palier() === "P3" && window.__cdj.render.decor && window.__cdj.render.pas?.vie && window.__cdj.render.pas?.bord, undefined, { timeout: 120_000 }).catch(() => console.warn("  palier 3 / décor : pas prêts"));
  await page.addStyleTag({ content: SANS_INTERFACE });
  if (!v.demo) await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 60_000 });
  const cam = `Caméra : ${v.camera ?? "proche"}`;
  if (v.saut) await page.waitForFunction(() => window.__cdj.car.air > 30 && document.getElementById("btn-camera")?.getAttribute("aria-label") !== "Caméra : capot" && (window.__cdj.manual(true), true), undefined, { timeout: 240_000, polling: 16 }).catch(() => console.warn("  aucun saut trouvé"));
  else if (v.chute) await page.waitForFunction(() => window.__cdj.car.air > 24 && (window.__cdj.manual(true), true), undefined, { timeout: 120_000, polling: 16 }).catch(() => console.warn("  aucune chute"));
  else {
    await page.waitForTimeout(v.secondes * 1000);
    await page.waitForFunction((c) => document.getElementById("btn-camera")?.getAttribute("aria-label") === c, cam, { timeout: 30_000, polling: 50 }).catch(() => console.warn("  caméra pas trouvée"));
  }
  if (v.saut || v.chute) await page.waitForTimeout(800);
  writeFileSync(join(OUT, `${PREFIXE}-${v.nom}.jpg`), await page.screenshot({ type: "jpeg", quality: 82 }));
  console.log("écrit", `${PREFIXE}-${v.nom}.jpg`, JSON.stringify(await page.evaluate(() => ({ palier: window.__cdj.socle.palier(), phase: window.__cdj.phase, z: Math.round(window.__cdj.car.z), air: window.__cdj.car.air }))));
  if (!v.demo) await page.keyboard.up("ArrowUp");
  await page.close();
}

/** La planche : six lignes, « avant » à gauche, « après » à droite (dessinée dans une page, sans dépendance de plus). */
async function planche(navigateur) {
  const page = await navigateur.newPage({ viewport: { width: 1600, height: 2400 } });
  const src = (dossier, f) => `data:image/jpeg;base64,${readFileSync(join(dossier, f)).toString("base64")}`;
  const fig = (img, texte) => `<figure style="margin:0;position:relative"><img src="${img}" style="width:796px;display:block"><figcaption style="position:absolute;left:10px;top:8px;text-shadow:0 1px 3px #000">${texte}</figcaption></figure>`;
  await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#111;font:600 22px sans-serif;color:#fff">${VUES.map((v) => fig(src(AVANT, `avant-${v.nom}.jpg`), `Avant · ${v.titre}`) + fig(src(OUT, `${PREFIXE}-${v.nom}.jpg`), `Après · ${v.titre}`)).join("")}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(join(OUT, `${PREFIXE}-planche.jpg`), await page.screenshot({ type: "jpeg", quality: 74, fullPage: true }));
  console.log("planche écrite");
  await page.close();
}

const navigateur = await chromium.launch({ args: ARGS });
if (!process.env.PLANCHE) for (const v of VUES) if (!process.env.SEULE || process.env.SEULE === v.nom) await vue(navigateur, v);
if (!process.env.SEULE && PREFIXE === "tt1b") await planche(navigateur);
if (process.env.PLANCHE) await planche(navigateur);
await navigateur.close();
