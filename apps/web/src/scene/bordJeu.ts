// Lot TCG2 — **le bord de route vivant** : le pas « bord » des paliers 2 et 3, chargé à la demande (`PAS_DU_JEU.bord`, un `import()`), branché sur la scène du
// palier 1 par ses crochets (comme la vie du lot 46). Ce qui réagit au passage de la voiture :
//   - des **panneaux à chevrons** sur le rebord extérieur des virages serrés : ils s'allument quand la voiture approche et clignotent dans le sens du virage ;
//   - des **bandes lumineuses** sur le chapeau des rebords des turbos et des super turbos, qui filent dans le sens de la course ;
//   - des **gradins de spectateurs** avec leurs drapeaux, au bord des sauts et à l'arrivée : ils s'agitent quand la voiture passe ;
//   - des **canons à confettis** (des étincelles la nuit) au bord des sauts : ils tirent quand la voiture décolle.
// Règles : **présentation seule** — la voiture est lue (position, au sol ou non : `voiture`), jamais écrite ; aucune collision ; **rien n'est créé à chaque image**
// (trois maillages faits une fois, tout s'anime par la carte graphique : uniformes) ; un appel de rendu par famille (signaux, foule, canons) ; les règles de pose du
// lot 37 (`placed` : test `test/decorPose.test.ts`) ; **sa propre suite de nombres** (`…:bord`) : le décor ne bouge pas. Règle : `docs/regles/web/sensations-de-course-lot-tcg1.md`.
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, Points, ShaderMaterial, Vector4, type Material } from "three";
import { CELL, SHOULDER_EDGE, WALL_HEIGHT, blockHalfWidth, curveSize, isCurve, turnsLeft, type Block } from "@cdj/sim";
import { Builder, seeded, type V3 } from "../meshKit";
import { CHAPEAU, placed, type PoseKind } from "../decorPose";
import { hasCap, onRim } from "../trackMesh";
import { brancherPas } from "./socle";
import { boite, pt, repereBloc, type Repere } from "./outils";
import { MARQUE } from "./pieces";
import { METAL } from "./piste";
import type { Calques, Contexte, EtatBord, PasScene } from "./types";

/** Ce que `elements` construit pour `poser` : les pièces de chaque famille et leurs attributs (un nombre par sommet, alignés sur les sommets du constructeur). */
interface Bord {
  signaux: Builder;
  sig: number[];
  foule: Builder;
  ag: number[];
  ond: number[];
  /** Les canons : bouche, vers l'extérieur (unitaire, x z), avant (unitaire, x z). */
  canons: [V3, number, number, number, number][];
  /** Les points de décollage (bord du tremplin, ou fin du bloc avant un vide) près desquels un canon est posé. */
  sauts: V3[];
  n: { chevrons: number; bandes: number; spectateurs: number; gradins: number; canons: number };
}

/** Les maillots des spectateurs : vifs, **jamais l'orange** (lot 43 : il est à la voiture). */
const MAILLOTS = [0xc01818, 0x2e7dff, MARQUE.moutarde, 0xf4f4f4, 0x21a35a, 0xc084fc, 0x1f5fbf];
const PEAUX = [0xf1c27d, 0xc68642, 0x8d5524, 0xe0ac69];
const JAUNE = 0xffd23f;
/** Les canons tirent quand la voiture décolle à moins de tant de mètres (dans le plan) du bord du saut. */
export const PORTEE_TIR = 18;

/** Complète un attribut (`k` nombres par sommet) jusqu'au nombre de sommets du constructeur. */
function remplir(a: number[], g: Builder, k: number, ...v: number[]) {
  while (a.length < (g.pos.length / 3) * k) a.push(...v);
}

