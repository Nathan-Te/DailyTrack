import { describe, expect, it } from "vitest";
import { CAMERA_DEFAULTS, clampAxis, followCamera, snapCamera, type CameraView, type Follow, type Frame } from "../src/camera";
import * as copie from "../../../packages/jump-sim/tools/relecture-camera";

// Lot JCG8 — l'outil de relecture de la campagne (`packages/jump-sim/tools/relecture-camera.ts`) copie la caméra du jeu (sans secousses) : un outil de `jump-sim` ne peut pas importer `apps/jump`.
// Ce test garde la copie fidèle : mêmes réglages, mêmes cadrages, mêmes suivis.
describe("la caméra de la relecture est celle du jeu (lot JCG8)", () => {
  it("les mêmes réglages", () => {
    expect(copie.CAMERA_DEFAULTS).toEqual(CAMERA_DEFAULTS);
  });

  it("le même cadrage et le même suivi sur une course simulée", () => {
    const frame: Frame = { width: 120, height: 40, halfW: 11.56, halfH: 6.5 };
    const depart: Follow = { cx: 4, cy: -20, vx: 0, ground: true };
    let a: CameraView = snapCamera(depart, frame);
    let b: CameraView = copie.snapCamera(depart, frame);
    expect(b).toEqual(a);
    for (let k = 0; k < 600; k++) {
      const p: Follow = { cx: 4 + k * 0.09, cy: -20 + Math.sin(k / 23) * 5, vx: k % 90 < 60 ? 11 : -4, ground: k % 40 < 25 };
      a = followCamera(a, p, frame, 1 / 120);
      b = copie.followCamera(b, p, frame, 1 / 120);
      expect(b).toEqual(a);
    }
    for (const [mn, mx, h, c] of [[0, 100, 6, 3], [0, 100, 6, 50], [0, 8, 6, 4], [10, 11, 6, 0]] as const) expect(copie.clampAxis(mn, mx, h, c)).toBe(clampAxis(mn, mx, h, c));
  });
  it("lot JCG10 : la même anticipation (cible de la route, zoom) dans le jeu et dans la copie", () => {
    const frame: Frame = { width: 120, height: 40, halfW: 11.56, halfH: 6.5 };
    const depart: Follow = { cx: 4, cy: -20, vx: 0, ground: true, cible: { y: -26, demi: 12, x: 9 } };
    let a: CameraView = snapCamera(depart, frame);
    let b: CameraView = copie.snapCamera(depart, frame);
    expect(b).toEqual(a);
    expect(a.zoom).toBeGreaterThan(1);
    for (let k = 0; k < 600; k++) {
      const cible = k % 200 < 120 ? { y: -20 - (k % 200) / 10, demi: 6.5 + ((k % 200) / 120) * 8, ...(k % 3 === 0 ? { x: 4 + k * 0.09 + 3 } : {}) } : null;
      const p: Follow = { cx: 4 + k * 0.09, cy: -20 + Math.sin(k / 23) * 5, vx: k % 90 < 60 ? 11 : -4, ground: k % 40 < 25, cible };
      a = followCamera(a, p, frame, 1 / 120);
      b = copie.followCamera(b, p, frame, 1 / 120);
      expect(b).toEqual(a);
    }
    expect(a.zoom).toBeGreaterThanOrEqual(1);
  });
});
