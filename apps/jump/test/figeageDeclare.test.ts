import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseDay } from "@cdj/core";
import { JUMP_SIM_VERSION, calendrierDuCodePartout, dailyLevel, declareFrozenGenerators, forgetDailyLevels } from "@cdj/jump-sim";
import { describe, expect, it } from "vitest";
import { freezeLevel, frozenJson } from "../src/frozen";

// Lot 33 (incident du 06/11/2026) : **l'outil de figeage (`freeze:days`) écrit le niveau que la production sert**. Lancé dans Node, il ne déclarait pas à la simulation les niveaux déjà figés d'un
// ancien générateur (la construction du jeu le fait, pas l'outil) : le thème et la variété des jours qui suivent étaient calculés sans eux, et les fichiers du 03 au 06/11/2026 n'étaient pas les niveaux
// servis. Ce test lance l'outil pour de vrai (comme « Mettre en production ») sur les fichiers d'avant le 03/11 et exige l'empreinte du fichier committé, que le serveur d'avant servait.
// Lot JC1 : depuis la bascule vers g27, le code courant ne génère plus un jour de g26 (`GenerateurDuJourError`, en production ces jours viennent de leurs fichiers figés), donc le fichier du
// 03/11/2026 ne se récrit plus à l'identique : l'outil est lancé avec « le générateur du code partout » (`--inject` du calendrier des tests, jamais dans l'outil lui-même) et son fichier est comparé
// au niveau que le même code rend ici, **avec les mêmes jours figés déclarés** — c'est toujours la déclaration que le test garde (sans elle le thème et la variété du jour changent).

const DEPOT = join(import.meta.dirname, "../../..");
const NIVEAUX = join(import.meta.dirname, "../public/levels");

describe("freeze:days déclare les niveaux déjà figés avant de générer", () => {
  it("le fichier qu'il écrit pour le 03/11/2026 est le niveau que le code rend avec les jours figés d'avant déclarés", () => {
    const dossier = mkdtempSync(join(tmpdir(), "figeage-"));
    try {
      const generateurs: Record<string, number> = {};
      for (const f of readdirSync(NIVEAUX)) {
        if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(f) || f.slice(0, 10) > "2026-11-02") continue;
        copyFileSync(join(NIVEAUX, f), join(dossier, f));
        generateurs[f.slice(0, 10)] = (JSON.parse(readFileSync(join(NIVEAUX, f), "utf8")) as { generatorVersion: number }).generatorVersion;
      }
      const sortie = join(dossier, "outil.mjs");
      execFileSync(join(DEPOT, "node_modules/.bin/esbuild"), ["tools/freeze-days.ts", "--bundle", "--platform=node", "--format=esm", "--target=node22", `--inject:${join(import.meta.dirname, "calendrier.ts")}`, `--outfile=${sortie}`, "--log-level=warning"], { cwd: join(DEPOT, "apps/jump") });
      execFileSync(process.execPath, [sortie, "2026-11-03", `--dir=${dossier}`], { cwd: join(DEPOT, "apps/jump"), stdio: "pipe" });
      const ecrit = JSON.parse(readFileSync(join(dossier, "2026-11-03.json"), "utf8")) as { hash: string; id: string; medailles: unknown; auteur: number };
      declareFrozenGenerators(generateurs);
      forgetDailyLevels();
      calendrierDuCodePartout();
      const attendu = JSON.parse(frozenJson(freezeLevel(dailyLevel(parseDay("2026-11-03")!, null, JUMP_SIM_VERSION)))) as typeof ecrit;
      expect(ecrit.hash).toBe(attendu.hash);
      expect(ecrit.id).toBe(attendu.id);
      expect(ecrit.medailles).toEqual(attendu.medailles);
      expect(ecrit.auteur).toBe(attendu.auteur);
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  }, 120_000);
});
