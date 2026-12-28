import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { verifierAccueilTelephone, verifierFocusTactile } from "./accueilTelephone";

// Lot T1 — LE test de navigateur du nouveau parcours (règle R13 : un unitaire d'abord, un seul e2e par parcours de joueur ; les règles de la partie sont dans
// `packages/tower-sim/test/partie.test.ts`). Chromium seulement : le déterminisme dans les trois navigateurs est celui du banc (`determinisme.spec.ts`).
// Le parcours : charger `?scenario=essai`, jouer au clavier, voir le HUD changer, perdre des vies, atteindre l'écran de fin, « Rejouer » et retrouver le fantôme de la partie.

interface Porte {
  vue(): { phase: string; numero: number; vies: number; hauteurMm: number; tombees: number; pieces: { x: number; rot: number; etat: string }[]; active: number };
  manuel(oui?: boolean): void;
  recommencer(): void;
  commandesBot(): number;
  avancer(n: number, commandes?: number): void;
  fantome(): number;
  etatFantome(): { etat: string; meilleure: boolean; diamant: boolean };
  rediffusion(): string | null;
  partie(): { resultat(): { hauteurMm: number } | null };
  contenu(): { theme?: string };
  medailles(): { medailles: { auteur: number; or: number; argent: number; bronze: number } | null; provisoire: boolean; enCalcul: boolean };
}
declare global {
  interface Window {
    __tower: Porte;
  }
}

/** Ouvre le jeu d'un jour par l'accueil : l'aide « Comment jouer » est déjà vue (sinon elle s'ouvre au premier lancement), puis JOUER (le jeu et la physique se chargent à la demande). */
async function jouerLeJour(page: import("@playwright/test").Page, adresse: string): Promise<void> {
  await page.addInitScript(() => localStorage.setItem("tower:aide:vu", "1"));
  await page.goto(adresse);
  await verifierLiensCommunaute(page);
  await page.locator("#accueil-jouer").click();
  await page.waitForSelector("html[data-ready=true] .tower__scene");
  await expect(page.locator("#communaute")).toBeHidden(); // lot S1 : jamais en partie
}

/** Lots S1 et S1b : Discord et Ko-fi sur l'accueil — deux plaques de 44 px (l'icône seule, nom lu par `aria-label`) à gauche, en liens sortants, qui ne chevauchent ni JOUER ni « Comment jouer ». */
async function verifierLiensCommunaute(page: import("@playwright/test").Page): Promise<void> {
  await expect(page.locator("#communaute")).toBeVisible();
  const rect = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const plaques = [await rect("#communaute-discord"), await rect("#communaute-kofi")];
  const vue = page.viewportSize()!;
  for (const b of plaques) {
    expect(b.height).toBe(44);
    expect(b.width).toBe(44);
    expect(b.x).toBeLessThan(vue.width / 4);
    for (const autre of [await rect("#accueil-jouer"), await rect("#accueil-aide")]) {
      const recouvre = Math.min(b.x + b.width, autre.x + autre.width) - Math.max(b.x, autre.x) > 2 && Math.min(b.y + b.height, autre.y + autre.height) - Math.max(b.y, autre.y) > 2;
      expect(recouvre).toBe(false);
    }
  }
  for (const [id, href] of [["discord", "https://discord.gg/2KZkUSpDej"], ["kofi", "https://ko-fi.com/C7X829MCE1"]] as const) {
    const lien = page.locator(`#communaute-${id}`);
    await expect(lien).toHaveAttribute("href", href);
    await expect(lien).toHaveAttribute("target", "_blank");
    await expect(lien).toHaveAttribute("rel", "noopener noreferrer");
    await expect(lien).toHaveText("");
    await expect(lien).toHaveAttribute("aria-label", /.+/);
  }
}

// Lot S1b (docs/tests.md : l'accueil d'un jeu s'ouvre d'abord en portrait sur un téléphone — parcours Essentiel) : 390 × 844 et 360 × 640. L'étiquette est complète (l'écran défile), les plaques ne la recouvrent pas, aucun anneau au toucher.
for (const vue of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
  test(`accueil sur téléphone en portrait (${vue.width}×${vue.height}) : l'étiquette est complète, Discord et Ko-fi ne la recouvrent pas, aucun anneau de focus au toucher`, async ({ browser }) => {
    const contexte = await browser.newContext({ viewport: vue, hasTouch: true, isMobile: true });
    try {
      const page = await contexte.newPage();
      await page.addInitScript(() => localStorage.setItem("tower:aide:vu", "1"));
      await page.goto("/");
      await page.waitForSelector("#accueil-jouer");
      await expect(page.locator("#communaute")).toBeVisible();
      await verifierFocusTactile(page, "#accueil-ecran", { focusAttendu: false });
      await verifierAccueilTelephone(page, { etiquette: ".accueil__scene > .doux-panneau", defile: ".accueil__defile", blocs: [".accueil__tuile", "#accueil-jouer"], principal: "#accueil-jouer", barre: ".accueil__barre .dj-barre-jeu" });
    } finally {
      await contexte.close();
    }
  });
}
const GAUCHE = 1;
const DESCENDRE = 8;

