import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot DA5 (outil, pas un test) : la preuve de l'auteur jouée jusqu'à un pas, avec le rendu de base et avec les décors.
// `VUES="1-3@520 5-2@900" CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-da5 --project=chromium` ; `TAILLES=telephone`, `RENDUS=apres` pour n'en faire qu'une partie ;
// une vue commence par `?` pour une autre adresse (`?theme=foret&bac=gravite@600`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(240_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });
const VUES = (process.env.VUES ?? "1-3@520 5-2@520").split(" ");
const TAILLES = { ordinateur: { width: 1280, height: 720 }, telephone: { width: 844, height: 390 } } as const;
const tailles = (process.env.TAILLES ?? "ordinateur telephone").split(" ") as (keyof typeof TAILLES)[];
const rendus = (process.env.RENDUS ?? "avant apres").split(" ");

interface J {
  phase: string;
  decors: { pret: boolean; stats: object } | null;
  manual(b: boolean): void;
  autoplay(): number;
  advance(n: number): { x: number; y: number };
}

for (const vue of VUES) {
  const [ou, pas] = vue.split("@") as [string, string];
  const nom = ou.replace(/[^\w-]+/g, "_").replace(/^_/, "");
  for (const taille of tailles) {
    for (const rendu of rendus) {
      test(`${vue} ${taille} ${rendu}`, async ({ browser, baseURL }) => {
        const page = await (await browser.newContext({ baseURL, viewport: TAILLES[taille], deviceScaleFactor: Number(process.env.ECHELLE ?? 1), hasTouch: taille === "telephone" })).newPage();
        await page.addInitScript(() => localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true })));
        await page.goto(`/?${ou.startsWith("?") ? ou.slice(1) : `campagne=${ou}`}&debug&pieces=off&ouverte${rendu === "avant" ? "&rendu=ancien" : ""}`);
        test.skip(!(await hasWebGL(page)), "WebGL indisponible");
        await page.waitForFunction((r) => ((j) => (j?.phase ?? "loading") !== "loading" && (r === "avant" || j!.decors?.pret))((window as unknown as { __jump?: J }).__jump), rendu);
        const fin = await page.evaluate(async (n) => {
          const j = (window as unknown as { __jump: J }).__jump;
          j.manual(true);
          const total = j.autoplay();
          const image = () => new Promise((r) => requestAnimationFrame(() => r(null)));
          let v = { x: 0, y: 0 };
          for (let t = 0; t < n; t += 20) {
            v = j.advance(Math.min(20, n - t));
            await image();
          }
          for (let i = 0; i < 30; i++) await image();
          return JSON.stringify({ total, x: v.x, y: v.y, decors: j.decors?.stats });
        }, Number(pas));
        console.log(vue, taille, rendu, fin);
        await page.addStyleTag({ content: "#debug, #decors-panneau { display: none !important }" });
        await page.screenshot({ path: join(OUT, `da5-${nom}-${pas}-${taille}-${rendu}.png`) });
      });
    }
  }
}
