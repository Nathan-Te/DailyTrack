import { describe, expect, it } from "vitest";
import {
  ORDRE_MEDAILLES,
  avecArrivee,
  chargerProgression,
  depasses,
  ecrireProgression,
  etatCase,
  fantomesMontres,
  finisDuMonde,
  etoilesDuMonde,
  etoilesDuNiveau,
  garderProgression,
  indiceMedaille,
  lireProgression,
  masqueDuNiveau,
  mondeOuvert,
  niveauCourant,
  noterArrivee,
  NIVEAUX_CAMPAGNE,
  placeDeIndice,
  placeOuverte,
  placeSuivante,
  progressionVide,
  totalEtoiles,
  totalMedailles,
  type CleMedaille,
  type StockageCampagne,
} from "../src/campagne/campagneLogique";
import { menuPrincipalJump } from "../src/menuOption";
import { campagneHref, campagneMenuHref, readUrlOptions } from "../src/urlOptions";
import { nomDeMorceauCampagne } from "../src/campagne/campagneChunks";
import { fusion, retenue } from "./../crazygames/sauvegarde";

// Lot JCG6 — la logique de la campagne (déblocage, progression gardée, médailles, fantômes dépassés), l'adresse (`?campagne`, `?menu&campagne`, `?debug&ouverte`), le menu et les morceaux « à la demande ».

const MEDAILLES = { author: 1000, gold: 1100, silver: 1300, bronze: 1700 };
const place = (monde: number, niveau: number) => ({ monde, niveau });

class Mem implements StockageCampagne {
  donnees = new Map<string, string>();
  getItem(k: string) {
    return this.donnees.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.donnees.set(k, v);
  }
}

describe("déblocage", () => {
  it("le premier niveau est ouvert, les autres attendent le précédent", () => {
    const p = progressionVide();
    expect(placeOuverte(p, place(0, 0))).toBe(true);
    expect(placeOuverte(p, place(0, 1))).toBe(false);
    noterArrivee(p, place(0, 0), 2000, 0, MEDAILLES);
    expect(placeOuverte(p, place(0, 1))).toBe(true);
    expect(placeOuverte(p, place(0, 2))).toBe(false);
  });
  it("finir le huitième niveau d'un monde ouvre le monde suivant", () => {
    const p = progressionVide();
    for (let k = 0; k < 7; k++) noterArrivee(p, place(0, k), 2000, 0, MEDAILLES);
    expect(mondeOuvert(p, 1)).toBe(false);
    noterArrivee(p, place(0, 7), 2000, 0, MEDAILLES);
    expect(mondeOuvert(p, 1)).toBe(true);
    expect(placeSuivante(place(0, 7))).toEqual(place(1, 0));
    expect(placeSuivante(place(4, 7))).toEqual(place(5, 0));
    expect(placeSuivante(place(5, 7))).toBeNull();
    expect(finisDuMonde(p, 0)).toBe(8);
  });
  it("le Désert (sixième monde, lot JCG8) s'ouvre avec le huitième niveau du Néon et ferme la campagne", () => {
    const p = progressionVide();
    for (let i = 0; i < 39; i++) noterArrivee(p, placeDeIndice(i), 2000, 0, MEDAILLES);
    expect(mondeOuvert(p, 5)).toBe(false);
    expect(placeOuverte(p, place(5, 0))).toBe(false);
    noterArrivee(p, place(4, 7), 2000, 0, MEDAILLES);
    expect(mondeOuvert(p, 5)).toBe(true);
    expect(placeOuverte(p, place(5, 0))).toBe(true);
    expect(placeOuverte(p, place(5, 1))).toBe(false);
    expect(niveauCourant(p)).toEqual(place(5, 0));
    for (let i = 40; i < 48; i++) noterArrivee(p, placeDeIndice(i), 2000, 0, MEDAILLES);
    expect(niveauCourant(p)).toEqual(place(5, 7));
    expect(finisDuMonde(p, 5)).toBe(8);
    expect(NIVEAUX_CAMPAGNE).toBe(48);
  });
  it("les médailles ne sont jamais la clé : un niveau fini sans médaille ouvre quand même", () => {
    const p = progressionVide();
    const r = noterArrivee(p, place(0, 0), 99999, 3, MEDAILLES);
    expect(r.medaille).toBe(4);
    expect(placeOuverte(p, place(0, 1))).toBe(true);
  });
  it("`ouverte` (essai) ouvre tout ; le niveau courant est le premier non fini", () => {
    const p = progressionVide();
    expect(placeOuverte(p, place(4, 7), true)).toBe(true);
    expect(niveauCourant(p)).toEqual(place(0, 0));
    noterArrivee(p, place(0, 0), 2000, 0, MEDAILLES);
    expect(niveauCourant(p)).toEqual(place(0, 1));
    expect(etatCase(p, place(0, 0))).toBe("fini");
    expect(etatCase(p, place(0, 1))).toBe("courant");
    expect(etatCase(p, place(0, 3))).toBe("verrouille");
    expect(etatCase(p, place(0, 3), true)).toBe("ouvert");
  });
});

