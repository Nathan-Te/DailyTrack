import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Rng } from "@cdj/core";
import { PLAYER_HEIGHT, TILE_SOLID, UNITS_PER_TILE, isSpikeTile } from "@cdj/jump-sim";
import { Group, Mesh, Scene, type Object3D } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SOLID_STENCIL } from "../src/actors";
import { isMatterTile } from "../src/autotile";
import { BLOCK_STYLE, blockLooks } from "../src/blocks";
import { contrastRatio, hueDistance, hueOf } from "../src/contrast";
import { HALO, RYTHMES, autour, champ, habiller, type Habillage } from "../src/course-decors";
import { cadence } from "../src/course-decorsPanneau";
import { DECOR_KEEPOUT, boxDistance, keepoutField, keepouts, nearestKeepout, placeDecor, textSeed } from "../src/decor";
import { BAS, Dessin, decouper, facettes, melange } from "@cdj/visuels/decors/dessin";
import { LIGNES, couleursDuFond, hasard } from "../src/decors/lignes";
import { COULEURS_DES_DETAILS, COULEURS_DES_DETAILS_CLAIRS, DISTANCE, LOIN_DES_STALACTITES, aEviter, poserDetails } from "../src/decors/terrain";
import type { JumpScene, OutilsDecors, SceneDetail } from "../src/scene";
import { HAZARD, HAZARD_OUTLINE, PLAYER, THEMES, THEME_NAMES, type ThemeName } from "../src/themes";
import { readUrlOptions } from "../src/urlOptions";
import { niveauDeCampagne } from "./campagneNiveau";

// Lot DA5 (et DA6) : les décors et la lumière à la demande, les six thèmes.

const OUTILS = { Rng, PH: PLAYER_HEIGHT / UNITS_PER_TILE, TILE_SOLID, isSpikeTile, SOLID_STENCIL, BLOCK_STYLE, blockLooks, isMatterTile, boxDistance, keepoutField, nearestKeepout, placeDecor, textSeed } satisfies OutilsDecors;
const HABILLES = Object.keys(LIGNES) as ThemeName[];
const SOMBRES = HABILLES.filter((n) => !LIGNES[n].clair);
const CLAIRS = HABILLES.filter((n) => LIGNES[n].clair);
const hex = (c: number) => c.toString(16).padStart(6, "0");
/** Fait tourner une construction par tranches jusqu'au bout. */
function finir<T>(g: Generator<void, T>): T {
  for (;;) {
    const { done, value } = g.next();
    if (done) return value;
  }
}
/** Affiche des images jusqu'à ce que les décors soient construits. */
function construire(h: Habillage): void {
  for (let i = 0; !h.pret && i < 5000; i++) h.image(null, i);
  expect(h.pret).toBe(true);
}
/** Ce que devient un fond sous une couche d'opacité `a`. */
const sous = (fond: number, c: number, a: number) => melange(fond, c, a);
/** Ni rouge de danger, ni jaune de Jumpy ou de l'étoile : une autre teinte (30°), ou presque un gris. */
const neutre = (c: number) => (hueDistance(c, HAZARD) >= 30 && hueDistance(c, PLAYER) >= 30) || hueOf(c).chroma < 0.16;
/** Sur un thème clair, le sable est lui-même entre le rouge et le jaune : ni l'un ni l'autre **en vif** (le rouge des dangers et Jumpy ont une saturation de 0,75 et plus). Le soleil est le disque excepté. */
const pasVif = (c: number) => neutre(c) || hueOf(c).chroma < 0.6;
/** Le disque du soleil du Désert : la seule tache que la règle de Jumpy (1,35:1) n'englobe pas. */
const SOLEIL = 0xf3cda6;

