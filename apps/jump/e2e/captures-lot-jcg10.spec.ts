import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JCG10 (outil, pas un test) : l'image de la campagne au décollage des sauts qui étaient à l'aveugle (la preuve de l'auteur jouée en temps réel, deux pas par image).
// Les commandes : `npm run desert:commandes -w @cdj/jump-sim -- --sortie=<fichier> 6-6 6-8` ; puis `COMMANDES=<fichier> CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg10 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(180_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

// Les décollages qui étaient à l'aveugle avant le lot JCG10 (pas du décollage dans la preuve de l'auteur).
const SAUTS: [string, number][] = [
  ["6-6", 2833],
  ["6-8", 1005],
  ["6-8", 3226],
];
const COMMANDES = (process.env.COMMANDES ? JSON.parse(readFileSync(process.env.COMMANDES, "utf8")) : {}) as Record<string, number[]>;

for (const [id, pas] of SAUTS) {
  test(`${id} au pas ${pas}`, async ({ page }) => {
    const commandes = COMMANDES[id] ?? [];
    await page.addInitScript(() => localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true })));
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(`/?campagne=${id}&debug&ouverte`);
    test.skip(!(await hasWebGL(page)), "WebGL indisponible");
    await page.waitForFunction(() => (window as unknown as { __jump?: { phase: string } }).__jump?.phase === "ready");
    await page.waitForTimeout(1500);
    const zoom = await page.evaluate(
      async ([cmd, jusque]) => {
        const j = (window as unknown as { __jump: { manual(b: boolean): void; input(b: number | null): void; advance(n: number): unknown; touch: { zoom: number }; ticks: number } }).__jump;
        j.manual(true);
        let t = 0;
        while (t < (jusque as number)) {
          j.input((cmd as number[])[t] ?? 0);
          j.advance(1);
          t++;
          if (t % 2 === 0) await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        await new Promise((r) => setTimeout(r, 1200)); // le héros attend au décollage : l'image se pose sur ce que le trajet de la preuve doit montrer
        return { zoom: j.touch.zoom, ticks: j.ticks };
      },
      [commandes, pas - 6] as const,
    );
    await page.addStyleTag({ content: "#debug { display: none !important }" });
    await page.waitForTimeout(200);
    console.log(id, pas, JSON.stringify(zoom));
    await page.screenshot({ path: join(OUT, `jcg10-${id}-${pas}.png`) });
  });
}
