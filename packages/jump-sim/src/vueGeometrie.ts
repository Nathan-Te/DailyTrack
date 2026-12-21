import { ATTEMPT_RUNNING, GRAVITY_INVERTED, stepAttempt, type AttemptState } from "./attempt";
import { UNITS_PER_TILE as T } from "./constants";
import { INPUT_JUMP, INPUT_LEFT, INPUT_RIGHT, PLAYER_HEIGHT, PLAYER_WIDTH, stepPlayer, type JumpParams } from "./player";
import type { Level } from "./level";
import { ELEVATION, ROUTE_HUD, ROUTE_MARGE, ROUTE_PIEDS, ROUTE_TETE, cadre, ROUTE_PAS, type VueVisee } from "./vueCadre";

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
/** Retouche JM1 (2) : l'image ne s'élargit que si elle doit l'être d'au moins ce facteur, depuis au moins `ENTREE_PAS`, glisse à `LISSE` par seconde (`LISSE_Y` pour le décalage vertical, qui suit le personnage) et se garde `GARDE_PAS` après le besoin. */
const ZOOM_MIN = 1.12;
export const ENTREE_PAS = 48;
export const GARDE_PAS = 72;
const LISSE = 3;
const LISSE_Y = 6;
/** Sans élargissement, on ne vise l'image que si elle doit se décaler d'au moins tant de tuiles. */
const DECALAGE_MIN = 3.5;
/** Retouche JM1 : l'image ne s'élargit jamais de plus que ce facteur pour montrer où l'on retombe (le reste se voit en suivant la chute). Mesuré (`jour:aveugles`, 20 niveaux de la forêt et de l'usine, écran de téléphone), avec les adoucissements de la seconde retouche : image élargie de plus de 1,2 pendant 6 % du temps (31 % avant JM1), un élargissement toutes les 21 s (toutes les 8 s après la première retouche), jamais au-delà de ×1,5 ; contrepartie : l'anticipation est presque nulle (88 % des sauts sans leur arrivée à l'image 0,25 s après le décollage, comme sans anticipation). */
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

/**
 * Retouche JM1 (3) : le centre de l'image glisse, mais le personnage reste toujours dans l'image visée, avec la bande des plaques au-dessus de lui et ses pieds au-dessus du bord bas : en montant vite (ressort, murs enchaînés) le centre
 * qui glisse ne le laisse jamais derrière, et la caméra ne bascule plus d'un mode de suivi à l'autre.
 */
function gardeDansImage(y: number, cy: number, demi: number): number {
  return Math.min(Math.max(y, cy - (1 - ROUTE_HUD) * demi), cy + demi - ROUTE_PIEDS);
}

export interface Extremes {
  ymin: number;
  ymax: number;
  xmax: number;
}

/**
 * Le plus bas, le plus haut (tuiles, y vers le haut) et le plus loin à droite où mènent les commandes simples depuis l'état `a`, jusqu'au prochain sol. `null` au sol ou hors partie.
 * Lot JM2 : **gravité inversée** — tout est calculé dans le repère miroir (`y' = −hauteur − y` : le plafond y est le sol), où le personnage tombe vers « le bas » comme d'habitude : `cy` et le résultat sont dans ce repère (`VueGeometrie` convertit),
 * la montée est celle qui s'éloigne du plafond (`vy > 0` en vrai), le vide est au-dessus de la grille ; un portique traversé arrête l'estimation (la gravité change, on ne devine pas la suite).
 */
export function extremesGeometrie(level: Level, a: AttemptState, params: Readonly<JumpParams>, cx: number, cy: number): Extremes | null {
  const p = a.player;
  if (p.ground === 1 || a.status !== ATTEMPT_RUNNING) return null;
  const inv = a.gravity === GRAVITY_INVERTED;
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
      if (mort) {
        if (inv) return; // la grille seule ne sait pas jouer à l'envers : on s'arrête à la mort
        pl = stepPlayer(pl, cmd, level, params);
      } else {
        s = stepAttempt(s, cmd, level, params);
        pl = s.player;
        mort = s.status !== ATTEMPT_RUNNING;
      }
      const vrai = -(pl.y + PLAYER_HEIGHT / 2) / T;
      const y = inv ? -level.height - vrai : vrai;
      const fin = pl.ground === 1 || (inv ? pl.y + PLAYER_HEIGHT < 0 : pl.y > level.height * T) || s.gravity !== a.gravity;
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
  for (const c of commandes(dir, inv ? p.vy > 0 : p.vy < 0)) jouer(c);
  return e;
}

/**
 * La caméra du niveau du jour : refait l'estimation tous les `GEO_PAS` pas (ou dès que l'état change de nature) et donne le cadre à viser. Un objet par partie (`reset` au départ et à la reprise).
 */
export class VueGeometrie {
  private extremes: Extremes | null = null;
  private pas = -1;
  private enAir = false;
  // Retouche JM1 (2) : **la caméra ne saute plus toutes les deux secondes** (retour de Nathan : « trop de zoom / dézoom intempestifs, un délai »). Trois adoucissements, tous ici (la campagne et `camera.ts` ne changent pas) :
  // 1. un délai d'entrée : l'image ne s'élargit que si le besoin dure `ENTREE_PAS` (0,4 s) ; un saut ordinaire n'a plus d'effet ;
  // 2. une image qui ne se resserre pas en plein vol et que l'on garde `GARDE_PAS` (0,6 s) après le dernier besoin, atterrissage compris : deux sauts qui se suivent ne la font plus pomper ;
  // 3. un glissement lent vers ce qu'il faut montrer (`LISSE`, par seconde), au lieu de suivre chaque estimation.
  private depuis = -1;
  private lisse: { y: number; demi: number } | null = null;
  private vu = -1;
  /** Dernier pas où l'image était demandée. */
  private demande = -1;

