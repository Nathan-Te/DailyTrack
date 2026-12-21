import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Captures du lot JM2 (outil, pas un test) : la cheminée au mur accrocheur, le couloir à l'envers avec son portique, Jumpy la tête en bas (gros plan), la consigne du tutoriel « Portique ».
// `CAPTURES=1 OUT=<dossier> npx playwright test captures-lot-jm2 --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(180_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img");
mkdirSync(OUT, { recursive: true });
const PREUVE = /"preuve":\s*"([^"]+)"/.exec(readFileSync(new URL("../../../packages/jump-sim/src/tutorielDonnees.ts", import.meta.url), "utf8"))?.[1] ?? "";

interface J {
  phase: string;
  gravite: { gravity: number; scaleY: number; grip: boolean } | null;
  player: { ground: boolean };
  tutoriel: { courante: string | null } | null;
  manual(on: boolean): void;
  advance(n: number): unknown;
  autoplay(code?: string): number;
}

async function ouvrir(page: Page, search: string): Promise<boolean> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/${search}`);
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => ["ready", "playing", "finished"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  await page.addStyleTag({ content: "#debug, #stamp, #touchdebug { display: none !important; }" });
  return true;
}

test("la cheminée au mur accrocheur : on glisse lentement contre le ruban", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=grimpe-douce&variante=0&solution&theme=foret&debug&accueil=0")), "WebGL indisponible");
  await page.waitForFunction(() => (window as unknown as { __jump: J }).__jump.gravite!.grip, undefined, { timeout: 45_000, polling: "raf" });
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(OUT, "jm2-cheminee.png") });
});

test("le couloir à l'envers, un portique derrière soi, et Jumpy la tête en bas", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=envers-decouverte&variante=0&solution&theme=nuit&debug&accueil=0")), "WebGL indisponible");
  // On fige la partie (pas à pas) à l'instant où le personnage court au plafond, retourné : le gros plan et la vue d'ensemble montrent le même instant.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const boucle = () => {
          const j = (window as unknown as { __jump: J }).__jump;
          if (j.gravite!.gravity === 1 && j.gravite!.scaleY < -0.99 && j.player.ground) {
            j.manual(true);
            resolve();
          } else requestAnimationFrame(boucle);
        };
        boucle();
      }),
  );
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, "jm2-couloir-envers.png") });
  await page.screenshot({ path: join(OUT, "jm2-jumpy-envers.png"), clip: { x: 340, y: 160, width: 600, height: 400 } });
});

test("le tutoriel : la consigne « Portique »", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?tutoriel&debug")), "WebGL indisponible");
  await page.evaluate((code) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.autoplay(code);
  }, PREUVE);
  await page.evaluate(async () => {
    const j = (window as unknown as { __jump: J }).__jump;
    const image = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    for (let i = 0; i < 900 && j.tutoriel?.courante !== "gravite"; i++) {
      j.advance(6);
      await image();
    }
    for (let i = 0; i < 6; i++) await image();
    if (j.tutoriel?.courante !== "gravite") throw new Error(`la consigne « gravite » n'est pas venue (courante : ${j.tutoriel?.courante})`);
  });
  await page.screenshot({ path: join(OUT, "jm2-tutoriel.png") });
});
