import { describe, expect, it } from "vitest";
import { ouvrirNiveauCampagne } from "@cdj/jump-sim/src/campagne";
import { encodeReplay } from "@cdj/jump-sim";
import preuves from "../../../packages/jump-sim/test/fixtures/campagne-etoiles-preuves.json";
import { TEST_DB, makeApi, playerId } from "./helpers";

// Lot JCG9 : les étoiles du **vrai** 1-1, de bout en bout. Les parties sont celles que le solveur a prouvées (`campagne-etoiles-preuves.json`) : le serveur les rejoue sur le niveau figé de la
// campagne et garde les étoiles de chaque joueur. Un fantôme Bronze (plus lent, sans étoile) ne retire rien. SQLite et libSQL.

const alice = playerId(1);
const bob = playerId(2);
const de = (id: string) => ({ headers: { "X-Player-Id": id } });
const fichier = preuves as Record<string, { toutes: string; seules: string[] }>;
const envoyer = (t: Awaited<ReturnType<typeof makeApi>>, id: string, code: string) => t.call("POST", "/api/jump/campagne/submit", { niveau: "1-1", replay: code, name: `J${id.slice(-2)}` }, de(id));

describe(`les étoiles du vrai 1-1 (${TEST_DB})`, () => {
  it("la partie aux trois étoiles les donne toutes, et un fantôme recopié ne retire rien", async () => {
    const t = await makeApi({ seed: false });
    const r = await envoyer(t, alice, fichier["1-1"]!.toutes);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ accepted: true, etoiles: 7, acquises: 7, nouvelles: 7 });
    const ouvert = await ouvrirNiveauCampagne({ monde: 0, niveau: 0 });
    if (typeof ouvert === "string") throw new Error(ouvert);
    // Le Bronze est un vrai fantôme de la campagne : plus lent que la partie aux étoiles, sans étoile.
    const bronze = encodeReplay(ouvert.fantomes[3]!.replay);
    const l = await envoyer(t, alice, bronze);
    // Un fantôme recopié tel quel est refusé comme copie (409) et ne change rien ; une partie plus lente qui ne copie personne garde et ajoute : cas du niveau factice (`jumpCampagneEtoiles.test.ts`).
    expect([l.status, l.body.error]).toEqual([409, "campaign_ghost_copy"]);
    const moi = (await t.call("GET", "/api/jump/campagne/me", undefined, de(alice))).body.niveaux as { niveau: string; etoiles: number }[];
    expect(moi).toEqual([expect.objectContaining({ niveau: "1-1", etoiles: 7 })]);
  });
});
