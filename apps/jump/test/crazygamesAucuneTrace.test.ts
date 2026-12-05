import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TRACES } from "../crazygames/neutraliser";
// @ts-expect-error — script Node sans types
import { ZIP_MAX_OCTETS, lireZip } from "../../../scripts/crazygames.mjs";

// Lot CG0 (plateforme) — **le zip de Daily Jump ne porte aucune trace de Du Jour** : ni son nom, ni son adresse, ni sa communauté, ni ses mentions légales ou son portail, dans aucun fichier.
// Le test lit le zip **lui-même** (celui que la CI garde en pièce jointe : `CRAZYGAMES_ZIP=<chemin>` ; sans cette variable, il le construit dans un dossier temporaire, en une ou deux secondes).
// Règles : docs/regles/racine/crazygames.md.
const RACINE = join(__dirname, "../../..");
/** L'adresse du serveur du jeu que le zip porte : `CRAZYGAMES_API` quand la CI donne le zip, sinon celle de la construction du test. */
const API = process.env.CRAZYGAMES_API ?? "https://api.exemple.invalid";
let dossier = "";
let fichiers: Map<string, Buffer>;
let octets = 0;

beforeAll(async () => {
  let zip = process.env.CRAZYGAMES_ZIP;
  if (!zip) {
    dossier = mkdtempSync(join(tmpdir(), "cg-zip-"));
    const r = spawnSync("node", ["scripts/crazygames.mjs", "jump", "--api", API, "--sortie", dossier], { cwd: RACINE, encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    zip = join(dossier, "daily-jump.zip");
  }
  const brut = readFileSync(zip);
  octets = brut.length;
  fichiers = await lireZip(brut);
}, 120_000);
afterAll(() => {
  if (dossier) rmSync(dossier, { recursive: true, force: true });
});

const TEXTE = /\.(html|js|css|json|svg|webmanifest|txt|map)$/;

describe("le zip de Daily Jump (lot CG0)", () => {
  it("tient dans la limite de CrazyGames, avec une page à la racine et des chemins relatifs", () => {
    expect(octets).toBeLessThan(ZIP_MAX_OCTETS);
    expect(fichiers.has("index.html")).toBe(true);
    for (const nom of fichiers.keys()) {
      expect(nom, nom).not.toMatch(/^\/|\.\.|\\/);
    }
    const html = fichiers.get("index.html")!.toString("utf8");
    expect(html).not.toMatch(/(?:src|href)="\/(?!\/)/); // aucun chemin absolu : le jeu est servi depuis un dossier de CrazyGames
  });

  it("porte tout ce dont il a besoin : niveaux figés sans preuve, polices, aucun fichier d'outil", () => {
    const niveaux = [...fichiers.keys()].filter((n) => /^levels\/\d{4}-\d{2}-\d{2}\.json$/.test(n));
    expect(niveaux.length).toBeGreaterThan(0);
    for (const n of niveaux) expect(JSON.parse(fichiers.get(n)!.toString("utf8")), n).not.toHaveProperty("preuve");
    for (const n of fichiers.keys()) expect(n, n).not.toMatch(/^(admin|outils|demo)\/|verify\.html|manifest|apple-touch/);
  });

  it("n'écrit nulle part le nom, l'adresse, la communauté ou les mentions de Du Jour", () => {
    const trouvees: string[] = [];
    for (const [nom, contenu] of fichiers) {
      if (TRACES.test(nom)) trouvees.push(`${nom} (nom de fichier)`);
      if (!TEXTE.test(nom)) continue;
      const texte = contenu.toString("utf8");
      for (const ligne of texte.split(/(?<=[;{}>\n])/)) {
        if (TRACES.test(ligne)) {
          trouvees.push(`${nom} : …${ligne.trim().slice(0, 90)}…`);
          break;
        }
      }
    }
    expect(trouvees).toEqual([]);
  });

  it("porte la musique de Jump seule, en chemin relatif, sans le nom du site dans les crédits ni dans les fichiers audio (lot CG1)", () => {
    const liste = JSON.parse(fichiers.get("musique/liste.json")!.toString("utf8")) as { pistes: { fichier: string; jeux: string[]; scenes: string[]; credit: string }[] };
    expect(liste.pistes.length).toBeGreaterThanOrEqual(6); // l'accueil et les cinq thèmes
    expect(liste.pistes.every((p) => p.jeux.length === 1 && p.jeux[0] === "jump")).toBe(true);
    expect(liste.pistes.flatMap((p) => p.scenes)).toContain("menu");
    for (const p of liste.pistes) expect(fichiers.has(`musique/${p.fichier}`), p.fichier).toBe(true);
    expect([...fichiers.keys()].filter((n) => n.startsWith("musique/") && n !== "musique/liste.json" && !liste.pistes.some((p) => n === `musique/${p.fichier}`))).toEqual([]); // aucun morceau d'un autre jeu
    for (const [nom, contenu] of fichiers) if (nom.endsWith(".m4a")) expect(TRACES.test(contenu.toString("latin1")), nom).toBe(false);
    const code = [...fichiers].filter(([n]) => n.endsWith(".js")).map(([, c]) => c.toString("utf8")).join("\n");
    expect(code).not.toContain('"/musique/"'); // le lecteur lit `./musique/`
    expect(code).toContain("./musique/");
  });

  it("s'appelle Daily Jump et ne parle qu'au serveur de CrazyGames", () => {
    const html = fichiers.get("index.html")!.toString("utf8");
    expect(html).toMatch(/<title[^>]*>Daily Jump<\/title>/);
    expect(html).toMatch(/<html lang="en"/);
    const js = [...fichiers].filter(([n]) => n.endsWith(".js")).map(([, c]) => c.toString("utf8")).join("\n");
    expect(js).toContain(API); // l'adresse du serveur du jeu vient de la construction
    expect(js).toContain("sdk.crazygames.com");
    const adresses = new Set([...js.matchAll(/https?:\/\/[a-z0-9.-]+/gi)].map((m) => m[0].toLowerCase().replace(/^https?:\/\//, "")));
    // Les adresses de la liste sont des références dans les commentaires et les espaces de noms des bibliothèques (Three.js) : aucune n'est appelée ; le jeu n'appelle que son serveur et le SDK.
    const serveur = new URL(API).host;
    const permises = (h: string) => h === serveur || /(^|\.)(w3\.org|exemple\.invalid|crazygames\.com|threejs\.org|github\.com|mozilla\.org|reactjs\.org|developer\.mozilla\.org|www\.khronos\.org|jcgt\.org|fonts\.gstatic\.com|localhost)$/.test(h) || h === "localhost";
    expect([...adresses].filter((h) => !permises(h))).toEqual([]);
  });
});
