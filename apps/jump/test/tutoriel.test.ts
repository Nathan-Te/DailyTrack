import { TUTORIEL_DONNEES } from "@cdj/jump-sim";
import { describe, expect, it } from "vitest";
import { en } from "../src/catalogue.tutoriel.en";
import { fr } from "../src/catalogue.tutoriel.fr";
import { ACTIONS_JUMP } from "../src/commandes";
import { wantsTutoriel } from "../src/homeLogic";
import { defaultSettings, parseSettings } from "../src/settings";
import { CONSIGNES, ENTRE_DEUX, LogiqueTutoriel, REPERES, TENUE_SAUT, type EtatCourse, type IdConsigne } from "../src/tutoriel/tutorielLogique";
import { accueilHref, jourHref, readUrlOptions, tutorielHref } from "../src/urlOptions";

// Lot JCG4 : le tutoriel d'arrivée. Ce qui ne demande pas de navigateur : la logique des consignes (une à la fois, par la position, validée par le geste), les adresses, la règle du premier
// passage, les textes (parité fr / en) et le réglage gardé. Le parcours dans le navigateur est `e2e/tutoriel.spec.ts`.

const base = (): EtatCourse => ({ enCourse: true, parti: true, cx: 1, cy: 20, vx: 8, vivant: true, saut: false, points: 0, morts: 0, reprises: 0, sauts: 0, murs: 0, fini: false });
const DT = 0.05;

/** Un joueur qui réussit tout : il avance colonne par colonne, saute avant le vide, passe le fanion, tient son saut, rebondit sur le mur, traverse la scie, arrive. */
function jouerParfait(logique: LogiqueTutoriel): { montrees: IdConsigne[]; faites: IdConsigne[] } {
  const montrees: IdConsigne[] = [];
  const faites: IdConsigne[] = [];
  const e = base();
  for (let cx = 0; cx <= TUTORIEL_DONNEES.arrivee.col + 1; cx += 0.4) {
    e.cx = cx;
    e.saut = false;
    // Les gestes aux endroits où le niveau les demande.
    if (cx >= REPERES.trous - 3 && e.sauts === 0) e.sauts = 1;
    if (cx >= REPERES.point1 && e.points === 0) e.points = 1;
    if (cx >= REPERES.corniches + 2 && cx <= REPERES.corniches + 6) e.saut = true;
    if (cx >= REPERES.mur + 1 && e.murs === 0) e.murs = 1;
    if (cx >= TUTORIEL_DONNEES.arrivee.col - 0.5) e.fini = true;
    for (let k = 0; k < 4; k++) {
      const ev = logique.pas(e, DT);
      if (ev.montree) montrees.push(ev.montree);
      if (ev.faite) faites.push(ev.faite);
    }
  }
  return { montrees, faites };
}

