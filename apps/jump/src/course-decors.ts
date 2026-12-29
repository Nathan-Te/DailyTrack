import type { AttemptState, Level } from "@cdj/jump-sim";
import { Cadence, densite } from "@cdj/visuels/cadence";
import {
  CanvasTexture,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  EqualStencilFunc,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type Material,
} from "three";
import type { BlockLook } from "./blocks";
import { Dessin } from "@cdj/visuels/decors/dessin";
import type { Plan } from "@cdj/visuels/decors/plan";
import { LIGNES, hasard } from "./decors/lignes";
import { poserDetails } from "./decors/terrain";
import type { JumpScene, OutilsDecors } from "./scene";

// Lot DA5 — **les décors et la lumière autour du jeu** (les six thèmes, lots DA5 et DA6), chargés à la demande (`main.ts`) : la partie commence avec le rendu de base, ce module se construit une étape par image, puis prend
// la place des anciens plans et de l'ancien décor d'un coup. Présentation seule : il lit la scène et l'état, n'écrit que ses propres objets. La base (personnage, pics, blocs, tuiles) ne change pas.
//
// **Le fond se peint après le terrain**, du plus proche au plus lointain, avec la profondeur : ce qu'un bloc ou un plan couvre n'est pas peint. Viennent ensuite les voiles (brume, rayons, lueurs),
// l'ombre portée puis les halos : des formes préparées, plus profondes que les pièces, donc derrière elles ; elles les entourent sans jamais les recouvrir.
//
// Rien de la partie n'est importé d'ici : la scène prête ses outils (`sc.base.outils`), sinon le premier chargement serait redécoupé et grossirait (`jump.jsCss`).

const ORDRE = { matiere: 0.5, fond: 20, voiles: 21, ombre: 60, halos: 61 } as const;
/** Profondeurs : les plans de `fond` en `fond` + 1 par plan ; l'ombre et les halos, derrière le décor posé (−0,6). */
const Z = { fond: -9.5, ombre: -0.9, halos: -0.8, details: -0.2, matiere: 0.003 } as const;
/** Ce que les plans construisent de chaque côté du niveau (tuiles) : ce que la caméra peut montrer. */
const MARGE = 48;
/** L'ombre portée : son décalage (tuiles) et son opacité ; le flou du champ (tuiles) et sa finesse (points par tuile). */
const OMBRE = { dx: 0.14, dy: 0.24, a: 0.5 } as const;
const FINESSE = 4;
/** L'opacité de chaque halo en son centre (il en reste la moitié au bord de la pièce). */
export const HALO = { joueur: 0.24, etoile: 0.24, bloc: 0.24, laser: 0.2 } as const;
/** Respirations et dérives, en tours par seconde : très en dessous de 3 Hz. */
export const RYTHMES = { derive: 0.05, lueur: 0.22 } as const;

/** Ce qu'une image donne à la construction (ms). */
const TRANCHE_MS = 4;
/** Les pixels par pixel CSS du palier léger sur un écran fin (lot VP2) : les bords restent nets, y compris sur un téléphone bridé à 30 images par seconde. */
const FIN = 1.5;

const melange = { blending: CustomBlending, side: DoubleSide, depthWrite: false } as const; // un voile : opaque pour Three (trié par `renderOrder`), mélangé par la carte : jamais additif

