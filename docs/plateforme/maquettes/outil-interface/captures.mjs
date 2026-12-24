// Captures du vrai jeu pour les maquettes « L'interface de Track et de Jump » (lot MQ3) — un outil, pas un test, hors de la CI ; il ne modifie aucun fichier du jeu.
// Usage (les images sont déjà dans le dépôt ; à relancer seulement pour les refaire) :
//   npm run build -w @cdj/web && npm run build -w @cdj/jump
//   (cd apps/web && npx vite preview --port 4173) &  (cd apps/jump && npx vite preview --port 4174) &
//   npx vite-node docs/plateforme/maquettes/outil-interface/captures.mjs -- [--jeu track|jump] [--seul menu,course,…]
// La construction est hors production : menus à grandes tuiles, campagnes et rendu doux y sont. Seuls des paramètres d'adresse existants, `__cdj` / `__jump` (`?debug`) et `api=demo`.
// Chaque écran donne : `auj-<écran>-<appareil>-<langue>.webp` (le jeu tel qu'il est) et `fond-<écran>-<appareil>.webp` (le même instant, interface cachée : le décor du « Proposé »).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { campagneCircuit, dailyCircuit, encodeReplay } from "@cdj/sim";
import { enWebp } from "./webp.mjs";
import { DEMO_TODAY } from "../../../../apps/web/src/demoJour";

const RACINE = join(import.meta.dirname, "../../../..");
const arg = (n) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : null);
const jeux = arg("jeu") ? [arg("jeu")] : ["track", "jump"];
const seuls = arg("seul")?.split(",") ?? null;
const JOUR = "2026-12-10"; // Jump : un jour passé
const APPAREILS = {
  pc: { viewport: { width: 1440, height: 900 }, largeur: 1152 },
  tel: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, largeur: 1266 },
};
const SANS_INTERFACE = `body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}`;

// Le menu de Jump a son propre décor fixe (`.menu__decor`) : sans lui, on verrait le niveau derrière et ses étiquettes de `?debug`.
const DECOR_DU_MENU = `.menu__decor,.menu__decor *{visibility:visible!important}`;

// La course du circuit 1-1 finie entre l'or et l'argent (le pilote de l'auteur, parti en retard) : l'arrivée montre une médaille et ce qui reste à gagner.
const c = campagneCircuit({ coupe: 0, circuit: 0 });
const retard = Math.round((((c.medals.gold + c.medals.silver) / 2 - c.authorMs) * 120) / 1000);
const CODE_CAMPAGNE = encodeReplay({ ...c.authorReplay, runs: [{ count: retard, steer: 0, throttle: 0, brake: 0, respawn: 0 }, ...c.authorReplay.runs] });
// En démonstration (`api=demo`), « aujourd'hui » est `DEMO_TODAY` : sans `today=`, le classement et les noms sont ceux de la démonstration.
const CODE_JOUR = encodeReplay(dailyCircuit(DEMO_TODAY).authorReplay);

const navigateur = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const images = (page, n = 4) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const pause = (page, ms) => page.waitForTimeout(ms);

async function capture(jeu, nom, appareil, langue, scenario) {
  const dossier = join(RACINE, `docs/${jeu}/maquettes/captures/interface`);
  mkdirSync(dossier, { recursive: true });
  const { largeur, ...options } = APPAREILS[appareil];
  const contexte = await navigateur.newContext({ ...options, locale: langue === "fr" ? "fr-FR" : "en-US" });
  const page = await contexte.newPage();
  page.on("pageerror", (e) => console.warn(`  ${jeu} ${nom} : ${e.message}`));
  await page.addInitScript(() => {
    for (const [k, v] of [["cdj:howto", "1"], ["cdj:tutoriel", "1"], ["jump:aide", "1"]]) localStorage.setItem(k, v);
  });
  const base = jeu === "track" ? "http://localhost:4173" : "http://localhost:4174";
  try {
    await scenario(page, base);
    // Les outils de `?debug` (compteur d'images, « Avant / Après ») ne sont pas l'interface d'un joueur.
    await page.evaluate(() => { document.getElementById("compteur-images")?.remove(); for (const e of document.querySelectorAll("#debug,#stamp,#tuned,#touchdebug,[class*=bridage],[id*=bridage]")) e.remove(); for (const b of document.querySelectorAll("button")) if (/^(Avant \/ Après|Before \/ After)/.test(b.textContent ?? "")) b.remove(); });
    await images(page);
    const ecrire = async (fichier) => writeFileSync(join(dossier, fichier), await enWebp(navigateur, await page.screenshot({ type: "jpeg", quality: 92 }), largeur));
    if (!nom.startsWith("fond-seul")) await ecrire(`auj-${nom}-${appareil}-${langue}.webp`);
    if (langue === "en") {
      await page.addStyleTag({ content: SANS_INTERFACE + (jeu === "jump" && nom === "menu" ? DECOR_DU_MENU : "") });
      await images(page);
      await ecrire(`fond-${nom.replace("fond-seul-", "")}-${appareil}.webp`);
    }
    console.log("écrit", jeu, nom, appareil, langue);
  } catch (e) {
    console.error("ÉCHEC", jeu, nom, appareil, langue, e.message.split("\n")[0]);
    process.exitCode = 1;
  } finally {
    await contexte.close();
  }
}

