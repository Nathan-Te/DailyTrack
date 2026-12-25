// Lot TR2 — **le rendu doux**, socle des thèmes refaits : un pas de la scène (`doux`), chargé à la demande par `main.ts` quand la bascule est ouverte (recette,
// aperçus et essais ; la production garde l'ancien rendu tant que tous les thèmes ne sont pas refaits). Un thème est doux s'il a sa ligne dans `themesDoux.ts` ;
// les autres ne changent pas. **Présentation seule** : rien ne touche à `sim`. Règle et recette : `docs/regles/web/rendu-doux.md`.
import { BufferGeometry, CanvasTexture, Color, DoubleSide, EquirectangularReflectionMapping, Float32BufferAttribute, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, type Group, type Material, type MeshStandardMaterial, type Object3D, type Points, type Texture } from "three";
import type { PaletteName } from "@cdj/sim";
import { Builder, seeded } from "../meshKit";
import type { DECORS as Decors } from "./decor";
import { boiteDouce, nuagesDoux, rebordDoux } from "./douxFormes";
import { activer } from "./douxVoiture";
import { halosNeon, liserer, lune, marquageLumineux } from "./douxNuit";
import { THEMES_C } from "./lumiere";
import { CIEL_3 } from "./lumiere3";
import { routeP } from "./palier1";
import { brancherPas, PAS_DU_JEU, PAS_DU_PALIER } from "./socle";
import { THEMES_DOUX, type LigneDouce } from "./themesDoux";
import type { ModuleDecor, PasScene } from "./types";

/** Au-delà de cet angle, une arête du décor reste vive ; en deçà, les normales sont lissées. */
export const SEUIL_ARETE = 75;
/** La part de la moyenne de toutes les faces voisines : les arêtes vives du décor prennent un léger arrondi à la lumière. */
export const ARRONDI = 0.3;
/** L'intensité des reflets du ciel doux sur la voiture. */
const REFLETS = 0.45;

// --- La bascule : les lignes des tables ----------------------------------------------------------------------------------------

/** « Avant / Après » de `?debug` : vrai, les lignes douces sont en place dans les tables de la scène. */
let actif = false;
export const estActif = (): boolean => actif;
const origines = new Map<PaletteName, { lumiere: (typeof THEMES_C)["canyon"]; ciel3: (typeof CIEL_3)["canyon"] }>();
const palettes = () => Object.keys(THEMES_DOUX) as PaletteName[];
/** La ligne douce d'une palette, si le rendu doux est en place. */
const ligneDe = (p: PaletteName): LigneDouce | undefined => (actif ? THEMES_DOUX[p] : undefined);

/** Pose (ou retire) les lignes douces dans les tables que la scène lit (`THEMES_C`, `CIEL_3`). */
export function poserLignes(oui: boolean): void {
  if (oui === actif) return;
  activer(oui); // lot TR6 : les voitures du rendu doux
  for (const p of palettes()) {
    const l = THEMES_DOUX[p]!;
    if (oui) origines.set(p, { lumiere: THEMES_C[p], ciel3: CIEL_3[p] });
    const o = origines.get(p)!;
    THEMES_C[p] = oui ? l.lumiere : o.lumiere;
    CIEL_3[p] = oui ? l.ciel3 : o.ciel3;
  }
  actif = oui;
}

// --- Les normales adoucies ---------------------------------------------------------------------------------------------------

/**
 * Normales lissées d'une géométrie sans index (celles du `Builder`) : à chaque sommet, la moyenne des faces voisines à moins de `seuil` degrés, plus un peu
 * (`arrondi`) de toutes les voisines. Les faces vues des deux côtés n'ont pas toutes le même sens : une voisine est ramenée du côté de la face. Aucun
 * sommet ni triangle de plus.
 */