describe("médailles et records", () => {
  it("les seuils sont des temps : un temps égal au seuil obtient la médaille", () => {
    expect(indiceMedaille(1000, MEDAILLES)).toBe(0);
    expect(indiceMedaille(1001, MEDAILLES)).toBe(1);
    expect(indiceMedaille(1300, MEDAILLES)).toBe(2);
    expect(indiceMedaille(1700, MEDAILLES)).toBe(3);
    expect(indiceMedaille(1701, MEDAILLES)).toBe(4);
  });
  it("le meilleur temps reste ; un temps égal n'est pas un record ; la médaille ne baisse jamais", () => {
    const p = progressionVide();
    const a = noterArrivee(p, place(1, 2), 1250, 2, MEDAILLES);
    expect(a).toMatchObject({ record: true, avant: null, medaille: 2, meilleure: 2, nouvelleMedaille: true });
    const egal = noterArrivee(p, place(1, 2), 1250, 0, MEDAILLES);
    expect(egal.record).toBe(false);
    const pire = noterArrivee(p, place(1, 2), 1600, 0, MEDAILLES);
    expect(pire).toMatchObject({ record: false, medaille: 3, meilleure: 2, nouvelleMedaille: false });
    expect(p.niveaux["2-3"]).toEqual({ t: 1250, d: 2, m: 2 });
    const mieux = noterArrivee(p, place(1, 2), 1050, 1, MEDAILLES);
    expect(mieux).toMatchObject({ record: true, avant: 1250, meilleure: 1, nouvelleMedaille: true });
    expect(totalMedailles(p)).toEqual([0, 1, 0, 0]);
  });
});

describe("progression gardée sur l'appareil (jump:campagne)", () => {
  it("s'écrit et se relit ; une clé illisible repart de zéro ; pas de stockage = pas d'erreur", () => {
    const store = new Mem();
    const p = progressionVide();
    noterArrivee(p, place(2, 5), 1500, 1, MEDAILLES);
    p.fantomes = false;
    garderProgression(store, p);
    expect(store.getItem("jump:campagne")).toBe(ecrireProgression(p));
    expect(chargerProgression(store)).toEqual(p);
    store.setItem("jump:campagne", "pas du json");
    expect(chargerProgression(store)).toEqual(progressionVide());
    expect(() => garderProgression(null, p)).not.toThrow();
    expect(chargerProgression(null)).toEqual(progressionVide());
  });
  it("ignore tout champ invalide, jamais d'exception", () => {
    const brut = JSON.stringify({ v: 1, n: { "1-1": { t: 10, d: 0, m: 0 }, "9-9": { t: 10, d: 0, m: 0 }, "1-2": { t: -5, d: 0, m: 0 }, "1-3": { t: 5, d: 0, m: 7 } }, f: "oui" });
    const p = lireProgression(brut);
    expect(Object.keys(p.niveaux)).toEqual(["1-1"]);
    expect(p.fantomes).toBe(true);
    expect(lireProgression(JSON.stringify({ v: 2, n: {} }))).toEqual(progressionVide());
  });
});

