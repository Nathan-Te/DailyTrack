import {
  UNITS_PER_TILE,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  isSpikeTile,
  spikeBox,
  type Level,
} from "@cdj/jump-sim";
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Line, LineBasicMaterial, LineLoop, LineSegments, Sprite, SpriteMaterial, Vector3, type Group } from "three";
import type { SLOW_DEBUG, SlowDebugPath } from "./slowRoute";
import type { beltRuns, iceRuns } from "./surfaceArt";

// Le dessin de débogage posé sur le niveau (`?debug`) : boîtes justes, sections, surfaces, limites des morceaux, trajets des portions dures. Lot DA5 : sorti de `scene.ts` et chargé à la demande,
// un joueur ne le télécharge plus ; le dessin est le même.

/** Un morceau du niveau du jour, dessiné en `?debug`. */
export interface PieceMark {
  col0: number;
  col1: number;
  /** Rangée du sol de son palier d'entrée : l'étiquette se pose au-dessus. */
  row: number;
  label: string;
}

/** Étiquette de texte (sprite, sans éclairage) : `height` tuiles de haut. Affichage de debug seulement. */
function textSprite(text: string, height: number): Sprite {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = "600 40px system-ui, sans-serif";
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  canvas.width = w;
  canvas.height = 56;
  ctx.font = font;
  ctx.fillStyle = "rgba(11, 16, 32, 0.78)";
  ctx.fillRect(0, 0, w, 56);
  ctx.fillStyle = "#ffd22e";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 12, 29);
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.scale.set((height * w) / 56, height, 1);
  return sprite;
}

export interface EssaiOptions {
  hitbox: boolean;
  pieces?: readonly PieceMark[];
  slowDebug?: readonly SlowDebugPath[];
  /** Prêtés par la scène : les importer d'ici redécouperait le premier chargement. */
  outils: { beltRuns: typeof beltRuns; iceRuns: typeof iceRuns; SLOW_DEBUG: typeof SLOW_DEBUG };
}

/** Ce que la scène déplace à chaque image : la boîte du personnage et celles des scies (vides sans `hitbox`). */
export interface EssaiArt {
  joueur: LineSegments | null;
  scies: LineLoop[];
}

const T = UNITS_PER_TILE;

/** Boîte [x, x + w] × [y, y + h] de la simulation (unités, y vers le bas) → quatre segments (tuiles, y vers le haut). */
function boxSegments(out: number[], x: number, y: number, w: number, h: number): void {
  const a = x / T;
  const b = (x + w) / T;
  const c = -y / T;
  const d = -(y + h) / T;
  out.push(a, c, 0, b, c, 0, b, c, 0, b, d, 0, b, d, 0, a, d, 0, a, d, 0, a, c, 0);
}

function circlePoints(r: number, n = 40): Vector3[] {
  const pts: Vector3[] = [];
  for (let i = 0; i < n; i++) pts.push(new Vector3(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, 0));
  return pts;
}

