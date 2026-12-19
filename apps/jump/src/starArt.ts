import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from "three";
import type { AttemptState, Level } from "@cdj/jump-sim";
import { Art } from "./artKit";
import { BURST_SHARDS, STAR_LOOK, buildStarArt, starBob, starBurst } from "./star";

// Les étoiles de campagne (lot JCG9), **affichage seul** : une étoile dorée cernée de sombre par étoile du niveau, qui flotte et scintille tant qu'elle n'est pas prise (`AttemptState.stars` : un
// bit par étoile, gardé après une mort) et disparaît quand elle l'est, dans un anneau et huit éclats (`starBurst`) ; le ramassage est signalé par l'événement `etoile` (`events.ts`), la scène en
// garde seulement l'instant. Aucun état de jeu, aucune secousse de caméra ; `showing` faux (une lecture, un fantôme) : aucune étoile. Rien pour un niveau sans étoile (`null`).

export interface StarStats {
  /** Pour chaque étoile (ordre de `level.stars`) : visible (pas encore prise) ? et sa position dessinée (tuiles, y vers le haut). */
  visible: boolean[];
  x: number[];
  y: number[];
  /** Éclats de ramassage en cours (mesure) et ramassages vus depuis le début. */
  bursts: number;
  picked: number;
}

export interface StarArt {
  readonly stats: StarStats;
  /** Une étoile vient d'être ramassée (instant `seconds` de l'horloge de la scène) : son éclat commence. */
  collect(index: number, seconds: number): void;
  /** Met les étoiles à l'état `state` ; `showing` faux : aucune ; `animate` faux : posées, sans éclat. */
  update(state: Readonly<AttemptState>, seconds: number, animate: boolean, showing: boolean): void;
  dispose(): void;
}

/** Les étoiles d'un niveau ; `null` s'il n'en a pas. */
export function createStarArt(world: Group, level: Level): StarArt | null {
  const n = level.stars.length;
  if (n === 0) return null;
  const art = buildStarArt();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(art.pos, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(art.col, 3));
  geometry.setIndex(art.idx);
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  // L'éclat : un anneau (un disque percé) et des éclats (petits losanges), partagés ; une matière transparente par étoile (l'opacité diffère).
  const ring = new Art();
  ring.arcBand(0, 0, 0.42, 0.5, 0, Math.PI * 2, 0.06, STAR_LOOK.halo, 24);
  const ringGeometry = new BufferGeometry();
  ringGeometry.setAttribute("position", new Float32BufferAttribute(ring.pos, 3));
  ringGeometry.setAttribute("color", new Float32BufferAttribute(ring.col, 3));
  ringGeometry.setIndex(ring.idx);
  const shard = new Art();
  shard.quad([0, 0.09, 0.05, 0, 0, -0.09, -0.05, 0], 0.07, STAR_LOOK.fill);
  const shardGeometry = new BufferGeometry();
  shardGeometry.setAttribute("position", new Float32BufferAttribute(shard.pos, 3));
  shardGeometry.setAttribute("color", new Float32BufferAttribute(shard.col, 3));
  shardGeometry.setIndex(shard.idx);

  const stats: StarStats = { visible: Array(n).fill(true), x: [], y: [], bursts: 0, picked: 0 };
  const since: number[] = Array(n).fill(-Infinity);
  const bit = (k: number): number => 1 << (level.stars[k]!.id - 1);
  const stars = level.stars.map((s, k) => {
    const g = new Group();
    const home = { x: s.col + 0.5, y: -(s.row + 0.5) };
    g.position.set(home.x, home.y, 0.045);
    g.add(new Mesh(geometry, material));
    world.add(g);
    stats.x.push(home.x);
    stats.y.push(home.y);
    // L'éclat de cette étoile : l'anneau et les éclats, cachés tant qu'elle n'est pas ramassée.
    const fx = new Group();
    fx.position.set(home.x, home.y, 0.05);
    fx.visible = false;
    const ringMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
    const ringMesh = new Mesh(ringGeometry, ringMaterial);
    const shardMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
    const shards: Mesh[] = [];
    for (let i = 0; i < BURST_SHARDS; i++) {
      const m = new Mesh(shardGeometry, shardMaterial);
      m.rotation.z = (i / BURST_SHARDS) * Math.PI * 2;
      shards.push(m);
      fx.add(m);
    }
    fx.add(ringMesh);
    world.add(fx);
    return { g, fx, ringMesh, ringMaterial, shardMaterial, shards, home, k };
  });
  return {
    stats,
    collect(index, seconds) {
      if (index < 0 || index >= n) return;
      since[index] = seconds;
      stats.picked++;
    },
    update(state, seconds, animate, showing) {
      const mask = state.stars ?? 0;
      let bursts = 0;
      for (const s of stars) {
        const taken = (mask & bit(s.k)) !== 0;
        const shown = showing && !taken;
        stats.visible[s.k] = shown;
        s.g.visible = shown;
        if (shown) {
          const b = starBob(seconds, s.k, animate);
          s.g.position.y = s.home.y + b.dy;
          s.g.scale.set(b.scale, b.scale, 1);
          stats.y[s.k] = s.g.position.y;
          since[s.k] = -Infinity; // une étoile qui revient (nouvel essai) repart sans éclat
        }
        const pose = showing && taken ? starBurst(seconds - since[s.k]!, animate) : null;
        s.fx.visible = pose !== null;
        if (pose) {
          bursts++;
          s.ringMesh.scale.set(pose.ringScale, pose.ringScale, 1);
          s.ringMaterial.opacity = pose.ringOpacity;
          s.shardMaterial.opacity = pose.shardOpacity;
          for (let i = 0; i < s.shards.length; i++) {
            const a = (i / s.shards.length) * Math.PI * 2 + Math.PI / 2;
            const m = s.shards[i]!;
            m.position.set(Math.cos(a) * pose.shardDistance, Math.sin(a) * pose.shardDistance, 0);
          }
        }
      }
      stats.bursts = bursts;
    },
    dispose() {
      geometry.dispose();
      ringGeometry.dispose();
      shardGeometry.dispose();
      material.dispose();
      for (const s of stars) {
        s.ringMaterial.dispose();
        s.shardMaterial.dispose();
      }
    },
  };
}