export function lisserNormales(g: BufferGeometry, seuil = SEUIL_ARETE, arrondi = ARRONDI): void {
  const pos = g.getAttribute("position");
  if (!pos || g.index || pos.count < 3) return;
  const p = pos.array as ArrayLike<number>;
  const faces = Math.floor(pos.count / 3);
  const n = new Float32Array(faces * 3); // normales des faces, pondérées par l'aire (longueur = 2 × aire)
  const u = new Float32Array(faces * 3); // les mêmes, unitaires
  const voisines = new Map<string, number[]>();
  const cle = (i: number) => `${Math.round(p[i * 3]! * 100)},${Math.round(p[i * 3 + 1]! * 100)},${Math.round(p[i * 3 + 2]! * 100)}`;
  for (let f = 0; f < faces; f++) {
    const a = f * 9;
    const bx = p[a + 3]! - p[a]!, by = p[a + 4]! - p[a + 1]!, bz = p[a + 5]! - p[a + 2]!;
    const cx = p[a + 6]! - p[a]!, cy = p[a + 7]! - p[a + 1]!, cz = p[a + 8]! - p[a + 2]!;
    const x = by * cz - bz * cy, y = bz * cx - bx * cz, z = bx * cy - by * cx;
    const l = Math.hypot(x, y, z) || 1;
    n.set([x, y, z], f * 3);
    u.set([x / l, y / l, z / l], f * 3);
    for (let k = 0; k < 3; k++) {
      const c = cle(f * 3 + k);
      const liste = voisines.get(c);
      if (liste) liste.push(f);
      else voisines.set(c, [f]);
    }
  }
  const limite = Math.cos((seuil * Math.PI) / 180);
  const out = new Float32Array(pos.count * 3);
  for (let f = 0; f < faces; f++) {
    const fx = u[f * 3]!, fy = u[f * 3 + 1]!, fz = u[f * 3 + 2]!;
    for (let k = 0; k < 3; k++) {
      let x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0;
      for (const v of voisines.get(cle(f * 3 + k))!) {
        const dot = fx * u[v * 3]! + fy * u[v * 3 + 1]! + fz * u[v * 3 + 2]!;
        const s = dot < 0 ? -1 : 1;
        const vx = n[v * 3]! * s, vy = n[v * 3 + 1]! * s, vz = n[v * 3 + 2]! * s;
        tx += vx, ty += vy, tz += vz;
        if (Math.abs(dot) >= limite) x += vx, y += vy, z += vz;
      }
      const l = Math.hypot(x, y, z) || 1;
      const t = Math.hypot(tx, ty, tz) || 1;
      let rx = x / l + (arrondi * tx) / t, ry = y / l + (arrondi * ty) / t, rz = z / l + (arrondi * tz) / t;
      const r = Math.hypot(rx, ry, rz) || 1;
      rx /= r, ry /= r, rz /= r;
      out.set([rx, ry, rz], (f * 3 + k) * 3);
    }
  }
  g.setAttribute("normal", new Float32BufferAttribute(out, 3));
}

// --- Les matières en dégradé -------------------------------------------------------------------------------------------------

/** Les parois du décor : un dégradé du pied au haut (et, au Canyon, de larges couches à peine marquées), à la place des strates, lisérés et taches. */
function degrade(m: MeshStandardMaterial, palette: PaletteName, sol: number): void {
  const [pied, haut, couches] = THEMES_DOUX[palette]!.parois;
  const v = (c: readonly [number, number, number]) => `vec3(${c.map((n) => n.toFixed(3)).join(", ")})`;
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vDoux;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDoux = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vDoux;").replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      {
        float h = smoothstep(0.0, 1.0, clamp((vDoux.y - ${sol.toFixed(3)}) / 26.0, 0.0, 1.0));
        float o = sin(vDoux.x * 0.05) * 0.7 + sin(vDoux.z * 0.07) * 0.5;
        float couche = smoothstep(-0.5, 0.5, sin((vDoux.y + o) * 1.4)) - 0.5;
        diffuseColor.rgb *= mix(${v(pied)}, ${v(haut)}, h) * (1.0 + ${couches.toFixed(3)} * couche);
      }`,
    );
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${cle()}|doux|${palette}`;
  m.needsUpdate = true;
}

