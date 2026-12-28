import { AURORE, COULEURS_CORPS, LOOK_DEFAUT, type Look } from "@cdj/jump-sim/src/look";

// Lot JCG7 — **le dessin du look de Jumpy** (maquette `docs/jump/maquettes/look.html`, `look.src.html` : `YEUX`, `CHAPEAUX`, `dessinPerso`). Une seule description des formes (rectangles, cercles,
// ellipses, chemins, polygones, dans le repère de la maquette : corps de x 3 à 37, y 6 à 37, pieds jusqu'à y 41, chapeaux au-dessus jusqu'à y −16), **rendue deux fois** : en SVG pour les écrans (Look,
// vignettes, menu, déblocage) et sur une toile 2D pour la texture posée sur le personnage en course (`course-lookJeu.ts`). **Affichage seul** : rien ici ne touche à la simulation. Les couleurs sont celles
// des objets (contenu du jeu, comme les couleurs des dangers), pas celles de l'interface.

export const ENCRE = "#2a1e16";
const NOIR = "#14121c";
const BLANC = "#ffffff";

/** Une forme de la maquette. `f` : remplissage (`none` : aucun) ; `s`, `sw` : trait ; `rond` : bouts de trait arrondis. */
export type Forme =
  | { k: "r"; x: number; y: number; w: number; h: number; rx?: number; f: string; s?: string; sw?: number }
  | { k: "c"; x: number; y: number; r: number; f: string; s?: string; sw?: number }
  | { k: "e"; x: number; y: number; rx: number; ry: number; f: string; s?: string; sw?: number }
  | { k: "p"; d: string; f: string; s?: string; sw?: number; rond?: boolean }
  | { k: "g"; pts: string; f: string; s?: string; sw?: number };

const R = (x: number, y: number, w: number, h: number, f: string, o: { rx?: number; s?: string; sw?: number } = {}): Forme => ({ k: "r", x, y, w, h, f, ...o });
const C = (x: number, y: number, r: number, f: string, o: { s?: string; sw?: number } = {}): Forme => ({ k: "c", x, y, r, f, ...o });
const E = (x: number, y: number, rx: number, ry: number, f: string, o: { s?: string; sw?: number } = {}): Forme => ({ k: "e", x, y, rx, ry, f, ...o });
/** Un chemin cerné d'encre (le trait des chapeaux). */
const P = (d: string, f: string, o: { s?: string; sw?: number; rond?: boolean } = {}): Forme => ({ k: "p", d, f, s: ENCRE, sw: 1.2, ...o });
/** Un trait seul (sans remplissage). */
const L = (d: string, s: string, sw: number): Forme => ({ k: "p", d, f: "none", s, sw, rond: true });

