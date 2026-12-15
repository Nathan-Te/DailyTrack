import { describe, expect, it } from "vitest";
import {
  CATEGORIES_PIECES,
  DEBLOCAGES_PIECES,
  DEBLOCAGES_PIECES_CAMPAGNE,
  PIECES,
  PIECES_PAR_DEFAUT,
  PROGRES_CAMPAGNE_VIDE,
  TOTAL_PIECES,
  avancementPiece,
  avancementPieceCampagne,
  circuitsFinis,
  clePiece,
  clesEquipees,
  coderPieces,
  decoderPieces,
  memesPieces,
  nouvellesPieces,
  pieceDeCle,
  piecesAutorisees,
  piecesCampagne,
  piecesDuJour,
  piecesGagneesDuJour,
  piecesLues,
  piecesNonGagnees,
  plusLongueSerie,
  progresGarage,
  type ProgresCampagne,
  type ProgresGarage,
  type ResultatDuJour,
  CIRCUITS_PAR_COUPE,
} from "../src";

// Lot TCG11b : les 34 pièces du Garage, leurs deux règles (Du Jour : jours, ors, auteur, séries ; campagne : circuits, coupes, Diamants) et l'équipement validé.

const dj = (o: Partial<ProgresGarage> = {}): ProgresGarage => ({ jours: 0, or: 0, auteur: 0, serie: 0, ...o });
const cg = (finis: number[] = [], diamants = 0): ProgresCampagne => ({ finis: [...finis, ...Array(8).fill(0)].slice(0, 8), diamants });
const jourJoue = (day: number): ResultatDuJour => ({ day, ms: 99_999, authorMs: null });

describe("le catalogue : 34 pièces à gagner", () => {
  it("six catégories, la première pièce de chacune est celle de départ ; 6 + 3 + 4 + 10 + 6 + 5 = 34 (décision de Nathan)", () => {
    expect(CATEGORIES_PIECES).toEqual(["flammes", "plaque", "trainee", "sticker", "jantes", "klaxon"]);
    const aGagner = Object.fromEntries(CATEGORIES_PIECES.map((c) => [c, PIECES[c].length - 1]));
    expect(aGagner).toEqual({ flammes: 6, plaque: 3, trainee: 4, sticker: 10, jantes: 6, klaxon: 5 });
    expect(TOTAL_PIECES).toBe(34);
  });

  it("chaque pièce a une règle de Du Jour et une règle de la campagne ; celle de départ n'en a pas besoin ; aucune autre n'est offerte", () => {
    for (const cat of CATEGORIES_PIECES) {
      expect(Object.keys(DEBLOCAGES_PIECES[cat])).toEqual([...PIECES[cat]]);
      expect(Object.keys(DEBLOCAGES_PIECES_CAMPAGNE[cat])).toEqual([...PIECES[cat]]);
      PIECES[cat].forEach((id, i) => {
        expect(DEBLOCAGES_PIECES[cat][id]!.type === "defaut", `${cat}:${id} Du Jour`).toBe(i === 0);
        expect(DEBLOCAGES_PIECES_CAMPAGNE[cat][id]!.type === "defaut", `${cat}:${id} campagne`).toBe(i === 0);
      });
    }
  });

  it("la table de Du Jour est celle de la maquette (échantillon : une règle de chaque type)", () => {
    expect(DEBLOCAGES_PIECES.flammes.violette).toEqual({ type: "jours", nombre: 18 });
    expect(DEBLOCAGES_PIECES.flammes.blanche).toEqual({ type: "or", nombre: 8 });
    expect(DEBLOCAGES_PIECES.flammes.arc).toEqual({ type: "serie", nombre: 14 });
    expect(DEBLOCAGES_PIECES.trainee.filantes).toEqual({ type: "auteur", nombre: 1 });
    expect(DEBLOCAGES_PIECES.klaxon.clown).toEqual({ type: "jours", nombre: 45 });
    // Les séries sont 7, 14, 21 et 30 jours (décision de Nathan), et rien d'autre.
    const series = CATEGORIES_PIECES.flatMap((c) => Object.values(DEBLOCAGES_PIECES[c])).filter((d) => d.type === "serie");
    expect(series.map((d) => (d as { nombre: number }).nombre).sort((a, b) => a - b)).toEqual([7, 14, 21, 30]);
  });

  it("la table de la campagne est celle de la maquette (circuits, coupes 2 4 5 6 7 8, Diamants)", () => {
    expect(DEBLOCAGES_PIECES_CAMPAGNE.flammes.violette).toEqual({ type: "circuits", nombre: 22 });
    expect(DEBLOCAGES_PIECES_CAMPAGNE.plaque.degrade).toEqual({ type: "coupe", coupe: 7 });
    expect(DEBLOCAGES_PIECES_CAMPAGNE.klaxon.cloche).toEqual({ type: "coupe", coupe: 2 });
    expect(DEBLOCAGES_PIECES_CAMPAGNE.sticker.couronne).toEqual({ type: "diamants", nombre: 20 });
    const coupes = CATEGORIES_PIECES.flatMap((c) => Object.values(DEBLOCAGES_PIECES_CAMPAGNE[c])).flatMap((d) => (d.type === "coupe" ? [d.coupe] : []));
    expect(coupes.sort()).toEqual([2, 4, 5, 6, 7, 8]);
  });

  it("une clé de pièce se lit et se rend (`flammes:violette`) ; une clé inconnue est refusée", () => {
    expect(clePiece("flammes", "violette")).toBe("flammes:violette");
    expect(pieceDeCle("sticker:etoile")).toEqual({ cat: "sticker", id: "etoile" });
    for (const mauvaise of [null, 3, "", "flammes", "flammes:", "flammes:jaune", "voiture:gt", "sticker:orange"]) expect(pieceDeCle(mauvaise), String(mauvaise)).toBeNull();
  });
});

