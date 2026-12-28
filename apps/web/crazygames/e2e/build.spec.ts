import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { campagneCircuit, encodeReplay } from "@cdj/sim";
import { API, brancherApi, brancherSdk, type OptionsSdk } from "./sdkFactice";

// Lot TCG7 (plateforme et Track) — le parcours d'un joueur sur le build CrazyGames de Daily Track (le zip lui-même), avec un SDK factice : le tutoriel du premier lancement puis le menu « DAILY TRACK » ;
// la course n'annonce `gameplayStart` / `gameplayStop` qu'en course ; Échap n'est une touche du jeu nulle part ; un invité voit « Sign in to join the leaderboard » et n'envoie rien ; la progression d'un
// joueur connecté passe par le module `data` du SDK et suit son compte sur un autre appareil ; la confidentialité est dans le jeu ; rien du site de Du Jour ne se voit.
test.setTimeout(180_000);

interface Cdj {
  phase: string;
  tutoriel: unknown;
  campagne: { place: string } | null;
  input: { throttle: number; brake: number; steer: number };
  paused: boolean;
  manual(on: boolean): void;
  advance(n: number): Promise<void>;
  autoplay(code: string): number;
}
const sdk = (page: Page) => page.evaluate(() => (window as unknown as { __cg: { sdk: string[] } }).__cg.sdk);
const donnees = (page: Page) => page.evaluate(() => (window as unknown as { __cg: { donnees: Record<string, string> } }).__cg.donnees);
/** Le menu principal avec les outils d'essai (`?debug` : sans `home=1`, le jeu part en course directe, comme `?scenario`). */
const MENU = "/?home=1&debug";
const menuPret = (page: Page) => page.locator("#menu-principal").waitFor({ state: "visible", timeout: 90_000 });

/** Un joueur qui a déjà fait le tutoriel : le jeu s'ouvre sur le menu. */
async function aDejaFaitLeTutoriel(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    if (!localStorage.getItem("cdj:settings")) localStorage.setItem("cdj:settings", JSON.stringify({ tutoriel: true }));
  });
}

/** Ouvre la course du 1-1 de la campagne depuis le menu (le panneau de la campagne, dans le menu, puis « Play »). */
async function ouvrirLe11(page: Page): Promise<void> {
  await page.goto(MENU);
  await menuPret(page);
  await page.locator("#menu-campagne").click();
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 90_000 });
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => (window as unknown as { __cdj?: Cdj }).__cdj?.campagne?.place === "1-1" && (window as unknown as { __cdj: Cdj }).__cdj.phase !== "finished", undefined, { timeout: 90_000 });
}

/** Joue la course de l'auteur du 1-1 (pas à pas) jusqu'à l'arrivée : un Diamant. */
async function finirLe11(page: Page): Promise<void> {
  const c = campagneCircuit({ coupe: 0, circuit: 0 })!;
  await page.evaluate((code) => {
    const j = (window as unknown as { __cdj: Cdj }).__cdj;
    j.manual(true);
    j.autoplay(code);
  }, encodeReplay(c.authorReplay));
  for (let i = 0; i < 80 && (await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.phase)) !== "finished"; i++) await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.advance(60));
  expect(await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.phase)).toBe("finished");
}

async function nouvellePage(browser: import("@playwright/test").Browser, o: OptionsSdk & { taille?: { width: number; height: number }; tutorielFait?: boolean } = {}) {
  const context = await browser.newContext({ viewport: o.taille ?? { width: 1280, height: 720 }, locale: o.locale ?? "en-US" });
  await brancherSdk(context, o);
  const journal = await brancherApi(context);
  if (o.tutorielFait !== false) await aDejaFaitLeTutoriel(context);
  const page = await context.newPage();
  return { context, page, journal };
}

test("premier lancement : le tutoriel, puis le menu « DAILY TRACK » ; CrazyGames sait que le chargement est fini", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser, { tutorielFait: false });
  await page.goto("/"); // sans `?debug` : le joueur ouvre le jeu tel quel
  await expect(page.locator("#tutoriel-consigne")).toBeVisible({ timeout: 90_000 });
  await expect(page).toHaveTitle("Daily Track");
  await expect(page.locator("#menu-principal")).toBeHidden();
  await expect.poll(() => sdk(page)).toEqual(expect.arrayContaining(["init", "loadingStart", "loadingStop"]));
  // Un seul toucher, ou les flèches / ZQSD / WASD : le tutoriel se joue sans réglage (voir le test des claviers). « Passer le tutoriel » (K) mène au menu de Daily Track.
  await page.keyboard.press("KeyK");
  await menuPret(page);
  const titre = await page.locator("#menu-titre").evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " "));
  expect(titre).toBe("DAILY TRACK");
  // Le tutoriel est fait : il ne revient pas au lancement suivant.
  await page.goto("/");
  await menuPret(page);
  await context.close();
});

