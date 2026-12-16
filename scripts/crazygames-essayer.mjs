#!/usr/bin/env node
// Lot CG0 — essayer le zip **tel quel** sur son poste : `npm run crazygames:essayer -- jump` sert le contenu de `crazygames/daily-jump.zip` (lu dans le zip, pas dans un dossier) sur http://127.0.0.1:4178/.
// Un double-clic sur `index.html` ne peut pas marcher (un navigateur refuse les modules et les `fetch` d'une page ouverte depuis un fichier) : il faut un serveur, comme celui de CrazyGames.
// Hors de la plateforme, le SDK de CrazyGames répond en mode « local » (faux utilisateur) : c'est l'essai du jeu, pas celui du classement.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JEUX, lireZip } from "./crazygames.mjs";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jeu = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "jump";
if (!JEUX[jeu]) {
  console.error(`usage : npm run crazygames:essayer -- <${Object.keys(JEUX).join("|")}> [--zip <chemin>]`);
  process.exit(2);
}
const i = process.argv.indexOf("--zip");
const chemin = resolve(RACINE, i >= 0 ? process.argv[i + 1] : `crazygames/${JEUX[jeu].zip}`);
const fichiers = await lireZip(readFileSync(chemin));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };
createServer((q, r) => {
  let p = decodeURIComponent((q.url ?? "/").split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const octets = fichiers.get(p.replace(/^\//, ""));
  if (!octets) {
    r.writeHead(404, { "content-type": "text/plain" });
    return r.end("introuvable dans le zip");
  }
  r.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" });
  r.end(octets);
}).listen(4178, "127.0.0.1", () => console.log(`${fichiers.size} fichiers lus dans ${chemin}\nOuvre http://127.0.0.1:4178/ (Ctrl+C pour arrêter)`));
