import { encodeReplay, runPilot, salonCircuit } from "@cdj/sim";
import { modeRecette, newClockedContext, test, type Page } from "./fixtures";

// Lot UI3-T : captures de tous les écrans hors course. Outil (`CAPTURES=1 npx playwright test captures-lot-ui3`), jamais en CI.
// `CAPTURES_ECRANS=menu,garage` et `CAPTURES_FORMATS=ordinateur-claire,telephone-nuit` en restreignent la liste.
test.setTimeout(600_000);
const DOSSIER = process.env.CAPTURES_DOSSIER ?? "../../docs/lots/lot-UI3-T";
const liste = (v: string | undefined, defaut: string[]) => (v ? v.split(",") : defaut);
const API = encodeURIComponent("http://127.0.0.1:8787");
const FORMATS = {
  ordinateur: { viewport: { width: 1280, height: 720 } },
  telephone: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};

const pret = (page: Page) => page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 120_000 });
async function accueil(page: Page, clic?: string) {
  await page.goto("/?home=1&debug&api=demo&parcours=0");
  await pret(page);
  if (clic) await page.locator(clic).click();
}
async function menu(page: Page, clic?: string) {
  await page.goto("/?home=1&debug&api=demo");
  await pret(page);
  if (clic) await page.locator(clic).click();
}
async function salon(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 120_000 });
}

// Le Salon de démonstration à une heure connue (comme `salon.spec.ts`) : sessions de 3 minutes.
const SESSION = Math.floor(1791549980000 / 180_000);
const DEBUT = SESSION * 180_000;
const circuitSalon = salonCircuit(SESSION);
const code = encodeReplay(runPilot(circuitSalon.track, { grip: 0.9, wall: circuitSalon.track.blocks.some((b) => b.floorless) }).replay);
const session = async (page: Page, extra = "") => {
  await page.goto(`/?mode=salon&api=demo&debug&salonMinutes=3&salonAt=${DEBUT + 40_000}${extra}`);
  await page.waitForFunction(() => (window.__cdj?.salon?.board?.rows.length ?? 0) >= 3, undefined, { timeout: 120_000, polling: 500 });
};

const ECRANS: Record<string, (page: Page) => Promise<void>> = {
  menu: (p) => menu(p),
  campagne: async (p) => {
    await menu(p, "#menu-campagne");
    await p.locator("#campagne-courir").waitFor();
  },
  jour: (p) => accueil(p),
  classement: (p) => accueil(p, "#home-board-all"),
  archives: (p) => accueil(p, "#home-archive"),
  reglages: (p) => accueil(p, "#home-settings"),
  aide: (p) => accueil(p, "#home-howto"),
  garage: (p) => menu(p, "#menu-garage"),
  pause: async (p) => {
    await accueil(p, "#home-daily");
    await p.waitForFunction(() => window.__cdj.ui.home === false);
    await p.keyboard.press("p");
    await p.locator("#pause-resume").waitFor();
  },
  salon: (p) => salon(p, `/?mode=salon&debug&api=demo`),
  lobby: (p) => salon(p, `/?mode=salon&debug&api=demo&robots&menu`),
  rediffusion: async (p) => {
    await salon(p, `/?watch=best&seed=2026-10-26&debug&api=demo`);
    await p.locator("#watchbar").waitFor();
  },
  finRediffusion: async (p) => {
    await salon(p, `/?watch=best&seed=2026-10-26&debug&api=demo&timescale=8`);
    await p.locator("#finish").waitFor({ timeout: 120_000 });
  },
  podium: async (p) => {
    await session(p);
    await p.evaluate((ms) => window.__cdj.salon!.setNow(ms), DEBUT + 180_000 - 800);
    await p.locator("#podium").waitFor({ timeout: 30_000 });
  },
  finSalon: async (p) => {
    await session(p, "&timescale=8");
    await p.evaluate((c) => window.__cdj.autoplay(c), code);
    await p.locator("#finish").waitFor({ timeout: 120_000 });
  },
  tutoriel: (p) => salon(p, `/?tutoriel&debug&api=${API}`),
};

for (const format of liste(process.env.CAPTURES_FORMATS, ["ordinateur-claire", "telephone-nuit", "portrait-claire"])) {
  const [taille, ambiance] = format.split("-") as [keyof typeof FORMATS, string];
  test(format, async ({ browser }) => {
    modeRecette();
    for (const nom of liste(process.env.CAPTURES_ECRANS, Object.keys(ECRANS))) {
      const context = await newClockedContext(browser, { ...FORMATS[taille], locale: "fr-FR" });
      await context.addInitScript((a) => {
        localStorage.setItem("cdj:ambiance", a);
        localStorage.setItem("cdj:best:capture", "1");
      }, ambiance);
      const page = await context.newPage();
      try {
        await ECRANS[nom]!(page);
        await page.waitForTimeout(4000);
        await page.screenshot({ path: `${DOSSIER}/${nom}-${format}.jpg`, type: "jpeg", quality: 75 });
      } catch (e) {
        console.log(`${nom} ${format} : ${String(e).split("\n")[0]}`);
      }
      await context.close();
    }
  });
}
