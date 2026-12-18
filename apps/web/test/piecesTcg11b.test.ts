import { describe, expect, it } from "vitest";
import { CATEGORIES_PIECES, PIECES, TOTAL_PIECES, clePiece } from "@cdj/sim";
import { ajouterTextes, chargerLangue, setLangue, t } from "../src/i18n";
import { en } from "../src/catalogue.base.pieces.en";
import { fr } from "../src/catalogue.base.pieces.fr";
import { KLAXONS, KLAXON_DUREE_MAX, dureeKlaxon } from "../src/voiture/klaxon";
import { AUTOCOLLANTS, FLAMMES, PLAQUES, jantesApercu, jantesFini, rangAutocollant } from "../src/voiture/piecesAspect";
import { PIECES_PAR_DEFAUT, TOUTES_LES_CLES, equiperCle, equiperPieces, marquerPiecesVues, noterPiecesGagnees, piecesEquipees, piecesGagnees, piecesNouvelles } from "../src/voiture/piecesChoix";
import { regle } from "../src/voiture/choix";

// Lot TCG11b — les pièces du Garage côté jeu, sans navigateur : le stockage est injecté.
class Memoire {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}

describe("les pièces : la table et les textes", () => {
  it("101 pièces à gagner, dans vingt-cinq catégories ; les clés sont celles du serveur", () => {
    expect(TOUTES_LES_CLES.length).toBe(TOTAL_PIECES);
    expect(CATEGORIES_PIECES.length).toBe(25);
    expect(new Set(TOUTES_LES_CLES).size).toBe(TOTAL_PIECES);
  });

  it("chaque pièce (départ comprise) a son nom en français et en anglais, chaque catégorie aussi", () => {
    for (const cat of CATEGORIES_PIECES) {
      expect((fr as Record<string, unknown>)[`garage.cat.${cat}`], cat).toBeTruthy();
      expect((en as Record<string, unknown>)[`garage.cat.${cat}`], cat).toBeTruthy();
      for (const id of PIECES[cat]) {
        expect((fr as Record<string, unknown>)[`piece.${cat}.${id}`], clePiece(cat, id)).toBeTruthy();
        expect((en as Record<string, unknown>)[`piece.${cat}.${id}`], clePiece(cat, id)).toBeTruthy();
      }
    }
  });

  it("le compteur : « 20 / 34 pièces gagnées » et « 20 / 34 parts earned »", async () => {
    ajouterTextes({ fr, en });
    await chargerLangue("en");
    setLangue("en");
    expect(t("garage.pieces.compteur", { n: 20, total: 34 })).toBe("20 / 34 parts earned");
    expect(t("garage.pieces.compteur", { n: 1, total: 34 })).toContain("1 / 34");
    setLangue("fr");
    expect(t("garage.pieces.compteur", { n: 20, total: 34 })).toBe("20 / 34 pièces gagnées");
  });
});

describe("les pièces : l'aspect", () => {
  it("neuf couleurs de flammes et l'orange (l'arc-en-ciel sans couleur fixe), trois styles de plaque plus la blanche, dix-huit autocollants", () => {
    expect(Object.keys(FLAMMES).sort()).toEqual([...PIECES.flammes].sort());
    expect(Object.keys(PLAQUES).sort()).toEqual([...PIECES.plaque].sort());
    expect(AUTOCOLLANTS.length).toBe(18);
    expect(AUTOCOLLANTS.map(rangAutocollant)).toEqual([...AUTOCOLLANTS.keys()]);
  });

  it("jantes : l'argent d'origine ne change rien, les autres donnent couleur et finition", () => {
    expect(jantesFini("argent", 0xff0000)).toBeUndefined();
    for (const id of PIECES.jantes.slice(1)) {
      const f = jantesFini(id, 0xff0000);
      expect(f, id).toBeDefined();
      expect(f!.rugosite).toBeGreaterThanOrEqual(0);
      expect(f!.rugosite).toBeLessThanOrEqual(1);
      expect(jantesApercu(id, 0xff0000)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("le klaxon : au plus 1,2 s", () => {
  it("chaque klaxon du Garage existe et ne dépasse pas 1,2 s", () => {
    expect(KLAXON_DUREE_MAX).toBe(1.2);
    for (const id of PIECES.klaxon) {
      expect(KLAXONS[id], id).toBeDefined();
      expect(dureeKlaxon(id), id).toBeGreaterThan(0.2);
      expect(dureeKlaxon(id), id).toBeLessThanOrEqual(KLAXON_DUREE_MAX);
    }
  });
});

describe("équiper sur cet appareil : seulement ce qui est gagné", () => {
  it("sans rien de gagné : les pièces de départ ; une pièce non gagnée n'est pas équipée", () => {
    const m = new Memoire();
    regle.r = null;
    expect(piecesEquipees(() => m)).toEqual(PIECES_PAR_DEFAUT);
    expect(equiperCle("flammes:violette", () => m)).toBe(false);
    expect(equiperPieces({ flammes: "violette" }, () => m)).toBe(false);
    expect(piecesEquipees(() => m)).toEqual(PIECES_PAR_DEFAUT);
  });

  it("une pièce gagnée (réponse du serveur) s'équipe, devient « nouvelle » puis « vue »", () => {
    const m = new Memoire();
    regle.r = null;
    noterPiecesGagnees(["flammes:violette", "plaque:noire", "trainee:etincelles"], () => m);
    expect(piecesGagnees(() => m).has("flammes:violette")).toBe(true);
    expect(piecesNouvelles(() => m).sort()).toEqual(["flammes:violette", "plaque:noire", "trainee:etincelles"].sort());
    expect(equiperCle("flammes:violette", () => m)).toBe(true);
    expect(piecesEquipees(() => m).flammes).toBe("violette");
    marquerPiecesVues(["flammes:violette"], () => m);
    expect(piecesNouvelles(() => m)).not.toContain("flammes:violette");
    // Équiper deux fois la même pièce : rien ne change.
    expect(equiperCle("flammes:violette", () => m)).toBe(false);
  });

  it("deux autocollants : portière d'abord, malle ensuite", () => {
    const m = new Memoire();
    regle.r = null;
    const [a, b] = AUTOCOLLANTS;
    noterPiecesGagnees([clePiece("sticker", a!), clePiece("sticker", b!)], () => m);
    expect(equiperCle(clePiece("sticker", a!), () => m)).toBe(true);
    expect(equiperCle(clePiece("sticker", b!), () => m)).toBe(true);
    const p = piecesEquipees(() => m);
    expect(p.stickerP).toBe(a);
    expect(p.stickerM).toBe(b);
  });

  it("une liste du serveur avec des clés inconnues : elles sont ignorées", () => {
    const m = new Memoire();
    regle.r = null;
    noterPiecesGagnees(["flammes:violette", "n'importe:quoi", "flammes:inconnue"], () => m);
    expect([...piecesGagnees(() => m)]).toEqual(["flammes:violette"]);
  });
});
