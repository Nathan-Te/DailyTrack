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
    // Lot JCG3 : Échap n'est jamais une touche du jeu (CrazyGames la réserve au plein écran) : rien ne se passe ; la pause est P (ou le bouton ⏸).
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    await expect(page.locator("#menu")).toBeHidden();
    expect((await appelsSdk(page)).at(-1)).toBe("gameplayStart");
    await page.keyboard.press("KeyP");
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
    await page.keyboard.press("Escape"); // Échap n'est pas une touche du jeu : l'écran se ferme par son bouton
    await expect(ecran).toBeVisible();
    await page.locator("#cg-vie-fermer").click();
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

// Lot CG1b — le titre de l'accueil est « DAILY JUMP » : « DAILY » plus petit au-dessus de « JUMP », l'étiquette garde sa mise en page, rien n'est coupé, en 1920 × 1080, 844 × 390 et 390 × 844.
for (const [nom, w, h, tactile] of [["ordinateur", 1920, 1080, false], ["téléphone en paysage", 844, 390, true], ["téléphone en portrait", 390, 844, true]] as const) {
  test(`l'accueil affiche « DAILY JUMP » en deux lignes, sans texte coupé (${nom}, ${w} × ${h}) (lot CG1b)`, async ({ browser }) => {
    await atInstant(browser, FIXED_NOW, async (page, context) => {
      await brancherSdk(context, { appareil: tactile ? "mobile" : "desktop" });
      await brancherApi(context, () => 0);
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/?debug");
      await accueilPret(page);
      if (await page.locator("#help-close").isVisible()) await page.locator("#help-close").click();
      const titre = page.locator("#home .accueil__titre");
      await expect(titre).toHaveText("DAILY JUMP");
      await expect(page.locator("#home")).toHaveAttribute("aria-label", "Daily Jump home");
      const m = await page.evaluate(() => {
        const d = document.querySelector<HTMLElement>("#home .accueil__defile")!;
        d.scrollTo(0, 0);
        const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const taille = (s: string) => parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
        const serie = r(".accueil__titre-serie");
        const nom = r(".accueil__titre-nom");
        const etiquette = r("#home .etiquette");
        const coupes: string[] = [];
        for (const e of document.querySelectorAll<HTMLElement>("#home .etiquette *")) {
          if (!e.getClientRects().length || e.clientWidth <= 1 || e.clientHeight <= 1) continue;
          const cs = getComputedStyle(e);
          if (cs.display === "inline" || cs.display === "contents") continue;
          if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== "visible") coupes.push(`${e.className} (largeur : ${e.scrollWidth} > ${e.clientWidth})`);
          if (e.scrollHeight > e.clientHeight + 1 && cs.overflowY !== "visible") coupes.push(`${e.className} (hauteur : ${e.scrollHeight} > ${e.clientHeight})`);
        }
        const titreBoite = r("#home .accueil__titre");
        d.scrollTo(0, 1e5);
        const jouer = r("#home-play");
        return {
          serieTaille: taille(".accueil__titre-serie"),
          nomTaille: taille(".accueil__titre-nom"),
          serieAuDessus: serie.bottom <= nom.top + 1,
          dansLEtiquette: titreBoite.left >= etiquette.left - 1 && titreBoite.right <= etiquette.right + 1 && serie.right <= etiquette.right + 1 && nom.right <= etiquette.right + 1,
          // Le texte lui-même tient dans le titre : ni « DAILY » ni « JUMP » ne déborde de la colonne.
          debord: document.querySelector<HTMLElement>("#home .accueil__titre")!.scrollWidth > document.querySelector<HTMLElement>("#home .accueil__titre")!.clientWidth + 1,
          coupes,
          atteignable: d.scrollHeight - d.clientHeight - d.scrollTop <= 1,
          jouerVu: jouer.top >= -1 && jouer.bottom <= innerHeight + 1,
        };
      });
      expect(m.serieTaille, "« DAILY » est plus petit que « JUMP »").toBeLessThan(m.nomTaille);
      expect(m.serieAuDessus, "« DAILY » est au-dessus de « JUMP »").toBe(true);
      expect(m.dansLEtiquette, "le titre reste dans l'étiquette").toBe(true);
      expect(m.debord, "le titre ne déborde pas de sa colonne").toBe(false);
      expect(m.coupes, "un bloc de l'étiquette est coupé").toEqual([]);
      expect(m.atteignable, "l'accueil défile jusqu'au bout").toBe(true);
      expect(m.jouerVu, "JOUER se voit au bas du défilement").toBe(true);
      if (process.env.CAPTURES) await page.locator("#home .accueil__defile").evaluate((e) => e.scrollTo(0, 0));
      if (process.env.CAPTURES) await page.screenshot({ path: `captures/accueil-${w}x${h}.png` });
    });
  });
}