/** Les points de décollage d'un circuit : le bord d'un tremplin (12 m) et la fin d'un bloc suivi d'un vide ; deux points à moins de 20 m n'en font qu'un. */
export function sautsDe(blocks: readonly Block[]): { b: Block; q: number }[] {
  const out: { b: Block; q: number }[] = [];
  blocks.forEach((b, i) => {
    const q = b.kind === "jump" ? 12 : blocks[i + 1]?.kind === "gap" && b.kind !== "gap" ? CELL - 1.5 : -1;
    if (q >= 0 && !out.some((o) => o.b.index >= b.index - 1 && Math.abs(o.b.index * CELL + o.q - b.index * CELL - q) < 20)) out.push({ b, q });
  });
  return out;
}

/** La voiture décolle (au sol à l'image d'avant, en l'air maintenant) : le point de décollage tout proche, ou `null`. Pur (testé). */
export function decollage(sauts: readonly V3[], x: number, y: number, z: number): V3 | null {
  let best: V3 | null = null;
  let d = PORTEE_TIR;
  for (const s of sauts) {
    const e = Math.hypot(s[0] - x, s[2] - z);
    if (e < d && Math.abs(s[1] - y) < 8) [best, d] = [s, e];
  }
  return best;
}

/** Un bloc où l'on pose quelque chose sur le côté jusqu'au sol : ni bas-côté (on y roule), ni cuve, ni départ ou porte (leurs portiques). */
const cotePropre = (b: Block) => !b.shoulder && !b.cuve && b.mark !== "start" && b.mark !== "checkpoint";

/** Un gradin de spectateurs (socle plein jusqu'au sol lointain, deux marches, deux mâts et leurs drapeaux), côté `s`, de l'avance `a0` à `a1` du bloc droit `b`. */
function gradin(d: Bord, x: Contexte, b: Block, s: number, a0: number, a1: number, rnd: () => number) {
  const q = (a0 + a1) / 2;
  const r = repereBloc(b, q);
  const g0 = blockHalfWidth(b, q) + CHAPEAU + 1.1;
  const [gi, ge] = [s * g0, s * (g0 + 2.6)];
  const [lo, hi] = gi < ge ? [gi, ge] : [ge, gi];
  const mid = (gi + ge) / 2;
  const L = (a1 - a0) / 2;
  const f = d.foule;
  placed(x.log, { kind: "spectateurs", part: "pied", appui: "sol", group: x.log?.group() ?? 0, block: b.index, style: x.palette }, [f], () => {
    boite(f, r, lo, hi, x.floorY - r.o[1], 0.3, -L, L, MARQUE.coque, MARQUE.asphalte);
    boite(f, r, s > 0 ? mid : lo, s > 0 ? hi : mid, 0.3, 0.75, -L, L, MARQUE.creme, MARQUE.coque);
    remplir(d.ag, f, 4, 0, 0, 0, 0);
    remplir(d.ond, f, 3, 0, 0, 0);
    // Deux rangs de spectateurs ; chacun sautille à son rythme, d'autant plus fort que la voiture est près (`rang` : la densité les retire un à un).
    for (const [gg, h] of [[(gi + mid) / 2, 0.3], [(mid + ge) / 2, 0.75]] as const) {
      for (let a = -L + 0.5; a < L - 0.3; a += 0.75) {
        const e = 0.85;
        boite(f, r, gg - 0.14 * e, gg + 0.14 * e, h, h + 1.2 * e, a - 0.2 * e, a + 0.2 * e, MAILLOTS[Math.floor(rnd() * MAILLOTS.length)]!);
        boite(f, r, gg - 0.12 * e, gg + 0.12 * e, h + 1.22 * e, h + 1.5 * e, a - 0.12 * e, a + 0.12 * e, PEAUX[Math.floor(rnd() * PEAUX.length)]!);
        remplir(d.ag, f, 4, 1, rnd() * 6.28, 1.5 + rnd() * 1.5, rnd());
        remplir(d.ond, f, 3, 0, 1, 0);
        d.n.spectateurs++;
      }
    }
    // Les mâts au fond, leurs drapeaux flottent dans le sens de la course (jamais vers la route).
    for (const a of [-L + 0.3, L - 1.9]) {
      boite(f, r, ge - 0.05, ge + 0.05, 0.75, 4.4, a - 0.05, a + 0.05, METAL);
      remplir(d.ag, f, 4, 0, 0, 0, 0);
      remplir(d.ond, f, 3, 0, 0, 0);
      const c = rnd() < 0.5 ? MAILLOTS[1]! : MAILLOTS[Math.floor(rnd() * 3)]!;
      for (let k = 0; k < 3; k++) {
        f.quad(pt(r, ge, 3.4, a + k * 0.5), pt(r, ge, 3.4, a + k * 0.5 + 0.5), pt(r, ge, 4.3, a + k * 0.5 + 0.5), pt(r, ge, 4.3, a + k * 0.5), c);
        // Le poids de chaque sommet : sa distance au mât (0 au mât, 1 au bout) ; la vague le pousse de côté.
        for (const w of [k, k + 1, k + 1, k, k + 1, k]) {
          d.ag.push(2, a * 0.7, w / 3, 0);
          d.ond.push(...r.l);
        }
      }
    }
  });
  d.n.gradins++;
}

