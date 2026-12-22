import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, LineLoop, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { ENEMY_ALIVE, UNITS_PER_TILE, cannonBallAges, enemyAt, sectionClock, type AttemptState, type Level } from "@cdj/jump-sim";
import type { Art } from "./artKit";
import { DIRS, ENEMY_TILES, ballCenter, cannonLook, drawnAges, enemyBob, enemyFacing, enemyWalk, maxBalls, squashShape } from "./cannon";
import { BARREL_TO, CANNON_SKINS, ENEMY_SKINS, buildBallArt, buildBallGlowArt, buildBarrelArt, buildCannonBaseArt, buildEnemyArt, buildGlowArt } from "./cannonSkins";
import { scorpionTail, type TailLook } from "./desert";
import { TAIL_BASE, buildCurledTailArt, buildRaisedTailArt, buildScorpionBodyArt, buildStingArt } from "./scorpionArt";
import type { ThemeName } from "./themes";

// Les canons, les boulets et les patrouilleurs (lot JC1), **affichage seul** : le tube sur son bloc (qui se recule pendant l'avertissement, lance une lueur à la bouche, et rue au tir), les
// boulets en vol (interpolés entre deux pas comme les scies), les patrouilleurs (sens de marche lisible, démarche calée sur la distance, écrasés = aplatis puis disparus jusqu'à la reprise).
// L'état vient de la simulation (`cannonBallAges`, `enemyAt`, `AttemptState.enemies`) : jamais recalculé à part. **Aucune secousse de caméra** (règle du lot 14).
//   - **Carnage** (lot 17) : éléments à horloge, estompés à `fade` (35 %) ; les pièces d'un dessin sont écrites de l'avant vers l'arrière (voir `cannonSkins.ts`) et le matériau écrit la
//     profondeur dès qu'on estompe : rien ne transparaît à travers une pièce qui le couvre. Opaques et sans mélange tant qu'on n'estompe pas.
//   - **Un thème de plus** : `CANNON_SKINS` et `ENEMY_SKINS` (`cannonSkins.ts`) ; ce fichier ne connaît aucun thème.

const T = UNITS_PER_TILE;
/** Profondeurs : la platine au-dessus des tuiles, le tube et sa lueur au-dessus d'elle ; les ennemis, puis les boulets, sous le personnage (z 0,2). */
const Z_BASE = 0.06;
const Z_BARREL = 0.065;
const Z_GLOW = 0.075;
const Z_ENEMY = 0.14;
const Z_BALL = 0.15;
const Z_BALL_GLOW = 0.145;
/** Opacité de l'aura du boulet (additive). */
const BALL_GLOW_OPACITY = 0.75;
/** Où se pose la lueur de la bouche (tuiles, depuis le centre du canon, le long du tir) : juste devant le tube. */
const MUZZLE_AT = BARREL_TO + 0.04;
/** Rayon de la lueur de la bouche (tuiles) : de `GLOW_MIN` à `GLOW_MAX` pendant l'avertissement, plus grande à l'éclair du tir. */
const GLOW_MIN = 0.08;
const GLOW_MAX = 0.3;
const GLOW_FLASH = 0.62;

export interface CannonStats {
  /** Pour chaque canon (ordre de `level.cannons`) : l'avertissement et l'éclair (0 à 1), le recul du tube (tuiles), le rayon et l'opacité de la lueur de la bouche. */
  warn: number[];
  flash: number[];
  recoil: number[];
  glowRadius: number[];
  glowOpacity: number[];
  /** Les boulets dessinés à la dernière image : le canon, le centre (tuiles, y vers le bas) et l'âge dessiné (pas). */
  balls: { cannon: number; x: number; y: number; age: number }[];
  /** Pour chaque patrouilleur : dessiné ?, coin haut-gauche de sa boîte (tuiles, y vers le bas), sens (1 droite, −1 gauche), aplatissement (1 : entier), balancement (0 à 1). */
  enemyVisible: boolean[];
  enemyX: number[];
  enemyY: number[];
  enemyDir: number[];
  enemyScaleY: number[];
  enemyBob: number[];
  /** Lot JC2 : la queue de chaque patrouilleur (`null` : ce n'est pas un scorpion). */
  tails: (TailLook | null)[];
  /** L'opacité dessinée (1 : normale ; 0,35 dans le carnage). */
  opacity: number;
}