describe("la plus longue série (Du Jour)", () => {
  it("la plus longue suite de jours qui se suivent, jamais la série en cours : elle ne recule pas quand la série casse", () => {
    expect(plusLongueSerie(new Set())).toBe(0);
    expect(plusLongueSerie(new Set([5]))).toBe(1);
    expect(plusLongueSerie(new Set([1, 2, 3, 7, 8]))).toBe(3);
    expect(plusLongueSerie(new Set([10, 9, 8, 6, 5, 4, 3, 2]))).toBe(5);
  });
  it("`progresGarage` la rend, un jour n'est compté qu'une fois", () => {
    const jours = [100, 101, 102, 103, 104, 105, 106, 108, 109].map(jourJoue);
    expect(progresGarage(jours).serie).toBe(7);
    expect(progresGarage([...jours, jourJoue(100)]).serie).toBe(7);
    expect(progresGarage([...jours, jourJoue(107)]).serie).toBe(10);
  });
});

describe("la règle de Du Jour", () => {
  it("rien de fait : aucune pièce à gagner ; la progression se lit par type", () => {
    expect(piecesDuJour(dj())).toEqual([]);
    expect(avancementPiece(DEBLOCAGES_PIECES.flammes.violette!, dj({ jours: 12 }))).toEqual({ fait: 12, nombre: 18 });
    expect(avancementPiece(DEBLOCAGES_PIECES.flammes.arc!, dj({ serie: 20 }))).toEqual({ fait: 14, nombre: 14 });
    expect(avancementPiece(DEBLOCAGES_PIECES.flammes.orange!, dj())).toBeNull();
    expect(avancementPiece(DEBLOCAGES_PIECES.flammes.arc!, { jours: 3, or: 0, auteur: 0 })).toEqual({ fait: 0, nombre: 14 });
  });
  it("le profil de la maquette (19 jours, 5 ors, 1 auteur, série de 8) gagne 20 des 34 pièces sur Du Jour", () => {
    const p = dj({ jours: 19, or: 5, auteur: 1, serie: 8 });
    expect(piecesDuJour(p)).toHaveLength(20);
    expect(piecesDuJour(p)).toContain("flammes:violette");
    expect(piecesDuJour(p)).toContain("trainee:ruban");
    expect(piecesDuJour(p)).toContain("klaxon:cloche");
    expect(piecesDuJour(p)).not.toContain("flammes:arc");
  });
  it("tout gagner : 34 ; les pièces nouvelles sont celles que la course ajoute", () => {
    expect(piecesDuJour(dj({ jours: 99, or: 99, auteur: 99, serie: 99 }))).toHaveLength(34);
    expect(nouvellesPieces(piecesDuJour(dj({ jours: 3 })), piecesDuJour(dj({ jours: 4 })))).toEqual(["flammes:bleue"]);
    expect(nouvellesPieces(piecesDuJour(dj({ jours: 4 })), piecesDuJour(dj({ jours: 4 })))).toEqual([]);
  });
});

