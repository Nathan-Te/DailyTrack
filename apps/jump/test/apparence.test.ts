import { describe, expect, it } from "vitest";
import { AURORE, COULEURS_CORPS, LOOK_DEFAUT, OBJETS_A_GAGNER, objetLook } from "@cdj/jump-sim/src/look";
import { contrastRatio, hueDistance, hueOf } from "../src/contrast";
import { HAZARD, PLAYER, THEMES, THEME_NAMES, backdropColors, solidColors } from "../src/themes";
import { Box3, Mesh, MeshBasicMaterial } from "three";
import { PLAYER_HEIGHT, PLAYER_WIDTH, UNITS_PER_TILE } from "@cdj/jump-sim";
import { creerPersonnage } from "@cdj/visuels/plateformes/three";
import { STEP, restLook } from "../src/look";
import { piedsDe, tenueDuJoueur } from "../src/tenueJoueur";
import { fondsDuCorps, lisible } from "./lisible";
import { PERSO_REPOS, YEUX, corpsDuPerso, piedsDuPerso, type Forme } from "../src/apparence/course-lookDessin";
import { debloques, ecrireGarde, equiper, etatLocal, lireGarde, marquerVus, noterChute, nouveaux, progresLocal, type HoteLook, type JourJoue } from "../src/apparence/course-lookDonnees";

// Lot JCG7 — le look de Jumpy côté jeu : les couleurs du corps se lisent sur chaque thème (et sur le Désert à venir), aucune n'est rouge (le rouge est aux dangers) ; ce que le jeu garde sous `jump:look`,
// le calcul local des objets gagnés (campagne, défis du jour, chutes) et le déblocage de l'arrivée. La table et le calcul : `packages/jump-sim/test/look.test.ts` ; le serveur : `apps/api/test/jumpLook.test.ts`.

const couleurs = (): [string, number][] => [
  ...Object.entries(COULEURS_CORPS)
    .filter((e): e is [string, number] => typeof e[1] === "number")
    .map(([k, v]) => [k, v] as [string, number]),
  ...AURORE.map((c, i) => [`aurore ${i + 1}`, c] as [string, number]),
];

describe("couleurs du corps (contraste)", () => {
  it("huit couleurs : le jaune de départ (celui du jeu) et sept autres", () => {
    expect(Object.keys(COULEURS_CORPS)).toHaveLength(8);
    expect(COULEURS_CORPS[LOOK_DEFAUT.corps]).toBe(PLAYER);
  });
  it("chaque couleur (et chaque teinte de l'Aurore) se lit à 3:1 sur chaque fond et chaque sol des six thèmes (le Désert compris, pour le jaune de départ et sur ses seuls sols : sans cerne autour du personnage, le ciel couleur sable en est exempté et les autres corps n'y atteignent pas 3:1, décision à Nathan, lot JC2)", () => {
    expect([...THEME_NAMES]).toContain("desert");
    for (const n of THEME_NAMES) {
      const t = THEMES[n];
      for (const [nom, c] of couleurs()) if (t.contour === undefined || c === PLAYER) for (const x of fondsDuCorps(t, backdropColors(t), solidColors(t))) expect(lisible(t, c, x, false), `${n} ${nom} sur ${x.toString(16)}`).toBe(true);
    }
  });
  it("lot JC2 : le cerne du Désert entoure le corps et les pieds, et la tenue ne le reteinte pas ; sans cerne demandé, aucun maillage de plus", () => {
    const taille = { couleur: PLAYER, largeur: PLAYER_WIDTH / UNITS_PER_TILE, hauteur: PLAYER_HEIGHT / UNITS_PER_TILE };
    const mailles = (p: ReturnType<typeof creerPersonnage>): Mesh[] => {
      const out: Mesh[] = [];
      p.groupe.traverse((o) => void (o instanceof Mesh && out.push(o)));
      return out;
    };
    const nu = mailles(creerPersonnage(taille));
    const cerne = creerPersonnage({ ...taille, contour: THEMES.desert.contour });
    const cernes = mailles(cerne).filter((m) => m.userData.cerne);
    expect(nu.filter((m) => m.userData.cerne)).toEqual([]);
    expect(cernes).toHaveLength(3);
    expect(mailles(cerne)).toHaveLength(nu.length + 3);
    tenueDuJoueur(cerne.groupe, PLAYER).teinter(0xc3a0ff);
    for (const m of cernes) expect((m.material as MeshBasicMaterial).color.getHex()).toBe(THEMES.desert.contour);
  });
  it("aucune couleur n'est rouge : loin de la teinte des dangers, ou peu saturée", () => {
    for (const [nom, c] of couleurs()) expect(hueDistance(c, HAZARD) >= 30 || hueOf(c).chroma < 0.3, `${nom} ${c.toString(16)}`).toBe(true);
  });
});

