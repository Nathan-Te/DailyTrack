// Lot TR1 — **essai** « rendu doux » : `?rendu=doux` (recette et aperçus seulement, jamais la production), sur le Canyon seulement. Chargé à la demande
// (`main.ts`, un `import()`) ; sans le paramètre, ce module n'est pas chargé et la scène est celle d'avant. **Présentation seule** : rien ne touche à `sim`.
// Il ne modifie aucun module de la scène : il enveloppe le compositeur du palier 1 (`brancherComposeur`) et, **le temps de la construction seulement**,
// lui donne une lumière, une brume, une route et un horizon plus doux (les tables d'origine sont remises en place aussitôt), puis ajoute un pas (normales
// adoucies du décor, plus de grain) et un sol et des parois en dégradés. Voir `docs/regles/web/essai-rendu-doux-lot-tr1.md`.
import { CanvasTexture, Color, EquirectangularReflectionMapping, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Material, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D, type ShaderMaterial, type Texture } from "three";
import type { PaletteName, Track } from "@cdj/sim";
import { PALETTE_DEFS, type TrackScene, type TrackSceneOptions } from "../trackMesh";
import { composerP1, directionSoleil, refleter } from "./composerP1";
import { THEMES_C, type ThemeC } from "./lumiere";
import { ROUTE_SOUS_LUMIERE_CHAUDE } from "./palier1";
import { brancherComposeur } from "./socle";
import type { ModuleDecor, PasScene } from "./types";

// --- Les réglages de l'essai ---------------------------------------------------------------------------------------------------

/** La lumière du Canyon adoucie : soleil chaud, ciel bleu, ombres bleutées (le ciel remplit), brume pêche qui détache les plans. */
export const CANYON_DOUX: ThemeC = {
  ciel: [0x3b7fd0, 0x8cc0ee, 0xf7d9b8],
  brume: [0xecc2a8, 55, 360],
  soleil: [0xffc188, 2.6],
  hemi: [0xb3c2ff, 0xc47a55, 0.95],
  ambiante: 0.14,
  exposition: 1.0,
  ombre: [0.8, 4],
  ao: 0.38,
  sol: ["#d8975f", "#c6804d"],
  silhouettes: 0.55,
};
/** La route sombre et lisse (le marquage garde sa couleur : il en ressort). */
export const ROUTE_DOUCE: [number, number] = [0x60788a, 0x5b7284];
/** Le soleil un peu plus haut (ombres plus courtes et nettes à lire) et un horizon plus clair. */
const PALETTE_DOUCE = { sunHeight: 0.34, mountain: 0xb0543f, mountainTop: 0xe2946a };
/** Au-delà de cet angle, une arête reste vive ; en deçà, les normales sont lissées. */
export const SEUIL_ARETE = 75;
/** La part de la moyenne de toutes les faces voisines, au-delà du seuil : les arêtes vives prennent un léger arrondi à la lumière. */
export const ARRONDI = 0.3;
/** L'intensité des reflets du ciel doux sur la voiture. */
const REFLETS = 0.45;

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

/** Les parois du décor : un dégradé du pied (frais) au haut (chaud) et de larges couches à peine marquées, à la place des strates, lisérés et taches. */
function degrade(m: MeshStandardMaterial, _palette: PaletteName, sol: number): void {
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
        float couche = smoothstep(-0.5, 0.5, sin((vDoux.y + o) * 1.9)) - 0.5;
        diffuseColor.rgb *= mix(vec3(0.76, 0.66, 0.74), vec3(1.14, 1.08, 0.99), h) * (1.0 + 0.07 * couche);
      }`,
    );
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${cle()}|doux`;
  m.needsUpdate = true;
}

/** Le sol lointain : de larges nappes fondues, sans grain (la tuile se raccorde d'un bord à l'autre). */
function solDoux(): Texture {
  const n = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const [a, b] = CANYON_DOUX.sol;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, n, n);
  const rgb = new Color(b).getStyle().replace("rgb(", "").replace(")", "");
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

const decorDoux = (m: ModuleDecor, sansDom: boolean): ModuleDecor => ({ ...m, strates: degrade, ...(sansDom ? {} : { sol: solDoux }) });

// --- Le pas ajouté à la scène ---------------------------------------------------------------------------------------------------

/** Après les autres pas : le décor aux arêtes adoucies, sans grain ni facettes ; la route et le métal sans bruit ; des nuages blancs. */
export const DOUX: PasScene = {
  id: "doux",
  poser({ scene }) {
    scene.traverse((o) => {
      const u = o.userData.vie === "nuages" ? ((o as Mesh).material as ShaderMaterial).uniforms : null;
      u?.uClair?.value.set(0xffffff);
      u?.uSombre?.value.set(0xc9d2ee);
    });
    return {
      habiller(m: Mesh) {
        const mat = m.material as MeshStandardMaterial;
        const calque = m.userData.calque as string;
        if (etape >= 2) mat.map = null;
        if (etape >= 3 && (calque === "decor" || calque === "dense")) {
          lisserNormales(m.geometry);
          mat.flatShading = false;
        }
        mat.needsUpdate = true;
      },
    };
  },
};