// ——— Track ———
const pretT = (page) => page.waitForFunction(() => window.__cdj?.phase, undefined, { timeout: 180_000 });
const menuT = async (page, base) => {
  await page.goto(`${base}/?menu&home=1&debug&shake=0&quality=2&api=demo`);
  await page.waitForSelector("#menu-jour", { state: "visible", timeout: 180_000 });
  await pause(page, 6000);
};
/** Une course avancée de `pas` pas de simulation, gaz tenus. */
const courseT = (adresse, pas) => async (page, base) => {
  await page.goto(`${base}/?debug&shake=0&quality=2&api=demo&fps=0&${adresse}`);
  await pretT(page);
  await page.evaluate(() => window.__cdj.manual(true));
  await page.evaluate(async () => { for (let g = 0; g < 3000 && window.__cdj.phase !== "racing"; g++) await window.__cdj.advance(1); });
  await page.keyboard.down("ArrowUp");
  for (let n = 0; n < pas; n += 20) await page.evaluate(() => window.__cdj.advance(20));
  await page.evaluate(() => window.__cdj.manual(false));
  await images(page, 4);
  await page.evaluate(() => window.__cdj.manual(true));
  await page.keyboard.up("ArrowUp");
};
const arriveeT = (adresse, code) => async (page, base) => {
  await page.goto(`${base}/?debug&shake=0&quality=2&api=demo&fps=0&${adresse}`);
  await pretT(page);
  await page.evaluate((r) => { window.__cdj.manual(true); window.__cdj.autoplay(r); }, code);
  for (let i = 0; i < 200 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  await page.evaluate(() => window.__cdj.manual(false));
  await page.waitForSelector("#finish", { state: "visible", timeout: 60_000 });
  await pause(page, 5000);
};
const clicT = (selecteur, attente = 4000) => async (page, base) => {
  await menuT(page, base);
  await page.locator(selecteur).click();
  await pause(page, attente);
};

const TRACK = {
  menu: menuT,
  campagne: async (page, base) => {
    await page.goto(`${base}/?menu&campagne&debug&shake=0&quality=2&api=demo`);
    await page.waitForSelector("#campagne-courir", { state: "visible", timeout: 180_000 });
    await pause(page, 6000);
  },
  course: courseT("campagne=1-1", 900),
  arrivee: arriveeT("campagne=1-1", CODE_CAMPAGNE),
  "arrivee-jour": arriveeT("home=0", CODE_JOUR),
  jour: async (page, base) => {
    await page.goto(`${base}/?home=1&parcours=0&debug&shake=0&quality=2&api=demo`);
    await page.waitForSelector("#home-daily", { state: "visible", timeout: 180_000 });
    await pause(page, 6000);
  },
  classement: clicT("#menu-classement"),
  pause: async (page, base) => {
    await courseT("campagne=1-1", 600)(page, base);
    await page.evaluate(() => window.__cdj.manual(false));
    await page.keyboard.press("p");
    await pause(page, 2500);
  },
  reglages: clicT("#menu-reglages"),
  garage: clicT("#menu-garage", 7000),
};
// Les mêmes courses sous d'autres ciels : seul le décor sert (contraste du bandeau).
const TRACK_FONDS = { "course-canyon": courseT("home=0&theme=canyon", 280), "course-nuit": courseT("home=0&theme=nuit", 280) };

// ——— Jump ———
// Les commandes tactiles de Jump : forcées sur la taille téléphone.
const tactile = (page) => (page.viewportSize().width < 1000 ? "&touch=1" : "");
const pretJ = (page) => page.waitForFunction(() => ["ready", "playing"].includes(window.__jump?.phase ?? ""), undefined, { timeout: 180_000 });
const menuJ = async (page, base) => {
  await page.goto(`${base}/?menu&debug&api=demo`);
  await page.waitForSelector("#menu-campagne", { state: "visible", timeout: 180_000 });
  await pause(page, 6000);
};
const clicJ = (selecteur, attente = 4000) => async (page, base) => {
  await menuJ(page, base);
  await page.locator(selecteur).click();
  await pause(page, attente);
};
/** Un niveau joué pas à pas par sa preuve jusqu'à `part` de sa longueur. */
const courseJ = (adresse, part) => async (page, base) => {
  await page.goto(`${base}/?debug&pieces=off&api=demo&${adresse}${tactile(page)}`);
  await pretJ(page);
  await page.evaluate((p) => {
    const j = window.__jump;
    j.manual(true);
    j.restart();
    const n = j.autoplay();
    j.advance(Math.round(n * p));
  }, part);
  await pause(page, 1500);
};
const arriveeJ = (adresse) => async (page, base) => {
  await page.goto(`${base}/?debug&pieces=off&api=demo&${adresse}${tactile(page)}`);
  await pretJ(page);
  await page.evaluate(() => {
    const j = window.__jump;
    j.manual(true);
    j.restart();
    const n = j.autoplay();
    for (let t = 0; t <= n + 10 && j.phase !== "carnage" && j.phase !== "finished"; t++) j.advance(1);
    if (j.phase === "carnage") { j.input(0); j.advance(1); j.input(2); j.advance(1); j.input(null); }
    j.manual(false);
  });
  await pause(page, 5000);
};

const JUMP = {
  menu: menuJ,
  campagne: clicJ("#menu-campagne"),
  course: courseJ("campagne=1-1", 0.45),
  arrivee: arriveeJ("campagne=1-1"),
  "arrivee-jour": arriveeJ(`seed=${JOUR}&accueil=0`),
  jour: async (page, base) => {
    await page.goto(`${base}/?debug&api=demo&accueil=1`);
    await page.waitForFunction(() => window.__jump?.home.ready === true, undefined, { timeout: 180_000 });
    await pause(page, 3000);
    const aide = page.locator("#help-close");
    if (await aide.isVisible()) await aide.click();
    await pause(page, 3000);
  },
  classement: clicJ("#menu-classement"),
  pause: async (page, base) => {
    await courseJ("campagne=1-1", 0.3)(page, base);
    await page.evaluate(() => window.__jump.manual(false));
    await page.keyboard.press("p");
    await pause(page, 2500);
  },
  reglages: clicJ("#menu-reglages"),
  look: clicJ("#menu-look", 5000),
};
const JUMP_FONDS = { "course-desert": courseJ("seed=2027-01-05&theme=desert&accueil=0", 0.4), "course-glace": courseJ("seed=2027-01-05&theme=glace&accueil=0", 0.4), "course-nuit": courseJ("seed=2027-01-05&theme=nuit&accueil=0", 0.36) };

for (const jeu of jeux) {
  const [ecrans, fonds] = jeu === "track" ? [TRACK, TRACK_FONDS] : [JUMP, JUMP_FONDS];
  for (const [nom, scenario] of Object.entries(ecrans)) {
    if (seuls && !seuls.includes(nom)) continue;
    for (const appareil of ["pc", "tel"]) for (const langue of ["en", "fr"]) await capture(jeu, nom, appareil, langue, scenario);
  }
  for (const [nom, scenario] of Object.entries(fonds)) {
    if (seuls && !seuls.includes(nom)) continue;
    for (const appareil of ["pc", "tel"]) await capture(jeu, `fond-seul-${nom}`, appareil, "en", scenario);
  }
}
await navigateur.close();
