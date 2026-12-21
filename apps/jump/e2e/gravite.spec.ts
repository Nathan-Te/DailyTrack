import { expect, test, type Page } from "@playwright/test";
import { hasWebGL } from "./phone";

// Lot JM2 — le mur accrocheur et l'inversion de gravité dans le vrai jeu : le morceau de découverte de la gravité (on traverse le portique, la gravité s'inverse et le personnage se retourne, le
// second portique la rétablit) et la cheminée au mur accrocheur (le ruban est dessiné, on s'y accroche, on monte jusqu'à l'arrivée). Les morceaux se jouent par leur solution enregistrée (`&solution`) ;
// la page note ce qu'elle voit à chaque image (`window.__vu`) pour ne rien rater d'un état court.

interface GraviteDebug {
  gravity: number;
  flip: number;
  scaleY: number;
  grip: boolean;
  gates: { col: number; row: number; inverted: boolean }[];
  art: { grip: { tiles: number } | null; gates: { runs: unknown[] } | null } | null;
}
interface J {
  phase: string;
  gravite: GraviteDebug | null;
}
interface Vu {
  inverse: boolean;
  retour: boolean;
  minEchelle: number;
  accroche: boolean;
  fin: boolean;
}

async function ouvrir(page: Page, search: string): Promise<boolean> {
  await page.goto(`/${search}`);
  if (!(await hasWebGL(page))) return false;
  await page.waitForFunction(() => ["ready", "playing", "finished"].includes((window as unknown as { __jump?: { phase: string } }).__jump?.phase ?? ""));
  // Un observateur image par image : la gravité inversée puis rétablie, l'échelle du personnage, la prise du ruban, l'arrivée.
  await page.evaluate(() => {
    const vu: Vu = { inverse: false, retour: false, minEchelle: 1, accroche: false, fin: false };
    (window as unknown as { __vu: Vu }).__vu = vu;
    const boucle = () => {
      const j = (window as unknown as { __jump: J }).__jump;
      const g = j.gravite;
      if (g) {
        if (g.gravity === 1) vu.inverse = true;
        else if (vu.inverse) vu.retour = true;
        vu.minEchelle = Math.min(vu.minEchelle, g.scaleY);
        if (g.grip) vu.accroche = true;
      }
      if (j.phase === "finished") vu.fin = true;
      requestAnimationFrame(boucle);
    };
    boucle();
  });
  return true;
}

test("le morceau de découverte de la gravité : le portique inverse, le personnage se retourne, le second portique rétablit", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=envers-decouverte&variante=0&solution&theme=nuit&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  const dessin = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.gravite!);
  expect(dessin.gravity).toBe(0);
  expect(dessin.gates.some((g) => g.inverted)).toBe(true);
  expect(dessin.gates.some((g) => !g.inverted)).toBe(true);
  expect(dessin.art!.gates!.runs.length).toBeGreaterThanOrEqual(2); // les deux portiques sont dessinés
  await page.waitForFunction(() => (window as unknown as { __vu: Vu }).__vu.retour, undefined, { timeout: 45_000, polling: "raf" });
  const vu = await page.evaluate(() => (window as unknown as { __vu: Vu }).__vu);
  expect(vu.inverse).toBe(true);
  expect(vu.minEchelle).toBeLessThan(-0.9); // il a été vu la tête en bas
  await page.waitForFunction(() => (window as unknown as { __jump: J }).__jump.gravite!.scaleY > 0.99, undefined, { timeout: 10_000 }); // et il est revenu à l'endroit
});

test("la cheminée au mur accrocheur : le ruban est dessiné, on s'y accroche, on monte jusqu'à l'arrivée", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?module=grimpe-douce&variante=0&solution&theme=foret&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  const dessin = await page.evaluate(() => (window as unknown as { __jump: J }).__jump.gravite!);
  expect(dessin.gates).toHaveLength(0);
  expect(dessin.art!.grip!.tiles).toBeGreaterThan(0); // les faces marquées sont dessinées
  await page.waitForFunction(() => (window as unknown as { __vu: Vu }).__vu.fin, undefined, { timeout: 45_000, polling: "raf" });
  const vu = await page.evaluate(() => (window as unknown as { __vu: Vu }).__vu);
  expect(vu.accroche).toBe(true); // la glisse lente contre le ruban a été vue
  expect(vu.inverse).toBe(false); // jamais la tête en bas dans ce morceau
});

test("`?bac=gravite` : les quinze morceaux s'enchaînent, portiques et ruban sont dessinés", async ({ page }) => {
  test.skip(!(await ouvrir(page, "?bac=gravite&theme=nuit&debug&accueil=0")), "pas de WebGL dans ce navigateur");
  const info = await page.evaluate(() => {
    const j = (window as unknown as { __jump: J & { bac: { id: string; pieces: unknown[] } | null } }).__jump;
    return { bac: j.bac, gravite: j.gravite! };
  });
  expect(info.bac!.id).toBe("bac-gravite");
  expect(info.bac!.pieces).toHaveLength(15);
  expect(info.gravite.gravity).toBe(0);
  expect(info.gravite.art!.gates!.runs.length).toBeGreaterThan(2);
  expect(info.gravite.art!.grip!.tiles).toBeGreaterThan(10);
});