/** Ce que la voiture reflète : le ciel doux, sa ligne d'horizon claire, le sol et le soleil, peints à plat (le moteur en tire les reflets). */
function cielReflete(): Texture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  const [zenith, haut, horizon] = CANYON_DOUX.ciel;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [k, v] of [[0, hex(zenith)], [0.3, hex(haut)], [0.48, "#ffffff"], [0.5, hex(horizon)], [0.53, hex(0x8a4a38)], [1, CANYON_DOUX.sol[1]]] as const) g.addColorStop(k, v);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const s = directionSoleil(PALETTE_DOUCE.sunHeight).normalize();
  const x = (Math.atan2(s.z, s.x) / (2 * Math.PI) + 0.5) * 256;
  const y = (0.5 - Math.asin(s.y) / Math.PI) * 128;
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

// --- L'essai : le compositeur enveloppé ---------------------------------------------------------------------------------------

/** « Avant / Après » : vrai, le rendu doux ; faux, la scène d'aujourd'hui, par le même chemin qu'en production. */
let doux = true;
/** La palette de la dernière scène composée (l'ombre de contact douce ne vaut que sur le Canyon). */
let derniere: PaletteName | null = null;
let debug = false;
/** `?etape=1…4` : l'essai jusqu'à cette étape — 1 la lumière, 2 les matières, 3 les formes, 4 la voiture (défaut : tout). */
let etape = 4;
export const choisirEtape = (n: number): void => {
  etape = n >= 1 && n <= 4 ? Math.floor(n) : 4;
};
export const actif = (): boolean => doux;
export const basculer = (oui = !doux): void => {
  doux = oui;
};

/** La scène d'un circuit : le Canyon en rendu doux ; tout autre thème, la vue aérienne (miniatures) et « Avant » : la scène d'aujourd'hui, inchangée. */
export function composerDoux(track: Track, palette: PaletteName, options: TrackSceneOptions = {}): TrackScene {
  if (!options.aerial) derniere = palette;
  if (!doux || palette !== "canyon" || options.aerial) return composerP1(track, palette, options);
  const theme = THEMES_C.canyon;
  const base = PALETTE_DEFS.canyon;
  const route = ROUTE_SOUS_LUMIERE_CHAUDE.canyon;
  const sansDom = !!options.headless;
  const adapter = (m: ModuleDecor) => (etape >= 2 ? decorDoux(m, sansDom) : m);
  let scene: TrackScene;
  try {
    THEMES_C.canyon = CANYON_DOUX;
    PALETTE_DEFS.canyon = { ...base, ...PALETTE_DOUCE };
    if (etape >= 2) ROUTE_SOUS_LUMIERE_CHAUDE.canyon = ROUTE_DOUCE;
    scene = composerP1(track, palette, { ...options, pas: [...(options.pas ?? []), DOUX], ...(options.decor ? { decor: adapter(options.decor) } : {}) });
  } finally {
    THEMES_C.canyon = theme;
    PALETTE_DEFS.canyon = base;
    if (route) ROUTE_SOUS_LUMIERE_CHAUDE.canyon = route;
    else delete ROUTE_SOUS_LUMIERE_CHAUDE.canyon;
  }
  let env: Texture | null = null;
  return {
    ...scene,
    poserDecor: (m) => scene.poserDecor?.(adapter(m)),
    // La voiture reflète le ciel doux, à tous les paliers (le métal des portiques garde la carte du palier 2).
    reflets(renderer, objet: Object3D) {
      scene.reflets?.(renderer, objet);
      if (etape < 4) return;
      env ??= cielReflete();
      refleter(objet, env, REFLETS);
    },
    dispose() {
      env?.dispose();
      scene.dispose?.();
    },
  };
}

/** Branche l'essai, avant la première scène ; rend ce qu'il reste à brancher une fois le jeu monté (`apres`). Sans `?voiture=`, l'essai roule en GT (la voiture des illustrations) : posé dans les paramètres lus ensuite par le jeu. */
export function avant(params: URLSearchParams = new URLSearchParams()): typeof apres {
  debug = params.has("debug");
  if (!params.has("voiture")) params.set("voiture", "gt");
  choisirEtape(Number(params.get("etape") ?? 4));
  for (const palier of ["P1", "P2", "P3"] as const) brancherComposeur(palier, composerDoux);
  return apres;
}

// --- Ce qui ne tient pas à la scène : l'ombre de contact et le bouton ----------------------------------------------------------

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

/** Une fois le jeu monté : l'ombre de contact de ta voiture, et, avec `?debug`, le bouton « Avant / Après » qui reconstruit la scène au même point de vue. */
export function apres(ombre: Mesh, reconstruire: () => void): void {
  const mat = ombre.material as MeshBasicMaterial & Material;
  const origine = mat.map;
  const nette = ombreDouce();
  const appliquer = () => {
    mat.map = doux && derniere === "canyon" ? nette : origine;
  };
  appliquer();
  if (!debug) return;
  const b = document.createElement("button");
  b.id = "rendu-doux";
  b.type = "button";
  const nommer = () => (b.textContent = doux ? "Avant / Après : après (doux)" : "Avant / Après : avant");
  nommer();
  b.style.cssText = "position:fixed;left:8px;top:45%;z-index:60;min-height:44px;padding:0 16px;font:600 14px system-ui;color:#fff;background:#1b1e2b;border:2px solid #fff;border-radius:8px;cursor:pointer";
  b.addEventListener("click", () => {
    basculer();
    nommer();
    appliquer();
    reconstruire();
    b.blur(); // Entrée et Espace restent au jeu
  });
  document.body.appendChild(b);
}
