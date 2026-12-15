import { parisDay } from "@cdj/clock";
import { expect, test as base, type Browser, type BrowserContext, type Page } from "@playwright/test";

// Horloge maîtrisée (retouche 29b) : aucun test ne dépend de l'heure réelle ni ne peut changer de jour en cours de route.
//   - `playwright.config.ts` fixe UNE FOIS un décalage (E2E_CLOCK_OFFSET_MS) tel que « maintenant » tombe à FIXED_NOW (midi UTC, 20/10/2026) ;
//   - côté API : les serveurs de test démarrent avec `TEST_CLOCK_OFFSET_MS` = ce décalage (variable réservée aux tests, refusée en production,
//     voir apps/api/src/config.ts) ;
//   - côté navigateur : `Date` décalé de la même valeur (script d'initialisation), l'heure avance en temps réel ; le Salon se cale sur l'heure
//     du serveur : sans cela, il verrait un changement de session au chargement. **Pas `page.clock.install`** (essayé, mesuré) : il remplace
//     `requestAnimationFrame` par un minuteur de 16 ms qui ignore le rendu (34 images/s simulées contre 3,5 réelles en rendu logiciel) et
//     affame le fil principal : les pages deviennent plus lentes et les tests plus instables, pas moins. Seul `Date` est décalé ;
//   - côté test (Node) : `TODAY` / `FIXED_NOW` remplacent `Date.now()` pour calculer « aujourd'hui ».
// Midi UTC : un run de moins de douze heures reste dans la même journée.
export const FIXED_NOW = Date.parse("2026-10-20T12:00:00Z");
/** Numéro de jour UTC (jours depuis 1970) de l'horloge de test. */
export const TODAY = parisDay(FIXED_NOW); // « aujourd'hui » = la date à Paris (lot 31)
/** Décalage entre l'heure réelle et l'horloge de test (posé par playwright.config.ts avant le démarrage des workers). */
const OFFSET = Number(process.env.E2E_CLOCK_OFFSET_MS ?? FIXED_NOW - Date.now());

/** Décale `Date` (constructeur sans argument, `Date.now()`) de `offset` ms ; minuteurs, `performance.now` et rAF restent réels. */
// Lot PDJ1 : le parcours de Daily Track sur Du Jour (`parcoursDailyTrack`, tutoriel au premier passage, menu à grandes tuiles) est **allumé dans la construction des e2e** (sans `VITE_PRODUCTION`,
// comme la recette) et **coupé en production**. Les specs existants testent l'accueil et les options d'essai d'avant : tout `goto` vers la page de Track y reçoit `parcours=0` (`parcours.ts` : l'adresse ne peut
// que couper l'option ; `prod` couperait aussi `?palier`, `?voiture`, `?seed`…), sauf dans un spec qui veut la recette (`modeRecette()` ; `parcours.spec.ts`). Un seul état par worker (les tests y passent un à un).
let recette = false;
/** À appeler au début d'un spec (ou d'un `describe`) qui veut le parcours (la recette) : les adresses de Track ne reçoivent plus `parcours=0`. Remis à zéro avant chaque test qui ne le demande pas. */
export function modeRecette(): void {
  recette = true;
}
/** L'adresse d'une page de Track avec `parcours=0` (l'accueil d'avant) : `/`, `/track/` ; le reste (portail, Jump, outils, `about:blank`) ne change pas. */
export function enProduction(url: string): string {
  let u: URL;
  try {
    u = new URL(url, "http://localhost:4173");
  } catch {
    return url;
  }
  const piste = (u.origin === "http://localhost:4173" && u.pathname === "/") || /^\/track\/(index\.html)?$/.test(u.pathname);
  if (!piste || u.searchParams.has("parcours") || u.protocol === "about:") return url;
  const [sansAncre, ancre] = url.split("#", 2);
  return `${sansAncre}${sansAncre!.includes("?") ? "&" : "?"}parcours=0${ancre === undefined ? "" : `#${ancre}`}`;
}
function adresses(page: Page): void {
  const goto = page.goto.bind(page);
  page.goto = ((url: string, options?: Parameters<Page["goto"]>[1]) => goto(recette ? url : enProduction(url), options)) as Page["goto"];
}