// Le titre « DAILY » au-dessus de « TRACK », rien de coupé ni hors de l'écran, aucune mention d'Échap, en anglais et en français, sur ordinateur et sur téléphone (paysage, portrait).
for (const [langue, locale, campagne] of [["anglais", "en-US", "CAMPAIGN"], ["français", "fr-FR", "CAMPAGNE"]] as const) {
  for (const [nom, w, h, tactile] of [["ordinateur", 1920, 1080, false], ["téléphone en paysage", 844, 390, true], ["téléphone en portrait", 390, 844, true]] as const) {
    test(`le menu s'appelle « DAILY TRACK » sur deux lignes, sans texte coupé ni Échap (${langue}, ${nom}, ${w} × ${h})`, async ({ browser }) => {
      const { context, page } = await nouvellePage(browser, { locale, appareil: tactile ? "mobile" : "desktop", taille: { width: w, height: h } });
      await page.goto(MENU);
      await menuPret(page);
      await expect(page.locator("html")).toHaveAttribute("lang", langue === "anglais" ? "en" : "fr");
      await expect(page.locator("#menu-campagne .menu-tuile__nom, #menu-campagne").first()).toContainText(new RegExp(campagne, "i"));
      const m = await page.evaluate(() => {
        const haut = document.querySelector("#menu-titre span")!.getBoundingClientRect();
        const bas = document.querySelector("#menu-titre b")!.getBoundingClientRect();
        const dehors: string[] = [];
        for (const e of document.querySelectorAll<HTMLElement>("#menu-principal button, #menu-titre")) {
          const r = e.getBoundingClientRect();
          if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) dehors.push(e.id || e.className);
        }
        return {
          texte: (document.querySelector("#menu-titre") as HTMLElement).innerText.replace(/\s+/g, " "),
          auDessus: haut.bottom <= bas.top + 1,
          dehors,
          echap: /\b(esc|échap)\b/i.test(document.body.innerText),
        };
      });
      expect(m.texte).toBe("DAILY TRACK");
      expect(m.auDessus, "« DAILY » est au-dessus de « TRACK »").toBe(true);
      expect(m.dehors, "rien ne sort de l'écran").toEqual([]);
      expect(m.echap, "aucune mention d'Échap à l'écran").toBe(false);
      if (process.env.CAPTURES) await page.screenshot({ path: `captures/menu-${langue}-${w}x${h}.png` });
      await context.close();
    });
  }
}

test("les parties sont annoncées : gameplayStart en course seulement ; Échap n'est pas une touche du jeu, P met en pause", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser);
  await ouvrirLe11(page);
  // Le menu et l'écran des coupes ne sont pas des parties.
  await expect.poll(() => sdk(page), { timeout: 60_000 }).toContain("gameplayStart");
  const journal = await sdk(page);
  expect(journal.indexOf("gameplayStart")).toBeGreaterThan(journal.indexOf("loadingStop"));
  // Échap : rien (le plein écran, lui, est à CrazyGames) ; la course continue, pas de pause.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.paused)).toBe(false);
  await expect(page.locator("#pause")).toBeHidden();
  expect((await sdk(page)).at(-1)).toBe("gameplayStart");
  // P : la pause ; elle n'est pas une partie. Rien du site de Du Jour dans la pause.
  await page.keyboard.press("KeyP");
  await expect(page.locator("#pause")).toBeVisible();
  await expect.poll(async () => (await sdk(page)).at(-1)).toBe("gameplayStop");
  const visibles = await page.evaluate((sels) => sels.filter((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.offsetParent !== null)), ["#pause-hub", "#pause-portail", "#pause-mentions", "#pause-retours", "#pause-fullscreen", "#btn-fullscreen", "a.dj-barre-jeu__retour"]);
  expect(visibles).toEqual([]);
  const liens = await page.evaluate(() => [...document.querySelectorAll("a[href]")].filter((a) => (a as HTMLElement).offsetParent !== null).map((a) => (a as HTMLAnchorElement).getAttribute("href")));
  expect(liens.filter((h) => h && !h.startsWith("#"))).toEqual([]);
  expect(await page.evaluate(() => document.body.innerText.includes("Esc"))).toBe(false);
  await page.locator("#pause-resume").click();
  await expect.poll(async () => (await sdk(page)).at(-1)).toBe("gameplayStart");
  await context.close();
});

