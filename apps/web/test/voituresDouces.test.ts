import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Box3, Euler, Mesh, Quaternion, Raycaster, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from "three";
import { AXLE_FRONT, AXLE_REAR, HALF_TRACK, PIECES, piecesLues } from "@cdj/sim";
import { HOOD_CLEARANCE, HOOD_MAX_TILT, HOOD_MOUNT } from "../src/cameras";
import { WHEEL_RADIUS } from "../src/carMesh";
import { activer, courbes } from "../src/scene/douxVoiture";
import { VOITURES } from "../src/voiture/catalogue";
import { LIVREE, MOTIFS } from "../src/voiture/livree";
import { MATERIAUX_2 } from "../src/voiture/materiaux2";
import { construireFantome, construireVoiture, type OptionsVoiture, type PlanVoiture } from "../src/voiture/modele";
import { habillage } from "../src/voiture/persoHabillage";
import { profilTole } from "../src/voiture/surfaces";

// Lot TR6 — les voitures du rendu doux tiennent le cahier des charges des voitures (mêmes chiffres que `voitureModeles`, `voitureQualite`, `hoodView` et `persoKit`), et sans la recette
// (la production, « Avant ») la voiture est exactement celle d'avant.
const MODELES = await Promise.all(VOITURES.map(async (f) => ({ id: f.id, plan: await f.charger() })));
const maillages = (o: Object3D): Mesh[] => {
  const out: Mesh[] = [];
  o.traverse((x) => void ((x as Mesh).isMesh && out.push(x as Mesh)));
  return out;
};
const construire = (plan: PlanVoiture, palier: 1 | 2, plus: Partial<OptionsVoiture> = {}) => construireVoiture(plan, { palier, couleur: LIVREE.orange, numero: "8", materiaux: palier > 1 ? MATERIAUX_2 : undefined, ...plus });
const empreinte = (g: BufferGeometry) => ["position", "normal", "color"].map((n) => Array.from(g.getAttribute(n).array).reduce((h, v) => (h * 31 + Math.round(v * 1e5)) % 1e9, 7));
const trace = (o: Object3D) => JSON.stringify(maillages(o).map((m) => empreinte(m.geometry)));