async function shiftDate(context: BrowserContext, offsetMs: number = OFFSET): Promise<void> {
  context.on("page", adresses);
  await context.addInitScript((offset: number) => {
    const Real = Date;
    class Shifted extends Real {
      constructor(...args: unknown[]) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        super(...((args.length === 0 ? [Real.now() + offset] : args) as [any]));
      }
      static override now() {
        return Real.now() + offset;
      }
    }
    (globalThis as { Date: DateConstructor }).Date = Shifted as unknown as DateConstructor;
  }, offsetMs);
}

// Contextes supplémentaires (`newClockedContext`, `newContextAt`) : fermés à la fin du test qui les a ouverts (retouche 31b). Playwright ne
// ferme que le contexte de la fixture `page` : un contexte ouvert à la main restait ouvert dans le navigateur du worker, et ses pages
// (le Salon, une rediffusion) continuaient de dessiner en rendu logiciel pendant tous les tests suivants de ce worker. Mesuré : après
// watch-serveur.spec.ts (deux pages jamais fermées), le premier chargement de watch.spec.ts:16 prenait 77 s au lieu de 2, et le test
// dépassait son délai à chaque fois ; seul, il passe en 26 s.
const opened = new Set<BrowserContext>();

/** Garde un contexte ouvert après la fin du test (specs en série dont les appareils servent d'un test à l'autre) : le spec le ferme lui-même. */
export function keepOpen(context: BrowserContext): void {
  opened.delete(context);
}

export const test = base.extend<{ closeExtraContexts: void; recetteRemise: void }>({
  // Les contextes et pages ouverts à la main (`browser.newContext`, `browser.newPage` : un téléphone, une autre langue) reçoivent aussi `parcours=0` : un seul endroit pour tous les specs.
  browser: [
    async ({ browser }, use) => {
      const nouveauContexte = browser.newContext.bind(browser);
      browser.newContext = (async (options?: Parameters<Browser["newContext"]>[0]) => {
        const contexte = await nouveauContexte(options);
        contexte.on("page", adresses);
        return contexte;
      }) as Browser["newContext"];
      const nouvellePage = browser.newPage.bind(browser);
      browser.newPage = (async (options?: Parameters<Browser["newPage"]>[0]) => {
        const page = await nouvellePage(options);
        adresses(page);
        return page;
      }) as Browser["newPage"];
      await use(browser);
    },
    { scope: "worker" },
  ],
  // Chaque test repart de l'accueil d'avant : un spec de la recette le redemande (`modeRecette()` au début du test).
  recetteRemise: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      recette = false;
      await use();
    },
    { auto: true },
  ],
  context: async ({ context }, use) => {
    await shiftDate(context);
    await use(context);
  },
  closeExtraContexts: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use();
      const left = [...opened];
      opened.clear();
      await Promise.all(left.map((c) => c.close().catch(() => {})));
    },
    { auto: true },
  ],
});

/** Un contexte supplémentaire (autre appareil) avec la même horloge maîtrisée ; fermé à la fin du test (voir `keepOpen`). */
export async function newClockedContext(browser: Browser, options: Parameters<Browser["newContext"]>[0] = {}): Promise<BrowserContext> {
  const context = await browser.newContext(options);
  opened.add(context);
  await shiftDate(context);
  return context;
}

/**
 * Un contexte dont l'horloge vaut `instantMs` à l'ouverture (puis avance normalement) : pour les passages de minuit de Paris et les joueurs de
 * fuseaux différents (`timezoneId`). L'horloge des serveurs de test reste celle de `playwright.config.ts`. Fermé à la fin du test.
 */
export async function newContextAt(browser: Browser, instantMs: number, options: Parameters<Browser["newContext"]>[0] = {}): Promise<BrowserContext> {
  const context = await browser.newContext(options);
  opened.add(context);
  await shiftDate(context, instantMs - Date.now());
  return context;
}

export { expect };
export type { Browser, BrowserContext, Page };

/** « Maintenant » sur l'horloge de test, côté Node (pour simuler un serveur qui répond avec l'heure du navigateur). */
export const clockNow = () => Date.now() + OFFSET;

/** Ce navigateur sait-il créer un contexte WebGL ? (Le Firefox de la CI, non : le jeu ne démarre pas, `__cdj` n'existe jamais.) */
export const hasWebGL = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  });
