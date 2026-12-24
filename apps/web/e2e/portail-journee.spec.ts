import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { formatDay } from "@cdj/sim";
import { courseJump, courseTrack } from "./courses";
import { expect as baseExpect, hasWebGL, newClockedContext, newContextAt, test, TODAY, type BrowserContext, type Page } from "./fixtures";
import { startSite } from "./domaine-serveurs";
import { auditAxe } from "./axe";

// Lot I3 (plateforme, phase 3) : la journée partagée.
//   - le portail à partir du 23/10/2026 : « Journée n° 2 » à droite de la date, les deux tuiles (Série, Classement du jour), « Partager ma journée » et la
//     ligne qu'il enverra (copie dans le presse-papiers quand `navigator.share` manque, texte exact), FR et EN ; **une seule requête** au chargement ;
//   - un joueur neuf : la tuile invite à jouer, pas de bouton de partage ;
//   - la page `/classement/` : le haut du classement, ta ligne surlignée (dans le haut, et hors du haut), trois vues au chrono (Cumulé, Track, Jump), la médaille de chaque jeu, un jour passé
//     (« ‹ Veille », « Lendemain › » jamais au-delà d'aujourd'hui) ;
//   - « Jeu suivant du jour » à l'arrivée de chaque jeu, de Track vers Jump et de Jump vers Track, puis « Journée parfaite ! » (les vrais jeux, le vrai
//     serveur, le site assemblé comme Firebase Hosting le sert) ;
//   - lot I6 : la passe d'accessibilité (axe, e2e/axe.ts) sur le portail plein, le profil commun et le classement du jour, en français et en anglais.
// Captures (portrait 390 × 844, paysage 844 × 390) jointes au rapport ; avec `CAPTURES=1`, écrites dans docs/plateforme/lots/img/ (`lot-I3-*.png`).
// Serveurs lancés ici (ports réservés à ce fichier) : sites 4182 (le 24/10, recette garnie) et 4183 (le 20/10, base vide), API 8797 et 8798.
test.describe.configure({ mode: "serial" });
test.setTimeout(150_000);
const expect = baseExpect.configure({ timeout: 25_000 });

/** Lot U1 : le choix de langue n'est plus dans la barre d'un téléphone (il est dans le profil, charte rév. 19) : un clic de langue sur l'accueil se fait sur une fenêtre de 760 px au moins, puis la fenêtre revient. */
async function choisirLangue(page: Page, langue: "fr" | "en"): Promise<void> {
  const vue = page.viewportSize();
  const etroite = !!vue && vue.width < 760;
  if (etroite) await page.setViewportSize({ width: 800, height: vue!.height });
  await page.locator(`.dj-choix-langue [data-langue="${langue}"]`).click();
  if (etroite) await page.setViewportSize(vue!);
}

const ROOT = resolve("../..");
const PORTRAIT = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const PAYSAGE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
const CAPTURES = process.env.CAPTURES ? join(ROOT, "docs/plateforme/lots/img") : null;
const DEMO_ID = "de30de30de30de30de30de30de30de30";
/** Le 24/10/2026, midi UTC : la journée n° 2 de Du Jour. */
const T24 = Date.parse("2026-10-24T12:00:00Z");
const SITE_24 = "http://localhost:4182";
const SITE_20 = "http://localhost:4183";

let tmp = "";
const servers: Server[] = [];
const apis: ChildProcess[] = [];

/** Lance le vrai serveur (`dist/server.mjs`) sur `port`, avec la base `db` et l'horloge réglée pour valoir `instant` maintenant. */
async function api(port: number, db: string, instant?: number): Promise<void> {
  const offset = instant === undefined ? process.env.E2E_CLOCK_OFFSET_MS : String(instant - Date.now());
  const child = spawn("node", ["../api/dist/server.mjs"], {
    env: { ...process.env, PORT: String(port), DB_PATH: db, ALLOW_ORIGIN: "*", NODE_NO_WARNINGS: "1", TEST_CLOCK_OFFSET_MS: offset },
    stdio: "ignore",
  });
  apis.push(child);
  for (let i = 0; i < 100; i++) {
    if (await fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`serveur ${port} injoignable`);
}

test.beforeAll(async () => {
  test.setTimeout(420_000);
  for (const app of ["web", "jump"]) if (!existsSync(join(ROOT, "apps", app, "dist", "index.html"))) throw new Error(`apps/${app} n'est pas construit : npm run build`);
  tmp = mkdtempSync(join(tmpdir(), "portail-journee-"));
  // Le site comme sur la recette et les aperçus : portail (vitrine et lien de démonstration compris), DailyTrack sous /track/, DailyJump sous /jump/.
  execFileSync("node", ["scripts/site.mjs", "site", "--sortie", join(tmp, "site")], { cwd: ROOT, stdio: "inherit" });
  // La recette garnie le 24/10 : le joueur « Démo » et la vingtaine de joueurs du classement du jour (le vrai `recette:seed`, rejoué par le vrai serveur).
  execFileSync("npm", ["run", "recette:seed", "--", "--demo-seulement", "--classement", "--today", "2026-10-24"], {
    cwd: ROOT,
    env: { ...process.env, ENVIRONMENT: "recette", DB_PATH: join(tmp, "recette-24.sqlite"), TURSO_DATABASE_URL: "" },
    stdio: "inherit",
  });
  await api(8797, join(tmp, "recette-24.sqlite"), T24);
  await api(8798, ":memory:");
  servers.push(await startSite(join(tmp, "site"), 4182, 8797), await startSite(join(tmp, "site"), 4183, 8798));
  if (CAPTURES) mkdirSync(CAPTURES, { recursive: true });
});

test.afterAll(async () => {
  await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
  for (const a of apis) a.kill();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

/** Capture jointe au rapport (et écrite pour le README avec CAPTURES=1). */
async function capture(page: Page, nom: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ fullPage: true, ...(CAPTURES ? { path: join(CAPTURES, `lot-I3-${nom}.png`) } : {}) });
  await test.info().attach(nom, { body: png, contentType: "image/png" });
}

/**
 * Les requêtes `/api/…` faites par la page. **Les images d'avatar (`/api/avatars/<empreinte>`) n'en sont pas** : ce sont des fichiers immuables que le navigateur télécharge pour afficher la photo d'un joueur
 * (l'accueil montre celle de tes amis, lot « avatars de l'accueil », 09/11/2026), pas des appels de données — « une seule requête à l'API » reste vrai. Mais une image ne doit **jamais** porter l'identifiant
 * du joueur : si elle le porte, elle est comptée ici et le test échoue.
 */
function requetesApi(page: Page): { url: string; joueur: string | null }[] {
  const vues: { url: string; joueur: string | null }[] = [];
  page.on("request", (r) => {
    const chemin = new URL(r.url()).pathname;
    if (!chemin.startsWith("/api/")) return;
    const joueur = r.headers()["x-player-id"] ?? null;
    if (chemin.startsWith("/api/avatars/") && r.method() === "GET" && joueur === null) return; // une image d'avatar, sans identité : pas un appel de l'API
    vues.push({ url: chemin, joueur });
  });
  return vues;
}

/** Pas de feuille de partage (comme un ordinateur sans `navigator.share`) : le presse-papiers est simulé et garde ce qu'on lui confie dans `window.__copied`. */
async function sansFeuilleDePartage(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const w = window as unknown as { __copied?: string };
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => void (w.__copied = t) } });
  });
}

