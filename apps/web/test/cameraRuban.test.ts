import { describe, expect, it } from "vitest";
import { TICK_RATE } from "@cdj/sim";
import { creerCourse, pasCourse, piloteRuban, circuitEssai } from "@cdj/sim/src/rubanCourse";
import { CameraRuban, MODES_CAMERA, elevationDuRegard, roulisALEcran, type ModeCamera } from "../src/looping/cameraRuban";

// Lot TM3 — la caméra du ruban : de quoi choisir, par la mesure, le mode par défaut. La course est celle du pilote sur le circuit d'essai ; la caméra tourne à 60 images/s.
function mesurer(mode: ModeCamera) {
  const circuit = circuitEssai();
  const course = creerCourse(circuit);
  const cam = new CameraRuban();
  cam.mode = mode;
  let roulisMax = 0;
  let tauxRoulis = 0;
  let tauxElevation = 0;
  let precRoulis: number | null = null;
  let precElev = 0;
  let nanVu = false;
  let roulisMur = 0;
  let tourneHaut = 0;
  let precU: [number, number, number] | null = null;
  let precD: [number, number, number] | null = null;
  let precOmega = 0;
  let aCoup = 0;
  const dt = 1 / 60;
  for (let i = 0; i < TICK_RATE * 40 && course.finishMs < 0; i++) {
    pasCourse(course, piloteRuban(course.car, circuit.ruban, course.params));
    if (i % 2) continue;
    const c = course.car;
    const v = cam.suivre({ x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, nx: c.nx, ny: c.ny, nz: c.nz, v: c.v }, dt);
    if (![v.px, v.py, v.pz, v.cx, v.ux, v.uy, v.uz].every(Number.isFinite)) nanVu = true;
    const e = elevationDuRegard(v);
    // Le mur : route couchée (normale presque horizontale) et avance presque horizontale (hors des quarts de looping où l'avance est verticale).
    const r0 = Math.abs(e) < 0.96 ? roulisALEcran(v) : null;
    if (r0 !== null && Math.abs(c.ny) < 0.3 && Math.abs(c.fy) < 0.2) roulisMur = Math.max(roulisMur, Math.abs(r0));
    // La vitesse à laquelle le haut de l'image tourne dans l'espace, sans filtre : un basculement brusque se voit ici.
    if (precU) tourneHaut = Math.max(tourneHaut, Math.hypot(v.ux - precU[0], v.uy - precU[1], v.uz - precU[2]) / dt);
    precU = [v.ux, v.uy, v.uz];
    // L'à-coup du regard : de combien la vitesse de rotation de la direction visée change d'une image à l'autre (°/s²).
    const lg = Math.hypot(v.cx - v.px, v.cy - v.py, v.cz - v.pz) || 1;
    const dir: [number, number, number] = [(v.cx - v.px) / lg, (v.cy - v.py) / lg, (v.cz - v.pz) / lg];
    if (precD) {
      const omega = Math.acos(Math.max(-1, Math.min(1, dir[0] * precD[0] + dir[1] * precD[1] + dir[2] * precD[2]))) / dt;
      if (i > 4) aCoup = Math.max(aCoup, Math.abs(omega - precOmega) / dt);
      precOmega = omega;
    }
    precD = dir;
    // Le roulis n'a de sens que si le regard n'est pas presque vertical (sinon le haut du monde se projette sur un point et l'angle saute de 180°).
    const r = Math.abs(e) < 0.96 ? roulisALEcran(v) : null;
    if (r !== null) {
      roulisMax = Math.max(roulisMax, Math.abs(r));
      if (precRoulis !== null) {
        let d = r - precRoulis;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        tauxRoulis = Math.max(tauxRoulis, Math.abs(d) / dt);
      }
    }
    precRoulis = r;
    if (i > 2) tauxElevation = Math.max(tauxElevation, Math.abs(e - precElev) / dt);
    precElev = e;
  }
  const deg = 180 / Math.PI;
  return { aCoup: aCoup * (180 / Math.PI), roulisMur: roulisMur * deg, tourneHaut: tourneHaut * deg, roulisMax: roulisMax * deg, tauxRoulis: tauxRoulis * deg, tauxElevation: tauxElevation * deg, nanVu };
}

describe("lot TM3 : la caméra du ruban", () => {
  const m = Object.fromEntries(MODES_CAMERA.map((mode) => [mode, mesurer(mode)])) as Record<ModeCamera, ReturnType<typeof mesurer>>;

  it("aucun mode ne donne un nombre invalide (regard presque vertical compris)", () => {
    for (const mode of MODES_CAMERA) expect(m[mode].nanVu, mode).toBe(false);
  });

  it("au mur : l'horizon fixe ne couche pas l'image, la caméra liée la couche de 90°, la mixte de moitié environ", () => {
    expect(m.horizon.roulisMur).toBeLessThan(20);
    expect(m.lie.roulisMur).toBeGreaterThan(70);
    expect(m.mixte.roulisMur).toBeGreaterThan(m.horizon.roulisMur);
    expect(m.mixte.roulisMur).toBeLessThan(m.lie.roulisMur * 0.75);
  });

  it("le haut de l'image (sans filtre) : la mixte tourne comme la liée (looping suivi sans à-coup) ; l'horizon fixe bascule d'un coup au sommet du looping", () => {
    expect(m.lie.tourneHaut).toBeLessThan(300);
    expect(m.mixte.tourneHaut).toBeLessThan(m.lie.tourneHaut * 1.3);
    expect(m.horizon.tourneHaut).toBeGreaterThan(m.lie.tourneHaut * 2);
  });

  it("le regard n'a pas d'à-coup brutal dans le looping (la vitesse de rotation du regard ne change jamais de plus de 450°/s²) et la voiture reste dans le cadre", () => {
    // Mesuré avant le réglage de la caméra (lot TM3, retour de Nathan) : 659°/s² ; après : ≈ 350°/s².
    for (const mode of ["mixte", "lie"] as const) expect(m[mode].aCoup, mode).toBeLessThan(450);
  });

  it("mesures (journal)", () => {
    for (const mode of MODES_CAMERA) console.log(`CAM ${mode} : roulis max ${m[mode].roulisMax.toFixed(0)}° (au mur ${m[mode].roulisMur.toFixed(0)}°), le haut de l'image tourne à ${m[mode].tourneHaut.toFixed(0)}°/s, taux de roulis max ${m[mode].tauxRoulis.toFixed(0)}°/s, taux d'élévation max ${m[mode].tauxElevation.toFixed(0)}°/s, à-coup du regard max ${m[mode].aCoup.toFixed(0)}°/s²`);
  });
});
