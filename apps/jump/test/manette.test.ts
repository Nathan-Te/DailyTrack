import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { verifierEcrans } from "../../../packages/ui/test/ecransManette";
import { ECRANS_MANETTE } from "../src/manette";
import { menuPrincipalJump, type EntreesMenu } from "../src/menuOption";
import { DUREE_SAUT_MS, RENOMMES, SautDuHeros, TEXTES_MENU, TUILES, etatDesTuiles } from "../src/menu/menuLogique";
import type { HomeView } from "../src/home";
import { menuHref, readUrlOptions } from "../src/urlOptions";

// Lot M1 : chaque écran de Jump déclare son action principale (`src/manette.ts`) et ce qu'il nomme existe encore.
describe("les menus de Jump à la manette", () => {
  it("chaque écran déclare son action principale, et les éléments nommés existent", () => {
    verifierEcrans(ECRANS_MANETTE, ["apps/jump/src", "apps/jump/index.html"]);
  });
});

// Lot JCG5 — le menu principal : l'option (production jamais, CrazyGames toujours, Du Jour hors production sur la page nue), l'état des tuiles, le saut du personnage, les textes.
const nue = (search = ""): EntreesMenu => readUrlOptions(search);

describe("l'option menuPrincipal", () => {
  it("la production de Du Jour ne change jamais, quoi que dise l'adresse", () => {
    for (const s of ["", "?menu", "?menu&debug", "?tutoriel"]) expect(menuPrincipalJump(nue(s), false, true), s).toBe(false);
  });
  it("le build CrazyGames l'active toujours, même avec ?menu=0 ou ?debug", () => {
    for (const s of ["", "?menu=0", "?debug", "?seed=2026-01-01"]) expect(menuPrincipalJump(nue(s), true, true), s).toBe(true);
  });
  it("hors production : la page nue du niveau du jour, ?menu le force, ?menu=0 le coupe", () => {
    expect(menuPrincipalJump(nue(""), false, false)).toBe(true);
    expect(menuPrincipalJump(nue("?menu"), false, false)).toBe(true);
    expect(menuPrincipalJump(nue("?menu&debug"), false, false)).toBe(true);
    expect(menuPrincipalJump(nue("?menu=0"), false, false)).toBe(false);
  });
  it("hors production : les adresses d'outils et d'essai gardent l'accueil", () => {
    for (const s of ["?debug", "?seed=2026-01-01", "?scenario=dangers", "?api=demo", "?theme=nuit", "?tutoriel", "?archives", "?accueil=0"]) expect(menuPrincipalJump(nue(s), false, false), s).toBe(false);
  });
  it("menuHref garde ?menu et ce que l'adresse portait", () => {
    expect(menuHref(readUrlOptions("?menu&debug"))).toMatch(/^\?menu(&|$)/);
    expect(menuHref(readUrlOptions("?menu&debug"))).toContain("debug");
  });
});

const vue = (p: Partial<HomeView> = {}): HomeView => ({
  title: "Daily Jump", subtitle: "Niveau n° 60 · Nuit", replique: "", mecanique: null, record: { valeur: "", sous: "" }, serie: { valeur: "3 jours", sous: "", jours: 3 }, etat: "pasJoue" as HomeView["etat"], status: "Pas encore joué",
  finished: false, countdown: "05:12:00", rank: "", carnage: null, board: null, revoked: false, fantome: { nom: "" }, ...p,
});

describe("les tuiles", () => {
  it("la campagne est ouverte (lot JCG6), il n'y a pas de tuile Look", () => {
    expect(etatDesTuiles(vue()).campagne.ouverte).toBe(true);
    expect([...TUILES]).toEqual(["campagne", "jour", "carnage", "reglages"]);
  });
  it("la série n'a de pastille qu'au-delà de zéro", () => {
    expect(etatDesTuiles(vue()).jour.serie.visible).toBe(true);
    expect(etatDesTuiles(vue({ serie: { valeur: "0 jour", sous: "", jours: 0 } })).jour.serie.visible).toBe(false);
  });
  it("le carnage s'ouvre quand l'accueil l'ouvrait", () => {
    expect(etatDesTuiles(vue()).carnage.ouvert).toBe(false);
    expect(etatDesTuiles(vue({ carnage: { morts: 12, peut: false } })).carnage).toEqual({ ouvert: false, morts: 12 });
    expect(etatDesTuiles(vue({ carnage: { morts: 12, peut: true } })).carnage.ouvert).toBe(true);
  });
});

describe("le saut du personnage", () => {
  it("un toucher lance un saut, un second pendant le saut est gardé et joué à l'atterrissage", () => {
    const s = new SautDuHeros();
    expect(s.toucher(0)).toBe(true);
    expect(s.toucher(100)).toBe(false);
    expect(s.toucher(200)).toBe(false); // un seul toucher gardé
    expect(s.sauts).toBe(1);
    expect(s.avancer(DUREE_SAUT_MS - 1)).toBe(false);
    expect(s.avancer(DUREE_SAUT_MS)).toBe(true);
    expect(s.sauts).toBe(2);
    expect(s.enSaut).toBe(true);
    expect(s.avancer(DUREE_SAUT_MS * 3)).toBe(false);
    expect(s.enSaut).toBe(false);
  });
  it("reset éteint le saut et le toucher gardé", () => {
    const s = new SautDuHeros();
    s.toucher(0);
    s.toucher(10);
    s.reset();
    expect(s.enSaut).toBe(false);
    expect(s.avancer(10_000)).toBe(false);
  });
});

describe("les textes", () => {
  it("le titre est « Daily Jump » et le menu renomme l'accueil de la pause", () => {
    expect(TEXTES_MENU.en["menu.titre"]).toBe("Daily Jump");
    expect(RENOMMES.en["pause.accueil"]).toBe("Menu");
    expect(Object.keys(RENOMMES.fr).sort()).toEqual(Object.keys(RENOMMES.en).sort());
  });
  it("aucune mention d'Échap, aucune annonce de « Look »", () => {
    const tout = JSON.stringify(TEXTES_MENU).toLowerCase();
    expect(tout).not.toMatch(/échap|escape|\besc\b/);
    expect(tout).not.toMatch(/\blook\b/);
  });
  it("l'action principale du menu est déclarée à la manette, jamais Échap", () => {
    const e = ECRANS_MANETTE.find((x) => x.ecran === "#menu-principal");
    expect(e?.principal).toBe("#menu-jour");
    const src = readFileSync(join(__dirname, "../src/menu/course-menu.ts"), "utf8");
    expect(src).not.toMatch(/["']Escape["']/);
  });
});