const MOBILE_VERTEX = `attribute vec4 aMouv; uniform float uT; varying vec4 vC;
void main() {
  vec3 p = position; float t = 6.2832;
  // Une « phase » de 2 : la forme tourne autour de (x, y) à la vitesse z (les engrenages).
  if (aMouv.w > 1.5) {
    float a = aMouv.z * uT; vec2 q = p.xy - aMouv.xy;
    p.xy = aMouv.xy + mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); return;
  }
  float passe = step(.001, abs(aMouv.x));
  p.x += mix(aMouv.y * sin(t * (aMouv.w + uT * ${RYTHMES.derive})), mod(aMouv.w * 80. + aMouv.x * uT, 80.) - 40., passe);
  // Un balancement vertical négatif : la forme tombe et revient par le haut (la neige).
  p.y += aMouv.z < 0. ? mod(aMouv.w * 28. + aMouv.z * uT, 28.) - 14. : aMouv.z * sin(t * (aMouv.w * 1.7 + uT * ${RYTHMES.derive} * 1.6));
  vC = color; vC.a *= 1. - (1. - passe) * step(aMouv.y, .79) * (.3 + .3 * sin(t * (aMouv.w * 3. + uT * ${RYTHMES.lueur})));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const MOBILE_FRAGMENT = `varying vec4 vC; void main() { gl_FragColor = vC;
#include <colorspace_fragment>
}`;
const CHAMP_VERTEX = `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** `uK.x` = 1 : le liseré (fort au bord, nul à 0,4 tuile, éteint près d'un pic) ; 0 : l'ombre portée. */
const CHAMP_FRAGMENT = `uniform sampler2D uM; uniform vec3 uC; uniform vec2 uK; varying vec2 vU;
void main() {
  vec4 m = texture2D(uM, vU);
  float bord = clamp((1. - m.r) * 2., 0., 1.) * (1. - clamp(m.g * 3., 0., 1.));
  gl_FragColor = vec4(uC, uK.y * mix(max(m.r, m.g), bord * bord, uK.x));
#include <colorspace_fragment>
}`;

/** Là où l'ombre portée peut tomber : les cases à une tuile au plus de la matière, réunies par rangée. Ailleurs elle est nulle, et la peindre coûtait tout l'écran (lot DA6). Mêmes coordonnées et mêmes
 * `uv` qu'un `PlaneGeometry` à la taille du niveau. */
export function autour(level: Level, isMatterTile: OutilsDecors["isMatterTile"]): BufferGeometry {
  const { width: w, height: h, tiles } = level;
  const pres = (c: number, l: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => isMatterTile(tiles[Math.min(h - 1, Math.max(0, l + j)) * w + Math.min(w - 1, Math.max(0, c + i))]!)));
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  for (let l = 0; l < h; l++) {
    for (let c = 0; c < w; c++) {
      if (!pres(c, l)) continue;
      let fin = c + 1;
      while (fin < w && pres(fin, l)) fin++;
      const n = pos.length / 3;
      for (const [x, y] of [[c, l], [fin, l], [fin, l + 1], [c, l + 1]] as const) {
        pos.push(x - w / 2, h / 2 - y, 0);
        uv.push(x / w, 1 - y / h);
      }
      idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
      c = fin;
    }
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3)).setAttribute("uv", new Float32BufferAttribute(uv, 2)).setIndex(idx);
}

/** La matière (rouge) et les pics (vert) du niveau, floutés : l'ombre portée et le liseré en sortent. Calculé une fois, par tranches. */
export function* champ(level: Level, { isMatterTile, isSpikeTile }: Pick<OutilsDecors, "isMatterTile" | "isSpikeTile">, f: number): Generator<void, { w: number; h: number; px: Uint8ClampedArray<ArrayBuffer> }> {
  const [w, h] = [Math.floor(level.width * f), Math.floor(level.height * f)];
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    yield;
    for (let x = 0; x < w; x++) {
      const [c, r, i] = [Math.floor(x / f), Math.floor(y / f), (y * w + x) * 4];
      const t = level.tiles[r * level.width + c]!;
      if (isMatterTile(t)) px[i] = 255;
      if (isSpikeTile(t)) px[i + 1] = 255;
      px[i + 3] = 255;
    }
  }
  // Trois moyennes de trois points, dans chaque sens (hors du niveau : la valeur du bord).
  for (const [pas, n, lignes, saut] of [[4, w, h, w * 4], [w * 4, h, w, 4]] as const) {
    for (let l = 0; l < lignes; l++) {
      if (l % 8 === 0) yield;
      for (const canal of [0, 1]) {
        const o = l * saut + canal;
        for (let k = 0; k < 3; k++) {
          let avant = px[o]!;
          for (let i = 0; i < n; i++) {
            const v = px[o + i * pas]!;
            px[o + i * pas] = (avant + v + px[o + Math.min(n - 1, i + 1) * pas]!) / 3;
            avant = v;
          }
        }
      }
    }
  }
  return { w, h, px };
}

