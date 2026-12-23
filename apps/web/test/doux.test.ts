// Lot TR1 (essai) — `?rendu=doux` : sans le paramètre rien ne change. Le module ne fait rien tant qu'on ne l'installe pas ; installé, il ne touche que le
// Canyon, « Avant » rend la scène d'aujourd'hui à l'identique et les tables de la scène sont remises en place après chaque construction.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, type Fog, type Light, type MeshStandardMaterial } from "three";
import { dailyCircuit, daysFromCivil, type PaletteName } from "@cdj/sim";
import { PALETTE_DEFS } from "../src/trackMesh";
import { composer } from "../src/scene/socle";
import { THEMES_C } from "../src/scene/lumiere";
import { ROUTE_SOUS_LUMIERE_CHAUDE } from "../src/scene/palier1";
import { DECOR as canyon } from "../src/scene/decor/canyon";
import { SEUIL_ARETE, basculer, avant as installer, lisserNormales } from "../src/scene/doux";
import { Builder } from "../src/meshKit";

/** Un faux canvas : le ciel est dessiné à la construction, même sans DOM réel. Il note les couleurs du dégradé. */
const couleurs: string[] = [];
beforeAll(() => {
  const degrade = { addColorStop: (_: number, c: string) => couleurs.push(c) };
  const ctx = new Proxy({}, { get: (_, k) => (String(k).includes("Gradient") ? () => degrade : k === "createImageData" ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});
afterAll(() => vi.unstubAllGlobals());

const circuit = dailyCircuit(daysFromCivil(2026, 10, 14), 0, "canyon");

/** Ce qui se voit d'une scène : brume, lumières, ciel, et chaque maillage (sommets, couleurs, normales, matériau). */
function empreinte(palette: PaletteName, decor = true) {
  couleurs.length = 0;
  const s = composer(circuit.track, palette, "P1", { headless: true, ...(decor ? { decor: canyon } : {}) });
  const out: unknown[] = [couleurs.join()];
  const fog = s.scene.fog as Fog;
  out.push([fog.color.getHex(), fog.near, fog.far]);
  s.scene.traverse((o) => {
    const l = o as Light;
    if (l.isLight) out.push([l.type, l.color.getHex(), l.intensity]);
    if (!(o instanceof Mesh)) return;
    const m = o.material as MeshStandardMaterial;
    const somme = (nom: string) => Math.round(Array.from((o as Mesh).geometry.getAttribute(nom)?.array ?? []).reduce((a, v, i) => a + v * ((i % 7) + 1), 0) * 100);
    out.push([o.userData.calque ?? "", o.geometry.getAttribute("position").count, somme("color"), somme("normal"), m.flatShading ?? false, m.color?.getHex()]);
  });
  s.dispose();
  return JSON.stringify(out);
}

describe("lot TR1 — rendu doux", () => {
  it("main.ts ne charge le module qu'avec ?rendu=doux, jamais en production", () => {
    const source = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
    expect(source.match(/scene\/doux/g)).toHaveLength(1);
    expect(source).toContain('(import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && !restricted && params.get("rendu") === "doux" ? await import("./scene/doux") : null');
  });

  it("ne change rien sans installation, ni hors du Canyon, ni sur « Avant » ; les tables sont remises en place", () => {
    // Importé mais pas installé : la scène est celle d'aujourd'hui.
    const avant = empreinte("canyon");
    const desert = empreinte("desert", false);
    const tables = JSON.stringify([THEMES_C, PALETTE_DEFS, ROUTE_SOUS_LUMIERE_CHAUDE]);

    installer();
    const apres = empreinte("canyon");
    expect(apres).not.toBe(avant);
    expect(empreinte("desert", false)).toBe(desert);
    expect(JSON.stringify([THEMES_C, PALETTE_DEFS, ROUTE_SOUS_LUMIERE_CHAUDE])).toBe(tables);

    basculer(false);
    expect(empreinte("canyon")).toBe(avant);
    basculer(true);
    expect(empreinte("canyon")).toBe(apres);
  });

  it("lisse les arêtes douces et garde les vives, sans un sommet de plus", () => {
    const b = new Builder();
    b.prism(0, 0, 0, 2, 2, 3, 8, 0xffffff); // huit pans à 45° : lissés ; les dessus à 90° : vifs
    const g = b.geometry();
    const sommets = g.getAttribute("position").count;
    const avant = Array.from(g.getAttribute("normal").array);
    lisserNormales(g, SEUIL_ARETE, 0);
    const n = g.getAttribute("normal");
    expect(n.count).toBe(sommets);
    expect(Array.from(n.array)).not.toEqual(avant);
    for (let i = 0; i < n.count; i++) {
      const y = Math.abs(n.getY(i));
      expect(y < 0.01 || y > 0.99).toBe(true); // ni les pans ni les dessus ne se sont mélangés
    }
  });
});
