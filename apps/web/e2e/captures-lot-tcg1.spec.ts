import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRace, dailyCircuit, encodeReplay, parseDay, ReplayPlayer, runPilot, SIM_VERSION, stepRace } from "@cdj/sim";
import { test, newClockedContext, type Page } from "./fixtures";

// Lot TCG1 (outil, pas un test de CI) : les captures avant / après du README — le départ (« GO! »), le 2ᵉ point de passage (vert, série), le turbo, l'arrivée (ralenti).
//   CAPTURES=1 npx playwright test captures-lot-tcg1 --project=chromium                                   → après (cette branche)
//   CAPTURES=1 LABEL=avant BASE=http://localhost:4174 npx playwright test captures-lot-tcg1 --project=chromium   → avant (une construction de main servie à part)
// Le pilote automatique court le circuit du 18/10/2026 (`JOUR=…`) ; le record gardé est le même tour 17 s plus lent (les points de passage sont verts). Pas à pas (`__cdj.manual`),
// puis une seule image dessinée au moment voulu (le pas à pas ne dessine pas la scène) ; le panneau `?debug&fx` est masqué.
test.skip(!process.env.CAPTURES, "outil de capture : CAPTURES=1");
test.skip(({ browserName }) => browserName !== "chromium", "rendu 3D : Chromium seulement");
test.setTimeout(900_000);

const OUT = process.env.OUT ?? join(import.meta.dirname, "../../../docs/lots/img");
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE ?? "";
const LABEL = process.env.LABEL ?? "apres";

/** Un jour de jour (le circuit d'aujourd'hui, dans l'horloge des tests, est de nuit) : rallye, un super turbo, quatre points de passage. */
const JOUR = process.env.JOUR ?? "2026-10-18";
const circuit = dailyCircuit(parseDay(JOUR)!);
const pilote = runPilot(circuit.track, { grip: 0.9 });
const code = encodeReplay(pilote.replay);
/** Le record gardé : le même tour, 100 pas (≈ 0,8 s) plus lent au départ ; ses temps de passage sont ceux du pilote décalés d'autant (points de passage verts). */
const lent = { ...pilote.replay, runs: [{ count: 100, steer: 0, throttle: 0, brake: 0, respawn: 0 }, ...pilote.replay.runs] };
const course = createRace(circuit.track);
for (const lecteur = new ReplayPlayer(lent); course.finishMs < 0 && !lecteur.done; ) stepRace(course, lecteur.next());

type Cdj = { phase: string; race: { splits: number[] } | null; car: { turbo: number }; manual(on: boolean): void; advance(n: number): Promise<void>; autoplay(c: string): void };

/** Les quatre moments : la condition (dans la page) et les pas de plus une fois qu'elle est vraie. */
const MOMENTS = [
  { nom: "depart", quand: "racing", apres: 30 },
  { nom: "point-de-passage", quand: "splits2", apres: 24 },
  { nom: "turbo", quand: "turbo", apres: 36 },
  { nom: "arrivee", quand: "finished", apres: 0 },
] as const;

async function moment(page: Page, quand: string, apres: number) {
  await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.manual(true));
  await page.evaluate((c) => (window as unknown as { __cdj: Cdj }).__cdj.autoplay(c), code);
  for (let garde = 0; garde < 3000; garde++) {
    const vrai = await page.evaluate((q) => {
      const c = (window as unknown as { __cdj: Cdj }).__cdj;
      if (q === "racing") return c.phase === "racing";
      if (q === "splits2") return (c.race?.splits.length ?? 0) >= 2;
      if (q === "turbo") return c.phase === "racing" && c.car.turbo > 0;
      return c.phase === "finished";
    }, quand);
    if (vrai) break;
    await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.advance(4));
  }
  if (quand === "finished") {
    // L'arrivée en temps réel : le ralenti ralentit aussi la voiture, ce que le pas à pas ne fait pas (il avance la simulation à pleine vitesse).
    await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.manual(false));
    await page.waitForTimeout(Number(process.env.RALENTI_MS ?? 900));
    return;
  }
  for (let i = 0; i < apres; i += 6) await page.evaluate(() => (window as unknown as { __cdj: Cdj }).__cdj.advance(6));
  // Une image dessinée (temps réel, une image d'écart), puis de nouveau figée : la capture montre la scène et l'interface de ce pas.
  await page.evaluate(
    () =>
      new Promise<void>((fin) => {
        const c = (window as unknown as { __cdj: Cdj }).__cdj;
        c.manual(false);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            c.manual(true);
            fin();
          }),
        );
      }),
  );
}

test("captures avant / après du lot TCG1", async ({ browser }) => {
  const context = await newClockedContext(browser, { viewport: { width: 1280, height: 720 }, locale: "fr-FR", deviceScaleFactor: 1 });
  await context.addInitScript(
    ([id, replay, ms, splits, simVersion]) => {
      localStorage.setItem("cdj:name", "Nathan");
      localStorage.setItem("cdj:howto", "1");
      localStorage.setItem(`cdj:best:${id}`, JSON.stringify({ ms, splits, replay, simVersion }));
    },
    [circuit.track.id, encodeReplay(lent), course.finishMs, course.splits, SIM_VERSION] as const,
  );
  const page = await context.newPage();
  for (const m of MOMENTS) {
    await page.goto(`${BASE}/?debug&fx&seed=${JOUR}&home=0&appareil=ordinateur&palier=2`);
    await page.waitForSelector("#splash", { state: "detached", timeout: 90_000 });
    await page.addStyleTag({ content: "#tune-fx, #tune { display: none !important; }" });
    await moment(page, m.quand, m.apres);
    if (process.env.ETAT) console.log(m.nom, JSON.stringify(await page.evaluate(() => { const c = (window as unknown as { __cdj: Record<string, unknown> }).__cdj; return { fx: c.fx, s: c.sensations, phase: c.phase, car: { x: (c.car as {x:number}).x, turbo: (c.car as {turbo:number}).turbo, boost: (c.car as {boost:number}).boost } }; })));
    await page.screenshot({ path: join(OUT, `lot-TCG1-${m.nom}-${LABEL}.jpg`), type: "jpeg", quality: 82 });
  }
  await context.close();
});
