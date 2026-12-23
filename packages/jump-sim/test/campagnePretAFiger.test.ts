import { describe, expect, it } from "vitest";
import { ATTEMPT_DEAD, ReplayRunner, STAR_VERSION, STARS_PER_LEVEL, TICK_RATE, UNITS_PER_TILE, decodeReplay, replayAttempt, starBox } from "../src";
import { ETOILES_CAMPAGNE, MASQUE_ETOILES, MONDES_CAMPAGNE, NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, chargerRegistre, etoilesDeLaPartie, idCampagne, ouvrirNiveauCampagne, placeId } from "../src/campagne";
import preuves from "./fixtures/campagne-etoiles-preuves.json";
import { bilanMedailles, noteCourbe, problemesCourbe } from "../tools/relecture-notes";
import { parcourir, sautsAveugles } from "../tools/relecture-mesures";
import { DECOUVERTES } from "../tools/campagne-programme";
import { aUnChoix, aUneMontee } from "../src/dispositions";

// Lot JCG8 — **la campagne est prête à être figée** : la courbe de difficulté et les écarts des médailles du registre final, relus avec les seuils de la relecture (`tools/relecture-notes.ts`, ceux des planches de
// `docs/jump/relecture-campagne/`). Un futur changement du registre qui abîme la courbe, les médailles ou la place des nouveautés fait échouer ce test ; **une fois la campagne publiée, plus aucun niveau ne se remplace**
// (`docs/jump/campagne-lot-jcg6.md`). Le registre est lu seul (ni générateur ni catalogue).

const registre = await chargerRegistre();
const difficultes = registre.mondes.map((m) => m.niveaux.map((e) => e.mesure.difficulte));
const places = registre.mondes.flatMap((m, mi) => m.niveaux.map((e, ni) => ({ id: placeId({ monde: mi, niveau: ni }), e, monde: mi, niveau: ni })));
const emploi = (prefixe: string) => places.filter((p) => p.e.recette.some(([id]) => id.startsWith(prefixe)));

describe("la campagne est prête à figer (lot JCG8)", () => {
  it("six mondes de huit niveaux, le Désert en dernier", () => {
    expect([...MONDES_CAMPAGNE]).toEqual(["foret", "glace", "usine", "nuit", "neon", "desert"]);
    expect(registre.mondes).toHaveLength(6);
    expect(places).toHaveLength(NIVEAUX_CAMPAGNE);
    for (const m of registre.mondes) expect(m.niveaux).toHaveLength(NIVEAUX_PAR_MONDE);
  });

  it("la courbe de difficulté : les moyennes montent d'un monde à l'autre, sans à-coup dans un monde", () => {
    expect(problemesCourbe(difficultes)).toEqual([]);
    // Chaque niveau reçoit un « ✔ » ou un « ⚠ » de la planche, jamais un « ✘ ».
    for (const p of places) expect(noteCourbe(difficultes, p.monde, p.niveau).note, p.id).not.toBe("refuse");
  });

  it("le Désert est le monde le plus dur : sa moyenne dépasse celle du Néon d'au moins 3 points, et son dernier niveau est le plus dur de la campagne", () => {
    const moyenne = (m: number[]) => m.reduce((a, b) => a + b, 0) / m.length;
    expect(moyenne(difficultes[5]!)).toBeGreaterThanOrEqual(moyenne(difficultes[4]!) + 3);
    expect(difficultes[5]![7]).toBe(Math.max(...difficultes.flat()));
  });

  it("les écarts des médailles sont sains dans chaque niveau (écarts d'au moins 1,5 s dont aucun ne tombe sous 45 % du précédent, Bronze à 135-185 % du Diamant)", () => {
    for (const p of places) {
      const b = bilanMedailles(p.e.medailles);
      expect(b.problemes, p.id).toEqual([]);
      expect(b.note, p.id).toBe("ok");
    }
  });

  it("le Désert garde les siens : ses morceaux dans chacun de ses huit niveaux, aucun ailleurs", () => {
    for (const p of places) expect(p.e.recette.some(([id]) => id.startsWith("desert-")), p.id).toBe(p.monde === 5);
  });

  it("le premier niveau est court (17,5 s au plus) et sans morceau difficile : le meilleur premier contact", () => {
    const premier = registre.mondes[0]!.niveaux[0]!;
    expect(premier.auteur).toBeLessThanOrEqual(Math.round(17.5 * 120));
    expect(premier.mesure.exigence).toBeLessThanOrEqual(13);
    expect(premier.recette.length).toBeLessThanOrEqual(8);
  });
});

// Lot JCG9 — **chaque niveau a ses trois étoiles, prouvées**. Les preuves (`test/fixtures/campagne-etoiles-preuves.json`, produites par `npm run campagne:etoiles -w @cdj/jump-sim`, hors CI) sont **rejouées** : ce test ne croit rien sur parole.
// Deux étoiles (lot JCG12) ne se prennent pas « seules » jusqu'à l'arrivée : leur passage (une chute, un couloir) ne se quitte qu'en prenant une voisine ; leur preuve est alors la partie aux trois étoiles (finie, sans mort), et le solveur a prouvé l'étoile atteignable seule (la partie qui s'arrête à son ramassage). Liste fermée : toute autre étoile doit se prendre seule.
const SANS_SOLO_STRICT = new Set(["6-5#1", "6-8#2"]);

