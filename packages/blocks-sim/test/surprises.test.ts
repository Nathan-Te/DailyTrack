import { describe, expect, it } from "vitest";
import { actionDe, BLOCKS_SIM_VERSION, COLONNES, dailyBlocks, decoderRediffusion, NB_CASES, Partie, PIECES, SCENARIOS } from "../src/index";
import { jouerGlouton } from "../src/glouton";
import {
  ACCELERE, BLOCKS_SURPRISES_VERSION, BONUS_GRANDE_CHAINE, COMBINAISONS, fusionDe, POINTS_CASE, rythmeA, caseDe, casesDePiece, configSurprises, contenuDeChaine, DEPART_CHAINE, derouler, dureteConseillee, type Element, ELEMENTS, enregistrerSurprises, estSpecial, MASQUE_A, MASQUE_B, NOM_CHAINE, NOM_FUSION, departDe, OCTET_DONNER, OCTET_POUVOIR,
  OCTET_REGLER, OCTET_TOUR, octetsDeConfig, PartieSurprises, rejouerSurprises, ROTATION, type Special, typeDeSurprise,
} from "../src/surprises/index";
import { contenuDEssai } from "./aide";

// Lot B9 — les surprises à l'essai : une version de règles à part, que le jeu du jour n'utilise pas.
const masque = (...e: Element[]): number => e.reduce((m, x) => m | (1 << ELEMENTS.indexOf(x)), 0);
const RIEN = configSurprises(0);
/** Une grille en texte : `X` famille 1, `Y` famille 2, `.` vide ; les symboles par numéro de case. */
const cases = (art: readonly string[], symboles: Record<number, Special> = {}): Uint8Array => Uint8Array.from([...art.join("")].map((c, i) => (c === "." ? 0 : caseDe(c === "Y" ? 2 : 1, symboles[i] ?? null))));
const VIDE = "........";
const ligne = (n: number): number[] => Array.from({ length: 8 }, (_, c) => n * 8 + c);
const texte = (c: Uint8Array): string[] => Array.from({ length: 8 }, (_, l) => [...c.subarray(l * 8, l * 8 + 8)].map((x) => (x ? "X" : ".")).join(""));
/** Joue au hasard semé (les deux familles, pouvoirs et tours compris) ; rend les octets et la partie. */
function auHasard(jour: number, config = configSurprises()): { octets: number[]; partie: PartieSurprises } {
  let etat = jour * 7919 + 13;
  const tirer = (n: number): number => (etat = (Math.imul(etat, 48271) >>> 0) % 2147483647) % n;
  const partie = new PartieSurprises(dailyBlocks(jour), config);
  const octets: number[] = [];
  while (!partie.finie && octets.length < 3000) {
    const coups: number[][] = [];
    for (let a = 0; a < 192; a++) if (partie.copie().jouerAction(a)) coups.push([a]);
    partie.reserve.forEach((_, k) => partie.cibles(k).forEach((c) => coups.push([OCTET_POUVOIR + k, c])));
    // Plus rien ne rentre ainsi, mais une pièce libérée par « Tourner » rentre dans un autre sens.
    if (coups.length === 0) partie.tournantes.forEach((x, e) => x && partie.piece(e) && coups.push([OCTET_TOUR + e]));
    const o = coups[tirer(coups.length)]!;
    expect(partie.jouerOctets(o, 0)).toBe(o.length);
    octets.push(...o);
  }
  return { octets, partie };
}

describe("les surprises ne touchent pas au jeu", () => {
  it("sans aucun élément actif, la partie est celle du jeu, pose par pose : grille, pièces, score, combo, fin", () => {
    for (const jour of [1, 40, 77]) {
      const contenu = dailyBlocks(jour);
      const { actions, resultat } = jouerGlouton(contenu);
      const a = new Partie(contenu);
      const b = new PartieSurprises(contenu, RIEN);
      for (const x of actions) {
        const pa = a.jouerAction(x)!;
        expect(b.jouerAction(x)).toMatchObject(pa);
        expect([b.grille, b.score, b.combo, b.fin, b.dernieresPieces.map((p) => p?.id)]).toEqual([a.grille, a.score, a.combo, a.fin, a.dernieresPieces.map((p) => p?.id)]);
      }
      expect(b.resultat()).toEqual(resultat);
    }
  });
  it("sa version est à part : le décodeur du jeu (celui du serveur) refuse ses rediffusions, et `chaine` n'est pas un scénario du jeu", () => {
    const { octets } = auHasard(3);
    expect(BLOCKS_SURPRISES_VERSION).not.toBe(BLOCKS_SIM_VERSION);
    expect(() => decoderRediffusion(enregistrerSurprises(dailyBlocks(3), configSurprises(), octets))).toThrow(expect.objectContaining({ code: "version_inconnue" }) as Error);
    expect(Object.keys(SCENARIOS)).not.toContain(NOM_CHAINE);
  });
});