/** Un canon à confettis sur un fût plein jusqu'au sol lointain, à `g` m de l'axe (signé) du repère `r` ; sa bouche, d'où partent les confettis. */
function canon(d: Bord, x: Contexte, b: Block, r: Repere, g: number) {
  const s = Math.sign(g);
  const f = d.foule;
  const ok = placed(x.log, { kind: "canon", part: "pied", appui: "sol", group: x.log?.group() ?? 0, block: b.index, style: x.palette }, [f], () => {
    boite(f, r, g - 0.35, g + 0.35, x.floorY - r.o[1], 0.6, -0.35, 0.35, MARQUE.asphalte, MARQUE.coque);
    boite(f, r, g - 0.22, g + 0.22, 0.6, 1.5, -0.22, 0.22, JAUNE, MARQUE.encre);
    remplir(d.ag, f, 4, 0, 0, 0, 0);
    remplir(d.ond, f, 3, 0, 0, 0);
  });
  if (ok) {
    d.canons.push([pt(r, g, 1.55, 0), r.l[0] * s, r.l[2] * s, r.f[0], r.f[2]]);
    d.n.canons++;
  }
  return ok;
}

/** Un rebord plein à l'extérieur du bloc : celui de la route, ou celui du bout d'un bas-côté (la bande, sur laquelle on roule, s'arrête à `SHOULDER_EDGE`). */
const aUnRebord = (b: Block) => hasCap(b) || (!!b.shoulder && !b.cuve && b.kind !== "gap" && b.kind !== "jump");

/** Le chapeau du rebord (`onRim`), au bout du bas-côté s'il y en a un : de quoi le dépasser au-delà du bord de la route. */
function chapeau(b: Block, t: number, cote: 1 | -1, off: number, cap: number): V3 {
  const bande = b.shoulder ? SHOULDER_EDGE - (isCurve(b.kind) ? b.w0 / 2 : blockHalfWidth(b, t * CELL)) : 0;
  return onRim(b, t, cote, off + bande, cap);
}