test("une partie de la suite d'essai : clavier, HUD, vies perdues, écran de fin, rejouer et fantôme", async ({ page }) => {
  await page.goto("/?scenario=essai&tactile=0");
  await page.waitForSelector("html[data-ready=true]");
  await expect(page.locator(".tower__scene")).toBeVisible();

  // Le HUD au départ : 0 m, pièce 1/40, trois vies ; la plaque « Suivante » ; pas d'objectif de médaille (lot T3) ; pas de boutons tactiles (souris).
  await expect(page.locator(".bande__hauteur")).toHaveText(/^0[,.]000\s*m$/i);
  await expect(page.locator(".bande__pieces")).toHaveText("1/40");
  await expect(page.locator(".bande__vies")).toHaveAttribute("aria-label", /3/);
  await expect(page.locator(".suivante")).toBeVisible();
  await expect(page.locator(".commande--tourner")).toBeHidden();
  await expect(page.locator("#fin-ecran")).toBeHidden();

  // Au clavier : ← déplace la pièce active (un maintien répète), ↑ la fait pivoter.
  const avant = await page.evaluate(() => ({ x: window.__tower.vue().pieces[0]!.x, rot: window.__tower.vue().pieces[0]!.rot }));
  await page.keyboard.down("ArrowLeft");
  await page.waitForFunction((x) => window.__tower.vue().pieces[0]!.x <= x - 1.5, avant.x);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await page.waitForFunction((rot) => window.__tower.vue().pieces[0]!.rot !== rot, avant.rot);

  // Puis le test avance lui-même, tick par tick (aucune attente sur une durée) : trois pièces posées au centre, le HUD compte.
  await page.evaluate(() => window.__tower.manuel(true));
  await page.evaluate((d) => {
    const T = window.__tower;
    for (let i = 0; i < 3000 && T.vue().numero < 3; i++) T.avancer(1, d);
  }, DESCENDRE);
  await expect(page.locator(".bande__pieces")).toHaveText("3/40");
  await expect.poll(() => page.locator(".bande__hauteur").textContent()).not.toMatch(/^0[,.]000/);

  // Une pièce poussée dans le vide : une vie de moins, une seule, et le HUD le dit.
  const viesAvant = await page.evaluate(() => window.__tower.vue().vies);
  await page.evaluate(
    ([g, d]) => {
      const T = window.__tower;
      const id = T.vue().active;
      for (let i = 0; i < 4000 && T.vue().pieces[id]!.etat !== "perdue"; i++) T.avancer(1, i < 20 ? g! : d!);
    },
    [GAUCHE, DESCENDRE],
  );
  expect(await page.evaluate(() => window.__tower.vue().vies)).toBe(viesAvant - 1);
  await expect(page.locator(".bande__vies")).toHaveAttribute("aria-label", new RegExp(String(viesAvant - 1)));

  // On va jusqu'à la fin : chaque pièce part dans le vide jusqu'à la dernière vie.
  await page.evaluate(
    ([g, d]) => {
      const T = window.__tower;
      let id = -1;
      let k = 0;
      for (let i = 0; i < 40000 && T.vue().phase !== "fini"; i++) {
        const a = T.vue().active;
        if (a !== id) {
          id = a;
          k = 0;
        }
        T.avancer(1, k++ < 20 ? g! : d!);
      }
    },
    [GAUCHE, DESCENDRE],
  );
  await expect(page.locator("#fin-ecran")).toBeVisible();
  await expect(page.locator(".fin__hauteur")).not.toBeEmpty();
  await expect(page.locator("#fin-posees")).toContainText("/40");
  await expect(page.locator("#fin-tombees")).toHaveText("3");
  await expect(page.locator("#fin-rejouer")).toBeFocused();
  // La partie qui vient de finir est ta meilleure : on en garde la REDIFFUSION, et la silhouette du fantôme est l'état final de cette partie rejouée (calculée tranche par tranche, juste après la fin).
  await expect.poll(() => page.evaluate(() => window.__tower.rediffusion())).toMatch(/^[A-Za-z0-9_-]{20,}$/);
  await expect.poll(() => page.evaluate(() => window.__tower.etatFantome().meilleure)).toBe(true);

  // « Rejouer » : une nouvelle partie. Lot T6 : le fantôme de la précédente est ÉTEINT par défaut (rien derrière la tour) ; le bouton le rallume, en un seul contour.
  await page.locator("#fin-rejouer").click();
  await expect(page.locator("#fin-ecran")).toBeHidden();
  await expect(page.locator(".bande__pieces")).toHaveText("1/40");
  expect(await page.evaluate(() => window.__tower.vue().vies)).toBe(3);
  expect(await page.evaluate(() => window.__tower.etatFantome())).toMatchObject({ etat: "aucun", meilleure: true });
  expect(await page.evaluate(() => window.__tower.fantome())).toBe(0);
  await page.locator("#fantome").click();
  await expect.poll(() => page.evaluate(() => window.__tower.etatFantome().etat)).toBe("meilleure");
  expect(await page.evaluate(() => window.__tower.fantome())).toBeGreaterThan(0);
});