describe("les trois étoiles de chaque niveau (lot JCG9)", () => {
  const fichier = preuves as Record<string, { toutes: string; seules: string[] }>;

  it("144 étoiles : trois par niveau, dans un niveau de la version des étoiles, et une preuve pour chaque niveau", () => {
    expect(ETOILES_CAMPAGNE).toBe(NIVEAUX_CAMPAGNE * STARS_PER_LEVEL);
    expect(Object.keys(fichier).sort()).toEqual(places.map((p) => p.id).sort());
    for (const p of places) expect(p.e.simVersion, p.id).toBeGreaterThanOrEqual(STAR_VERSION);
  });

  for (const monde of [0, 1, 2, 3, 4, 5]) {
    it(`monde ${monde + 1} : le niveau a trois étoiles ; la preuve de l'auteur n'en ramasse aucune et passe à 2 tuiles au moins de chacune ; la partie qui prend les trois est finie sans une mort ; chaque étoile a sa partie finie (seule, sauf deux passages listés)`, async () => {
      for (let niveau = 0; niveau < NIVEAUX_PAR_MONDE; niveau++) {
        const place = { monde, niveau };
        const id = placeId(place);
        const ouvert = await ouvrirNiveauCampagne(place);
        expect(typeof ouvert, `${id} : ${ouvert}`).toBe("object");
        if (typeof ouvert === "string") continue;
        const { level, replay } = ouvert.niveau;
        // Trois étoiles, numérotées de 1 à 3, rangées dans l'ordre de gauche à droite.
        expect(level.stars.map((e) => e.id), id).toEqual([1, 2, 3]);
        expect(level.simVersion, id).toBeGreaterThanOrEqual(STAR_VERSION);
        // La preuve de l'auteur est le chemin le plus rapide : aucune étoile dessus, et à 2 tuiles au moins (le détour est un vrai détour).
        const auteur = new ReplayRunner(level, replay);
        let plusProche = Infinity;
        do {
          for (const e of level.stars) {
            const b = starBox(e);
            const dx = (auteur.state.player.x + UNITS_PER_TILE * 0.375 - (b.x + b.w / 2)) / UNITS_PER_TILE;
            const dy = (auteur.state.player.y + UNITS_PER_TILE * 0.375 - (b.y + b.h / 2)) / UNITS_PER_TILE;
            plusProche = Math.min(plusProche, Math.hypot(dx, dy));
          }
        } while (auteur.step());
        expect(etoilesDeLaPartie(auteur.state), `${id} : la preuve de l'auteur ne doit prendre aucune étoile`).toBe(0);
        expect(plusProche, `${id} : une étoile est sur le chemin le plus rapide`).toBeGreaterThanOrEqual(2);
        // Les trois en une seule partie : arrivée, aucune mort, masque 7.
        const p = fichier[id]!;
        const toutes = replayAttempt(level, decodeReplay(p.toutes), idCampagne(place));
        expect(toutes.finished, `${id} : la partie aux trois étoiles ne finit pas`).toBe(true);
        expect(toutes.deaths, id).toHaveLength(0);
        expect(etoilesDeLaPartie(toutes.final), id).toBe(MASQUE_ETOILES);
        // Chaque étoile prise seule, en une partie finie : sans mort, et c'est la seule du masque.
        expect(p.seules, id).toHaveLength(STARS_PER_LEVEL);
        p.seules.forEach((code, k) => {
          const r = replayAttempt(level, decodeReplay(code), idCampagne(place));
          expect(r.finished, `${id} étoile ${k + 1} seule : la partie ne finit pas`).toBe(true);
          expect(r.deaths, `${id} étoile ${k + 1}`).toHaveLength(0);
          const masque = etoilesDeLaPartie(r.final);
          if (SANS_SOLO_STRICT.has(`${id}#${k + 1}`)) expect(masque & (1 << k), `${id} étoile ${k + 1}`).not.toBe(0);
          else expect(masque, `${id} étoile ${k + 1} seule`).toBe(1 << k);
          expect(r.final.status, `${id} étoile ${k + 1}`).not.toBe(ATTEMPT_DEAD);
        });
        // Les médailles ne bougent pas : les fantômes (vérifiés à l'ouverture) arrivent aux seuils, et la partie aux trois étoiles reste une vraie partie (pas plus de 45 s de plus que l'auteur).
        expect(toutes.time, id).toBeLessThanOrEqual(ouvert.niveau.authorTicks + 45 * TICK_RATE);
      }
    }, 120_000);
  }
});


