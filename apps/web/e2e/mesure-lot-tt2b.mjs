// Lot TT2b (outil de mesure, jamais en CI) : le coût de l'eau du Lagon. Même vue (le jour de la vue « chute » de la planche), même circuit, trois niveaux de qualité,
// avec l'eau (shader du sol : dégradé de profondeur, écume, houles, reflets) et sans (`globalThis.__sansEau`, le sol d'avant : la tuile seule) ; rendu logiciel (SwiftShader),
// le pire des cas : un téléphone a un vrai processeur graphique. Le temps d'une image est la médiane de `IMAGES` images consécutives (requestAnimationFrame).
//   npm run build ; (cd apps/web && npx vite preview --port 4173 &) ; node apps/web/e2e/mesure-lot-tt2b.mjs
// Options : `BASE`, `IMAGES=60`, `JOUR=2027-01-05`, `TAILLE=800x450`.
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:4173";
const IMAGES = Number(process.env.IMAGES ?? 60);
const JOUR = process.env.JOUR ?? "2027-01-05";
const [W, H] = (process.env.TAILLE ?? "800x450").split("x").map(Number);
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"];
const navigateur = await chromium.launch({ args: ARGS });

async function mesure(qualite, sansEau) {
  const page = await navigateur.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  if (sansEau) await page.addInitScript(() => { globalThis.__sansEau = true; });
  await page.goto(`${BASE}/?debug&home=0&shake=0&api=demo&quality=${qualite}&palier=3&theme=lagon&seed=${JOUR}&today=${JOUR}&demo&camera=loin`);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
  await page.waitForFunction(() => window.__cdj.render.decor, undefined, { timeout: 120_000 }).catch(() => console.warn("  décor pas prêt"));
  await page.waitForFunction(() => window.__cdj.phase === "racing", undefined, { timeout: 60_000 });
  await page.waitForTimeout(3000);
  const ms = await page.evaluate(
    (n) => new Promise((fin) => {
      const t = [];
      let a = performance.now();
      const pas = () => {
        const b = performance.now();
        t.push(b - a);
        a = b;
        if (t.length < n + 5) requestAnimationFrame(pas);
        else fin(t.slice(5).sort((x, y) => x - y)[Math.floor(n / 2)]);
      };
      requestAnimationFrame(pas);
    }),
    IMAGES,
  );
  await page.close();
  return ms;
}

for (const q of [0, 1, 2]) {
  const avec = await mesure(q, false);
  const sans = await mesure(q, true);
  console.log(`qualité ${q} : avec l'eau ${avec.toFixed(1)} ms, sans ${sans.toFixed(1)} ms, coût ${(avec - sans).toFixed(1)} ms (${(((avec - sans) / sans) * 100).toFixed(1)} %)`);
}
await navigateur.close();
