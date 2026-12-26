import { describe, expect, it } from "vitest";
import {
  BONUS_GRANDE_CHAINE, BONUS_PLATEAU_VIDE, caseDe, casesDePiece, contenuDeScenario, dailyBlocks, derouler, enregistrer, FAMILLE_DEPART, fusionDe, grilleDeCases, jouer as rejouerActions, NB_CASES, Partie, PIECES, placeDeRang, POINTS_CASE,
  rejouer, serieSuivante, SPECIAUX, type Special, specialDeCase, symboleDeRang,
} from "../src/index";
import { jouerGlouton } from "../src/glouton";
import { contenuDEssai } from "./aide";

// Lot B10 — les symboles (règles v4) : quand ils arrivent, ce qu'ils font, comment ils s'enchaînent. Les jours d'avant : `v3.test.ts`.
/** Une grille en texte : `X` famille 1, `Y` famille 2, `.` vide ; les symboles par numéro de case. */
const cases = (art: readonly string[], symboles: Record<number, Special> = {}): Uint8Array => Uint8Array.from([...art.join("")].map((c, i) => (c === "." ? 0 : caseDe(c === "Y" ? 2 : 1, symboles[i] ?? null))));
const VIDE = "........";
const ligne = (n: number): number[] => Array.from({ length: 8 }, (_, c) => n * 8 + c);
const texte = (c: Uint8Array): string[] => Array.from({ length: 8 }, (_, l) => [...c.subarray(l * 8, l * 8 + 8)].map((x) => (x ? "X" : ".")).join(""));
const legales = (p: Partie): number[] => Array.from({ length: 192 }, (_, a) => a).filter((a) => p.legale(a >> 6, a & 7, (a >> 3) & 7));
/** Joue au hasard semé ; rend les actions et la partie. */
function auHasard(jour: number): { actions: number[]; partie: Partie } {
  let etat = jour * 7919 + 13;
  const partie = new Partie(dailyBlocks(jour));
  const actions: number[] = [];
  while (!partie.finie) {
    const coups = legales(partie);
    etat = (Math.imul(etat, 48271) >>> 0) % 2147483647;
    actions.push(coups[etat % coups.length]!);
    expect(partie.jouerAction(actions.at(-1)!)).not.toBeNull();
  }
  return { actions, partie };
}

describe("l'arrivée des surprises", () => {
  it("le symbole et le moment viennent de la graine : deux parties jouées autrement reçoivent les mêmes, aux mêmes séries, comme annoncé", () => {
    const suite = (jour: number, enHaut: boolean): string[] => {
      const p = new Partie(dailyBlocks(jour));
      const vues: string[] = [];
      while (!p.finie && p.serie < 24) {
        const a = p.annonce()!;
        const avant = p.serie;
        const valeur = (i: number): number => (p.essayer(i >> 6, i & 7, (i >> 3) & 7)!.etapes.length > 0 ? 0 : 100) + (enHaut ? i % 64 : 63 - (i % 64));
        p.jouerAction(legales(p).reduce((m, i) => (valeur(i) < valeur(m) ? i : m)));
        if (p.serie === avant) continue;
        if (a.dans > 1) expect(p.annonce()).toEqual({ special: a.special, dans: a.dans - 1 });
        else {
          vues.push(`${p.serie}:${a.special}`);
          expect(p.portes.filter(Boolean).map((x) => x!.special)).toEqual([a.special]);
        }
      }
      return vues;
    };
    for (const jour of [5, 6]) {
      const [a, b] = [suite(jour, true), suite(jour, false)];
      const n = Math.min(a.length, b.length);
      expect(n).toBeGreaterThan(1);
      expect(a.slice(0, n)).toEqual(b.slice(0, n));
      expect(a[0]).toMatch(/^3:/);
    }
  });
  it("toutes les 9 pièces, puis toutes les 6 après 30 pièces", () => {
    const series = [0];
    while (series.length < 8) series.push(serieSuivante(series.at(-1)!));
    expect(series).toEqual([0, 3, 6, 9, 12, 14, 16, 18]);
  });
  it("un sac : chaque symbole une fois par tour, l'aimant un tour sur deux, jamais deux fois de suite le même", () => {
    for (let graine = 1; graine < 200; graine++) {
      const s = Array.from({ length: 36 }, (_, k) => symboleDeRang(graine, k));
      for (let t = 0; t < 36; t += 9) {
        expect(new Set(s.slice(t, t + 5)).size).toBe(5);
        expect(new Set(s.slice(t + 5, t + 9))).toEqual(new Set(SPECIAUX.filter((x) => x !== "aimant")));
      }
      for (let k = 1; k < s.length; k++) expect(s[k]).not.toBe(s[k - 1]);
    }
    expect(new Set(Array.from({ length: 60 }, (_, k) => placeDeRang(7, k).emplacement))).toEqual(new Set([0, 1, 2]));
  });
  it("le symbole est sur une case de sa pièce, se pose avec elle, et ne part que quand sa case disparaît", () => {
    // Trois séries de barres au même endroit (deux lignes effacées), puis la surprise.
    const c = contenuDEssai([]);
    const p = new Partie(c);
    while (p.serie < 3) p.jouerAction(legales(p)[0]!);
    const e = p.portes.findIndex(Boolean);
    const porte = p.portes[e]!;
    const piece = p.piece(e)!;
    expect(casesDePiece(piece)).toContain(porte.case);
    const avant = p.cases.slice();
    const a = legales(p).filter((x) => x >> 6 === e).at(-1)!;
    const pose = p.jouerAction(a)!;
    if (pose.n === 0) expect(specialDeCase(p.cases[(a & 63) + porte.case]!)).toBe(porte.special);
    expect(avant.every((v) => v < 16)).toBe(true);
    expect(p.portes[e]).toBeNull();
  });
});