// Lot T3 — les médailles et le bot. Un jour PRÉPARÉ (deux sont dans `packages/tower-sim/test/fixtures/jours/`, préparés par `npm run preparer:tower` ; aucun n'est commité dans l'application) est
// servi à la place de `jours/2026-11-06.json` : médailles du fichier, preuve de l'auteur (hors production, pour `&bot`), thème du jour (banquise).
const JOUR_PREPARE = readFileSync(new URL("../../../packages/tower-sim/test/fixtures/jours/2026-11-06.json", import.meta.url), "utf8");
const MEDAILLES = (JSON.parse(JOUR_PREPARE) as { medailles: { auteur: number; bronze: number } }).medailles;
const DIAMANT = MEDAILLES.auteur;
/** Un seuil en millimètres tel que le HUD l'écrit (« 23,090 m » en français, « 23.090 m » en anglais). */
const seuil = (mm: number): RegExp => new RegExp(`${String(mm).slice(0, -3)}[,.]${String(mm).slice(-3)}`);

test("un jour préparé : l'objectif de médaille dans le HUD, le thème du jour, puis le bloc « Médailles du jour » à la fin", async ({ page }) => {
  await page.route("**/jours/2026-11-06.json", (r) => r.fulfill({ contentType: "application/json", body: JOUR_PREPARE }));
  await jouerLeJour(page, "/?seed=2026-11-06&tactile=0");
  expect(await page.evaluate(() => window.__tower.contenu().theme)).toBe("banquise");
  // L'objectif : la première médaille (Bronze) et son seuil en mètres, d'après le fichier, sans « Médailles en calcul… ».
  await expect(page.locator(".objectif")).toBeVisible();
  await expect(page.locator(".objectif")).toContainText(/Bronze/i);
  await expect(page.locator(".objectif")).toContainText(seuil(MEDAILLES.bronze));
  expect(await page.evaluate(() => window.__tower.medailles())).toMatchObject({ provisoire: false, enCalcul: false });
  // Une partie menée au bout, au centre, tout droit : l'écran de fin porte le bloc des médailles (quatre cases) et la médaille obtenue.
  await page.evaluate(() => {
    const T = window.__tower;
    T.manuel(true);
    for (let i = 0; i < 40000 && T.vue().phase !== "fini"; i++) T.avancer(1, 8);
  });
  await expect(page.locator("#fin-ecran")).toBeVisible();
  await expect(page.locator("#fin-medailles .dj-medaille")).toHaveCount(4);
  await expect(page.locator("#fin-medailles-note")).toContainText(/encore|Diamant/i);
});