describe("les consignes du tutoriel (position + geste)", () => {
  it("une seule à la fois, dans l'ordre du niveau, chacune une fois ; l'arrivée les finit", () => {
    const l = new LogiqueTutoriel(() => false);
    const { montrees, faites } = jouerParfait(l);
    expect(new Set(montrees).size).toBe(montrees.length);
    for (const id of ["courir", "sauter", "pointDePassage", "maintenir", "mur", "danger", "finir"] as const) expect(montrees, id).toContain(id);
    const ordre = ["courir", "sauter", "pointDePassage", "maintenir", "mur", "danger", "finir"].map((id) => montrees.indexOf(id as IdConsigne));
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
    expect(faites).toContain("finir");
    // « Reprendre » ne sert qu'après une mort (ou coincé) : un joueur parfait ne la voit pas ; la seconde voie est facultative.
    expect(montrees).not.toContain("reprendre");
    expect(l.courante).toBeNull();
  });

  it("la première consigne se montre dès le décompte (le chrono n'a pas à tourner)", () => {
    const l = new LogiqueTutoriel();
    const e = { ...base(), parti: false, cx: 1, vx: 0 };
    let montree: IdConsigne | undefined;
    for (let i = 0; i < 20 && !montree; i++) montree = l.pas(e, DT).montree;
    expect(montree).toBe("courir");
  });

  it("rien ne bouge hors de la course (pause, fenêtre, rediffusion)", () => {
    const l = new LogiqueTutoriel();
    for (let i = 0; i < 50; i++) expect(l.pas({ ...base(), enCourse: false }, DT)).toEqual({});
    expect(l.courante).toBeNull();
  });

  it("une consigne dont l'endroit est passé sans le geste est « passée », jamais montrée en retard", () => {
    const l = new LogiqueTutoriel();
    const e = base();
    l.pas(e, 1);
    e.cx = REPERES.trousFin + 5; // il a franchi le vide sans sauter (tombé, ou tenu en l'air par un autre moyen)
    for (let i = 0; i < 30; i++) l.pas(e, DT);
    expect(l.statuts.sauter).toBe("passee");
    expect(l.courante).not.toBe("sauter");
  });

  it("« tiens pour monter plus haut » demande un appui tenu d'un seul tenant", () => {
    const l = new LogiqueTutoriel();
    const e = { ...base(), cx: REPERES.corniches + 1, sauts: 1, points: 1 };
    for (let i = 0; i < 40; i++) l.pas(e, DT); // montre les consignes jusqu'à « maintenir »
    expect(l.courante).toBe("maintenir");
    // des appuis brefs répétés ne valident pas
    for (let i = 0; i < 40; i++) {
      e.saut = i % 2 === 0;
      l.pas(e, TENUE_SAUT / 3);
    }
    expect(l.courante).toBe("maintenir");
    e.saut = true;
    let faite: IdConsigne | undefined;
    for (let i = 0; i < 10 && !faite; i++) faite = l.pas(e, TENUE_SAUT / 2).faite;
    expect(faite).toBe("maintenir");
  });

  it("« Reprendre au dernier fanion » vient après une mort, avec un fanion franchi ; avant le fanion une mort ne la déclenche pas", () => {
    const l = new LogiqueTutoriel();
    const e = { ...base(), cx: REPERES.murFin + 0.5, sauts: 1, murs: 1, points: 0 };
    for (let i = 0; i < 30; i++) l.pas(e, DT);
    e.morts = 1; // une mort sans fanion : l'essai recommence à zéro
    for (let i = 0; i < 30; i++) expect(l.pas(e, DT).montree).not.toBe("reprendre");
    const l2 = new LogiqueTutoriel();
    const f = { ...base(), cx: REPERES.murFin + 0.5, sauts: 1, murs: 1, points: 1 };
    for (let i = 0; i < 30; i++) l2.pas(f, DT);
    f.morts = 1;
    let vue: IdConsigne | undefined;
    for (let i = 0; i < 30 && vue !== "reprendre"; i++) {
      const ev = l2.pas(f, DT);
      if (ev.montree) vue = ev.montree;
      if (l2.courante && l2.courante !== "reprendre") break;
    }
    expect(CONSIGNES).toContain("reprendre");
    expect([l2.courante, vue]).toContain("reprendre");
  });

  it("le repos entre deux consignes est un vrai délai", () => {
    expect(ENTRE_DEUX).toBeGreaterThan(0);
  });

  it("les repères viennent du niveau figé et sont dans l'ordre", () => {
    const r = REPERES;
    expect([r.trous, r.point1, r.corniches, r.mur, r.scie, r.grandeScie].every((c, i, t) => i === 0 || c > t[i - 1]!)).toBe(true);
  });
});