describe("la ligne d'un thème", () => {
  it("chaque thème a la sienne (un nouveau thème la livre dès sa création), et `main.ts` la charge ; le Désert seul est clair", () => {
    expect([...HABILLES].sort()).toEqual([...THEME_NAMES].sort());
    for (const n of HABILLES) expect(LIGNES[n].terrain).toBe(n);
    expect(CLAIRS).toEqual(THEME_NAMES.filter((n) => THEMES[n].contour !== undefined));
  });

  it("Du Jour et CrazyGames ont le même rendu : aucune condition de construction dans ces fichiers ni autour de leur chargement", () => {
    const src = join(import.meta.dirname, "../src");
    const code = (f: string) => readFileSync(join(src, f), "utf8");
    const fichiers = ["course-decors.ts", ...readdirSync(join(src, "decors")).map((f) => `decors/${f}`)];
    const communs = join(import.meta.dirname, "../../../packages/visuels/src/decors"); // lot DA8 : les paysages, partagés avec Gravity
    for (const f of readdirSync(communs)) expect(readFileSync(join(communs, f), "utf8"), f).not.toMatch(/import\.meta\.env|crazygames|VITE_|BUILD_/i);
    for (const f of fichiers) expect(code(f), f).not.toMatch(/import\.meta\.env|crazygames|VITE_|BUILD_/i);
    expect(code("main.ts"), "chargés pour tout thème, sauf `?rendu=ancien`").toContain('if (scene && options.decors) {\n');
    expect(readFileSync(join(src, "../vite.crazygames.config.ts"), "utf8")).not.toMatch(/decors/i);
  });

  it("`?rendu=ancien` garde le rendu de base ; sans lui, ou avec une autre valeur, les décors sont là", () => {
    expect(readUrlOptions("?rendu=ancien").decors).toBe(false);
    for (const q of ["", "?rendu", "?rendu=neuf", "?campagne=1-3"]) expect(readUrlOptions(q).decors, q).toBe(true);
    expect(readUrlOptions("?rendu=ancien", true).decors, "en production aussi").toBe(false);
  });
});

describe("les couleurs du fond", () => {
  it("chaque sommet dessiné est une couleur déclarée, ou un dégradé entre deux d'entre elles : les seuils vérifiés valent pour tout pixel", () => {
    for (const n of HABILLES) {
      const declarees = couleursDuFond(n);
      const max = [16, 8, 0].map((s) => Math.max(...declarees.map((c) => (c >> s) & 255)));
      for (const [i, p] of LIGNES[n]!.plans.entries()) {
        for (const peindre of [p.fixe, p.mobile]) {
          if (!peindre) continue;
          const d = new Dessin();
          peindre(d, hasard(new Rng(7)), -48, 150);
          for (const c of d.couleurs) {
            // Sur un thème clair, les dangers et les pièces se lisent par leur cerne.
            expect(contrastRatio(LIGNES[n].clair ? HAZARD_OUTLINE : HAZARD, c), `${n}, plan ${i}, #${hex(c)}`).toBeGreaterThanOrEqual(3);
            [16, 8, 0].forEach((s, k) => expect((c >> s) & 255, `${n}, plan ${i}, #${hex(c)}`).toBeLessThanOrEqual(max[k]!));
          }
        }
      }
    }
  });

  it("aucun faux signal : ni rouge de danger, ni jaune de Jumpy ou de l'étoile", () => {
    for (const n of SOMBRES) for (const c of couleursDuFond(n)) expect(neutre(c), `${n} #${hex(c)}`).toBe(true);
    for (const n of CLAIRS) for (const c of couleursDuFond(n)) if (c !== SOLEIL) expect(pasVif(c), `${n} #${hex(c)}`).toBe(true);
  });

  it("les grandes surfaces (ciel, corps des plans) restent plus sombres que les plateformes : 1,45:1 au moins, le ciel 1,6:1", () => {
    for (const n of SOMBRES) {
      const { ciel, corps } = LIGNES[n]!.couleurs;
      const { face } = THEMES[n].tiles;
      for (const c of corps) expect(contrastRatio(face, c), `${n} corps #${hex(c)}`).toBeGreaterThanOrEqual(1.45);
      for (const c of ciel) expect(contrastRatio(face, c), `${n} ciel #${hex(c)}`).toBeGreaterThanOrEqual(1.6);
    }
  });

  it("thème clair : les plateformes se détachent de chaque grande surface (1,45:1) et Jumpy y gagne sur le rendu de base (1,35:1 au moins, contre 1,08:1 sur l'ancien ciel)", () => {
    for (const n of CLAIRS) {
      const { ciel, corps } = LIGNES[n]!.couleurs;
      expect(contrastRatio(PLAYER, THEMES[n].palette.background), "le repère : le ciel d'avant").toBeLessThan(1.1);
      for (const c of [...ciel, ...corps]) {
        expect(contrastRatio(THEMES[n].tiles.face, c), `${n} plateforme sur #${hex(c)}`).toBeGreaterThanOrEqual(1.45);
        expect(contrastRatio(PLAYER, c), `${n} Jumpy sur #${hex(c)}`).toBeGreaterThanOrEqual(1.35);
      }
    }
  });

  it("une fenêtre, une luciole ou une étoile du ciel ne passe pas pour une étoile à ramasser : 5 fois moins lumineuse qu'elle", () => {
    for (const n of SOMBRES) for (const c of LIGNES[n]!.couleurs.accents) expect(contrastRatio(0xffd040, c), `${n} #${hex(c)}`).toBeGreaterThanOrEqual(5);
  });
});