describe("le rythme et l'annonce", () => {
  it("le type et le moment viennent de la graine : deux parties jouées autrement reçoivent les mêmes surprises, aux mêmes séries, comme annoncé", () => {
    const suite = (jour: number, enHaut: boolean): string[] => {
      const p = new PartieSurprises(dailyBlocks(jour), configSurprises());
      const vues: string[] = [];
      while (!p.finie && p.serie < 24) {
        const a = p.annonce()!;
        const avant = p.serie;
        // Une pose qui efface si possible, sinon la première en partant du haut ou du bas : deux grilles bien différentes.
        const coups = Array.from({ length: 192 }, (_, i) => i).filter((i) => p.copie().jouerAction(i));
        if (coups.length === 0) break;
        const cote = (i: number): number => (enHaut ? i % 64 : 63 - (i % 64));
        const efface = (i: number): number => ((p.copie().jouerAction(i)!.n > 0 ? 0 : 100) + cote(i));
        const pose = p.jouerAction(coups.reduce((m, i) => (efface(i) < efface(m) ? i : m)))!;
        if (p.serie === avant) continue;
        if (a.dans !== 1) {
          expect(p.annonce()).toMatchObject({ element: a.element, dans: a.dans - 1 });
          continue;
        }
        vues.push(`${p.serie}:${a.element}`);
        if (pose && !p.finie) expect(estSpecial(a.element) ? p.portes.filter(Boolean).map((x) => x!.special) : [p.reserve.at(-1)]).toEqual([a.element]);
      }
      return vues;
    };
    for (const jour of [5, 6]) {
      const [a, b] = [suite(jour, true), suite(jour, false)];
      const n = Math.min(a.length, b.length);
      expect(n).toBeGreaterThan(0);
      expect(a.slice(0, n)).toEqual(b.slice(0, n));
      expect(a[0]).toMatch(/^3:/); // 9 pièces : trois séries
    }
  });
  it("un sac : chaque élément actif une fois par tour, jamais deux fois de suite le même", () => {
    for (let graine = 1; graine < 60; graine++) {
      const s = Array.from({ length: 36 }, (_, k) => typeDeSurprise(graine, k, MASQUE_A | MASQUE_B));
      // Un cycle : les neuf, puis les huit sans l'aimant.
      for (let t = 0; t < 2; t++) {
        expect(new Set(s.slice(t * 17, t * 17 + 9)).size).toBe(9);
        const second = s.slice(t * 17 + 9, t * 17 + 17);
        if (second.length === 8) expect([new Set(second).size, second.includes("aimant")]).toEqual([8, false]);
      }
      for (let k = 1; k < s.length; k++) expect(s[k]).not.toBe(s[k - 1]);
    }
    expect(typeDeSurprise(1, 0, 0)).toBeNull();
  });
  it("la dureté change le tirage seulement : 0 = celui du jeu, plus de grosses pièces ensuite ; elle est dans la rediffusion", () => {
    const cases = (durete: number): number => {
      let n = 0;
      for (let jour = 1; jour <= 40; jour++) {
        const p = new PartieSurprises(dailyBlocks(jour), configSurprises(0, 9, durete));
        while (!p.finie && p.serie < 12) {
          const a = Array.from({ length: 192 }, (_, i) => i).find((i) => p.copie().jouerAction(i));
          if (a === undefined) break;
          p.cases.fill(0); // une grille toujours vide : seul le tirage compte
          p.grille = { lo: 0, hi: 0 };
          p.jouerAction(a);
        }
        n += p.dernieresPieces.reduce((s, x) => s + (x?.cases ?? 0), 0);
      }
      return n;
    };
    expect(cases(3)).toBeGreaterThan(cases(0));
    expect([-1, 1.4, 9, NaN].map((d) => configSurprises(MASQUE_A, 9, d).durete)).toEqual([0, 1, 3, 0]);
    expect([0, MASQUE_A, masque("bombe", "tourner"), MASQUE_B].map(dureteConseillee)).toEqual([0, 1, 2, 3]);
  });
  it("les surprises se rapprochent après 30 pièces, sauf si on le coupe ; la partie suit ce rythme", () => {
    const c = configSurprises(MASQUE_A);
    expect([0, 9, 10, 60].map((serie) => rythmeA(c, serie))).toEqual([9, 9, 6, 6]);
    expect(rythmeA(configSurprises(MASQUE_A, 3), 60)).toBe(3);
    expect(rythmeA(configSurprises(MASQUE_A, 9, 1, COMBINAISONS), 60)).toBe(9);
    for (const [options, attendu] of [[ACCELERE, 6], [0, 9]] as const) {
      const p = new PartieSurprises(dailyBlocks(5), configSurprises(MASQUE_A, 9, 0, options));
      const arrivees: number[] = [];
      while (p.serie < 30 && !p.finie) {
        const serie = p.serie;
        p.jouerAction(Array.from({ length: 192 }, (_, i) => i).find((i) => p.copie().jouerAction(i))!);
        p.cases.fill(0); // une grille toujours vide : la partie ne finit pas
        p.grille = { lo: 0, hi: 0 };
        if (p.serie !== serie && p.portes.some(Boolean)) arrivees.push(p.serie);
      }
      const ecarts = arrivees.slice(1).map((x, i) => 3 * (x - arrivees[i]!));
      expect([ecarts[0], ecarts.at(-1)]).toEqual([9, attendu]);
    }
  });
  it("le rythme se règle de 3 à 30, par séries entières", () => {
    expect([1, 3, 10, 30, 99].map((r) => configSurprises(MASQUE_A, r).rythme)).toEqual([3, 3, 9, 30, 30]);
  });
});

