import { readdirSync, readFileSync } from "node:fs";
import { chargerRegistre, placeId } from "@cdj/jump-sim/src/campagne";
import { describe, expect, it } from "vitest";
import { ensureSchemaOn } from "../src/db";
import { lireMarqueurs, purgerTempsDeCampagneJumpChanges } from "../src/recetteSeed";
import { openTestDb, playerId } from "./helpers";

// Lot U8b — la recette efface les temps et les étoiles des niveaux de la campagne de Jump qui ont changé ; la production ne lance jamais ce code.
const temps = async (db: Awaited<ReturnType<typeof openTestDb>>) => (await db.all<{ niveau: string }>("SELECT niveau FROM jump_campaign_runs ORDER BY niveau")).map((l) => l.niveau);

describe("recette:seed : campagne de Jump", () => {
  it("au premier passage tout est effacé, puis seuls les niveaux changés le sont", async () => {
    const db = await openTestDb();
    await ensureSchemaOn(db);
    const ecrire = (niveau: string) => db.run("INSERT INTO jump_campaign_runs (niveau, player_id, ticks, deaths, submitted_at, stars) VALUES (?, ?, 100, 0, 0, 7)", [niveau, playerId(1)]);
    await ecrire("1-1");
    await ecrire("2-3");
    const niveaux = (await chargerRegistre()).mondes.reduce((n, m) => n + m.niveaux.length, 0);

    expect(await purgerTempsDeCampagneJumpChanges(db, await lireMarqueurs(db))).toBe(niveaux);
    expect(await temps(db)).toEqual([]);

    await ecrire("1-1");
    await ecrire("2-3");
    expect(await purgerTempsDeCampagneJumpChanges(db, await lireMarqueurs(db))).toBe(0);
    expect(await temps(db)).toEqual(["1-1", "2-3"]);

    // Le niveau 2-3 « change » : son marqueur ne vaut plus son empreinte.
    await db.run("UPDATE meta SET value = '0|ancienne' WHERE key = ?", [`recette_seed:campagne-jump:${placeId({ monde: 1, niveau: 2 })}`]);
    expect(await purgerTempsDeCampagneJumpChanges(db, await lireMarqueurs(db))).toBe(1);
    expect(await temps(db)).toEqual(["1-1"]);
  });

  it("seul `recette:seed` l'appelle, après la garde « recette » : jamais le serveur, donc jamais la production", () => {
    const src = new URL("../src/", import.meta.url);
    const appelants = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".ts") && f !== "recetteSeed.ts")
      .filter((f) => readFileSync(new URL(f, src), "utf8").includes("recetteSeed\""));
    expect(appelants).toEqual([]);
    const script = readFileSync(new URL("../scripts/recette-seed.ts", import.meta.url), "utf8");
    expect(script.indexOf("recetteSeedTarget(process.env)")).toBeGreaterThan(-1);
    expect(script.indexOf("purgerTempsDeCampagneJumpChanges(db")).toBeGreaterThan(script.indexOf("recetteSeedTarget(process.env)"));
  });
});
