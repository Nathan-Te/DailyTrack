import { describe, expect, it } from "vitest";
import { Box3, Mesh, MeshBasicMaterial } from "three";
import { AURORE, COULEURS_CORPS } from "@cdj/jump-sim/src/look";
import { PLAYER_HEIGHT, PLAYER_WIDTH, UNITS_PER_TILE } from "@cdj/jump-sim";
import { CERNE_PERSONNAGE, creerPersonnage } from "@cdj/visuels/plateformes/three";
import { contrastRatio } from "../src/contrast";
import { restLook } from "../src/look";
import { cerneVisible, tenueDuJoueur } from "../src/tenueJoueur";
import { PLAYER, THEMES, THEME_NAMES, solidColors } from "../src/themes";
import { backdropColors } from "./fonds";
import { cerneDuCorps, fondsDuCorps, lisible, lisibleCorps } from "./lisible";

// Lot JCG8 — **le cerne des corps non jaunes sur le Désert** (décision de Nathan, suite de la question du lot JC2 : « corps sans cerne »). Le Désert, seul thème clair (`Theme.contour`), cerne d'un trait fin et sombre
// tout corps qui n'est pas le jaune de départ ; le jaune garde son absence de cerne ; les cinq autres thèmes n'ont aucun cerne. Le rendu est celui de `scene.ts` : `creerPersonnage({ …, contour: theme.contour })`, puis
// la tenue (`tenueJoueur.ts`) montre ou cache le cerne selon la teinte. La règle de lisibilité des corps est `test/lisible.ts` (`lisibleCorps`).

const TAILLE = { couleur: PLAYER, largeur: PLAYER_WIDTH / UNITS_PER_TILE, hauteur: PLAYER_HEIGHT / UNITS_PER_TILE };
const NON_JAUNES: [string, number][] = [
  ...Object.entries(COULEURS_CORPS)
    .filter((e): e is [string, number] => typeof e[1] === "number" && e[1] !== PLAYER)
    .map(([k, v]) => [k, v] as [string, number]),
  ...AURORE.map((c, i) => [`aurore ${i + 1}`, c] as [string, number]),
];
const ALL = THEME_NAMES.map((n) => THEMES[n]);

/** Le personnage tel que `scene.ts` le construit sur ce thème, habillé de ce corps (`null` : le jaune de départ), avec ses cernes. */
function perso(theme: (typeof ALL)[number], corps: number | null) {
  const p = creerPersonnage({ ...TAILLE, contour: theme.contour });
  const tenue = tenueDuJoueur(p.groupe, PLAYER);
  tenue.teinter(corps);
  const cernes: Mesh[] = [];
  p.groupe.traverse((o) => void (o instanceof Mesh && o.userData.cerne && cernes.push(o)));
  return { p, cernes };
}

describe("le cerne du corps (lot JCG8)", () => {
  it("la règle : un corps teinté d'autre chose que le jaune de départ est cerné ; le jaune (teinte nulle ou égale à la base) ne l'est pas", () => {
    expect(cerneVisible(null, PLAYER)).toBe(false);
    expect(cerneVisible(PLAYER, PLAYER)).toBe(false);
    for (const [nom, c] of NON_JAUNES) expect(cerneVisible(c, PLAYER), nom).toBe(true);
  });

  it("sur le Désert : le jaune de départ n'a aucun cerne visible, chaque autre corps (et chaque teinte de l'Aurore) montre ses trois cernes (corps et deux pieds), de la couleur du thème", () => {
    const d = THEMES.desert;
    expect(d.contour).toBeDefined();
    const jaune = perso(d, null);
    expect(jaune.cernes).toHaveLength(3);
    for (const m of jaune.cernes) expect(m.visible).toBe(false);
    for (const [nom, c] of NON_JAUNES) {
      const { cernes } = perso(d, c);
      expect(cernes, nom).toHaveLength(3);
      for (const m of cernes) {
        expect(m.visible, nom).toBe(true);
        expect((m.material as MeshBasicMaterial).color.getHex(), nom).toBe(d.contour);
      }
    }
  });

  it("l'Aurore et le retour au jaune : le cerne reste tant que la teinte change, et disparaît quand le corps redevient le jaune de départ", () => {
    const d = THEMES.desert;
    const { p, cernes } = perso(d, null);
    const tenue = tenueDuJoueur(p.groupe, PLAYER);
    for (const c of AURORE) {
      tenue.teinter(c);
      expect(cernes.every((m) => m.visible)).toBe(true);
    }
    tenue.teinter(null);
    expect(cernes.some((m) => m.visible)).toBe(false);
    tenue.teinter(0xc3a0ff);
    expect(cernes.every((m) => m.visible)).toBe(true);
  });

  it("le cerne est fin et suit le corps : une fraction de tuile de plus de chaque côté, derrière le corps et les pieds, rien de plus à l'écran que ces trois maillages", () => {
    const d = THEMES.desert;
    const nu = perso(THEMES.foret, null).p;
    const cerne = perso(d, 0x5ee2a0).p;
    const mailles = (g: typeof nu): Mesh[] => {
      const out: Mesh[] = [];
      g.groupe.traverse((o) => void (o instanceof Mesh && out.push(o)));
      return out;
    };
    expect(mailles(cerne)).toHaveLength(mailles(nu).length + 3);
    expect(CERNE_PERSONNAGE).toBeLessThanOrEqual(0.1);
    // Les cernes débordent la boîte du personnage d'au plus `CERNE_PERSONNAGE` de chaque côté (la boîte de collision et `?hitbox` ne changent pas : le cerne est un maillage d'affichage).
    cerne.groupe.updateMatrixWorld(true);
    const boite = new Box3();
    const bc = new Box3();
    for (const m of mailles(cerne)) {
      if (m.userData.cerne) bc.expandByObject(m);
      else boite.expandByObject(m);
    }
    expect(bc.min.x).toBeGreaterThanOrEqual(boite.min.x - CERNE_PERSONNAGE - 1e-6);
    expect(bc.max.x).toBeLessThanOrEqual(boite.max.x + CERNE_PERSONNAGE + 1e-6);
    expect(bc.max.y).toBeLessThanOrEqual(boite.max.y + CERNE_PERSONNAGE + 1e-6);
    // Posés, les cernes sont derrière le corps et les pieds (profondeur plus petite que celle des pieds, 0,02) : le corps et les yeux restent devant.
    const posé = perso(d, 0x5ee2a0);
    posé.p.poser({ look: restLook() });
    for (const m of posé.cernes) expect(m.position.z).toBeLessThan(0);
  });

  it("sur les cinq autres thèmes : aucun corps n'a de cerne (aucun maillage de plus), le jaune comme les autres", () => {
    for (const t of ALL) {
      if (t.name === "desert") continue;
      expect(t.contour, t.name).toBeUndefined();
      for (const corps of [null, ...NON_JAUNES.map(([, c]) => c)]) {
        const { cernes } = perso(t, corps);
        expect(cernes, `${t.name} ${corps}`).toHaveLength(0);
        expect(cerneDuCorps(t, corps ?? PLAYER), t.name).toBeUndefined();
      }
    }
  });
});

