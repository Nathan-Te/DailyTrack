import { ATTEMPT_RUNNING, stepAttempt, type AttemptState } from "./attempt";
import { UNITS_PER_TILE as T } from "./constants";
import { INPUT_JUMP, INPUT_LEFT, INPUT_RIGHT, PLAYER_HEIGHT, PLAYER_WIDTH, stepPlayer, type JumpParams } from "./player";
import type { Level } from "./level";
import { ELEVATION, ROUTE_HUD, ROUTE_MARGE, ROUTE_TETE, cadre, ROUTE_PAS, type VueVisee } from "./vueCadre";

// Lot JCG11 — **la caméra qui regarde où l'on va retomber, sans connaître la solution** (affichage seul : rien ici n'entre dans la simulation, parties, rediffusions et jours figés sont identiques). Dans le niveau du jour, la preuve de
// l'auteur ne quitte jamais le serveur : la caméra ne la lit pas. Elle ne sait que ce que le joueur voit : **la grille du niveau, la position et la vitesse du personnage**. Tant qu'il est en l'air, on le laisse continuer sur la
// seconde et demie qui vient (`PORTEE` pas), avec **la vraie physique** (`stepAttempt`, même état, mêmes ressorts, mêmes murs), sous quelques commandes simples ; on note le plus haut et le plus bas qu'il atteint avant de se
// reposer, et le cadre (`cadre`, le même que celui de la campagne) s'élargit **seulement** si cela sort de l'image normale. Au sol : rien (on ne devine pas ce que le joueur va décider) ; l'image se resserre doucement.
// **Aucune lecture d'une rediffusion** : le module n'importe ni `ReplayRunner` ni `JumpReplay` (`test/vueGeometrie.test.ts`).

/** Les pas calculés à chaque estimation : 1,5 s (la campagne en cadre 1,75 : elle sait où le joueur ira). */
const PORTEE = 180;
/** L'estimation se refait tous les tant de pas de simulation (30 Hz) : assez pour suivre, quatre fois moins de calcul. */
export const GEO_PAS = 4;
/** Un saut tenu dont on lâche une fois sur `GRIMPE_CYCLE` : le rythme d'un grimpeur qui enchaîne les sauts muraux (mesuré : monte aussi haut que la preuve dans une cheminée). */
const GRIMPE_CYCLE = 22;
const GRIMPE_TENU = 19;
/** On compte l'atterrissage vers la droite seulement s'il vient dans les tant de pas qui suivent (0,6 s). */
const DROITE_PAS = 72;
/** Le grimpeur simulé est un peu moins habile que le joueur (mesuré : une tuile de moins sur une cheminée de 14) : on lui ajoute tant de tuiles de hauteur tant qu'il monte encore. */
const GRIMPE_MARGE = 1.5;
/** Sans élargissement, on ne vise l'image que si elle doit se décaler d'au moins tant de tuiles. */
const DECALAGE_MIN = 2.5;
/** Retouche JM1 : l'image ne s'élargit jamais de plus que ce facteur pour montrer où l'on retombe (le reste se voit en suivant la chute). Mesuré (`jour:aveugles`, 20 niveaux de la forêt et de l'usine, écran de téléphone) : image élargie de plus de 1,2 pendant 11 % du temps (31 % avant la retouche) ; sauts encore à l'aveugle 0,25 s après le décollage : 65 % (25 % avant, 88 % sans anticipation). */
export const ZOOM_BAS_MAX = 1.25;

/** Une commande simple : une direction tenue (ou, contre un mur, le sens vers lui ou loin de lui), le saut tenu ou non. */
interface Commande {
  dir: number;
  saut: boolean;
  /** 0 : la direction reste ; 1 : vers le dernier mur touché ; −1 : loin de lui (de mur en mur). */
  mur: 0 | 1 | -1;
}

/** Ce que le personnage pourrait faire d'ici là : en montée, continuer, ou grimper (sauts muraux) vers le mur ou de mur en mur ; en chute, continuer, ou lâcher la direction. */
function commandes(dir: number, monte: boolean): readonly Commande[] {
  return monte ? [{ dir, saut: false, mur: 0 }, { dir, saut: true, mur: 1 }, { dir, saut: true, mur: -1 }] : [{ dir, saut: false, mur: 0 }, ...LACHERS(dir)];
}
/** Lâcher la direction, ou la reprendre en sens inverse (un puits hérissé de pics se descend en se retenant) ; il n'y a rien à reprendre sans direction. */
function LACHERS(dir: number): readonly Commande[] {
  return [{ dir: 0, saut: false, mur: 0 }];
}

export interface Extremes {
  ymin: number;
  ymax: number;
  xmax: number;
}

