// Lot TCG2 (outil, pas un test de CI) : les planches avant / après du README — le même point de vue que les captures de TCG0
// (`docs/crazygames/track/maquettes/outil/captures.mjs` : la GT pied au plancher pendant N pas de simulation, puis l'image figée, interface cachée),
// au palier 3 (`?palier=3` : le bord de route vivant est un pas des paliers 2 et 3) et à la qualité 2.
//   npm run build ; (cd apps/web && npx vite preview --port 4173 &)
//   LABEL=avant BASE=http://localhost:4174 node apps/web/e2e/captures-lot-tcg2.mjs   → avant (une construction de `main` servie à part)
//   LABEL=apres node apps/web/e2e/captures-lot-tcg2.mjs                                → après (cette branche)
//   PLANCHES=1 node apps/web/e2e/captures-lot-tcg2.mjs                                 → une planche avant | après par thème (`docs/lots/img/tcg2-<thème>.jpg`)
// Option : `THEMES=canyon,ville` (les thèmes). Les images se dessinent en pas à pas : le point de vue ne dépend pas de la vitesse d'affichage.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const LABEL = process.env.LABEL ?? "apres";
const OUT = join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
/** Les pas de simulation de TCG0, par thème (même circuit d'essai, même jour, même voiture). */
const PAS = { stade: 700, canyon: 900, banquise: 700, ville: 800, rallye: 420, campagne: 420, col: 420, nuit: 420 };
const THEMES = process.env.THEMES ? process.env.THEMES.split(",") : Object.keys(PAS);
const VOITURE = "voiture=gt&couleur=0&motif=course";
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;
const TAILLE = { width: 1600, height: 800 };
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"];

const images = (page, n = 3) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

/** Une course : la GT pied au plancher pendant `pas` pas (1/120 s), puis l'image figée, interface cachée. */
async function course(navigateur, theme, pas, nom, extra = "") {
  const page = await navigateur.newPage({ viewport: TAILLE, locale: "en-US" });
  page.on("pageerror", (e) => console.warn("  erreur de page :", e.message));
  await page.goto(`${BASE}/?debug&home=0&shake=0&api=demo&quality=2&palier=3&theme=${theme}&today=2026-10-20&${VOITURE}${extra}`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  // Le palier 3 et le décor posés (la scène se reconstruit hors course : on attend avant de rouler).
  await page.waitForFunction(() => window.__cdj.socle.palier() === "P3" && window.__cdj.render.decor && window.__cdj.render.pas?.vie, undefined, { timeout: 120_000 }).catch(() => console.warn("  palier 3 / décor : pas prêts"));
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate(async () => { for (let g = 0; g < 3000 && window.__cdj.phase !== "racing"; g++) await window.__cdj.advance(1); });
  await page.keyboard.down("ArrowUp");
  for (let n = 0; n < pas; n += 20) await page.evaluate((m) => window.__cdj.advance(m), 20);
  await page.addStyleTag({ content: SANS_INTERFACE });
  // Les images se dessinent en pas à pas (la course ne roule pas en temps réel pendant qu'on attend : le point de vue ne dépend pas de la vitesse d'affichage).
  await images(page, 4);
  await page.keyboard.up("ArrowUp");
  await images(page, 2);
  writeFileSync(join(OUT, nom), await page.screenshot({ type: "jpeg", quality: 78 }));
  console.log("écrit", nom, JSON.stringify(await page.evaluate(() => ({ palier: window.__cdj.socle.palier(), pas: Object.keys(window.__cdj.render.pas ?? {}) }))));
  await page.close();
}

/** Une planche : l'image d'avant à gauche, celle d'après à droite (dessinées dans une page, sans dépendance de plus). */
async function planche(navigateur, theme) {
  const a = join(OUT, `tcg2-${theme}-avant.jpg`);
  const b = join(OUT, `tcg2-${theme}-apres.jpg`);
  if (!existsSync(a) || !existsSync(b)) return console.warn("  pas d'images pour", theme);
  const page = await navigateur.newPage({ viewport: { width: 1600, height: 440 } });
  const src = (f) => `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`;
  await page.setContent(`<body style="margin:0;display:flex;gap:8px;background:#111;font:600 22px sans-serif;color:#fff">${[[a, "avant"], [b, "après"]].map(([f, t]) => `<figure style="margin:0;position:relative;width:796px"><img src="${src(f)}" style="width:796px;display:block"><figcaption style="position:absolute;left:10px;top:8px;text-shadow:0 1px 3px #000">${theme} · ${t}</figcaption></figure>`).join("")}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(join(OUT, `tcg2-${theme}.jpg`), await page.screenshot({ type: "jpeg", quality: 72, fullPage: true }));
  console.log("planche", theme);
  await page.close();
}

const navigateur = await chromium.launch({ args: ARGS });
if (process.env.PLANCHES) for (const t of THEMES) await planche(navigateur, t);
else for (const t of THEMES) await course(navigateur, t, PAS[t], `tcg2-${t}-${LABEL}.jpg`);
await navigateur.close();