describe("le tutoriel se lance quand il le faut (lot JCG4)", () => {
  const nu = readUrlOptions("");
  it("?tutoriel : toujours, et il écarte les autres modes", () => {
    const o = readUrlOptions("?tutoriel&seed=2026-10-20&module=tunnel&carnage=demo&watch=best");
    expect(o.tutoriel).toBe(true);
    expect(o.scenario).toBeNull();
    expect(o.module).toBeNull();
    expect(o.daily).toBe(false);
    expect(o.watchBest).toBe(false);
    expect(o.carnageDemo).toBe(false);
    expect(wantsTutoriel(o, false, true, true)).toBe(true); // même « fait » : c'est la demande du joueur
  });
  it("page nue : au premier passage seulement (aucune partie de Jump, tutoriel pas encore fait)", () => {
    expect(wantsTutoriel(nu, false, false, false)).toBe(true);
    expect(wantsTutoriel(nu, false, true, false)).toBe(false); // déjà fait
    expect(wantsTutoriel(nu, false, false, true)).toBe(false); // il a déjà joué : il le trouve par « Comment jouer »
  });
  it("au lancement (CrazyGames) : tant qu'il n'est pas fait, même pour qui a déjà joué", () => {
    expect(wantsTutoriel(nu, true, false, true)).toBe(true);
    expect(wantsTutoriel(nu, true, true, true)).toBe(false);
  });
  it("jamais pour un lien précis, un outil ou un test (?accueil=, ?seed=, ?debug, ?api=, ?scenario=, ?watch=…)", () => {
    for (const q of ["?accueil=0", "?accueil=1", "?seed=2026-10-20", "?debug", "?api=demo", "?scenario=essai", "?watch=best", "?archives", "?theme=glace", "?module=tunnel"]) {
      expect(wantsTutoriel(readUrlOptions(q), true, false, false), q).toBe(false);
    }
  });
  it("les adresses : tutoriel, niveau du jour joué tout de suite, accueil montré ; les réglages d'affichage suivent", () => {
    const o = readUrlOptions("?tutoriel&touch=1&fx=off");
    expect(tutorielHref(o)).toBe("?tutoriel&touch=1&fx=off");
    expect(jourHref(o)).toBe("?accueil=0&touch=1&fx=off");
    expect(accueilHref(o)).toBe("?accueil=1&touch=1&fx=off");
    expect(readUrlOptions(jourHref(o)).home).toBe(false);
    expect(readUrlOptions(accueilHref(o)).home).toBe(true);
    expect(wantsTutoriel(readUrlOptions(jourHref(o)), true, false, false)).toBe(false); // le tutoriel passé ne boucle pas
    expect(wantsTutoriel(readUrlOptions(accueilHref(o)), true, false, false)).toBe(false);
  });
  it("le réglage gardé : faux par défaut, lu s'il est vrai", () => {
    expect(defaultSettings().tutoriel).toBe(false);
    expect(parseSettings(JSON.stringify({ v: 1, tutoriel: true })).tutoriel).toBe(true);
    expect(parseSettings(JSON.stringify({ v: 1, tutoriel: "oui" })).tutoriel).toBe(false);
  });
});

describe("textes et commandes du tutoriel", () => {
  it("les mêmes clés en français et en anglais, aucun texte vide", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    for (const [k, v] of [...Object.entries(fr), ...Object.entries(en)]) expect(v.trim().length, k).toBeGreaterThan(0);
  });
  it("chaque consigne a son titre et un texte (par appareil ou commun)", () => {
    for (const id of CONSIGNES) {
      expect(fr, id).toHaveProperty([`tutoriel.${id}.titre`]);
      const textes = Object.keys(fr).filter((k) => k.startsWith(`tutoriel.${id}.`) && !k.endsWith(".titre"));
      expect(textes.length, id).toBeGreaterThan(0);
    }
    for (const cle of ["tutoriel.fin.titre", "tutoriel.fin.texte", "tutoriel.fin.jour", "tutoriel.fin.rejouer", "tutoriel.passer"]) expect(fr).toHaveProperty([cle]);
    expect(fr["tutoriel.fin.titre"]).toBe("Prêt à sauter !");
    expect(en["tutoriel.fin.titre"]).toBe("You're ready!");
  });
  it("« Passer » est une action de commande : K et un bouton de manette, jamais Échap", () => {
    const passer = ACTIONS_JUMP.find((a) => a.id === "passer")!;
    expect(passer.clavier).toEqual(["KeyK"]);
    expect(passer.manette).toBe("b1");
    expect(passer.clavier).not.toContain("Escape");
  });
});
