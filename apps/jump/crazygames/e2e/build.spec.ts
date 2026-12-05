import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { FIXED_NOW, TODAY, atInstant } from "../../e2e/clock";
import { API, brancherApi, brancherSdk } from "./sdkFactice";

// Lot CG0 (plateforme) — le parcours d'un joueur sur le build CrazyGames de Daily Jump, avec un SDK factice : un invité joue et entre pas au classement (« Sign in to join the leaderboard »),
// se connecte, joue et entre au classement ; le jeton du compte part avec chaque appel au serveur ; le chargement et les parties sont annoncés à CrazyGames ; la langue et l'appareil viennent du SDK.
// Le niveau est celui du 20/10/2026 (horloge maîtrisée, comme les e2e de Jump) ; sa preuve vient du fichier du dépôt (le zip, lui, ne la porte pas).
const preuve = (JSON.parse(readFileSync(fileURLToPath(new URL(`../../public/levels/${TODAY}.json`, import.meta.url)), "utf8")) as { preuve: string }).preuve;

interface J {
  phase: string;
  home: { ready: boolean };
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  autoplay(code?: string): number;
}
const accueilPret = (page: Page) => page.waitForFunction(() => (window as unknown as { __jump?: J }).__jump?.home.ready === true);
const appelsSdk = (page: Page) => page.evaluate(() => (window as unknown as { __cg: { sdk: string[] } }).__cg.sdk);

let ticksJoues = 0;

/** Ouvre le jeu, ferme l'aide du premier lancement, joue la preuve de l'auteur jusqu'à l'arrivée (pas à pas) puis passe le carnage : l'écran d'arrivée est ouvert. */
async function jouerJusquALArrivee(page: Page): Promise<void> {
  await page.goto("/?debug");
  await accueilPret(page);
  if (await page.locator("#help-close").isVisible()) await page.locator("#help-close").click();
  await page.locator("#home-play").click();
  ticksJoues = await page.evaluate((code) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    const n = j.autoplay(code);
    for (let t = 1; t <= n + 10; t++) {
      j.advance(1);
      if (j.phase === "carnage" || j.phase === "finished") return t;
    }
    return -1;
  }, preuve);
  expect(ticksJoues).toBeGreaterThan(0);
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.input(0);
    j.advance(1);
    j.input(2);
    j.advance(1);
    j.input(null);
  });
  await expect(page.locator("#arrival")).toBeVisible();
}

test("un invité joue sans entrer au classement, se connecte, joue et entre au classement avec son pseudo", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context);
    const journal = await brancherApi(context, () => ticksJoues);
    const sorties: string[] = [];
    page.on("request", (q) => {
      const h = new URL(q.url()).host;
      if (!["127.0.0.1:4177", "sdk.crazygames.com", new URL(API).host].includes(h) && !q.url().startsWith("data:") && !q.url().startsWith("blob:")) sorties.push(q.url());
    });

    // 1. Invité : le jeu s'ouvre sur l'accueil de Daily Jump, avec l'invitation à se connecter ; CrazyGames sait que le chargement est fini.
    await page.goto("/?debug");
    await accueilPret(page);
    await expect(page).toHaveTitle("Daily Jump");
    await expect(page.locator("#cg-compte")).toContainText("Sign in to join the leaderboard");
    expect(await appelsSdk(page)).toEqual(expect.arrayContaining(["init", "loadingStart", "loadingStop"]));
    await jouerJusquALArrivee(page);
    await expect(page.locator("#arrival")).toContainText("Sign in to join the leaderboard");
    await expect.poll(async () => (await appelsSdk(page)).filter((a) => a === "happytime").length).toBe(1); // son premier record du jour : la plateforme fait la fête (lot CG1)
    expect(journal.requetes.filter((r) => r.methode === "POST")).toEqual([]); // un invité n'écrit pas : le refus ne part même pas
    expect(journal.requetes.every((r) => r.autorisation === null && r.joueur === null)).toBe(true);

    // 2. Il se connecte (la fenêtre de CrazyGames) : le jeu se recharge avec son compte.
    await page.locator("#arrival-home").click();
    await expect(page.locator("#home")).toBeVisible();
    await page.locator(".cg-compte__bouton").click();
    await expect(page.locator("#cg-compte")).toContainText("Signed in as Zoe");

    // 3. Connecté : son temps part avec son jeton et il entre au classement.
    await jouerJusquALArrivee(page);
    await expect(page.locator("#arrival")).not.toContainText("Sign in to join the leaderboard");
    await expect.poll(() => journal.requetes.filter((r) => r.chemin === "/api/jump/submit").length).toBeGreaterThan(0);
    const envoi = journal.requetes.find((r) => r.chemin === "/api/jump/submit")!;
    expect(envoi.autorisation).toMatch(/^Bearer e30\./);
    expect(envoi.joueur).toBeNull(); // le serveur reconnaît le joueur par son jeton, jamais par un identifiant du jeu
    expect(journal.requetes.filter((r) => r.autorisation !== null).length).toBeGreaterThan(1); // les lectures aussi portent le jeton
    await expect(page.locator("#arrival")).not.toContainText("Sending to the leaderboard");
    await expect(page.locator("#arrival")).toContainText("1st of 1");
    await expect(page.locator("#arrival")).toContainText("Zoe"); // son pseudo CrazyGames sur le classement
    expect((await appelsSdk(page)).filter((a) => a === "happytime").length).toBe(0); // (la page s'est rechargée à la connexion : le journal repart de zéro) le même temps n'est pas un nouveau record : pas de seconde fête, la parcimonie que CrazyGames demande
    expect(sorties, "rien ne sort vers un autre site que CrazyGames et le serveur du jeu").toEqual([]);
  });
});

