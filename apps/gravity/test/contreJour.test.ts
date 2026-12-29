import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ALTERNE_A, ALTERNE_B, CLIGNOTANT, GLACE, LARGEUR_MORCEAU, LIGNES, PIQUE, TAPIS, THEMES_GRAVITY, VIDE, caseDe, dailyGravity, terrainDuJour } from "@cdj/gravity-sim";
import { HAZARD, HAZARD_OUTLINE, THEMES, mix } from "@cdj/visuels/plateformes";
import { Art } from "@cdj/visuels/plateformes/three";
import { Dessin } from "@cdj/visuels/decors/dessin";
import { CONTRE_JOUR, LUMINANCE_MAX, cielFondu, fonduDuPaysage, luminanceDe, passage, rampe, rvb, styleContreJour, type Rvb } from "../src/contreJour";
import { couleursGravity } from "../src/couleurs";
import { PAYSAGES } from "../src/decors";
import { CONTOUR, Z_CONTOUR, dessinAnneau, dessinBloc, dessinBonus, dessinContourDeFaisceau, dessinContourDeFragile, dessinContourDeLentille, dessinContourDeScie, dessinFaisceau, dessinFragile, dessinGemme, dessinLentille, dessinPan, dessinPiece, dessinRuban, dessinScie, type TypeBloc } from "../src/dessins";
import { dessinAvion, dessinCadrePortail, dessinIconePortail, dessinRessort, dessinVoilePortail } from "../src/dessinsModes";
import { DISTANCE_DES_DETAILS, aEviter, detailler, eclairer, type Terrain2D } from "../src/lumiere";
import { CODES, HALO } from "../src/monde3d";

