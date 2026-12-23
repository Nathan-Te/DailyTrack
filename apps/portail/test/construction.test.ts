import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error — module JavaScript du dépôt (scripts/), sans déclarations
import { VITRINE, portailEnv } from "../../../scripts/site.mjs";

// Lot I1 : le portail construit pour de vrai (vite build, comme scripts/site.mjs), en production (sans vitrine) et en recette (avec).
//   - budget (seed-phase-3.md § 2, sur le modèle de measure:platform) : premier chargement ≤ 30 ko compressés (gzip) hors polices, polices
//     déclarées par la page ≤ 150 ko, seules Archivo Black et Archivo 400 préchargées ;
//   - la vitrine `/ui/` n'est jamais construite pour la production.
// Les chiffres sont écrits dans la sortie du test (et recopiés dans le README du lot).
const ROOT = join(__dirname, "../../..");
let tmp = "";
const sorties: Record<"production" | "recette", string> = { production: "", recette: "" };

function construire(production: boolean, out: string): void {
  execFileSync("npx", ["vite", "build", "-c", "apps/portail/vite.config.ts", "--logLevel", "error", "--outDir", out, "--emptyOutDir"], { cwd: ROOT, env: portailEnv({ production }), stdio: "pipe" });
}

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "portail-"));
  sorties.production = join(tmp, "production");
  sorties.recette = join(tmp, "recette");
  construire(true, sorties.production);
  construire(false, sorties.recette);
}, 120_000);
afterAll(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

/** Ce que charge la page `index.html` (hors polices) : la page, ses scripts (et leurs imports statiques) et ses feuilles. */
function premierChargement(dir: string): { fichiers: string[]; octets: number; polices: string[] } {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const vus = new Set<string>();
  const file = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\srel="(?:stylesheet|modulepreload)"[^>]*\shref)="\.\/([^"]+)"/g)].map((m) => m[1]!);
  while (file.length) {
    const f = file.shift()!;
    if (vus.has(f)) continue;
    vus.add(f);
    if (f.endsWith(".js")) for (const m of readFileSync(join(dir, f), "utf8").matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) file.push(join(dirname(f), m[1]!));
  }
  const polices = new Set<string>();
  for (const f of vus) if (f.endsWith(".css")) for (const m of readFileSync(join(dir, f), "utf8").matchAll(/url\(["']?\.?\/?([^)"']+\.woff2)["']?\)/g)) polices.add(join(dirname(f), m[1]!));
  const fichiers = ["index.html", ...vus];
  const octets = fichiers.reduce((s, f) => s + gzipSync(readFileSync(join(dir, f)), { level: 9 }).length, 0);
  return { fichiers, octets, polices: [...polices] };
}

