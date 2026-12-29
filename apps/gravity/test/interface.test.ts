import { describe, expect, it } from "vitest";
import { CASE, LARGEUR_MORCEAU, LIGNES, MORCEAUX_PAR_BOUCLE, PIQUE, Partie, THEMES_GRAVITY, dailyGravity, jouerRobot, terrainDuJour } from "@cdj/gravity-sim";
import { CATALOGUE_GRAVITY } from "../src/catalogue";
import { DANGER_AFFICHE, NOMS_DES_DANGERS } from "../src/dangersLogique";
import { THEME_AFFICHE, annonceDuMoment, type EtatHud } from "../src/hud";
import { MODE_AFFICHE, MODES_DE_VOL, VITESSE_AFFICHEE } from "../src/modesLogique";

// Lot DA8 — l'interface de la partie : les plaques tiennent dans les deux rangées du haut et la rangée et demie du bas. Ici, la moitié « monde » : rien de ce qu'il faut voir n'y est jamais. La moitié « écran »
// (les plaques mesurées dans le navigateur, sur la partie du robot, à cinq tailles) est dans `e2e/interface.spec.ts`.
const HAUT = 2;
const BAS = LIGNES - 1.5;

describe("rien d'utile n'est sous les plaques", () => {
  it("sur huit jours entiers : ni pièce, ni gemme, ni bonus, ni pique, ni laser, ni scie dans les rangées des plaques", () => {
    for (let jour = 20_400; jour < 20_408; jour++) {
      const terrain = terrainDuJour(dailyGravity(jour));
      for (let k = 0; k < 2 * MORCEAUX_PAR_BOUCLE; k++) {
        const m = terrain.morceau(k);
        const dire = `jour ${jour}, morceau ${k}`;
        for (const o of [...m.pieces, ...m.gemmes, ...m.bonus]) {
          expect(o.y / CASE - 0.4, dire).toBeGreaterThanOrEqual(HAUT);
          expect(o.y / CASE + 0.4, dire).toBeLessThanOrEqual(BAS);
        }
        // une scie dépasse d'une demi-case au plus de son centre : elle peut mordre le sol, jamais le bas de l'écran
        for (const s of m.scies) for (const y of [s.y0, s.y1]) {
          expect(y / CASE, dire).toBeGreaterThanOrEqual(HAUT);
          expect(y / CASE, dire).toBeLessThanOrEqual(BAS);
        }
        for (const l of m.lasers) {
          expect(l.r0, dire).toBeGreaterThanOrEqual(HAUT);
          expect(l.r1 + 1, dire).toBeLessThanOrEqual(BAS);
        }
        for (let c = 0; c < LARGEUR_MORCEAU; c++) for (const r of [0, 1, LIGNES - 2, LIGNES - 1]) expect(m.cases[c * LIGNES + r], dire).not.toBe(PIQUE);
      }
    }
  });
  it("la partie du robot : le héros reste entre les deux (son sommet sous la rangée 2, ses pieds au-dessus de la plaque d'en bas, sauf quand il tombe)", () => {
    const terrain = terrainDuJour(dailyGravity(20_410));
    const { changements } = jouerRobot(terrain, { maxTicks: 14_000 });
    const partie = new Partie(terrain);
    let [i, vus, dessous] = [0, 0, 0];
    while (!partie.finie && partie.tick < 14_000) {
      if (changements[i] === partie.tick) {
        if (i % 2 === 0) partie.appuyer();
        else partie.relacher();
        i++;
      }
      partie.avancer();
      vus++;
      if (partie.y / CASE < HAUT - 0.05 || partie.y / CASE + 0.8 > BAS + 0.05) dessous++;
    }
    expect(vus).toBeGreaterThan(6000);
    expect(dessous / vus).toBeLessThan(0.02);
  });
});

const etat = (e: Partial<EtatHud>): EtatHud => ({ score: 0, mult: 1, chaine: 0, bouclier: false, aimant: 0, seuils: null, theme: null, mort: null, robot: false, tick: 1000, annonceMode: null, annonceVitesse: null, annonceDanger: null, reglage: null, ...e });

describe("l'annonce du moment", () => {
  const tout = {
    mort: "scie",
    annonceDanger: { id: 1, danger: "scies", depuis: 900 },
    annonceMode: { id: 2, mode: "avion", consigne: true, depuis: 900 },
    theme: { id: "nuit", age: 100 },
    annonceVitesse: { id: 3, type: "v2", depuis: 950 },
  } as const;
  it("une seule à la fois, la plus utile d'abord : la mort, un danger, un mode, un thème, une vitesse", () => {
    const ordre = ["mort.scie", "annonce.scies", "annonce.avion", "annonce.nuit", "portail.v2", null];
    const sans = [{}, { mort: null }, { annonceDanger: null }, { annonceMode: null }, { theme: null }, { annonceVitesse: null }];
    let e = etat(tout);
    ordre.forEach((attendu, i) => {
      e = { ...e, ...sans[i] };
      expect(annonceDuMoment(e)).toBe(attendu);
    });
  });
  it("la consigne d'un mode la première fois, son nom ensuite ; chaque annonce a sa durée", () => {
    expect(annonceDuMoment(etat({ annonceMode: { ...tout.annonceMode, consigne: false } }))).toBe("mode.avion");
    expect(annonceDuMoment(etat({ tick: 901 + MODE_AFFICHE, annonceMode: tout.annonceMode }))).toBeNull();
    expect(annonceDuMoment(etat({ tick: 901 + DANGER_AFFICHE, annonceDanger: tout.annonceDanger }))).toBeNull();
    expect(annonceDuMoment(etat({ tick: 951 + VITESSE_AFFICHEE, annonceVitesse: tout.annonceVitesse }))).toBeNull();
    expect(annonceDuMoment(etat({ theme: { id: "nuit", age: THEME_AFFICHE + 1 } }))).toBeNull();
  });
  it("chaque annonce tient sur une ligne de téléphone (48 caractères), en français et en anglais, et porte sa consigne", () => {
    for (const langue of ["fr", "en"] as const) {
      const c = CATALOGUE_GRAVITY[langue] as Record<string, string>;
      for (const cle of [...THEMES_GRAVITY, ...MODES_DE_VOL, ...NOMS_DES_DANGERS].map((x) => `annonce.${x}`)) {
        expect(c[cle], `${langue} ${cle}`).toMatch(/^[^:]+ ?: .+/);
        expect(c[cle]!.length, `${langue} ${cle}`).toBeLessThanOrEqual(48);
      }
      for (const cle of Object.keys(c).filter((k) => k.startsWith("mort."))) expect(c[cle]!.length, `${langue} ${cle}`).toBeLessThanOrEqual(48);
    }
  });
});
