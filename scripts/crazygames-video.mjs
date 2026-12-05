#!/usr/bin/env node
// Lot CG2 (plateforme) — les vidéos d'aperçu d'un jeu sur CrazyGames : `npm run crazygames:video -- jump [--choisir] [--format paysage|portrait] [--sans-construire]`.
// **Outil, hors CI** (le workflow manuel « Vidéos CrazyGames » le lance). Il produit `crazygames/daily-jump-videos/daily-jump-paysage.mp4` (1920 × 1080) et `daily-jump-portrait.mp4`
// (1080 × 1620), et la planche de contrôle de chacune (une image par seconde).
//   1. Le montage : `crazygames/jump/video/montage.json` (jour, pas de début, durée de chaque passage). Absent, ou avec `--choisir`, l'outil y écrit son choix automatique
//      (pour chaque thème, le passage de la rediffusion de l'auteur d'un jour passé et figé le plus dense en sauts, mécaniques et dangers frôlés : `apps/jump/crazygames/video/choisir.ts`).
//   2. La construction vidéo (`apps/jump/vite.video.config.ts`, hors production, jamais publiée) : le jeu, plus le paramètre `?capture` (horloge virtuelle, image propre).
//   3. Le rendu **image par image** dans Chromium (Playwright) : la page est figée, chaque image avance le temps de 1/60 s (2 pas de la simulation) puis est capturée ; aucune image n'est
//      perdue ni doublée, quelle que soit la vitesse de la machine, et la vidéo (60 images/s) est à la vitesse réelle du jeu.
//   4. Le montage par ffmpeg : la couverture fixe (0,7 s), un fondu (0,3 s) vers le premier passage, puis les passages (coupes franches ou fondus courts : `transition`) ;
//      H.264, `yuv420p`, sans piste son, `+faststart`, moins de 15 Mo visés (50 Mo au plus).
// Règles (CrazyGames et dépôt) : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu (lot CG2) ».
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Les jeux qui ont leurs vidéos. Un jeu de plus : sa construction vidéo (`vite.video.config.ts` + un module de capture), son outil de simulation (choix et vérification du montage),
 * l'adresse d'une page qui joue un passage, et ses couvertures (docs/regles/racine/crazygames.md, « Ce qu'un prochain jeu doit fournir »).
 */
export const JEUX = {
  jump: {
    nom: "daily-jump",
    dossier: "apps/jump",
    config: "apps/jump/vite.video.config.ts",
    construction: "apps/jump/dist-video",
    outil: "apps/jump/crazygames/video/outil.ts",
    niveaux: "apps/jump/public/levels",
    montage: "crazygames/jump/video/montage.json",
    couvertures: "crazygames/jump/couvertures",
    /**
     * La page d'un passage : la rediffusion de l'auteur du jour (`&solution`, fermé en production), sans accueil ni fantôme ; `debug&pieces=off` pour lire `__jump.ticks` (rien n'est dessiné
     * de plus). Le cadrage est celui du jeu : en paysage, celui du téléphone (`touch=1` : 13 tuiles de haut, personnage et dangers lisibles dans une petite vignette ; les boutons tactiles sont
     * cachés par la capture) ; en portrait, celui de l'ordinateur (`touch=0` : 18 tuiles de haut, 12 de large, `viewHeightTiles`).
     */
    page: (p, format) => `/?seed=${p.jour}&solution&accueil=0&touch=${format === "paysage" ? 1 : 0}&ghost=off&debug&pieces=off&capture`,
  },
};

export const IMAGES_PAR_SECONDE = 60;
/** Pas de la simulation par seconde (Jump : 120). */
const PAS_PAR_SECONDE = 120;
const FORMATS = { paysage: { largeur: 1920, hauteur: 1080 }, portrait: { largeur: 1080, hauteur: 1620 } };
const OCTETS_MAX = 50 * 1024 * 1024;
const OCTETS_VISES = 15 * 1024 * 1024;
/** Avant chaque passage, la caméra et les effets se posent pendant cette durée (non montrée). */
const ELAN_PAS = 180;
/** Avance rapide jusqu'à l'élan : 30 pas par image (la boucle n'en joue pas plus). */
const PAS_PAR_IMAGE_RAPIDE = 30;

function args() {
  const a = process.argv.slice(2);
  const val = (nom) => {
    const i = a.indexOf(`--${nom}`);
    return i >= 0 ? a[i + 1] : undefined;
  };
  return { jeu: a.find((x) => !x.startsWith("--") && !Object.keys(FORMATS).includes(x)), choisir: a.includes("--choisir"), sansConstruire: a.includes("--sans-construire"), format: val("format"), sortie: val("sortie") };
}

function lancer(cmd, liste, options = {}) {
  const r = spawnSync(cmd, liste, { cwd: RACINE, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", maxBuffer: 64 * 1024 * 1024, shell: process.platform === "win32", ...options });
  if (r.status !== 0) throw new Error(`${cmd} ${liste.join(" ")} : échec (code ${r.status})`);
  return r.stdout;
}

/** ffmpeg et ffprobe sont nécessaires (le workflow les installe ; en local : `apt install ffmpeg`, `brew install ffmpeg` ou `winget install ffmpeg`). */
function verifierFfmpeg() {
  for (const p of ["ffmpeg", "ffprobe"]) {
    const r = spawnSync(p, ["-version"], { stdio: "ignore", shell: process.platform === "win32" });
    if (r.status !== 0) throw new Error(`${p} est introuvable : installe ffmpeg (apt install ffmpeg, brew install ffmpeg ou winget install ffmpeg).`);
  }
}

/** Le montage vérifié (ou choisi), par l'outil de simulation du jeu. */
function montageDu(jeu, choisir) {
  const sortie = join(RACINE, "node_modules/.outils/crazygames-video.mjs");
  lancer("npx", ["esbuild", jeu.outil, "--bundle", "--platform=node", "--format=esm", "--target=node22", `--outfile=${sortie}`, "--log-level=warning"]);
  const out = lancer("node", [sortie, "--niveaux", jeu.niveaux, "--montage", jeu.montage, ...(choisir ? ["--choisir"] : [])]);
  return JSON.parse(out.trim().split("\n").pop());
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json" };

/** Sert la construction (fichiers statiques, machine locale seulement). */
function servir(dossier) {
  const serveur = createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = normalize(join(dossier, chemin));
    if (!f.startsWith(dossier)) return void res.writeHead(403).end();
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
    if (!existsSync(f)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
    createReadStream(f).pipe(res);
  });
  return new Promise((ok) => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

/** La couverture d'un format (`paysage.png|jpg|webp`, `portrait.…`), ou null. */
function couverture(jeu, format) {
  const d = join(RACINE, jeu.couvertures);
  if (!existsSync(d)) return null;
  const f = readdirSync(d).find((n) => new RegExp(`^${format}\\.(png|jpe?g|webp)$`, "i").test(n));
  return f ? join(d, f) : null;
}

/** Un processus ffmpeg qui reçoit des images JPEG sur son entrée et écrit un extrait presque sans perte (intermédiaire). */
function encodeurExtrait(fichier) {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(IMAGES_PAR_SECONDE), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-pix_fmt", "yuv444p", fichier], { stdio: ["pipe", "ignore", "inherit"] });
  const fin = new Promise((ok, ko) => p.on("close", (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg (extrait ${fichier}) : code ${c}`)))));
  return {
    ecrire: (octets) => new Promise((ok) => (p.stdin.write(octets) ? ok() : p.stdin.once("drain", ok))),
    fermer: () => (p.stdin.end(), fin),
  };
}

/** Rend un passage dans une page : figée, avance rapide jusqu'à l'élan, élan, puis une capture par image. */
async function rendrePassage(page, base, jeu, p, format, fichier) {
  await page.goto(`${base}${jeu.page(p, format)}`);
  await page.waitForFunction(() => window.__capture && window.__jump && window.__jump.phase !== "loading" && window.__capture.enAttente > 0, null, { timeout: 120_000, polling: 250 }); // pas d'attente par `requestAnimationFrame` : il est tenu par la capture
  if (await page.evaluate(() => window.__jump.phase === "no-webgl")) throw new Error("WebGL indisponible dans ce Chromium : impossible de rendre le jeu.");
  await page.evaluate(() => window.__capture.figer());
  const ticks = () => page.evaluate(() => window.__jump.ticks);
  if ((await ticks()) !== 0) throw new Error(`${p.jour} : la rediffusion a avancé avant d'être figée (${await ticks()} pas)`);
  let elan = Math.max(0, p.debut - ELAN_PAS);
  if ((p.debut - elan) % 2 === 1) elan = Math.max(0, elan - 1);
  if ((p.debut - elan) % 2 === 1) throw new Error(`${p.jour} : début ${p.debut} impossible à atteindre par images de 2 pas`);
  const rapides = Math.floor(elan / PAS_PAR_IMAGE_RAPIDE);
  const reste = elan - rapides * PAS_PAR_IMAGE_RAPIDE;
  await page.evaluate(([n, ms, r]) => {
    window.__capture.images(n, ms);
    if (r > 0) window.__capture.images(1, (r * 1000) / 120);
  }, [rapides, (PAS_PAR_IMAGE_RAPIDE * 1000) / PAS_PAR_SECONDE, reste]);
  const image = 1000 / IMAGES_PAR_SECONDE;
  await page.evaluate(([n, ms]) => window.__capture.images(n, ms), [(p.debut - elan) / 2, image]);
  if ((await ticks()) !== p.debut) throw new Error(`${p.jour} : la rediffusion est au pas ${await ticks()}, ${p.debut} attendu`);
  const n = Math.round(p.duree * IMAGES_PAR_SECONDE);
  const enc = encodeurExtrait(fichier);
  for (let i = 0; i < n; i++) {
    if (i > 0) await page.evaluate((ms) => window.__capture.images(1, ms), image);
    await enc.ecrire(await page.screenshot({ type: "jpeg", quality: 95, animations: "allow", caret: "initial" }));
  }
  await enc.fermer();
  const fin = await ticks();
  if (fin !== p.debut + 2 * (n - 1)) throw new Error(`${p.jour} : ${fin} pas joués, ${p.debut + 2 * (n - 1)} attendus (une image a dû sauter)`);
}

/** Le montage final par ffmpeg : couverture fixe + fondu, passages (coupes ou fondus), H.264 `yuv420p`, sans son. */
function assembler({ montage, extraits, couv, largeur, hauteur, sortie, crf }) {
  const { fixe, fondu } = montage.couverture;
  const t = montage.transition;
  const entrees = ["-loop", "1", "-framerate", String(IMAGES_PAR_SECONDE), "-t", String(fixe + fondu), "-i", couv];
  for (const e of extraits) entrees.push("-i", e);
  const norme = `fps=${IMAGES_PAR_SECONDE},scale=${largeur}:${hauteur}:force_original_aspect_ratio=increase:flags=lanczos,crop=${largeur}:${hauteur},setsar=1,format=yuv444p`;
  const filtres = [`[0:v]${norme},trim=duration=${fixe + fondu},setpts=PTS-STARTPTS[c]`];
  extraits.forEach((_, i) => filtres.push(`[${i + 1}:v]${norme},setpts=PTS-STARTPTS[e${i}]`));
  filtres.push(`[c][e0]xfade=transition=fade:duration=${fondu}:offset=${fixe}[x0]`);
  let duree = fixe + montage.passages[0].duree;
  for (let i = 1; i < extraits.length; i++) {
    if (t > 0) {
      filtres.push(`[x${i - 1}][e${i}]xfade=transition=fade:duration=${t}:offset=${(duree - t).toFixed(4)}[x${i}]`);
      duree += montage.passages[i].duree - t;
    } else {
      filtres.push(`[x${i - 1}][e${i}]concat=n=2:v=1:a=0[x${i}]`);
      duree += montage.passages[i].duree;
    }
  }
  filtres.push(`[x${extraits.length - 1}]format=yuv420p[v]`);
  lancer("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", filtres.join(";"), "-map", "[v]", "-an", "-r", String(IMAGES_PAR_SECONDE), "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", sortie], { stdio: ["ignore", "ignore", "inherit"] });
}

function sonder(fichier) {
  const out = JSON.parse(lancer("ffprobe", ["-v", "error", "-show_entries", "format=duration,size:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_frames", "-of", "json", fichier]));
  const v = out.streams.find((s) => s.codec_type === "video");
  return { duree: Number(out.format.duration), octets: Number(out.format.size), son: out.streams.some((s) => s.codec_type === "audio"), codec: v?.codec_name, largeur: v?.width, hauteur: v?.height, pixels: v?.pix_fmt, images: v?.r_frame_rate };
}

/** La planche de contrôle : une image par seconde de la vidéo, en grille. */
function planche(video, sortie, format) {
  const vignette = format === "paysage" ? "scale=480:-2" : "scale=240:-2";
  const grille = format === "paysage" ? "tile=6x3:padding=4:color=white" : "tile=9x2:padding=4:color=white";
  lancer("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-vf", `fps=1,${vignette},${grille}`, "-frames:v", "1", "-update", "1", sortie], { stdio: ["ignore", "ignore", "inherit"] });
}

async function principal() {
  const a = args();
  const jeu = JEUX[a.jeu];
  if (!jeu) {
    console.error(`usage : npm run crazygames:video -- <${Object.keys(JEUX).join("|")}> [--choisir] [--format paysage|portrait] [--sans-construire] [--sortie <dossier>]`);
    process.exit(2);
  }
  if (a.format && !FORMATS[a.format]) throw new Error(`format inconnu : ${a.format} (paysage ou portrait)`);
  verifierFfmpeg();
  const { montage, duree, aujourdhui } = montageDu(jeu, a.choisir);
  console.log(`Montage (${jeu.montage}) : ${montage.passages.length} passages, ${duree.toFixed(2)} s, jours passés avant le ${aujourdhui}.`);
  for (const p of montage.passages) console.log(`  ${p.theme.padEnd(6)} ${p.jour} dès le pas ${p.debut}, ${p.duree} s${p.note ? ` — ${p.note}` : ""}`);

  if (!a.sansConstruire) {
    const env = { ...process.env };
    delete env.VITE_PRODUCTION;
    delete env.VITE_API_URL; // aucun serveur : ni classement, ni fantôme d'un joueur, ni pseudo
    lancer("npx", ["vite", "build", "-c", jeu.config, "--logLevel", "warn"], { env, stdio: ["ignore", "ignore", "inherit"] });
  }
  const dossier = join(RACINE, jeu.construction);
  if (!existsSync(join(dossier, "index.html"))) throw new Error(`construction vidéo absente (${jeu.construction}) : relance sans --sans-construire`);

  const sortie = resolve(RACINE, a.sortie ?? `crazygames/${jeu.nom}-videos`);
  const travail = join(sortie, "extraits");
  rmSync(travail, { recursive: true, force: true });
  mkdirSync(travail, { recursive: true });

  const serveur = await servir(dossier);
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const { chromium } = await import("playwright");
  const navigateur = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars", "--mute-audio"] });
  const rapport = { montage, aujourdhui, videos: {}, avertissements: [] };
  try {
    for (const [format, { largeur, hauteur }] of Object.entries(FORMATS)) {
      if (a.format && a.format !== format) continue;
      const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, reducedMotion: "no-preference", locale: "en-US" });
      const page = await contexte.newPage();
      page.on("pageerror", (e) => console.error(`  erreur de la page : ${e.message}`));
      const extraits = [];
      for (const [i, p] of montage.passages.entries()) {
        const f = join(travail, `${format}-${i + 1}-${p.theme}.mp4`);
        const t0 = Date.now();
        await rendrePassage(page, base, jeu, p, format, f);
        console.log(`  ${format} : ${p.theme} (${p.jour}) rendu en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
        extraits.push(f);
      }
      await contexte.close();
      let couv = couverture(jeu, format);
      if (!couv) {
        // Sans couverture déposée, la première image du premier passage en tient lieu : la vidéo reste montrable, mais ce n'est pas la couverture du formulaire.
        couv = join(travail, `${format}-couverture-provisoire.png`);
        lancer("ffmpeg", ["-y", "-loglevel", "error", "-i", extraits[0], "-frames:v", "1", "-update", "1", couv], { stdio: ["ignore", "ignore", "inherit"] });
        rapport.avertissements.push(`Pas de couverture « ${format} » dans ${jeu.couvertures}/ (${format}.png ou .jpg) : la première image du premier passage en tient lieu.`);
      }
      const video = join(sortie, `${jeu.nom}-${format}.mp4`);
      let crf = 20;
      let s;
      for (;;) {
        assembler({ montage, extraits, couv, largeur, hauteur, sortie: video, crf });
        s = sonder(video);
        if (s.octets <= OCTETS_VISES || crf >= 32) break;
        crf += 3;
      }
      if (s.octets > OCTETS_MAX) throw new Error(`${video} : ${(s.octets / 1e6).toFixed(1)} Mo, plus que les 50 Mo de CrazyGames`);
      if (s.son) throw new Error(`${video} : une piste son (CrazyGames n'en veut pas)`);
      if (s.largeur !== largeur || s.hauteur !== hauteur) throw new Error(`${video} : ${s.largeur} × ${s.hauteur} au lieu de ${largeur} × ${hauteur}`);
      if (s.duree < 15 || s.duree > 20.05) throw new Error(`${video} : ${s.duree.toFixed(2)} s, hors des 15 à 20 s de CrazyGames`);
      planche(video, join(sortie, `${jeu.nom}-${format}-planche.png`), format);
      rapport.videos[format] = { fichier: `${jeu.nom}-${format}.mp4`, crf, ...s, couverture: couv.startsWith(travail) ? "provisoire" : couv.slice(RACINE.length + 1) };
      console.log(`${jeu.nom}-${format}.mp4 : ${s.largeur} × ${s.hauteur}, ${s.duree.toFixed(2)} s, ${(s.octets / 1024 / 1024).toFixed(1)} Mo, ${s.codec} ${s.pixels}, ${s.images} images/s, sans son (crf ${crf}).`);
    }
  } finally {
    await navigateur.close();
    serveur.close();
  }
  rmSync(travail, { recursive: true, force: true });
  writeFileSync(join(sortie, "rapport.json"), `${JSON.stringify(rapport, null, 2)}\n`);
  for (const m of rapport.avertissements) console.warn(`Attention : ${m}`);
  console.log(`Vidéos et planches : ${sortie}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