// Lot JCG10 — **aucun saut à l'aveugle dans la campagne** : sur l'image d'un téléphone (16:9, 13 tuiles de haut), avec la caméra du jeu (celle du niveau du jour : le suivi seul, sans anticipation, depuis le lot JCG12), le point de retombée de chaque saut
// est dans l'image — ou à moins de 0,5 tuile de son bord — dès le décollage. « Un danger peut être retors, jamais invisible. » La mesure est celle des planches de la relecture (`tools/relecture-mesures.ts`, `sautsAveugles`).
describe("zéro saut à l'aveugle sur les 48 niveaux (lot JCG10)", () => {
  for (let monde = 0; monde < MONDES_CAMPAGNE.length; monde++) {
    it(`monde ${monde + 1} : chaque saut se voit retomber`, async () => {
      for (let niveau = 0; niveau < NIVEAUX_PAR_MONDE; niveau++) {
        const place = { monde, niveau };
        const ouvert = await ouvrirNiveauCampagne(place);
        if (typeof ouvert === "string") throw new Error(`${placeId(place)} : ${ouvert}`);
        const course = parcourir(ouvert.niveau.level, ouvert.niveau.replay);
        const aveugles = sautsAveugles(ouvert.niveau.level, course);
        expect(aveugles.map((a) => `${a.pas} ${a.ou} manque ${a.manque.toFixed(1)}`), placeId(place)).toEqual([]);
        // Lot JCG12 — **pas de sursaut** (retour de Nathan) : la hauteur de l'image ne file jamais à plus de 20 tuiles/s (mesuré sur 0,1 s ; 17 au plus avec le suivi seul, 46 avec l'anticipation coupée).
        let vitesse = 0;
        for (let t = 12; t < course.cameras.length; t++) vitesse = Math.max(vitesse, Math.abs(course.cameras[t]!.y - course.cameras[t - 12]!.y) * 10);
        expect(vitesse, `${placeId(place)} : vitesse verticale de l'image`).toBeLessThanOrEqual(20);
      }
    }, 60_000);
  }
});

// Lot JCG12 — **les mécaniques nouvelles, présentées une à une**, et les formes de niveau de chaque monde. Lu sur les niveaux figés (les étiquettes et l'exigence de leurs morceaux), jamais sur le catalogue.
describe("les mécaniques sont présentées avant d'être combinées (lot JCG12)", async () => {
  const niveaux = await Promise.all(
    places.map(async (p) => {
      const ouvert = await ouvrirNiveauCampagne({ monde: p.monde, niveau: p.niveau });
      if (typeof ouvert === "string") throw new Error(`${p.id} : ${ouvert}`);
      return { id: p.id, monde: p.monde, morceaux: ouvert.niveau.pieces, voies: ouvert.niveau.slowRoutes };
    }),
  );
  const rang = (id: string) => niveaux.findIndex((n) => n.id === id);
  const nouvelles = Object.keys(DECOUVERTES);
  /** Ce qui peut accompagner une découverte : le saut mural porte le mur accrocheur ; les deux dernières découvertes du Désert gardent les bases de la Forêt et de la Glace (le catalogue n'a pas assez d'autres morceaux). */
  const AVEC: Record<string, readonly string[]> = { accroche: ["mural"], scorpion: ["mobile", "mural", "ennemi"], tourbillon: ["mobile", "mural", "ennemi"] };
  const porte = (n: (typeof niveaux)[number], m: string) => n.morceaux.filter((q) => (q.tags as readonly string[]).includes(m));

  it("chaque mécanique n'apparaît pas avant sa découverte, et s'y découvre seule, sur des morceaux faciles (exigence 3 au plus)", () => {
    for (const [m, place] of Object.entries(DECOUVERTES)) {
      for (const n of niveaux.slice(0, rang(place))) expect(porte(n, m).length, `${m} avant ${place} : ${n.id}`).toBe(0);
      const n = niveaux[rang(place)]!;
      expect(porte(n, m).length, `${m} en ${place}`).toBeGreaterThan(0);
      for (const q of porte(n, m)) expect(q.exigence, `${m} en ${place} : ${q.id}`).toBeLessThanOrEqual(3);
      const autres = nouvelles.filter((o) => o !== m && !(AVEC[m] ?? []).includes(o) && porte(n, o).length > 0);
      expect(autres, `${m} en ${place}`).toEqual([]);
    }
  });

  it("chaque mécanique revient ensuite combinée à une autre", () => {
    for (const [m, place] of Object.entries(DECOUVERTES)) {
      const apres = niveaux.slice(rang(place) + 1);
      expect(apres.some((n) => porte(n, m).length > 0 && nouvelles.some((o) => o !== m && porte(n, o).length > 0)), m).toBe(true);
    }
  });

  it("chaque monde a un niveau en montée et un niveau à choix de chemin (deux portions dures de suite, chacune avec sa voie lente)", () => {
    for (let monde = 0; monde < MONDES_CAMPAGNE.length; monde++) {
      const siens = niveaux.filter((n) => n.monde === monde);
      expect(siens.some((n) => aUneMontee(n.morceaux.map((q) => ({ montee: q.entryRow - q.exitRow })))), `monde ${monde + 1} : montée`).toBe(true);
      expect(siens.some((n) => aUnChoix(n.morceaux.map((_, k) => ({ dure: n.voies.some((v) => v.piece === k) })))), `monde ${monde + 1} : choix`).toBe(true);
    }
  });
});
