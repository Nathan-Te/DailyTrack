import { describe, expect, it } from "vitest";
import { COLONNES, PIECES } from "@cdj/blocks-sim";
import { BOUTON, dans, disposer, grilleSeule, HAUTEUR_ANNONCE, HAUTEUR_PLAQUE, LONGUEUR_MAX, metriquesPlaque, PART_PLATEAU, sechevauchent, VALEUR_MIN, type Rect } from "../src/miseEnPage";

// Lot B5 — la mise en page sur les sept tailles de la recette (2560 × 1440 … 360 × 640). Les entrées sont la zone UTILE de la scène : l'écran moins les marges de 8 px de chaque côté (`.jeu-plateau`).
const MARGE_ECRAN = 8;
const TAILLES: [string, number, number, boolean][] = [
  ["2560 × 1440", 2560, 1440, false],
  ["1920 × 1080", 1920, 1080, false],
  ["1366 × 768", 1366, 768, false],
  ["1280 × 720", 1280, 720, false],
  ["844 × 390 (téléphone en paysage)", 844, 390, false],
  ["390 × 844 (téléphone en portrait)", 390, 844, true],
  ["360 × 640 (petit téléphone)", 360, 640, true],
];
const utile = (w: number, h: number): [number, number] => [w - 2 * MARGE_ECRAN, h - 2 * MARGE_ECRAN];
const dedans = (r: Rect, x: number, y: number): boolean => x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;