export const BORD: PasScene = {
  id: "bord",
  elements(c, x, coupes) {
    const rnd = seeded(`${x.track.id}:${x.palette}:bord`);
    const d: Bord = { signaux: new Builder(), sig: [], foule: new Builder(), ag: [], ond: [], canons: [], sauts: [], n: { chevrons: 0, bandes: 0, spectateurs: 0, gradins: 0, canons: 0 } };
    const cap = x.pal.wallHeight ?? WALL_HEIGHT;
    const g = d.signaux;
    const pose = (kind: PoseKind, b: Block, run: () => void) => placed(x.log, { kind, part: "pied", appui: "rebord", group: x.log?.group() ?? 0, block: b.index, style: x.palette }, [g], run);
    for (const b of x.track.blocks) {
      const lisse = aUnRebord(b) && !b.bumpy && b.crown === undefined && b.tilt === undefined && b.tilt0 === undefined && !b.steep;
      // Chevrons : le rebord extérieur d'un virage serré (au bout du bas-côté s'il y en a un), six panneaux de 0,6 m (rien ne déborde du chapeau), la flèche dans le sens du virage.
      if (!coupes.has("chevrons") && lisse && isCurve(b.kind) && curveSize(b.kind) === 1 && !b.banked) {
        const cote = turnsLeft(b.kind) ? -1 : 1;
        for (let i = 0; i < 6; i++) {
          const t = 0.1 + i * 0.16;
          const p = chapeau(b, t, cote, CHAPEAU / 2, cap);
          const p2 = chapeau(b, t + 0.01, cote, CHAPEAU / 2, cap);
          const lt = Math.hypot(p2[0] - p[0], p2[2] - p[2]) || 1;
          // Le repère du panneau : avant = la tangente (sens de la course), gauche = vers le centre du virage.
          const r: Repere = { o: p, f: [(p2[0] - p[0]) / lt, 0, (p2[2] - p[2]) / lt], l: [0, 0, 0] };
          r.l = [r.f[2] * -cote, 0, -r.f[0] * -cote];
          pose("chevron", b, () => {
            boite(g, r, -0.05, 0.05, 0, 1.05, -0.05, 0.05, MARQUE.encre);
            const Q = (a: number, h: number): V3 => pt(r, 0.07, h, a);
            g.quad(Q(-0.3, 0.95), Q(0.3, 0.95), Q(0.3, 1.7), Q(-0.3, 1.7), MARQUE.encre);
            remplir(d.sig, g, 2, 0, 0);
            const C = (a: number, h: number): V3 => pt(r, 0.08, h, a);
            g.quad(C(-0.2, 1.62), C(-0.06, 1.62), C(0.2, 1.325), C(0.06, 1.325), JAUNE);
            g.quad(C(0.06, 1.325), C(0.2, 1.325), C(-0.06, 1.03), C(-0.2, 1.03), JAUNE);
            remplir(d.sig, g, 2, 1, i / 6);
          });
          d.n.chevrons++;
        }
      }
      // Bandes : sur le chapeau des deux rebords d'un turbo (la couleur de sa plaque) ou d'un super turbo (le jaune de sa plaque), par morceaux de 2 m.
      if (!coupes.has("bandes") && lisse && (b.kind === "boost" || b.kind === "turbo")) {
        const couleur = b.kind === "turbo" ? JAUNE : x.pal.boost;
        for (const cote of [-1, 1] as const) {
          for (let q = 1; q < CELL - 1; q += 2) {
            pose("bande", b, () => {
              const P = (qq: number, o: number) => chapeau(b, qq / CELL, cote, o, cap + 0.03);
              g.quad(P(q, CHAPEAU / 2 - 0.14), P(q + 2, CHAPEAU / 2 - 0.14), P(q + 2, CHAPEAU / 2 + 0.14), P(q, CHAPEAU / 2 + 0.14), couleur);
              for (const qq of [q, q + 2, q + 2, q, q + 2, q]) d.sig.push(2, b.index * CELL + qq);
            });
          }
          d.n.bandes++;
        }
      }
    }
    // Les sauts (blocs droits) : un canon de chaque côté du décollage (fût jusqu'au sol, hors du rebord) ; un gradin d'un côté, avant le décollage.
    for (const { b, q } of sautsDe(x.track.blocks)) {
      if (!cotePropre(b) || isCurve(b.kind)) continue;
      const r = repereBloc(b, q);
      let pose = false;
      if (!coupes.has("canons")) for (const s of [-1, 1]) pose = canon(d, x, b, r, s * (blockHalfWidth(b, q) + CHAPEAU + 1.1)) || pose;
      if (pose) d.sauts.push(pt(r, 0, 0, 0));
      if (!coupes.has("spectateurs") && b.w0 === b.w1 && q > 9) gradin(d, x, b, b.index % 2 ? 1 : -1, q - 9, q - 2, rnd);
    }
    // L'arrivée : un gradin de chaque côté, avant le portique (16 m), hors du rebord.
    const fin = x.track.blocks.find((b) => b.mark === "finish");
    if (fin && !coupes.has("spectateurs") && !isCurve(fin.kind) && fin.w0 === fin.w1 && !fin.shoulder) for (const s of [-1, 1]) gradin(d, x, fin, s, 3, 11, rnd);
    c.bord = d;
  },
  poser({ scene, calques: c, x }) {
    const d = c.bord as Bord | undefined;
    if (!d) return;
    const u = { uTemps: { value: 0 }, uVoit: { value: new Vector4(0, -1e5, 0, 0) }, uDose: { value: new Vector4(1, 1, 1, 0) }, uTir: { value: new Vector4(0, -1e5, 0, -100) }, uEchelle: { value: 600 } };
    const ajouter = (m: Mesh | Points, famille: string) => {
      m.userData.vie = famille;
      m.castShadow = false;
      scene.add(m);
      return m;
    };
    const avec = (m: Material, entetes: string, sommets: string, couleur = "") => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = `uniform float uTemps;\nuniform vec4 uVoit;\nuniform vec4 uDose;\n${entetes}\n${s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${sommets}`)}`;
        if (couleur) s.fragmentShader = `varying float vLum;\n${s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${couleur}`)}`;
      };
      m.customProgramCacheKey = () => entetes;
    };
    const maillages: (Mesh | Points)[] = [];
    // Signaux (chevrons et bandes) : lisibles de jour comme de nuit ; `vLum` les allume selon la distance de la voiture. Sans clignotement (`uDose.z` = 0) : allumés, fixes.
    if (d.signaux.pos.length) {
      const geo = d.signaux.geometry();
      geo.setAttribute("aSig", new Float32BufferAttribute(d.sig, 2));
      const mat = new MeshBasicMaterial({ vertexColors: true });
      avec(
        mat,
        "attribute vec2 aSig;\nvarying float vLum;",
        /* glsl */ `float dv = distance(position, uVoit.xyz);
        vLum = 1.0;
        if (aSig.x > 1.5) vLum = 0.5 + (0.3 + 1.0 - smoothstep(8.0, 45.0, dv)) * mix(0.8, 0.2 + 2.2 * pow(fract(aSig.y / 7.0 - uTemps * 2.4), 3.0), uDose.z) * uDose.x;
        else if (aSig.x > 0.5) vLum = 0.45 + (1.0 - smoothstep(22.0, 75.0, dv)) * mix(0.9, 0.25 + 1.5 * step(0.5, fract(uTemps * 2.2 - aSig.y)), uDose.z) * uDose.x;`,
        "diffuseColor.rgb *= vLum;",
      );
      maillages.push(ajouter(new Mesh(geo, mat), "signaux"));
    }
    // La foule du bord (gradins, spectateurs, drapeaux, canons) : un maillage ; ce qui bouge le fait d'autant plus que la voiture est près.
    if (d.foule.pos.length) {
      const geo = d.foule.geometry();
      geo.setAttribute("aAg", new Float32BufferAttribute(d.ag, 4));
      geo.setAttribute("aOnd", new Float32BufferAttribute(d.ond, 3));
      const mat = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
      avec(
        mat,
        "attribute vec4 aAg;\nattribute vec3 aOnd;",
        /* glsl */ `float ex = (1.0 - smoothstep(10.0, 55.0, distance(position.xz, uVoit.xz))) * uDose.x;
        if (aAg.x > 1.5) transformed += aOnd * sin(uTemps * (3.0 + 5.0 * ex) + aAg.y - aAg.z * 3.0) * aAg.z * (0.25 + 0.4 * ex);
        else if (aAg.x > 0.5) transformed += aOnd * (aAg.w > uDose.y ? -1e4 : max(0.0, sin(uTemps * aAg.z * (1.0 + 2.5 * ex) + aAg.y)) * (0.05 + 0.45 * ex));`,
      );
      const m = ajouter(new Mesh(geo, mat), "fouleBord");
      m.userData.heavy = true; // comme le décor : masquée à la qualité 0
      maillages.push(m);
    }
    // Les canons : un nuage de points (48 par canon) ; confettis de toutes les couleurs, étincelles d'or la nuit.
    const nuit = x.palette === "nuit" || x.palette === "neon";
    let pts: Points | null = null;
    if (d.canons.length) {
      const pos: number[] = [];
      const vit: number[] = [];
      const coul: number[] = [];
      const rang: number[] = [];
      const rnd = seeded(`${x.track.id}:confettis`);
      for (const [o, ex, ez, fx, fz] of d.canons)
        for (let i = 0; i < 48; i++) {
          const l = 0.5 + rnd() * 3;
          const a = 1 + rnd() * 6;
          pos.push(...o);
          vit.push(ex * l + fx * a + (rnd() - 0.5) * 2, 8 + rnd() * 6, ez * l + fz * a + (rnd() - 0.5) * 2);
          const k = nuit ? [1, 0.75 + rnd() * 0.25, 0.3 + rnd() * 0.4] : [[1, 0.82, 0.25], [0.18, 0.49, 1], [0.13, 0.64, 0.35], [0.75, 0.52, 0.99], [0.96, 0.96, 0.96], [0.75, 0.09, 0.09]][i % 6]!;
          coul.push(...k);
          rang.push(i / 48);
        }
      const geo = new BufferGeometry();
      geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
      geo.setAttribute("aVit", new Float32BufferAttribute(vit, 3));
      geo.setAttribute("aCoul", new Float32BufferAttribute(coul, 3));
      geo.setAttribute("aRang", new Float32BufferAttribute(rang, 1));
      const mat = new ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: nuit ? AdditiveBlending : NormalBlending,
        vertexShader: /* glsl */ `uniform float uTemps; uniform vec4 uTir; uniform vec4 uDose; uniform float uEchelle;
attribute vec3 aVit; attribute vec3 aCoul; attribute float aRang; varying vec4 vC;
void main() {
  float age = uTemps - uTir.w;
  bool on = age >= 0.0 && age < 2.6 && distance(position, uTir.xyz) < ${PORTEE_TIR}.0 && aRang < uDose.y;
  vec3 p = position + aVit * (1.0 - exp(-1.4 * age)) / 1.4 + vec3(sin(age * 7.0 + aRang * 40.0) * 0.25, -2.4 * age * age, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  gl_PointSize = on ? min(24.0, uEchelle * 0.2 * (0.5 + 0.5 * uDose.x) / max(dist, 0.1)) * smoothstep(4.0, 8.0, dist) : 0.0;
  vC = vec4(aCoul, 1.0 - smoothstep(1.6, 2.6, age));
}`,
        fragmentShader: /* glsl */ `varying vec4 vC; void main() { ${nuit ? "if (length(gl_PointCoord - 0.5) > 0.5) discard;" : ""} gl_FragColor = vC; }`,
      });
      pts = ajouter(new Points(geo, mat), "canons") as Points;
      pts.userData.level = 1; // masqués à la qualité 0, comme les particules du lot 9
      pts.frustumCulled = false;
      maillages.push(pts);
    }
    let auSol = true;
    let tirs = 0;
    return {
      voiture(e: EtatBord) {
        u.uVoit.value.set(e.x, e.y, e.z, 0);
        u.uDose.value.set(e.intensite, e.densite, e.clignote ? 1 : 0, 0);
        if (auSol && !e.auSol) {
          const s = decollage(d.sauts, e.x, e.y, e.z);
          if (s && e.intensite > 0 && e.densite > 0) {
            u.uTir.value.set(s[0], s[1], s[2], u.uTemps.value);
            tirs++;
          }
        }
        auSol = e.auSol;
      },
      animer(t, camera, hauteurPx) {
        u.uTemps.value = t;
        u.uEchelle.value = hauteurPx / (2 * Math.tan((camera.fov * Math.PI) / 360));
      },
      // `?debug` (`__cdj.render.pas.bord`) : combien de chaque élément, les maillages de chaque famille, les tirs des canons.
      stats: () => ({ ...d.n, sauts: d.sauts.length, tirs, maillages: maillages.map((m) => m.userData.vie as string) }),
    };
  },
};

brancherPas("bord", BORD);