test("les claviers AZERTY et QWERTY marchent sans réglage : Z ou W accélèrent, Q ou A tournent à gauche, S freine, D tourne à droite", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser);
  await ouvrirLe11(page);
  await page.waitForFunction(() => (window as unknown as { __cdj: Cdj }).__cdj.phase === "racing", undefined, { timeout: 60_000 });
  await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.manual(true));
  // Le jeu lit la **touche physique** (`code`) : la lettre écrite dessus (`key`) dépend de la disposition, la position ne change pas.
  const lire = async (code: string, key: string): Promise<{ throttle: number; brake: number; steer: number }> => {
    await page.evaluate(([c, k]) => window.dispatchEvent(new KeyboardEvent("keydown", { code: c, key: k, bubbles: true })), [code, key]);
    await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.advance(2));
    const v = await page.evaluate(() => ({ ...(window as unknown as { __cdj: Cdj }).__cdj.input }));
    await page.evaluate(([c, k]) => window.dispatchEvent(new KeyboardEvent("keyup", { code: c, key: k, bubbles: true })), [code, key]);
    await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.advance(2));
    return v;
  };
  expect((await lire("KeyW", "z")).throttle, "Z (AZERTY)").toBeGreaterThan(0);
  expect((await lire("KeyW", "w")).throttle, "W (QWERTY)").toBeGreaterThan(0);
  expect((await lire("ArrowUp", "ArrowUp")).throttle, "↑").toBeGreaterThan(0);
  const q = (await lire("KeyA", "q")).steer;
  expect(q, "Q (AZERTY) tourne à gauche").not.toBe(0);
  expect((await lire("KeyA", "a")).steer, "A (QWERTY) : le même côté").toBe(q);
  expect((await lire("ArrowLeft", "ArrowLeft")).steer, "←").toBe(q);
  expect((await lire("KeyD", "d")).steer, "D tourne de l'autre côté").toBe(-q);
  expect((await lire("ArrowRight", "ArrowRight")).steer, "→").toBe(-q);
  expect((await lire("KeyS", "s")).brake, "S freine").toBeGreaterThan(0);
  expect((await lire("ArrowDown", "ArrowDown")).brake, "↓ freine").toBeGreaterThan(0);
  await context.close();
});

test("un invité joue sans entrer au classement : « Sign in to join the leaderboard », rien n'est envoyé ; arriver n'est pas une fête", async ({ browser }) => {
  const { context, page, journal } = await nouvellePage(browser);
  const sorties: string[] = [];
  page.on("request", (q) => {
    const h = new URL(q.url()).host;
    if (!["127.0.0.1:4177", "sdk.crazygames.com", new URL(API).host].includes(h) && !q.url().startsWith("data:") && !q.url().startsWith("blob:")) sorties.push(q.url());
  });
  await page.goto(MENU);
  await menuPret(page);
  await expect(page.locator("#cg-compte")).toContainText("Sign in to join the leaderboard");
  await ouvrirLe11(page);
  await finirLe11(page);
  await expect(page.locator("#finish")).toContainText("Sign in to join the leaderboard");
  await expect.poll(async () => (await sdk(page)).at(-1)).toBe("gameplayStop"); // l'arrivée n'est plus une course
  // Un circuit fini en Or n'est pas un exploit : pas de fête (la parcimonie que CrazyGames demande ; le Diamant et la coupe finie : `test/crazygamesFete.test.ts`).
  expect((await sdk(page)).filter((a) => a === "happytime")).toEqual([]);
  expect(journal.requetes.filter((r) => r.methode === "POST")).toEqual([]); // un invité n'écrit pas : le refus ne part même pas
  expect(journal.requetes.every((r) => r.autorisation === null && r.joueur === null)).toBe(true);
  expect(sorties, "rien ne sort vers un autre site que CrazyGames et le serveur du jeu").toEqual([]);
  // Un invité : la progression reste sur l'appareil (le module `data` ne reçoit rien).
  expect(await donnees(page)).toEqual({});
  await context.close();
});