test("le son coupé par CrazyGames passe avant le jeu : gain maître à 0 dès l'ouverture, rendu quand la plateforme le rend (lot CG1)", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context, { muet: true });
    await brancherApi(context, () => 0);
    await page.goto("/?debug");
    await accueilPret(page);
    // Un contexte audio d'essai : sa sortie (`destination`) est le gain maître du build.
    const gain = () =>
      page.evaluate(() => {
        const w = window as unknown as { __ctxEssai?: AudioContext };
        w.__ctxEssai ??= new AudioContext();
        return (w.__ctxEssai.destination as unknown as { gain?: { value: number } }).gain?.value;
      });
    const reglages = (muteAudio: boolean) => page.evaluate((m) => (window as unknown as { __cg: { reglages: (r: { muteAudio: boolean }) => void } }).__cg.reglages({ muteAudio: m }), muteAudio);
    expect(await gain()).toBe(0);
    await reglages(false);
    expect(await gain()).toBe(1);
    await reglages(true);
    expect(await gain()).toBe(0);
  });
});

test("la musique de Jump est servie par le zip, en chemin relatif (lot CG1)", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context);
    await brancherApi(context, () => 0);
    const vus: { url: string; statut: number }[] = [];
    page.on("response", (r) => {
      if (r.url().includes("/musique/")) vus.push({ url: new URL(r.url()).pathname, statut: r.status() });
    });
    await page.goto("/?debug");
    await accueilPret(page);
    if (await page.locator("#help-close").isVisible()) await page.locator("#help-close").click();
    await page.locator("#home-play").click(); // un geste du joueur : le lecteur se charge, lit la liste puis un morceau
    await expect.poll(() => vus.map((v) => v.url)).toContain("/musique/liste.json");
    await expect.poll(() => vus.filter((v) => v.url.endsWith(".m4a")).length).toBeGreaterThan(0);
    expect(vus.every((v) => v.statut === 200), JSON.stringify(vus)).toBe(true);
  });
});

test("CrazyGames annonce les parties : gameplayStart en jeu, gameplayStop en pause et à l'arrivée", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context, { connecte: true });
    await brancherApi(context, () => ticksJoues);
    await page.goto("/?debug");
    await accueilPret(page);
    if (await page.locator("#help-close").isVisible()) await page.locator("#help-close").click();
    expect(await appelsSdk(page)).not.toContain("gameplayStart"); // l'accueil n'est pas une partie
    await page.locator("#home-play").click();
    await expect.poll(() => appelsSdk(page)).toContain("gameplayStart");
    await page.keyboard.press("Escape");
    await expect(page.locator("#menu")).toBeVisible();
    await expect.poll(async () => (await appelsSdk(page)).at(-1)).toBe("gameplayStop");
    await page.locator("#menu-resume").click();
    await expect.poll(async () => (await appelsSdk(page)).at(-1)).toBe("gameplayStart");
  });
});

test("la langue et l'appareil viennent du SDK ; rien du site de Du Jour à l'écran", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context, { locale: "fr-FR", appareil: "mobile" });
    await brancherApi(context, () => 0);
    await page.goto("/?debug");
    await accueilPret(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("#home-play")).toHaveText("JOUER");
    await expect(page.locator("#cg-compte")).toContainText("Connecte-toi pour entrer au classement");
    // L'appareil : un téléphone selon le SDK, même sur un navigateur de bureau (l'interface tactile est choisie d'après `(pointer: coarse)`).
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    // Rien du site : ni retour au portail, ni communauté, ni mentions légales, ni « retours ».
    const caches = await page.evaluate((sels) => sels.filter((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.offsetParent !== null)), ["a.dj-barre-jeu__retour", "#home-hub", "#menu-hub", ".dj-communaute", "#menu-retours", "#settings-retours", ".reglages__lien"]);
    expect(caches, "ces éléments (retour au site, communauté, retours) ne se voient pas").toEqual([]);
    const liens = await page.evaluate(() => [...document.querySelectorAll("a[href]")].filter((a) => (a as HTMLElement).offsetParent !== null).map((a) => (a as HTMLAnchorElement).getAttribute("href")));
    expect(liens.filter((h) => h && !h.startsWith("#"))).toEqual([]);
  });
});

test("la confidentialité est dans le jeu : une mention au premier lancement, un écran sans lien vers un site", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context);
    await brancherApi(context, () => 0);
    await page.goto("/?debug");
    await accueilPret(page);
    await expect(page.locator("#cg-mention")).toContainText("keeps your times on your device");
    await page.locator("#cg-mention button").click();
    const ecran = page.locator("#cg-vie");
    await expect(ecran).toBeVisible();
    await expect(ecran).toContainText("Privacy");
    await expect(ecran).toContainText("technical identifier");
    await expect(ecran.locator("a")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(ecran).toBeHidden();
    // La mention ne revient pas (une fois) ; le bouton, lui, reste.
    await page.reload();
    await accueilPret(page);
    await expect(page.locator("#cg-mention")).toHaveCount(0);
    await page.locator("#cg-vie-bouton").click();
    await expect(ecran).toBeVisible();
    await page.locator("#cg-vie-fermer").click();
    await expect(ecran).toBeHidden();
  });
});
