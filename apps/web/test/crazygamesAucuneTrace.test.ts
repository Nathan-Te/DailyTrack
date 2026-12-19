import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CLES_MOT_CIRCUIT, TRACES } from "../crazygames/neutraliser";
// @ts-expect-error — script Node sans types
import { ZIP_MAX_OCTETS, lireZip } from "../../../scripts/crazygames.mjs";

// Lot TCG7 (plateforme et Track) — **le zip de Daily Track ne porte aucune trace de Du Jour** : ni son nom, ni son adresse, ni sa communauté, ni ses mentions légales ou son portail, dans aucun fichier.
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
    const r = spawnSync("node", ["scripts/crazygames.mjs", "track", "--api", API, "--sortie", dossier], { cwd: RACINE, encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    zip = join(dossier, "daily-track.zip");
  }
  const brut = readFileSync(zip);
  octets = brut.length;
  fichiers = await lireZip(brut);
}, 120_000);
afterAll(() => {
  if (dossier) rmSync(dossier, { recursive: true, force: true });
});

const TEXTE = /\.(html|js|css|json|svg|webmanifest|txt|map)$/;

describe("le zip de Daily Track (lot TCG7)", () => {
  it("tient dans la limite de CrazyGames, avec une page à la racine et des chemins relatifs", () => {
    expect(octets).toBeLessThan(ZIP_MAX_OCTETS);
    expect(fichiers.has("index.html")).toBe(true);
    for (const nom of fichiers.keys()) {
      expect(nom, nom).not.toMatch(/^\/|\.\.|\\/);
    }
    const html = fichiers.get("index.html")!.toString("utf8");
    expect(html).not.toMatch(/(?:src|href)="\/(?!\/)/); // aucun chemin absolu : le jeu est servi depuis un dossier de CrazyGames
  });

  it("porte tout ce dont il a besoin : le circuit du jeu, la voiture, les polices, aucun fichier d'outil ni de démonstration", () => {
    expect([...fichiers.keys()].filter((n) => n.endsWith(".js")).length).toBeGreaterThan(0);
    expect([...fichiers.keys()].some((n) => /\.woff2$/.test(n))).toBe(true);
    for (const n of fichiers.keys()) expect(n, n).not.toMatch(/^(admin|outils|demo|vitrine|galerie)\/|verify\.html|manifest|apple-touch|jours-track/);
    for (const n of fichiers.keys()) expect(n, n).toBe(n.toLowerCase()); // des noms de fichiers en minuscules (l'exigence de CrazyGames)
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

  it("porte la musique de Track seule, créditée « Daily Track », en chemin relatif, sans le nom du site dans les crédits ni dans les fichiers audio (lot CG1)", () => {
    const liste = JSON.parse(fichiers.get("musique/liste.json")!.toString("utf8")) as { pistes: { fichier: string; jeux: string[]; scenes: string[]; credit: string }[] };
    expect(liste.pistes.length).toBeGreaterThanOrEqual(6); // l'accueil et les cinq thèmes
    expect(liste.pistes.every((p) => p.jeux.length === 1 && p.jeux[0] === "track")).toBe(true);
    expect(liste.pistes.flatMap((p) => p.scenes)).toContain("menu");
    expect(liste.pistes.every((p) => p.credit.includes("Daily Track"))).toBe(true);
    for (const p of liste.pistes) expect(fichiers.has(`musique/${p.fichier}`), p.fichier).toBe(true);
    expect([...fichiers.keys()].filter((n) => n.startsWith("musique/") && n !== "musique/liste.json" && !liste.pistes.some((p) => n === `musique/${p.fichier}`))).toEqual([]); // aucun morceau d'un autre jeu
    // Dans un fichier audio, on lit les **chaînes de texte** (8 caractères imprimables de suite : les étiquettes du fichier), pas les octets compressés, où un nom de trois lettres se trouve par hasard.
    for (const [nom, contenu] of fichiers) if (nom.endsWith(".m4a")) expect(TRACES.test((contenu.toString("latin1").match(/[\x20-\x7e]{8,}/g) ?? []).join("\n")), nom).toBe(false);
    const code = [...fichiers].filter(([n]) => n.endsWith(".js")).map(([, c]) => c.toString("utf8")).join("\n");
    expect(code).not.toContain('"/musique/"'); // le lecteur lit `./musique/`
    expect(code).toContain("./musique/");
  });

  it("s'appelle Daily Track et ne parle qu'au serveur de CrazyGames", () => {
    const html = fichiers.get("index.html")!.toString("utf8");
    expect(html).toMatch(/<title[^>]*>Daily Track<\/title>/);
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

  // Lot TCG7 — le nom affiché dans le jeu est « Daily Track », dans les deux langues, partout où le jeu se nomme. « Track » est aussi le mot qui désigne un circuit : les clés de `CLES_MOT_CIRCUIT` le gardent.
  it("s'écrit « Daily Track » partout où le jeu se nomme, en français et en anglais, jamais « Track » seul (hors le mot « circuit »)", () => {
    const js = [...fichiers].filter(([n]) => n.endsWith(".js")).map(([, c]) => c.toString("utf8")).join("\n");
    expect(js).toMatch(/"jeu\.track\.titre":\s*[`"']DAILY TRACK[`"']/);
    expect(js).toMatch(/"jeu\.track\.nom":\s*[`"']Daily Track[`"']/);
    const MOT_SEUL = /(?<!DAILY )\bTRACK\b|(?<!Daily )\bTrack\b/;
    // « Orange Track » est le nom d'une couleur de livrée (la clé `couleur.orange` le garde aussi) : le mot désigne le circuit, pas le jeu.
    const NOMS_DE_COULEUR = new Set(["Orange Track"]);
    // Lot TT1 : `[^\\\n]` et non `.` après le guillemet refusé : les deux branches acceptaient une barre oblique inverse, et une apostrophe sans pareille dans une
    // longue ligne (« jusqu'à » d'un message du générateur) faisait revenir l'expression en arrière à n'en plus finir (13 s au lieu de 30 ms, au-delà du délai en CI).
    // Même sens : un caractère échappé, ou tout autre caractère que le guillemet ouvrant.
    const ENTREE = /"([\w.]+)":\s*([`"'])((?:\\.|(?!\2)[^\\\n])*)\2/g;
    const fautes: string[] = [];
    for (const [, cle, , valeur] of js.matchAll(ENTREE)) if (MOT_SEUL.test(valeur!) && !CLES_MOT_CIRCUIT.has(cle!)) fautes.push(`${cle} : ${valeur}`);
    for (const [, , valeur] of js.replace(ENTREE, "").matchAll(/([`"'])((?:\\.|(?!\1)[^\\\n])*)\1/g)) if (MOT_SEUL.test(valeur!) && valeur!.length < 200 && !/[{};=]/.test(valeur!) && !NOMS_DE_COULEUR.has(valeur!)) fautes.push(`(en dur) ${valeur}`);
    expect(fautes).toEqual([]);
    const html = fichiers.get("index.html")!.toString("utf8");
    expect(html).toMatch(/<title[^>]*>Daily Track<\/title>/);
    expect(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>/g, " ")).not.toMatch(MOT_SEUL);
  });

  it("n'utilise jamais la touche Échap : ni dans les aides affichées, ni dans un écouteur du jeu qui ne passe pas par le filtre du build", () => {
    const js = [...fichiers].filter(([n]) => n.endsWith(".js")).map(([, c]) => c.toString("utf8")).join("\n");
    expect(js).toContain("stopImmediatePropagation"); // le filtre d'Échap du build est là
    expect(js).not.toContain('"aide.touche.echap"]'); // la ligne d'aide d'Échap est retirée de « Comment jouer »
  });
});