  /** Lot JM2 : la gravité de l'état vu en dernier (le repère de ce qui est gardé : un portique traversé change tout, on repart de zéro). */
  private inv = false;

  reset(): void {
    this.extremes = null;
    this.pas = -1;
    this.enAir = false;
  }

  /** À la reprise, au départ : plus rien n'est gardé. */
  repartir(): void {
    this.reset();
    this.depuis = -1;
    this.lisse = null;
    this.vu = -1;
    this.demande = -1;
  }

  /**
   * Ce que l'image doit montrer (`null` : l'image normale). `a.time` : le chrono de l'essai, en pas.
   * Lot JM2 : à l'envers (`a.gravity`), toute l'estimation se fait dans le repère miroir (le plafond y est le sol) puis la cible revient dans le repère du monde : « le bas » de l'anticipation devient « le haut ».
   */
  vue(level: Level, a: AttemptState, params: Readonly<JumpParams>, cx: number, cy: number, demi0: number, demiL0: number, camX: number): VueVisee | null {
    const inv = a.gravity === GRAVITY_INVERTED;
    if (inv !== this.inv) {
      // La gravité vient de changer (portique) : ce qui était gardé (image élargie, estimation) est dans l'autre repère.
      this.inv = inv;
      this.repartir();
    }
    if (!inv) return this.vueMiroir(level, a, params, cx, cy, demi0, demiL0, camX);
    const v = this.vueMiroir(level, a, params, cx, -level.height - cy, demi0, demiL0, camX);
    return v ? { ...v, y: -level.height - v.y } : null;
  }

  private vueMiroir(level: Level, a: AttemptState, params: Readonly<JumpParams>, cx: number, cy: number, demi0: number, demiL0: number, camX: number): VueVisee | null {
    if (a.time < this.vu) this.repartir();
    const dt = this.vu < 0 ? 0 : Math.min(12, a.time - this.vu);
    this.vu = a.time;
    const air = a.player.ground !== 1 && a.status === ATTEMPT_RUNNING;
    if (!air) {
      this.reset();
      this.depuis = -1;
      // Au sol : on garde l'image un moment (un second saut la retrouve telle quelle), centrée sur le personnage, puis on la relâche (elle se resserre doucement).
      if (this.lisse && a.status === ATTEMPT_RUNNING && a.time - this.demande <= GARDE_PAS) return { y: cy + ELEVATION, demi: this.lisse.demi };
      this.lisse = null;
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
    // Retouche JM1 (3) : **la montée est bornée comme la chute** (retour de Nathan : en prenant de la hauteur vite, la caméra « fait n'importe quoi ») : on ne cadre pas au-delà de ce que l'image élargie de `ZOOM_BAS_MAX` peut tenir au-dessus du personnage
    // (en gardant sous lui de quoi voir ses pieds) ; une montée plus longue se voit en la suivant.
    const total = 2 * demi0 * ZOOM_BAS_MAX;
    const ymax = e ? Math.min(Math.max(e.ymax, cy), cy + total - ROUTE_PIEDS - ROUTE_MARGE) : cy;
    const haut = e ? Math.max(ymax + ROUTE_MARGE, cy + Math.max(ROUTE_TETE, ROUTE_HUD * demi0 * ZOOM_BAS_MAX)) - cy : 0;
    const bas = e ? Math.max(e.ymin, cy + haut - total + ROUTE_MARGE) : cy;
    const v = e ? cadre(Math.min(bas, cy), ymax, Math.max(e.xmax, cx), cx, cy, demi0, demiL0, camX) : null;
    // Un saut ordinaire (même sol, quelques tuiles de haut) ne bouge pas l'image : la zone morte de la caméra s'en charge. On ne vise que ce qui élargit nettement l'image ou la décale franchement.
    const besoin = v && (v.demi > demi0 * ZOOM_MIN || v.x !== undefined || Math.abs(v.y - (cy + ELEVATION)) > DECALAGE_MIN) ? v : null;
    if (besoin) {
      if (this.depuis < 0) this.depuis = a.time;
      this.demande = a.time;
    } else this.depuis = -1;
    const k = Math.min(1, (LISSE * dt) / 120); // une approche linéaire : pas de fonction transcendante dans la simulation (dt ≤ 12 pas : k ≤ 0,3)
    const ky = Math.min(1, (LISSE_Y * dt) / 120);
    if (besoin && (this.lisse || a.time - this.depuis >= ENTREE_PAS)) {
      // Jamais plus étroite en plein vol que ce qu'on montrait déjà ; elle glisse vers ce qu'il faut montrer.
      const demi = Math.max(besoin.demi, this.lisse?.demi ?? 0);
      this.lisse = this.lisse ? { y: this.lisse.y + (besoin.y - this.lisse.y) * ky, demi: this.lisse.demi + (demi - this.lisse.demi) * k } : { y: cy + ELEVATION, demi: demi0 };
      return { y: gardeDansImage(this.lisse.y, cy, this.lisse.demi), demi: this.lisse.demi, ...(besoin.x !== undefined ? { x: besoin.x } : {}) };
    }
    // Plus rien à montrer (ou pas encore assez longtemps) : on garde l'image un moment plutôt que de la refermer.
    if (this.lisse && a.time - this.demande <= GARDE_PAS) return { y: gardeDansImage(this.lisse.y, cy, this.lisse.demi), demi: this.lisse.demi };
    this.lisse = null;
    return null;
  }
}