export function createEssaiArt(world: Group, level: Level, options: EssaiOptions): EssaiArt {
  const W = level.width;
  const { beltRuns, iceRuns, SLOW_DEBUG } = options.outils;
  // ——— ?debug&hitbox : boîtes « justes » (personnage, pics réduits, disques mortels), sections ———
  const debugColor = 0x00ff66;
  let joueur: LineSegments | null = null;
  const scies: LineLoop[] = [];
  if (options.hitbox) {
    const seg: number[] = [];
    for (let row = 0; row < level.height; row++) {
      for (let col = 0; col < W; col++) {
        const t = level.tiles[row * W + col]!;
        if (!isSpikeTile(t)) continue;
        const b = spikeBox(t, col, row);
        boxSegments(seg, b.x, b.y, b.w, b.h);
      }
    }
    for (const s of level.sections) {
      seg.push(s.c0, 0, 0, s.c0, -level.height, 0);
      if (s.c1 + 1 < W) seg.push(s.c1 + 1, 0, 0, s.c1 + 1, -level.height, 0);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(seg, 3));
    const hb = new LineSegments(g, new LineBasicMaterial({ color: debugColor }));
    hb.position.z = 0.5;
    world.add(hb);
    // Lot 11 : les surfaces en surimpression — tapis roulants (cadre de la face du dessus et un chevron par tuile, dans le sens du tapis) et
    // glace (liseré le long de la face du dessus et un losange par tuile). Cyan et bleu pâle : jamais le vert des boîtes ni le rouge des dangers.
    const beltSeg: number[] = [];
    for (const r of beltRuns(level)) {
      const x0 = r.col0;
      const x1 = r.col1 + 1;
      const y = -r.row;
      beltSeg.push(x0, y, 0, x1, y, 0, x1, y, 0, x1, y - 0.2, 0, x1, y - 0.2, 0, x0, y - 0.2, 0, x0, y - 0.2, 0, x0, y, 0);
      for (let c = r.col0; c <= r.col1; c++) beltSeg.push(c + 0.5 - r.dir * 0.12, y - 0.19, 0, c + 0.5 + r.dir * 0.12, y - 0.1, 0, c + 0.5 + r.dir * 0.12, y - 0.1, 0, c + 0.5 - r.dir * 0.12, y - 0.01, 0);
    }
    const iceSeg: number[] = [];
    for (const r of iceRuns(level)) {
      const y = -r.row;
      iceSeg.push(r.col0, y, 0, r.col1 + 1, y, 0, r.col0, y - 0.06, 0, r.col1 + 1, y - 0.06, 0);
      for (let c = r.col0; c <= r.col1; c++) iceSeg.push(c + 0.5, y - 0.02, 0, c + 0.6, y - 0.12, 0, c + 0.6, y - 0.12, 0, c + 0.5, y - 0.22, 0, c + 0.5, y - 0.22, 0, c + 0.4, y - 0.12, 0, c + 0.4, y - 0.12, 0, c + 0.5, y - 0.02, 0);
    }
    for (const [seg, color] of [[beltSeg, 0x00e5ff], [iceSeg, 0xb0f0ff]] as const) {
      if (seg.length === 0) continue;
      const sg = new BufferGeometry();
      sg.setAttribute("position", new Float32BufferAttribute(seg, 3));
      const lines = new LineSegments(sg, new LineBasicMaterial({ color }));
      lines.position.z = 0.5;
      world.add(lines);
    }
    const pg = new BufferGeometry();
    const ps: number[] = [];
    boxSegments(ps, 0, 0, PLAYER_WIDTH, PLAYER_HEIGHT);
    pg.setAttribute("position", new Float32BufferAttribute(ps, 3));
    joueur = new LineSegments(pg, new LineBasicMaterial({ color: debugColor }));
    joueur.position.z = 0.5;
    world.add(joueur);
    for (const saw of level.saws) {
      const loop = new LineLoop(new BufferGeometry().setFromPoints(circlePoints(saw.radius / T)), new LineBasicMaterial({ color: debugColor }));
      loop.position.z = 0.5;
      world.add(loop);
      scies.push(loop);
    }
  }

  // ——— Lot 5, ?debug : limites des morceaux du niveau du jour, avec leur identifiant, leur variante et leur exigence ———
  if (options.pieces && options.pieces.length > 0) {
    const seg: number[] = [];
    for (const p of options.pieces) seg.push(p.col0, 0, 0, p.col0, -level.height, 0, p.col1 + 1, 0, 0, p.col1 + 1, -level.height, 0);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(seg, 3));
    const lines = new LineSegments(g, new LineBasicMaterial({ color: 0xffd22e, transparent: true, opacity: 0.7 }));
    lines.position.z = 0.55;
    world.add(lines);
    for (const p of options.pieces) {
      const label = textSprite(p.label, 0.8);
      label.position.set(p.col0 + 0.2 + label.scale.x / 2, -(p.row - 4.6), 0.6);
      world.add(label);
    }
  }

  // ——— Lot 16, ?debug : les deux trajets de chaque portion dure (rapide en cyan, lent en crème) et leurs temps ———
  if (options.slowDebug) {
    for (const d of options.slowDebug) {
      for (const [points, color] of [
        [d.fast, SLOW_DEBUG.fast],
        [d.slow, SLOW_DEBUG.slow],
      ] as const) {
        if (points.length < 2) continue;
        const line = new Line(new BufferGeometry().setFromPoints(points.map((p) => new Vector3(p.x, -p.y, 0.58))), new LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
        world.add(line);
      }
      const label = textSprite(d.label, 0.7);
      label.position.set(d.at.x + label.scale.x / 2, -d.at.y, 0.6);
      world.add(label);
    }
  }
  return { joueur, scies };
}
