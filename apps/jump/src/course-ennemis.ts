import { BufferGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, AdditiveBlending, Vector3 } from "three";
import { BOULDER_SIZE, CHAIN_DELAY, CHAIN_STEP, ENEMY_ALIVE, HAZARD_WARN_TICKS, UNITS_PER_TILE, boulderAges, cycleAt, enemyAt, sectionClock, type AttemptState, type Level, type Patroller } from "@cdj/jump-sim";
import type { Art } from "./artKit";
import { ENEMY_TILES, drawnAges, squashShape } from "./cannon";
import { buildGlowArt } from "./cannonSkins";
import { BEAST_LOOKS, buildBoulderArt, buildChainTileArt, buildFlyerArt, buildHatchArt, buildHopperArt, buildSpikyArt, buildWingArt } from "./ennemiSkins";
import type { ThemeName } from "./themes";

// Les volants, sauteurs, épineux, boulets qui roulent et sols qui s'effondrent (lot JM3), **affichage seul** : tout vient de la simulation (`enemyAt`, `boulderAges`, `AttemptState.chains`), rien n'est
// recalculé à part. Chaque piqué, bond et lâcher s'annonce `HAZARD_WARN_TICKS` pas avant : le volant et le sauteur tremblent et se ramassent sur eux-mêmes, la trappe du boulet s'allume.
// **Aucune secousse de caméra.** Chargé à la demande par `main.ts` (`course-` : hors du premier chargement).

const T = UNITS_PER_TILE;
const Z_CHAIN = 0.05;
const Z_HATCH = 0.06;
const Z_GLOW = 0.07;
const Z_ENEMY = 0.14;
const Z_BOULDER = 0.15;
/** Durée (pas) pendant laquelle une tuile qui vient de tomber est encore dessinée, en train de chuter. */
const FALL_TICKS = 24;

export interface BeastStats {
  /** Par patrouilleur d'une sorte nouvelle (indice dans `Level.patrollers`, les autres : `null`) : dessiné ?, centre du bas (tuiles, y vers le bas), annonce (0 à 1). */
  enemies: ({ kind: NonNullable<Patroller["kind"]>; visible: boolean; x: number; y: number; warn: number } | null)[];
  /** Les boulets qui roulent dessinés à la dernière image (centre, tuiles). */
  boulders: { boulder: number; x: number; y: number; age: number }[];
  /** Par point de lâcher : l'annonce (0 à 1). */
  releaseWarn: number[];
  /** Par chaîne, par tuile : 0 intacte, 1 en train de craquer, 2 en chute, 3 partie. */
  chains: number[][];
  opacity: number;
}

export interface BeastArt {
  readonly stats: BeastStats;
  squash(index: number, clock: number): void;
  update(prev: Readonly<AttemptState>, state: Readonly<AttemptState>, alpha: number, fade: number, clock: number, animate: boolean): void;
}

const geometryOf = (art: Art): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(art.pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(art.col, 3));
  g.setIndex(art.idx);
  return g;
};

/** L'annonce (0 à 1) d'un élément dont le cycle repart à la position 0. */
const warnOf = (q: number, cycle: number): number => (q >= cycle - HAZARD_WARN_TICKS ? (q - (cycle - HAZARD_WARN_TICKS) + 1) / HAZARD_WARN_TICKS : 0);

