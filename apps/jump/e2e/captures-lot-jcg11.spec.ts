import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JCG11 (outil, pas un test) : l'image du niveau du jour 0,25 s après le décollage d'un saut qui était à l'aveugle (la preuve de l'auteur jouée en temps réel, deux pas par image), avec l'ancienne caméra (« avant »)
// puis avec la caméra qui anticipe d'après la grille (« après »). Les commandes : `npm run jour:commandes -w @cdj/jump-sim -- --theme foret --decalage 0 --sortie <fichier>` pour chaque cas ;
// puis `COMMANDES=<dossier des fichiers> CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jcg11 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(240_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });

/** [nom, thème, décalage du jour (05/01/2027 + n), pas du décollage dans la preuve de l'auteur]. */
const SAUTS: [string, string, number, number][] = [
  ["chute-foret", "foret", 0, 1466],
  ["chute-glace", "glace", 2, 715],
  ["montee-usine", "usine", 4, 486],
];
/** Combien de pas après le décollage on regarde : 0,25 s. */
const APRES = 30;

for (const [nom, theme, decalage, pas] of SAUTS) {
  for (const camera of ["avant", "apres"] as const) {
    test(`${nom} ${camera}`, async ({ page }) => {
      const { date, commandes } = JSON.parse(readFileSync(join(process.env.COMMANDES ?? ".", `${theme}-${decalage}.json`), "utf8")) as { date: string; commandes: number[] };
      await page.addInitScript(() => localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true })));
      await page.setViewportSize({ width: 844, height: 390 });
      await page.goto(`/?seed=${date}&theme=${theme}&debug`);
      test.skip(!(await hasWebGL(page)), "WebGL indisponible");
      await page.waitForFunction(() => (window as unknown as { __jump?: { phase: string } }).__jump?.phase === "ready");
      await page.waitForTimeout(1500);
      const info = await page.evaluate(
        async ([cmd, jusque, geometrie]) => {
          const j = (window as unknown as { __jump: { manual(b: boolean): void; input(b: number | null): void; advance(n: number): unknown; go(): void; geometrie(b: boolean): void; touch: { zoom: number } } }).__jump;
          j.geometrie(geometrie as boolean);
          j.manual(true);
          j.go(); // plus de décompte : la partie part au pas 0, comme la preuve
          for (let t = 0; t < (jusque as number); t++) {
            j.input((cmd as number[])[t] ?? 0);
            j.advance(1);
            if (t % 2 === 1) await new Promise((r) => requestAnimationFrame(() => r(null)));
          }
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          return { zoom: j.touch.zoom };
        },
        [commandes, pas + APRES, camera === "apres"] as const,
      );
      await page.addStyleTag({ content: "#debug { display: none !important }" });
      await page.waitForTimeout(100);
      console.log(nom, camera, JSON.stringify(info));
      await page.screenshot({ path: join(OUT, `jcg11-${nom}-${camera}.png`) });
    });
  }
}