describe("la règle de la campagne (CrazyGames)", () => {
  it("le total de circuits finis compte au plus 5 par coupe", () => {
    expect(circuitsFinis(PROGRES_CAMPAGNE_VIDE)).toBe(0);
    expect(circuitsFinis(cg([5, 5, 2]))).toBe(12);
    expect(circuitsFinis(cg([9, -3]))).toBe(5);
  });
  it("la progression d'une pièce : circuits, coupe (sur 5), Diamants", () => {
    expect(avancementPieceCampagne(DEBLOCAGES_PIECES_CAMPAGNE.flammes.bleue!, cg([3]))).toEqual({ fait: 3, nombre: 5 });
    expect(avancementPieceCampagne(DEBLOCAGES_PIECES_CAMPAGNE.klaxon.cloche!, cg([5, 4]))).toEqual({ fait: 4, nombre: 5 });
    expect(avancementPieceCampagne(DEBLOCAGES_PIECES_CAMPAGNE.flammes.blanche!, cg([], 6))).toEqual({ fait: 6, nombre: 15 });
    expect(avancementPieceCampagne(DEBLOCAGES_PIECES_CAMPAGNE.flammes.orange!, cg())).toBeNull();
  });
  it("le profil de la maquette (23 circuits, coupe 4 finie, 6 Diamants) : seule la campagne compte sur CrazyGames", () => {
    // 23 circuits finis, la coupe 4 finie : 5 + 5 + 5 + 5 + 3 = 23.
    const p = cg([5, 5, 5, 5, 3], 6);
    expect(circuitsFinis(p)).toBe(23);
    const gagnees = piecesCampagne(p);
    expect(gagnees).toContain("flammes:violette"); // 22 circuits
    expect(gagnees).toContain("trainee:ruban"); // coupe 4
    expect(gagnees).toContain("trainee:filantes"); // 5 Diamants
    expect(gagnees).not.toContain("flammes:rose"); // 27 circuits
    expect(gagnees).not.toContain("klaxon:gamme"); // coupe 6
  });
  it("tout gagner : 34", () => {
    expect(piecesCampagne(cg([5, 5, 5, 5, 5, 5, 5, 5], 40))).toHaveLength(34);
  });
});

describe("Du Jour : la règle de Du Jour OU celle de la campagne", () => {
  it("l'une ou l'autre suffit ; sans lecture de la campagne, la règle de Du Jour seule", () => {
    const p = dj({ jours: 4 });
    expect(piecesGagneesDuJour(p, null)).toEqual(["flammes:bleue", "sticker:etoile", "jantes:noir"].filter((c) => piecesDuJour(p).includes(c)));
    // Pas de jour joué, mais 5 circuits de campagne : les flammes bleues (5 circuits) arrivent, sans que Du Jour y soit pour rien.
    expect(piecesGagneesDuJour(dj(), cg([5]))).toContain("flammes:bleue");
    expect(piecesGagneesDuJour(dj(), null)).toEqual([]);
  });
  it("sans doublon, dans l'ordre du Garage, et rien ne se reverrouille (les deux progressions ne reculent pas)", () => {
    const a = piecesGagneesDuJour(dj({ jours: 30, or: 4, serie: 8 }), cg([5, 5, 5]));
    expect(new Set(a).size).toBe(a.length);
    const rang = (c: string) => CATEGORIES_PIECES.indexOf(c.split(":")[0] as never) * 100 + PIECES[c.split(":")[0] as keyof typeof PIECES].indexOf(c.split(":")[1]!);
    expect([...a].sort((x, y) => rang(x) - rang(y))).toEqual(a);
    const apres = piecesGagneesDuJour(dj({ jours: 31, or: 4, serie: 8 }), cg([5, 5, 5, 5]));
    for (const c of a) expect(apres).toContain(c);
  });
  it("le profil de la maquette : 20 par Du Jour, la campagne en ajoute (l'une ou l'autre)", () => {
    const duJour = piecesDuJour(dj({ jours: 19, or: 5, auteur: 1, serie: 8 }));
    const union = piecesGagneesDuJour(dj({ jours: 19, or: 5, auteur: 1, serie: 8 }), cg([5, 5, 5, 5, 3], 6));
    expect(union.length).toBeGreaterThanOrEqual(duJour.length);
    for (const c of duJour) expect(union).toContain(c);
  });
});