function etoile5(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`);
  }
  return pts.join(" ");
}

// ——— Le personnage du jeu dans le repère de la maquette ———
// `creerPersonnage` (`@cdj/visuels`) au repos (`restLook` : il regarde à droite), converti : le corps de la boîte (largeur `PW`, hauteur `PH` en tuiles) va de x 3 à 37 et de y 6 (haut) à 41 (pieds).
// **Ses mesures sont recopiées ici** (boîte `PLAYER_WIDTH` / `PLAYER_HEIGHT`, `STEP`, `restLook`, les yeux de `creerPersonnage`, `PIEDS_ASSOMBRIS`) : ce morceau à la demande n'importe aucun module du
// premier chargement (l'outil de construction découperait le morceau principal). `test/apparence.test.ts` pose le vrai personnage au repos et compare chaque rectangle : une mesure changée là-bas fait échouer le test.
export const PERSO_REPOS = {
  largeur: 0.75,
  hauteur: 0.75,
  jambe: 0.08,
  pied: { l: 0.2, h: 0.09, x: 0.19 },
  regard: { x: 1, y: 0 },
  yeux: { y: 0.62, ecart: 0.16, l: 0.2, h: 0.26, decalage: 0.07 },
  pupille: { l: 0.09, h: 0.14, decalage: 0.045, monte: 0.055 },
  piedsAssombris: 0.45,
} as const;
const PW = PERSO_REPOS.largeur;
const PH = PERSO_REPOS.hauteur;
const UX = 34 / PW;
const UY = 35 / PH;
/** La couleur des pieds d'un corps (la formule de `@cdj/visuels`, au bit près). */
export function piedsDuPerso(c: number): number {
  const m = (s: number) => Math.round(((c >> s) & 255) + (0 - ((c >> s) & 255)) * PERSO_REPOS.piedsAssombris) << s;
  return m(16) | m(8) | m(0);
}
/** Un rectangle du personnage : centre (`cx` depuis le milieu, `cy` depuis le bas, en tuiles), taille en tuiles. */
const RJ = (cx: number, cy: number, w: number, h: number, f: string): Forme => R(20 + (cx - w / 2) * UX, 41 - (cy + h / 2) * UY, w * UX, h * UY, f);
const { yeux: Y, pupille: P_, regard: G } = PERSO_REPOS;
const YEUX_DU_JEU: Forme[] = [
  ...[-Y.ecart, Y.ecart].map((dx) => RJ(dx + G.x * Y.decalage, PH * Y.y, Y.l, Y.h, BLANC)),
  ...[-Y.ecart, Y.ecart].map((dx) => RJ(dx + G.x * Y.decalage + G.x * P_.decalage, PH * Y.y + G.y * P_.monte, P_.l, P_.h, "#101820")),
];
/** Le corps et les pieds du personnage au repos (le corps commence au-dessus des jambes ; corps + pieds remplissent la boîte). */
export function corpsDuPerso(corps: string, pieds: string): Forme[] {
  const { jambe, pied } = PERSO_REPOS;
  return [RJ(0, (jambe + PH) / 2, PW, PH - jambe, corps), RJ(-pied.x, pied.h / 2, pied.l, pied.h, pieds), RJ(pied.x, pied.h / 2, pied.l, pied.h, pieds)];
}

/** Les yeux (les « classiques » sont ceux du personnage du jeu, au repos). */
export const YEUX: Record<string, Forme[]> = {
  classiques: YEUX_DU_JEU,
  ronds: [C(14.5, 18, 5.4, BLANC), C(26.5, 18, 5.4, BLANC), C(15.8, 18.6, 2.5, NOIR), C(27.8, 18.6, 2.5, NOIR)],
  contents: [L("M9.5 21 Q14 12.5 18.5 21", NOIR, 2.8), L("M22.5 21 Q27 12.5 31.5 21", NOIR, 2.8)],
  lunettes: [R(7, 13, 26, 9, NOIR, { rx: 2 }), R(9, 15, 7, 1.8, "#ffffff99"), R(22, 15, 7, 1.8, "#ffffff99"), R(5, 15, 3, 2.5, NOIR), R(32, 15, 3, 2.5, NOIR)],
  cyclope: [R(12, 10, 16, 16, BLANC, { rx: 3 }), R(17, 13, 7, 10, NOIR, { rx: 1 }), R(18.5, 14.5, 2, 2.5, BLANC)],
  etoilesY: [
    { k: "g", pts: etoile5(14.5, 18, 7.4), f: BLANC, s: NOIR, sw: 1.4 },
    { k: "g", pts: etoile5(26.5, 18, 7.4), f: BLANC, s: NOIR, sw: 1.4 },
  ],
  // Lot JCG9 (144 étoiles) : des yeux de nuit profonde, un tourbillon et trois étoiles dans chacun.
  galaxie: [
    E(14.5, 18, 6.2, 7.4, "#2b1f5c", { s: NOIR, sw: 1.4 }),
    E(26.5, 18, 6.2, 7.4, "#2b1f5c", { s: NOIR, sw: 1.4 }),
    L("M11.5 20.5 Q14.5 14 17.5 18", "#8f7bff", 1.4),
    L("M23.5 20.5 Q26.5 14 29.5 18", "#8f7bff", 1.4),
    { k: "g", pts: etoile5(13.6, 16.4, 2.1), f: "#ffe98a" },
    { k: "g", pts: etoile5(26.6, 16.4, 2.1), f: "#ffe98a" },
    C(16.4, 21, 0.9, BLANC),
    C(24.6, 21, 0.9, BLANC),
    C(14.6, 14.2, 0.7, "#8ff1ff"),
    C(28, 21.4, 0.7, "#8ff1ff"),
  ],
};

/** Les chapeaux, posés sur le haut du corps (y = 6). */
export const CHAPEAUX: Record<string, Forme[]> = {
  aucun: [],
  casquette: [P("M5 6 Q6 -4 20 -4 Q34 -4 35 6 Z", "#3f8cff"), P("M21 3 H39 Q40 7 36 7 H21 Z", "#2459b8"), C(20, -4.2, 1.7, "#2459b8", { s: ENCRE, sw: 1 })],
  bonnet: [P("M4 6 Q4 -5 20 -5 Q36 -5 36 6 Z", "#c77dff"), R(3, 3, 34, 4.5, "#8f4fd6", { rx: 1.2, s: ENCRE, sw: 1.2 }), C(20, -5.6, 3.4, "#f6efff", { s: ENCRE, sw: 1.2 })],
  haut: [R(10, -6, 20, 11, "#1b1626", { rx: 1, s: "#8d86a8", sw: 1 }), R(10, 0.8, 20, 3.2, "#c77dff"), R(4.5, 4, 31, 3.4, "#1b1626", { rx: 1.4, s: "#8d86a8", sw: 1 })],
  fete: [P("M13 6 L27 6 L20 -6 Z", "#ff8ec8"), L("M16.5 1.2 L23.5 1.2 M18.3 -2.4 L21.7 -2.4", BLANC, 1.6), C(20, -6.6, 2.3, "#3fe0ff", { s: ENCRE, sw: 1 })],
  chat: [P("M5 6 L6 -5 L16 5 Z", "#3a3350"), P("M27 5 L34 -5 L35 6 Z", "#3a3350"), { k: "p", d: "M7.6 3.6 L8 -1.4 L12 3.6 Z", f: "#ff8ec8" }, { k: "p", d: "M28.6 3.6 L32 -1.4 L32.4 3.6 Z", f: "#ff8ec8" }],
  pousse: [L("M20 6 Q20.5 1 20 -2", "#2f8a44", 2.4), P("M20 -1 Q10 -7 11.5 -1.5 Q15 1.5 20 -1 Z", "#4fc36a"), P("M20.2 -2.4 Q30 -9 29 -3.4 Q25 -0.2 20.2 -2.4 Z", "#7be38f")],
  antenne: [L("M20 6 L20 -2.5", "#8d86a8", 2), E(20, 5.6, 3.6, 1.4, "#8d86a8", { s: ENCRE, sw: 1 }), C(20, -5, 3.3, "#3fe0ff", { s: ENCRE, sw: 1.2 }), C(19, -6, 1, BLANC)],
  aureole: [E(20, -5, 11, 3.2, "none", { s: ENCRE, sw: 4.4 }), E(20, -5, 11, 3.2, "none", { s: "#ffe98a", sw: 2.2 })],
  // Lot JCG9 : un croissant de lune posé sur le front (48 étoiles), un diadème d'or et d'étoile (120), le turban du Désert (monde 6).
  croissant: [P("M26 6 Q14 5 14 -3 Q14 -10 26 -9.5 Q19 -6 19.4 -1.6 Q19.8 3 26 6 Z", "#ffe98a"), { k: "g", pts: etoile5(27.5, -6.5, 3), f: "#fff6c8", s: ENCRE, sw: 1 }],
  diademe: [R(6, 3, 28, 3.2, "#e5a812", { rx: 1.2, s: ENCRE, sw: 1.1 }), P("M13 3.2 L16 -2 L20 -9 L24 -2 L27 3.2 Z", "#f7cc52"), { k: "g", pts: etoile5(20, -3.2, 3.4), f: "#fff6c8", s: ENCRE, sw: 1 }, C(11, 4.6, 1, "#3fe0ff"), C(29, 4.6, 1, "#ff8ec8")],
  turban: [P("M4.5 6 Q3 -6 20 -8 Q37 -6 35.5 6 Z", "#e8d6a8"), L("M5 3 Q20 -1 35 3", "#b58f4f", 1.6), L("M8 -1.5 Q20 -6 32 -1.5", "#b58f4f", 1.5), P("M17 3 Q20 0 23 3 Q20 6 17 3 Z", "#2fa7a0"), C(20, 3, 1.1, "#fff6c8")],
  couronne: [P("M7 6 L9 -4.5 L15 0.5 L20 -6.5 L25 0.5 L31 -4.5 L33 6 Z", "#e5a812"), R(7, 3.4, 26, 3, "#f7cc52", { s: ENCRE, sw: 1 }), C(20, 4.9, 1.1, "#c77dff"), C(14, 4.9, 1, "#3fe0ff"), C(26, 4.9, 1, "#ff8ec8")],
};

/** `0xRRGGBB` → `#rrggbb`. */
export const hex = (n: number): string => `#${n.toString(16).padStart(6, "0")}`;
/** La couleur assombrie (les pieds), comme la maquette (`ombre`). */
export function ombre(c: string, k = 0.7): string {
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
}
/** Les quatre teintes de l'Aurore, en `#rrggbb`. */
export const TEINTES_AURORE: readonly string[] = AURORE.map(hex);
/** La couleur du corps d'un look (`aurore` : la teinte de l'instant `t`, en secondes, sur un cycle de 4,8 s, fondue d'une teinte à l'autre). */
export function couleurCorps(look: Look, t = 0): string {
  const c = COULEURS_CORPS[look.corps] ?? COULEURS_CORPS[LOOK_DEFAUT.corps]!;
  if (c !== "aurore") return hex(c);
  const u = (((t / 4.8) % 1) + 1) % 1;
  const i = Math.floor(u * 4);
  const f = u * 4 - i;
  const a = AURORE[i % 4]!;
  const b = AURORE[(i + 1) % 4]!;
  const m = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * f) << s;
  return hex(m(16) | m(8) | m(0));
}
/** La couleur du corps sans animation (`aurore` : sa première teinte) — pour les effets. */
export const couleurFixe = (look: Look): string => couleurCorps(look, 0);
export const estAurore = (look: Look): boolean => COULEURS_CORPS[look.corps] === "aurore";

