import { expect, test } from "@playwright/test";
import { LIGNES } from "@cdj/gravity-sim";
import { appareil, lancer } from "./appareil";

// Lot DA8 (importé par `partie.spec.ts`, le spec de fumée) — **rien ne cache le jeu** : sur la partie du robot, les plaques, l'annonce et les boutons sont mesurés toutes les deux secondes de jeu, à cinq tailles. Ils tiennent
// dans les deux rangées du haut et la rangée et demie du bas du monde, où il n'y a jamais ni héros, ni pièce, ni danger, ni portail à lire (`test/interface.test.ts`, l'autre moitié de la preuve).
const TAILLES = [
  { nom: "ordinateur", width: 1366, height: 768 },
  { nom: "grand écran", width: 1920, height: 1080 },
  { nom: "téléphone couché", width: 844, height: 390 },
  { nom: "téléphone", width: 390, height: 844 },
  { nom: "petit téléphone", width: 360, height: 640 },
] as const;

for (const { nom, width, height } of TAILLES) {
  test(`lot DA8 — ${nom} (${width} × ${height}) : les plaques ne cachent rien pendant la partie du robot, rien au centre, rien ne déborde`, async ({ browser }) => {
    const { context, page } = await appareil(browser, "/?debug&manuel&tactile=0&robot&morceau=16&jour=2026-11-17"); // du premier thème au deuxième : un passage, un danger, un mode
    await page.setViewportSize({ width, height });
    await lancer(page);
    const T = Math.min(height / LIGNES, width / 14);
    const [haut, bas] = [height / 2 + (2 - LIGNES / 2) * T, height / 2 + (LIGNES / 2 - 1.5) * T];
    const annonces = new Set<string>();
    for (let k = 0; k < 14; k++) {
      await page.evaluate(() => {
        window.__jeu.avancer(240);
        return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      const vues = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".g-plaque, .g-essai, .jeu-hud__bouton")]
          .filter((e) => e.getClientRects().length > 0)
          .map((e) => ({ nom: e.dataset.annonce ?? (e.id || e.className), bouton: e.tagName === "BUTTON", r: e.getBoundingClientRect().toJSON() as { left: number; right: number; top: number; bottom: number; width: number; height: number } })),
      );
      expect(vues.length).toBeGreaterThanOrEqual(3); // le score, l'essai, la pause
      for (const v of vues) {
        const dire = `${v.nom} au pas ${(k + 1) * 240}`;
        expect(v.r.left, dire).toBeGreaterThanOrEqual(0);
        expect(v.r.right, dire).toBeLessThanOrEqual(width);
        expect(v.r.top, dire).toBeGreaterThanOrEqual(0);
        expect(v.r.bottom, dire).toBeLessThanOrEqual(height);
        expect(v.r.bottom <= haut + 0.5 || v.r.top >= bas - 0.5, `${dire} : ${v.r.top.toFixed(0)}–${v.r.bottom.toFixed(0)}, le jeu va de ${haut.toFixed(0)} à ${bas.toFixed(0)}`).toBe(true);
        if (v.bouton) expect(Math.min(v.r.width, v.r.height), dire).toBeGreaterThanOrEqual(44);
        if (v.nom.startsWith("annonce.")) annonces.add(v.nom);
      }
      // aucune plaque n'en recouvre une autre
      vues.forEach((a, i) => vues.slice(i + 1).forEach((b) => expect(a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5, `${a.nom} sur ${b.nom}`).toBe(false)));
    }
    expect(annonces.size, "des annonces ont été mesurées").toBeGreaterThan(0);
    await context.close();
  });
}