describe("la lisibilité des corps sur le Désert (lot JCG8)", () => {
  const d = THEMES.desert;
  const fonds = [...backdropColors(d), ...solidColors(d)];

  it("chaque corps non jaune se lit sur chaque fond (ciel, plans, sols) : le plein à 3:1, ou bien son cerne à 3:1 du fond et le plein à 3:1 du cerne", () => {
    for (const [nom, c] of NON_JAUNES) {
      expect(cerneDuCorps(d, c), nom).toBe(d.contour);
      expect(fondsDuCorps(d, backdropColors(d), solidColors(d), c), nom).toEqual(fonds);
      for (const f of fonds) expect(lisibleCorps(d, c, f), `${nom} ${c.toString(16)} sur ${f.toString(16)}`).toBe(true);
      // Le plein se détache de son cerne, quel que soit le fond.
      expect(contrastRatio(c, d.contour!), nom).toBeGreaterThanOrEqual(3);
    }
  });

  it("le cerne n'est pas un artifice : sans lui, les corps mesurés à 2,3 – 2,95:1 sur les sols échouent, et chaque fond où le plein échoue est tenu par le cerne à 3:1 au moins", () => {
    const sans = NON_JAUNES.filter(([, c]) => solidColors(d).some((f) => contrastRatio(c, f) < 3));
    expect(sans.map(([n]) => n).sort()).toEqual(expect.arrayContaining(["ciel", "lilas", "menthe", "rose"]));
    for (const [nom, c] of NON_JAUNES) {
      for (const f of fonds) {
        if (contrastRatio(c, f) >= 3) continue;
        expect(lisible(d, c, f, false), `${nom} sans cerne ${f.toString(16)}`).toBe(false);
        expect(contrastRatio(d.contour!, f), `${nom} cerne sur ${f.toString(16)}`).toBeGreaterThanOrEqual(3);
      }
    }
    // Le ciel et les plans (couleur sable) ne sont tenus que par le cerne : le plein n'y atteint pas 3:1 (mesuré 1,0 à 1,6:1).
    for (const [nom, c] of NON_JAUNES) for (const f of backdropColors(d)) expect(contrastRatio(c, f), nom).toBeLessThan(3);
  });

  it("le jaune de départ, sans cerne, reste jugé sur les seuls sols du Désert (le ciel couleur sable en est exempté) et s'y lit directement à 3:1", () => {
    expect(cerneDuCorps(d, PLAYER)).toBeUndefined();
    expect(fondsDuCorps(d, backdropColors(d), solidColors(d), PLAYER)).toEqual(solidColors(d));
    for (const f of solidColors(d)) {
      expect(contrastRatio(PLAYER, f)).toBeGreaterThanOrEqual(3);
      expect(lisibleCorps(d, PLAYER, f)).toBe(true);
    }
  });

  it("sur les cinq autres thèmes la règle reste la règle directe, sur tous les fonds, pour chaque corps", () => {
    for (const t of ALL) {
      if (t.name === "desert") continue;
      for (const c of [PLAYER, ...NON_JAUNES.map(([, v]) => v)]) {
        for (const f of fondsDuCorps(t, backdropColors(t), solidColors(t), c)) expect(lisibleCorps(t, c, f), `${t.name} ${c.toString(16)} ${f.toString(16)}`).toBe(true);
        expect(fondsDuCorps(t, backdropColors(t), solidColors(t), c)).toEqual([...backdropColors(t), ...solidColors(t)]);
      }
    }
  });
});
