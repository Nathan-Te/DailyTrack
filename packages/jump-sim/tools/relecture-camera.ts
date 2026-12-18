// Lot JCG8 — **copie de la caméra du jeu** (`apps/jump/src/camera.ts`) pour les outils de relecture de la campagne (hors CI) : un outil de `packages/jump-sim` ne peut pas importer `apps/jump`.
// **Un test d'`apps/jump` (`campagneCamera.test.ts`) la compare à la vraie caméra** : si `camera.ts` change, il échoue et cette copie se met à jour. Coordonnées en tuiles, y vers le haut.

export interface CameraView {
  /** Centre de l'image, en tuiles. */
  x: number;
  y: number;
  /** Avance horizontale actuelle (lissée), en tuiles. */
  ahead: number;
}

export interface Follow {
  /** Centre du personnage, en tuiles (y vers le haut). */
  cx: number;
  cy: number;
  /** Vitesse horizontale, en tuiles/s. */
  vx: number;
  ground: boolean;
}

export interface Frame {
  /** Taille du niveau, en tuiles. */
  width: number;
  height: number;
  /** Demi-largeur et demi-hauteur de l'image, en tuiles. */
  halfW: number;
  halfH: number;
}

export const CAMERA_DEFAULTS = {
  /** Avance maximale (à la vitesse de course), en tuiles. */
  lookAhead: 4,
  /** Vitesse de course de référence pour l'avance, en tuiles/s. */
  runSpeed: 11,
  /** Raideurs des lissages (1/s) : avance, suivi horizontal, suivi vertical (hors de la zone morte : chutes, longues montées). */
  aheadRate: 2.2,
  followRate: 9,
  verticalRate: 6,
  /**
   * Lot 14, zone morte verticale « façon Mario » : le personnage peut s'écarter de tant de tuiles du centre sans que l'image bouge. 3,2 tuiles :
   * un saut complet (≈ 4,2 tuiles) depuis le sol, l'image étant posée 1,5 au-dessus de lui, reste dans la zone (avant : 2,5, et il la dépassait).
   */
  deadZone: 3.2,
  /** Lot 14 : raideur du recalage doux, au sol et dans la zone (avant : celle du suivi, 6 ; un saut ne tire plus l'image à chaque atterrissage). */
  settleRate: 1.5,
  /** Au sol, l'image se recentre doucement un peu au-dessus du personnage (on voit mieux où l'on va sauter). */
  groundLift: 1.5,
};
export type CameraKey = keyof typeof CAMERA_DEFAULTS;
/** Les réglages en vigueur (modifiés en place par `?debug&tune`, section Caméra). */
export const CAMERA: Record<CameraKey, number> = { ...CAMERA_DEFAULTS };

/** Centre de l'image pour que le niveau reste dans le cadre (centré s'il est plus petit que l'image), sur un axe. */
export function clampAxis(min: number, max: number, half: number, center: number): number {
  if (half * 2 >= max - min) return (min + max) / 2;
  return Math.min(Math.max(center, min + half), max - half);
}

function clampView(view: CameraView, frame: Frame): CameraView {
  return {
    x: clampAxis(0, frame.width, frame.halfW, view.x),
    y: clampAxis(-frame.height, 0, frame.halfH, view.y),
    ahead: view.ahead,
  };
}

/** Caméra posée d'un coup sur le personnage (départ, « recommencer »). */
export function snapCamera(p: Follow, frame: Frame): CameraView {
  return clampView({ x: p.cx, y: p.cy + CAMERA.groundLift, ahead: 0 }, frame);
}

const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Une image de suivi (`dt` en secondes). */
export function followCamera(view: CameraView, p: Follow, frame: Frame, dt: number): CameraView {
  const wanted = Math.max(-1, Math.min(1, p.vx / CAMERA.runSpeed)) * CAMERA.lookAhead;
  const ahead = view.ahead + (wanted - view.ahead) * ease(CAMERA.aheadRate, dt);
  const x = view.x + (p.cx + ahead - view.x) * ease(CAMERA.followRate, dt);
  let targetY = view.y;
  let rate = CAMERA.verticalRate;
  if (p.cy > view.y + CAMERA.deadZone) targetY = p.cy - CAMERA.deadZone;
  else if (p.cy < view.y - CAMERA.deadZone) targetY = p.cy + CAMERA.deadZone;
  else if (p.ground) rate = CAMERA.settleRate, targetY = p.cy + CAMERA.groundLift;
  const y = view.y + (targetY - view.y) * ease(rate, dt);
  return clampView({ x, y, ahead }, frame);
}