/** Un stockage en mémoire. */
function memoire(init: Record<string, string> = {}): { getItem(k: string): string | null; setItem(k: string, v: string): void; data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}
const campagne = (places: Record<string, number>): string => JSON.stringify({ v: 1, n: Object.fromEntries(Object.entries(places).map(([p, m]) => [p, { t: 2000, d: 0, m }])) });
const hote = (store: ReturnType<typeof memoire>, jours: JourJoue[] = []): HoteLook => ({ store, jours: () => jours, serveur: null });

describe("ce que le jeu garde (`jump:look`)", () => {
  it("lu sans erreur, même illisible ; un look mal formé reprend celui de départ", () => {
    expect(lireGarde(memoire({ "jump:look": "pas du json" }))).toEqual({ look: { ...LOOK_DEFAUT }, chutes: 0, vus: [], attente: false });
    expect(lireGarde(null).look).toEqual(LOOK_DEFAUT);
    expect(lireGarde(memoire({ "jump:look": JSON.stringify({ v: 1, look: { corps: "rouge", chapeau: "casquette" }, chutes: -4 }) }))).toMatchObject({ look: { corps: "jaune", chapeau: "casquette" }, chutes: 0 });
  });
  it("les chutes de l'appareil s'ajoutent", () => {
    const s = memoire();
    noterChute(s);
    noterChute(s, 3);
    expect(lireGarde(s).chutes).toBe(4);
  });
});

describe("le calcul local des objets gagnés", () => {
  it("la campagne, les défis du jour (une archive non finie ne compte pas) et les chutes", () => {
    const s = memoire({ "jump:campagne": campagne({ "1-1": 1, "1-2": 0, "1-3": 3 }) });
    const p = progresLocal(s, [
      { date: "2026-11-01", medal: "gold", best: 3000 },
      { date: "2026-11-02", medal: null, best: null },
    ], 12);
    expect(p).toMatchObject({ premierNiveau: true, niveaux: 3, or: 3, diamant: 1, jours: 1, chutes: 12 }); // « or » : or ou mieux (1-1, 1-2 et le jour)
  });
  it("un look gardé avec un objet non gagné est montré avec celui de départ à sa place", () => {
    const s = memoire({ "jump:campagne": campagne({ "1-1": 4 }) });
    ecrireGarde(s, { look: { ...LOOK_DEFAUT, chapeau: "casquette", corps: "ciel" }, chutes: 0, vus: [], attente: false });
    const e = etatLocal(hote(s));
    expect(e.look).toMatchObject({ chapeau: "casquette", corps: "jaune" });
    expect(e.nombre).toBe(1);
    expect(e.total).toBe(OBJETS_A_GAGNER);
  });
  it("équiper : refusé sans l'objet ; gardé sur l'appareil sinon", async () => {
    const s = memoire({ "jump:campagne": campagne({ "1-1": 4 }) });
    const h = hote(s);
    const e = etatLocal(h);
    expect(await equiper(h, e, { ...e.look, corps: "menthe" })).toMatchObject({ ok: false, code: "look_locked" });
    expect(lireGarde(s).look.corps).toBe("jaune");
    expect(await equiper(h, e, { ...e.look, chapeau: "casquette" })).toMatchObject({ ok: true });
    expect(lireGarde(s).look.chapeau).toBe("casquette");
  });
  it("le déblocage de l'arrivée : les objets gagnés entre deux calculs, sans ceux de départ ; « Nouveau ! » jusqu'à ce que l'écran Look les montre", () => {
    const s = memoire({ "jump:campagne": campagne({ "1-1": 4, "1-2": 4 }) });
    const h = hote(s);
    const avant = etatLocal(h).gagnes;
    s.setItem("jump:campagne", campagne({ "1-1": 4, "1-2": 4, "1-3": 4 }));
    const apres = etatLocal(h).gagnes;
    expect(debloques(avant, apres)).toEqual(["ronds"]);
    expect(objetLook("ronds")?.cat).toBe("yeux");
    expect(nouveaux(h, apres).sort()).toEqual(["casquette", "ronds"]);
    marquerVus(h, apres);
    expect(nouveaux(h, apres)).toEqual([]);
  });
});

