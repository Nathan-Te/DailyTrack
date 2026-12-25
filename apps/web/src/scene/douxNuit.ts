// Lot TR5 — les lumières des thèmes sombres du rendu doux (à la demande, avec `douxJeu.ts`) : liserés lumineux des rebords, marquage sans éclairage, halos de
// néon sur la route, grande lune douce et étoiles. Présentation seule ; règle : `docs/regles/web/rendu-doux.md`.
import { AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, SRGBColorSpace, type Group, type Object3D } from "three";
import { blockHalfWidth, CELL, isCurve, type Track } from "@cdj/sim";
import type { Builder, V3 } from "../meshKit";
import { textureFlaque } from "./lumiere";
import { onBlock } from "./route";
import type { TronconRebord } from "./route";

/** Un liseré lumineux sur la face du rebord tournée vers la piste, 5 cm devant elle (2 triangles par tronçon) : la piste ne s'élargit ni ne se rétrécit. */
export function liserer(g: Builder, t: TronconRebord, couleurs: readonly [number, number]): void {
  const [ox, oz] = t.dehors;
  const P = (p: V3, part: number): V3 => [p[0] + ox * 0.1, p[1] + t.hauteur * part, p[2] + oz * 0.1];
  g.quad(P(t.a, 0.3), P(t.b, 0.3), P(t.b, 0.48), P(t.a, 0.48), couleurs[t.cote === "left" ? 0 : 1]);
}

/** Recopie les triangles du marquage (la couleur `dash` de la route), 1 cm au-dessus, dans le calque sans éclairage. */
export function marquageLumineux(route: Builder, lumineux: Builder, dash: number, couleur: number): void {
  const d = new Color(dash);
  const c = new Color(couleur);
  const marque = (i: number) => Math.abs(route.col[i]! - d.r) < 1e-4 && Math.abs(route.col[i + 1]! - d.g) < 1e-4 && Math.abs(route.col[i + 2]! - d.b) < 1e-4;
  for (let i = 0; i + 8 < route.pos.length; i += 9) {
    if (!marque(i) || !marque(i + 3) || !marque(i + 6)) continue;
    for (let k = 0; k < 9; k += 3) {
      lumineux.pos.push(route.pos[i + k]!, route.pos[i + k + 1]! + 0.012, route.pos[i + k + 2]!);
      lumineux.col.push(c.r, c.g, c.b);
    }
  }
}

/** Des flaques de néon sur la route, un bloc sur deux (lot TR6 : plus larges et plus vives, elles se lisent en roulant), en alternant de côté et de couleur ; elles suivent la surface (quatre points de la route). */
export function halosNeon(scene: Object3D, track: Track, couleurs: readonly number[]): void {
  const [pos, uv, col] = [[] as number[], [] as number[], [] as number[]];
  let n = 0;
  for (const b of track.blocks) {
    if (b.index % 2 !== 1 || b.kind === "gap" || b.cuve || b.mur || isCurve(b.kind) || b.crown !== undefined || b.steep || b.bumpy) continue;
    const side = n % 2 ? 1 : -1;
    const hw = blockHalfWidth(b, CELL / 2);
    const c = new Color(couleurs[n++ % couleurs.length]!).multiplyScalar(2.4);
    const coins: readonly (readonly [number, number, number, number])[] = [[side * hw, 0.05, 0, 0], [side * (hw - 7), 0.05, 1, 0], [side * (hw - 7), 0.95, 1, 1], [side * hw, 0.95, 0, 1]];
    const p = coins.map(([lat, q]) => onBlock(b, lat, q, 0.07));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      // Le bord de la flaque, côté rebord, est son centre : la moitié de la texture seulement.
      pos.push(...p[i]!);
      uv.push(0.5 + coins[i]![2] * 0.5, coins[i]![3]);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3)).setAttribute("uv", new Float32BufferAttribute(uv, 2)).setAttribute("color", new Float32BufferAttribute(col, 3));
  const m = new Mesh(g, new MeshBasicMaterial({ map: textureFlaque(0xffffff), vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 3;
  m.name = "neons-doux";
  m.userData.level = 1;
  scene.add(m);
}

/** La grande lune douce (bas sur l'horizon : on la voit de la voiture) et un ciel plus étoilé, à la place du petit disque. Fils du groupe du ciel. */
export function lune(ciel: Group, couleur: number, rnd: () => number): void {
  for (const o of ciel.children) if ((o as Mesh).isMesh) o.visible = false;
  const n = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const c = new Color(couleur);
  const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
  const halo = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  halo.addColorStop(0, "rgba(150,175,255,0.45)");
  halo.addColorStop(0.45, "rgba(120,150,240,0.14)");
  halo.addColorStop(1, "rgba(100,130,230,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.beginPath();
  ctx.arc(128, 128, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(150,165,215,0.45)";
  for (const [x, y, r] of [[112, 112, 12], [144, 138, 8], [122, 148, 6], [146, 106, 5]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  const disque = new Mesh(new PlaneGeometry(120, 120), new MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }));
  disque.position.set(60, 26, -45).normalize().multiplyScalar(390);
  disque.lookAt(0, 0, 0);
  disque.renderOrder = -2;
  disque.name = "lune-douce";
  disque.userData.heavy = true;
  const etoiles: number[] = [];
  for (let i = 0; i < 420; i++) {
    const t = rnd() * Math.PI * 2;
    const e = 0.04 + rnd() ** 1.6 * 0.9;
    etoiles.push(Math.cos(t) * Math.cos(e) * 400, Math.sin(e) * 400, Math.sin(t) * Math.cos(e) * 400);
  }
  const g = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(etoiles, 3));
  const points = new Points(g, new PointsMaterial({ color: 0xcdd8ff, size: 1.4, sizeAttenuation: false, fog: false, depthWrite: false, transparent: true, opacity: 0.8 }));
  points.renderOrder = -2;
  points.userData.heavy = true;
  ciel.add(disque, points);
}
