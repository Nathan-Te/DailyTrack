import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHECKPOINT_ZONE_VERSION, DEFAULT_JUMP_PARAMS, JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, JUMP_SIM_VERSION_MAX, decodeReplay, encodeReplay, replayAttempt, type JumpReplay } from "../src";
import {
  MONDES_CAMPAGNE,
  NIVEAUX_CAMPAGNE,
  NIVEAUX_PAR_MONDE,
  VITESSE_DE_COURSE,
  chargerFantomesDuMonde,
  chargerNiveauxDuMonde,
  chargerRegistre,
  degelerNiveauCampagne,
  fantomesDuNiveau,
  idCampagne,
  indiceCampagne,
  ouvrirNiveauCampagne as ouvrirSansMemoire,
  parsePlace,
  placeDeIndice,
  placeId,
  placeSuivante,
  plusGrandPas,
  seuilsValides,
  type FantomesNiveau,
} from "../src/campagne";
import { campagneProuver } from "../src/daily";
import { demoAttempts } from "../src/demo";
import { repriseParPhase } from "../src/demoPhases";
import { textHash } from "../src/texthash";

// Lot JCG6 — la campagne de Daily Jump : 48 niveaux figés, les fantômes de leurs médailles. Règles : `docs/jump/campagne-lot-jcg6.md`.
//   - **Le registre** (6 mondes × 8) : l'ordre des thèmes, les versions, les seuils strictement croissants (Diamant < Or < Argent < Bronze), **les temps des fantômes au pas près**.
//   - **Un niveau figé ne change jamais** : l'empreinte de chaque niveau, ses seuils et ses fantômes sont épinglés dans `fixtures/campagne-empreintes.json` (régénérée par `npm run campagne:choisir`
//     puis `campagne:fantomes`, **jamais à la main** : `MAJ_CAMPAGNE=1 npx vitest run packages/jump-sim/test/campagne.test.ts`, une décision de lot) ; le dégel ne lit ni le générateur ni les morceaux.
//   - **Chaque niveau se finit** (la preuve de l'auteur est rejouée, sans mort, au temps annoncé) et **chaque fantôme est une vraie partie** : rejouée par la simulation au temps de sa médaille ; les
//     parties d'Or, d'Argent et de Bronze sont celles du joueur fictif (`demoAttempts` avec reprise), qu'on retrouve par leur graine ; **aucun fantôme ne va plus vite que le jeu ne le permet**.

const EMPREINTES = join(import.meta.dirname, "fixtures/campagne-empreintes.json");
const places = Array.from({ length: NIVEAUX_CAMPAGNE }, (_, i) => placeDeIndice(i));
/** Ouvre un niveau une seule fois pour tout le fichier (le dégel rejoue la preuve et les trois fantômes : le refaire ferait durer le fichier). */
const ouverts = new Map<string, ReturnType<typeof ouvrirSansMemoire>>();
const ouvrirNiveauCampagne = (p: { monde: number; niveau: number }): ReturnType<typeof ouvrirSansMemoire> => {
  const id = placeId(p);
  if (!ouverts.has(id)) ouverts.set(id, ouvrirSansMemoire(p));
  return ouverts.get(id)!;
};