/** La lave (Volcan) : de larges coulées d'or dans le cramoisi, et des plaques rondes de basalte qui flottent dessus (la tuile se raccorde). */
function lave(ctx: CanvasRenderingContext2D, n: number, or: string, rouge: string): void {
  ctx.fillStyle = rouge;
  ctx.fillRect(0, 0, n, n);
  const rond = (x: number, y: number, r: number, style: (x: number, y: number) => string | CanvasGradient) => {
    for (const dx of [-n, 0, n]) {
      for (const dy of [-n, 0, n]) {
        ctx.fillStyle = style(x + dx, y + dy);
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  for (const [x, y, r] of [[18, 26, 40], [84, 14, 34], [66, 82, 46], [6, 100, 30], [112, 104, 32]] as const) {
    rond(x, y, r, (cx, cy) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, or);
      g.addColorStop(1, "rgba(255,160,26,0)");
      return g;
    });
  }
  for (const [x, y, r] of [[44, 48, 17], [100, 52, 14], [28, 78, 11], [92, 118, 12], [56, 8, 9], [118, 80, 7], [8, 56, 8]] as const) {
    rond(x, y, r + 3, () => "#5a0c10");
    rond(x, y, r, () => "#1c121a");
  }
}

/** Le sol lointain : de larges nappes fondues, sans grain (la tuile se raccorde d'un bord à l'autre). */
function solDoux([a, b]: readonly [string, string], motif?: LigneDouce["motifSol"]): Texture {
  const n = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, n, n);
  const rgb = new Color(b).getStyle().replace("rgb(", "").replace(")", "");
  if (motif === "lave") lave(ctx, n, a, b);
  else if (motif) {
    ctx.fillStyle = b;
    if (motif === "bandes") for (let i = 0; i < 4; i += 2) ctx.fillRect(0, (i * n) / 4, n, n / 4);
    else if (motif === "parcelles") {
      for (const [x, y, w, h] of [[0, 0, 56, 72], [56, 72, 72, 56]] as const) ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "rgba(70,100,40,0.35)";
      for (const [x, y, w, h] of [[0, 70, 128, 3], [55, 0, 3, 128], [0, 0, 128, 3]] as const) ctx.fillRect(x, y, w, h);
    } else for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
  }
  if (!motif)
  for (const [x, y, r] of [[20, 30, 42], [88, 18, 30], [70, 84, 50], [8, 104, 34], [112, 108, 28]] as const) {
    for (const dx of [-n, 0, n]) {
      for (const dy of [-n, 0, n]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, `rgba(${rgb},0.9)`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, n, n);
      }
    }
  }
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Le décor d'un thème doux : le module doux quand les lignes sont en place, l'ancien sinon (« Avant / Après » sans recharger). */
function aiguillage(ancien: ModuleDecor, doux: ModuleDecor, ligne: LigneDouce): ModuleDecor {
  const de = () => (actif ? doux : ancien);
  return {
    get theme() {
      return de().theme;
    },
    construire(c, x, near) {
      if (actif) c.decor.adouci = c.dense.adouci = boiteDouce;
      return de().construire(c, x, near);
    },
    grain: () => de().grain(),
    sol: (p) => (actif && ligne.motifSol !== "propre" ? solDoux(ligne.lumiere.sol, ligne.motifSol) : ancien.sol(p)),
    // La mer du Lagon (lot TR4) : sans ce relais, le thème doux n'avait plus d'eau.
    get eau() {
      return de().eau;
    },
    uvMonde: (g, pas) => de().uvMonde(g, pas),
    get strates() {
      return actif && !ligne.stratesAnciennes ? degrade : ancien.strates;
    },
  };
}

// --- Le pas ajouté à la scène ---------------------------------------------------------------------------------------------------

/** Ce que la voiture reflète : le ciel doux, sa ligne d'horizon claire, le sol et le soleil, peints à plat (le moteur en tire les reflets). */
export function cielReflete(ligne: LigneDouce): Texture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  const [zenith, haut, horizon] = ligne.lumiere.ciel;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [k, v] of [[0, hex(zenith)], [0.3, hex(haut)], [0.48, "#ffffff"], [0.5, hex(horizon)], [0.53, hex(ligne.remblai)], [1, ligne.lumiere.sol[1]]] as const) g.addColorStop(k, v);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // La direction du soleil, comme `directionSoleil` (`composerP1.ts`, non importé : cela scinderait un morceau du premier chargement).
  const [sx, sy, sz] = [56 * (1.2 - ligne.soleil), 30 + 110 * ligne.soleil, -42 * (1.2 - ligne.soleil)];
  const x = (Math.atan2(sz, sx) / (2 * Math.PI) + 0.5) * 256;
  const y = (0.5 - Math.asin(sy / Math.hypot(sx, sy, sz)) / Math.PI) * 128;
  const soleil = ctx.createRadialGradient(x, y, 1, x, y, 14);
  soleil.addColorStop(0, "#fff");
  soleil.addColorStop(0.3, "rgba(255,226,180,0.9)");
  soleil.addColorStop(1, "rgba(255,200,140,0)");
  ctx.fillStyle = soleil;
  ctx.fillRect(x - 14, y - 14, 28, 28);
  const t = new CanvasTexture(c);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Déplace le nuage de fumée des cratères (`bordJeu.ts`, 36 bouffées par cratère) sur les cratères de l'horizon doux. */