/** Le plus bas, le plus haut (tuiles, y vers le haut) et le plus loin à droite où mènent les commandes simples depuis l'état `a`, jusqu'au prochain sol. `null` au sol ou hors partie. */
export function extremesGeometrie(level: Level, a: AttemptState, params: Readonly<JumpParams>, cx: number, cy: number): Extremes | null {
  const p = a.player;
  if (p.ground === 1 || a.status !== ATTEMPT_RUNNING) return null;
  const dir = p.vx > 0 ? INPUT_RIGHT : p.vx < 0 ? INPUT_LEFT : 0;
  const e: Extremes = { ymin: cy, ymax: cy, xmax: cx };
  /**
   * Une commande jouée jusqu'au prochain sol. Un danger qui tuerait le personnage en route ne l'arrête pas : le joueur qui se retient dans un puits hérissé de pics ne meurt pas, et c'est le fond qu'il faut montrer.
   * Après la mort, la même commande continue sur la grille seule (`stepPlayer`).
   */
  const jouer = (c: Commande): void => {
    let s: AttemptState = { ...a, player: { ...p, held: 0, buffer: 0 } };
    let pl = s.player;
    let mort = false;
    for (let t = 1; t <= PORTEE; t++) {
      const w = pl.wallSide;
      const d = w === 0 || c.mur === 0 ? c.dir : (c.mur === 1 ? w : -w) === 1 ? INPUT_RIGHT : INPUT_LEFT;
      const cmd = d | (c.saut && (c.mur === 0 || t % GRIMPE_CYCLE < GRIMPE_TENU) ? INPUT_JUMP : 0);
      if (mort) pl = stepPlayer(pl, cmd, level, params);
      else {
        s = stepAttempt(s, cmd, level, params);
        pl = s.player;
        mort = s.status !== ATTEMPT_RUNNING;
      }
      const y = -(pl.y + PLAYER_HEIGHT / 2) / T;
      const fin = pl.ground === 1 || pl.y > level.height * T;
      if (fin || t % ROUTE_PAS === 0) {
        if (y < e.ymin) e.ymin = y;
        const haut = c.mur !== 0 && !fin ? y + GRIMPE_MARGE : y;
        if (haut > e.ymax) e.ymax = haut;
      }
      if (fin) {
        if (pl.ground === 1 && t <= DROITE_PAS) e.xmax = Math.max(e.xmax, (pl.x + PLAYER_WIDTH / 2) / T);
        return;
      }
    }
  };
  for (const c of commandes(dir, p.vy < 0)) jouer(c);
  return e;
}

/**
 * La caméra du niveau du jour : refait l'estimation tous les `GEO_PAS` pas (ou dès que l'état change de nature) et donne le cadre à viser. Un objet par partie (`reset` au départ et à la reprise).
 */
export class VueGeometrie {
  private extremes: Extremes | null = null;
  private pas = -1;
  private enAir = false;

  reset(): void {
    this.extremes = null;
    this.pas = -1;
    this.enAir = false;
  }

  /** Ce que l'image doit montrer (`null` : l'image normale). `a.time` : le chrono de l'essai, en pas. */
  vue(level: Level, a: AttemptState, params: Readonly<JumpParams>, cx: number, cy: number, demi0: number, demiL0: number, camX: number): VueVisee | null {
    const air = a.player.ground !== 1 && a.status === ATTEMPT_RUNNING;
    if (!air) {
      this.reset();
      return null;
    }
    if (!this.enAir || a.time < this.pas || a.time - this.pas >= GEO_PAS) {
      this.extremes = extremesGeometrie(level, a, params, cx, cy);
      this.pas = a.time;
      this.enAir = true;
    }
    const e = this.extremes;
    // Retouche JM1 : **la chute dézoome peu** (retour de Nathan : l'image s'élargissait « constamment » en tombant et pendant la redescente d'un saut). Vers le bas, on décale l'image et on ne l'élargit que de `ZOOM_BAS_MAX` au plus : le plus bas qu'on
    // cadre est borné pour que, avec ce qu'il faut montrer au-dessus (la montée prévue, la bande des plaques), tout tienne dans cette image. Une chute plus profonde se voit en la suivant (l'image descend avec le personnage,
    // qui garde plus de 8 tuiles sous lui sur un téléphone) ; l'élargissement reste pour les montées et les sauts vers la droite.
    const haut = e ? Math.max(Math.max(e.ymax, cy) + ROUTE_MARGE, cy + Math.max(ROUTE_TETE, ROUTE_HUD * demi0 * ZOOM_BAS_MAX)) - cy : 0;
    const bas = e ? Math.max(e.ymin, cy + haut - 2 * demi0 * ZOOM_BAS_MAX + ROUTE_MARGE) : cy;
    const v = e ? cadre(Math.min(bas, cy), Math.max(e.ymax, cy), Math.max(e.xmax, cx), cx, cy, demi0, demiL0, camX) : null;
    // Un saut ordinaire (même sol, quelques tuiles de haut) ne bouge pas l'image : la zone morte de la caméra s'en charge. On ne vise que ce qui élargit l'image ou la décale franchement.
    return v && (v.demi > demi0 * 1.001 || v.x !== undefined || Math.abs(v.y - (cy + ELEVATION)) > DECALAGE_MIN) ? v : null;
  }
}