// Lot DA8 — le contre-jour : les contrastes sur **toutes** les couleurs que le fond peut prendre, les dangers cernés, les détails sans pointe et loin de ce qu'il faut lire, le fondu des ciels. Le fond cède, jamais les pièces.
const c = couleursGravity();
const contraste = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const L = (n: number): number => luminanceDe(rvb(n));
const vers = (a: Rvb, b: Rvb, t: number): Rvb => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as unknown as Rvb;
/** Tout ce que le shader peut peindre : la rampe entre ses crans, le ciel entre ses hauteurs, leur mélange, et les ciels du passage au thème suivant. */
const fonds = (t: (typeof THEMES_GRAVITY)[number]): Rvb[] => {
  const [r, ciel] = [rampe(t), CONTRE_JOUR[t].ciel.map(rvb)];
  const suite = (l: Rvb[]): Rvb[] => l.slice(1).flatMap((b, i) => [0, 0.25, 0.5, 0.75, 1].map((k) => vers(l[i]!, b, k)));
  const passages = THEMES_GRAVITY.flatMap((u) => [0.25, 0.5, 0.75].flatMap((s) => cielFondu(t, u, s)));
  return [...suite(r), ...suite(ciel), ...passages, ...r.flatMap((a) => ciel.map((b) => vers(a, b, 0.5)))];
};
const teinte = ([r, g, b]: Rvb): { t: number; chroma: number } => {
  const [max, d] = [Math.max(r, g, b), Math.max(r, g, b) - Math.min(r, g, b)];
  return { t: d === 0 ? 0 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4), chroma: d };
};
const ecart = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe("le fond", () => {
  it("0,15 de luminance au plus, sur chaque couleur de chaque ciel et de chaque paysage, passages compris", () => {
    expect(LUMINANCE_MAX).toBe(0.15);
    for (const t of THEMES_GRAVITY) for (const f of fonds(t)) expect(luminanceDe(f), t).toBeLessThanOrEqual(LUMINANCE_MAX + 1e-6);
  });
  it("le héros y ressort à 3:1, une pièce à 4:1 ; sous leur halo, au bord de l'objet, ils gardent 3:1 et 4:1", () => {
    for (const t of THEMES_GRAVITY)
      for (const f of fonds(t)) {
        expect(contraste(L(c.jaune), luminanceDe(f)), `${t} héros`).toBeGreaterThanOrEqual(3);
        expect(contraste(L(c.papier), luminanceDe(f)), `${t} pièce`).toBeGreaterThanOrEqual(4);
        // le halo du héros (rayon 1,9) à 0,5 case du centre ; la pièce n'a pas de halo, celui d'un portail la touche au plus à moitié
        expect(contraste(L(c.jaune), luminanceDe(vers(f, rvb(c.papier), HALO.heros * 0.55))), `${t} héros, halo`).toBeGreaterThanOrEqual(3);
        expect(contraste(L(c.papier), luminanceDe(vers(f, rvb(c.papier), HALO.portail * 0.49))), `${t} pièce, halo`).toBeGreaterThanOrEqual(4);
      }
  });
  it("pour chaque danger, le rouge ou le cerne sombre ressort à 2,36:1 (le plancher de ce rouge et de ce cerne, quel que soit le ciel ; 3:1 avec le filet papier du premier jet, que Nathan a refusé : on aurait dit une image mal détourée)", () => {
    for (const t of THEMES_GRAVITY)
      for (const f of fonds(t)) expect(Math.max(...[HAZARD, HAZARD_OUTLINE].map((x) => contraste(L(x), luminanceDe(f)))), t).toBeGreaterThanOrEqual(2.36);
  });
  it("ni rouge de danger, ni jaune du héros : 30° de teinte au moins, ou presque un gris", () => {
    for (const t of THEMES_GRAVITY)
      for (const f of [...rampe(t), ...CONTRE_JOUR[t].ciel.map(rvb)]) {
        const h = teinte(f);
        if (h.chroma < 0.16) continue;
        for (const x of [HAZARD, c.jaune]) expect(ecart(h.t, teinte(rvb(x)).t), `${t} ${f.map((v) => v.toFixed(2))}`).toBeGreaterThanOrEqual(30);
      }
  });
  it("les blocs à contre-jour sont plus sombres que le ciel, leur liseré est le même des deux côtés et se lit (7:1 sur le bloc, 2,4:1 sur le plus clair des ciels) : on court autant au plafond qu'au sol", () => {
    for (const t of THEMES_GRAVITY) {
      const s = styleContreJour(t);
      for (const n of [s.face, s.fill, s.deep]) expect(L(n), t).toBeLessThan(0.03);
      expect(s.rimBottom).toBe(s.rimTop);
      expect(contraste(L(s.rimTop), L(s.face)), `${t} liseré, bloc`).toBeGreaterThanOrEqual(7);
      for (const f of fonds(t)) expect(contraste(L(s.rimTop), luminanceDe(f)), `${t} liseré, ciel`).toBeGreaterThanOrEqual(2.36);
    }
  });
  it("chaque thème a son paysage, les cinq de Jump, sans condition de construction : Du Jour et CrazyGames ont le même rendu", () => {
    expect(Object.keys(PAYSAGES).sort()).toEqual([...THEMES_GRAVITY].sort());
    for (const t of THEMES_GRAVITY) expect(PAYSAGES[t].terrain).toBe(t);
    for (const f of ["contreJour", "ciel", "decors", "lumiere"]) expect(readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8"), f).not.toMatch(/import\.meta\.env|crazygames|VITE_|BUILD_/i);
  });
});

describe("le passage d'un thème à l'autre", () => {
  it("il suit la frontière, de son entrée par la droite à sa sortie par la gauche, sans saut", () => {
    expect([passage(304, 280, 24), passage(304, 292, 24), passage(304, 304, 24), passage(304, 0, 24), passage(304, 400, 24)]).toEqual([0, 0.5, 1, 0, 1]);
    for (const a of THEMES_GRAVITY)
      for (const b of THEMES_GRAVITY) {
        const pas = Array.from({ length: 101 }, (_, i) => cielFondu(a, b, i / 100));
        expect(pas[0]).toEqual(CONTRE_JOUR[a].ciel.map(rvb));
        pas[100]!.forEach((x, i) => x.forEach((v, j) => expect(v).toBeCloseTo(rvb(CONTRE_JOUR[b].ciel[i]!)[j]!, 6)));
        for (let i = 1; i <= 100; i++) pas[i]!.forEach((x, k) => x.forEach((v, j) => expect(Math.abs(v - pas[i - 1]![k]![j]!)).toBeLessThan(0.02)));
      }
  });
  it("jamais deux paysages à la fois : celui qui part a disparu quand l'autre paraît", () => {
    expect([fonduDuPaysage(0, false), fonduDuPaysage(1, true)]).toEqual([0, 0]);
    for (let s = 0; s <= 1; s += 0.02) expect(Math.max(fonduDuPaysage(s, false), fonduDuPaysage(s, true))).toBe(1);
  });
});

describe("le contour des dangers", () => {
  const boite = (a: Art): number[] => {
    const p = Array.from(a.pos.slice(0, a.vertexCount * 3));
    const axe = (k: number): number[] => p.filter((_, i) => i % 3 === k);
    return [Math.min(...axe(0)), Math.max(...axe(0)), Math.min(...axe(1)), Math.max(...axe(1)), Math.max(...axe(2))];
  };
  it("fin (moins d'un dixième de case) et derrière les blocs : il ne se voit que dans le vide, et le danger ne paraît pas plus grand", () => {
    expect(CONTOUR).toBeLessThanOrEqual(0.08);
    expect(Z_CONTOUR).toBeLessThan(0);
    for (const [nom, dessin, avec] of [
      ["scie", dessinScie(c.encre, c.papier), dessinContourDeScie()],
      ["fragile", dessinFragile(0, c.encre), dessinContourDeFragile()],
      ["lentille", dessinLentille(c.encre), dessinContourDeLentille()],
      ["faisceau", dessinFaisceau(), dessinContourDeFaisceau()],
    ] as const) {
      const [a, b] = [boite(dessin), boite(avec)];
      for (let i = 0; i < 4; i++) expect(Math.abs(b[i]! - a[i]!), nom).toBeLessThan(0.1);
      expect(b[4], nom).toBeLessThan(0);
      expect(new Set(Array.from(avec.col.slice(0, avec.vertexCount * 3))).size, `${nom} : une seule couleur, le cerne sombre (jamais un filet clair)`).toBeLessThanOrEqual(3);
    }
  });
});

describe("les blocs qui changent", () => {
  it("leurs quatre états ont quatre dessins, et chacun ressort sur le ciel de son thème : 3:1 partout pour un bloc plein, qui s'annonce ou qui revient ; un bloc absent, un simple contour, 2,6:1 sur le ciel (1,5:1 sur le reflet le plus clair)", () => {
    for (const [type, t] of [[CLIGNOTANT, "nuit"], [ALTERNE_A, "neon"], [ALTERNE_B, "neon"]] as [TypeBloc, (typeof THEMES_GRAVITY)[number]][]) {
      const dessins = (["plein", "alerte", "absent", "retour"] as const).map((v) => dessinBloc(type, v));
      expect(new Set(dessins.map(empreinte)).size).toBe(4);
      for (const d of dessins) {
        // `col` est en lumière linéaire : la luminance se lit directement
        const clair = Math.max(...Array.from({ length: d.vertexCount }, (_, i) => 0.2126 * d.col[i * 3]! + 0.7152 * d.col[i * 3 + 1]! + 0.0722 * d.col[i * 3 + 2]!));
        const absent = d === dessins[2];
        for (const f of fonds(t)) expect(contraste(clair, luminanceDe(f)), `${type} ${t}`).toBeGreaterThanOrEqual(absent ? 1.5 : 3);
        for (const f of CONTRE_JOUR[t].ciel) expect(contraste(clair, L(f)), `${type} ${t}, ciel`).toBeGreaterThanOrEqual(absent ? 2.6 : 3);
      }
    }
  });
});

/** Un résumé d'un dessin : ses points et ses couleurs, au millième. */
const empreinte = (a: Art): string =>
  createHash("sha1")
    .update([a.pos.slice(0, a.vertexCount * 3), a.col.slice(0, a.vertexCount * 3)].map((t) => Array.from(t, (v) => Math.round(v * 1000)).join()).join("|"))
    .digest("hex")
    .slice(0, 12);

describe("ce que le contre-jour ne touche pas", () => {
  it("le héros, les pièces, les gemmes, les bonus et les portails : les mêmes dessins qu'avant le lot, au point près", () => {
    const { encre, papier, diamant } = c;
    const types = ["avion", "onde", "ressort", "gravite", "lent", "v1", "v2", "v3"] as const;
    const avion = dessinAvion(encre, papier);
    const ressort = dessinRessort(encre, papier);
    const dessins = {
      piece: dessinPiece(encre, papier), gemme: dessinGemme(encre, diamant), bouclier: dessinBonus("bouclier", encre, papier, diamant), aimant: dessinBonus("aimant", encre, papier, diamant),
      anneau: dessinAnneau(diamant), ruban: dessinRuban(encre), pan: dessinPan(encre, true), avionArriere: avion.arriere, avionAvant: avion.avant, fil: ressort.fil, plaque: ressort.plaque,
      ...Object.fromEntries(types.flatMap((t) => [[`${t}Cadre`, dessinCadrePortail(t, 4, encre, papier)], [`${t}Voile`, dessinVoilePortail(t, 4, papier)], [`${t}Icone`, dessinIconePortail(t, encre, papier)]])),
    };
    expect(createHash("sha1").update(Object.entries(dessins).map(([k, a]) => `${k}:${empreinte(a as Art)}`).join()).digest("hex").slice(0, 16)).toBe("c642ba8342f019fc");
  });
});

describe("la lumière et les détails", () => {
  afterEach(() => vi.restoreAllMocks());
  const terrain2D = (lire: (c: number, r: number) => number): Terrain2D => ({ matiere: (x, r) => CODES.estMatiere(lire(x, r)), glace: (x, r) => lire(x, r) === GLACE, tapis: (x, r) => lire(x, r) === TAPIS, vide: (x, r) => lire(x, r) === VIDE, pique: (x, r) => lire(x, r) === PIQUE });
  /** Un couloir : deux rangées de plafond, deux de sol. */
  const couloir = terrain2D((x, r) => (x >= 0 && (r <= 1 || r >= 10) ? 1 : VIDE));
  it("le plafond est éclairé comme le sol", () => {
    for (const t of THEMES_GRAVITY) {
      const { lumiere } = eclairer(couloir, t, 0, 40, 0, LIGNES);
      const [haut, bas] = [0, 0].map((_, k) => lumiere.col.filter((_, i) => i % 4 === 3 && lumiere.pos[((i / 4) | 0) * 3 + 1]! > -6 === (k === 0)).filter((a) => a < 0.5 /* le dégradé et la lueur ; la bande pleine du dessous, les tuiles la posent déjà au sol */).reduce((a, b) => a + b, 0));
      expect(haut! / bas!, t).toBeGreaterThan(0.8);
      expect(haut! / bas!, t).toBeLessThan(1.25);
    }
  });
  it("rien de pointu : dans le vide, le bout de chaque forme est plat ou rond (90° au moins), sous le plafond comme au sol", () => {
    for (const t of THEMES_GRAVITY) {
      const formes: (readonly (readonly [number, number])[])[] = [];
      vi.spyOn(Dessin.prototype, "poly").mockImplementation(function (p) {
        formes.push(p);
      });
      detailler(couloir, t, 1, 200, 0, LIGNES, () => false);
      vi.restoreAllMocks();
      expect(formes.length, t).toBeGreaterThan(20);
      for (const p of formes) {
        const cy = p.reduce((a, [, y]) => a + y, 0) / p.length;
        const sens = cy > -6 ? -1 : 1; // le vide est vers le bas au plafond, vers le haut au sol
        const base = sens < 0 ? -2 : -10;
        const i = p.reduce((k, q, j) => (q[1] * sens > p[k]![1] * sens ? j : k), 0);
        if ((p[i]![1] - base) * sens <= 0.02) continue; // tout entier dans la matière
        const [a, o, b] = [p[(i + p.length - 1) % p.length]!, p[i]!, p[(i + 1) % p.length]!];
        const [u, v] = [[a[0] - o[0], a[1] - o[1]], [b[0] - o[0], b[1] - o[1]]] as const;
        const angle = (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
        expect(angle, `${t} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(89.9);
      }
      if (t === "glace") for (const p of formes) for (const [, y] of p) if (y > -6) expect(-2 - y, "un glaçon est court").toBeLessThan(0.3);
    }
  });
  it("sur trois jours entiers : aucun détail à moins d'une demi-case d'un danger, d'un objet, d'un portail ou d'une case à mécanique", () => {
    expect(DISTANCE_DES_DETAILS).toBeGreaterThan(1);
    let details = 0;
    for (const jour of [20_400, 20_405, 20_410]) {
      const terrain = terrainDuJour(dailyGravity(jour));
      const t2 = terrain2D((x, r) => caseDe(terrain, x, r));
      for (let k = 0; k < 95; k++) {
        const evites = aEviter(terrain, k, CODES.estMatiere);
        const d = detailler(t2, terrain.morceau(k).theme, k * LARGEUR_MORCEAU, (k + 1) * LARGEUR_MORCEAU, 0, LIGNES, (x, y) => evites.some(([a, b]) => Math.hypot(a - x, b - y) < DISTANCE_DES_DETAILS));
        for (let i = 0; i < d.pos.length; i += 3) {
          const [x, y] = [d.pos[i]!, d.pos[i + 1]!];
          if (!t2.vide(Math.floor(x), Math.floor(-y))) continue; // dans la matière : une gravure, rien ne dépasse
          details++;
          for (const [a, b] of evites) if (Math.hypot(a - x, b - y) < 0.5) expect.fail(`jour ${jour}, morceau ${k} : un détail en ${x.toFixed(2)}, ${y.toFixed(2)}`);
        }
      }
    }
    expect(details).toBeGreaterThan(500);
  });
});

it("le thème reste celui de `@cdj/visuels` : la forme des tuiles et leur garniture ne changent pas, seules leurs couleurs", () => {
  for (const t of THEMES_GRAVITY) {
    const [avant, apres] = [THEMES[t].tiles, styleContreJour(t)];
    for (const cle of Object.keys(avant) as (keyof typeof avant)[]) if (typeof avant[cle] !== "number") expect(apres[cle], `${t} ${cle}`).toEqual(avant[cle]);
  }
});