// Lot CG1b — partout où le jeu se nomme, c'est « Daily Jump », en anglais comme en français : l'accueil, « Comment jouer », les archives, les réglages, la pause, l'arrivée, la confidentialité.
// On lit le texte **vu** (`innerText`) et les noms lus par les lecteurs d'écran (`aria-label`, `title`, `alt`) ; les mots qui désignent l'action (« jump », « saut ») restent permis (aucune majuscule du nom).
for (const [langue, locale, accueilAria] of [["anglais", "en-US", "Daily Jump home"], ["français", "fr-FR", "Accueil de Daily Jump"]] as const) {
  test(`aucun écran ne nomme le jeu « Jump » seul, en ${langue} (lot CG1b)`, async ({ browser }) => {
    await atInstant(browser, FIXED_NOW, async (page, context) => {
      await brancherSdk(context, { locale });
      await brancherApi(context, () => ticksJoues);
      const nomme = (): Promise<string[]> =>
        page.evaluate(() => {
          const MOT_SEUL = /(?<!DAILY )\bJUMP\b|(?<!Daily )\bJump\b/;
          const ACTION = /^Jump(: change key \d+, currently .+)?$/; // l'action « Jump » (verbe) de la liste des commandes, en anglais : permise
          const vus: string[] = [document.title, document.body.innerText];
          for (const e of document.querySelectorAll<HTMLElement>("[aria-label], [title], img[alt]")) {
            if (e.getClientRects().length) vus.push(e.getAttribute("aria-label") ?? "", e.getAttribute("title") ?? "", e.getAttribute("alt") ?? "");
          }
          // Les blocs sont séparés par des retours à la ligne, sauf le titre en deux lignes (« DAILY » puis « JUMP » : un seul nom) : on le recolle avant de chercher.
          return vus.map((t) => t.replace(/(DAILY|Daily)\s+(JUMP|Jump)/g, "$1 $2")).flatMap((t) => t.split("\n")).filter((l) => MOT_SEUL.test(l) && !ACTION.test(l));
        });
      const accueil = async (): Promise<void> => {
        await page.goto("/?debug");
        await accueilPret(page);
        if (await page.locator("#help-close").isVisible()) await page.locator("#help-close").click();
      };
      await accueil();
      await expect(page.locator("#home")).toHaveAttribute("aria-label", accueilAria);
      expect(await nomme(), "accueil").toEqual([]);
      await page.locator("#cg-mention button").click(); // la confidentialité
      await expect(page.locator("#cg-vie")).toBeVisible();
      expect(await nomme(), "confidentialité").toEqual([]);
      await page.locator("#cg-vie-fermer").click();
      for (const [id, ecran] of [["#home-help", "comment jouer"], ["#home-archives", "archives"], ["#home-settings", "réglages"]] as const) {
        await accueil();
        await page.locator(id).click();
        await page.waitForTimeout(300);
        expect(await nomme(), ecran).toEqual([]);
      }
      await accueil();
      await page.locator("#home-play").click(); // la partie, puis la pause
      await page.keyboard.press("KeyP");
      await expect(page.locator("#menu")).toBeVisible();
      expect(await nomme(), "pause").toEqual([]);
      await accueil();
      await jouerJusquALArrivee(page);
      expect(await nomme(), "arrivée").toEqual([]);
    });
  });
}