function reprendrePanaches(fond: Object3D, crateres: readonly (readonly [number, number, number, number])[]): void {
  const panache = fond.children[1]!.getObjectByProperty("type", "Points") as Points | undefined;
  if (!panache || panache.userData.vie !== "panaches" || !crateres.length) return;
  const graines = panache.geometry.getAttribute("aGr");
  const rnd = seeded("panaches-doux");
  const [pos, gr] = [[] as number[], [] as number[]];
  for (const [x, y, z, r] of crateres)
    for (let i = 0; i < 36; i++) {
      pos.push(x, y, z);
      gr.push(graines ? i / 36 : 0, rnd(), rnd(), r);
    }
  panache.geometry.dispose();
  panache.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3)).setAttribute("aGr", new Float32BufferAttribute(gr, 4));
  fond.add(panache);
}

/** Remplace une couleur exacte des sommets (valeurs linéaires, comme le `Builder` les range). */
function remplacer(col: number[], de: number, vers: number): void {
  const [a, b] = [new Color(de), new Color(vers)];
  for (let i = 0; i < col.length; i += 3) if (Math.abs(col[i]! - a.r) < 1e-4 && Math.abs(col[i + 1]! - a.g) < 1e-4 && Math.abs(col[i + 2]! - a.b) < 1e-4) col.splice(i, 3, b.r, b.g, b.b);
}

/** Lot TR6 : la route du Volcan, d'un gris un peu vert (même clarté) — le ciel mauve et la lave la tiraient vers le prune. */
const ROUTE_VOLCAN: [number, number] = [0x656f69, 0x5e6862];
/** Les couleurs de piste d'une ligne douce. */
const couleurs = (l: LigneDouce) => ({ road: l === THEMES_DOUX.volcan ? ROUTE_VOLCAN : ([...l.route] as [number, number]), wallA: l.rebords[0], wallB: l.rebords[1], fence: [...l.cloture] as [number, number], skirt: l.remblai });
/** La palette d'un thème doux, pour ce que le jeu pose hors de la scène composée (les murs et les loopings couchés, `murs/rendu.ts`). */
export function palette<T extends object>(nom: PaletteName, base: T): T {
  const l = ligneDe(nom);
  return l ? { ...base, ...couleurs(l) } : base;
}

/** La palette de la dernière scène composée (l'ombre de contact douce ne vaut que sur un thème doux). */
let derniere: PaletteName | null = null;
/** Les blancs purs des portiques et des arches brûlaient au soleil : un blanc cassé (valeurs linéaires des sommets). */
const BLANC_DOUX = [0.66, 0.62, 0.55] as const;

