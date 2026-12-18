import { BufferGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { ATTEMPT_DEAD, DART_COUNT, DART_SIZE, PLAYER_HEIGHT, PLAYER_WIDTH, TILE_QUICKSAND, UNITS_PER_TILE, sectionClock, statueDartAges, whirlBox, type AttemptState, type Level } from "@cdj/jump-sim";
import { Art } from "./artKit";
import { cannonQ, warnAt } from "./cannon";
import { dartAngle, dartCenter, sinkHeight } from "./desert";
import { HAZARD, HAZARD_OUTLINE } from "./themes";

// Les sables mouvants, les tourbillons, les statues et leurs dards (lot JC2), **affichage seul** : l'état vient de la simulation (`AttemptState.sink`, `whirlBox`, `statueDartAges`),
// jamais recalculé à part. **Aucune secousse de caméra** (règle du lot 14). Dans le carnage (lot 17), les éléments à horloge (tourbillons, lueurs, dards) sont estompés à `fade`.
// Le scorpion est un patrouilleur : il est dessiné avec eux (`course-canons.ts`, `scorpionArt.ts`).

const T = UNITS_PER_TILE;
/** Profondeurs : le sable et la statue au-dessus des tuiles, le tourbillon derrière le personnage (z 0,2), les dards sous lui, le sable qui l'engloutit devant. */
const Z_SAND = 0.06;
const Z_STATUE = 0.065;
const Z_GLOW = 0.075;
const Z_WHIRL = 0.1;
const Z_DART = 0.15;
const Z_SINK = 0.25;

// Un ocre orangé, franchement à part du grès des blocs, où le jaune du personnage se lit encore (3:1) : des vagues claires et une surface bosselée disent que ce sol n'est pas de la pierre.
const SAND = { top: 0x9c6620, deep: 0x5a3610, ripple: 0xf0c878, mound: 0x9c6620 };
const STONE = { face: 0xc9a472, rim: 0x4a2e18, shade: 0x8a6a44, mouth: 0x2a180c };
const WIND = 0x7a4318;
const TOTEM = { teal: 0x2f7f86, ochre: 0xe0a030, clay: 0xb5532a };
const FIRE = { orange: 0xff9a28, core: 0xffe680 };
/** L'annonce d'une statue : une lueur neutre et croissante, jamais rouge. */
const GLOW = HAZARD;
/** Les bandes d'un tourbillon et leur vitesse de montée (tuiles par seconde). */
const BANDS_PER_TILE = 1;
const BAND_SPEED = 2.4;

export interface DesertStats {
  /** La hauteur de sable (tuiles) dessinée devant le personnage (0 : hors du sable). */
  sink: number;
  /** Les tourbillons dessinés : le coin haut-gauche et la taille (tuiles, y vers le bas). */
  whirls: { x: number; y: number; w: number; h: number }[];
  /** Pour chaque statue : l'avertissement (0 à 1). */
  warn: number[];
  /** Les dards dessinés à la dernière image : la statue, le centre (tuiles, y vers le bas) et l'âge dessiné (pas). */
  darts: { statue: number; x: number; y: number; age: number }[];
  opacity: number;
}

export interface DesertArt {
  readonly stats: DesertStats;
  update(prev: Readonly<AttemptState>, state: Readonly<AttemptState>, alpha: number, fade: number, clock: number, animate: boolean): void;
}

const geometryOf = (art: Art): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(art.pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(art.col, 3));
  g.setIndex(art.idx);
  return g;
};

/** La surface des sables mouvants : toutes les tuiles `%` du niveau en un seul dessin (des vagues claires, un sable plus sombre en profondeur). */
export function buildQuicksandArt(level: Pick<Level, "width" | "height" | "tiles">): Art {
  const a = new Art();
  for (let row = 0; row < level.height; row++) {
    for (let col = 0; col < level.width; col++) {
      if (level.tiles[row * level.width + col] !== TILE_QUICKSAND) continue;
      const x = col;
      const y = -row;
      // Deux vagues par tuile, en zigzag continu d'une tuile à l'autre, et deux bosses en surface : la matière se lit sans rien animer.
      for (const [dy, t] of [[-0.14, 0.06], [-0.42, 0.045]] as const) {
        for (let k = 0; k < 4; k++) {
          const x0 = x + k / 4;
          const y0 = y + dy + (k % 2 === 0 ? 0 : 0.07);
          const y1 = y + dy + (k % 2 === 0 ? 0.07 : 0);
          a.quad([x0, y0, x0 + 0.25, y1, x0 + 0.25, y1 + t, x0, y0 + t], 0.002, SAND.ripple);
        }
      }
      a.rect(x, y - 0.6, x + 1, y, 0.001, [SAND.deep, SAND.deep, SAND.top, SAND.top]);
      a.rect(x, y - 1, x + 1, y - 0.6, 0.001, SAND.deep);
      for (const dx of [0.25, 0.75]) a.half(x + dx, y, 0.1, 0.001, SAND.top, 8);
    }
  }
  return a;
}