describe("la lumière", () => {
  it("thème clair : sous un halo, très faible, Jumpy garde 1,35:1 et le cerne 3:1", () => {
    for (const n of CLAIRS) {
      const { ciel, corps } = LIGNES[n]!.couleurs;
      const force = LIGNES[n]!.halo ?? 1;
      expect(force).toBeLessThanOrEqual(0.25);
      for (const f of [...ciel, ...corps]) {
        for (const [c, a] of [[PLAYER, HALO.joueur * 0.49], [0xffd040, HALO.etoile * 0.49], [BLOCK_STYLE.blink.fill, HALO.bloc * 0.45]] as const) {
          const vu = sous(f, c, a * force);
          expect(contrastRatio(PLAYER, vu), `${n} Jumpy sur #${hex(f)} sous #${hex(c)}`).toBeGreaterThanOrEqual(1.35);
          expect(contrastRatio(HAZARD_OUTLINE, vu), `${n} cerne sur #${hex(f)}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("sous un halo, un danger et Jumpy se lisent encore à 3:1 sur chaque fond (au bord de la pièce, là où le halo est le plus fort)", () => {
    for (const n of SOMBRES) {
      const { ciel, corps } = LIGNES[n]!.couleurs;
      for (const f of [...ciel, ...corps]) {
        // Le halo de Jumpy à 0,57 tuile de son centre (le coin de son corps), celui de l'étoile à 0,45 tuile.
        for (const [c, a] of [[PLAYER, HALO.joueur * 0.49], [0xffd040, HALO.etoile * 0.49], [BLOCK_STYLE.blink.fill, HALO.bloc * 0.45], [BLOCK_STYLE.altA.fill, HALO.bloc * 0.45], [BLOCK_STYLE.altB.fill, HALO.bloc * 0.45]] as const) {
          const vu = sous(f, c, a);
          expect(contrastRatio(HAZARD, vu), `${n} danger sur #${hex(f)} sous #${hex(c)}`).toBeGreaterThanOrEqual(3);
          expect(contrastRatio(PLAYER, vu), `${n} Jumpy sur #${hex(f)} sous #${hex(c)}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("Jumpy se lit sur le sol éclairé où il court ; le liseré et le dégradé s'éteignent à côté d'un pic", () => {
    for (const n of HABILLES) {
      const { sol, lisere } = LIGNES[n]!;
      const eclaire = sous(sous(THEMES[n].tiles.face, sol[0], sol[1]), lisere[0], lisere[1]);
      expect(contrastRatio(PLAYER, eclaire), n).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(HAZARD_OUTLINE, eclaire), `${n} : le contour des pics`).toBeGreaterThanOrEqual(3);
    }
    const L = niveauDeCampagne("1-3");
    const d = finir(poserDetails(OUTILS, L, THEMES.foret, LIGNES.foret!, "1-3", new Rng(3), keepouts(L)));
    const m = d.matiere;
    const pics = L.tiles.flatMap((t, i) => (isSpikeTile(t) ? [{ c: i % L.width, l: Math.floor(i / L.width) }] : []));
    expect(pics.length).toBeGreaterThan(5);
    for (let i = 0; i < m.pos.length / 3; i++) {
      if (m.col[i * 4 + 3] === 0) continue;
      const [x, y] = [m.pos[i * 3]!, -m.pos[i * 3 + 1]!];
      for (const p of pics) expect(x > p.c - 0.01 && x < p.c + 1.01 && y > p.l - 0.01 && y < p.l + 1.01, `lumière sur le pic ${p.c}, ${p.l}`).toBe(false);
    }
  });

  it("le champ : plein au cœur du terrain, moitié au bord, nul au large ; il ne déborde pas de sa taille", () => {
    const L = niveauDeCampagne("1-3");
    const { w, h, px } = finir(champ(L, OUTILS, 4));
    expect([w, h]).toEqual([L.width * 4, L.height * 4]);
    const plein = (c: number, l: number) => c >= 0 && l >= 0 && c < L.width && l < L.height && isMatterTile(L.tiles[l * L.width + c]!);
    let coeurs = 0;
    for (let l = 1; l < L.height - 1; l++) {
      for (let c = 1; c < L.width - 1; c++) {
        const voisins = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => plein(c + i, l + j)));
        const milieu = px[((l * 4 + 2) * w + c * 4 + 2) * 4]!;
        if (voisins.every(Boolean)) (coeurs++, expect(milieu).toBe(255));
        if (!voisins.some(Boolean)) expect(milieu).toBeLessThanOrEqual(12);
      }
    }
    expect(coeurs).toBeGreaterThan(20);
  });

  it("l'ombre portée n'est peinte qu'autour de la matière, et partout où elle n'est pas nulle", () => {
    for (const id of ["1-3", "2-4", "6-2"]) {
      const L = niveauDeCampagne(id);
      const g = autour(L, isMatterTile);
      const [pos, couvertes] = [g.attributes.position!.array, new Set<number>()];
      for (let q = 0; q < pos.length; q += 12) {
        const [c0, c1, l] = [pos[q]! + L.width / 2, pos[q + 3]! + L.width / 2, L.height / 2 - pos[q + 1]!];
        for (let c = c0; c < c1; c++) couvertes.add(l * L.width + c);
      }
      const { w, h, px } = finir(champ(L, OUTILS, 4));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4]! > 2) expect(couvertes.has((y >> 2) * L.width + (x >> 2)), `${id} ${x >> 2}, ${y >> 2}`).toBe(true);
      expect(couvertes.size, `${id} : une part du niveau seulement`).toBeLessThan(L.width * L.height);
    }
  });

  it("rien ne clignote : dérives et lueurs restent sous 3 Hz", () => {
    for (const v of Object.values(RYTHMES)) expect(v * 3).toBeLessThan(3);
  });
});

describe("les détails posés sur le terrain", () => {
  const NIVEAUX = ["1-1", "1-3", "1-5", "1-8"];
  it("à 1,5 tuile au moins de tout danger, mécanique, étoile ou repère, et jamais sur une tuile", () => {
    expect(DISTANCE).toBe(DECOR_KEEPOUT);
    for (const id of NIVEAUX) {
      const L = niveauDeCampagne(id);
      const list = aEviter(L, keepouts(L));
      const d = finir(poserDetails(OUTILS, L, THEMES.foret, LIGNES.foret!, id, new Rng(5), keepouts(L)));
      expect(d.boites.length, id).toBeGreaterThan(20);
      for (const b of d.boites) {
        expect(nearestKeepout(b, list), `${id} ${JSON.stringify(b)}`).toBeGreaterThanOrEqual(DISTANCE - 1e-6);
        for (let l = Math.floor(b.y0 + 1e-6); l <= Math.floor(b.y1 - 1e-6); l++) for (let c = Math.floor(b.x0 + 1e-6); c <= Math.floor(b.x1 - 1e-6); c++) expect(isMatterTile(L.tiles[l * L.width + c]!), `${id} ${c}, ${l}`).toBe(false);
      }
    }
  });

  it("leurs couleurs : ni rouge de danger, ni jaune de Jumpy ou de l'étoile", () => {
    for (const c of COULEURS_DES_DETAILS) expect(neutre(c), `#${hex(c)}`).toBe(true);
    for (const c of COULEURS_DES_DETAILS_CLAIRS) expect(pasVif(c), `#${hex(c)}`).toBe(true);
  });

  it("chaque thème du lot DA6 pose les siens, à distance de tout ce qu'il faut voir, hors des tuiles, et jamais un glaçon près d'une stalactite", () => {
    let pres = 0;
    for (const [n, ids] of [["glace", ["2-4", "2-7"]], ["usine", ["3-6"]], ["nuit", ["4-3"]], ["desert", ["6-2", "6-5"]]] as const) {
      for (const id of ids) {
        const L = niveauDeCampagne(id);
        const list = aEviter(L, keepouts(L));
        const d = finir(poserDetails(OUTILS, L, THEMES[n], LIGNES[n], id, new Rng(5), keepouts(L)));
        expect(d.boites.length, id).toBeGreaterThan(8);
        for (const b of d.boites) {
          expect(nearestKeepout(b, list), `${id} ${JSON.stringify(b)}`).toBeGreaterThanOrEqual(DISTANCE - 1e-6);
          for (let l = Math.floor(b.y0 + 1e-6); l <= Math.floor(b.y1 - 1e-6); l++) for (let c = Math.floor(b.x0 + 1e-6); c <= Math.floor(b.x1 - 1e-6); c++) expect(isMatterTile(L.tiles[l * L.width + c]!), `${id} ${c}, ${l}`).toBe(false);
          // Les glaçons pendent (ils touchent un plafond : leur haut est un bord de case).
          if (n !== "glace" || !Number.isInteger(b.y0) || b.y1 - b.y0 > 0.5 || Number.isInteger(b.y1)) continue;
          pres++;
          for (const s of L.stalactites) expect(boxDistance(b, { x0: s.col, y0: s.row, x1: s.col + 1, y1: s.row + 2 }), `${id} stalactite`).toBeGreaterThanOrEqual(LOIN_DES_STALACTITES);
        }
      }
    }
    expect(pres, "des glaçons ont été vérifiés").toBeGreaterThan(3);
  });

  it("déterministes : même niveau, mêmes détails", () => {
    const L = niveauDeCampagne("5-2");
    const une = () => finir(poserDetails(OUTILS, L, THEMES.neon, LIGNES.neon!, "5-2", new Rng(9), keepouts(L))).matiere;
    expect(une().pos).toEqual(une().pos);
    expect(une().pos.length).toBeGreaterThan(300);
  });
});

describe("les plans du fond", () => {
  it("chaque plan couvre toute la largeur du niveau, et l'un d'eux le bas des grandes montées", () => {
    for (const n of HABILLES) {
      const bas: number[] = [];
      for (const p of LIGNES[n]!.plans.filter((q) => !q.coin && !q.fuite)) {
        const d = new Dessin();
        p.fixe(d, hasard(new Rng(11)), -48, 160);
        const xs = d.pos.filter((_, i) => i % 3 === 0);
        const ys = d.pos.filter((_, i) => i % 3 === 1);
        expect(xs.reduce((a, b) => Math.min(a, b)), n).toBeLessThanOrEqual(-46);
        expect(xs.reduce((a, b) => Math.max(a, b)), n).toBeGreaterThanOrEqual(p.fx ? 158 : 60);
        bas.push(ys.reduce((a, b) => Math.min(a, b)));
      }
      expect(Math.min(...bas), n).toBeLessThanOrEqual(-BAS);
    }
  });

  it("une forme découpée reste dans l'autre", () => {
    const [grande, petite] = [facettes(0, 0, 1, 12), facettes(0.6, 0.6, 0.8, 9)];
    const p = decouper(petite, grande);
    expect(p.length).toBeGreaterThan(3);
    for (const [x, y] of p) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe("la bascule", () => {
  const avant = [globalThis.document, globalThis.ImageData] as const;
  beforeAll(() => {
    Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => ({ putImageData() {} }) }) }, ImageData: class {} });
  });
  afterAll(() => {
    Object.assign(globalThis, { document: avant[0], ImageData: avant[1] });
  });
  const fausse = (n: ThemeName, detail: SceneDetail) => {
    const [racine, plans, decor, joueur, world] = [new Scene(), new Group(), new Group(), new Group(), new Group()];
    const L = niveauDeCampagne(n === "neon" ? "5-2" : "1-3");
    const vue = { x: 40, y: -10 };
    const sc = { theme: THEMES[n], world, animate: true, clockFade: 1, stars: null, lasers: null, habillage: null, frame: { halfW: 16, halfH: 9, width: L.width, height: L.height }, base: { racine, plans, decor, joueur, evites: keepouts(L), outils: OUTILS, detail: () => detail, vue: () => vue, teinte: () => PLAYER } } as unknown as JumpScene;
    return { sc, L, racine, plans, decor, world, vue };
  };
  const visibles = (o: Object3D): number => (o.visible ? (o instanceof Mesh ? 1 : 0) + o.children.reduce((s, e) => s + visibles(e), 0) : 0);
  const normal: SceneDetail = { decorLite: false, parallaxLite: false, parallaxMotion: 1 };

  it("le rendu de base reste affiché pendant la construction (une étape par image au plus), puis cède la place d'un coup ; « Avant » le rend", () => {
    const { sc, L, racine, plans, decor } = fausse("foret", normal);
    habiller(sc, L, "1-3");
    const h = sc.habillage!;
    let images = 0;
    while (!h.pret && images++ < 5000) {
      h.image(null, images);
      if (!h.pret) expect([plans.visible, decor.visible, visibles(racine)], `image ${images}`).toEqual([true, true, 0]);
    }
    expect(images, "une étape par image au plus").toBeGreaterThanOrEqual(h.stats.etapes);
    expect([h.pret, plans.visible, decor.visible]).toEqual([true, false, false]);
    expect(visibles(racine)).toBeGreaterThan(5);
    h.actif = false;
    h.image(null, 100);
    expect([plans.visible, decor.visible, visibles(racine)]).toEqual([true, true, 0]);
  });

  it("effets réduits : moins de plans, rien qui bouge ; chaque thème s'habille", () => {
    const compte = (d: SceneDetail) => {
      const { sc, L, racine } = fausse("neon", d);
      habiller(sc, L, "5-2");
      construire(sc.habillage!);
      return visibles(racine);
    };
    expect(compte({ decorLite: true, parallaxLite: true, parallaxMotion: 0 })).toBeLessThan(compte(normal));
    for (const n of THEME_NAMES) {
      const f = fausse(n, normal);
      habiller(f.sc, f.L, "x");
      construire(f.sc.habillage!);
      expect(visibles(f.racine), n).toBeGreaterThan(3);
      // Les quatre thèmes du lot DA6 ne coûtent pas plus de triangles que la Forêt (mesurés sur le même niveau).
      const foret = fausse("foret", normal);
      habiller(foret.sc, foret.L, "x");
      construire(foret.sc.habillage!);
      if (n !== "neon") expect(f.sc.habillage!.stats.triangles, `${n} : triangles`).toBeLessThanOrEqual(foret.sc.habillage!.stats.triangles);
    }
  });

  it("un appareil lent passe seul au palier léger : moins de plans, moins de pixels ; un appareil rapide jamais (lot VP2)", () => {
    const joue = (ms: number) => {
      const { sc, L, racine } = fausse("neon", normal);
      const densites: number[] = [];
      Object.assign(sc, { renderer: { setPixelRatio: (d: number) => densites.push(d) } });
      habiller(sc, L, "5-2");
      construire(sc.habillage!);
      let t = 1e6;
      const horloge = vi.spyOn(performance, "now").mockImplementation(() => (t += ms));
      for (let i = 0; i < 6000 / ms; i++) sc.habillage!.image(null, i);
      horloge.mockRestore();
      return { plans: visibles(racine), densites };
    };
    const ecran = globalThis.window;
    Object.assign(globalThis, { window: { devicePixelRatio: 3 } });
    const [rapide, lent, tresLent] = [joue(16), joue(50), joue(200)];
    Object.assign(globalThis, { window: ecran });
    expect(rapide.densites).toEqual([]);
    expect([lent.densites, tresLent.densites]).toEqual([[1.5], [1.5]]);
    expect(lent.plans).toBeLessThan(rapide.plans);
    expect(tresLent.plans).toBe(lent.plans);
  });

  it("« Réduire les animations » fige le fond à l'écran", () => {
    const { sc, L, racine, vue } = fausse("foret", { ...normal, parallaxMotion: 0 });
    habiller(sc, L, "1-3");
    construire(sc.habillage!);
    const places = () => racine.children[0]!.children.slice(0, -1).map((m) => [m.position.x - vue.x, m.position.y - vue.y].map((v) => +v.toFixed(6)));
    const a = places();
    vue.x += 33;
    vue.y -= 12;
    sc.habillage!.image(null, 50);
    expect(places()).toEqual(a);
  });
});

describe("le compteur d'images par seconde", () => {
  it("moyenne, et les 5 % les plus lentes", () => {
    expect(cadence([])).toEqual({ moyenne: 0, lentes: 0 });
    const c = cadence([...Array<number>(95).fill(10), ...Array<number>(5).fill(50)]);
    expect(c.moyenne).toBeCloseTo(83.3, 1);
    expect(c.lentes).toBeCloseTo(20, 5);
  });
});

it("les unités de la simulation par tuile n'ont pas changé (`aEviter` les lit)", () => expect(UNITS_PER_TILE).toBe(4096));