describe("les textes du look", () => {
  it("français et anglais : mêmes clés, aucune vide, mêmes paramètres ; un nom pour chacun des 40 objets", async () => {
    const { fr } = await import("../src/catalogue.look.fr");
    const { en } = await import("../src/catalogue.look.en");
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    const params = (v: string): string[] => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
    for (const [k, v] of Object.entries(fr)) {
      const e = (en as Record<string, string>)[k]!;
      expect(v.trim(), k).not.toBe("");
      expect(e.trim(), k).not.toBe("");
      expect(params(e), k).toEqual(params(v));
    }
    const { OBJETS_LOOK } = await import("@cdj/jump-sim/src/look");
    for (const o of OBJETS_LOOK) expect((fr as Record<string, string>)[`look.objet.${o.id}`], o.id).toBeTruthy();
  });
});

describe("le personnage hors de la course est celui du jeu (retouche de JCG7)", () => {
  it("les mesures recopiées par le dessin SVG sont celles du jeu (boîte, jambes, pieds, regard au repos, teinte des pieds)", () => {
    expect(PERSO_REPOS.largeur).toBe(PLAYER_WIDTH / UNITS_PER_TILE);
    expect(PERSO_REPOS.hauteur).toBe(PLAYER_HEIGHT / UNITS_PER_TILE);
    expect(PERSO_REPOS.jambe).toBe(STEP.leg);
    expect(PERSO_REPOS.pied).toEqual({ l: STEP.footW, h: STEP.footH, x: STEP.footX });
    const r = restLook();
    expect([r.eyeX, r.eyeY]).toEqual([PERSO_REPOS.regard.x, PERSO_REPOS.regard.y]);
    for (const c of [PLAYER, ...Object.values(COULEURS_CORPS).filter((v): v is number => typeof v === "number"), ...AURORE, 0x000000, 0xffffff]) expect(piedsDuPerso(c)).toBe(piedsDe(c));
  });
  it("chaque rectangle du dessin (corps, pieds, blancs et pupilles des yeux) est celui de `creerPersonnage` au repos, dans le repère de la maquette", () => {
    const PW = PLAYER_WIDTH / UNITS_PER_TILE;
    const PH = PLAYER_HEIGHT / UNITS_PER_TILE;
    const perso = creerPersonnage({ couleur: PLAYER, largeur: PW, hauteur: PH });
    perso.poser({ look: restLook(), blink: 0, squashAmount: 1 });
    perso.groupe.updateMatrixWorld(true);
    // Les rectangles du vrai personnage, en unités de la maquette (x 3 à 37 pour le corps, y vers le bas, les pieds à 41), rangés par couleur puis de gauche à droite.
    const vrais: { f: number; x: number; y: number; w: number; h: number }[] = [];
    perso.groupe.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const b = new Box3().setFromObject(o);
      vrais.push({ f: o.material.color.getHex(), x: 20 + (b.min.x * 34) / PW, y: 41 - (b.max.y * 35) / PH, w: ((b.max.x - b.min.x) * 34) / PW, h: ((b.max.y - b.min.y) * 35) / PH });
    });
    const dessin = [...corpsDuPerso("#ffd23f", `#${piedsDe(PLAYER).toString(16).padStart(6, "0")}`), ...YEUX.classiques!].map((f: Forme) => {
      if (f.k !== "r") throw new Error("le personnage n'a que des rectangles");
      return { f: Number.parseInt(f.f.slice(1), 16), x: f.x, y: f.y, w: f.w, h: f.h };
    });
    const ranger = (l: typeof vrais) => [...l].sort((a, b) => a.f - b.f || a.x - b.x);
    const a = ranger(vrais);
    const d = ranger(dessin);
    expect(d.map((r) => r.f)).toEqual(a.map((r) => r.f));
    for (let i = 0; i < a.length; i++) for (const k of ["x", "y", "w", "h"] as const) expect(d[i]![k]).toBeCloseTo(a[i]![k], 4); // les géométries de Three.js sont en flottants 32 bits
  });
});