export interface Habillage {
  /** Construit et affiché (sinon : le rendu de base). */
  readonly pret: boolean;
  /** Le bouton « Avant / Après » : faux rend le rendu de base. */
  actif: boolean;
  /** Lot VP2 : la cadence, et le palier léger d'un appareil lent (moins de pixels, plans et détails des effets réduits) ; `null` : on ne mesure pas (`comparer`). */
  cadence: Cadence | null;
  /** Avec `?debug` : compare au pixel les pièces du jeu avec et sans les décors (`course-decorsPanneau.ts`). */
  comparer?: () => { pieces: number; differents: number };
  /** Avec `?debug` : dessine une image et attend qu'elle soit finie (pour mesurer son coût). */
  mesurer?: () => void;
  /** Mesures (`__jump.decors`). */
  readonly stats: { etapes: number; triangles: number; pireEtapeMs: number };
  /** À chaque image, juste avant le rendu. */
  image(state: Readonly<AttemptState> | null, clock: number): void;
}

/** Habille la scène d'après la ligne de son thème (`sc.habillage`) ; un thème sans ligne garde le rendu de base. `debug` : avec le panneau « Avant / Après ». */
export function habiller(sc: JumpScene, level: Level, levelId: string, debug = false): void {
  const ligne = LIGNES[sc.theme.name];
  if (!ligne) return;
  const { racine, plans: anciensPlans, decor: ancienDecor, joueur, evites, outils } = sc.base;
  const { BLOCK_STYLE, blockLooks } = outils;
  const rng = (nom: string) => new outils.Rng(outils.textSeed(`${levelId}:${sc.theme.name}:${nom}`));
  const fond = new Group();
  const monde = new Group();
  fond.visible = monde.visible = false;
  racine.add(fond);
  sc.world.add(monde);
  const stats = { etapes: 0, triangles: 0, pireEtapeMs: 0 };
  const horloge = { value: 0 };
  const matPlein = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const matVoile = new MeshBasicMaterial({ vertexColors: true, ...melange });
  const pochoir = <M extends Material>(m: M): M => Object.assign(m, { stencilWrite: true, stencilWriteMask: 0, stencilRef: outils.SOLID_STENCIL, stencilFunc: EqualStencilFunc });
  const matMatiere = pochoir(matVoile.clone());
  const matMobile = new ShaderMaterial({ uniforms: { uT: horloge }, vertexShader: MOBILE_VERTEX, fragmentShader: MOBILE_FRAGMENT, vertexColors: true, ...melange });
  const mid = -level.height / 2;
  const simple = new Set<Mesh>(); // caché avec les effets réduits
  /** Pose un dessin : ses triangles pleins (`ordre`), puis ses voiles (`ordreVoiles`) ; un seul matériau (`mat`) s'il en faut un autre que ceux-là. */
  const poser = (d: Dessin, ou: Group, z: number, ordre: number, ordreVoiles: number, mat?: Material): Mesh<BufferGeometry>[] =>
    d.geometries().flatMap((g, voile) => {
      if (!g) return [];
      const m = new Mesh(g, mat ?? (voile ? matVoile : matPlein));
      stats.triangles += g.index!.count / 3;
      m.renderOrder = voile ? ordreVoiles : ordre;
      m.position.z = z;
      m.frustumCulled = false;
      ou.add(m);
      return [m];
    });

  const plans: { p: Plan; mesh: Mesh }[] = [];
  const etapes: (() => Generator<void> | void)[] = ligne.plans.map((p, i) => () => {
    const [x0, x1, z, voiles] = [-MARGE, level.width * p.fx + MARGE, Z.fond + i, ORDRE.voiles + i * 2];
    const garder = (l: Mesh[], leger = false) => l.forEach((mesh) => (plans.push({ p, mesh }), leger || simple.add(mesh)));
    const fixe = new Dessin();
    p.fixe(fixe, hasard(rng(`da5:${i}`)), x0, x1);
    garder(poser(fixe, fond, z, ORDRE.fond - i, voiles), p.leger);
    if (!p.mobile) return;
    const mobile = new Dessin();
    mobile.mouvement = [0, 0, 0, 0];
    p.mobile(mobile, hasard(rng(`da5:${i}`)), x0, x1);
    garder(poser(mobile, fond, z + 0.2, voiles + 1, voiles + 1, matMobile));
  });

  etapes.push(function* () {
    const { w, h, px } = yield* champ(level, outils, Math.min(FINESSE, 4096 / level.width, 4096 / level.height));
    const toile = document.createElement("canvas");
    toile.width = w;
    toile.height = h;
    toile.getContext("2d")!.putImageData(new ImageData(px, w, h), 0, 0);
    const uM = { value: Object.assign(new CanvasTexture(toile), { generateMipmaps: false, minFilter: LinearFilter }) };
    const plan = new PlaneGeometry(level.width, level.height);
    const quad = (couleur: number, k: readonly [number, number], reglages: object, ordre: number, x: number, y: number, z: number, forme: BufferGeometry = plan) => {
      const mat = new ShaderMaterial({ uniforms: { uM, uC: { value: new Color(couleur) }, uK: { value: k } }, vertexShader: CHAMP_VERTEX, fragmentShader: CHAMP_FRAGMENT, ...melange, ...reglages });
      const m = new Mesh(forme, mat);
      m.position.set(level.width / 2 + x, mid + y, z);
      m.renderOrder = ordre;
      return m;
    };
    const [noir, force] = ligne.ombre ?? [0, OMBRE.a];
    fond.add(quad(noir, [0, force], {}, ORDRE.ombre, OMBRE.dx, -OMBRE.dy, Z.ombre, autour(level, outils.isMatterTile)));
    const lisere = quad(ligne.lisere[0], [1, ligne.lisere[1]], {}, ORDRE.matiere, 0, 0, Z.matiere);
    pochoir(lisere.material);
    monde.add(lisere);
  });

  etapes.push(function* () {
    const d = yield* poserDetails(outils, level, sc.theme, ligne, levelId, rng("details"), evites);
    poser(d.matiere, monde, Z.matiere, ORDRE.matiere, ORDRE.matiere, matMatiere);
    poser(d.leger, monde, Z.details, 0, 0);
    for (const m of poser(d.reste, monde, Z.details, 0, 0)) simple.add(m);
  });

  // ——— Halos : une forme par pièce dans un seul tampon ; une pièce éteinte a une opacité nulle (réécrite seulement quand un état change) ———
  const halos = new Dessin();
  const fins: number[] = [];
  const vus: number[] = [];
  const looks: BlockLook[] = [];
  let maille: Mesh<BufferGeometry> | null = null;
  let haloJoueur: Mesh<BufferGeometry> | null = null;
  let teinte = -1;
  const barres: Mesh[] = [];
  const eclat = ligne.halo ?? 1;
  const poserHalo = (d: Dessin, mat?: Material) => poser(d, monde, Z.halos, ORDRE.halos, ORDRE.halos, mat)[0]!;
  const rayon = (d: Dessin, l: { axis: "h" | "v"; length: number }, x: number, y: number) =>
    l.axis === "h" ? d.lueur(x, y - 0.5, x + l.length, y - 0.5, 1.1, sc.theme.palette.hazard, HALO.laser * eclat) : d.lueur(x + 0.5, y - l.length, x + 0.5, y, 1.1, sc.theme.palette.hazard, HALO.laser * eclat);
  etapes.push(() => {
    const fin = () => fins.push(halos.pos.length / 3);
    // Une rangée de blocs qui changent ensemble a une seule lueur : sans cela, elles s'additionneraient à chaque joint.
    const rangees = <B extends { col: number; row: number }>(l: readonly B[], cle: (b: B) => number, c: (b: B) => number) => {
      const suite = (b: B, pas: number) => l.some((o) => o.row === b.row && o.col === b.col + pas && cle(o) === cle(b));
      for (const b of l) {
        let n = 1;
        while (suite({ ...b, col: b.col + n - 1 }, 1)) n++;
        if (!suite(b, -1)) halos.lueur(b.col + 0.1, -b.row - 0.9, b.col + n - 0.1, -b.row - 0.1, 0.75, c(b), HALO.bloc * eclat);
        fin();
      }
    };
    rangees(level.blinks, (b) => b.group + b.section * 2, () => BLOCK_STYLE.blink.fill);
    rangees(level.alts, (b) => b.set, (b) => (b.set ? BLOCK_STYLE.altB : BLOCK_STYLE.altA).fill);
    for (const s of level.stars) (halos.halo(s.col + 0.5, -s.row - 0.5, 1.5, 1.5, 0xffd040, HALO.etoile * eclat), fin());
    for (const l of level.lasers) (rayon(halos, l, l.col, -l.row), fin());
    if (fins.length) maille = poserHalo(halos);
    for (const b of level.laserBars) {
      const d = new Dessin();
      rayon(d, b, 0, 0);
      barres.push(poserHalo(d));
    }
    const j = new Dessin();
    j.halo(0, 0, 1.9, 1.9, 0xffffff, HALO.joueur * eclat, 20);
    haloJoueur = poserHalo(j, matVoile.clone());
  });
  stats.etapes = etapes.length;
  let enCours: Generator<void> | null = null;

  const allumer = (state: Readonly<AttemptState>) => {
    if (!maille) return;
    blockLooks(level, state, looks);
    const col = maille.geometry.attributes.color!;
    let debut = 0;
    let change = false;
    const [e, l] = [sc.stars, sc.lasers];
    fins.forEach((fin, i) => {
      const s = i - looks.length;
      const on = s < 0 ? (looks[i]!.solid ? sc.clockFade : 0) : s < level.stars.length ? (e?.visible[s] ? 1 : 0) : l?.on[s - level.stars.length] ? l.opacity : 0;
      if (vus[i] !== on) {
        vus[i] = on;
        change = true;
        for (let v = debut; v < fin; v++) (col.array as Float32Array)[v * 4 + 3] = halos.col[v * 4 + 3]! * on;
      }
      debut = fin;
    });
    if (change) col.needsUpdate = true;
  };

  let avant = 0;
  const h: Habillage = {
    get pret() {
      return etapes.length === 0;
    },
    actif: true,
    cadence: new Cadence(),
    stats,
    image(state, clock) {
      if (etapes.length) {
        // Une étape par image, et pas plus de quelques millisecondes : la course ne saccade pas.
        const t = performance.now();
        enCours ??= etapes[0]!() ?? null;
        let fini = !enCours;
        while (!fini && performance.now() - t < TRANCHE_MS) fini = !!enCours!.next().done;
        if (fini) {
          etapes.shift();
          enCours = null;
        }
        stats.pireEtapeMs = Math.max(stats.pireEtapeMs, performance.now() - t);
      }
      const on = h.actif && !etapes.length;
      fond.visible = monde.visible = on;
      anciensPlans.visible = !on;
      ancienDecor.visible = !on || ligne.terrain === "neon";
      if (!on) return;
      const now = performance.now();
      const c = h.cadence;
      if (c && avant && c.image((now - avant) / 1000)) sc.renderer.setPixelRatio(densite(window.devicePixelRatio || 1, true, FIN));
      avant = now;
      const { decorLite, parallaxLite, parallaxMotion } = sc.base.detail();
      const { x, y } = sc.base.vue();
      if (sc.animate) horloge.value = clock;
      for (const m of simple) m.visible = !(c?.leger || (m.parent === fond ? parallaxLite : decorLite));
      for (const { p, mesh } of plans) {
        const px = x * (1 - p.fx * parallaxMotion) - (p.coin ? sc.frame.halfW * 0.48 : 0);
        const py = y - p.fy * parallaxMotion * (y - mid) - p.horizon + (p.coin ? sc.frame.halfH * 0.73 : 0);
        mesh.position.x = px;
        mesh.position.y = py;
        if (!p.fuite) continue;
        // Le sol défile vers son point de fuite : un cisaillement, qui se referme à chaque ligne.
        const { pas, gain, vitesse } = p.fuite;
        const t = (x * vitesse * parallaxMotion) / (pas + gain * 5.45);
        const s = t - Math.floor(t);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.set(1, s * gain, 0, px - s * pas, 0, 1, 0, py, 0, 0, 1, mesh.position.z, 0, 0, 0, 1);
        mesh.matrixWorldNeedsUpdate = true;
      }
      if (state) allumer(state);
      const l = sc.lasers;
      barres.forEach((b, i) => {
        b.visible = !!l && l.opacity === 1;
        if (l) b.position.set(l.barX[i]!, -l.barY[i]!, Z.halos);
      });
      const hj = haloJoueur!;
      hj.visible = joueur.visible;
      hj.position.set(joueur.position.x, joueur.position.y + (joueur.scale.y * outils.PH) / 2, Z.halos);
      if (teinte !== sc.base.teinte()) (hj.material as MeshBasicMaterial).color.setHex((teinte = sc.base.teinte()));
    },
  };
  sc.habillage = h;
  if (debug) void import("./course-decorsPanneau").then((m) => m.monterPanneauDecors(sc, h, `${sc.theme.name} ${levelId}`));
}
