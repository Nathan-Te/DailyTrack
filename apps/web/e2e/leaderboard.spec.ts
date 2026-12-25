import { expect, test, type Browser, type Page, TODAY, newClockedContext } from "./fixtures";
import { dailyCircuit, encodeReplay, medalFor, runPilot } from "@cdj/sim";
import { shareLine } from "../src/share";
import { setLangue } from "../src/i18n";

// Ce processus Node a un `navigator` (langue de la machine) : la ligne attendue se calcule en français, comme celle du navigateur de test (`locale: "fr-FR"`).
void setLangue("fr", { ecrire: false });

// Deux « appareils » (deux contextes de navigateur isolés : chacun son identité) jouent chacun une course
// complète du circuit d'aujourd'hui, en accéléré (`?debug&timescale=6`) avec la rediffusion d'un pilote à la place du
// clavier, et se retrouvent dans le même classement, servi par le vrai serveur (SQLite en mémoire).
// Le rendu 3D demande WebGL : Chromium seulement.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.describe.configure({ mode: "serial" });
test.setTimeout(180_000);

const API = "http://127.0.0.1:8804"; // un serveur à lui : le classement doit être vide au départ
const day = TODAY;
const circuit = dailyCircuit(day);
const fast = runPilot(circuit.track, { grip: 1 });
const slow = runPilot(circuit.track, { grip: 0.78 });
const fastCode = encodeReplay(fast.replay);
const slowCode = encodeReplay(slow.replay);

async function newDevice(browser: Browser, api = API): Promise<Page> {
  const context = await newClockedContext(browser, { viewport: { width: 1000, height: 560 } });
  const page = await context.newPage();
  await page.goto(`/?debug&timescale=6&api=${encodeURIComponent(api)}`);
  await page.waitForFunction(() => window.__cdj?.phase === "countdown" || window.__cdj?.phase === "racing");
  return page;
}

/** Fait jouer une rediffusion à la page jusqu'à l'arrivée. */
async function race(page: Page, code: string) {
  await page.evaluate((c) => window.__cdj.autoplay(c), code);
  await page.waitForFunction(() => window.__cdj.phase === "finished", undefined, { timeout: 90_000 });
}

