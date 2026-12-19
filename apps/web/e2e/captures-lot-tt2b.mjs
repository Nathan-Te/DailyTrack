// Lot TT2b (outil, pas un test de CI) : les six vues du Lagon — mêmes jours, mêmes caméras que la planche de TT2 (le Port-Plage) — prises sur la version construite (palier 3,
// qualité 2, interface cachée, la GT) ; puis la planche « avant / après » : six paires (`AVANT=<dossier des images avant-<vue>.jpg>`, les vues du Port-Plage prises par ce même
// outil sur la version de `main`, `THEME=port`). Le thème n'a pas de variante de nuit : pas de vue de nuit.
//   npm run build ; (cd apps/web && npx vite preview --port 4173 &)
//   node apps/web/e2e/captures-lot-tt2b.mjs                 → docs/lots/img/tt2b-<vue>.jpg et la planche docs/lots/img/tt2b-planche.jpg (trois lignes de deux vues)
//   AVANT=<dossier> PLANCHE=1 node apps/web/e2e/captures-lot-tt2b.mjs   → docs/lots/img/tt2b-avant-apres.jpg
// Options : `BASE=http://localhost:4173`, `SEULE=saut` (une seule vue), `PLANCHE=1` (la planche seule), `QUALITE=0|1|2`, `THEME=lagon`, `OUT=<dossier>`, `PREFIXE=tt2b`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
const PREFIXE = process.env.PREFIXE ?? "tt2b";
const QUALITE = process.env.QUALITE ?? "2";
const THEME = process.env.THEME ?? "lagon";
mkdirSync(OUT, { recursive: true });
const VOITURE = "voiture=gt&couleur=0&motif=course";
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const TAILLE = { width: 1600, height: 800 };
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"];

/** Les vues : le jour (thème imposé), le pilote ou le pied au plancher, la caméra, et quand figer l'image. */
const VUES = [
  { nom: "quais", titre: "GT · sur le pont", jour: "2026-12-20", demo: true, secondes: 9 },
  { nom: "promenade", titre: "GT · le long du lagon", jour: "2026-12-27", demo: true, secondes: 16 },
  { nom: "saut", titre: "GT · saut d'un îlot à l'autre", jour: "2026-12-27", demo: true, saut: true },
  { nom: "conteneurs", titre: "GT · entre les îlots", jour: "2027-01-05", demo: true, secondes: 24 },
  { nom: "large", titre: "vue large, l'archipel", jour: "2026-12-20", demo: true, secondes: 13, camera: "loin" },
  { nom: "chute", titre: "GT · la route et la mer", jour: "2027-01-05", chute: true, camera: "loin" },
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

/** La planche : trois lignes de deux vues (dessinée dans une page, sans dépendance de plus). */
async function planche(navigateur) {
  const page = await navigateur.newPage({ viewport: { width: 1600, height: 1200 } });
  const src = (f) => `data:image/jpeg;base64,${readFileSync(join(OUT, f)).toString("base64")}`;
  const fig = (img, texte) => `<figure style="margin:0;position:relative"><img src="${img}" style="width:796px;display:block"><figcaption style="position:absolute;left:10px;top:8px;text-shadow:0 1px 3px #000">${texte}</figcaption></figure>`;
  await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#111;font:600 22px sans-serif;color:#fff">${VUES.map((v) => fig(src(`${PREFIXE}-${v.nom}.jpg`), v.titre)).join("")}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(join(OUT, `${PREFIXE}-planche.jpg`), await page.screenshot({ type: "jpeg", quality: 74, fullPage: true }));
  console.log("planche écrite");
  await page.close();
}

/** La planche avant / après : six lignes, à gauche le Port-Plage (`AVANT`), à droite le Lagon ; les mêmes jours et les mêmes caméras. */
async function avantApres(navigateur) {
  const avant = process.env.AVANT;
  const page = await navigateur.newPage({ viewport: { width: 1600, height: 2400 } });
  const lire = (f) => `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`;
  const fig = (img, texte) => `<figure style="margin:0;position:relative"><img src="${img}" style="width:796px;display:block"><figcaption style="position:absolute;left:10px;top:8px;text-shadow:0 1px 3px #000">${texte}</figcaption></figure>`;
  const cases = VUES.map((v) => fig(lire(join(avant, `avant-${v.nom}.jpg`)), `Avant — ${v.nom}`) + fig(lire(join(OUT, `${PREFIXE}-${v.nom}.jpg`)), `Après — ${v.titre}`));
  await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#111;font:600 22px sans-serif;color:#fff">${cases.join("")}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(join(OUT, `${PREFIXE}-avant-apres.jpg`), await page.screenshot({ type: "jpeg", quality: 78, fullPage: true }));
  console.log("planche avant / après écrite");
  await page.close();
}

const navigateur = await chromium.launch({ args: ARGS });
if (!process.env.PLANCHE) for (const v of VUES) if (!process.env.SEULE || process.env.SEULE === v.nom) await vue(navigateur, v);
if (!process.env.SEULE) await planche(navigateur);
if (process.env.AVANT) await avantApres(navigateur);
await navigateur.close();
