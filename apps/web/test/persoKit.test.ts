import { PIECES, piecesLues, type PiecesEquipees } from "@cdj/sim";
import { describe, expect, it } from "vitest";
import { Box3, Euler, Mesh, Object3D, Quaternion, Raycaster, Vector3 } from "three";
import { HOOD_CLEARANCE, HOOD_MAX_TILT, HOOD_MOUNT } from "../src/cameras";
import { VOITURES } from "../src/voiture/catalogue";
import { LIVREE } from "../src/voiture/livree";
import { MATERIAUX_2 } from "../src/voiture/materiaux2";
import { construireVoiture } from "../src/voiture/modele";
import { COMPATIBILITE, MODELE_DE } from "../src/voiture/persoDonnees";
import { habillage } from "../src/voiture/persoHabillage";

// Lot TCG11c — les kits de carrosserie et les jantes sont de la vraie géométrie : sur chaque voiture, tout monté à la fois, ils tiennent le budget de triangles, n'ajoutent aucun maillage (donc aucun
// appel de rendu), restent dans la silhouette et ne bouchent pas la vue capot. La conduite ne les lit pas : rendu seul.

const MODELES = await Promise.all(VOITURES.map(async (f) => ({ id: f.id, plan: await f.charger() })));

const maillages = (o: Object3D): Mesh[] => {
  const out: Mesh[] = [];
  o.traverse((x) => {
    if ((x as Mesh).isMesh) out.push(x as Mesh);
  });
  return out;
};

const construire = (i: number, palier: 1 | 2, pieces: PiecesEquipees) => {
  const { plan } = MODELES[i]!;
  return construireVoiture(plan, { palier, couleur: LIVREE.orange, numero: "8", materiaux: palier > 1 ? MATERIAUX_2 : undefined, habillage: habillage({ pieces, couleur: LIVREE.orange, idCouleur: "orange", dessiner: () => undefined }) });
};

const TOUT = piecesLues({ aileron: "haut", lame: "lame", jupes: "jupes", capot: "prises", echappement: "quad", roue: "nervures", janteFini: "chrome", livree: "flammes", deuxTons: "toit" });
const KITS = PIECES.aileron.flatMap((aileron) => [piecesLues({ aileron, lame: "lame", jupes: "jupes", capot: "prises", echappement: "double" })]);

describe.each(MODELES.map((m, i) => [m.id, i] as const))("kits et jantes : %s", (id, i) => {
  it("tout monté : six maillages au plus, ≤ 5 000 triangles au palier 1 et ≤ 14 000 au palier 2", () => {
    for (const roue of PIECES.roue) {
      const p1 = construire(i, 1, piecesLues({ ...TOUT, roue }));
      const p2 = construire(i, 2, piecesLues({ ...TOUT, roue }));
      for (const v of [p1, p2]) expect(maillages(v.group).length).toBeLessThanOrEqual(6);
      expect(p1.triangles, roue).toBeLessThanOrEqual(5000);
      expect(p2.triangles, roue).toBeLessThanOrEqual(14000);
    }
  });

  it("rien ne déborde de la silhouette (|x| ≤ 1,1 m, longueur ≤ 4,85 m, au-dessus du sol, hauteur ≤ 1,85 m), et le kit pose bien sa géométrie", () => {
    const nu = construire(i, 1, piecesLues({}));
    for (const kit of KITS) {
      const v = construire(i, 2, kit);
      v.group.updateMatrixWorld(true);
      const b = new Box3().setFromObject(v.group, true);
      expect(Math.max(-b.min.x, b.max.x), kit.aileron).toBeLessThanOrEqual(1.1);
      expect(b.max.z - b.min.z, kit.aileron).toBeLessThanOrEqual(4.85);
      expect(b.min.y, kit.aileron).toBeGreaterThanOrEqual(0);
      expect(b.max.y, kit.aileron).toBeLessThanOrEqual(1.85);
    }
    const plein = construire(i, 1, TOUT);
    const c = COMPATIBILITE[MODELE_DE[id]!];
    if (c.lame || c.jupes || c.aileron) expect(plein.triangles).not.toBe(nu.triangles);
  });

  it("vue capot : rien à moins de HOOD_CLEARANCE dans le champ, le regard incliné au maximum, avec tout le kit", () => {
    const v = construire(i, 2, TOUT);
    v.group.updateMatrixWorld(true);
    const m = maillages(v.group);
    const eye = new Vector3(HOOD_MOUNT.x, HOOD_MOUNT.y + v.oeil.dy, HOOD_MOUNT.z + v.oeil.dz);
    const avant = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
    const tanV = Math.tan((108 * Math.PI) / 360);
    for (const tilt of [new Euler(0, 0, 0), new Euler(-HOOD_MAX_TILT, 0, 0, "YXZ"), new Euler(HOOD_MAX_TILT, 0, 0, "YXZ"), new Euler(0, 0, HOOD_MAX_TILT, "YXZ"), new Euler(0, HOOD_MAX_TILT, 0, "YXZ")]) {
      const vue = avant.clone().multiply(new Quaternion().setFromEuler(tilt));
      const axe = new Vector3(0, 0, -1).applyQuaternion(vue);
      let proche = Infinity;
      for (let iy = -4; iy <= 4; iy++)
        for (let ix = -6; ix <= 6; ix++) {
          const dir = new Vector3((ix / 6) * tanV * 2.4, (iy / 4) * tanV, -1).normalize().applyQuaternion(vue);
          const hit = new Raycaster(eye, dir, 0, 3).intersectObjects(m, false)[0];
          if (hit) proche = Math.min(proche, hit.distance * dir.dot(axe));
        }
      expect(proche).toBeGreaterThanOrEqual(HOOD_CLEARANCE);
    }
  });
});
