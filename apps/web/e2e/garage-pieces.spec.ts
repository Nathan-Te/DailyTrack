import { expect, modeRecette, test, type Page } from "./fixtures";
import { TOTAL_PIECES, campagneCircuit, encodeReplay, type Replay } from "@cdj/sim";

// Lots TCG11b et TCG11c : les pièces du Garage de Track — un parcours de joueur nouveau : équiper (ce qu'on a gagné seulement), courir (la pièce est sur la voiture), débloquer (finir le 1-1 de la
// campagne donne les jantes noires : la ligne « Nouvelle pièce » de l'arrivée, « Essayer » l'équipe, « Voir au Garage » ouvre la section sur elle, le compteur passe à 1).
// Les règles (table des déblocages, Du Jour, CrazyGames, serveur) : tests unitaires (`packages/sim`, `apps/api`, `test/piecesTcg11b.test.ts`) ; la mise en page : captures du lot.
test.skip(({ browserName }) => browserName !== "chromium", "WebGL : Chromium seulement");
test.setTimeout(150_000);

const CLE = "cdj:track:garage";
const API = "http://127.0.0.1:8787";

// Le parcours de Du Jour (la recette : `modeRecette`, le vrai serveur local) : c'est lui qui porte les pièces (jamais la production).
test.beforeEach(() => modeRecette());

/** Fait rouler une rediffusion pas à pas jusqu'à l'arrivée (indépendant de la vitesse de la machine). */
async function rouler(page: Page, replay: Replay) {
  await page.evaluate((code) => {
    window.__cdj.manual(true);
    window.__cdj.autoplay(code);
  }, encodeReplay(replay));
  for (let i = 0; i < 100 && (await page.evaluate(() => window.__cdj.phase)) !== "finished"; i++) await page.evaluate(() => window.__cdj.advance(60));
  expect(await page.evaluate(() => window.__cdj.phase)).toBe("finished");
}

test("équiper, courir, débloquer : une pièce verrouillée ne s'équipe pas ; le 1-1 donne les jantes noires, « Essayer » l'équipe, la course suivante la porte", async ({ page }) => {
  await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await expect(page.locator("#menu-principal")).toBeVisible();

  // Le Garage, sans rien de gagné : le compteur à zéro, une pièce verrouillée ne s'équipe pas.
  await page.locator("#menu-garage").click();
  const garage = page.locator("#garage");
  await expect(garage).toBeVisible({ timeout: 30_000 });
  await expect(garage.locator("#garage-pieces-compteur")).toHaveText(new RegExp(`\\b0 / ${TOTAL_PIECES} `), { timeout: 30_000 }); // la section des pièces est à la demande : une machine lente la fait attendre
  await garage.locator("#garage-onglet-flammes").click();
  await garage.locator('[data-piece="flammes:violette"]').click({ force: true }); // `aria-disabled` : le clic ne l'équipe pas… mais la voiture la porte pour l'œil (aperçu)
  expect(await page.evaluate(() => window.__cdj.voiture.pieces?.flammes)).toBe("orange");
  expect(await page.evaluate(() => window.__cdj.voiture.piecesEssai?.flammes)).toBe("violette");
  await expect(garage.locator(".garage-piece__apercu")).toBeVisible();
  await expect(garage.locator("#garage-turbo")).toHaveAttribute("aria-pressed", "true"); // le turbo s'allume pour montrer les flammes
  await garage.locator("#garage-onglet-plaque").click(); // changer de catégorie met fin à l'aperçu
  expect(await page.evaluate(() => window.__cdj.voiture.piecesEssai)).toBeNull();
  await garage.locator('[data-piece="plaque:damier"]').click({ force: true });
  expect(await page.evaluate(() => window.__cdj.voiture.piecesEssai?.plaque)).toBe("damier");
  await garage.locator("#garage-onglet-flammes").click();
  await expect(garage.locator('[data-piece="flammes:violette"]')).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => window.__cdj.voiture.piecesEssai)).toBeNull(); // fermer le Garage met fin à l'aperçu

  // Débloquer : le 1-1 de la campagne.
  await page.locator("#menu-campagne").click();
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  await rouler(page, campagneCircuit({ coupe: 0, circuit: 0 })!.authorReplay);
  const ligne = page.locator(".arrivee__piece");
  await expect(ligne).toBeVisible({ timeout: 15_000 });
  await expect(ligne).toHaveAttribute("data-piece", "jantes:noir");
  // « Essayer » équipe la pièce et la garde sur l'appareil.
  await page.locator("#finish-piece-essayer").click();
  expect(await page.evaluate(() => window.__cdj.voiture.pieces?.jantes)).toBe("noir");
  expect(await page.evaluate((k) => localStorage.getItem(k), CLE)).toContain('"jantes":"noir"');

  // « Voir au Garage » : la section s'ouvre sur la pièce, le compteur passe à 1.
  await page.locator("#finish-piece-garage").click();
  await expect(garage).toBeVisible({ timeout: 30_000 });
  await expect(garage.locator("#garage-pieces-compteur")).toHaveText(new RegExp(`\\b1 / ${TOTAL_PIECES} `), { timeout: 30_000 });
  await expect(garage.locator('[data-piece="jantes:noir"]')).toHaveClass(/garage-piece--equipee/);
  await page.keyboard.press("Escape");

  // Courir : la voiture de la course suivante porte la pièce (rendu chargé).
  await page.locator("#finish-home").click();
  await expect(page.locator("#campagne-panneau")).toBeVisible({ timeout: 60_000 });
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-2" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  await page.waitForFunction(() => window.__cdj.voiture.piecesChargees, undefined, { timeout: 30_000 });
  expect(await page.evaluate(() => window.__cdj.voiture.pieces?.jantes)).toBe("noir");
});

