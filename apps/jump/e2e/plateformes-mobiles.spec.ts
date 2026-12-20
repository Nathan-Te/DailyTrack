import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JM1 — les plateformes en cercle, qui tombent et les ascenseurs dans le vrai jeu, par l'adresse d'essai `?bac=plateformes` (les quatorze morceaux, de bout en bout) : chaque dalle est
// dessinée où la simulation la met, avec la marque de sa sorte. Tout se lit en pas à pas (`manual` + `advance`) ; le dessin rattrape la simulation à l'image suivante, on attend cet état.

const T = 4096;

interface PlatformsDebug {
  count: number;
  kind: string[];
  x: number[];
  y: number[];
  angle: number[];
  visible: boolean[];
  sim: { x: number; y: number }[];
}
interface J {
  phase: string;
  bac: { id: string; pieces: { id: string; variant: number }[] } | null;
  platforms: PlatformsDebug | null;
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

test("`?bac=plateformes` : les quatorze morceaux, chaque dalle dessinée là où la simulation la met, avec la marque de sa sorte", async ({ page }) => {
  test.skip(!(await open(page, "?bac=plateformes&theme=usine&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  const bac = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.bac);
  expect(bac!.id).toBe("bac-plateformes");
  expect(bac!.pieces).toHaveLength(14);
  await page.evaluate(() => {
    const j = (window as unknown as { __jump: J }).__jump;
    j.manual(true);
    j.restart();
    j.input(2);
    j.advance(1);
    j.input(0);
  });
  const info = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.platforms!);
  expect(info.count).toBeGreaterThanOrEqual(14);
  for (const k of ["rail", "cercle", "chute", "ascenseur"]) expect(info.kind, k).toContain(k);
  for (const round of [0, 1, 2, 3]) {
    await page.evaluate((n) => (window as unknown as { __jump: J }).__jump.advance(n), round === 0 ? 1 : 37);
    const want = await page.evaluate((t) => (window as unknown as { __jump: J }).__jump.platforms!.sim.map((p) => [p.x / t, p.y / t]), T);
    await page.waitForFunction((w) => {
      const p = (window as unknown as { __jump: J }).__jump.platforms!;
      return !!p.x && w.every(([x, y], i) => Math.abs(p.x[i]! - x!) < 1e-6 && Math.abs(p.y[i]! - y!) < 1e-6);
    }, want);
  }
  const drawn = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.platforms!);
  // Une dalle qui n'est pas tombée est visible ; les cercles ont un angle de marque (la tangente), pas nul en général.
  drawn.kind.forEach((k, i) => {
    if (k === "chute") expect(drawn.visible[i], `dalle ${i} intacte`).toBe(true);
  });
  expect(drawn.kind.some((k, i) => k === "cercle" && Math.abs(drawn.angle[i]!) > 1e-6)).toBe(true);
});