/** Ce que le serveur dit du joueur de démonstration à cet instant (la vérité des attentes ci-dessous). */
async function jourDeDemo(): Promise<{ journee: number; joueur: { serie: number; cumulMs: number | null; rangDuJour: number | null; classesDuJour: number | null; aujourdhuiParfaite: boolean; jeuxDuJour?: string[] }; jeux: { etat: { statut: string; medaille?: string | null } }[] }> {
  const r = await fetch("http://127.0.0.1:8797/api/portail/jour", { headers: { "X-Player-Id": DEMO_ID } });
  return (await r.json()) as never;
}
const EMOJI: Record<string, string> = { author: "💎", gold: "🥇", silver: "🥈", bronze: "🥉" };
const rangFr = (n: number) => (n === 1 ? "1er" : `${n}e`);
const rangEn = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;

test("portail du 24/10 (journée n° 2) : la date et la journée, les deux tuiles, « Partager ma journée » et sa ligne ; une seule requête ; FR et EN", async ({ browser }) => {
  const demo = await jourDeDemo();
  expect(demo.journee).toBe(2);
  expect(demo.joueur.rangDuJour).not.toBeNull();
  const medailleTrack = demo.jeux[0]!.etat.medaille ?? null;
  expect(demo.jeux[1]!.etat.statut).toBe("en_cours"); // Jump en cours
  // Lot F1 : le joueur de démonstration a Track en favori (pas Jump) : la ligne ne cite que mes jeux — Track fini, donc la journée parfaite (⭐) ; aucun nom de jeu dans la ligne.
  expect(demo.joueur.jeuxDuJour).toEqual(["track"]);
  const ligne = `Du Jour #2 — ${medailleTrack ? EMOJI[medailleTrack] : "✅"} — 🔥 ${demo.joueur.serie} ⭐`;

  const context = await newContextAt(browser, T24, { ...PORTRAIT, locale: "fr-FR" });
  await sansFeuilleDePartage(context);
  const page = await context.newPage();
  const vues = requetesApi(page);
  await page.goto(`${SITE_24}/?demo=joueur`);
  await expect(page.locator('[data-jeu="track"] .portail-statut')).toHaveAttribute("data-statut", "fini");
  // Lot U1 : « Journée n° 2 » sous la date, dans le fronton, alignée à gauche avec elle.
  await expect(page.locator("#date")).toHaveText("Samedi 24 octobre");
  await expect(page.locator("#journee")).toHaveText("Journée n° 2");
  const [d, j] = await Promise.all([page.locator("#date").boundingBox(), page.locator("#journee").boundingBox()]);
  expect(j!.y).toBeGreaterThan(d!.y + d!.height - 1);
  expect(Math.abs(j!.x - d!.x)).toBeLessThan(2);
  // Les deux tuiles côte à côte : Série et Classement du jour (sa place, son temps cumulé).
  await expect(page.locator("#serie .dj-tuile__valeur")).toHaveText(`${demo.joueur.serie} jours`);
  await expect(page.locator("#classement .dj-tuile__legende")).toHaveText("Classement du jour");
  await expect(page.locator("#classement .dj-tuile__valeur")).toHaveText(rangFr(demo.joueur.rangDuJour!));
  // Lot A1 : Track fini, Jump en cours → pas de temps cumulé, mais sa place et le jeu à finir pour l'avoir.
  expect(demo.joueur.cumulMs).toBeNull();
  await expect(page.locator("#classement .dj-tuile__sous-texte")).toHaveText("Finis Jump pour le cumul");
  const [a, b] = await Promise.all([page.locator("#serie").boundingBox(), page.locator("#classement").boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1);
  expect(b!.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator("#classement")).toHaveAttribute("href", "classement/");
  // Le bouton de partage et la ligne qu'il enverra (JetBrains Mono), sous les tuiles.
  const partager = page.locator("#partager");
  await expect(partager).toHaveText("Partager ma journée");
  await expect(partager).toHaveClass(/dj-bouton--secondaire/); // lot U7 : seules les grandes cartes des jeux du jour portent le bouton rouge
  expect((await partager.boundingBox())!.height).toBeGreaterThanOrEqual(46);
  // Lot C1 : la ligne n'est plus affichée sous le bouton (il la copie ou la partage tout seul) ; « Un bug ? Une idée ? » est un vrai bouton, visible, juste dessous.
  await expect(page.locator("#partage-apercu")).toHaveCount(0);
  const retours = page.locator("#retours");
  await expect(retours).toHaveText("Un bug ? Une idée ?");
  await expect(retours).toHaveClass(/dj-bouton--secondaire/);
  expect((await retours.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect((await retours.boundingBox())!.y).toBeGreaterThan((await partager.boundingBox())!.y);
  // Une seule requête à l'API au chargement, avec l'identifiant en en-tête (jamais dans l'adresse).
  await page.waitForTimeout(1500);
  expect(vues).toEqual([{ url: "/api/portail/jour", joueur: DEMO_ID }]);
  await capture(page, "portail-plein-portrait-fr");
  // Pas de feuille de partage : la ligne est copiée, avec un message de confirmation du catalogue.
  await partager.click();
  await expect(page.locator("#partage-message")).toHaveText("Ligne copiée : colle-la où tu veux.");
  expect(await page.evaluate(() => (window as unknown as { __copied?: string }).__copied)).toBe(`${ligne}\n${SITE_24}/`);
  expect(vues).toHaveLength(1); // partager ne relit rien

  await choisirLangue(page, "en");
  await expect(page.locator("#journee")).toHaveText("Day #2");
  await expect(page.locator("#date")).toHaveText("Saturday, October 24");
  await expect(page.locator("#classement .dj-tuile__legende")).toHaveText("Today's leaderboard");
  await expect(page.locator("#classement .dj-tuile__valeur")).toHaveText(rangEn(demo.joueur.rangDuJour!));
  await expect(page.locator("#classement .dj-tuile__sous-texte")).toHaveText("Finish Jump for the combined time");
  await expect(partager).toHaveText("Share my day");
  await expect(retours).toHaveText("Found a bug? Got an idea?");
  await capture(page, "portail-plein-portrait-en");
  await partager.click();
  await expect(page.locator("#partage-message")).toHaveText("Line copied: paste it wherever you like.");
  expect(vues).toHaveLength(1);

  // Paysage : les deux cartouches côte à côte, puis les tuiles, rien ne déborde.
  const paysage = await (await newContextAt(browser, T24, { ...PAYSAGE, locale: "fr-FR" })).newPage();
  await paysage.goto(`${SITE_24}/?demo=joueur`);
  await expect(paysage.locator("#classement")).toBeVisible();
  expect(await paysage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await capture(paysage, "portail-plein-paysage-fr");
  await choisirLangue(paysage, "en");
  await expect(paysage.locator("#journee")).toHaveText("Day #2");
  await capture(paysage, "portail-plein-paysage-en");
});

// Lot U7 : hors « Régression » (elle tourne dans la CI d'une PR) : l'accueil et les mentions, dans les deux ambiances.
for (const colorScheme of ["light", "dark"] as const) {
  test(`accessibilité (axe) de l'accueil et des mentions, ambiance ${colorScheme === "dark" ? "nuit" : "claire"} (lot U7)`, async ({ browser }) => {
    const page = await (await newContextAt(browser, T24, { ...PORTRAIT, locale: "fr-FR", colorScheme })).newPage();
    await page.goto(`${SITE_24}/?demo=joueur`);
    await expect(page.locator('[data-jeu="track"] .portail-statut')).toHaveAttribute("data-statut", "fini");
    await auditAxe(page, `accueil-${colorScheme}`);
    await page.goto(`${SITE_24}/mentions-legales/`);
    await auditAxe(page, `mentions-${colorScheme}`);
  });
}

// Lot U7 : la nuit suit le réglage de l'appareil (colorScheme) ; la passe se fait dans les deux ambiances.
for (const [langue, locale, colorScheme] of [["fr", "fr-FR", "light"], ["en", "en-US", "light"], ["fr", "fr-FR", "dark"]] as const) {
  test(`lot I6 : accessibilité (axe) du portail plein, du profil commun et du classement du jour (${langue}, ${colorScheme})`, { tag: "@regression" }, async ({ browser }) => {
    const context = await newContextAt(browser, T24, { ...PORTRAIT, locale, colorScheme });
    const page = await context.newPage();
    await page.goto(`${SITE_24}/?demo=joueur`);
    await expect(page.locator('[data-jeu="track"] .portail-statut')).toHaveAttribute("data-statut", "fini");
    await expect(page.locator("html")).toHaveAttribute("lang", langue);
    await auditAxe(page, `portail-${langue}-${colorScheme}`);
    await page.goto(`${SITE_24}/profil/`);
    await expect(page.locator("#pseudo-actuel")).not.toHaveText("—");
    await expect(page.locator("#code")).toBeVisible();
    await auditAxe(page, `profil-${langue}-${colorScheme}`);
    await page.goto(`${SITE_24}/classement/`);
    await expect(page.locator("#classement-liste li")).not.toHaveCount(0);
    await auditAxe(page, `classement-${langue}-${colorScheme}`);
    // Lot U8b : les chiffres 1, 2, 3 sur les photos du podium se lisent (4,5:1 sur leur métal), dans les deux ambiances.
    const pastilles = await page.locator(".classement-podium:not(.classement-podium--petit) .classement-badge").evaluateAll((l) =>
      l.map((b) => {
        const s = getComputedStyle(b);
        const lum = (c: string) => {
          const [r, v, bl] = c.match(/[\d.]+/g)!.slice(0, 3).map((n) => (Number(n) / 255 <= 0.03928 ? Number(n) / 255 / 12.92 : ((Number(n) / 255 + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r! + 0.7152 * v! + 0.0722 * bl!;
        };
        const [clair, fonce] = [lum(s.color), lum(s.backgroundColor)].sort((x, y) => y - x);
        return (clair! + 0.05) / (fonce! + 0.05);
      }),
    );
    expect(pastilles.length).toBeGreaterThan(0);
    for (const c of pastilles) expect(c).toBeGreaterThanOrEqual(4.5);
  });
}

test("avant le 23/10 : aucun numéro de journée, et la ligne partagée dit « Du Jour » sans numéro", { tag: "@regression" }, async ({ browser }) => {
  // Le même serveur (le 24/10) mais un téléphone resté au 22/10 ne change rien : le numéro vient du serveur. Ici, le site du 20/10 (base vide) : pas de journée.
  const page = await (await newClockedContext(browser, { ...PORTRAIT, locale: "fr-FR" })).newPage();
  await page.goto(`${SITE_20}/`);
  await expect(page.locator("#date")).toHaveText("Mardi 20 octobre");
  await expect(page.locator("#journee")).toHaveCount(0);
});

test("joueur neuf : la tuile invite à jouer (aucun chiffre inventé), pas de bouton de partage ; la requête ne porte aucun identifiant", { tag: "@regression" }, async ({ browser }) => {
  for (const [nom, options] of [["portrait", PORTRAIT], ["paysage", PAYSAGE]] as const) {
    for (const langue of ["fr", "en"] as const) {
      const page = await (await newContextAt(browser, T24, { ...options, locale: langue === "fr" ? "fr-FR" : "en-US" })).newPage();
      const vues = requetesApi(page);
      await page.goto(`${SITE_24}/`);
      await expect(page.locator("#journee")).toHaveText(langue === "fr" ? "Journée n° 2" : "Day #2");
      await expect(page.locator("#classement .dj-tuile__valeur")).toHaveText("—");
      await expect(page.locator("#classement .dj-tuile__sous-texte")).toHaveText(langue === "fr" ? "Finis un jeu pour entrer au classement" : "Finish a game to enter the leaderboard");
      await expect(page.locator("#serie")).toHaveCount(0);
      await expect(page.locator("#partager")).toHaveCount(0);
      expect(vues).toEqual([{ url: "/api/portail/jour", joueur: null }]);
      await capture(page, `portail-neuf-${nom}-${langue}`);
    }
  }
});

test("un joueur connu qui n'a encore fini aucun jeu aujourd'hui : la tuile l'invite à jouer, pas de bouton de partage, la série reste là", { tag: "@regression" }, async ({ browser }) => {
  const context = await newContextAt(browser, T24, { ...PORTRAIT, locale: "fr-FR" });
  await context.addInitScript(() => {
    localStorage.setItem("cdj:player", "0123456789abcdef0123456789abcdef");
    localStorage.setItem("cdj:name", "Kiwi");
  });
  // Réponse fabriquée : un joueur du serveur sans jeu fini aujourd'hui (rang et points : rien).
  await context.route("**/api/portail/jour", async (route) => {
    const vrai = (await (await route.fetch()).json()) as { jeux: Record<string, unknown>[] };
    const corps = { ...vrai, jeux: vrai.jeux.map((j) => ({ ...j, etat: { statut: "pas_joue" } })), joueur: { pseudo: "Kiwi", serie: 3, aProlonger: true, journeesParfaites: 0, aujourdhuiParfaite: false, cumulMs: null, rangDuJour: null, classesDuJour: null } };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) });
  });
  const page = await context.newPage();
  await page.goto(`${SITE_24}/`);
  await expect(page.locator("#serie .dj-tuile__valeur")).toHaveText("3 jours");
  await expect(page.locator("#classement .dj-tuile__valeur")).toHaveText("—");
  await expect(page.locator("#classement .dj-tuile__sous-texte")).toHaveText("Finis un jeu pour entrer au classement");
  await expect(page.locator("#partager")).toHaveCount(0);
});

/** Une réponse du classement fabriquée : 50 joueurs au haut, et ta ligne à la 57ᵉ place (hors du haut). Seul but : montrer la mise en page, à la place du serveur. */
function classementFabrique(): unknown {
  const medailles = ["author", "gold", "silver", "bronze", null] as const;
  const ligne = (i: number, moi = false) => ({
    rang: i,
    pseudo: moi ? "Démo" : `Joueur ${i}`,
    tempsMs: i % 4 === 0 ? null : 60_000 + i * 1_000,
    complet: i % 4 !== 0,
    resultats: { cdj: { rang: i, tempsMs: 30_000 + i * 500, medaille: medailles[i % 5]! }, jump: i % 4 === 0 ? null : { rang: i + 1, tempsMs: 30_000 + i * 500, medaille: medailles[(i + 2) % 5]! } },
  });
  return {
    date: "2026-10-24",
    journee: 2,
    ouvert: true,
    vue: "cumul",
    jeux: [
      { jeu: "cdj", site: "track", nom: "Track" },
      { jeu: "jump", site: "jump", nom: "Jump" },
    ],
    classes: 212,
    top: Array.from({ length: 50 }, (_, i) => ligne(i + 1)),
    moi: { ...ligne(57, true), classes: 212 },
  };
}

for (const [nom, options] of [["portrait", PORTRAIT], ["paysage", PAYSAGE]] as const) {
  test(`/classement/ (${nom}) : le haut, ta ligne surlignée, la médaille de chaque jeu ; ta ligne hors du haut ; FR et EN`, { tag: "@regression" }, async ({ browser }) => {
    const demo = await jourDeDemo();
    const context = await newContextAt(browser, T24, { ...options, locale: "fr-FR" });
    const page = await context.newPage();
    // L'identité de démonstration, puis la tuile mène à la page.
    await page.goto(`${SITE_24}/?demo=joueur`);
    await expect(page.locator("#classement .dj-tuile__valeur")).toHaveText(rangFr(demo.joueur.rangDuJour!));
    await page.locator("#classement").click();
    await expect(page).toHaveURL(`${SITE_24}/classement/`);
    await expect(page.locator("#classement-liste li")).not.toHaveCount(0);
    const vues = requetesApi(page); // la page est chargée : on compte ce que fait un nouveau chargement
    await page.reload();
    await expect(page.locator("#classement-liste li")).not.toHaveCount(0);
    await expect(page).toHaveTitle("Classement du jour");
    await expect(page.locator("h1")).toHaveText("Classements");
    // Le haut du classement : tous les classés de la recette garnie (moins de 50), dans l'ordre des places.
    const total = demo.joueur.classesDuJour!;
    await expect(page.locator("#classement-compte")).toHaveText(`${total} joueurs classés`);
    await expect(page.locator("#classement-liste li")).toHaveCount(total);
    const rangs = await page.locator("#classement-liste li").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-rang"))));
    expect(rangs).toEqual(Array.from({ length: total }, (_, i) => i + 1));
    // Ta ligne : une seule, surlignée (moutarde, « Toi »), à la place du serveur, avec ton pseudo ; la médaille de chaque jeu est dite en toutes lettres.
    const moi = page.locator('#classement-liste li[data-moi="oui"]');
    await expect(moi).toHaveCount(1);
    await expect(moi).toHaveAttribute("data-rang", String(demo.joueur.rangDuJour));
    await expect(moi.locator(".classement-pseudo")).toContainText("Démo");
    await expect(moi.locator(".classement-toi")).toHaveText("Toi");
    await expect(moi.locator(".classement-temps")).toContainText("pas fini"); // un seul jeu fini : pas de temps cumulé (lot A1)
    expect(await moi.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(232, 178, 58)"); // --dj-moutarde
    await expect(moi.locator('[data-jeu="cdj"]')).toContainText(medailleTrackNom(demo));
    await expect(moi.locator('[data-jeu="jump"]')).toContainText("pas fini"); // Jump en cours : pas de médaille, dit en texte
    // Chaque ligne dit le nom de ses médailles (la couleur seule ne porte rien) ; les cibles tactiles (précédent / suivant) font 44 px.
    const sansNom = await page.locator("#classement-liste .dj-medaille").evaluateAll((els) => els.filter((e) => !(e.getAttribute("aria-label") ?? "").includes(":")).length);
    expect(sansNom).toBe(0);
    for (const id of ["#veille", "#lendemain"]) expect((await page.locator(id).boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Une requête par jour affiché, avec l'identifiant en en-tête.
    expect(vues.filter((v) => v.url === "/api/portail/classement")).toEqual([{ url: "/api/portail/classement", joueur: DEMO_ID }]);
    await capture(page, `classement-${nom}-fr`);
    await choisirLangue(page, "en");
    await expect(page.locator("h1")).toHaveText("Leaderboards");
    await expect(page.locator("#classement-compte")).toHaveText(`${total} players ranked`);
    await expect(moi.locator(".classement-toi")).toHaveText("You");
    await expect(page.locator("#veille")).toHaveText("‹ Previous day");
    await capture(page, `classement-${nom}-en`);
    await choisirLangue(page, "fr");

    // Ta ligne hors du haut : séparée par « … », à sa vraie place (57ᵉ sur 212), surlignée. (Réponse fabriquée : la recette n'a pas 50 classés.)
    await page.route("**/api/portail/classement*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(classementFabrique()) }));
    await page.reload();
    await expect(page.locator("#classement-liste li")).toHaveCount(50);
    await expect(page.locator("#classement-moi li")).toHaveCount(1); // ta ligne, à part
    await expect(page.locator("#classement-compte")).toHaveText("212 joueurs classés");
    const horsHaut = page.locator("#classement-moi");
    await expect(horsHaut.locator('li[data-moi="oui"]')).toHaveAttribute("data-rang", "57");
    await expect(horsHaut.locator(".classement-rang")).toHaveText("57");
    await expect(horsHaut.locator(".classement-coupure")).toHaveText("…");
    await expect(page.locator('#classement-liste li[data-moi="oui"]')).toHaveCount(0); // pas dans le haut
    await capture(page, `classement-hors-haut-${nom}-fr`);
    await choisirLangue(page, "en");
    await expect(horsHaut.locator(".classement-toi")).toHaveText("You");
    await capture(page, `classement-hors-haut-${nom}-en`);
  });
}

/** Le nom de la médaille de Track de la démonstration, tel que la page le dit (« Or », « Diamant »…, « Fini » sans médaille). */
function medailleTrackNom(demo: Awaited<ReturnType<typeof jourDeDemo>>): string {
  const m = demo.jeux[0]!.etat.medaille ?? null;
  return m ? ({ author: "Diamant", gold: "Or", silver: "Argent", bronze: "Bronze" } as Record<string, string>)[m]! : "Fini";
}

/** Les pseudos d'une vue, dans l'ordre, tels que le serveur les rend (la vérité des attentes de la page). */
async function ordreDuServeur(vue: string): Promise<string[]> {
  const r = await fetch(`http://127.0.0.1:8797/api/portail/classement?vue=${vue}`);
  return ((await r.json()) as { top: { pseudo: string }[] }).top.map((l) => l.pseudo);
}
const ordreDeLaPage = (page: Page) => page.locator("#classement-liste .classement-pseudo").evaluateAll((els) => els.map((e) => (e.firstChild?.textContent ?? "").trim()));

test("/classement/ : les onglets Cumulé · Track · Jump changent l'ordre, la séparation « Un jeu sur deux » n'est qu'au cumul, la vue est dans l'adresse (?vue=) et un lien ouvre la bonne vue", async ({ browser }) => {
  const [cumul, track, jump] = await Promise.all([ordreDuServeur("cumul"), ordreDuServeur("track"), ordreDuServeur("jump")]);
  expect(cumul.length).toBeGreaterThanOrEqual(10);
  expect(track).not.toEqual(cumul); // les vues classent autrement : c'est leur raison d'être
  expect(jump).not.toEqual(track);
  const context = await newContextAt(browser, T24, { ...PORTRAIT, locale: "fr-FR" });
  const page = await context.newPage();
  await page.goto(`${SITE_24}/?demo=joueur`);
  await expect(page.locator("#classement .dj-tuile__valeur")).not.toHaveText("—");
  await page.locator("#classement").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/`);
  // Le cumul par défaut : trois onglets, celui du cumul choisi ; les joueurs qui ont tout fini d'abord, puis « Un jeu sur deux ».
  const onglets = page.locator('[role="tab"]');
  await expect(onglets).toHaveText(["Cumulé", "Track", "Jump"]);
  await expect(page.locator("#vue-cumul")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#classement-liste li")).toHaveCount(cumul.length);
  expect(await ordreDeLaPage(page)).toEqual(cumul);
  await expect(page.locator("#classement-separation")).toHaveText("Un jeu sur deux");
  await expect(page.locator("#classement-liste li").first().locator(".classement-temps")).not.toContainText("pas fini");
  await capture(page, "classement-cumul-portrait-fr");
  // Track : l'ordre du jeu, sans séparation, la vue est dans l'adresse.
  await page.locator("#vue-track").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/?vue=track`);
  await expect(page.locator("#vue-track")).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => ordreDeLaPage(page)).toEqual(track);
  await expect(page.locator("#classement-separation")).toHaveCount(0);
  await expect(page.locator("#vue-track")).toBeFocused();
  await capture(page, "classement-track-portrait-fr");
  // Jump au clavier (flèche droite), puis un lien direct vers cette vue.
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(`${SITE_24}/classement/?vue=jump`);
  await expect.poll(() => ordreDeLaPage(page)).toEqual(jump);
  await capture(page, "classement-jump-portrait-fr");
  await page.goto(`${SITE_24}/classement/?vue=jump`);
  await expect(page.locator("#vue-jump")).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => ordreDeLaPage(page)).toEqual(jump);
  // La vue suit le jour passé, et le retour au cumul efface la vue de l'adresse.
  await page.locator("#veille").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/?date=2026-10-23&vue=jump`);
  await page.locator("#vue-cumul").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/?date=2026-10-23`);
  // Une vue qui n'existe pas dans l'adresse : le cumul.
  await page.goto(`${SITE_24}/classement/?vue=points`);
  await expect(page.locator("#vue-cumul")).toHaveAttribute("aria-selected", "true");
  // Anglais : les noms des onglets et de la séparation.
  await choisirLangue(page, "en");
  await expect(onglets).toHaveText(["Combined", "Track", "Jump"]);
  await expect(page.locator("#classement-separation")).toHaveText("One game out of two");
  await capture(page, "classement-cumul-portrait-en");
});

test("un jour passé dans /classement/ : « ‹ Veille » et « Lendemain › », jamais au-delà d'aujourd'hui ni avant la journée n° 1 (lot R8)", { tag: "@regression" }, async ({ browser }) => {
  const context = await newContextAt(browser, T24, { ...PORTRAIT, locale: "fr-FR" });
  const page = await context.newPage();
  await page.goto(`${SITE_24}/?demo=joueur`);
  await expect(page.locator('[data-jeu="track"] .portail-statut')).toHaveAttribute("data-statut", "fini");
  await page.goto(`${SITE_24}/classement/`);
  await expect(page.locator("#classement-liste li")).not.toHaveCount(0);
  await expect(page.locator("#classement-date")).toHaveText("Samedi 24 octobre");
  // Aujourd'hui : on ne va pas plus loin.
  await expect(page.locator("#lendemain")).toBeDisabled();
  await expect(page.locator("#veille")).toBeEnabled();
  await expect(page.locator(".classement-ferme")).toHaveCount(0);
  const aujourdhui = await page.locator("#classement-compte").innerText();
  // La veille : un classement figé, lisible, avec les médailles de chaque jeu ; l'adresse garde le jour.
  await page.locator("#veille").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/?date=2026-10-23`);
  await expect(page.locator("#classement-date")).toHaveText("Vendredi 23 octobre");
  await expect(page.locator("#classement-compte")).toContainText("Jour terminé : ce classement est figé.");
  await expect(page.locator("#classement-liste li")).not.toHaveCount(0);
  // Lot U2 : les médailles par jeu sont des colonnes à partir de 680 px de large ; en portrait sur téléphone elles sont dans la ligne mais masquées.
  await expect(page.locator("#classement-liste .dj-medaille").first()).toBeAttached();
  await expect(page.locator("#lendemain")).toBeEnabled();
  await expect(page.locator('#classement-liste li[data-moi="oui"]')).toHaveCount(1); // Démo avait fini Track ce jour-là (sa série)
  await capture(page, "classement-jour-passe-portrait-fr");
  // Recharger garde le jour ; « Lendemain › » revient à aujourd'hui (l'adresse perd le paramètre).
  await page.reload();
  await expect(page.locator("#classement-date")).toHaveText("Vendredi 23 octobre");
  await page.locator("#lendemain").click();
  await expect(page).toHaveURL(`${SITE_24}/classement/`);
  await expect(page.locator("#classement-compte")).toHaveText(aujourdhui);
  // Lot R8 : les archives commencent à la journée n° 1 (ici le 23/10, épinglé par playwright.config.ts) : « ‹ Veille » est éteint ce jour-là…
  await page.goto(`${SITE_24}/classement/?date=2026-10-23`);
  await expect(page.locator("#classement-date")).toHaveText("Vendredi 23 octobre");
  await expect(page.locator("#veille")).toBeDisabled();
  // …et un jour d'avant le lancement, demandé par l'adresse, est refusé par le serveur (code `unknown_day`), dit clairement.
  await page.goto(`${SITE_24}/classement/?date=2026-10-14`);
  await expect(page.locator("#classement-etat")).toHaveText("Ce jour n'a pas de classement.");
  // Un jour futur dans l'adresse : refusé par le serveur, dit clairement, rien de cassé.
  await page.goto(`${SITE_24}/classement/?date=2026-12-31`);
  await expect(page.locator("#classement-etat")).toHaveText("Ce jour n'a pas de classement.");
});

// --- « Jeu suivant du jour » à l'arrivée de chaque jeu (les vrais jeux, le vrai serveur du 20/10, base vide) ------------------------------
// Lot R9 : le serveur refuse les copies (409 `replay_copy`) : chaque joueur d'essai envoie **sa** course (adhérence et graine tirées au hasard, `courses.ts`), jamais la
// rediffusion du pilote ni la preuve de l'auteur de Jump, jamais la même pour deux pseudos ; calculée avant d'ouvrir la page.

/** DailyTrack : court jusqu'à l'arrivée (la rediffusion d'un pilote d'une autre adhérence), choisit un pseudo et attend le classement. */
async function finirTrack(page: Page, pseudo: string): Promise<void> {
  const codeTrack = courseTrack(TODAY).code;
  await page.goto(`${SITE_20}/track/?debug&timescale=6&api=/`);
  // Lot I6 : WebGL d'abord — sans lui le jeu ne démarre pas et l'attente de `__cdj` durait jusqu'au délai du test (Firefox de la CI, sur main).
  test.skip(!(await hasWebGL(page)), "ce navigateur n'a pas WebGL : les jeux ne démarrent pas");
  await page.waitForFunction(() => !!(window as unknown as { __cdj?: { phase?: string } }).__cdj);
  await page.evaluate((c) => (window as unknown as { __cdj: { autoplay(code: string): void } }).__cdj.autoplay(c), codeTrack);
  await page.waitForFunction(() => (window as unknown as { __cdj: { phase: string } }).__cdj.phase === "finished", undefined, { timeout: 90_000 });
  await page.locator("#finish .online input").fill(pseudo);
  await page.locator("#finish .online button[type=submit]").click();
  await expect(page.locator("#finish .online .rank")).toBeVisible();
}

/** DailyJump : joue une course fictive qui arrive (pas la preuve de l'auteur, pas à pas), passe le carnage, et attend l'écran d'arrivée. */
async function finirJump(page: Page, pseudo: string | null): Promise<void> {
  const codeJump = courseJump(formatDay(TODAY)).code;
  await page.goto(`${SITE_20}/jump/?debug&api=/&accueil=0`);
  test.skip(!(await hasWebGL(page)), "ce navigateur n'a pas WebGL : les jeux ne démarrent pas");
  await page.waitForFunction(() => ["ready", "playing"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  const ticks = await page.evaluate((c) => {
    const j = (window as unknown as { __jump: { phase: string; manual(on: boolean): void; autoplay(code: string): number; advance(n: number): unknown } }).__jump;
    j.manual(true);
    const n = j.autoplay(c);
    for (let t = 1; t <= n + 10; t++) {
      j.advance(1);
      if (j.phase === "carnage" || j.phase === "finished") return t;
    }
    return -1;
  }, codeJump);
  expect(ticks).toBeGreaterThan(0);
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: { input(bits: number | null): void; advance(n: number): unknown } }).__jump;
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await expect(page.locator("#arrival")).toBeVisible();
  if (pseudo) {
    await page.locator("#arrival-name").fill(pseudo);
    await page.locator("#arrival-name-ok").click();
  }
  await expect(page.locator("#arrival-rank")).toHaveText(/sur \d+$/);
}

test("de Track vers Jump : « Jeu suivant du jour : Jump › » ; puis, Jump fini, « Journée parfaite ! » et le retour au portail", { tag: "@navigateurs" }, async ({ browser }) => {
  test.setTimeout(300_000);
  const pseudo = `Pilote${test.info().retry}${test.info().project.name.length}`;
  // Lot R13 (docs/tests.md) : en paysage seulement (la course de Track se joue en paysage ; l'arrivée en portrait : mobile.spec.ts).
  for (const [nom, options] of [["paysage", PAYSAGE]] as const) {
    const context = await newClockedContext(browser, { ...options, locale: "fr-FR" });
    const page = await context.newPage();
    const vues = requetesApi(page);
    await finirTrack(page, `${pseudo}B`);
    // L'arrivée propose le jeu suivant (une lecture de /api/portail/jour après l'envoi accepté, l'identifiant en en-tête), sans cacher ce qu'elle montre.
    const suivant = page.locator("#finish-next-game");
    await expect(suivant).toHaveText("Jeu suivant du jour : Jump ›");
    await expect(suivant).toHaveAttribute("href", "../jump/");
    expect((await suivant.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
    expect(vues.filter((v) => v.url === "/api/portail/jour")).toHaveLength(1);
    expect(vues.find((v) => v.url === "/api/portail/jour")!.joueur).toMatch(/^[0-9a-f]{32}$/);
    for (const sel of ["#finish .big", "#finish .online .rank", "#finish .actions button:first-child"]) await expect(page.locator(sel).first()).toBeVisible();
    await page.locator("#finish").evaluate((e) => e.scrollTo(0, 0));
    await capture(page, `arrivee-track-jeu-suivant-${nom}-fr`);
    // Le bouton ouvre DailyJump (même identité, même pseudo).
    await suivant.click();
    await expect(page).toHaveURL(new RegExp(`${SITE_20}/jump/`));
    await page.goto(`${SITE_20}/jump/?debug&api=/&accueil=0`); // sans la page d'accueil du jeu
    await finirJump(page, null);
    // Tous les jeux du jour sont finis : « Journée parfaite ! » et le lien « ‹ Du Jour » vers le portail.
    await expect(page.locator("#arrival-perfect")).toHaveText("Journée parfaite !");
    const retour = page.locator("#arrival-portail");
    await expect(retour).toHaveText("DU JOUR"); // lot I5 : le bouton de marque du socle, comme Track
    await expect(retour).toHaveAttribute("href", "../");
    await expect(page.locator("#arrival-next-game")).toHaveCount(0);
    expect((await retour.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
    await capture(page, `arrivee-journee-parfaite-${nom}-fr`);
    await retour.click();
    await expect(page).toHaveURL(`${SITE_20}/`);
    // Le portail le sait : journée parfaite aujourd'hui.
    await expect(page.locator("#serie .portail-serie__parfaite")).toBeVisible();
    await context.close();
  }
});

test("de Jump vers Track : « Jeu suivant du jour : Track › » à l'arrivée de DailyJump ; il ouvre DailyTrack", async ({ browser }) => {
  test.setTimeout(240_000);
  const pseudo = `Sauteur${test.info().retry}${test.info().project.name.length}`;
  // Lot R13 : en paysage seulement (Jump se joue en paysage ; son arrivée en portrait : apps/jump/e2e/arrivee.spec.ts).
  for (const [nom, options] of [["paysage", PAYSAGE]] as const) {
    const context = await newClockedContext(browser, { ...options, locale: "fr-FR" });
    const page = await context.newPage();
    const vues = requetesApi(page);
    await finirJump(page, `${pseudo}B`);
    const suivant = page.locator("#arrival-next-game");
    await expect(suivant).toHaveText("Jeu suivant du jour : Track ›");
    await expect(suivant).toHaveAttribute("href", "../track/");
    expect((await suivant.boundingBox())!.height).toBeGreaterThanOrEqual(43.5); // lot I5 : le bouton de marque du socle (46 px), comme Track ; avant : 48 px
    expect(vues.filter((v) => v.url === "/api/portail/jour").length).toBeGreaterThanOrEqual(1);
    for (const id of ["replay", "share", "carnage", "home"]) expect((await page.locator(`#arrival-${id}`).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.locator("#arrival").evaluate((e) => e.querySelector(".cadre__defile")!.scrollTo(0, 0)); // lot I5 : le cadre crème défile
    await capture(page, `arrivee-jump-jeu-suivant-${nom}-fr`);
    await suivant.click();
    await expect(page).toHaveURL(new RegExp(`${SITE_20}/track/`));
    await context.close();
  }
});

// Lot UI1 : la nouvelle interface des jeux (variante douce de `@cdj/ui`), dans la vitrine. Les deux jeux, les deux ambiances, les deux tailles : axe (contrastes compris), cibles de 44 px,
// pastilles 1, 2, 3 du podium en texte foncé ; l'ambiance ne change que les panneaux, jamais les plaques de course.
test("vitrine /ui/ › nouvelle interface des jeux : Track et Jump, claire et nuit, axe, cibles de 44 px, podium lisible", async ({ browser }) => {
  const page = await (await newClockedContext(browser, { viewport: { width: 1280, height: 800 }, locale: "fr-FR" })).newPage();
  await page.goto(`${SITE_24}/ui/`);
  const zone = page.locator("#interface-jeux");
  const cadre = (ecran: string) => zone.locator(`.vitrine-doux__cadre[data-ecran="${ecran}"]`);
  const fond = (selecteur: string) => zone.locator(selecteur).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const plaques: string[] = [];
  const panneaux: string[] = [];
  for (const [jeu, ambiance, format] of [["track", "claire", "ordinateur"], ["track", "nuit", "tel"], ["jump", "claire", "tel"], ["jump", "nuit", "ordinateur"]] as const) {
    for (const [axe, valeur] of [["jeu", jeu], ["ambiance", ambiance], ["format", format]] as const) await zone.locator(`[data-axe="${axe}"] [data-valeur="${valeur}"]`).click();
    await expect(cadre("menu")).toHaveAttribute("data-dj-doux", jeu);
    await expect(cadre("menu")).toHaveAttribute("data-ambiance", ambiance);
    await expect(cadre("classement").locator(".classement-badge")).toHaveCount(3);
    // Le chiffre des pastilles du podium : l'encre, jamais le gris du rang d'une ligne.
    for (const couleur of await cadre("classement").locator(".classement-badge").evaluateAll((els) => els.map((e) => getComputedStyle(e).color))) expect(couleur, `${jeu} ${ambiance}`).toBe("rgb(42, 30, 22)");
    const petites = await zone.locator(".vitrine-doux__cadre :is(button, a)").evaluateAll((els) => els.map((e) => ({ texte: e.textContent || e.getAttribute("aria-label"), l: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })).filter((r) => r.l > 0 && (r.l < 43.9 || r.h < 43.9)));
    expect(petites, `${jeu} ${ambiance} ${format}`).toEqual([]);
    plaques.push(await fond(".doux-plaque"));
    panneaux.push(`${jeu} ${ambiance} ${await fond(".doux-panneau")}`);
    await auditAxe(page, `vitrine-doux-${jeu}-${ambiance}`, "#interface-jeux");
    await test.info().attach(`doux-${jeu}-${ambiance}-${format}`, { body: await cadre("arrivee").screenshot(), contentType: "image/png" });
  }
  expect(new Set(plaques).size, "les plaques de course ne changent pas").toBe(1);
  expect(new Set(panneaux.map((p) => p.split(" rgb")[1])).size, `les panneaux suivent le jeu et l'ambiance : ${panneaux.join(" · ")}`).toBe(3); // claire : la même crème pour les deux jeux
});