test("deux appareils, deux temps, un classement", async ({ browser }) => {
  // --- Appareil d'Alice : le meilleur temps ---
  const alice = await newDevice(browser);
  await race(alice, fastCode);
  await expect(alice.locator("#finish .big")).toHaveText(new RegExp(`^${Math.floor(fast.finishMs / 1000)},`));
  // Premier temps : le jeu demande un pseudo avant d'entrer au classement.
  await expect(alice.locator("#finish .online form")).toBeVisible();
  await alice.locator("#finish .online input").fill("<b>Alice</b>");
  await alice.locator("#finish .online button[type=submit]").click();
  await expect(alice.locator("#finish .online .error")).toContainText("1 à 20 caractères"); // pseudo refusé : rien n'est envoyé
  await alice.locator("#finish .online input").fill("Alice");
  await alice.locator("#finish .online button[type=submit]").click();
  await expect(alice.locator("#finish .online .rank")).toHaveText("1er sur 1");
  await expect(alice.locator("#board")).toContainText("Alice");
  // La ligne à partager reprend le rang donné par le serveur.
  await expect(alice.locator("#finish .share")).toHaveText(
    shareLine({ number: circuit.number, date: circuit.date, ms: fast.finishMs, medal: medalFor(fast.finishMs, circuit.medals), rank: 1, participants: 1 }),
  );

  // --- Appareil de Bob : un temps plus lent, une autre identité ---
  const bob = await newDevice(browser);
  await race(bob, slowCode);
  await bob.locator("#finish .online input").fill("Bob");
  await bob.locator("#finish .online button[type=submit]").click();
  await expect(bob.locator("#finish .online .rank")).toHaveText("2e sur 2");
  const rows = bob.locator("#board .row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Alice");
  await expect(rows.nth(1)).toContainText("Bob");
  await expect(rows.nth(1)).toHaveClass(/me/);

  // Le serveur a rejoué les deux courses et retrouvé exactement les temps du navigateur.
  const lb = await (await fetch(`${API}/api/day/${circuit.date}/leaderboard`)).json();
  expect(lb.participants).toBe(2);
  expect(lb.top.map((r: { name: string; ms: number }) => [r.name, r.ms])).toEqual([
    ["Alice", fast.finishMs],
    ["Bob", slow.finishMs],
  ]);

  // --- Le pseudo et l'envoi sont mémorisés : un nouveau tour plus lent n'envoie rien et ne redemande rien ---
  expect(await bob.evaluate(() => localStorage.getItem("cdj:name"))).toBe("Bob");
  expect(Number(await bob.evaluate((id) => localStorage.getItem(`cdj:sub:${id}`), circuit.track.id))).toBe(slow.finishMs);

  // --- Fantômes des autres : Bob passe de « son record » au « premier » (Alice), qui roule à sa place ---
  await bob.keyboard.press("KeyG");
  await expect(bob.locator("#ghostinfo")).toContainText("premier : Alice");
  await bob.waitForFunction(() => window.__cdj.phase === "racing"); // la course est lancée : le fantôme ne peut plus changer sur place
  expect(await bob.evaluate(() => window.__cdj.ghost !== null)).toBe(true);

  // Un autre choix en pleine course est annoncé comme « au prochain départ » (et non plus ignoré en silence) : lot 55, après « le premier » vient « ma sélection » (les fantômes
  // proposés tant que rien n'est choisi : le premier et celui devant toi, ici Alice dans les deux cas)…
  await bob.keyboard.press("KeyG");
  await expect(bob.locator("#ghostinfo")).toContainText("premier : Alice");
  await expect(bob.locator("#ghostinfo")).toContainText("→ ma sélection · 1");
  // …puis devient celui qui roule dès qu'on repart : Alice, dans le champ de fantômes choisis.
  await bob.keyboard.press("Enter");
  await expect(bob.locator("#ghostinfo")).toContainText("vs ma sélection · 1");
  await expect(bob.locator("#ghostinfo")).not.toContainText("→");
  await bob.waitForFunction(() => (window as unknown as { __cdjFantomes: { champ: number } }).__cdjFantomes?.champ === 1);
  expect(await bob.evaluate(() => (window as unknown as { __cdjFantomes: { entrees: string[] } }).__cdjFantomes.entrees)).toEqual(["Alice"]);

  await alice.context().close();
  await bob.context().close();
});

test("un classement injoignable ne gêne pas le jeu : message clair et bouton pour réessayer", { tag: "@regression" }, async ({ browser }) => {
  // Le planning du jour répond (sinon le jeu est « hors ligne, non classé », lot 14) ; ensuite plus personne n'écoute.
  const context = await newClockedContext(browser, { viewport: { width: 1000, height: 560 } });
  const info = { date: circuit.date, variant: 0, theme: null, trackId: circuit.track.id };
  await context.route("http://api.test/**", (route) => {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (new URL(route.request().url()).pathname === `/api/day/${circuit.date}`) return route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(info) });
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(`/?debug&timescale=6&api=${encodeURIComponent("http://api.test")}`);
  await page.waitForFunction(() => window.__cdj?.phase === "countdown" || window.__cdj?.phase === "racing");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await race(page, slowCode);
  await page.locator("#finish .online input").fill("Carol");
  await page.locator("#finish .online button[type=submit]").click();
  await expect(page.locator("#finish .online .error")).toContainText("injoignable");
  await expect(page.locator("#finish .online button")).toHaveText("Réessayer");
  await expect(page.locator("#finish .big")).toBeVisible(); // le temps reste affiché
  expect(errors).toEqual([]);
  await page.context().close();
});

test("sans adresse d'API, aucun classement n'apparaît", { tag: "@regression" }, async ({ browser }) => {
  const context = await newClockedContext(browser);
  const page = await context.newPage();
  await page.goto("/?debug&timescale=6");
  await page.waitForFunction(() => window.__cdj?.phase === "countdown" || window.__cdj?.phase === "racing");
  await race(page, slowCode);
  await expect(page.locator("#finish .big")).toBeVisible();
  await expect(page.locator("#finish .online")).toContainText(/non classée/i); // on le dit (lot 29), sans formulaire ni envoi
  await expect(page.locator("#finish .online input")).toHaveCount(0);
  await expect(page.locator("#board")).toBeHidden();
  await context.close();
});