export function createBeastArt(world: Group, level: Level, theme: ThemeName, hitbox = false): BeastArt | null {
  const beasts = level.patrollers.map((p, i) => ({ p, i })).filter((e) => e.p.kind);
  if (beasts.length === 0 && level.boulders.length === 0 && level.chains.length === 0) return null;
  const look = BEAST_LOOKS[theme];
  const solid = new MeshBasicMaterial({ vertexColors: true });
  const glowMats: MeshBasicMaterial[] = [];
  const glowGeometry = geometryOf(buildGlowArt());
  const glow = (color: number, x: number, y: number): { mesh: Mesh; mat: MeshBasicMaterial } => {
    const mat = new MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 });
    const mesh = new Mesh(glowGeometry, mat);
    mesh.position.set(x, y, Z_GLOW);
    mesh.visible = false;
    world.add(mesh);
    glowMats.push(mat);
    return { mesh, mat };
  };
  const loop = (size: number): LineLoop => {
    const h = size / 2;
    const l = new LineLoop(new BufferGeometry().setFromPoints([new Vector3(-h, -h, 0), new Vector3(h, -h, 0), new Vector3(h, h, 0), new Vector3(-h, h, 0)]), new LineBasicMaterial({ color: 0x00ff66 }));
    l.position.z = 0.5;
    l.visible = false;
    world.add(l);
    return l;
  };

  const flyer = beasts.some((e) => e.p.kind === "volant" || e.p.kind === "pique") ? { body: geometryOf(buildFlyerArt(look)), wing: geometryOf(buildWingArt(look)) } : null;
  const hopper = beasts.some((e) => e.p.kind === "sauteur") ? geometryOf(buildHopperArt(look)) : null;
  const spiky = beasts.some((e) => e.p.kind === "epineux") ? geometryOf(buildSpikyArt(look)) : null;
  const enemies = beasts.map(({ p, i }) => {
    const group = new Group();
    const body = new Group();
    const wings: Mesh[] = [];
    if (p.kind === "sauteur") body.add(new Mesh(hopper!, solid));
    else if (p.kind === "epineux") body.add(new Mesh(spiky!, solid));
    else {
      body.add(new Mesh(flyer!.body, solid));
      for (const side of [-1, 1]) {
        const w = new Mesh(flyer!.wing, solid);
        w.scale.x = side;
        w.position.y = ENEMY_TILES * 0.55;
        wings.push(w);
        body.add(w);
      }
    }
    group.add(body);
    world.add(group);
    return { p, i, group, body, wings, hit: hitbox ? loop(ENEMY_TILES) : null, squashedAt: -1 };
  });

  // ——— Les boulets qui roulent : une trappe visible au point de lâcher, une réserve de dessins par lâcher ———
  const hatchGeometry = level.boulders.length > 0 ? geometryOf(buildHatchArt(look)) : null;
  const boulderGeometry = level.boulders.length > 0 ? geometryOf(buildBoulderArt(look)) : null;
  const releases = level.boulders.map((b) => {
    const hatch = new Mesh(hatchGeometry!, solid);
    hatch.position.set(b.col + 0.5, -(b.row + 0.5), Z_HATCH);
    if (b.ceil) hatch.scale.y = -1;
    world.add(hatch);
    const light = glow(look.glow, b.col + 0.5, -(b.row + 0.5));
    const size = Math.max(1, Math.ceil(b.flight / b.cycle));
    const pool = Array.from({ length: size }, () => {
      const m = new Mesh(boulderGeometry!, solid);
      m.visible = false;
      world.add(m);
      return m;
    });
    const hits = hitbox ? Array.from({ length: size }, () => loop(BOULDER_SIZE / T)) : [];
    return { b, light, pool, hits };
  });

  // ——— Les sols en chaîne : un dessin par tuile (hors du maillage fixe des blocs) ———
  const tileGeometry = level.chains.length > 0 ? geometryOf(buildChainTileArt(look)) : null;
  const chains = level.chains.map((c) =>
    c.tiles.map((cell) => {
      const m = new Mesh(tileGeometry!, solid);
      m.position.set(cell.col + 0.5, -(cell.row + 0.5), Z_CHAIN);
      world.add(m);
      return { m, cell };
    }),
  );

  const stats: BeastStats = {
    enemies: level.patrollers.map(() => null),
    boulders: [],
    releaseWarn: level.boulders.map(() => 0),
    chains: level.chains.map((c) => c.tiles.map(() => 0)),
    opacity: 1,
  };
  let fade = 1;
  return {
    stats,
    squash(index, clock) {
      const e = enemies.find((x) => x.i === index);
      if (e) e.squashedAt = clock;
    },
    update(prev, state, alpha, nextFade, clock, animate) {
      const v = Math.max(0, Math.min(1, nextFade));
      if (v !== fade) {
        fade = v;
        solid.transparent = v < 1;
        solid.opacity = v;
        stats.opacity = v;
      }
      const delta = state.time - prev.time;
      for (const e of enemies) {
        const { p, i } = e;
        const alive = !state.enemies || state.enemies[i] === ENEMY_ALIVE;
        const a = enemyAt(level, prev.sections, prev.time, i);
        const b = enemyAt(level, state.sections, state.time, i);
        const far = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > T || delta !== 1;
        const x = (far ? b.x : a.x + (b.x - a.x) * alpha) / T;
        const y = (far ? b.y : a.y + (b.y - a.y) * alpha) / T;
        const phase = sectionClock(level, state.sections, state.time, p.section);
        const q = cycleAt(p, phase);
        const warn = p.kind === "pique" || p.kind === "sauteur" ? warnOf(q, p.cycle) : 0;
        let sx = 1;
        let sy = 1;
        let visible = alive;
        if (!alive) {
          const shape = squashShape(e.squashedAt < 0 ? Infinity : clock - e.squashedAt, animate);
          visible = shape.visible;
          sx = shape.sx;
          sy = shape.sy;
        } else {
          e.squashedAt = -1;
          // L'annonce : il se ramasse (le sauteur) ou se hérisse (le volant) de plus en plus, et frémit.
          if (p.kind === "sauteur") {
            sx = 1 + 0.25 * warn;
            sy = 1 - 0.35 * warn;
          }
        }
        const shake = alive && animate && warn > 0 ? Math.sin(q * 1.9) * 0.05 * warn : 0;
        const ceil = p.ceil === 1;
        e.group.visible = visible;
        e.group.position.set(x + ENEMY_TILES / 2 + shake, ceil ? -y : -(y + ENEMY_TILES), Z_ENEMY);
        e.group.scale.y = ceil ? -1 : 1;
        e.body.scale.set(sx, sy, 1);
        // Les ailes (ou les pales) : repliées en l'air pendant le piqué, battantes sinon ; l'annonce les lève.
        const flap = animate ? Math.sin(clock * 16 + i) : 0;
        e.wings.forEach((w, k) => (w.rotation.z = (k === 0 ? -1 : 1) * (0.35 * flap + 0.7 * warn)));
        stats.enemies[i] = { kind: p.kind!, visible, x: x + ENEMY_TILES / 2, y: y + ENEMY_TILES, warn };
        if (e.hit) {
          e.hit.visible = alive;
          e.hit.position.set(x + ENEMY_TILES / 2, -(y + ENEMY_TILES / 2), 0.5);
        }
      }

      stats.boulders.length = 0;
      releases.forEach(({ b, light, pool, hits }, n) => {
        const phase = sectionClock(level, state.sections, state.time, b.section);
        const warn = warnOf(cycleAt(b, phase), b.cycle);
        stats.releaseWarn[n] = warn;
        light.mesh.visible = warn > 0;
        const radius = 0.2 + 0.4 * warn;
        light.mesh.scale.set(radius, radius, 1);
        light.mat.opacity = (0.25 + 0.65 * warn) * v;
        const ages = drawnAges(boulderAges(b, phase), delta, alpha);
        pool.forEach((m, k) => {
          const age = ages[k];
          m.visible = age !== undefined;
          if (hits[k]) hits[k]!.visible = age !== undefined;
          if (age === undefined) return;
          // La course est un tableau d'une position par pas : entre deux pas, on interpole.
          const i0 = Math.min(b.flight - 1, Math.floor(age));
          const i1 = Math.min(b.flight - 1, i0 + 1);
          const f = age - i0;
          const x = (b.path[2 * i0]! + (b.path[2 * i1]! - b.path[2 * i0]!) * f + BOULDER_SIZE / 2) / T;
          const y = (b.path[2 * i0 + 1]! + (b.path[2 * i1 + 1]! - b.path[2 * i0 + 1]!) * f + BOULDER_SIZE / 2) / T;
          m.position.set(x, -y, Z_BOULDER);
          m.rotation.z = animate ? -(x - b.col) * (2 / (BOULDER_SIZE / T)) * (b.ceil ? -1 : 1) : 0;
          hits[k]?.position.set(x, -y, 0.5);
          stats.boulders.push({ boulder: n, x, y, age });
        });
      });

      chains.forEach((tiles, n) => {
        const age = state.chains?.[n] ?? 0;
        tiles.forEach(({ m, cell }, k) => {
          const since = age === 0 ? -1 : age - (CHAIN_DELAY + k * CHAIN_STEP);
          const status = age === 0 ? 0 : since < 0 ? 1 : since < FALL_TICKS ? 2 : 3;
          stats.chains[n]![k] = status;
          m.visible = status < 2 || (status === 2 && animate);
          const shake = status === 1 && animate ? Math.sin((age + k * 3) * 2.1) * 0.035 : 0;
          const t = status === 2 ? (since + alpha) / FALL_TICKS : 0;
          m.position.set(cell.col + 0.5 + shake, -(cell.row + 0.5) - 2.2 * t * t, Z_CHAIN);
          m.scale.set(1 - 0.4 * t, 1 - 0.4 * t, 1);
        });
      });
    },
  };
}
