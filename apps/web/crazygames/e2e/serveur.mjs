#!/usr/bin/env node
// Lot CG0 — sert le build CrazyGames de Daily Track pour l'e2e : **le zip lui-même**, dézippé dans un dossier temporaire (`CRAZYGAMES_ZIP=<chemin>` : celui que la CI garde en pièce jointe), sinon un zip construit
// à l'instant (`scripts/crazygames.mjs`, adresse de serveur fictive `https://api-cg.invalid`, que le spec intercepte). Port : `PORT` (4177 par défaut). Aucune dépendance.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lireZip } from "../../../../scripts/crazygames.mjs";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const temp = mkdtempSync(join(tmpdir(), "cg-e2e-"));
let zip = process.env.CRAZYGAMES_ZIP;
if (!zip) {
  const r = spawnSync("node", ["scripts/crazygames.mjs", "track", "--api", process.env.CRAZYGAMES_API ?? "https://api-cg.invalid", "--sortie", temp], { cwd: RACINE, stdio: ["ignore", "ignore", "inherit"] });
  if (r.status !== 0) process.exit(r.status ?? 1);
  zip = join(temp, "daily-track.zip");
}
const dossier = join(temp, "jeu");
for (const [nom, octets] of await lireZip(readFileSync(zip))) {
  const chemin = join(dossier, nom);
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, octets);
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".png": "image/png" };
createServer((q, r) => {
  let p = normalize(decodeURIComponent((q.url ?? "/").split("?")[0]));
  if (p.endsWith("/") || p === ".") p = `${p}index.html`;
  try {
    const octets = readFileSync(join(dossier, p));
    r.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" });
    r.end(octets);
  } catch {
    r.writeHead(404);
    r.end("introuvable");
  }
}).listen(Number(process.env.PORT ?? 4177), "127.0.0.1");