test("un joueur connecté : son jeton part avec chaque appel, sa progression passe par le module data et le suit sur un autre appareil", async ({ browser }) => {
  const un = await nouvellePage(browser, { connecte: true, compte: "u-zoe" });
  await un.page.goto(MENU);
  await menuPret(un.page);
  await expect(un.page.locator("#cg-compte")).toContainText("Signed in as Zoe");
  await ouvrirLe11(un.page);
  await finirLe11(un.page);
  // Sa progression est dans la sauvegarde du compte, allégée de la rediffusion (la limite du module est de 1 Mo).
  await expect.poll(async () => (await donnees(un.page))["cdj-sauvegarde"] ?? "", { timeout: 30_000 }).toContain("campagne-1-1");
  const sauvegarde = (await donnees(un.page))["cdj-sauvegarde"]!;
  expect(sauvegarde.length).toBeLessThan(900_000);
  // Ses lectures portent son jeton, jamais un identifiant du jeu.
  expect(un.journal.requetes.length).toBeGreaterThan(0);
  expect(un.journal.requetes.every((r) => (r.autorisation ?? "").startsWith("Bearer e30.") && r.joueur === null)).toBe(true);
  const copie = await donnees(un.page);
  await un.context.close();

  // Un autre appareil, le même compte : le 1-2 est ouvert.
  const deux = await nouvellePage(browser, { connecte: true, compte: "u-zoe", donnees: copie, tutorielFait: false });
  await deux.page.goto(MENU);
  await menuPret(deux.page); // le tutoriel est fait sur le compte : le jeu s'ouvre sur le menu
  await expect(deux.page.locator("#menu-campagne")).toContainText("2/5");
  await deux.context.close();

  // Un autre compte sur le même appareil ne voit pas cette progression.
  const trois = await nouvellePage(browser, { connecte: true, compte: "u-autre" });
  await trois.page.goto(MENU);
  await menuPret(trois.page);
  await expect(trois.page.locator("#menu-campagne")).toContainText("1/5");
  await trois.context.close();
});

test("le module data absent (« Progress Save » non coché) : le jeu marche, la progression reste sur l'appareil", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser, { connecte: true, sansData: true });
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(String(e)));
  await page.goto(MENU);
  await menuPret(page);
  await ouvrirLe11(page);
  await finirLe11(page);
  expect(erreurs).toEqual([]);
  await context.close();
});

test("une connexion en cours de session reprend la sauvegarde du compte, hors course", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser, { compte: "u-zoe", donnees: { "cdj-sauvegarde": "" } });
  await page.goto("/");
  await menuPret(page);
  await page.locator(".cg-compte__bouton").click();
  await expect(page.locator("#cg-compte")).toContainText("Signed in as Zoe", { timeout: 60_000 }); // la page s'est rechargée avec le compte
  expect(await sdk(page)).toContain("loadingStop");
  await context.close();
});

test("le son coupé par CrazyGames passe avant le jeu : gain maître à 0 dès l'ouverture, rendu quand la plateforme le rend", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser, { muet: true });
  await page.goto("/");
  await menuPret(page);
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
  await context.close();
});

test("la musique de Track est servie par le zip, en chemin relatif", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser);
  const vus: { url: string; statut: number }[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/musique/")) vus.push({ url: new URL(r.url()).pathname, statut: r.status() });
  });
  await page.goto("/");
  await menuPret(page);
  await page.locator("#menu-reglages").click(); // un geste du joueur (sans quitter la page) : le lecteur se charge, lit la liste puis un morceau
  await expect.poll(() => vus.map((v) => v.url), { timeout: 60_000 }).toContain("/musique/liste.json");
  await expect.poll(() => vus.filter((v) => /\.(m4a|mp3|ogg)$/.test(v.url)).length, { timeout: 60_000 }).toBeGreaterThan(0);
  expect(vus.every((v) => v.statut === 200), JSON.stringify(vus)).toBe(true);
  await context.close();
});