describe("le registre de la campagne", () => {
  it("6 mondes de 8 niveaux, dans l'ordre Forêt, Glace, Usine, Nuit, Néon, Désert", async () => {
    const r = await chargerRegistre();
    expect(r.mondes.map((m) => m.theme)).toEqual(["foret", "glace", "usine", "nuit", "neon", "desert"]);
    expect([...MONDES_CAMPAGNE]).toEqual(["foret", "glace", "usine", "nuit", "neon", "desert"]);
    for (const m of r.mondes) expect(m.niveaux).toHaveLength(NIVEAUX_PAR_MONDE);
    expect(r.mondes.flatMap((m) => m.niveaux)).toHaveLength(NIVEAUX_CAMPAGNE);
  });

  it("les seuils sont strictement croissants (Diamant < Or < Argent < Bronze) et le Diamant est le temps de l'auteur", async () => {
    const r = await chargerRegistre();
    for (const [m, monde] of r.mondes.entries()) {
      for (const [n, e] of monde.niveaux.entries()) {
        const id = placeId({ monde: m, niveau: n });
        expect(seuilsValides(e.medailles), id).toBe(true);
        expect(e.medailles.author, id).toBe(e.auteur);
        expect(e.medailles.author < e.medailles.gold && e.medailles.gold < e.medailles.silver && e.medailles.silver < e.medailles.bronze, id).toBe(true);
        expect(e.simVersion, id).toBeLessThanOrEqual(JUMP_SIM_VERSION_MAX);
        expect(e.generatorVersion, id).toBeLessThanOrEqual(JUMP_GENERATOR_VERSION);
        expect(e.recette.length, id).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("la difficulté monte d'un monde à l'autre (la moyenne de la difficulté mesurée)", async () => {
    const r = await chargerRegistre();
    const moyennes = r.mondes.map((m) => m.niveaux.reduce((s, e) => s + e.mesure.difficulte, 0) / m.niveaux.length);
    for (let k = 1; k < moyennes.length; k++) expect(moyennes[k]!, `monde ${k + 1}`).toBeGreaterThan(moyennes[k - 1]!);
    // Et à l'intérieur d'un monde : le dernier niveau est plus dur que le premier, et le premier monde est plus doux que le dernier niveau de la campagne.
    for (const [m, monde] of r.mondes.entries()) expect(monde.niveaux[7]!.mesure.difficulte, `monde ${m + 1}`).toBeGreaterThan(monde.niveaux[0]!.mesure.difficulte);
  });

  it("les places : « 2-4 », le suivant passe au monde d'après après le huitième niveau", () => {
    expect(parsePlace("2-4")).toEqual({ monde: 1, niveau: 3 });
    expect(parsePlace("0-1")).toBeNull();
    expect(parsePlace("6-1")).toEqual({ monde: 5, niveau: 0 });
    expect(parsePlace("7-1")).toBeNull();
    expect(parsePlace("1-9")).toBeNull();
    expect(placeSuivante({ monde: 0, niveau: 7 })).toEqual({ monde: 1, niveau: 0 });
    expect(placeSuivante({ monde: 5, niveau: 7 })).toBeNull();
    expect(indiceCampagne({ monde: 5, niveau: 7 })).toBe(47);
    expect(idCampagne({ monde: 1, niveau: 3 })).toBe("campagne-2-4");
  });
});

describe("un niveau de la campagne ne change jamais", () => {
  it("le dégel ne lit ni le générateur ni le catalogue des morceaux (une lecture, comme un jour figé)", () => {
    const src = readFileSync(join(import.meta.dirname, "../src/campagne.ts"), "utf8");
    const imports = [...src.matchAll(/^import (?!type)[^;]*from "([^"]+)";/gm)].map((m) => m[1]);
    for (const interdit of ["./daily", "./modules", "./catalog", "./solver", "./generator", "./demo", "./demoPhases"]) expect(imports, interdit).not.toContain(interdit);
  });

  it("l'empreinte de chaque niveau, ses seuils et ses fantômes sont ceux épinglés (fixtures/campagne-empreintes.json)", async () => {
    const [r, ...mondesNiveaux] = await Promise.all([chargerRegistre(), ...[0, 1, 2, 3, 4, 5].map((m) => chargerNiveauxDuMonde(m))]);
    const mondesFantomes = await Promise.all([0, 1, 2, 3, 4, 5].map((m) => chargerFantomesDuMonde(m)));
    const actuel: Record<string, { hash: string; auteur: number; medailles: number[]; preuve: string; fantomes: string }> = {};
    for (const p of places) {
      const id = placeId(p);
      const e = r.mondes[p.monde]!.niveaux[p.niveau]!;
      const n = mondesNiveaux[p.monde]!.niveaux[p.niveau]!;
      const f = mondesFantomes[p.monde]!.niveaux[p.niveau]!;
      actuel[id] = {
        hash: e.hash,
        auteur: e.auteur,
        medailles: [e.medailles.author, e.medailles.gold, e.medailles.silver, e.medailles.bronze],
        preuve: textHash(n.preuve),
        fantomes: textHash(`${f.or.code}|${f.argent.code}|${f.bronze.code}`),
      };
    }
    if (process.env.MAJ_CAMPAGNE === "1") writeFileSync(EMPREINTES, `${JSON.stringify(actuel, null, 1)}\n`);
    const epingle = JSON.parse(readFileSync(EMPREINTES, "utf8")) as typeof actuel;
    expect(Object.keys(epingle)).toHaveLength(NIVEAUX_CAMPAGNE);
    expect(actuel).toEqual(epingle);
  });

  it("l'empreinte du texte du niveau figé est celle du registre, et la grille ne dépend pas de l'ordre de lecture", async () => {
    const r = await chargerRegistre();
    for (const m of [0, 1, 2, 3, 4, 5]) {
      const fichier = (await chargerNiveauxDuMonde(m))!;
      expect(fichier.niveaux).toHaveLength(NIVEAUX_PAR_MONDE);
      for (const [n, figé] of fichier.niveaux.entries()) {
        const rejouee = degelerNiveauCampagne({ monde: m, niveau: n }, r.mondes[m]!.niveaux[n]!, figé);
        expect(typeof rejouee, `${m + 1}-${n + 1} : ${String(rejouee)}`).toBe("object");
      }
    }
  });

  it("un fichier altéré est refusé : empreinte, seuils, versions, preuve", async () => {
    const r = await chargerRegistre();
    const fichier = (await chargerNiveauxDuMonde(0))!;
    const place = { monde: 0, niveau: 0 };
    const e = r.mondes[0]!.niveaux[0]!;
    const n = fichier.niveaux[0]!;
    expect(typeof degelerNiveauCampagne(place, e, n)).toBe("object");
    expect(degelerNiveauCampagne(place, { ...e, hash: "00000000" }, n)).toMatch(/empreinte/);
    expect(degelerNiveauCampagne(place, { ...e, medailles: { ...e.medailles, gold: e.medailles.author } }, n)).toMatch(/seuils/);
    expect(degelerNiveauCampagne(place, { ...e, simVersion: JUMP_SIM_VERSION_MAX + 1 }, n)).toMatch(/physique/);
    expect(degelerNiveauCampagne(place, { ...e, auteur: e.auteur + 1, medailles: { ...e.medailles, author: e.auteur + 1 } }, n)).toMatch(/preuve/);
    const preuve = decodeReplay(n.preuve);
    const coupee: JumpReplay = { ...preuve, runs: preuve.runs.slice(0, Math.max(1, preuve.runs.length - 3)) };
    expect(degelerNiveauCampagne(place, e, { ...n, preuve: encodeReplay(coupee) })).toMatch(/preuve/);
  });

  it("l'outil refait le niveau d'après sa recette (mêmes versions : la reproductibilité de `campagne:choisir`)", async () => {
    const r = await chargerRegistre();
    for (const p of [places[0]!, places[19]!, places[39]!]) {
      const e = r.mondes[p.monde]!.niveaux[p.niveau]!;
      if (e.generatorVersion !== JUMP_GENERATOR_VERSION || e.simVersion !== CHECKPOINT_ZONE_VERSION) continue; // un autre générateur : la grille figée fait foi, la recette n'est plus qu'une trace
      const refait = campagneProuver(e.recette.map(([id, variant]) => ({ id, variant })), idCampagne(p), r.mondes[p.monde]!.theme, CHECKPOINT_ZONE_VERSION);
      expect(typeof refait, placeId(p)).toBe("object");
      if (typeof refait === "object") expect(refait.hash, placeId(p)).toBe(e.hash);
    }
  });
});

describe("chaque niveau se finit : la preuve de l'auteur", () => {
  it("les 48 niveaux s'ouvrent (dégel, preuve rejouée sans mort au temps de l'auteur, fantômes vérifiés)", async () => {
    for (const p of places) {
      const o = await ouvrirNiveauCampagne(p);
      expect(typeof o, `${placeId(p)} : ${String(o)}`).toBe("object");
      if (typeof o === "string") continue;
      const r = replayAttempt(o.niveau.level, o.niveau.replay, idCampagne(p));
      expect(r.finished, placeId(p)).toBe(true);
      expect(r.deaths, placeId(p)).toHaveLength(0);
      expect(r.time, placeId(p)).toBe(o.niveau.authorTicks);
      expect(o.niveau.theme, placeId(p)).toBe(MONDES_CAMPAGNE[p.monde]);
    }
  });
});

describe("les fantômes des médailles sont de vraies parties", () => {
  it("quatre par niveau, du plus rapide au plus lent, au temps de leur médaille, au pas près", async () => {
    for (const p of places) {
      const o = (await ouvrirNiveauCampagne(p)) as Exclude<Awaited<ReturnType<typeof ouvrirNiveauCampagne>>, string>;
      expect(o.fantomes.map((f) => f.medaille), placeId(p)).toEqual(["author", "gold", "silver", "bronze"]);
      for (const f of o.fantomes) {
        expect(f.ticks, `${placeId(p)} ${f.medaille}`).toBe(o.niveau.medals[f.medaille]);
        const r = replayAttempt(o.niveau.level, f.replay, idCampagne(p));
        expect(r.finished, `${placeId(p)} ${f.medaille}`).toBe(true);
        expect(r.time, `${placeId(p)} ${f.medaille}`).toBe(f.ticks);
      }
      const t = o.fantomes.map((f) => f.ticks);
      expect(t, placeId(p)).toEqual([...t].sort((a, b) => a - b));
      expect(new Set(t).size, placeId(p)).toBe(4);
    }
  });

  it("un fantôme refusé : un autre temps que le seuil, ou une partie qui ne se rejoue pas", async () => {
    const p = places[0]!;
    const o = (await ouvrirNiveauCampagne(p)) as Exclude<Awaited<ReturnType<typeof ouvrirNiveauCampagne>>, string>;
    const f = (await chargerFantomesDuMonde(0))!.niveaux[0]!;
    expect(fantomesDuNiveau(p, o.niveau, f)).toHaveLength(4);
    expect(fantomesDuNiveau(p, o.niveau, { ...f, or: { ...f.or, ticks: f.or.ticks + 1 } })).toMatch(/seuil/);
    const faux: FantomesNiveau = { ...f, argent: { ...f.argent, code: f.bronze.code, ticks: o.niveau.medals.silver } };
    expect(fantomesDuNiveau(p, o.niveau, faux)).toMatch(/rejoue/);
  });

  it("aucun fantôme ne va plus vite que le jeu ne le permet : un pas ne dépasse jamais la vitesse maximale de la simulation ; chacun finit le niveau, rejoué par la simulation au pas du joueur", async () => {
    const MAX_SPEED = 2048; // `player.ts` : la vitesse maximale d'un pas, dans l'un ou l'autre sens
    let plusRapide = 0;
    for (const p of places) {
      const o = (await ouvrirNiveauCampagne(p)) as Exclude<Awaited<ReturnType<typeof ouvrirNiveauCampagne>>, string>;
      for (const f of o.fantomes) {
        const m = plusGrandPas(o.niveau, f.replay);
        const nom = `${placeId(p)} ${f.medaille}`;
        expect(m.arrivee, nom).toBe(true);
        expect(m.pas, nom).toBe(f.ticks); // un pas de simulation par pas du chrono : même horloge que le joueur
        expect(m.x, nom).toBeLessThanOrEqual(MAX_SPEED);
        expect(m.y, nom).toBeLessThanOrEqual(MAX_SPEED);
        plusRapide = Math.max(plusRapide, m.x);
      }
    }
    expect(plusRapide).toBeLessThanOrEqual(MAX_SPEED);
    expect(VITESSE_DE_COURSE).toBe(DEFAULT_JUMP_PARAMS.runSpeed);
  });

  it("Or, Argent et Bronze sont des parties du joueur fictif : la graine et l'essai refont la même rediffusion (`demoAttempts` avec reprise)", async () => {
    const GRAINE_DE_BASE = 0x6a6700;
    const VIES = [4, 6, 9, 14];
    for (const p of [places[0]!, places[18]!, places[39]!]) {
      const o = (await ouvrirNiveauCampagne(p)) as Exclude<Awaited<ReturnType<typeof ouvrirNiveauCampagne>>, string>;
      const f = (await chargerFantomesDuMonde(p.monde))!.niveaux[p.niveau]!;
      const reprise = repriseParPhase(o.niveau);
      for (const g of [f.or, f.argent, f.bronze]) {
        const tirees = demoAttempts(o.niveau.level, o.niveau.replay, g.graine, { attempts: 20, maxLives: VIES[(g.graine - GRAINE_DE_BASE) % VIES.length]!, reprise });
        expect(encodeReplay(tirees[g.essai]!.replay), `${placeId(p)} graine ${g.graine} essai ${g.essai}`).toBe(g.code);
      }
    }
  }, 60_000);

  it("l'Or, l'Argent et le Bronze ont leurs fautes : au moins une mort ou une reprise dans l'un d'eux, sur la plupart des niveaux", async () => {
    let avecFaute = 0;
    for (const p of places) {
      const f = (await chargerFantomesDuMonde(p.monde))!.niveaux[p.niveau]!;
      if (f.or.morts + f.argent.morts + f.bronze.morts > 0) avecFaute++;
    }
    expect(avecFaute).toBeGreaterThanOrEqual(30);
  });
});
