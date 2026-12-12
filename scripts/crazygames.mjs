#!/usr/bin/env node
// Lot CG0 (plateforme) — le build CrazyGames d'un jeu : `npm run crazygames -- jump [--api <adresse du serveur>] [--sortie crazygames]`.
// Construit le jeu avec sa configuration CrazyGames (`apps/<jeu>/vite.crazygames.config.ts` : une page, chemins relatifs, aucune trace de Du Jour), puis range le résultat dans un zip
// (`crazygames/daily-jump.zip`, à téléverser dans l'outil de test du portail de CrazyGames). L'adresse du serveur du jeu (`daily-games-api…`) vient de `--api` ou de `CRAZYGAMES_API_URL`.
// Règles : docs/regles/racine/crazygames.md. Le zip ne doit pas dépasser 20 Mo (limite de CrazyGames).
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Les jeux qui ont un build CrazyGames : dossier, nom du zip. Un jeu de plus : sa configuration `vite.crazygames.config.ts` et une ligne ici. */
export const JEUX = { jump: { dossier: "apps/jump", zip: "daily-jump.zip" }, track: { dossier: "apps/web", zip: "daily-track.zip" } };
/** La limite de CrazyGames pour un jeu téléversé. */
export const ZIP_MAX_OCTETS = 20 * 1024 * 1024;

const TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(octets) {
  let c = 0xffffffff;
  for (const b of octets) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Les fichiers d'un dossier, en chemins relatifs à `/`, triés (le zip est le même octet pour octet à contenu égal). */
export function fichiersDe(dossier) {
  const out = [];
  const lire = (d) => {
    for (const nom of readdirSync(d).sort()) {
      const p = join(d, nom);
      if (statSync(p).isDirectory()) lire(p);
      else out.push(relative(dossier, p).split("\\").join("/"));
    }
  };
  lire(dossier);
  return out;
}

/** Un zip (format ZIP classique, méthode « deflate », date fixe) de `{ nom → octets }`. Comme un zip fait par `zip -r` : **une entrée par dossier** (`assets/`, `levels/`…, avant leurs fichiers) et des droits Unix (644 / 755) ;
 *  le téléversement du portail CrazyGames range chaque fichier d'après son chemin, et un zip sans entrée de dossier (sans « Unix » ni droits) est le cas le moins courant : on ne s'y fie pas. */
export function creerZip(entrees) {
  const locaux = [];
  const centraux = [];
  let decalage = 0;
  const DATE = (30 << 9) | (1 << 5) | 1; // 1980-01-01 : un zip reproductible
  const dossiers = new Set();
  for (const [nom] of entrees) {
    const morceaux = nom.split("/").slice(0, -1);
    for (let i = 1; i <= morceaux.length; i++) dossiers.add(`${morceaux.slice(0, i).join("/")}/`);
  }
  const toutes = [...[...dossiers].sort().map((d) => [d, Buffer.alloc(0), true]), ...entrees.map(([n, o]) => [n, o, false])];
  for (const [nom, octets, estDossier] of toutes) {
    const brut = Buffer.from(octets);
    const comp = estDossier ? brut : deflateRawSync(brut, { level: 9 });
    const nomB = Buffer.from(nom, "utf8");
    const drapeaux = nomB.length === nom.length ? 0 : 0x0800; // UTF-8 seulement si le nom n'est pas ASCII
    const methode = estDossier ? 0 : 8;
    const crc = crc32(brut);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(estDossier ? 10 : 20, 4);
    local.writeUInt16LE(drapeaux, 6);
    local.writeUInt16LE(methode, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(brut.length, 22);
    local.writeUInt16LE(nomB.length, 26);
    local.writeUInt16LE(0, 28);
    locaux.push(local, nomB, comp);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4); // créé sous Unix (droits lisibles)
    central.writeUInt16LE(estDossier ? 10 : 20, 6);
    central.writeUInt16LE(drapeaux, 8);
    central.writeUInt16LE(methode, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(brut.length, 24);
    central.writeUInt16LE(nomB.length, 28);
    central.writeUInt32LE(((estDossier ? 0o040755 : 0o100644) << 16) >>> 0, 38);
    if (estDossier) central.writeUInt32LE((((0o040755 << 16) | 0x10) >>> 0), 38);
    central.writeUInt32LE(decalage, 42);
    centraux.push(central, nomB);
    decalage += local.length + nomB.length + comp.length;
  }
  const tailleCentral = centraux.reduce((s, b) => s + b.length, 0);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(toutes.length, 8);
  fin.writeUInt16LE(toutes.length, 10);
  fin.writeUInt32LE(tailleCentral, 12);
  fin.writeUInt32LE(decalage, 16);
  return Buffer.concat([...locaux, ...centraux, fin]);
}

/** Lit un zip produit par `creerZip` (ou tout zip « deflate » ou « stored » sans zip64) : `{ nom → octets }`. Sert au test « aucune trace », qui lit **le zip lui-même**. */
export async function lireZip(octets) {
  const { inflateRawSync } = await import("node:zlib");
  const b = Buffer.from(octets);
  let fin = b.length - 22;
  while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("zip illisible : fin du répertoire introuvable");
  const n = b.readUInt16LE(fin + 10);
  let p = b.readUInt32LE(fin + 16);
  const out = new Map();
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("zip illisible : entrée du répertoire");
    const methode = b.readUInt16LE(p + 10);
    const taille = b.readUInt32LE(p + 20);
    const lNom = b.readUInt16LE(p + 28);
    const lExtra = b.readUInt16LE(p + 30);
    const lCom = b.readUInt16LE(p + 32);
    const local = b.readUInt32LE(p + 42);
    const nom = b.subarray(p + 46, p + 46 + lNom).toString("utf8");
    const debut = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
    const brut = b.subarray(debut, debut + taille);
    if (!nom.endsWith("/")) out.set(nom, methode === 8 ? inflateRawSync(brut) : brut); // les entrées de dossier ne portent rien
    p += 46 + lNom + lExtra + lCom;
  }
  return out;
}

function principal() {
  const args = process.argv.slice(2);
  const jeu = args.find((a) => !a.startsWith("--"));
  const val = (nom) => {
    const i = args.indexOf(`--${nom}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  if (!jeu || !JEUX[jeu]) {
    console.error(`usage : npm run crazygames -- <${Object.keys(JEUX).join("|")}> [--api <adresse du serveur>] [--sortie <dossier>]`);
    process.exit(2);
  }
  const api = val("api") ?? process.env.CRAZYGAMES_API_URL ?? "";
  if (!/^https?:\/\/[^\s/]+$/.test(api)) {
    console.error("L'adresse du serveur du jeu manque ou est mal formée : --api https://daily-games-api-….run.app (sans chemin ni barre finale), ou CRAZYGAMES_API_URL.");
    process.exit(2);
  }
  const { dossier, zip } = JEUX[jeu];
  const r = spawnSync("npx", ["vite", "build", "-c", `${dossier}/vite.crazygames.config.ts`], {
    cwd: RACINE,
    shell: process.platform === "win32", // `npx` est un `npx.cmd` sous Windows
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, VITE_API_URL: api, VITE_PRODUCTION: "1", VITE_CONFIG_NATIVE_IGNORE_WARNING: "true" },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
  const construit = join(RACINE, dossier, "dist-crazygames");
  const sortie = resolve(RACINE, val("sortie") ?? "crazygames");
  mkdirSync(sortie, { recursive: true });
  const fichiers = fichiersDe(construit);
  const buf = creerZip(fichiers.map((f) => [f, readFileSync(join(construit, f))]));
  const chemin = join(sortie, zip);
  writeFileSync(chemin, buf);
  // Les mêmes fichiers, en dossier : le portail de CrazyGames n'accepte pas un zip, on y téléverse les fichiers (`index.html` à la racine).
  const dossierDesFichiers = join(sortie, zip.replace(/\.zip$/, ""));
  rmSync(dossierDesFichiers, { recursive: true, force: true });
  for (const f of fichiers) {
    mkdirSync(dirname(join(dossierDesFichiers, f)), { recursive: true });
    copyFileSync(join(construit, f), join(dossierDesFichiers, f));
  }
  const mo = (buf.length / 1024 / 1024).toFixed(2);
  console.log(`${relative(RACINE, chemin)} : ${fichiers.length} fichiers, ${mo} Mo (limite ${ZIP_MAX_OCTETS / 1024 / 1024} Mo)`);
  if (buf.length > ZIP_MAX_OCTETS) {
    console.error(`Le zip dépasse ${ZIP_MAX_OCTETS / 1024 / 1024} Mo.`);
    process.exit(1);
  }
}

// Le fichier lancé est celui-ci ? (comparaison sans casse ni barre inverse : sous Windows `process.argv[1]` et l'adresse du module ne s'écrivent pas toujours pareil — la commande ne faisait alors rien, sans un mot.)
const norme = (p) => resolve(p).replace(/\\/g, "/").toLowerCase();
if (process.argv[1] && norme(process.argv[1]) === norme(fileURLToPath(import.meta.url))) principal();