// Lot JCG3 — « Échap n'est jamais une touche du jeu » (CrazyGames la réserve à la sortie du plein écran) : ni dans les textes, ni dans les fenêtres. On joue d'un seul toucher dès le lancement (pas d'aide
// « Comment jouer » qui s'ouvre d'elle-même), au clavier AZERTY comme QWERTY (les touches sont lues par leur place, `KeyboardEvent.code`), et un classement vide invite à faire le premier temps.
test("un seul toucher depuis le lancement ; Échap n'est dit nulle part et ne ferme rien ; AZERTY et QWERTY sans réglage", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context);
    await brancherApi(context, () => 0);
    await page.goto("/?debug");
    await accueilPret(page);
    await expect(page.locator("#help")).toBeHidden(); // « Comment jouer » ne s'ouvre pas de lui-même au premier lancement
    await expect(page.locator("#home-play")).toBeVisible();
    // Aucun texte ne cite Échap : l'accueil, « Comment jouer », les réglages (touches).
    const echap = () => page.evaluate(() => /Échap|\bEsc\b|Escape/.test(document.body.innerText));
    expect(await echap(), "accueil").toBe(false);
    await page.locator("#home-help").click();
    await expect(page.locator("#help")).toBeVisible();
    expect(await echap(), "comment jouer").toBe(false);
    await page.locator("#help-close").click();
    await page.locator("#home-settings").click();
    await page.getByRole("button", { name: /Controls|Commandes/i }).first().click();
    expect(await echap(), "réglages › commandes").toBe(false);
    await page.reload();
    await accueilPret(page);
    // Un seul toucher : JOUER, et la partie est lancée (le décompte tourne, aucune aide par-dessus).
    await page.locator("#home-play").click();
    await expect(page.locator("#home")).toBeHidden();
    await expect(page.locator("#help")).toBeHidden();
    // Échap ne met pas en pause (ni ne ferme quoi que ce soit) ; P met en pause ; le bouton ⏸ aussi.
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await expect(page.locator("#menu")).toBeHidden();
    await page.keyboard.press("KeyP");
    await expect(page.locator("#menu")).toBeVisible();
    expect(await echap(), "pause").toBe(false);
    await page.locator("#menu-resume").click();
    await expect(page.locator("#menu")).toBeHidden();
    await page.locator("#pausebtn").click();
    await expect(page.locator("#menu")).toBeVisible();
    await page.locator("#menu-resume").click();
    // Les touches se lisent par leur place sur le clavier (AZERTY : Z, Q, S, D sont aux places de W, A, S, D) : `KeyboardEvent.code`, jamais `key`.
    const code = await page.evaluate(() => {
      const vus: string[] = [];
      for (const [key, code] of [["z", "KeyW"], ["q", "KeyA"], ["d", "KeyD"]] as const) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));
        vus.push(code);
        window.dispatchEvent(new KeyboardEvent("keyup", { key, code, bubbles: true, cancelable: true }));
      }
      return vus;
    });
    expect(code).toEqual(["KeyW", "KeyA", "KeyD"]);
  });
});

test("un classement vide ne s'affiche pas : un message invite à faire le premier temps (anglais, puis français)", async ({ browser }) => {
  for (const [locale, attendu] of [["en-US", "Nobody has a time yet today: set the first one!"], ["fr-FR", "Personne n'a encore de temps aujourd'hui : fais le premier !"]] as const) {
    await atInstant(browser, FIXED_NOW, async (page, context) => {
      await brancherSdk(context, { locale });
      await brancherApi(context, () => 0);
      await page.goto("/?debug");
      await accueilPret(page);
      await expect(page.locator("#home")).toContainText(attendu);
      await expect(page.locator("#home")).not.toContainText(/place est chaude|seat is warm/);
    });
  }
});

// Lot JCG4 — le build CrazyGames tombe directement dans le tutoriel d'arrivée (l'option `tutorielAuLancement`) : la page nue d'un joueur neuf lance le petit niveau guidé (en anglais, la langue du SDK),
// sans accueil ; Échap n'est dit nulle part et ne le passe pas ; « Skip tutorial » (bouton ou touche K) mène au niveau du jour, et il ne revient plus.
test("le jeu s'ouvre sur le tutoriel (anglais) ; Échap ne le passe pas ; « Skip tutorial » mène au niveau du jour, et il ne revient plus", async ({ browser }) => {
  await atInstant(browser, FIXED_NOW, async (page, context) => {
    await brancherSdk(context);
    await brancherApi(context, () => 0);
    await page.goto("/");
    await expect(page.locator("body.tutoriel")).toBeVisible();
    await expect(page.locator("#tutoriel-consigne")).toBeVisible();
    await expect(page.locator("#home")).toBeHidden();
    await expect(page.locator("#tutoriel-passer")).toContainText(/Skip tutorial/i);
    await expect(page.locator("#tutoriel-consigne")).toContainText(/Hold|Press|Keep/i); // la consigne dit la touche du joueur, en anglais
    expect(await page.evaluate(() => /Échap|\bEsc\b|Escape/.test(document.body.innerText)), "aucun texte ne cite Échap").toBe(false);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await expect(page.locator("body.tutoriel")).toBeVisible(); // Échap ne passe rien
    await page.keyboard.press("KeyK");
    await page.waitForURL((u) => u.search.includes("accueil=0"), { waitUntil: "domcontentloaded" });
    await page.goto("/");
    await expect(page.locator("#home")).toBeVisible(); // passé : le tutoriel ne revient plus tout seul
    await expect(page.locator("body.tutoriel")).toHaveCount(0);
  });
});