describe("fantômes des médailles", () => {
  it("le fantôme d'une médaille gagnée s'efface : il ne reste que les cibles à battre", () => {
    expect(fantomesMontres(null)).toEqual(["author", "gold", "silver", "bronze"]);
    expect(fantomesMontres(4)).toEqual(["author", "gold", "silver", "bronze"]);
    expect(fantomesMontres(3)).toEqual(["author", "gold", "silver"]);
    expect(fantomesMontres(1)).toEqual(["author"]);
    expect(fantomesMontres(0)).toEqual([]);
  });
  it("« Dépassé » : franchir un point strictement avant le fantôme, une seule fois par fantôme", () => {
    const reperes = { author: avecArrivee([100, 200], 300), gold: avecArrivee([110, 220], 330) };
    const deja = new Set<CleMedaille>();
    expect(depasses(reperes, deja, 0, 105)).toEqual(["gold"]);
    expect(depasses(reperes, deja, 0, 100)).toEqual(["gold"]); // à égalité avec l'or, pas dépassé ; l'or l'est, pas l'auteur
    deja.add("gold");
    expect(depasses(reperes, deja, 1, 199)).toEqual(["author"]);
    expect(depasses(reperes, deja, 2, 300)).toEqual([]); // l'arrivée : égalité, personne
    expect(depasses(reperes, deja, 2, 299)).toEqual(["author"]);
    expect(depasses({}, deja, 0, 1)).toEqual([]);
  });
  it("l'ordre des médailles est celui des fantômes", () => {
    expect([...ORDRE_MEDAILLES]).toEqual(["author", "gold", "silver", "bronze"]);
  });
});

describe("adresse et menu", () => {
  it("`?campagne=2-4` joue le niveau ; `?menu&campagne` ouvre le panneau ; `?debug&ouverte` ouvre tout", () => {
    const n = readUrlOptions("?campagne=2-4");
    expect(n.campagne).toEqual({ monde: 1, niveau: 3 });
    expect(n.campagneOuverte).toBe(false);
    expect(n.daily).toBe(false);
    const m = readUrlOptions("?menu&campagne");
    expect(m.campagne).toBeNull();
    expect(m.campagneOuverte).toBe(true);
    expect(readUrlOptions("?campagne=9-9").campagne).toBeNull();
    expect(readUrlOptions("?campagne=2-4&ouverte").toutOuvert).toBe(false);
    expect(readUrlOptions("?menu&campagne&debug&ouverte").toutOuvert).toBe(true);
  });
  it("les adresses de retour se relisent", () => {
    const o = readUrlOptions("?menu&campagne&debug&ouverte");
    const vers = readUrlOptions(campagneHref({ monde: 4, niveau: 7 }, o));
    expect(vers.campagne).toEqual({ monde: 4, niveau: 7 });
    expect(vers.toutOuvert).toBe(true);
    const retour = readUrlOptions(campagneMenuHref(vers));
    expect(retour.campagneOuverte).toBe(true);
    expect(retour.toutOuvert).toBe(true);
  });
  it("le menu s'ouvre sur la campagne, jamais en production", () => {
    const m = readUrlOptions("?campagne");
    expect(menuPrincipalJump(m, false, false)).toBe(true);
    expect(menuPrincipalJump(m, false, true)).toBe(false);
    expect(menuPrincipalJump(m, true, true)).toBe(true); // CrazyGames : le menu est l'accueil, même construit « restreint »
  });
});

describe("morceaux à la demande", () => {
  it("tout ce que la campagne charge s'appelle `course-campagne-…` (compté « à la demande » par mesureJump)", () => {
    const f = (chemin: string, name = "x") => nomDeMorceauCampagne({ name, facadeModuleId: chemin });
    expect(f("/d/packages/jump-sim/src/campagne-niveaux/monde-3.json")).toBe("course-campagne-niveaux-3");
    expect(f("/d/packages/jump-sim/src/campagne-fantomes/monde-5.json")).toBe("course-campagne-fantomes-5");
    expect(f("/d/packages/jump-sim/src/campagne-jump.json")).toBe("course-campagne-registre");
    expect(f("/d/packages/jump-sim/src/campagne.ts")).toBe("course-campagne-sim");
    expect(f("", "campagne")).toBe("course-campagne-simulation");
    expect(f("", "campagneLogique")).toBe("course-campagne-logique");
    expect(f("", "catalogue.campagne.fr")).toBe("course-campagne-textes");
    expect(f("/d/apps/jump/src/main.ts", "main")).toBeNull();
  });
});

