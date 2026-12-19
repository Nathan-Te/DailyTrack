// Lot TT1 (outil, pas un test de CI) : la planche du thème Volcan pour le README — la GT dans trois scènes, une vue large, un saut au-dessus d'une coulée,
// une chute dans la lave. Palier 3, qualité 2, interface cachée ; la course roule en temps réel (les vues « scène » dépendent un peu de la vitesse d'affichage).
// Le pilote automatique conduit (`?demo`) ; la chute, la GT pied au plancher jusqu'à ce qu'elle quitte la route.
//   npm run build ; (cd apps/web && npx vite preview --port 4173 &)
//   node apps/web/e2e/captures-lot-tt1.mjs          → docs/lots/img/tt1-*.jpg et la planche docs/lots/img/tt1-planche.jpg
// Options : `BASE=http://localhost:4173`, `SEULE=saut` (une seule vue), `PLANCHE=1` (la planche seule, des vues déjà écrites).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const VOITURE = "voiture=gt&couleur=0&motif=course";
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const TAILLE = { width: 1600, height: 800 };
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"];

/** Les vues : le jour (thème imposé), le pilote ou le pied au plancher, la caméra, et quand figer l'image. */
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
  await page.goto(`${BASE}/?debug&home=0&shake=0&api=demo&quality=2&palier=3&theme=volcan&seed=${v.jour}&today=${v.jour}&${VOITURE}${extra}`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.waitForFunction(() => window.__cdj.socle.palier() === "P3" && window.__cdj.render.decor && window.__cdj.render.pas?.vie && window.__cdj.render.pas?.bord, undefined, { timeout: 120_000 }).catch(() => console.warn("  palier 3 / décor : pas prêts"));
  // En temps réel (en pas à pas, l'image ne suit pas la voiture dans cet outil) : on attend l'instant voulu, puis on fige l'image en pause.
  await page.addStyleTag({ content: SANS_INTERFACE });
  if (!v.demo) await page.keyboard.down("ArrowUp"); // pied au plancher dès le départ (la chute)
  await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 60_000 });
  // La démo change de caméra toutes les 7 s : on attend qu'elle soit à celle de la vue (le nom lu du bouton caméra).
  const cam = `Caméra : ${v.camera ?? "proche"}`;
  // Un saut : en vol depuis 0,1 s, caméra de poursuite (pas le capot). Une chute : en l'air depuis 0,2 s (la GT est sortie au premier virage).
  if (v.saut) await page.waitForFunction(() => window.__cdj.car.air > 30 && document.getElementById("btn-camera")?.getAttribute("aria-label") !== "Caméra : capot" && (window.__cdj.manual(true), true), undefined, { timeout: 240_000, polling: 16 }).catch(() => console.warn("  aucun saut trouvé"));
  else if (v.chute) await page.waitForFunction(() => window.__cdj.car.air > 24 && (window.__cdj.manual(true), true), undefined, { timeout: 120_000, polling: 16 }).catch(() => console.warn("  aucune chute"));
  else {
    await page.waitForTimeout(v.secondes * 1000);
    await page.waitForFunction((c) => document.getElementById("btn-camera")?.getAttribute("aria-label") === c, cam, { timeout: 30_000, polling: 50 }).catch(() => console.warn("  caméra pas trouvée"));
  }
  // Saut et chute : la simulation est figée à l'instant voulu (pas à pas), l'image garde la caméra de cet instant.
  if (v.saut || v.chute) await page.waitForTimeout(800);
  const avant = await page.evaluate(() => window.__cdj.car.air);
  writeFileSync(join(OUT, `tt1-${v.nom}.jpg`), await page.screenshot({ type: "jpeg", quality: 80 }));
  console.log("écrit", `tt1-${v.nom}.jpg`, "air avant", avant, JSON.stringify(await page.evaluate(() => ({ palier: window.__cdj.socle.palier(), phase: window.__cdj.phase, z: Math.round(window.__cdj.car.z), chute: window.__cdj.race.fallTicks, air: window.__cdj.car.air }))));
  if (!v.demo) await page.keyboard.up("ArrowUp");
  await page.close();
}

/** La planche : les six vues en deux colonnes, chacune son titre (dessinée dans une page, sans dépendance de plus). */
async function planche(navigateur) {
  const page = await navigateur.newPage({ viewport: { width: 1600, height: 1200 } });
  const src = (f) => `data:image/jpeg;base64,${readFileSync(join(OUT, `tt1-${f}.jpg`)).toString("base64")}`;
  await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#111;font:600 22px sans-serif;color:#fff">${VUES.map((v) => `<figure style="margin:0;position:relative"><img src="${src(v.nom)}" style="width:796px;display:block"><figcaption style="position:absolute;left:10px;top:8px;text-shadow:0 1px 3px #000">Volcan · ${v.titre}</figcaption></figure>`).join("")}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(join(OUT, "tt1-planche.jpg"), await page.screenshot({ type: "jpeg", quality: 72, fullPage: true }));
  console.log("planche écrite");
  await page.close();
}

const navigateur = await chromium.launch({ args: ARGS });
if (!process.env.PLANCHE) for (const v of VUES) if (!process.env.SEULE || process.env.SEULE === v.nom) await vue(navigateur, v);
if (!process.env.SEULE) await planche(navigateur);
await navigateur.close();
