import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JC1 — les canons, les boulets et les patrouilleurs dans le vrai jeu, par l'adresse d'essai `?bac=canons` (les onze morceaux à canons et à ennemis, de bout en bout) : l'avertissement
// dessiné est celui de la simulation au pas près, les boulets dessinés sont là où elle les met, les patrouilleurs aussi (et marchent dans les deux sens). Tout se lit en pas à pas
// (`manual` + `advance`) ; le dessin rattrape la simulation à l'image suivante, on attend cet état et on ne compte jamais une durée.

const T = 4096;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface CannonsDebug {
  count: number;
  enemyCount: number;
  warn?: number[];
  flash?: number[];
  recoil?: number[];
  balls?: { cannon: number; x: number; y: number; age: number }[];
  enemyVisible?: boolean[];
  enemyX?: number[];
  enemyY?: number[];
  enemyDir?: number[];
  opacity?: number;
  qs: number[];
  simWarn: number[];
  simBalls: Box[];
  simEnemies: Box[];
  simEnemyAlive: boolean[];
}
interface J {
  phase: string;
  bac: { id: string; pieces: { id: string; variant: number; col0: number; col1: number }[] } | null;
  cannons: CannonsDebug | null;
  attempt: { status: string; time: number };
  manual(on: boolean): void;
  advance(n: number): unknown;
  input(bits: number | null): void;
  restart(): void;
}

async function open(page: Page, search: string): Promise<boolean> {
  await page.goto(`/${search}`);
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => ["ready", "playing", "finished"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  return true;
}

/** Met le bac en marche (les cycles partent avec le chrono, sans attendre le personnage) puis le fige : tout se joue au pas. */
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

test("`?bac=canons` : les onze morceaux, un avertissement dessiné au pas près de la simulation, des boulets là où elle les met", async ({ page }) => {
  test.skip(!(await open(page, "?bac=canons&theme=usine&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  const bac = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.bac);
  expect(bac!.id).toBe("bac-canons");
  expect(bac!.pieces).toHaveLength(11);
  expect(bac!.pieces.map((p) => p.id)).toEqual(["canon-sol", "canon-gouttiere", "ennemi-pont", "canon-ennemi-ilot", "ennemi-promenade", "canon-barrage", "canon-pluie", "ennemi-ilots", "canon-couloir", "canon-fosses", "canon-croises"]);
  const info = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!);
  expect(info.count).toBeGreaterThanOrEqual(11);
  expect(info.enemyCount).toBeGreaterThanOrEqual(4);
  await start(page);

  // Un avertissement en cours : le dessin porte, pour chaque canon, la valeur de la simulation (0 hors annonce, strictement positive pendant).
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    for (let t = 0; t < 400 && !j.cannons!.simWarn.some((w) => w > 0 && w < 1); t++) j.advance(1);
  });
  const sim = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!.simWarn);
  expect(sim.some((w) => w > 0)).toBe(true);
  await page.waitForFunction((want) => {
    const c = (window as unknown as { __jump: J }).__jump.cannons!;
    return !!c.warn && want.every((w, i) => Math.abs(c.warn![i]! - w) < 1e-9);
  }, sim);
  const drawn = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!);
  drawn.simWarn.forEach((w, i) => {
    expect(drawn.warn![i]).toBeCloseTo(w, 9);
    if (w > 0) expect(drawn.recoil![i], `canon ${i} se charge`).toBeGreaterThan(0);
    if (w > 0) expect(drawn.flash![i], `canon ${i} : jamais d'éclair pendant l'annonce`).toBe(0);
  });

  // Des boulets en vol : autant de dessinés que de boîtes dans la simulation, centrés au même endroit (un pas plus loin).
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.advance(40);
    for (let t = 0; t < 400 && j.cannons!.simBalls.length === 0; t++) j.advance(1);
  });
  const balls = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!.simBalls);
  expect(balls.length).toBeGreaterThan(0);
  await page.waitForFunction((n) => ((window as unknown as { __jump: J }).__jump.cannons!.balls?.length ?? -1) === n, balls.length);
  const after = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!);
  for (const b of after.balls!) {
    const hit = after.simBalls.some((s) => Math.abs((s.x + s.w / 2) / T - b.x) < 1e-6 && Math.abs((s.y + s.h / 2) / T - b.y) < 1e-6);
    expect(hit, `un boulet dessiné en ${b.x.toFixed(2)}, ${b.y.toFixed(2)}`).toBe(true);
  }
});

test("`?bac=canons` : les patrouilleurs sont dessinés où la simulation les met, vivants, et marchent d'un côté puis de l'autre", async ({ page }) => {
  test.skip(!(await open(page, "?bac=canons&theme=foret&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  await start(page);
  const dirs = new Set<number>();
  for (let round = 0; round < 12; round++) {
    await page.evaluate(() => (window as unknown as { __jump: J }).__jump.advance(60));
    const want = (await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!.simEnemies)).map((b) => [b.x / T, b.y / T]);
    await page.waitForFunction((w) => {
      const c = (window as unknown as { __jump: J }).__jump.cannons!;
      return !!c.enemyX && w.every(([x, y], i) => Math.abs(c.enemyX![i]! - x!) < 1e-6 && Math.abs(c.enemyY![i]! - y!) < 1e-6);
    }, want);
    const c = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.cannons!);
    expect(c.enemyVisible!.every(Boolean)).toBe(true);
    expect(c.simEnemyAlive.every(Boolean)).toBe(true);
    c.enemyDir!.forEach((d) => dirs.add(d));
  }
  expect([...dirs].sort()).toEqual([-1, 1]);
});