describe("sauvegarde du compte CrazyGames", () => {
  it("ne suit que la progression de la campagne et le look (lot JCG7)", () => {
    expect(retenue("jump:campagne")).toBe(true);
    expect(retenue("jump:look")).toBe(true);
    expect(retenue("jump:settings")).toBe(false);
    expect(retenue("jump:jour:2026-10-20")).toBe(false);
  });
  it("fusion : le meilleur temps de chaque niveau, un niveau fini d'un côté reste fini, les fantômes : le compte", () => {
    const a = progressionVide();
    noterArrivee(a, place(0, 0), 900, 0, MEDAILLES);
    noterArrivee(a, place(0, 1), 1500, 0, MEDAILLES);
    const b = progressionVide();
    noterArrivee(b, place(0, 0), 1200, 0, MEDAILLES);
    noterArrivee(b, place(0, 2), 1100, 0, MEDAILLES);
    b.fantomes = false;
    const f = lireProgression(fusion("jump:campagne", ecrireProgression(a), ecrireProgression(b)));
    expect(Object.keys(f.niveaux).sort()).toEqual(["1-1", "1-2", "1-3"]);
    expect(f.niveaux["1-1"]!.t).toBe(900);
    expect(f.niveaux["1-3"]!.t).toBe(1100);
    expect(f.fantomes).toBe(false);
    expect(fusion("jump:campagne", "pas du json", "{}")).toBe("{}");
    expect(fusion("autre", "a", "b")).toBe("b");
  });
  it("fusion du look (lot JCG7) : le look du compte, sauf un choix de l'appareil en attente ; le plus de chutes ; les objets vus des deux côtés", () => {
    const local = JSON.stringify({ v: 1, look: { corps: "menthe" }, chutes: 40, vus: ["menthe"], attente: false });
    const compte = JSON.stringify({ v: 1, look: { corps: "ciel" }, chutes: 12, vus: ["ciel"], attente: false });
    const f = JSON.parse(fusion("jump:look", local, compte)) as { look: { corps: string }; chutes: number; vus: string[] };
    expect(f.look.corps).toBe("ciel");
    expect(f.chutes).toBe(40);
    expect(f.vus.sort()).toEqual(["ciel", "menthe"]);
    const enAttente = JSON.parse(fusion("jump:look", JSON.stringify({ v: 1, look: { corps: "menthe" }, chutes: 1, vus: [], attente: true }), compte)) as { look: { corps: string } };
    expect(enAttente.look.corps).toBe("menthe");
    expect(fusion("jump:look", "pas du json", compte)).toBe(compte);
  });
});

describe("lot JCG9 — les étoiles de la progression (`e`, un masque de 0 à 7)", () => {
  const brut = (n: Record<string, unknown>): string => JSON.stringify({ v: 1, n, f: true });
  it("se relit ; un masque invalide ou nul est ignoré, sans jamais perdre le niveau", () => {
    const p = lireProgression(brut({ "1-1": { t: 10, d: 0, m: 0, e: 5 }, "1-2": { t: 10, d: 0, m: 0, e: 9 }, "1-3": { t: 10, d: 0, m: 0, e: "x" }, "1-4": { t: 10, d: 0, m: 0, e: 0 }, "1-5": { t: 10, d: 0, m: 0 } }));
    expect(masqueDuNiveau(p, "1-1")).toBe(5);
    for (const id of ["1-2", "1-3", "1-4", "1-5"]) expect(masqueDuNiveau(p, id), id).toBe(0);
    expect(Object.keys(p.niveaux)).toHaveLength(5);
    expect(p.niveaux["1-4"]).not.toHaveProperty("e"); // une progression d'avant ou sans étoile s'écrit comme avant
  });
  it("s'écrit et se relit à l'identique", () => {
    const p = lireProgression(brut({ "2-3": { t: 10, d: 1, m: 2, e: 7 } }));
    expect(lireProgression(ecrireProgression(p))).toEqual(p);
    expect(JSON.parse(ecrireProgression(p)).n["2-3"].e).toBe(7);
  });
  it("les totaux : par niveau (0 à 3), par monde (0 à 24), pour la campagne (0 à 144)", () => {
    const p = lireProgression(brut({ "1-1": { t: 1, d: 0, m: 0, e: 7 }, "1-2": { t: 1, d: 0, m: 0, e: 6 }, "6-8": { t: 1, d: 0, m: 0, e: 1 } }));
    expect(etoilesDuNiveau(p, "1-1")).toBe(3);
    expect(etoilesDuNiveau(p, "1-2")).toBe(2);
    expect(etoilesDuNiveau(p, "1-3")).toBe(0);
    expect(etoilesDuMonde(p, 0)).toBe(5);
    expect(etoilesDuMonde(p, 5)).toBe(1);
    expect(totalEtoiles(p)).toBe(6);
    expect(totalEtoiles(progressionVide())).toBe(0);
  });
});