export interface CannonArt {
  readonly stats: CannonStats;
  /** Les groupes posés, dans l'ordre de `level.cannons`, `level.patrollers` (tests, débogage). */
  readonly cannons: readonly { group: Group; barrel: Group; glow: Mesh }[];
  readonly enemies: readonly { group: Group; body: Group }[];
  /** Les groupes de boulets (une réserve par canon) : visibles seulement quand un boulet vole. */
  readonly pool: readonly (readonly Group[])[];
  /** Un patrouilleur vient d'être écrasé à l'instant `clock` (secondes) : il s'aplatit, puis disparaît. */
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

/** Les canons, les boulets et les patrouilleurs d'un niveau, dans la peau de `theme` ; `null` s'il n'en a pas. */
export function createCannonArt(world: Group, level: Level, theme: ThemeName, hitbox = false): CannonArt | null {
  // Lot JM3 : les volants, sauteurs et épineux sont dessinés par `course-ennemis.ts` ; ici, leur place reste vide (mêmes indices).
  if (level.cannons.length === 0 && level.patrollers.every((p) => p.kind)) return null;
  const cs = CANNON_SKINS[theme];
  const es = ENEMY_SKINS[theme];
  const plateMat = new MeshBasicMaterial({ vertexColors: true });
  const barrelMat = new MeshBasicMaterial({ vertexColors: true });
  const ballMat = new MeshBasicMaterial({ vertexColors: true });
  const enemyMat = new MeshBasicMaterial({ vertexColors: true });
  const solidMats = [plateMat, barrelMat, ballMat, enemyMat];
  const additive = (opacity: number, color = 0xffffff): MeshBasicMaterial => new MeshBasicMaterial({ color, vertexColors: false, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity });
  const ballGlowMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: BALL_GLOW_OPACITY });
  const baseGeometry = geometryOf(buildCannonBaseArt(cs));
  const barrelGeometry = geometryOf(buildBarrelArt(cs));
  const glowGeometry = geometryOf(buildGlowArt());
  const ballGeometry = geometryOf(buildBallArt(cs));
  const ballGlowGeometry = geometryOf(buildBallGlowArt());
  const enemyGeometry = geometryOf(buildEnemyArt(es));
  const glowMats: MeshBasicMaterial[] = [];

  const stats: CannonStats = {
    warn: Array(level.cannons.length).fill(0),
    flash: Array(level.cannons.length).fill(0),
    recoil: Array(level.cannons.length).fill(0),
    glowRadius: Array(level.cannons.length).fill(0),
    glowOpacity: Array(level.cannons.length).fill(0),
    balls: [],
    enemyVisible: level.patrollers.map(() => true),
    enemyX: level.patrollers.map((p) => p.c0),
    enemyY: level.patrollers.map((p) => p.row),
    enemyDir: level.patrollers.map(() => 1),
    enemyScaleY: level.patrollers.map(() => 1),
    enemyBob: level.patrollers.map(() => 0),
    tails: level.patrollers.map((p) => (p.scorpion ? { state: "repos" as const, rise: 0 } : null)),
    opacity: 1,
  };

  // ——— Les canons : la platine fixe, le tube (tourné ou retourné selon le sens du tir), la lueur de la bouche ———
  const cannons = level.cannons.map((c) => {
    const d = DIRS[c.dir];
    const group = new Group();
    group.position.set(c.col + 0.5, -(c.row + 0.5), Z_BASE);
    group.add(new Mesh(baseGeometry, plateMat));
    // Le tube : vers +x ; à gauche, retourné (le reflet reste en haut) ; en haut et en bas, tourné d'un quart de tour.
    const barrel = new Group();
    barrel.position.z = Z_BARREL - Z_BASE;
    if (c.dir === "g") barrel.scale.x = -1;
    else barrel.rotation.z = d.angle;
    barrel.add(new Mesh(barrelGeometry, barrelMat));
    const glowMat = additive(0, cs.glow);
    glowMats.push(glowMat);
    const glow = new Mesh(glowGeometry, glowMat);
    glow.position.set(d.dx * MUZZLE_AT, -d.dy * MUZZLE_AT, Z_GLOW - Z_BASE);
    glow.visible = false;
    group.add(barrel, glow);
    world.add(group);
    return { group, barrel, glow, glowMat };
  });

  // ——— Les boulets : une réserve de dessins par canon (jamais d'objet créé en jeu) ———
  const pool = level.cannons.map((c) => {
    const rot = DIRS[c.dir].angle;
    return Array.from({ length: maxBalls(c) }, () => {
      const g = new Group();
      const glow = new Mesh(ballGlowGeometry, ballGlowMat);
      glow.rotation.z = rot;
      glow.position.z = Z_BALL_GLOW - Z_BALL;
      g.add(new Mesh(ballGeometry, ballMat), glow);
      g.visible = false;
      world.add(g);
      return g;
    });
  });

  // ——— Les patrouilleurs : posés sur le sol de leur tuile, tournés vers leur sens de marche ———
  // Lot JC2 : un scorpion a son corps et deux queues (enroulée, dressée) ; les géométries ne sont faites que s'il y en a un.
  const scorpion = level.patrollers.some((p) => p.scorpion)
    ? { body: geometryOf(buildScorpionBodyArt()), curled: geometryOf(buildCurledTailArt()), raised: geometryOf(buildRaisedTailArt()), pale: geometryOf(buildStingArt(false)), armed: geometryOf(buildStingArt(true)) }
    : null;
  const tails: ({ curled: Mesh; raised: Group; pale: Mesh; armed: Mesh } | null)[] = [];
  const enemies = level.patrollers.map((p) => {
    const group = new Group();
    const body = new Group();
    if (p.scorpion && scorpion) {
      const curled = new Mesh(scorpion.curled, enemyMat);
      const raised = new Group();
      raised.position.set(TAIL_BASE.x, TAIL_BASE.y, 0);
      const pale = new Mesh(scorpion.pale, enemyMat);
      const armed = new Mesh(scorpion.armed, enemyMat);
      raised.add(new Mesh(scorpion.raised, enemyMat), pale, armed);
      raised.visible = false;
      body.add(new Mesh(scorpion.body, enemyMat), curled, raised);
      tails.push({ curled, raised, pale, armed });
    } else {
      if (!p.kind) body.add(new Mesh(enemyGeometry, enemyMat));
      tails.push(null);
    }
    group.add(body);
    world.add(group);
    return { group, body };
  });
  const squashedAt: number[] = level.patrollers.map(() => -1);

  // ——— ?debug&hitbox : les boîtes mortelles des boulets et des patrouilleurs ———
  const hitBalls: LineLoop[][] = [];
  const hitEnemies: LineLoop[] = [];
  if (hitbox) {
    const box = (size: number): LineLoop => {
      const h = size / 2;
      const loop = new LineLoop(new BufferGeometry().setFromPoints([new Vector3(-h, -h, 0), new Vector3(h, -h, 0), new Vector3(h, h, 0), new Vector3(-h, h, 0)]), new LineBasicMaterial({ color: 0x00ff66 }));
      loop.position.z = 0.5;
      loop.visible = false;
      world.add(loop);
      return loop;
    };
    level.cannons.forEach((c) => hitBalls.push(Array.from({ length: maxBalls(c) }, () => box(0.5))));
    level.patrollers.forEach(() => hitEnemies.push(box(ENEMY_TILES)));
  }

  let fade = 1;
  return {
    stats,
    cannons,
    enemies,
    pool,
    squash(index, clock) {
      squashedAt[index] = clock;
    },
    update(prev, state, alpha, nextFade, clock, animate) {
      const v = Math.max(0, Math.min(1, nextFade));
      if (v !== fade) {
        fade = v;
        // Opaque et sans mélange tant qu'on n'estompe pas ; estompé, il écrit la profondeur (pièces écrites de l'avant vers l'arrière : rien ne transparaît).
        for (const m of solidMats) {
          m.transparent = v < 1;
          m.opacity = v;
        }
        ballGlowMat.opacity = BALL_GLOW_OPACITY * v;
        stats.opacity = v;
      }
      const delta = state.time - prev.time;
      stats.balls.length = 0;
      level.cannons.forEach((c, i) => {
        const u = cannons[i]!;
        const phase = sectionClock(level, state.sections, state.time, c.section);
        const look = cannonLook(c, phase);
        const d = DIRS[c.dir];
        // Le tube recule le long du tir (vers l'arrière) : pendant l'avertissement il se charge, au tir il rue.
        u.barrel.position.x = -d.dx * look.recoil;
        u.barrel.position.y = d.dy * look.recoil;
        // La lueur de la bouche : neutre et croissante pendant l'avertissement (jamais rouge, jamais un clignotement), un éclair blanc au tir qui retombe.
        let radius = 0;
        let opacity = 0;
        if (look.warn > 0) {
          radius = GLOW_MIN + (GLOW_MAX - GLOW_MIN) * look.warn;
          opacity = 0.3 + 0.6 * look.warn;
          glowMats[i]!.color.setHex(cs.glow);
        } else if (look.flash > 0) {
          radius = GLOW_MIN + (GLOW_FLASH - GLOW_MIN) * look.flash;
          opacity = look.flash;
          glowMats[i]!.color.setHex(0xffffff);
        }
        u.glow.visible = radius > 0;
        u.glow.scale.set(radius, radius, 1);
        glowMats[i]!.opacity = opacity * v;
        stats.warn[i] = look.warn;
        stats.flash[i] = look.flash;
        stats.recoil[i] = look.recoil;
        stats.glowRadius[i] = radius;
        stats.glowOpacity[i] = opacity * v;
        // Les boulets en vol : leurs âges viennent de la simulation, avancés de ce qui reste du pas.
        const ages = drawnAges(cannonBallAges(level, state.sections, state.time, i), delta, alpha);
        const slots = pool[i]!;
        for (let k = 0; k < slots.length; k++) {
          const age = ages[k];
          const g = slots[k]!;
          g.visible = age !== undefined;
          if (hitBalls[i]) hitBalls[i]![k]!.visible = age !== undefined;
          if (age === undefined) continue;
          const at = ballCenter(c, age);
          g.position.set(at.x, -at.y, Z_BALL);
          hitBalls[i]?.[k]?.position.set(at.x, -at.y, 0.5);
          stats.balls.push({ cannon: i, x: at.x, y: at.y, age });
        }
      });
      level.patrollers.forEach((p, i) => {
        const u = enemies[i]!;
        const alive = !state.enemies || state.enemies[i] === ENEMY_ALIVE;
        const a = enemyAt(level, prev.sections, prev.time, i);
        const b = enemyAt(level, state.sections, state.time, i);
        // Pas d'interpolation à travers un saut de position (reprise, saut du chrono) : comme les scies.
        const far = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > T || delta !== 1;
        const x = (far ? b.x : a.x + (b.x - a.x) * alpha) / T;
        const y = (far ? b.y : a.y + (b.y - a.y) * alpha) / T;
        const phase = sectionClock(level, state.sections, state.time, p.section);
        const dir = enemyFacing(p, phase);
        const bob = animate ? enemyBob(enemyWalk(p, phase)) : 0;
        let sx = 1;
        let sy = 1;
        let visible = alive;
        if (!alive) {
          // Écrasé à l'instant `squashedAt` : il s'aplatit (si le mouvement le permet), puis disparaît jusqu'à la reprise.
          const shape = squashShape(squashedAt[i]! < 0 ? Infinity : clock - squashedAt[i]!, animate);
          visible = shape.visible;
          sx = shape.sx;
          sy = shape.sy;
        } else squashedAt[i] = -1;
        u.group.visible = visible && !p.kind;
        u.group.position.set(x + ENEMY_TILES / 2, -(y + ENEMY_TILES), Z_ENEMY);
        u.group.scale.x = dir;
        u.body.scale.set(sx, sy * (1 + 0.04 * bob), 1);
        u.body.position.y = 0.025 * bob;
        const tail = tails[i];
        if (tail) {
          const look = scorpionTail(p, phase);
          tail.curled.visible = look.state === "repos";
          tail.raised.visible = look.state !== "repos";
          // Pendant l'annonce la queue grandit d'un tiers à quatre cinquièmes ; en frappe elle atteint le haut de la boîte mortelle.
          tail.raised.scale.y = look.state === "frappe" ? 1 : 0.35 + 0.45 * look.rise;
          tail.pale.visible = look.state === "annonce";
          tail.armed.visible = look.state === "frappe";
          stats.tails[i] = look;
        }
        stats.enemyVisible[i] = visible;
        stats.enemyX[i] = x;
        stats.enemyY[i] = y;
        stats.enemyDir[i] = dir;
        stats.enemyScaleY[i] = sy;
        stats.enemyBob[i] = bob;
        const hit = hitEnemies[i];
        if (hit) {
          hit.visible = alive && !p.kind;
          hit.position.set(x + ENEMY_TILES / 2, -(y + ENEMY_TILES / 2), 0.5);
        }
      });
    },
  };
}