describe("l'équipement : lu, gardé, vérifié", () => {
  const EQ = { flammes: "violette", plaque: "noire", trainee: "ruban", jantes: "bronze", klaxon: "cloche", stickerP: "etoile", stickerM: "etoile", numero: 56 };

  it("lu champ par champ : ce qui est illisible ou inconnu retombe sur la pièce de départ, jamais d'erreur", () => {
    expect(piecesLues(EQ)).toEqual(EQ);
    for (const rien of [null, undefined, 3, "x", [], {}]) expect(piecesLues(rien), String(rien)).toEqual(PIECES_PAR_DEFAUT);
    expect(piecesLues({ flammes: "jaune", plaque: 4, trainee: "ruban", numero: 100 })).toEqual({ ...PIECES_PAR_DEFAUT, trainee: "ruban" });
    expect(piecesLues({ numero: -1 }).numero).toBeNull();
    expect(piecesLues({ numero: 7.5 }).numero).toBeNull();
    expect(piecesLues({ numero: 0 }).numero).toBe(0);
    expect(piecesLues({ stickerP: "orange" }).stickerP).toBe("aucun");
  });

  it("les pièces à vérifier : une clé une fois, les pièces de départ jamais ; le numéro est libre", () => {
    expect(clesEquipees(PIECES_PAR_DEFAUT)).toEqual([]);
    expect(clesEquipees(piecesLues(EQ)).sort()).toEqual(["flammes:violette", "jantes:bronze", "klaxon:cloche", "plaque:noire", "sticker:etoile", "trainee:ruban"]);
    expect(clesEquipees({ ...PIECES_PAR_DEFAUT, numero: 3 })).toEqual([]);
  });

  it("on ne peut équiper que ce qu'on a gagné : `piecesNonGagnees` et `piecesAutorisees`", () => {
    const eq = piecesLues(EQ);
    const gagnees = new Set(["flammes:violette", "sticker:etoile"]);
    expect(piecesNonGagnees(eq, gagnees).sort()).toEqual(["jantes:bronze", "klaxon:cloche", "plaque:noire", "trainee:ruban"]);
    expect(piecesNonGagnees(eq, new Set(clesEquipees(eq)))).toEqual([]);
    expect(piecesAutorisees(EQ, gagnees)).toEqual({ ...PIECES_PAR_DEFAUT, flammes: "violette", stickerP: "etoile", stickerM: "etoile", numero: 56 });
    expect(piecesAutorisees(EQ, new Set(), true)).toEqual(EQ);
    expect(piecesAutorisees("n'importe quoi", new Set())).toEqual(PIECES_PAR_DEFAUT);
  });

  it("gardées en base : NULL pour celles de départ, sinon les seuls champs qui n'en sont pas ; une valeur abîmée donne celles de départ", () => {
    expect(coderPieces(PIECES_PAR_DEFAUT)).toBeNull();
    const code = coderPieces(piecesLues(EQ))!;
    expect(JSON.parse(code)).toEqual(EQ);
    expect(decoderPieces(code)).toEqual(EQ);
    expect(coderPieces({ ...PIECES_PAR_DEFAUT, numero: 0 })).toBe('{"numero":0}');
    for (const rien of [null, undefined, "", "pas du json", "[]", "3", '{"flammes":"jaune"}']) expect(decoderPieces(rien), String(rien)).toEqual(PIECES_PAR_DEFAUT);
    expect(memesPieces(decoderPieces(code), piecesLues(EQ))).toBe(true);
    expect(memesPieces(PIECES_PAR_DEFAUT, piecesLues(EQ))).toBe(false);
  });
});

describe("la campagne : la constante d'une coupe", () => {
  it("piecesCampagne compte 5 circuits par coupe, comme la campagne (le fichier ne l'importe pas : budgets de Track)", () => {
    expect(CIRCUITS_PAR_COUPE).toBe(5);
    // Une coupe finie (5 circuits) donne exactement ce que la règle de la coupe 4 demande ; 4 circuits ne suffisent pas.
    expect(piecesCampagne({ finis: [0, 0, 0, 5], diamants: 0 })).toContain("trainee:ruban");
    expect(piecesCampagne({ finis: [0, 0, 0, 4], diamants: 0 })).not.toContain("trainee:ruban");
  });
});