describe("construction du portail", () => {
  it("premier chargement : un script, une feuille de style et les polices de l'accueil (les plafonds : job « Budgets »)", () => {
    const p = premierChargement(sorties.production);
    const polices = p.polices.reduce((s, f) => s + readFileSync(join(sorties.production, f)).length, 0);
    console.log(`portail : ${(p.octets / 1024).toFixed(1)} ko compressés (gzip) — ${p.fichiers.join(", ")} ; polices : ${(polices / 1024).toFixed(1)} ko (${p.polices.length} fichiers)`);
    expect(p.fichiers.some((f) => f.endsWith(".js")) && p.fichiers.some((f) => f.endsWith(".css"))).toBe(true);
    expect(p.polices.length).toBeGreaterThan(3);
  });

  it("seules Archivo Black et Archivo 400 sont préchargées", () => {
    const html = readFileSync(join(sorties.production, "index.html"), "utf8");
    const pre = [...html.matchAll(/<link rel="preload" as="font" type="font\/woff2" crossorigin href="\.\/assets\/([a-z-]+-latin-\d+-normal)-[\w-]+\.woff2"/g)].map((m) => m[1]);
    expect(pre).toEqual(["archivo-black-latin-400-normal", "archivo-latin-400-normal"]);
    for (const m of html.matchAll(/href="\.\/(assets\/[^"]+\.woff2)"/g)) expect(existsSync(join(sorties.production, m[1]!)), m[1]).toBe(true);
  });

  it("textes du HTML pré-remplis en français depuis les catalogues ; aucune ressource extérieure", () => {
    const html = readFileSync(join(sorties.production, "index.html"), "utf8");
    expect(html).toContain("<title data-t=\"portail.titre\">Du Jour</title>");
    expect(html).toContain('content="Du Jour : un jeu par jour, le même pour tous. Track et Jump."');
    expect(html).toContain('href="mentions-legales/" data-t="portail.mentions">Mentions légales et confidentialité</a>');
    expect(html).toContain('name="theme-color" content="#FBF3E4"');
    expect(html).not.toMatch(/data-jeton-|data-precharge-polices|data-icone-du-jour/);
    expect(html).not.toMatch(/(?:src|href)="https?:/);
  });

  it.each(["mentions-legales", "legal"])("la page des mentions (%s/ ; lot I6 : aussi en anglais) passe aux jetons du socle sans autre script que celui de l'ambiance (lot U7), ni ressource extérieure (une feuille et des polices du site)", (dossier) => {
    const html = readFileSync(join(sorties.production, `${dossier}/index.html`), "utf8");
    // Lot U7 : un seul script, celui de l'ambiance (un fichier du site, rien en ligne).
    expect([...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => [m[0].match(/src="([^"]+)"/)?.[1]?.replace(/-[\w-]{8}\.js$/, ".js"), m[1]])).toEqual([["../assets/ambiance.js", ""]]);
    expect(html).not.toMatch(/<(?:link|img|iframe)\b[^>]*\b(?:href|src)="https?:/i);
    expect(html).toContain('name="theme-color" content="#FBF3E4"');
    const feuilles = [...html.matchAll(/<link rel="stylesheet"[^>]*href="\.\.\/(assets\/[^"]+\.css)"/g)].map((m) => m[1]!);
    expect(feuilles).toHaveLength(1);
    const css = readFileSync(join(sorties.production, feuilles[0]!), "utf8");
    expect(css).toContain("--dj-creme:");
    for (const m of css.matchAll(/url\(["']?([^)"']+)["']?\)/g)) expect(m[1], m[1]).toMatch(/^(\.\/|\.\.\/|data:)/);
  });

  it("lot U7 : chaque page des joueurs charge le script de l'ambiance dans <head>, avant son contenu (aucun éclair), sans script en ligne ; l'administration ne l'a pas", () => {
    const pages = ["index.html", "classement/index.html", "amis/index.html", "profil/index.html", "messages/index.html", "nouveautes/index.html", "groupe/index.html", "mentions-legales/index.html", "legal/index.html", "404.html"];
    for (const page of pages) {
      const html = readFileSync(join(sorties.production, page), "utf8");
      const tete = html.slice(0, html.indexOf("</head>"));
      expect(tete, page).toMatch(/<script src="(?:\.\/|\.\.\/|\/)assets\/ambiance-[\w-]{8}\.js"><\/script>/);
      expect(html.match(/<script(?![^>]*\bsrc=)/g), page).toBeNull();
    }
    expect(readFileSync(join(sorties.production, "admin/index.html"), "utf8")).not.toContain("ambiance");
  });

  it("la vitrine /ui/ : construite pour la recette et les aperçus, jamais pour la production", () => {
    expect(VITRINE).toBe("ui");
    expect(existsSync(join(sorties.recette, "ui/index.html"))).toBe(true);
    expect(existsSync(join(sorties.production, "ui"))).toBe(false);
    expect(readFileSync(join(sorties.recette, "ui/index.html"), "utf8")).toContain('<meta name="robots" content="noindex" />');
    // Aucun fichier de la production ne parle de la vitrine (son script n'est pas construit).
    const js = readdirSync(join(sorties.production, "assets")).filter((f) => f.endsWith(".js"));
    expect(js.length).toBeGreaterThan(0);
    for (const f of js) expect(readFileSync(join(sorties.production, "assets", f), "utf8"), f).not.toContain("vitrine");
  });

  it("lot I2 : le lien de démonstration (/?demo=joueur) n'existe pas dans la construction de production ; le profil commun /profil/ y est", () => {
    const fichiers = (dir: string) => readdirSync(join(dir, "assets")).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(dir, "assets", f), "utf8"));
    const prod = fichiers(sorties.production).join("\n");
    for (const trace of ["de30de30de30de30de30de30de30de30", "demo", "Joueur de démonstration", "Demo player"]) expect(prod, trace).not.toContain(trace);
    // La recette et les aperçus l'ont (un module chargé à la demande, seulement avec ?demo=joueur).
    const recette = fichiers(sorties.recette).join("\n");
    expect(recette).toContain("de30de30de30de30de30de30de30de30");
    expect(recette).toMatch(/\bdemo\b/);
    for (const sortie of [sorties.production, sorties.recette]) {
      const html = readFileSync(join(sortie, "profil/index.html"), "utf8");
      expect(html).toContain('<title data-t="profil.titre">Ton profil</title>');
      expect(html).not.toMatch(/(?:src|href)="https?:/);
    }
  });

  it("lot I3 : la page du classement du jour /classement/ est dans la production comme dans la recette, sans ressource extérieure ni trace du joueur de démonstration", () => {
    for (const sortie of [sorties.production, sorties.recette]) {
      const html = readFileSync(join(sortie, "classement/index.html"), "utf8");
      expect(html).toContain('<title data-t="classement.titre">Classement du jour</title>');
      expect(html).not.toMatch(/(?:src|href)="https?:/);
    }
    // Le bouton de partage et la ligne partagée (leurs émojis) sont dans la page d'accueil de la production.
    const accueil = readdirSync(join(sorties.production, "assets")).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(sorties.production, "assets", f), "utf8")).join("\n");
    expect(accueil).toContain("🥇");
  });

  it("lot N2 : la page des nouveautés /nouveautes/ est dans la production comme dans la recette (balises de partage, aucune ressource extérieure) ; l'accueil connaît le bandeau du message en direct", () => {
    for (const sortie of [sorties.production, sorties.recette]) {
      const html = readFileSync(join(sortie, "nouveautes/index.html"), "utf8");
      expect(html).toContain('<title data-t="nouveautes.titre">Nouveautés</title>');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('content="Nouveautés — Du Jour"');
      expect(html).toContain('name="twitter:card"');
      expect(html).not.toMatch(/(?:src|href)="https?:/);
      expect(html).toContain("__ORIGINE_DU_SITE__/nouveautes/"); // l'origine est posée à l'assemblage du site (scripts/site.mjs), pas à la construction : le jeton y est encore
    }
  });

  it("lot F2 : la page « Mes amis » /amis/ est dans la production comme dans la recette (balises de partage, noindex, aucune ressource extérieure) ; le code des amis est à la demande, hors du premier chargement", () => {
    for (const sortie of [sorties.production, sorties.recette]) {
      const html = readFileSync(join(sortie, "amis/index.html"), "utf8");
      expect(html).toContain('<title data-t="amisPage.titre">Amis et groupes</title>');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('content="Rejoins-moi sur Du Jour"');
      expect(html).toContain('name="robots" content="noindex"');
      expect(html).not.toMatch(/(?:src|href)="https?:/);
      expect(html).toContain("__ORIGINE_DU_SITE__/amis/");
    }
    // Le premier chargement de l'accueil ne contient ni les composants des amis (sélecteur, feuille, liste, invitation) ni leur feuille de style.
    const p = premierChargement(sorties.production);
    expect(p.fichiers.filter((f) => /(^|\/)(amis|amisPortail|catalogue\.amis)[-.]/.test(f))).toEqual([]);
  });

  it("lot C1, partie C : la page d'un groupe /groupe/ est servie à n'importe quel nom (réécriture de Hosting) : ses ressources sont en chemins absolus, noindex, balises de partage ; son code est hors du premier chargement de l'accueil", () => {
    for (const sortie of [sorties.production, sorties.recette]) {
      const html = readFileSync(join(sortie, "groupe/index.html"), "utf8");
      expect(html).toContain('name="robots" content="noindex"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain("__ORIGINE_DU_SITE__/groupe/");
      expect(html).not.toMatch(/(?:src|href)="https?:/);
      expect(html).not.toMatch(/(?:src|href)="\.{1,2}\/assets\//); // jamais relatifs à la page : /groupe/<nom> n'a pas de profondeur fixe
      expect(html).toMatch(/src="\/assets\/groupe-[^"]+\.js"/);
    }
    const p = premierChargement(sorties.production);
    expect(p.fichiers.filter((f) => /(^|\/)(groupe|groupes|groupeProfil|classementGroupes|adminGroupes|catalogue\.amis)[-.]/.test(f))).toEqual([]);
  });

  it("deploy-site.yml : --production pour la cible production, jamais pour la recette ni un aperçu", () => {
    const yml = readFileSync(join(ROOT, ".github/workflows/deploy-site.yml"), "utf8");
    expect(yml).toContain(`node scripts/site.mjs site --sortie site \${{ inputs.cible == 'production' && '--production' || '' }} --origine "\${{ steps.origine.outputs.origine }}"`);
    expect(yml.match(/node scripts\/site\.mjs site\b/g)).toHaveLength(1);
    expect(portailEnv({ production: true }, {}).PORTAIL_VITRINE).toBe("0");
    expect(portailEnv({ production: false }, {}).PORTAIL_VITRINE).toBe("1");
    expect(readFileSync(join(ROOT, "apps/portail/vite.config.ts"), "utf8")).toContain('process.env.PORTAIL_VITRINE !== "0"');
  });
});