describe("la mise en page (lot UI4-B, à l'échelle du PC et du téléphone)", () => {
  it.each(TAILLES)("%s : la grille est carrée, la disposition est la bonne, tout est dans l'écran et rien ne se recouvre", (_nom, W, H, portrait) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    expect(d.portrait).toBe(portrait);
    expect(d.grille.w).toBe(d.cote * COLONNES);
    expect(d.grille.h).toBe(d.grille.w);
    const ecran = { x: 0, y: 0, w, h };
    const rects: [string, Rect][] = [["grille", d.grille], ["plateau", d.plateau], ["score", d.score], ["combo", d.combo], ["boutons", d.boutons]];
    for (const [nom, r] of rects) {
      expect(dedans(ecran, r.x, r.y), `${nom} : coin haut-gauche`).toBe(true);
      expect(dedans(ecran, r.x + r.w, r.y + r.h), `${nom} : coin bas-droit`).toBe(true);
    }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) expect(sechevauchent(rects[i]![1], rects[j]![1]), `${rects[i]![0]} / ${rects[j]![0]}`).toBe(false);
    expect(d.aide.h === 0 || !sechevauchent(d.aide, d.grille)).toBe(true);
  });

  // Lot UI4-B : la grille gagne la place libérée. Elle prend au moins 80 % de la hauteur utile au PC et toute la hauteur (à un multiple de 8 près) sur un téléphone couché ; en portrait, au moins 90 % de la largeur.
  it.each(TAILLES)("%s : la grille occupe au moins 70 % de la plus petite dimension utile ; large : au moins 80 % de la hauteur, centrée", (_nom, W, H, portrait) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    expect(d.grille.w / Math.min(w, h)).toBeGreaterThanOrEqual(0.7);
    if (!portrait) {
      expect(d.grille.h / h).toBeGreaterThanOrEqual(0.8);
      expect(Math.abs(d.grille.x + d.grille.w / 2 - w / 2)).toBeLessThanOrEqual(0.06 * w);
      if (h < 500) expect(d.grille.h).toBeGreaterThanOrEqual(h - COLONNES + 1);
    } else expect(d.grille.w / w, "en portrait, la grille garde au moins 90 % de la largeur utile").toBeGreaterThanOrEqual(0.9);
  });

  it("la grille n'est jamais plus petite qu'avant le lot (côté d'une case, mesuré sur `main`)", () => {
    for (const [W, H, avant] of [[360, 640, 42], [375, 553, 35], [390, 844, 46], [430, 932, 51], [844, 390, 37], [667, 375, 35], [1366, 768, 75], [1920, 1080, 106], [768, 1024, 80]] as const) {
      expect(disposer(...utile(W, H)).cote, `${W} × ${H}`).toBeGreaterThanOrEqual(avant);
    }
  });

  it("la place de l'annonce est toujours gardée sous la grille (large et portrait) : la grille ne bouge pas quand elle apparaît", () => {
    for (const [, W, H] of TAILLES) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      expect(d.aide.h).toBeGreaterThanOrEqual(HAUTEUR_ANNONCE);
      expect(sechevauchent(d.aide, d.plateau)).toBe(false);
      expect(d.aide.y + d.aide.h).toBeLessThanOrEqual(h);
    }
  });

  it.each(TAILLES)("%s : la partie finie, la grille seule reste entière, au moins aussi grande que sa place le permet, la plaque au-dessus", (_nom, W, H) => {
    const [w, h] = utile(W, H);
    for (const [lw, lh] of [[w, h], [Math.max(200, w - 430), h], [w, Math.floor(h * 0.4)]] as const) {
      const d = grilleSeule(disposer(lw, lh), lw, lh);
      expect(d.grille.x).toBeGreaterThanOrEqual(0);
      expect(d.grille.x + d.grille.w).toBeLessThanOrEqual(lw);
      expect(d.grille.y + d.grille.h).toBeLessThanOrEqual(lh);
      expect(sechevauchent(d.score, d.grille)).toBe(false);
      expect(d.score.y).toBeGreaterThanOrEqual(0);
    }
  });

  it.each(TAILLES)("%s : le plateau des trois pièces et chacun de ses emplacements restent plus petits que la grille", (_nom, W, H) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    expect(d.plateau.w * d.plateau.h).toBeLessThan(d.grille.w * d.grille.h);
    expect(d.plateau.w).toBeLessThanOrEqual(Math.max(d.grille.w, w));
    for (const e of d.emplacements) {
      expect(e.w).toBeLessThanOrEqual(d.grille.w / 2);
      expect(e.h).toBeLessThanOrEqual(d.grille.h / 2);
    }
  });

  it.each(TAILLES)("%s : la plaque est lisible (score au moins 18 px, mot au moins 12 px), d'un seul tenant, de la hauteur d'une cible", (_nom, W, H) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    const m = metriquesPlaque(d.score.h);
    expect(d.score.h).toBe(HAUTEUR_PLAQUE);
    expect(m.etiquette).toBeGreaterThanOrEqual(12);
    expect(m.valeur).toBeGreaterThanOrEqual(VALEUR_MIN);
    expect(d.combo.x).toBe(d.score.x + d.score.w);
    expect(d.combo.y).toBe(d.score.y);
    expect(d.score.w + d.combo.w).toBeGreaterThanOrEqual(180);
  });

  it("large : la plaque au-dessus de la grille, le plateau à droite au bord de la grille ; couché bas : la plaque à gauche de la grille", () => {
    for (const [W, H] of [[2560, 1440], [1920, 1080], [1366, 768], [1280, 720], [844, 390]] as const) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      expect(d.portrait).toBe(false);
      if (h < 500) {
        const ecart = d.grille.x - (d.combo.x + d.combo.w);
        expect(ecart).toBeGreaterThanOrEqual(0);
        expect(d.score.y).toBeGreaterThanOrEqual(BOUTON);
      } else {
        expect(d.score.y + d.score.h).toBeLessThanOrEqual(d.grille.y);
        expect(d.grille.y - (d.score.y + d.score.h)).toBeLessThanOrEqual(12);
      }
      const ecartD = d.plateau.x - (d.grille.x + d.grille.w);
      expect(ecartD).toBeGreaterThanOrEqual(0);
      expect(ecartD).toBeLessThanOrEqual(20);
      expect(d.plateau.y).toBeGreaterThanOrEqual(0);
      expect(d.plateau.y + d.plateau.h).toBeLessThanOrEqual(h);
      for (let k = 1; k < 3; k++) expect(d.emplacements[k]!.y).toBeGreaterThan(d.emplacements[k - 1]!.y + d.emplacements[k - 1]!.h - 1);
      expect(d.emplacements.every((e) => e.x === d.emplacements[0].x)).toBe(true);
      expect(d.plateau.y + d.plateau.h / 2, "la colonne est à la hauteur de la grille").toBeLessThan(d.grille.y + d.grille.h / 2 + 1);
    }
  });

  it("en portrait, la grille prend presque toute la largeur, plaque et boutons sur une rangée au-dessus, le plateau dessous avec ses trois emplacements côte à côte", () => {
    for (const [W, H] of [[390, 844], [360, 640]] as const) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      expect(d.portrait).toBe(true);
      expect(d.grille.w).toBeGreaterThan(w - 6 * COLONNES);
      expect(d.score.y).toBe(0);
      expect(d.combo.y).toBe(0);
      expect(d.grille.y).toBeGreaterThanOrEqual(d.score.h);
      expect(d.plateau.y).toBeGreaterThanOrEqual(d.grille.y + d.grille.h);
      expect(d.plateau.y + d.plateau.h).toBeLessThanOrEqual(h);
      for (let k = 1; k < 3; k++) expect(d.emplacements[k]!.x).toBeGreaterThan(d.emplacements[k - 1]!.x + d.emplacements[k - 1]!.w - 1);
      expect(d.emplacements.every((e) => e.y === d.emplacements[0].y && e.w === d.emplacements[0].w)).toBe(true);
      expect(d.emplacements[2].x + d.emplacements[2].w).toBeLessThanOrEqual(d.plateau.x + d.plateau.w);
    }
  });

  // Lot B8 — ÉCHELLE FIXE : les trois pièces à `PART_PLATEAU` des cases de la grille, le même pour les 40 pièces ; jamais ajustée à la taille de la pièce ni de l'emplacement.
  it.each(TAILLES)("%s : les trois pièces sont à la même échelle fixe (PART_PLATEAU des cases), qui ne dépend d'aucune pièce", (_nom, W, H) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    expect(PART_PLATEAU).toBe(0.46);
    expect(d.coteMain).toBeCloseTo(d.cote * PART_PLATEAU, 10);
    expect(PIECES).toHaveLength(40);
    // Il n'y a plus de fonction qui ajuste le côté à la pièce : `Disposition` ne donne qu'un côté, le même pour les trois emplacements et les 40 pièces.
    expect(d.centresMain).toHaveLength(3);
  });

  it("le côté d'une case au repos vaut toujours PART_PLATEAU d'une case de la grille, d'une taille d'écran à l'autre", () => {
    for (const [, W, H] of TAILLES) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      expect(d.coteMain / d.cote).toBeCloseTo(PART_PLATEAU, 10);
    }
  });

  it.each(TAILLES)("%s : la plus grande pièce (barre de 5 couchée ou debout, carré 3 × 3, grand L) tient dans chacun des trois emplacements à l'échelle fixe, sans déborder", (_nom, W, H) => {
    const [w, h] = utile(W, H);
    const d = disposer(w, h);
    expect(LONGUEUR_MAX).toBe(Math.max(...PIECES.map((p) => Math.max(p.largeur, p.hauteur))));
    d.emplacements.forEach((e, k) => {
      const c = d.centresMain[k]!;
      for (const p of PIECES) {
        const lx = (p.largeur * d.coteMain) / 2;
        const ly = (p.hauteur * d.coteMain) / 2;
        expect(dedans(e, c.x - lx, c.y - ly), `${p.nom} (emplacement ${k}, coin haut-gauche)`).toBe(true);
        expect(dedans(e, c.x + lx, c.y + ly), `${p.nom} (emplacement ${k}, coin bas-droit)`).toBe(true);
      }
      expect(dedans(d.plateau, e.x, e.y) && dedans(d.plateau, e.x + e.w, e.y + e.h), `emplacement ${k} dans le plateau`).toBe(true);
    });
  });

  it("chaque emplacement est une cible tactile large : au moins 44 px dans les deux sens, même pour un domino, son centre est dedans", () => {
    for (const [W, H] of [[360, 640], [844, 390], [390, 844]] as const) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      d.emplacements.forEach((e, k) => {
        expect(e.w).toBeGreaterThanOrEqual(BOUTON);
        expect(e.h).toBeGreaterThanOrEqual(BOUTON);
        expect(dans(e, d.centresMain[k]!.x, d.centresMain[k]!.y)).toBe(true);
      });
      // Un domino (2 cases) à l'échelle fixe reste petit dans une grande cible : sa zone de saisie est bien plus grande que lui.
      const domino = PIECES.find((p) => p.nom === "domino-0")!;
      expect(domino.largeur * d.coteMain * (domino.hauteur * d.coteMain)).toBeLessThan(d.emplacements[0].w * d.emplacements[0].h / 2);
    }
  });

  it("les boutons du kit (plein écran et pause) ne recouvrent rien, avec ses marges de sécurité", () => {
    for (const [W, H] of TAILLES.map(([, a, b]) => [a, b] as const)) {
      const [w, h] = utile(W, H);
      const d = disposer(w, h);
      for (const r of [d.grille, d.plateau, ...d.emplacements, d.score, d.combo]) expect(sechevauchent(r, d.boutons)).toBe(false);
    }
  });
});