/** La plus petite profondeur vue par l'œil du capot, le regard incliné au plus dans chaque sens. */
function profondeurCapot(v: ReturnType<typeof construire>): number {
  v.group.updateMatrixWorld(true);
  const m = maillages(v.group);
  const oeil = new Vector3(HOOD_MOUNT.x, HOOD_MOUNT.y + v.oeil.dy, HOOD_MOUNT.z + v.oeil.dz);
  const avant = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
  const tan = Math.tan((108 * Math.PI) / 360);
  const T = HOOD_MAX_TILT;
  let proche = Infinity;
  for (const [x, y, z] of [[0, 0, 0], [-T, 0, 0], [T, 0, 0], [0, 0, T], [0, 0, -T], [0, T, 0], [0, -T, 0], [-T * 0.7, 0, T * 0.7]] as const) {
    const vue = avant.clone().multiply(new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ")));
    const axe = new Vector3(0, 0, -1).applyQuaternion(vue);
    for (let iy = -4; iy <= 4; iy++)
      for (let ix = -6; ix <= 6; ix++) {
        const dir = new Vector3((ix / 6) * tan * 2.4, (iy / 4) * tan, -1).normalize().applyQuaternion(vue);
        const hit = new Raycaster(oeil, dir, 0, 3).intersectObjects(m, false)[0];
        if (hit) proche = Math.min(proche, hit.distance * dir.dot(axe));
      }
  }
  const bas = new Raycaster(oeil, new Vector3(0, -1, 0), 0, 5).intersectObjects(m, false)[0];
  expect(bas?.distance).toBeGreaterThanOrEqual(0.25); // le capot est sous l'œil, pas autour
  return proche;
}

beforeEach(() => activer(true));
afterEach(() => activer(false));

describe.each(MODELES)("voiture douce : $id", ({ plan }) => {
  it("six maillages au plus ; ≤ 4 000 triangles au palier 1, ≤ 12 000 aux paliers 2 et 3 ; ombrage lissé", () => {
    const [p1, p2] = [construire(plan, 1), construire(plan, 2)];
    console.log(`lot TR6, triangles ${plan.nom} : ${p1.triangles} / ${p2.triangles}`);
    for (const v of [p1, p2]) {
      expect(maillages(v.group).length).toBeLessThanOrEqual(6);
      expect((maillages(v.group)[0]!.material as MeshStandardMaterial).flatShading).toBe(false);
      for (const m of maillages(v.group)) for (const n of ["position", "normal"]) expect(Array.from(m.geometry.getAttribute(n).array).every(Number.isFinite)).toBe(true);
    }
    expect(p1.triangles).toBeLessThanOrEqual(4000);
    expect(p2.triangles).toBeGreaterThan(p1.triangles);
    expect(p2.triangles).toBeLessThanOrEqual(12000);
  });

  it("les roues aux points de contact ; la silhouette : |x| ≤ 1,06 m, longueur ≤ 4,75 m, hauteur ≤ 1,4 m, rien sous le sol", () => {
    for (const palier of [1, 2] as const) {
      const v = construire(plan, palier);
      expect(maillages(v.group).slice(2).map((r) => r.position.toArray())).toEqual([[HALF_TRACK, WHEEL_RADIUS, AXLE_FRONT], [-HALF_TRACK, WHEEL_RADIUS, AXLE_FRONT], [HALF_TRACK, WHEEL_RADIUS, -AXLE_REAR], [-HALF_TRACK, WHEEL_RADIUS, -AXLE_REAR]]);
      v.group.updateMatrixWorld(true);
      const b = new Box3().setFromObject(v.group, true);
      expect(Math.max(-b.min.x, b.max.x)).toBeLessThanOrEqual(1.06);
      expect(b.max.z - b.min.z).toBeLessThanOrEqual(4.75);
      expect(b.max.y).toBeLessThanOrEqual(1.4);
      expect(b.min.y).toBeGreaterThanOrEqual(0);
    }
  });

  it("vue capot : rien à moins de HOOD_CLEARANCE, le regard incliné au maximum, aux deux paliers", () => {
    for (const palier of [1, 2] as const) expect(profondeurCapot(construire(plan, palier))).toBeGreaterThanOrEqual(HOOD_CLEARANCE);
  });

  it("tout le Garage monté, avec chaque jante : ≤ 5 000 et 14 000 triangles, six maillages, silhouette et vue capot des kits", () => {
    const kit = { aileron: "haut", lame: "lame", jupes: "jupes", capot: "prises", echappement: "quad", janteFini: "chrome", livree: "flammes", deuxTons: "toit" };
    const monter = (roue: string, palier: 1 | 2) => construire(plan, palier, { habillage: habillage({ pieces: piecesLues({ ...kit, roue }), couleur: LIVREE.orange, idCouleur: "orange", dessiner: () => undefined }) });
    for (const roue of PIECES.roue)
      for (const palier of [1, 2] as const) {
        const v = monter(roue, palier);
        expect(v.triangles, roue).toBeLessThanOrEqual(palier > 1 ? 14000 : 5000);
        expect(maillages(v.group).length).toBeLessThanOrEqual(6);
      }
    const v = monter("nervures", 2);
    const b = new Box3().setFromObject(v.group, true);
    expect(Math.max(-b.min.x, b.max.x)).toBeLessThanOrEqual(1.1);
    expect(b.max.z - b.min.z).toBeLessThanOrEqual(4.85);
    expect(b.max.y).toBeLessThanOrEqual(1.85);
    expect(profondeurCapot(v)).toBeGreaterThanOrEqual(HOOD_CLEARANCE);
  });

  it("chaque motif se peint sans toucher à la géométrie ; les feux stop s'allument", () => {
    const v = construire(plan, 1);
    const avant = trace(v.group);
    for (const motif of MOTIFS) v.peindre(0x2f6bdf, "27", motif);
    expect(trace(v.group)).toBe(avant);
    const c = maillages(v.group)[1]!.geometry.getAttribute("color");
    const eteint = c.getX(c.count - 1);
    v.update({ forward: 0, steerAngle: 0, braking: true, droop: [0, 0, 0, 0], dt: 1 / 60 });
    expect(c.getX(c.count - 1)).toBeGreaterThan(eteint * 3);
  });

  it("le fantôme ne change pas ; sans la recette, la voiture est celle d'avant, sommet pour sommet", () => {
    const [fantome, douce] = [trace(construireFantome(plan, 0x57b4ff).group), trace(construire(plan, 1).group)];
    activer(false);
    expect(trace(construireFantome(plan, 0x57b4ff).group)).toBe(fantome);
    const ancienne = trace(construire(plan, 1).group);
    expect(ancienne).not.toBe(douce);
    activer(true);
    expect(trace(construire(plan, 1).group)).toBe(douce);
    activer(false);
    expect(trace(construire(plan, 1).group)).toBe(ancienne);
  });

  it("les courbes passent par toutes les clés et ne montent jamais plus haut qu'elles", () => {
    const cles = plan.cles.map(profilTole);
    const de = courbes(cles, [plan.zones.pareBrise[1], plan.zones.lunette[0]]);
    for (const k of cles) de(k.z).pts.forEach((p, i) => (expect(p[0]).toBeCloseTo(k.pts[i]![0], 6), expect(p[1]).toBeCloseTo(k.pts[i]![1], 6)));
    const haut = Math.max(...cles.flatMap((k) => k.pts.map((p) => p[1])));
    for (let z = cles[0]!.z; z <= cles.at(-1)!.z; z += 0.03) for (const p of de(z).pts) expect(p[1]).toBeLessThanOrEqual(haut + 1e-9);
  });
});

describe("défauts trouvés en relisant la planche", () => {
  const plan = (id: string) => MODELES.find((m) => m.id === id)!.plan;
  /** La couleur (sommets) de la première surface touchée. */
  const touche = (v: ReturnType<typeof construire>, de: Vector3, vers: Vector3) => {
    v.group.updateMatrixWorld(true);
    const h = new Raycaster(de, vers, 0, 5).intersectObjects(maillages(v.group), false)[0]!;
    const c = (h.object as Mesh).geometry.getAttribute("color");
    return { y: h.point.y, c: [c.getX(h.face!.a), c.getY(h.face!.a), c.getZ(h.face!.a)] as const };
  };

  it("l'aile du pick-up ne dépasse pas dans la benne : le plancher est plat au droit des roues", () => {
    for (const palier of [1, 2] as const) {
      const v = construire(plan("pickup"), palier);
      const y = (x: number, z: number) => touche(v, new Vector3(x, 1.8, z), new Vector3(0, -1, 0)).y;
      for (const x of [0.6, 0.7, 0.75]) for (const dz of [-0.2, 0, 0.2]) expect(y(x, -AXLE_REAR + dz), `x ${x}`).toBeLessThan(0.77); // plancher à 0,732 m, bord arrondi à 0,755
    }
  });

  it("le passage de roue ne perce pas le dessus d'une aile peinte : aucune tache noire vue d'en haut", () => {
    for (const id of ["gt", "evolution", "civile", "muscle", "roadster", "proto", "rallye"])
      for (const palier of [1, 2] as const) {
        const v = construire(plan(id), palier);
        for (const x of [0.76, 0.82, 0.88, 0.94, 0.99]) for (const dz of [-0.15, 0, 0.15]) expect(Math.max(...touche(v, new Vector3(x, 1.8, AXLE_FRONT + dz), new Vector3(0, -1, 0)).c), `${id} P${palier} x ${x} z ${dz}`).toBeGreaterThan(0.15);
      }
  });

  it("le clignotant de la GT est entier : ambre sur toute sa largeur, sans morceau de boîtier", () => {
    for (const palier of [1, 2] as const) {
      const v = construire(plan("gt"), palier);
      for (const x of [0.66, 0.7, 0.74]) for (const y of [0.385, 0.4, 0.415]) {
        const { c } = touche(v, new Vector3(x, y, 4), new Vector3(0, 0, -1));
        expect(c[0], `P${palier} x ${x} y ${y} : ${c}`).toBeGreaterThan(0.5);
        expect(c[1]).toBeGreaterThan(0.15);
      }
    }
  });
});
