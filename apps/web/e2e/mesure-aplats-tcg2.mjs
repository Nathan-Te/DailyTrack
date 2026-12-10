// Lot TCG2 (outil, pas un test de CI) : « grands pans unis » mesurés sur les captures (`captures-lot-tcg2.mjs`) — la part de l'image (hors ciel : les deux tiers
// du bas) en tuiles de 16 × 16 px presque unies (écart type de la luminance < 3 sur 255). Plus elle est grande, plus le thème est nu.
//   LABELS=avant,apres node apps/web/e2e/mesure-aplats-tcg2.mjs
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const DOSSIER = join(import.meta.dirname, "../../../docs/lots/img");
const THEMES = ["stade", "canyon", "banquise", "ville", "rallye", "campagne", "col", "nuit"];
const LABELS = (process.env.LABELS ?? "avant,apres").split(",");
const navigateur = await chromium.launch({ args: ["--no-sandbox"] });
const page = await navigateur.newPage();
const lignes = [];
for (const t of THEMES) {
  const cases = [];
  for (const l of LABELS) {
    const f = join(DOSSIER, `tcg2-${t}-${l}.jpg`);
    if (!existsSync(f)) {
      cases.push("—");
      continue;
    }
    const part = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const T = 16;
      let unies = 0;
      let total = 0;
      for (let y0 = Math.floor(c.height / 3); y0 + T <= c.height; y0 += T)
        for (let x0 = 0; x0 + T <= c.width; x0 += T) {
          let s = 0;
          let s2 = 0;
          for (let y = y0; y < y0 + T; y++)
            for (let x = x0; x < x0 + T; x++) {
              const i = (y * c.width + x) * 4;
              const v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
              s += v;
              s2 += v * v;
            }
          const n = T * T;
          const ecart = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
          total++;
          if (ecart < 3) unies++;
        }
      return unies / total;
    }, `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`);
    cases.push(`${Math.round(part * 100)} %`);
  }
  lignes.push(`| ${t} | ${cases.join(" | ")} |`);
}
console.log(`| thème | ${LABELS.join(" | ")} |\n|---|${LABELS.map(() => "---|").join("")}\n${lignes.join("\n")}`);
await navigateur.close();