/** La face d'un totem tourné vers +x, centrée sur sa tuile : plumes au sommet, bandeaux peints, grands yeux, gueule d'où part la boule de feu. */
export function buildStatueArt(): Art {
  const a = new Art();
  // Les plumes (au-dessus de la tuile) : cernées, puis peintes.
  for (const [x, dx, h, c] of [[-0.26, -0.05, 0.2, TOTEM.teal], [0, 0, 0.3, TOTEM.ochre], [0.26, 0.05, 0.2, TOTEM.teal]] as const) {
    a.quad([x - 0.12, 0.45, x + 0.12, 0.45, x + dx, 0.47 + h + 0.03, x + dx, 0.47 + h + 0.03], 0, STONE.rim);
    a.quad([x - 0.09, 0.46, x + 0.09, 0.46, x + dx, 0.47 + h, x + dx, 0.47 + h], 0.0005, c);
  }
  a.rect(-0.47, -0.47, 0.47, 0.47, 0, STONE.rim);
  a.rect(-0.42, -0.42, 0.42, 0.42, 0.001, STONE.face);
  // Le bandeau du front, avec ses carrés d'ocre, et le bas du visage rayé.
  a.rect(-0.42, 0.3, 0.42, 0.42, 0.002, TOTEM.clay);
  for (const x of [-0.32, -0.12, 0.08, 0.28]) a.rect(x, 0.33, x + 0.1, 0.39, 0.003, TOTEM.ochre);
  a.rect(-0.42, -0.42, 0.42, -0.3, 0.002, TOTEM.teal);
  a.rect(-0.42, -0.3, 0.42, -0.24, 0.002, TOTEM.ochre);
  // Les yeux, ronds et fixes, regardant vers le tir ; les sourcils.
  for (const x of [-0.17, 0.11]) {
    a.disc(x, 0.13, 0.1, 0.003, 0xfff6e0, 10);
    a.disc(x + 0.03, 0.13, 0.05, 0.004, STONE.mouth, 8);
    a.rect(x - 0.12, 0.22, x + 0.12, 0.25, 0.004, STONE.mouth);
  }
  // La gueule ouverte sur le bord, d'où part la boule.
  a.rect(0.2, -0.16, 0.5, 0.0, 0.004, STONE.mouth);
  return a;
}

/** Une boule de feu tournée vers +x, centrée en (0, 0) : un cœur jaune dans une flamme orange cernée de sombre, et sa traîne. Le disque rouge tient dans sa boîte mortelle (`DART_SIZE`). */
export function buildDartArt(): Art {
  const a = new Art();
  const h = DART_SIZE / T / 2;
  // La traîne : deux langues qui s'effilent derrière, cernées puis rouges puis oranges.
  a.quad([0, h + 0.06, -0.5, 0.02, -0.5, -0.02, 0, -h - 0.06], 0, HAZARD_OUTLINE);
  a.quad([0, h + 0.02, -0.44, 0.01, -0.44, -0.01, 0, -h - 0.02], 0.001, HAZARD);
  a.quad([0, h * 0.6, -0.28, 0.005, -0.28, -0.005, 0, -h * 0.6], 0.002, FIRE.orange);
  a.disc(0, 0, h + 0.06, 0.003, HAZARD_OUTLINE, 14);
  a.disc(0, 0, h + 0.02, 0.004, HAZARD, 14);
  a.disc(0.01, 0, h * 0.68, 0.005, FIRE.orange, 12);
  a.disc(0.03, 0, h * 0.36, 0.006, FIRE.core, 10);
  return a;
}