test("la confidentialité est dans le jeu : une mention au premier lancement, un écran sans lien vers un site, aucune touche Échap", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser);
  await page.goto("/");
  await menuPret(page);
  await expect(page.locator("#cg-mention")).toContainText("keeps your progress on your device");
  await page.locator("#cg-mention button").click();
  const ecran = page.locator("#cg-vie");
  await expect(ecran).toBeVisible();
  await expect(ecran).toContainText("Privacy");
  await expect(ecran).toContainText("Daily Challenge");
  await expect(ecran).toContainText("account");
  await expect(ecran.locator("a")).toHaveCount(0);
  await page.keyboard.press("Escape"); // Échap n'est pas une touche du jeu : l'écran se ferme par son bouton
  await expect(ecran).toBeVisible();
  await page.locator("#cg-vie-fermer").click();
  await expect(ecran).toBeHidden();
  // La mention ne revient pas ; le bouton, lui, reste.
  await page.reload();
  await menuPret(page);
  await expect(page.locator("#cg-mention")).toHaveCount(0);
  await expect(page.locator("#cg-vie-bouton")).toBeVisible();
  await context.close();
});

test("la barre « ‹ MENU » : le panneau de la campagne revient au menu, et sur l'arrivée la barre « ‹ MENU » ramène au menu (lots TCG9 et TCG10)", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser);
  await page.goto(MENU);
  await menuPret(page);
  await page.locator("#menu-campagne").click();
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 90_000 });
  const retourCampagne = page.locator("#campagne-retour");
  await expect(retourCampagne).toBeVisible();
  await expect(retourCampagne).toHaveAttribute("aria-label", "Back to the menu");
  await retourCampagne.click(); // le panneau se ferme (lot TCG10) : le menu est dessous
  await expect(page.locator("#campagne-panneau")).toBeHidden();
  await menuPret(page);
  await ouvrirLe11(page);
  await finirLe11(page);
  const retourArrivee = page.locator("#finish .dj-barre-jeu__retour");
  await expect(retourArrivee).toBeVisible();
  await expect(retourArrivee).toHaveText(/menu/i);
  await expect(retourArrivee).toHaveAttribute("aria-label", "Back to the menu");
  expect(await page.locator("#finish a.dj-barre-jeu__retour").count()).toBe(0); // plus de lien vers un site
  await retourArrivee.click();
  await menuPret(page);
  await expect(page.locator("#finish")).toBeHidden();
  await context.close();
});

test("rien du site de Du Jour sur le menu, les réglages ni le Garage : ni retour au site, ni retours, ni mentions, ni profil, ni plein écran", async ({ browser }) => {
  const { context, page } = await nouvellePage(browser, { locale: "fr-FR" });
  await page.goto(MENU);
  await menuPret(page);
  const visibles = (sels: string[]) => page.evaluate((s) => s.filter((q) => [...document.querySelectorAll<HTMLElement>(q)].some((e) => e.offsetParent !== null)), sels);
  const INTERDITS = ["#btn-fullscreen", "#home-hub", "#home-profile", "#settings-hub", "#settings-retours", "#settings-mentions", "#settings-profile", "a.dj-barre-jeu__retour", ".dj-communaute"];
  expect(await visibles(INTERDITS)).toEqual([]);
  await page.locator("#menu-reglages").click();
  await page.waitForTimeout(500);
  expect(await visibles(INTERDITS)).toEqual([]);
  const textes = await page.evaluate(() => document.body.innerText);
  expect(textes).not.toMatch(/Du Jour|playdujour|mentions légales|Échap/i);
  await context.close();
});

// Lot TR7 — le même rendu que sur Du Jour : le rendu doux est chargé et installé avant le décor, et l'ambiance suit le réglage de l'appareil (claire ou nuit).
for (const reglage of ["light", "dark"] as const) {
  test(`même rendu que sur Du Jour : le rendu doux est chargé, l'ambiance suit l'appareil (${reglage}), les éléments de CrazyGames aussi`, async ({ browser }) => {
    const { context, page } = await nouvellePage(browser);
    await page.emulateMedia({ colorScheme: reglage });
    const demandes: string[] = [];
    page.on("request", (q) => demandes.push(new URL(q.url()).pathname));
    await page.goto(MENU);
    await menuPret(page);
    expect(demandes.some((p) => /\/assets\/doux[^/]*\.js$/.test(p)), "le rendu doux est chargé").toBe(true);
    await expect(page.locator("html")).toHaveAttribute("data-ambiance", reglage === "dark" ? "nuit" : "claire");
    await page.locator("#cg-vie-bouton").click();
    await expect(page.locator("#cg-vie")).toHaveCSS("background-color", reglage === "dark" ? "rgb(34, 31, 29)" : "rgb(255, 250, 240)");
    await page.locator("#cg-vie-fermer").click();
    await expect(page.locator("#cg-vie")).toBeHidden(); // le panneau doux est en `flex` : « hidden » doit l'emporter
    await context.close();
  });
}
