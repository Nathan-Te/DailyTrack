// Lot DA4 — **la 2D en volume**, à la demande (`course-` : hors de la mesure du premier chargement ; sa ligne de budget est `jump.volume`).
// Affichage seulement : on lit le niveau, on n'écrit rien dans la simulation. Détail et recette d'un thème : `docs/regles/jump/2d-en-volume.md`.
import { AlwaysStencilFunc, CircleGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, ReplaceStencilOp, Shape, ShapeGeometry, ShaderMaterial, type BufferGeometry, type Object3D, type Scene } from "three";
import type { OptionsPersonnage, Personnage } from "@cdj/visuels/plateformes/three";
import type { TenueJoueur } from "./tenueJoueur";
import { creerJumpy } from "./volume/jumpy";
import type { Outils } from "./volume/prete";
import type { Level } from "@cdj/jump-sim";
import type { Theme } from "./themes";
import { creerFond } from "./volume/fond";
import { ligneVolume, type LigneVolume } from "./volume/lignes";
import { peindrePics } from "./volume/pics";
import { hache, maille, matierePeinte } from "./volume/peinture";
import { peindreTerrain } from "./volume/terrain";
import { passeVolume } from "./volume/volume";

export { creerJumpy };
export { monterOutils } from "./volume/outils";
export { ligneVolume, LIGNES_VOLUME } from "./volume/lignes";

/** L'or des mâts, et le voile d'un fanion pas encore pris (celui d'un fanion pris reste la couleur du thème). */
const DRAPEAU = { or: 0xf2c253, attente: 0xb9c6ce, pommeau: 0xffe28a } as const;

/** Le voile ondulé d'un fanion, centré comme l'ancien rectangle (`w` × `h`). */
function voile(w: number, h: number): BufferGeometry {
  const s = new Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x, y);
  s.quadraticCurveTo(-x / 2, y + h * 0.22, 0, y);
  s.quadraticCurveTo(x / 2, y - h * 0.22, x, y * 0.7);
  s.lineTo(x * 0.82, -y * 0.75);
  s.quadraticCurveTo(x / 2, -y - h * 0.2, 0, -y);
  s.quadraticCurveTo(-x / 2, -y + h * 0.22, -x, -y);
  return new ShapeGeometry(s, 6);
}

const socle = (x: number, y: number): Mesh => {
  const m = new Mesh(new PlaneGeometry(0.62, 0.16), new MeshBasicMaterial({ color: DRAPEAU.or }));
  m.position.set(x, y + 0.08, 0.055);
  return m;
};
const pommeau = (x: number, y: number): Mesh => {
  const m = new Mesh(new CircleGeometry(0.11, 14), new MeshBasicMaterial({ color: DRAPEAU.pommeau }));
  m.position.set(x, y, 0.065);
  return m;
};

/** Ce que la scène prête une fois ses éléments posés. */
export interface SceneAHabiller {
  scene: Scene;
  world: Group;
  level: Level;
  theme: Theme;
  levelId: string;
  /** L'ancien sol, le décor, les pics, les chevrons des tapis (gardés) et les plans du fond. */
  ancien: readonly Object3D[];
  joueur: Object3D;
  /** Les fanions des points de passage, leur voile en attente et leurs mâts ; le mât et le groupe de l'arrivée ; la valeur du pochoir. */
  fanions: readonly Mesh[];
  fanionAttente: MeshBasicMaterial;
  mats: MeshBasicMaterial;
  mat: Mesh;
  arrivee: Group;
  pochoir: number;
  outils: Outils;
}

export interface VolumeDeScene {
  /** Lisser les bords arrondis. */
  lisse: boolean;
  personnage: typeof creerJumpy;
  habiller(s: SceneAHabiller): void;
}

/** Les drapeaux d'or et leurs voiles ondulés. */
function drapeaux(s: SceneAHabiller): void {
  for (const [m, couleur] of [[s.fanionAttente, DRAPEAU.attente], [s.mats, DRAPEAU.or]] as const) {
    m.color.setHex(couleur);
    m.transparent = false;
    m.opacity = 1;
  }
  const g = voile(0.6, 0.42);
  for (const f of s.fanions) {
    f.geometry = g;
    f.parent!.add(pommeau(-0.2, 1.36));
  }
  (s.mat.material as MeshBasicMaterial).color.setHex(DRAPEAU.or);
  const { x, y } = s.mat.position;
  s.arrivee.add(socle(x, y - 1.1), pommeau(x, y + 1.1));
}

/** Pose le décor en volume si le thème a sa ligne (les autres thèmes gardent le leur, à Jumpy près). `mouvement` : la part de parallaxe (réglages). */
function habiller(s: SceneAHabiller, simple: boolean, mouvement: () => number): void {
  const l: LigneVolume | undefined = ligneVolume(s.theme.name);
  if (!l) return;
  // Les chevrons des tapis (un shader) restent ; le reste de l'ancien dessin est remplacé.
  for (const o of s.ancien) if (!(o instanceof Mesh && o.material instanceof ShaderMaterial)) o.removeFromParent();
  drapeaux(s);

  const monde = new Group();
  const sol = matierePeinte();
  sol.stencilWrite = true;
  sol.stencilRef = s.pochoir;
  sol.stencilFunc = AlwaysStencilFunc;
  sol.stencilZPass = ReplaceStencilOp;
  const doux = matierePeinte();
  for (const t of peindreTerrain(s.level, l, { glace: s.theme.tiles.ice, tapis: s.theme.tiles.belt, simple }, s.outils)) {
    if (!t.ombre.vide) monde.add(maille(t.ombre, doux, -0.08, -2));
    if (!t.plein.vide) monde.add(maille(t.plein, sol, 0, 0));
    if (!t.lueur.vide && !simple) monde.add(maille(t.lueur, doux, -0.05, -1));
  }
  const pics = peindrePics(s.level, l, simple, s.outils);
  if (!pics.vide) monde.add(maille(pics, doux, 0.05, 0));
  passeVolume(s.world, new Set([s.joueur]), l.trait);
  s.world.add(monde);

  let graine = 7;
  for (let i = 0; i < s.levelId.length; i++) graine = hache(graine, s.levelId.charCodeAt(i));
  const fond = creerFond(l, s.level.width, graine, simple, s.outils.layerOffset);
  s.scene.add(fond.groupe);
  // Le fond suit la caméra, juste avant chaque image.
  const milieu = -s.level.height / 2;
  s.scene.onBeforeRender = (_r, _s, camera) => {
    const c = camera as OrthographicCamera;
    fond.cadrer((c.left + c.right) / 2, (c.top + c.bottom) / 2, milieu, mouvement());
    fond.groupe.updateMatrixWorld(true);
  };
}

/** Ce que `main.ts` donne à la scène. `simple` : le palier simple (ni ombre portée, ni matière, ni lueurs, ni lissage). */
export function volumeDeScene(simple: boolean, mouvement: () => number): VolumeDeScene {
  document.documentElement.dataset.volume = ""; // les vignettes du Look (`course-lookDessin.ts`)
  return { lisse: !simple, personnage: creerJumpy, habiller: (s) => habiller(s, simple, mouvement) };
}
