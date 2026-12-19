import { describe, expect, it } from "vitest";
import { NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE } from "../src/campagne";
import {
  CATEGORIES_LOOK,
  COULEURS_CORPS,
  LOOK_DEFAUT,
  MONDES_LOOK,
  NIVEAUX_PAR_MONDE_LOOK,
  OBJETS_A_GAGNER,
  OBJETS_LOOK,
  PALIERS_ETOILES,
  PROGRES_VIDE,
  avancementLook,
  compterEtoiles,
  estLookDefaut,
  lireLook,
  lookBienForme,
  lookRefuse,
  meilleureSerie,
  nombreGagnes,
  objetLook,
  objetsGagnes,
  progresLook,
  sourceLook,
  type MedailleLook,
} from "../src/look";

// Lot JCG7 : la table des objets du look et le calcul de ce qui est gagné (la règle du serveur et du jeu).
const places = (n: number, medaille: MedailleLook = null, etoiles = 0) => Array.from({ length: n }, (_, i) => ({ place: `${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, medaille, etoiles }));
const jours = (debut: number, n: number, medaille: MedailleLook = null) => Array.from({ length: n }, (_, i) => ({ jour: debut + i, medaille }));

describe("la table des objets (lot JCG7)", () => {
  it("50 objets : 6 de départ (un par catégorie) et 44 à gagner — 19 campagne (dont 4 du Désert), 8 médailles, 10 défi du jour, 1 chutes, 6 étoiles", () => {
    expect(OBJETS_LOOK).toHaveLength(50);
    expect(OBJETS_A_GAGNER).toBe(44);
    expect(new Set(OBJETS_LOOK.map((o) => o.id)).size).toBe(50);
    const parSource = (s: string) => OBJETS_LOOK.filter((o) => sourceLook(o) === s).length;
    expect([parSource("depart"), parSource("campagne"), parSource("medailles"), parSource("jour"), parSource("chutes"), parSource("etoiles")]).toEqual([6, 19, 8, 10, 1, 6]);
    for (const c of CATEGORIES_LOOK) expect(OBJETS_LOOK.filter((o) => o.cat === c && o.cond.t === "depart").map((o) => o.id)).toEqual([LOOK_DEFAUT[c]]);
  });

  it("huit couleurs de corps, le jaune de départ ; les séries valent 7, 14, 21 et 30 jours (décision de Nathan)", () => {
    const corps = OBJETS_LOOK.filter((o) => o.cat === "corps").map((o) => o.id);
    expect(corps.sort()).toEqual(Object.keys(COULEURS_CORPS).sort());
    expect(COULEURS_CORPS.jaune).toBe(0xffd23f);
    expect(OBJETS_LOOK.flatMap((o) => (o.cond.t === "serie" ? [o.cond.n] : []))).toEqual([7, 14, 21, 30]);
  });

  it("la campagne a 6 mondes de 8 niveaux, comme le registre", () => {
    expect(NIVEAUX_PAR_MONDE_LOOK).toBe(NIVEAUX_PAR_MONDE);
    expect(MONDES_LOOK * NIVEAUX_PAR_MONDE_LOOK).toBe(NIVEAUX_CAMPAGNE);
  });
});

describe("le calcul de ce qui est gagné", () => {
  it("un joueur nouveau n'a que le look de départ", () => {
    expect(objetsGagnes(PROGRES_VIDE)).toEqual(Object.values(LOOK_DEFAUT));
    expect(nombreGagnes(objetsGagnes(PROGRES_VIDE))).toBe(0);
  });

  it("finir le 1-1 gagne la casquette, et rien d'autre", () => {
    const p = progresLook({ niveaux: places(1), jours: [], chutes: 0 });
    expect(p.premierNiveau).toBe(true);
    expect(objetsGagnes(p).filter((id) => objetLook(id)!.cond.t !== "depart")).toEqual(["casquette"]);
  });

  it("un monde se gagne quand ses huit niveaux sont finis (un niveau en double ne compte qu'une fois ; hors registre : ignoré)", () => {
    const sept = progresLook({ niveaux: [...places(7), { place: "1-7", medaille: null }, { place: "9-9", medaille: null }, { place: "1-9", medaille: null }], jours: [], chutes: 0 });
    expect(sept.niveaux).toBe(7);
    expect(sept.mondes).toEqual([]);
    expect(avancementLook(objetLook("pousse")!, sept)).toEqual({ fait: 7, n: 8 });
    const huit = progresLook({ niveaux: places(8), jours: [], chutes: 0 });
    expect(huit.mondes).toEqual([1]);
    expect(objetsGagnes(huit)).toContain("pousse");
  });

  it("les médailles de la campagne et du jour comptent ensemble (Diamant = or ou mieux)", () => {
    const p = progresLook({ niveaux: places(2, "author"), jours: jours(100, 2, "gold"), chutes: 0 });
    expect([p.or, p.diamant]).toEqual([4, 2]);
    expect(objetsGagnes(p)).toContain("contents"); // 3 or
    expect(objetsGagnes(p)).toContain("aureole"); // 1 Diamant
  });

  it("la série est la plus longue suite de jours finis d'affilée, jamais perdue", () => {
    expect(meilleureSerie([1, 2, 3, 10, 11, 3, 2])).toBe(3);
    expect(meilleureSerie([])).toBe(0);
    const p = progresLook({ niveaux: [], jours: [...jours(10, 7), ...jours(40, 2)], chutes: 0 });
    expect([p.jours, p.serie]).toEqual([9, 7]);
    const g = objetsGagnes(p);
    expect(g).toContain("os"); // série de 7
    expect(g).toContain("confettis"); // premier défi
    expect(g).toContain("feuilles"); // 5 défis
    expect(g).not.toContain("anneaux"); // série de 14
  });

  it("les étoiles gagnent des objets par paliers de 24 (24, 48, 72, 96, 120, 144), le masque de chaque niveau compte ses bits", () => {
    expect(PALIERS_ETOILES).toEqual([24, 48, 72, 96, 120, 144]);
    expect([compterEtoiles(0), compterEtoiles(1), compterEtoiles(5), compterEtoiles(7), compterEtoiles(8 | 2)]).toEqual([0, 1, 2, 3, 1]);
    // 8 niveaux à 3 étoiles : 24, le premier palier.
    const p = progresLook({ niveaux: places(8, null, 7), jours: [], chutes: 0 });
    expect(p.etoiles).toBe(24);
    expect(objetsGagnes(p)).toContain("scintille");
    expect(objetsGagnes(p)).not.toContain("croissant");
    expect(objetsGagnes(progresLook({ niveaux: places(7, null, 7), jours: [], chutes: 0 }))).not.toContain("scintille");
    expect(avancementLook(objetLook("diademe")!, progresLook({ niveaux: places(30, null, 7), jours: [], chutes: 0 }))).toEqual({ fait: 90, n: 120 });
    const tout = progresLook({ niveaux: places(48, null, 7), jours: [], chutes: 0 });
    expect(tout.etoiles).toBe(144);
    expect(objetsGagnes(tout)).toContain("galaxie");
  });

  it("le Désert a ses objets : le 42ᵉ, 45ᵉ et 47ᵉ niveaux finis, puis le monde 6", () => {
    const g = (n: number) => objetsGagnes(progresLook({ niveaux: places(n), jours: [], chutes: 0 }));
    expect(g(41)).not.toContain("mirage");
    expect(g(42)).toContain("mirage");
    expect(g(45)).toContain("scarabees");
    expect(g(47)).toContain("momie");
    expect(g(47)).not.toContain("turban");
    expect(g(48)).toContain("turban");
  });

  it("250 chutes gagnent le fantôme ; tout gagner fait 44 / 44", () => {
    expect(objetsGagnes(progresLook({ niveaux: [], jours: [], chutes: 249 }))).not.toContain("fantome");
    expect(objetsGagnes(progresLook({ niveaux: [], jours: [], chutes: 250 }))).toContain("fantome");
    const tout = progresLook({ niveaux: places(48, "author", 7), jours: jours(0, 100, "author"), chutes: 300 });
    expect(nombreGagnes(objetsGagnes(tout))).toBe(44);
  });
});

describe("un look", () => {
  it("se lit sans jamais lever : une catégorie inconnue ou d'une autre catégorie reprend le départ", () => {
    expect(lireLook(null)).toEqual(LOOK_DEFAUT);
    expect(lireLook({ corps: "menthe", chapeau: "rouge", yeux: "casquette" })).toEqual({ ...LOOK_DEFAUT, corps: "menthe" });
    expect(estLookDefaut(lireLook("x"))).toBe(true);
  });

  it("est bien formé seulement avec ses six catégories, chacune de sa catégorie", () => {
    expect(lookBienForme({ ...LOOK_DEFAUT })).toBe(true);
    expect(lookBienForme({ ...LOOK_DEFAUT, x: 1 })).toBe(false);
    expect(lookBienForme({ ...LOOK_DEFAUT, corps: "casquette" })).toBe(false);
    const { corps: _c, ...sans } = LOOK_DEFAUT;
    expect(lookBienForme(sans)).toBe(false);
  });

  it("est refusé dès qu'un objet n'est pas gagné", () => {
    const gagnes = new Set(objetsGagnes(progresLook({ niveaux: places(1), jours: [], chutes: 0 })));
    expect(lookRefuse({ ...LOOK_DEFAUT, chapeau: "casquette" }, gagnes)).toBeNull();
    expect(lookRefuse({ ...LOOK_DEFAUT, chapeau: "couronne" }, gagnes)).toBe("chapeau");
  });
});