export const DOUX: PasScene = {
  id: "doux",
  avant(c, x, _coupes, route) {
    if (!c.aerien) derniere = x.palette;
    const l = ligneDe(x.palette);
    if (!l) return;
    Object.assign(x.pal, couleurs(l), { sunHeight: l.soleil, ...(l.rebordHaut ? { wallHeight: l.rebordHaut } : {}) });
    for (const b of [c.solide, c.route, c.rebords, c.decor]) if (b) b.adouci = boiteDouce;
    const base = route?.style ?? routeP(x.palette);
    return {
      style: {
        ...base,
        rebord: (g, t) => {
          rebordDoux(g, t, t.bande ? l.cloture : l.rebords, !!x.finition, l.regulier);
          if (l.lisere) liserer(c.lumineux, t, l.lisere);
        },
        couleurRoute: (b, pal) => (b.surface === "dirt" ? l.terre[b.index % 2]! : b.surface === "ice" && l.glace ? l.glace[b.index % 2]! : base.couleurRoute(b, pal)),
      },
      options: route?.options ?? {},
    };
  },
  apres(c, x) {
    const l = ligneDe(x.palette);
    if (!l) return;
    for (const [de, vers] of l.remplacer ?? []) for (const b of [c.solide, c.route]) remplacer(b.col, de, vers);
    const col = c.solide.col;
    for (let i = 0; i < col.length; i += 3) if (col[i]! > 0.98 && col[i + 1]! > 0.98 && col[i + 2]! > 0.98) col.splice(i, 3, ...BLANC_DOUX);
    for (const h of c.lumineux.halos) h.size *= 0.6;
    if (l.marquage !== undefined) marquageLumineux(c.route, c.lumineux, x.pal.dash, l.marquage);
  },
  poser({ scene, x, sansDom }) {
    const l = ligneDe(x.palette);
    if (!l) return {};
    // L'horizon et le ciel suivent la caméra dans le même groupe (`composerP1.ts`) : les mesas en prismes laissent la place à des mesas rondes et à des nuages.
    const fond = scene.children.find((o) => o.children.length === 2 && o.children[1]!.type === "Group");
    if (fond) {
      const rnd = seeded(`${x.track.id}:${x.palette}:doux`);
      const g = new Builder();
      const crateres: [number, number, number, number][] = [];
      l.formeHorizon(g, l.horizon, rnd, crateres);
      nuagesDoux(g, l.nuages[0], l.nuages[1], rnd);
      const horizon = new Mesh(g.geometry(), new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
      horizon.renderOrder = -1;
      horizon.name = "horizon-doux";
      horizon.userData.heavy = true;
      fond.children[1]!.visible = false;
      fond.add(horizon);
      // Les panaches des volcans (bord de route vivant) suivent les cratères du nouvel horizon.
      reprendrePanaches(fond, crateres);
      if (l.lune !== undefined && !sansDom) lune(fond.children[0] as Group, l.lune, seeded(`${x.track.id}:${x.palette}:lune`));
    }
    if (l.neons && !sansDom) halosNeon(scene, x.track, l.neons);
    let env: Texture | null = null;
    return {
      habiller(m) {
        const mat = m.material as MeshStandardMaterial;
        const calque = m.userData.calque as string;
        const decor = calque === "decor" || calque === "dense";
        mat.map = null;
        // La route et les portiques : sans arrondi au-delà du seuil (la chaussée reste plane jusqu'à son bord).
        lisserNormales(m.geometry, decor ? SEUIL_ARETE : 50, decor ? ARRONDI : 0);
        mat.flatShading = false;
        mat.needsUpdate = true;
      },
      // La voiture reflète le ciel doux, à tous les paliers.
      environnement: () => (sansDom ? null : { texture: (env ??= cielReflete(l)), intensite: REFLETS }),
      dispose: () => env?.dispose(),
    };
  },
};

// --- Le branchement ----------------------------------------------------------------------------------------------------------------

/** L'ombre de contact : plus serrée au centre et bleutée, jamais noire. */
function ombreDouce(): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 63);
  g.addColorStop(0, "rgba(22,22,58,1)");
  g.addColorStop(0.45, "rgba(26,26,66,0.9)");
  g.addColorStop(0.75, "rgba(36,34,80,0.3)");
  g.addColorStop(1, "rgba(36,34,80,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

let installe = false;
/** Avant la première scène (`DECORS` : le registre du jeu, reçu de `main.ts` pour ne pas scinder ses morceaux) : les lignes douces dans les tables, le décor doux de chaque thème et le pas `doux` à tous les paliers du jeu. */
export function installer(DECORS: typeof Decors): void {
  poserLignes(true);
  if (installe) return;
  installe = true;
  for (const p of palettes()) {
    const ancien = DECORS[p];
    DECORS[p] = async () => {
      const [a, d] = await Promise.all([ancien(), THEMES_DOUX[p]!.decor()]);
      return { DECOR: aiguillage(a.DECOR, d.DECOR, THEMES_DOUX[p]!) };
    };
  }
  brancherPas("doux", DOUX);
  PAS_DU_JEU.doux = () => Promise.resolve();
  for (const palier of ["P1", "P2", "P3"] as const) PAS_DU_PALIER[palier] = [...PAS_DU_PALIER[palier], "doux"];
}

/** Une fois le jeu monté : l'ombre de contact de ta voiture, et, avec `?debug`, le bouton « Avant / Après » qui refait la scène au même point de vue. */
export function apres(ombre: Mesh, reconstruire: () => void, debug: boolean): void {
  const mat = ombre.material as MeshBasicMaterial & Material;
  const origine = mat.map;
  let nette: Texture | null = null;
  const appliquer = () => {
    mat.map = derniere && ligneDe(derniere) ? (nette ??= ombreDouce()) : origine;
  };
  // La voiture change de scène sans passer par ici (Salon, autre jour) : on relit le thème à chaque image où l'ombre est dessinée.
  ombre.onBeforeRender = appliquer;
  appliquer();
  if (!debug) return;
  const b = document.createElement("button");
  b.id = "rendu-doux";
  b.type = "button";
  const nommer = () => (b.textContent = actif ? "Avant / Après : après (doux)" : "Avant / Après : avant");
  nommer();
  b.style.cssText = "position:fixed;left:8px;top:45%;z-index:60;min-height:44px;padding:0 16px;font:600 14px system-ui;color:#fff;background:#1b1e2b;border:2px solid #fff;border-radius:8px;cursor:pointer";
  b.addEventListener("click", () => {
    poserLignes(!actif);
    nommer();
    appliquer();
    reconstruire();
    b.blur(); // Entrée et Espace restent au jeu
  });
  document.body.appendChild(b);
}