test("?bot : le bot rejoue la preuve du jour et finit exactement sur son Diamant", async ({ page }) => {
  await page.route("**/jours/2026-11-06.json", (r) => r.fulfill({ contentType: "application/json", body: JOUR_PREPARE }));
  await jouerLeJour(page, "/?seed=2026-11-06&bot&tactile=0");
  await page.waitForFunction(() => window.__tower.vue().phase === "jeu");
  await page.waitForFunction(() => window.__tower.commandesBot() > 0); // la preuve du bot arrive par un morceau chargé à la demande : le test avance seulement quand elle est là
  await page.evaluate(() => {
    const T = window.__tower;
    T.manuel(true);
    T.recommencer();
    for (let i = 0; i < 60000 && T.vue().phase !== "fini"; i++) T.avancer(1);
  });
  expect(await page.evaluate(() => window.__tower.partie().resultat()!.hauteurMm)).toBe(DIAMANT);
  await expect(page.locator("#fin-ecran")).toBeVisible();
  await expect(page.locator("#fin-medailles-session")).toContainText(/Diamant du jour|Today's Diamond/);
  await expect(page.locator("#fin-medaille")).toHaveText(/Diamant/i);
});

// Lot T10 — les rafales : la manche à air annonce, la même rafale abat le mât et laisse la tour large debout.
for (const [scenario, tient] of [["mat", false], ["large", true]] as const) {
  test(`?scenario=${scenario} : la manche à air annonce la rafale, ${tient ? "la tour large tient (« Ouf ! »)" : "le mât s'écroule"}`, async ({ page }) => {
    await page.goto(`/?scenario=${scenario}&tactile=0`);
    await page.waitForFunction(() => window.__tower?.vue().phase === "jeu");
    await expect(page.locator("#rafale")).toBeVisible();
    await expect(page.locator("#rafale")).toHaveAttribute("aria-label", /rafale|gust/i);
    const r = await page.evaluate(() => {
      const T = window.__tower;
      T.manuel(true);
      // Jusqu'au lever de la deuxième rafale : un mât ébranlé met quelques secondes à basculer.
      let souffles = 0;
      let rafales = 0;
      let avant = false;
      for (let i = 0; i < 6000 && T.vue().phase === "jeu"; i++) {
        T.avancer(1, 8);
        const r = T.vue().rafale;
        if (r && !avant && ++rafales === 2) break;
        avant = r !== null;
        if (r?.etape === "souffle") souffles++;
      }
      return { souffles, vies: T.vue().vies };
    });
    expect(r.souffles).toBeGreaterThan(60);
    if (tient) expect(r.vies).toBe(3);
    else expect(r.vies).toBeLessThan(3);
  });
}

// Lot T7 (règle M2, comme le test de Jump) — LE test de navigateur du nouveau parcours : Réglages › Commandes, « Tourner » sur Z, et la nouvelle touche agit en partie ; l'aide et « Comment jouer » citent Z.
// Tout le reste (actions, touches d'origine, mêmes bits et même rediffusion, manette, stockage, archives…) est testé sans navigateur (`apps/tower/test`).
test("Réglages › Commandes : Tourner sur Z, puis Z fait tourner la pièce en partie, et l'aide dit Z (lot T7)", async ({ page }) => {
  await page.goto("/?scenario=essai&tactile=0");
  await page.waitForSelector("html[data-ready=true] .tower__scene");
  await page.evaluate(() => localStorage.removeItem("cdj:commandes:tower"));
  // Au départ, l'aide des commandes est une ligne sous la bande ; elle cite les touches (« tourner »).
  await expect(page.locator(".aide-ligne")).toContainText(/tourner/i);
  // La pause (P), puis Réglages › Commandes : la case de la première touche de « Tourner » attend la nouvelle touche ; KeyZ (la touche physique) la remplace.
  await page.keyboard.press("KeyP");
  await page.locator("#pause-reglages").click();
  await expect(page.locator("#reglages-ecran")).toBeVisible();
  await page.locator('#reglages-commandes [data-focus="k:tourner:0"]').click();
  await expect(page.locator("#reglages-commandes .dj-commande__touche--attente")).toContainText("…");
  await page.keyboard.press("KeyZ");
  await expect(page.locator('#reglages-commandes [data-action="tourner"]')).toContainText("Z");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cdj:commandes:tower")!).clavier.tourner[0])).toBe("KeyZ");
  // « Comment jouer », ouvert depuis la pause, dit Z : le schéma est redessiné avec les touches choisies.
  await page.keyboard.press("Escape"); // ferme Réglages, la pause reste
  await expect(page.locator("#reglages-ecran")).toBeHidden();
  await expect(page.locator("#pause-ecran")).toBeVisible();
  await page.locator("#pause-aide").click();
  await expect(page.locator("#aide-ecran .aide__schema")).toContainText("Z");
  await page.locator("#aide-ok").click();
  // Retour à la partie : Z fait tourner la pièce, comme ↑ avant ; la ligne d'aide dit Z.
  await page.keyboard.press("Escape");
  await expect(page.locator("#pause-ecran")).toBeHidden();
  await expect(page.locator(".aide-ligne")).toContainText("Z");
  const rot = await page.evaluate(() => window.__tower.vue().pieces[0]!.rot);
  await page.keyboard.press("KeyZ");
  await page.waitForFunction((avant) => window.__tower.vue().pieces[0]!.rot !== avant, rot);
  await page.evaluate(() => localStorage.removeItem("cdj:commandes:tower"));
});