describe("les effets", () => {
  const un = (art: string[], special: Special, pos: number, depart = ligne(7)) => {
    const c = cases(art, { [pos]: special });
    return { c, ...derouler(c, depart, 10, 1) };
  };
  it("bombe : les cases autour d'elle (3 × 3)", () => {
    const r = un([VIDE, VIDE, VIDE, VIDE, VIDE, "XXXXXXXX", "XX.XXXXX", "XXXXXXXX"], "bombe", 58);
    expect(texte(r.c).slice(5)).toEqual(["XXXXXXXX", "X...XXXX", VIDE]);
    expect(r.total).toBe(10 + 2 * 20); // deux cases détruites, à 20 points, combo 1, rang 1
  });
  it("éclair : sa ligne et sa colonne", () => {
    expect(texte(un(["X.XX....", "..X.....", "..X.....", VIDE, VIDE, VIDE, "XXX.....", "XXXXXXXX"], "eclair", 58).c)).toEqual(["X..X....", VIDE, VIDE, VIDE, VIDE, VIDE, "XX......", VIDE]);
  });
  it("peinture : toutes les cases de la même famille de pièce", () => {
    expect(texte(un(["Y.X.....", VIDE, VIDE, VIDE, VIDE, VIDE, "YYX.....", "XXYXXXXX"], "peinture", 58).c)).toEqual(["..X.....", VIDE, VIDE, VIDE, VIDE, VIDE, "..X.....", VIDE]);
  });
  it("étoile : double tout l'effacement ; deux étoiles : quatre fois", () => {
    expect(un([VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, "XXXXXXXX"], "etoile", 58).total).toBe(20);
    expect(derouler(cases([VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, "XXXXXXXX"], { 56: "etoile", 60: "etoile" }), ligne(7), 10, 1).total).toBe(40);
  });
  describe("deux symboles collés s'amplifient", () => {
    const PLEINE = Array.from({ length: 8 }, () => "XXXXXXXX");
    const jouer = (symboles: Record<number, Special>) => {
      const c = cases(PLEINE.map((l, i) => (i === 0 ? ".XXXXXXX" : i === 7 ? l : `.${l.slice(1, 7)}.`)), symboles);
      return { c, ...derouler(c, ligne(7), 10, 1) };
    };
    it("deux bombes : 5 × 5, une seule étape qui compte pour deux", () => {
      const r = jouer({ 59: "bombe", 51: "bombe" });
      expect(r.etapes.map((e) => [e.genre, e.fusion, e.avec, e.rang])).toEqual([["lignes", null, -1, 0], ["bombe", "megabombe", 51, 2]]);
      expect(r.etapes[1]!.cases).toHaveLength(10); // cinq colonnes, deux lignes au-dessus de celle du bas
    });
    it("éclair et bombe, dans les deux sens, et deux éclairs : trois lignes et trois colonnes", () => {
      for (const [a, b] of [["eclair", "bombe"], ["bombe", "eclair"], ["eclair", "eclair"]] as const) {
        const r = jouer({ 59: a, 51: b });
        expect(r.etapes.map((e) => e.fusion)).toEqual([null, "supereclair"]);
        expect(texte(r.c)).toEqual([".X...XXX", ...Array.from({ length: 5 }, () => ".X...XX."), VIDE, VIDE]);
      }
    });
    it("une étoile collée triple, et l'autre symbole joue quand même", () => {
      const r = jouer({ 59: "etoile", 58: "bombe" });
      expect(r.etapes.map((e) => [e.genre, e.fusion])).toEqual([["lignes", null], ["etoile", "superetoile"], ["bombe", null]]);
      expect(r.total).toBe(3 * r.etapes.reduce((n, e) => n + e.points, 0));
    });
    it("en diagonale ou pour une paire sans effet, rien de plus ; une bombe entre une étoile et une bombe choisit la bombe", () => {
      expect(jouer({ 59: "bombe", 52: "bombe" }).etapes.every((e) => e.fusion === null)).toBe(true);
      expect(fusionDe("peinture", "aimant")).toBeNull();
      expect(fusionDe("etoile", "etoile")).toBeNull();
      expect(jouer({ 58: "etoile", 59: "bombe", 60: "bombe" }).etapes.map((e) => e.fusion)).toEqual([null, "superetoile", "megabombe"]);
    });
  });
  it("une grande chaîne (rang 3 ou plus) ajoute son bonus à la dernière étape qui marque", () => {
    const c = cases([VIDE, VIDE, VIDE, VIDE, "X.......", "X.......", "X.X.X...", "XXXXXXXX"], { 56: "eclair", 58: "bombe", 60: "bombe" });
    const r = derouler(c, ligne(7), 10, 1);
    expect(r.etapes.at(-1)!.rang).toBe(3);
    expect(r.total).toBe(r.etapes.reduce((n, e) => n + (e.genre === "lignes" ? 10 : POINTS_CASE * e.cases.length * e.rang), 0) + 3 * BONUS_GRANDE_CHAINE);
  });
  it("aimant : tasse vers le bas, et la ligne ainsi remplie s'efface en chaîne", () => {
    const r = un(["XX......", "..XX....", "....XX..", "......XX", VIDE, "X.......", VIDE, "XXXXXXXX"], "aimant", 58);
    expect(r.etapes.map((e) => e.genre)).toEqual(["lignes", "aimant", "lignes"]);
    expect(texte(r.c)).toEqual([VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, "X......."]);
  });
  it("un effet en déclenche un autre : la bombe atteint l'éclair, qui part à son tour", () => {
    const c = cases([VIDE, VIDE, VIDE, "...X....", VIDE, VIDE, "...X....", "XXXXXXXX"], { 58: "bombe", 51: "eclair" });
    expect(derouler(c, ligne(7), 10, 1).etapes.map((e) => e.genre)).toEqual(["lignes", "bombe", "eclair"]);
    expect(c.every((x) => x === 0)).toBe(true);
  });
  it("`?scenario=chaine` : une seule pose, sept étapes, les cinq symboles ; `?scenario=fusion` : les trois fusions", () => {
    const p = new Partie(contenuDeScenario("chaine"));
    expect(p.poser(0, 6, 7)!.etapes.map((e) => e.genre)).toEqual(["lignes", "etoile", "bombe", "peinture", "aimant", "lignes", "eclair"]);
    expect(p.meilleureChaine).toBe(6);
    const f = new Partie(contenuDeScenario("fusion"));
    expect(f.poser(0, 6, 7)!.etapes.map((e) => e.fusion ?? e.genre)).toEqual(["lignes", "superetoile", "peinture", "supereclair", "megabombe"]);
    expect([p.fin, f.fin]).toEqual([null, null]);
  });
});

