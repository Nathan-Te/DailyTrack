// Lot DA4 — le trait sombre et le volume de tout le reste (blocs friables, ressorts, scies, presses, canons, ennemis, plateformes, champignons,
// étoiles, drapeaux…) : **une seule passe**, à la construction de la scène, sur les maillages que les modules d'éléments ont posés. Chaque maillage
// opaque reçoit un cerne (ses triangles recopiés dans huit directions, derrière lui, dans un seul tampon : un appel de dessin) et tous reçoivent la
// lumière du haut à gauche (couleurs de sommet). Rien n'est recalculé à l'image ; le cerne suit son maillage (position, rotation, visibilité).
import { BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, AdditiveBlending, type Object3D } from "three";

const CERNE = 0.055;
const PAS: readonly (readonly [number, number])[] = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * CERNE, Math.sin((i * Math.PI) / 4) * CERNE]);

function cerneDe(g: BufferGeometry): BufferGeometry {
  const pos = g.getAttribute("position");
  const index = g.getIndex();
  const n = index ? index.count : pos.count;
  const out = new Float32Array(n * 3 * PAS.length);
  let k = 0;
  for (const [dx, dy] of PAS) {
    for (let i = 0; i < n; i++) {
      const v = index ? index.getX(i) : i;
      out[k++] = pos.getX(v) + dx;
      out[k++] = pos.getY(v) + dy;
      out[k++] = pos.getZ(v);
    }
  }
  const o = new BufferGeometry();
  o.setAttribute("position", new BufferAttribute(out, 3));
  return o;
}

/** Plus clair en haut à gauche, plus sombre en bas à droite : un facteur par sommet, qui multiplie la couleur du maillage. */
function eclairer(g: BufferGeometry): void {
  const pos = g.getAttribute("position");
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const w = Math.max(1e-6, b.max.x - b.min.x);
  const h = Math.max(1e-6, b.max.y - b.min.y);
  const facteur = (i: number): number => 1 + 0.22 * ((pos.getY(i) - b.min.y) / h - 0.5) - 0.18 * ((pos.getX(i) - b.min.x) / w - 0.5);
  const col = g.getAttribute("color");
  if (col) {
    for (let i = 0; i < col.count; i++) {
      const f = facteur(i);
      col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
    }
    col.needsUpdate = true;
  } else {
    const t = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) t.fill(facteur(i), i * 3, i * 3 + 3);
    g.setAttribute("color", new Float32BufferAttribute(t, 3));
  }
}

/** La passe de volume sur tout ce qui est sous `monde`, hors des objets `exclus` (et de leurs enfants). Rend le nombre de cernes posés (contrôle). */
export function passeVolume(monde: Object3D, exclus: ReadonlySet<Object3D>, trait: number): number {
  const mailles: Mesh[] = [];
  const visiter = (o: Object3D): void => {
    if (exclus.has(o)) return;
    if (o instanceof Mesh && o.material instanceof MeshBasicMaterial && o.material.blending !== AdditiveBlending) mailles.push(o);
    for (const e of o.children) visiter(e);
  };
  visiter(monde);
  const encre = new MeshBasicMaterial({ color: trait, side: DoubleSide });
  const eclaires = new Set<BufferGeometry>();
  const cernes = new Map<BufferGeometry, BufferGeometry>();
  let poses = 0;
  for (const m of mailles) {
    const mat = m.material as MeshBasicMaterial;
    const g = m.geometry;
    if (!eclaires.has(g)) {
      eclaires.add(g);
      eclairer(g);
    }
    if (!mat.vertexColors) {
      mat.vertexColors = true;
      mat.needsUpdate = true;
    }
    // Ce qui est translucide (voiles, halos, traces) n'a pas de cerne. Une face pleine qui peut s'effacer (blocs alternés, clignotants) en a un
    // qui disparaît avec elle.
    if (mat.opacity < 1) continue;
    let c = cernes.get(g);
    if (!c) cernes.set(g, (c = cerneDe(g)));
    let cerne: Mesh;
    if (m instanceof InstancedMesh) {
      const i = new InstancedMesh(c, encre, m.count);
      i.instanceMatrix = m.instanceMatrix;
      i.frustumCulled = false;
      cerne = i;
    } else {
      cerne = new Mesh(c, encre);
      cerne.frustumCulled = m.frustumCulled;
    }
    cerne.position.z = -0.006;
    if (mat.transparent) {
      const efface = new MeshBasicMaterial({ color: trait, side: DoubleSide, transparent: true, depthWrite: false });
      cerne.material = efface;
      cerne.onBeforeRender = () => void (efface.opacity = Math.max(0, mat.opacity - 0.9) * 10);
    }
    m.add(cerne);
    poses++;
  }
  return poses;
}