/** Une bande d'un tourbillon, large de 1 (mise à l'échelle) : un arc aplati, écrit comme une suite de segments. */
function buildBandArt(): Art {
  const a = new Art();
  const n = 8;
  const at = (k: number): [number, number] => {
    const u = k / n;
    return [u - 0.5, -Math.sin(u * Math.PI) * 0.16 + (u - 0.5) * 0.22];
  };
  for (let k = 0; k < n; k++) {
    const [x0, y0] = at(k);
    const [x1, y1] = at(k + 1);
    const t = 0.035 + 0.05 * Math.sin(((k + 0.5) / n) * Math.PI);
    a.quad([x0, y0, x1, y1, x1, y1 + t, x0, y0 + t], 0, WIND);
  }
  return a;
}

/** Le bourrelet de sable devant le personnage enfoncé, haut de 1 et large de 1 (mis à l'échelle), posé sur ses pieds. */
function buildSinkArt(): Art {
  const a = new Art();
  a.quad([-0.5, 0, 0.5, 0, 0.34, 1, -0.34, 1], 0.001, SAND.mound);
  a.quad([-0.34, 0.86, 0.34, 0.86, 0.34, 1, -0.34, 1], 0.002, SAND.ripple);
  return a;
}

/** Les sables, les tourbillons et les statues d'un niveau ; `null` s'il n'en a pas. */
export function createDesertArt(world: Group, level: Level, hitbox = false): DesertArt | null {
  if (!level.sand && level.whirls.length === 0 && level.statues.length === 0) return null;
  const solid = new MeshBasicMaterial({ vertexColors: true });
  const dartMat = new MeshBasicMaterial({ vertexColors: true });
  const windMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0.75 });
  const veilMat = new MeshBasicMaterial({ color: WIND, transparent: true, depthWrite: false, opacity: 0.14 });

  if (level.sand) {
    const surface = new Mesh(geometryOf(buildQuicksandArt(level)), solid);
    surface.position.z = Z_SAND;
    world.add(surface);
  }

  // ——— Le sable qui engloutit le personnage ———
  const sink = new Mesh(geometryOf(buildSinkArt()), solid);
  sink.visible = false;
  world.add(sink);

  // ——— Les tourbillons : un voile à la forme de la colonne et des bandes qui montent ———
  const bandGeometry = geometryOf(buildBandArt());
  const veil = new Art();
  veil.rect(0, 0, 1, 1, 0, 0xffffff);
  const veilGeometry = geometryOf(veil);
  const whirls = level.whirls.map((w) => {
    const height = w.r1 - w.r0 + 1;
    const group = new Group();
    const back = new Mesh(veilGeometry, veilMat);
    const bands = Array.from({ length: height * BANDS_PER_TILE }, () => new Mesh(bandGeometry, windMat));
    group.add(back, ...bands);
    group.position.z = Z_WHIRL;
    world.add(group);
    return { group, back, bands, height };
  });

  // ——— Les statues : leur face sur leur bloc, tournée du côté du tir, et la lueur de la gueule ———
  const statueGeometry = geometryOf(buildStatueArt());
  const glowArt = new Art();
  glowArt.disc(0, 0, 1, 0, 0xffffff, 12);
  const glowGeometry = geometryOf(glowArt);
  const glows = level.statues.map((c) => {
    const face = new Mesh(statueGeometry, solid);
    face.position.set(c.col + 0.5, -(c.row + 0.5), Z_STATUE);
    if (c.dir === "g") face.scale.x = -1;
    const mat = new MeshBasicMaterial({ color: GLOW, transparent: true, depthWrite: false, opacity: 0 });
    const glow = new Mesh(glowGeometry, mat);
    glow.position.set(c.col + 0.5 + (c.dir === "d" ? 0.46 : -0.46), -(c.row + 0.5), Z_GLOW);
    glow.visible = false;
    world.add(face, glow);
    return { glow, mat };
  });

  // ——— Les dards : une réserve par statue (jamais d'objet créé en jeu) ———
  const dartGeometry = geometryOf(buildDartArt());
  const pool = level.statues.map((c) =>
    Array.from({ length: DART_COUNT * Math.max(1, Math.ceil(c.flight / c.cycle)) }, () => {
      const m = new Mesh(dartGeometry, dartMat);
      m.visible = false;
      world.add(m);
      return m;
    }),
  );

  const hits: LineLoop[][] = [];
  if (hitbox) {
    const h = DART_SIZE / T / 2;
    for (const dards of pool) {
      hits.push(
        dards.map(() => {
          const loop = new LineLoop(new BufferGeometry().setFromPoints([new Vector3(-h, -h, 0), new Vector3(h, -h, 0), new Vector3(h, h, 0), new Vector3(-h, h, 0)]), new LineBasicMaterial({ color: 0x00ff66 }));
          loop.position.z = 0.5;
          loop.visible = false;
          world.add(loop);
          return loop;
        }),
      );
    }
  }

  const stats: DesertStats = { sink: 0, whirls: [], warn: level.statues.map(() => 0), darts: [], opacity: 1 };
  let fade = 1;
  return {
    stats,
    update(prev, state, alpha, nextFade, clock, animate) {
      const v = Math.max(0, Math.min(1, nextFade));
      if (v !== fade) {
        fade = v;
        dartMat.transparent = v < 1;
        dartMat.opacity = v;
        windMat.opacity = 0.75 * v;
        veilMat.opacity = 0.14 * v;
        stats.opacity = v;
      }
      const delta = state.time - prev.time;

      // Le sable devant le personnage : la hauteur dit le temps qu'il reste.
      const height = sinkHeight(state.sink ?? 0);
      stats.sink = height;
      sink.visible = height > 0 && state.status !== ATTEMPT_DEAD;
      if (sink.visible) {
        const far = delta !== 1;
        const x = (far ? state.player.x : prev.player.x + (state.player.x - prev.player.x) * alpha) / T;
        const y = state.player.y / T;
        sink.position.set(x + PLAYER_WIDTH / T / 2, -(y + PLAYER_HEIGHT / T), Z_SINK);
        sink.scale.set((PLAYER_WIDTH / T) * 1.7, height, 1);
      }

      stats.whirls.length = 0;
      level.whirls.forEach((w, i) => {
        const u = whirls[i]!;
        const b = whirlBox(w, sectionClock(level, state.sections, state.time, w.section));
        const a = whirlBox(w, sectionClock(level, prev.sections, prev.time, w.section));
        const x = (delta === 1 ? a.x + (b.x - a.x) * alpha : b.x) / T;
        const width = b.w / T;
        const bottom = -(b.y + b.h) / T;
        u.group.position.set(x, bottom, Z_WHIRL);
        u.back.scale.set(width, u.height, 1);
        u.bands.forEach((band, k) => {
          // La bande monte et recommence en bas ; sans mouvement, elles restent réparties sur la colonne.
          const rise = (k / BANDS_PER_TILE + (animate ? clock * BAND_SPEED : 0)) % u.height;
          band.position.set(width / 2, rise, 0.001);
          band.scale.set(width * (0.65 + 0.35 * (rise / u.height)), 1, 1);
        });
        stats.whirls.push({ x, y: b.y / T, w: width, h: b.h / T });
      });

      stats.darts.length = 0;
      level.statues.forEach((c, i) => {
        const phase = sectionClock(level, state.sections, state.time, c.section);
        const warn = warnAt(c.cycle, cannonQ(c, phase));
        stats.warn[i] = warn;
        const g = glows[i]!;
        g.glow.visible = warn > 0;
        g.glow.scale.setScalar(0.08 + 0.24 * warn);
        g.mat.opacity = (0.3 + 0.6 * warn) * v;
        const ages = statueDartAges(level, state.sections, state.time, i);
        const back = delta === 1 ? 1 - Math.max(0, Math.min(1, alpha)) : 0;
        pool[i]!.forEach((mesh, k) => {
          const age = ages[k] === undefined ? undefined : Math.max(0, ages[k]! - back);
          mesh.visible = age !== undefined;
          const hit = hits[i]?.[k];
          if (hit) hit.visible = mesh.visible;
          if (age === undefined) return;
          const { x, y } = dartCenter(c, age);
          mesh.position.set(x, -y, Z_DART);
          mesh.rotation.z = dartAngle(c.dir, age);
          hit?.position.set(x, -y, 0.5);
          stats.darts.push({ statue: i, x, y, age });
        });
      });
    },
  };
}
