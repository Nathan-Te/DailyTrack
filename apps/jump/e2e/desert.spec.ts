import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JC2 — le Désert dans le vrai jeu, par l'adresse d'essai `?bac=desert` (les quatorze morceaux de bout en bout) : le thème, les tourbillons et les dards dessinés là où la simulation les met,
// et les sables mouvants qui engloutissent celui qui s'arrête. Tout se lit en pas à pas (`manual` + `advance`).
// Captures du README : `CAPTURES=1 npx playwright test desert --project=chromium` (dans `apps/jump`) → `docs/jump/lots/img/lot-jc2-*.png`.

const T = 4096;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface J {
  phase: string;
  theme: { name: string };
  bac: { id: string; pieces: { id: string }[] } | null;
  desert: { sink?: number; whirls?: Box[]; darts?: { x: number; y: number }[]; simSink: number; simWhirls: Box[]; simDarts: Box[] } | null;
  attempt: { status: string; time: number };
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  restart(): void;
}

async function open(page: Page, search: string): Promise<string[] | null> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(`/${search}`);
  if (!(await hasWebGL(page))) return null;
  await page.waitForFunction(() => ["ready", "playing", "finished"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  return errors;
}

/** Met le niveau en marche (les cycles partent avec le chrono) puis le fige : tout se joue au pas. */
async function start(page: Page): Promise<void> {
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.restart();
    j.input(2);
    j.advance(1);
    j.input(0);
  });
}

const desert = (page: Page) => page.evaluate(() => (window as unknown as { __jump: J }).__jump.desert!);

/** Court vers la droite jusqu'aux sables, puis s'arrête `ticks` pas. */
async function sinkFor(page: Page, ticks: number): Promise<void> {
  await page.evaluate((n) => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.input(2);
    for (let k = 0; k < 600 && j.desert!.simSink === 0; k++) j.advance(1);
    j.input(0);
    j.advance(n);
  }, ticks);
}

test("`?bac=desert` : les quatorze morceaux dans leur thème, les dangers dessinés là où la simulation les met, le sable qui engloutit", async ({ page }) => {
  const errors = await open(page, "?bac=desert&debug&accueil=0");
  test.skip(errors === null, "pas de WebGL dans ce navigateur");
  const j = await page.evaluate(() => {
    const x = (window as unknown as { __jump: J }).__jump;
    return { bac: x.bac!, theme: x.theme.name };
  });
  expect(j.bac.id).toBe("bac-desert");
  expect(j.bac.pieces).toHaveLength(14);
  expect(j.theme).toBe("desert");

  await start(page);
  await page.evaluate(() => (window as unknown as { __jump: J }).__jump.advance(120));
  // Le dessin rattrape la simulation à l'image suivante.
  await expect
    .poll(async () => {
      const d = await desert(page);
      const whirls = d.whirls!.length === d.simWhirls.length && d.simWhirls.every((w, i) => Math.abs(d.whirls![i]!.x - w.x / T) < 1e-6);
      const darts = d.darts!.length === d.simDarts.length && d.simDarts.every((b, i) => Math.abs(d.darts![i]!.x - (b.x + b.w / 2) / T) < 1e-6);
      return whirls && darts;
    })
    .toBe(true);
  expect((await desert(page)).simWhirls.length).toBeGreaterThanOrEqual(2);

  await start(page);
  await sinkFor(page, 60);
  const sinking = await desert(page);
  expect(sinking.simSink).toBeGreaterThanOrEqual(30);
  await expect.poll(async () => (await desert(page)).sink).toBeGreaterThan(0);
  // Au bout du compte, le sable l'emporte.
  await page.evaluate(() => (window as unknown as { __jump: J }).__jump.advance(150));
  await expect.poll(async () => (await desert(page)).simSink).toBeLessThan(sinking.simSink);
  expect(errors).toEqual([]);
});

test("captures du README (lot JC2)", async ({ page }) => {
  test.skip(!process.env.CAPTURES, "captures à la demande (CAPTURES=1)");
  await page.setViewportSize({ width: 844, height: 390 });
  const shots: [string, string, number][] = [
    ["sables", "desert-gue", 0],
    ["tourbillon", "desert-tornade", 150],
    ["dards", "desert-idole", 220],
    ["scorpion", "desert-arene", 200],
  ];
  for (const [name, module, ticks] of shots) {
    const errors = await open(page, `?module=${module}&debug&accueil=0`);
    test.skip(errors === null, "pas de WebGL dans ce navigateur");
    await start(page);
    if (name === "sables") await sinkFor(page, 70);
    else await page.evaluate((n) => (window as unknown as { __jump: J }).__jump.advance(n), ticks);
    // Les aides de débogage ne sont là que pour piloter la page : elles ne sont pas du jeu.
    await page.evaluate(() => {
      for (const id of ["debug", "modname", "stamp", "astuces"]) document.getElementById(id)?.remove();
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(import.meta.dirname, `../../../docs/jump/lots/img/lot-jc2-${name}.png`) });
  }
});