describe("la partie et sa rediffusion", () => {
  it("sur des parties entières : la grille suit les cases, le gain est la somme de ce qui est montré, la partie se rejoue au bit près", () => {
    let chaines = 0;
    for (const jour of [1, 2, 3, 4, 5, 6]) {
      const contenu = dailyBlocks(jour);
      const { actions } = jour % 2 ? auHasard(jour) : jouerGlouton(contenu);
      const p = new Partie(contenu);
      let score = 0;
      for (const a of actions) {
        const vu = p.essayer(a >> 6, a & 7, (a >> 3) & 7)!;
        const avant = [p.cases.slice(), p.score, p.serie, [...p.portes]];
        expect([p.cases, p.score, p.serie, p.portes]).toEqual(avant); // essayer ne change rien
        const pose = p.jouerAction(a)!;
        expect([vu.etapes, vu.gain]).toEqual([pose.etapes, pose.gain]);
        const multi = pose.etapes.reduce((m, e) => (e.genre === "etoile" ? m * (e.fusion ? 3 : 2) : m), 1);
        expect(pose.gain).toBe(pose.cases + multi * pose.etapes.reduce((s, e) => s + e.points, 0) + (pose.plateauVide ? BONUS_PLATEAU_VIDE : 0));
        score += pose.gain;
        if (pose.etapes.length > 1) chaines++;
        expect(p.grille).toEqual(grilleDeCases(p.cases));
      }
      expect(p.score).toBe(score);
      expect(rejouerActions(contenu, actions)).toEqual(p.resultat());
      expect(rejouer(contenu, enregistrer(contenu, actions))).toEqual(p.resultat());
    }
    expect(chaines).toBeGreaterThan(3);
  });
  it("une rediffusion d'un jour sans symbole (v3) ne vaut pas pour le même jour avec, et inversement", () => {
    const [v3, v4] = [dailyBlocks(9, 6), dailyBlocks(9)];
    for (const [a, b] of [[v3, v4], [v4, v3]] as const) expect(() => rejouer(b, enregistrer(a, jouerGlouton(a).actions))).toThrow(expect.objectContaining({ code: "contenu_different" }) as Error);
  });
  it("les cases de départ d'une grille d'essai n'ont ni famille ni symbole", () => {
    const p = new Partie(contenuDEssai([], ["X.......", ...Array.from({ length: 7 }, () => VIDE)]));
    expect(p.cases[0]).toBe(FAMILLE_DEPART);
    expect(p.cases.filter(Boolean)).toHaveLength(1);
    expect(PIECES.every((x) => casesDePiece(x).length === x.cases)).toBe(true);
    expect(p.cases).toHaveLength(NB_CASES);
  });
});
