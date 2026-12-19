import { describe, expect, it } from "vitest";
import { ATTEMPT_DEAD, ReplayRunner, STAR_VERSION, STARS_PER_LEVEL, TICK_RATE, UNITS_PER_TILE, decodeReplay, replayAttempt, starBox } from "../src";
import { ETOILES_CAMPAGNE, MASQUE_ETOILES, MONDES_CAMPAGNE, NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, chargerRegistre, etoilesDeLaPartie, idCampagne, ouvrirNiveauCampagne, placeId } from "../src/campagne";
import preuves from "./fixtures/campagne-etoiles-preuves.json";
import { bilanMedailles, noteCourbe, problemesCourbe } from "../tools/relecture-notes";
import { parcourir, sautsAveugles } from "../tools/relecture-mesures";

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

  it("les nouveautés de JC1 et de JC2 : canons et patrouilleurs dès la Forêt, le Désert garde les siens", () => {
    // Un canon et un patrouilleur se découvrent dans le premier monde ; le Désert pose ses morceaux dans chacun de ses huit niveaux.
    expect(emploi("canon-").some((p) => p.monde === 0)).toBe(true);
    expect(emploi("ennemi-").some((p) => p.monde === 0)).toBe(true);
    expect(emploi("canon-").length).toBeGreaterThanOrEqual(8);
    expect(emploi("ennemi-").length).toBeGreaterThanOrEqual(5);
    for (const p of places.filter((x) => x.monde === 5)) expect(p.e.recette.some(([id]) => id.startsWith("desert-")), p.id).toBe(true);
    // Les sables mouvants (le gué) se découvrent au premier niveau du Désert, et aucun morceau du Désert n'est posé dans un autre monde.
    expect(registre.mondes[5]!.niveaux[0]!.recette.some(([id]) => id.startsWith("desert-"))).toBe(true);
    for (const p of places.filter((x) => x.monde < 5)) expect(p.e.recette.some(([id]) => id.startsWith("desert-")), p.id).toBe(false);
  });

  it("le premier niveau est court (17,5 s au plus) et sans morceau difficile : le meilleur premier contact", () => {
    const premier = registre.mondes[0]!.niveaux[0]!;
    expect(premier.auteur).toBeLessThanOrEqual(Math.round(17.5 * 120));
    expect(premier.mesure.exigence).toBeLessThanOrEqual(13);
    expect(premier.recette.length).toBeLessThanOrEqual(8);
  });
});

// Lot JCG9 — **chaque niveau a ses trois étoiles, prouvées**. Les preuves (`test/fixtures/campagne-etoiles-preuves.json`, produites par `npm run campagne:etoiles -w @cdj/jump-sim`, hors CI) sont **rejouées** : ce test ne croit rien sur parole.
// Sept étoiles ne se prennent pas « seules » jusqu'à l'arrivée : leur passage (une chute, un couloir) ne se quitte qu'en prenant une voisine ; leur preuve est alors la partie aux trois étoiles (finie, sans mort), et le solveur a prouvé l'étoile atteignable seule (la partie qui s'arrête à son ramassage). Liste fermée : toute autre étoile doit se prendre seule.
const SANS_SOLO_STRICT = new Set(["1-3#2", "1-8#3", "2-1#2", "3-6#2", "4-2#2", "6-6#1", "6-8#3"]);

describe("les trois étoiles de chaque niveau (lot JCG9)", () => {
  const fichier = preuves as Record<string, { toutes: string; seules: string[] }>;

  it("144 étoiles : trois par niveau, dans un niveau de la version des étoiles, et une preuve pour chaque niveau", () => {
    expect(ETOILES_CAMPAGNE).toBe(NIVEAUX_CAMPAGNE * STARS_PER_LEVEL);
    expect(Object.keys(fichier).sort()).toEqual(places.map((p) => p.id).sort());
    for (const p of places) expect(p.e.simVersion, p.id).toBe(STAR_VERSION);
  });

  for (const monde of [0, 1, 2, 3, 4, 5]) {
    it(`monde ${monde + 1} : le niveau a trois étoiles ; la preuve de l'auteur n'en ramasse aucune et passe à 2 tuiles au moins de chacune ; la partie qui prend les trois est finie sans une mort ; chaque étoile a sa partie finie (seule, sauf sept passages listés)`, async () => {
      for (let niveau = 0; niveau < NIVEAUX_PAR_MONDE; niveau++) {
        const place = { monde, niveau };
        const id = placeId(place);
        const ouvert = await ouvrirNiveauCampagne(place);
        expect(typeof ouvert, `${id} : ${ouvert}`).toBe("object");
        if (typeof ouvert === "string") continue;
        const { level, replay } = ouvert.niveau;
        // Trois étoiles, numérotées de 1 à 3, rangées dans l'ordre de gauche à droite.
        expect(level.stars.map((e) => e.id), id).toEqual([1, 2, 3]);
        expect(level.simVersion, id).toBe(STAR_VERSION);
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


// Lot JCG10 — **aucun saut à l'aveugle dans la campagne** : sur l'image d'un téléphone (16:9, 13 tuiles de haut), avec la caméra du jeu (celle qui regarde où l'on va retomber, `src/vueAnticipee.ts`), le point de retombée de chaque saut
// est dans l'image — ou à moins de 0,5 tuile de son bord — dès le décollage. « Un danger peut être retors, jamais invisible. » La mesure est celle des planches de la relecture (`tools/relecture-mesures.ts`, `sautsAveugles`).
describe("zéro saut à l'aveugle sur les 48 niveaux (lot JCG10)", () => {
  for (let monde = 0; monde < MONDES_CAMPAGNE.length; monde++) {
    it(`monde ${monde + 1} : chaque saut se voit retomber`, async () => {
      for (let niveau = 0; niveau < NIVEAUX_PAR_MONDE; niveau++) {
        const place = { monde, niveau };
        const ouvert = await ouvrirNiveauCampagne(place);
        if (typeof ouvert === "string") throw new Error(`${placeId(place)} : ${ouvert}`);
        const aveugles = sautsAveugles(ouvert.niveau.level, parcourir(ouvert.niveau.level, ouvert.niveau.replay));
        expect(aveugles.map((a) => `${a.pas} ${a.ou} manque ${a.manque.toFixed(1)}`), placeId(place)).toEqual([]);
      }
    }, 60_000);
  }
});