// ——— SVG ———
const NS = "http://www.w3.org/2000/svg";
function noeud(tag: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
function versSvg(f: Forme): SVGElement {
  const trait: Record<string, string | number> = f.s ? { stroke: f.s, "stroke-width": f.sw ?? 1, "stroke-linejoin": "round" } : {};
  switch (f.k) {
    case "r":
      return noeud("rect", { x: f.x, y: f.y, width: f.w, height: f.h, fill: f.f, ...(f.rx ? { rx: f.rx } : {}), ...trait });
    case "c":
      return noeud("circle", { cx: f.x, cy: f.y, r: f.r, fill: f.f, ...trait });
    case "e":
      return noeud("ellipse", { cx: f.x, cy: f.y, rx: f.rx, ry: f.ry, fill: f.f, ...trait });
    case "p":
      return noeud("path", { d: f.d, fill: f.f, ...trait, ...(f.rond ? { "stroke-linecap": "round" } : {}) });
    case "g":
      return noeud("polygon", { points: f.pts, fill: f.f, ...trait });
  }
}
/** Une couleur qui tourne sur les teintes de l'Aurore (SMIL, comme la maquette). */
function animer(e: SVGElement, teintes: readonly string[]): void {
  e.append(noeud("animate", { attributeName: "fill", values: [...teintes, teintes[0]!].join(";"), dur: "4.8s", repeatCount: "indefinite" }));
}

export interface OptionsSvg {
  classe?: string;
}

/** Jumpy et son look, en SVG (repère de la maquette, `viewBox -4 -16 48 60`) : **le personnage du jeu** (corps, pieds et yeux de `creerPersonnage` au repos, sans contour), les yeux et le chapeau du look. */
export function jumpySvg(look: Look, o: OptionsSvg = {}): SVGSVGElement {
  const aurore = estAurore(look);
  const corpsC = couleurFixe(look);
  const pied = (c: string): string => hex(piedsDuPerso(Number.parseInt(c.slice(1), 16)));
  const g = noeud("g", { class: "look-jumpy__corps" });
  const [corps, ...pieds] = corpsDuPerso(corpsC, pied(corpsC)).map(versSvg) as [SVGElement, ...SVGElement[]];
  // Lot DA4 : avec la 2D en volume (`data-volume`), les vignettes ont le même trait sombre que le personnage (corps et pieds ; les yeux et le chapeau du look se posent comme avant).
  if (document.documentElement.dataset.volume !== undefined) for (const e of [corps, ...pieds]) for (const [k, v] of [["stroke", "#10141f"], ["stroke-width", "2.4"]] as const) e.setAttribute(k, v);
  if (aurore) {
    animer(corps, TEINTES_AURORE);
    for (const p of pieds) animer(p, TEINTES_AURORE.map(pied));
  }
  const yeux = noeud("g", { class: "look-jumpy__yeux" });
  for (const f of YEUX[look.yeux] ?? YEUX.classiques!) yeux.append(versSvg(f));
  const chapeau = noeud("g", { class: "look-jumpy__chapeau" });
  for (const f of CHAPEAUX[look.chapeau] ?? []) chapeau.append(versSvg(f));
  g.append(corps, ...pieds, yeux, chapeau);
  const s = noeud("svg", { viewBox: "-4 -16 48 60", "aria-hidden": "true", focusable: "false", class: `look-jumpy${o.classe ? ` ${o.classe}` : ""}` }) as SVGSVGElement;
  s.append(g);
  return s;
}

/** Des yeux seuls (l'icône de l'onglet « Yeux »). */
export function yeuxSvg(id: string): SVGSVGElement {
  const s = noeud("svg", { viewBox: "4 8 32 20", "aria-hidden": "true", focusable: "false" }) as SVGSVGElement;
  for (const f of YEUX[id] ?? YEUX.classiques!) s.append(versSvg(f));
  return s;
}

// ——— Toile 2D ———
function chemin(f: Forme): Path2D {
  const p = new Path2D();
  switch (f.k) {
    case "r":
      if (f.rx && "roundRect" in p) p.roundRect(f.x, f.y, f.w, f.h, f.rx);
      else p.rect(f.x, f.y, f.w, f.h);
      return p;
    case "c":
      p.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      return p;
    case "e":
      p.ellipse(f.x, f.y, f.rx, f.ry, 0, 0, Math.PI * 2);
      return p;
    case "p":
      return new Path2D(f.d);
    case "g":
      return new Path2D(`M${f.pts.trim().split(/\s+/).join(" L")} Z`);
  }
}
/** Dessine des formes (repère de la maquette) sur une toile déjà placée (`translate`, `scale`). */
export function dessinerFormes(c: CanvasRenderingContext2D, formes: readonly Forme[]): void {
  for (const f of formes) {
    const p = chemin(f);
    if (f.f !== "none") {
      c.fillStyle = f.f;
      c.fill(p);
    }
    if (f.s) {
      c.strokeStyle = f.s;
      c.lineWidth = f.sw ?? 1;
      c.lineJoin = "round";
      c.lineCap = f.k === "p" && f.rond ? "round" : "butt";
      c.stroke(p);
    }
  }
}
/** Ce que le personnage en course porte par-dessus son corps : les yeux s'ils ne sont pas les classiques (ceux du jeu restent), et le chapeau. */
export function formesPortees(look: Look): Forme[] {
  return [...(look.yeux === LOOK_DEFAUT.yeux ? [] : (YEUX[look.yeux] ?? [])), ...(CHAPEAUX[look.chapeau] ?? [])];
}