// Lot TCG11c — le scénario de Nathan, avec des choix offerts dès la première minute : GT mate deux tons, livrée flammes, numéro 72 en grand sur les portières, aileron GT, jantes à branches ;
// garder la configuration, puis le circuit (ici le 1-1 de la campagne) : la voiture qui court les porte toutes.
test("personnaliser franchement : mat, deux tons, flammes, 72 sur les portières, aileron GT, jantes à branches ; garder, courir", async ({ page }) => {
  // Ce qui est enregistré ne suffit pas : le nuanceur réellement compilé doit contenir le dessin (une greffe manquée laisse la voiture nue, sans aucune erreur).
  await page.addInitScript(() => {
    const w = window as unknown as { __nuanceurs: string[] };
    w.__nuanceurs = [];
    const compiler = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (nuanceur, texte) {
      if (texte.includes("#define USE_LIVREE") && texte.includes("gl_FragColor")) w.__nuanceurs.push(texte);
      compiler.call(this, nuanceur, texte);
    };
  });
  const compile = (...morceaux: string[]) => () => page.evaluate((m) => (window as unknown as { __nuanceurs: string[] }).__nuanceurs.some((n) => m.every((x) => n.includes(x))), morceaux);
  await page.goto(`/?home=1&debug&api=${encodeURIComponent(API)}`);
  await page.waitForFunction(() => window.__cdj?.ui.home === true, undefined, { timeout: 60_000 });
  await page.locator("#menu-garage").click();
  const garage = page.locator("#garage");
  await expect(garage.locator("#garage-pieces-compteur")).toBeVisible({ timeout: 30_000 });

  const choisir = async (onglet: string, champ: string, piece: string) => {
    await garage.locator(`#garage-onglet-${onglet}`).click();
    await garage.locator(`[data-champ="${champ}"][data-piece="${piece}"]`).click();
  };
  await choisir("peinture", "finition", "finition:mat");
  await choisir("peinture", "deuxTons", "deuxTons:capot");
  await choisir("livree", "livree", "livree:flammes");
  await garage.locator("#garage-onglet-sticker").click();
  for (let i = 0; i < 7; i++) await garage.locator("#garage-numero-dizaine").click();
  for (let i = 0; i < 2; i++) await garage.locator("#garage-numero-plus").click();
  await expect(garage.locator("#garage-numero-valeur")).toHaveText("72");
  await choisir("sticker", "numeroZone", "zone:portieres");
  await choisir("sticker", "numeroTaille", "taille:grand");
  await choisir("kit", "aileron", "aileron:gt");
  await choisir("jantes", "roue", "roue:branches");

  const voulu = { finition: "mat", deuxTons: "capot", livree: "flammes", numero: 72, numeroZone: "portieres", numeroTaille: "grand", aileron: "gt", roue: "branches" };
  expect(await page.evaluate(() => window.__cdj.voiture.pieces)).toMatchObject(voulu);
  // La livrée (flammes, rang 1) et le grand décor sont dans le nuanceur de la voiture, pas seulement dans le choix.
  await expect.poll(compile("#define P_LIV 1", "col = mix(col, uPT1, l1);"), { timeout: 30_000 }).toBe(true);
  // Sur le capot : une étoile pas encore gagnée se regarde, et se dessine sur la voiture.
  await garage.locator("#garage-onglet-sticker").click();
  await garage.locator('[data-emplacement="stickerC"]').click();
  await garage.locator('[data-champ="stickerC"][data-piece="sticker:nuage"]').click({ force: true }); // verrouillée (`aria-disabled`) : l'aperçu seulement
  await expect.poll(compile("#define P_STK", "uniform vec4 uPSt;", "vec2 pPorte"), { timeout: 30_000 }).toBe(true);

  // La couleur et le motif sont dans les onglets : un motif retire la grande livrée.
  await garage.locator("#garage-onglet-peinture").click();
  await garage.locator('[data-couleur="4"]').click();
  await expect(garage.locator('[data-couleur="4"]')).toHaveAttribute("aria-checked", "true");
  await garage.locator("#garage-onglet-livree").click();
  await garage.locator('[data-motif="flancs"]').click();
  await expect(garage.locator('[data-motif="flancs"]')).toHaveAttribute("aria-checked", "true");
  expect(await page.evaluate(() => [window.__cdj.voiture.choix.couleur, window.__cdj.voiture.choix.motif, window.__cdj.voiture.pieces?.livree])).toEqual([4, "flancs", "aucune"]);
  await garage.locator('[data-champ="livree"][data-piece="livree:flammes"]').click();
  await expect(garage.locator('[data-motif][aria-checked="true"]')).toHaveCount(0);

  // Garder, changer, reprendre.
  await garage.locator("#garage-config-garder-0").click();
  await choisir("livree", "livree", "livree:damier");
  expect(await page.evaluate(() => window.__cdj.voiture.pieces?.livree)).toBe("damier");
  await garage.locator("#garage-config-reprendre-0").click();
  expect(await page.evaluate(() => window.__cdj.voiture.pieces)).toMatchObject(voulu);
  await page.keyboard.press("Escape");

  await page.locator("#menu-campagne").click();
  await page.locator("#campagne-courir").click();
  await page.waitForFunction(() => window.__cdj?.campagne?.place === "1-1" && window.__cdj.phase !== "finished", undefined, { timeout: 60_000 });
  await page.waitForFunction(() => window.__cdj.voiture.piecesChargees, undefined, { timeout: 30_000 });
  expect(await page.evaluate(() => window.__cdj.voiture.pieces)).toMatchObject(voulu);
});