describe("les blocs spéciaux", () => {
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
    const jouer = (symboles: Record<number, Special>, combinaisons = true) => {
      const c = cases(PLEINE.map((l, i) => (i === 0 ? ".XXXXXXX" : i === 7 ? l : `.${l.slice(1, 7)}.`)), symboles);
      return { c, ...derouler(c, ligne(7), 10, 1, combinaisons) };
    };
    const vides = (c: Uint8Array): number => c.filter((x) => x === 0).length;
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
    it("une étoile collée triple, et l'autre symbole joue quand même ; sans combinaisons, rien ne s'amplifie", () => {
      const r = jouer({ 59: "etoile", 58: "bombe" });
      expect(r.etapes.map((e) => [e.genre, e.fusion])).toEqual([["lignes", null], ["etoile", "superetoile"], ["bombe", null]]);
      expect(r.total).toBe(3 * r.etapes.reduce((n, e) => n + e.points, 0));
      const sans = jouer({ 59: "bombe", 51: "bombe" }, false);
      expect(sans.etapes.map((e) => e.fusion)).toEqual([null, null, null]);
      expect(vides(sans.c)).toBeLessThan(vides(jouer({ 59: "bombe", 51: "bombe" }).c));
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
  it("le symbole se pose avec sa pièce, sur sa case ; il ne part que quand sa case disparaît", () => {
    const p = new PartieSurprises(contenuDEssai(["barre4-0", "barre4-0", "domino-0"]), RIEN);
    expect(p.donner("bombe")).toBe(true);
    const { case: c } = p.portes[0]!;
    expect(p.poser(0, 0, 7)!.etapes).toEqual([]);
    expect(p.cases[56 + c]).toBe(caseDe(2, "bombe"));
    expect(p.poser(1, 4, 7)!.etapes.map((e) => e.genre)).toEqual(["lignes", "bombe"]);
  });
  it("`?scenario=chaine` : une seule pose, sept étapes, les cinq symboles", () => {
    const p = new PartieSurprises(contenuDeChaine(), configSurprises(MASQUE_A), { cases: DEPART_CHAINE });
    expect(p.poser(0, 6, 7)!.etapes.map((e) => e.genre)).toEqual(["lignes", "etoile", "bombe", "peinture", "aimant", "lignes", "eclair"]);
    expect(p.meilleureChaine).toBe(6);
  });
  it("le scénario « fusion » : les trois fusions en une pose", () => {
    const c = contenuDeChaine(NOM_FUSION);
    const p = new PartieSurprises(c, configSurprises(MASQUE_A), departDe(c));
    expect(p.poser(0, 6, 7)!.etapes.map((e) => e.fusion ?? e.genre)).toEqual(["lignes", "superetoile", "peinture", "supereclair", "megabombe"]);
    expect(p.fin).toBeNull();
  });
});

describe("les pouvoirs", () => {
  const neuve = (debut: string[], art?: string[]): PartieSurprises => new PartieSurprises(contenuDEssai(debut, art), RIEN);
  it("tourner : la pièce pivote, son symbole suit, et elle tourne encore à volonté jusqu'à sa pose ; quatre quarts de tour la rendent", () => {
    for (const p of PIECES) expect(ROTATION[ROTATION[ROTATION[ROTATION[p.id]!]!]!]).toBe(p.id);
    const p = neuve(["domino-0", "carre2-0", "domino-0"]);
    p.donner("bombe");
    p.donner("tourner");
    expect(p.cibles(0)).toEqual([0, 2]); // un carré ne se tourne pas
    expect(p.jouerPouvoir(0, 1)).toBeNull();
    expect(p.jouerPouvoir(0, 0)).not.toBeNull();
    expect(p.piece(0)).toMatchObject({ largeur: 1, hauteur: 2 });
    expect(casesDePiece(p.piece(0)!)).toContain(p.portes[0]!.case);
    expect(p.tournerEncore(0)).toBe(true);
    expect(p.tournerEncore(2)).toBe(false);
    expect(p.reserve).toEqual([]);
  });
  it("échanger : seulement les pièces restantes, et l'une au moins rentre", () => {
    const p = neuve(["carre3-0", "carre3-0", "carre3-0"], ["XXXXXXX.", "XXXXXX.X", "XXXXX.XX", "XXXX.XXX", "XXX.XXXX", "XX..XXXX", "X.XXXXXX", ".XXXXXXX"]);
    expect(p.fin).toBe("bloquee");
    const q = neuve(["domino-0", "carre3-0", "carre3-0"]);
    q.poser(0, 0, 0);
    q.donner("echanger");
    expect(q.jouerPouvoir(0, 0)).not.toBeNull();
    expect(q.piece(0)).toBeNull();
    expect([1, 2].some((e) => !q.grisee(e))).toBe(true);
  });
  it("marteau : retire une case occupée, et fait partir son symbole ; case seule : remplit un trou et peut effacer", () => {
    const p = neuve(["domino-0", "domino-0", "domino-0"], [VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, VIDE, "XXXXXXX."]);
    p.donner("marteau");
    p.donner("case");
    expect(p.jouerPouvoir(0, 63)).toBeNull();
    expect(p.jouerPouvoir(1, 63)).toMatchObject({ grilleVide: true });
    expect(p.combo).toBe(1);
    p.donner("bombe");
    p.poser(0, 0, 7);
    const pos = p.cases.findIndex((x) => x >> 4 !== 0);
    expect(p.jouerPouvoir(0, pos)!.etapes.map((e) => e.genre)).toEqual(["lignes", "bombe"]);
    expect(p.cases.every((x) => x === 0)).toBe(true);
  });
  it("deux au plus en réserve : le troisième remplace le plus ancien, après l'avoir annoncé", () => {
    const p = new PartieSurprises(contenuDEssai([]), configSurprises(masque("marteau")));
    p.donner("tourner");
    expect(p.annonce()).toMatchObject({ element: "marteau", remplace: null });
    p.donner("case");
    expect(p.annonce()).toMatchObject({ element: "marteau", remplace: "tourner" });
    p.donner("marteau");
    expect(p.reserve).toEqual(["case", "marteau"]);
  });
});

describe("la fin de partie", () => {
  // Un damier : aucune pièce ne rentre. Un marteau n'ouvre qu'un trou en croix ; le domino y entre.
  const DAMIER = Array.from({ length: 8 }, (_, l) => (l % 2 ? "X.X.X.X." : ".X.X.X.X"));
  it("un pouvoir en réserve qui débloque la situation tient la partie ouverte (`sursis`) ; une fois joué, elle continue", () => {
    const sans = new PartieSurprises(contenuDEssai(["domino-0", "domino-0", "domino-0"], DAMIER), RIEN);
    expect(sans.fin).toBe("bloquee");
    const p = new PartieSurprises(contenuDEssai(["domino-0", "domino-0", "domino-0"]), RIEN);
    p.donner("marteau");
    p.cases.set(cases(DAMIER));
    p.grille = new Partie(contenuDEssai([], DAMIER)).grille;
    p.regler(RIEN);
    p.donner("marteau"); // refait le compte de fin
    expect([p.fin, p.sursis]).toEqual([null, true]);
    expect(p.poser(0, 0, 0)).toBeNull();
    p.jouerPouvoir(0, p.cases.findIndex(Boolean));
    expect([p.fin, p.sursis]).toEqual([null, false]);
  });
  it("jamais de fin tant qu'un pouvoir débloque, jamais de sursis sans issue : sur des parties entières", () => {
    let sursis = 0;
    for (let jour = 1; jour <= 25; jour++) {
      const { octets } = auHasard(jour, configSurprises(MASQUE_B, 3));
      const p = new PartieSurprises(dailyBlocks(jour), configSurprises(MASQUE_B, 3));
      for (let i = 0; i < octets.length; i = p.jouerOctets(octets, i)) {
        const poses = Array.from({ length: 192 }, (_, a) => a).some((a) => p.copie().jouerAction(a) !== null);
        if (p.sursis) {
          sursis++;
          expect(poses).toBe(false);
          expect(p.reserve.length).toBeGreaterThan(0);
        } else if (!poses) expect(p.tournantes).toContain(true);
      }
      expect(p.fin).not.toBeNull();
    }
    expect(sursis).toBeGreaterThan(0);
  });
});

describe("la rediffusion", () => {
  it("chaque partie se rejoue au même résultat, pouvoirs compris ; la grille et les cases restent d'accord", () => {
    for (const [jour, elements, rythme] of [[1, MASQUE_A, 3], [2, MASQUE_B, 3], [3, MASQUE_A | MASQUE_B, 3], [4, MASQUE_A | MASQUE_B, 9]] as const) {
      const config = configSurprises(elements, rythme, jour - 1);
      const { octets, partie } = auHasard(jour, config);
      for (let i = 0; i < NB_CASES; i++) expect(((i < 32 ? partie.grille.lo : partie.grille.hi) >>> (i % 32)) & 1).toBe(partie.cases[i] ? 1 : 0);
      expect(rejouerSurprises(dailyBlocks(jour), enregistrerSurprises(dailyBlocks(jour), config, octets))).toEqual(partie.resultat());
    }
  });
  it("les actions d'essai (« Donner maintenant », un réglage changé) y sont aussi ; une action illégale ou tronquée est refusée", () => {
    const contenu = dailyBlocks(9);
    const config = configSurprises(MASQUE_A);
    const nouveau = configSurprises(MASQUE_B, 3, 2, ACCELERE);
    const p = new PartieSurprises(contenu, config);
    const octets = [OCTET_DONNER + ELEMENTS.indexOf("tourner"), OCTET_REGLER, ...octetsDeConfig(nouveau)];
    for (let i = 0; i < octets.length; ) i = p.jouerOctets(octets, i);
    expect([p.config, p.reserve]).toEqual([nouveau, ["tourner"]]);
    const e = p.cibles(0)[0]!;
    expect(p.jouerOctets([OCTET_POUVOIR, e], 0)).toBe(2);
    expect(p.jouerOctets([OCTET_TOUR + e], 0)).toBe(1);
    for (const mauvais of [[OCTET_POUVOIR, 0], [OCTET_POUVOIR], [OCTET_REGLER, 1], [250], [actionDe(e, COLONNES - 1, 7), actionDe(e, 0, 0)]]) {
      const code = (() => {
        try {
          rejouerSurprises(contenu, enregistrerSurprises(contenu, config, mauvais));
          return "accepté";
        } catch (x) {
          return (x as { code: string }).code;
        }
      })();
      expect(code, String(mauvais)).toBe("action_illegale");
    }
  });
});
