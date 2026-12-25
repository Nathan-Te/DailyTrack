import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { tutorielFait } from "./tutorielFait";

// Captures du lot UI3-J (outil, pas un test) : tous les écrans de Jump hors de la partie et des arrivées.
// `CAPTURES=1 [OUT=<dossier>] [ECRANS=menu,look] [TAILLES=ordi,tel,portrait] [AMB=claire,nuit] npx playwright test captures-lot-ui3j --project=chromium` (dans `apps/jump`).
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(900_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/jump/lots/img/ui3j");
mkdirSync(OUT, { recursive: true });

const AVANCEE = { v: 1, f: true, n: Object.fromEntries([1, 2].flatMap((m) => Array.from({ length: m === 1 ? 8 : 3 }, (_, i) => [`${m}-${i + 1}`, { t: 90000, d: 3, m: ((i % 4) + 1) }]))) };
const TAILLES = {
  ordi: { viewport: { width: 1280, height: 720 } },
  tel: { viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 },
};

type Ecran = { url: string; faire?: (p: Page) => Promise<void> };
const clic = (p: Page, s: string) => p.locator(s).click({ timeout: 60_000 });
const pret = async (p: Page): Promise<void> => void (await p.waitForFunction(() => (window as unknown as { __jump?: { phase: string } }).__jump?.phase === "ready", undefined, { timeout: 90_000 }));
async function enPartie(p: Page): Promise<void> {
  await pret(p);
  await clic(p, "#home-play");
  await p.waitForTimeout(3500);
}
async function arriver(p: Page): Promise<void> {
  await p.evaluate(async () => {
    const j = (window as unknown as { __jump: { phase: string; manual(o: boolean): void; advance(n: number): void; autoplay(): void; input(b: number | null): void } }).__jump;
    j.manual(true);
    j.autoplay();
    for (let i = 0; i < 200_000 && j.phase !== "finished"; i += 4) {
      j.advance(4);
      if (i % 80 === 0) await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await p.waitForSelector("#arrival:not([hidden])");
}

export const ECRANS: Record<string, Ecran> = {
  menu: { url: "/?menu&debug" },
  campagne: { url: "/?menu&campagne&debug" },
  "campagne-classement": { url: "/?menu&campagne&debug", faire: async (p) => void (await clic(p, "#campagne-classement-ouvrir").catch(() => undefined)) },
  jour: { url: "/?debug", faire: pret },
  archives: { url: "/?debug", faire: async (p) => (await pret(p), await clic(p, "#home-archives")) },
  classement: { url: "/?debug&api=demo", faire: async (p) => (await pret(p), await p.keyboard.press("Escape"), await clic(p, "#home-board")) },
  pause: { url: "/?debug", faire: async (p) => (await enPartie(p), await p.keyboard.press("Escape")) },
  reglages: { url: "/?debug", faire: async (p) => (await pret(p), await clic(p, "#home-settings")) },
  commandes: { url: "/?debug", faire: async (p) => (await pret(p), await clic(p, "#home-settings"), await clic(p, "#settings-commandes")) },
  aide: { url: "/?debug", faire: async (p) => (await pret(p), await clic(p, "#home-help")) },
  tutoriel: { url: "/?tutoriel&debug", faire: async (p) => p.waitForTimeout(3000) },
  look: { url: "/?menu&debug", faire: async (p) => clic(p, "#menu-look") },
  arrivee: { url: "/?debug", faire: async (p) => (await enPartie(p), await arriver(p)) },
  carnage: { url: "/?debug", faire: async (p) => (await enPartie(p), await p.evaluate(() => (window as unknown as { __jump: { carnage: { demo(n?: number): void } } }).__jump.carnage.demo()), await p.waitForSelector("#carnage:not([hidden])"), await p.waitForTimeout(2500)) },
};

async function page1(browser: Browser, taille: keyof typeof TAILLES, ambiance: string): Promise<Page> {
  const ctx = await browser.newContext({ ...TAILLES[taille], locale: "fr-FR", baseURL: "http://localhost:4174" });
  const page = await ctx.newPage();
  await tutorielFait(page);
  await page.addInitScript(
    ([a, p]) => {
      localStorage.setItem("cdj:ambiance", a as string);
      localStorage.setItem("jump:campagne", JSON.stringify(p));
      localStorage.setItem("jump:aide", "1");
    },
    [ambiance, AVANCEE] as const,
  );
  return page;
}

const liste = (v: string | undefined, defaut: string[]) => (v ? v.split(",") : defaut);

test("les écrans de Jump", async ({ browser }) => {
  const erreurs: string[] = [];
  for (const nom of liste(process.env.ECRANS, Object.keys(ECRANS)))
    for (const taille of liste(process.env.TAILLES, ["ordi", "tel"]) as (keyof typeof TAILLES)[])
      for (const ambiance of liste(process.env.AMB, ["claire", "nuit"])) {
        const page = await page1(browser, taille, ambiance);
        page.setDefaultTimeout(60_000);
        try {
          const e = ECRANS[nom]!;
          await page.goto(e.url);
          await e.faire?.(page);
          await page.addStyleTag({ content: "#debug,#tuned,#stamp,#touchdebug{display:none !important}" });
          await page.waitForTimeout(2500);
          await page.screenshot({ path: join(OUT, `${nom}-${taille}-${ambiance}.jpg`), type: "jpeg", quality: 80 });
        } catch (err) {
          erreurs.push(`${nom} ${taille} ${ambiance}: ${String(err).split("\n")[0]}`);
          await page.screenshot({ path: join(OUT, `${nom}-${taille}-${ambiance}-erreur.jpg`), type: "jpeg", quality: 60 }).catch(() => undefined);
        }
        await page.context().close();
      }
  console.log(erreurs.join("\n") || "tous les écrans pris");
});
