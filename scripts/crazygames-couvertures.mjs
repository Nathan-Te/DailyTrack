#!/usr/bin/env node
// Lot TCG8 (plateforme et Track) — les couvertures d'un jeu sur CrazyGames : `npm run crazygames:couvertures -- track [--sans-construire] [--sortie <dossier>]`.
// **Outil, hors CI.** Il écrit `crazygames/track/couvertures/paysage.png` (1920 × 1080), `portrait.png` (800 × 1200) et `carre.png` (800 × 800) :
//   1. le plan (`crazygames/track/couvertures/plan.json`) dit, pour chaque format, le circuit de la campagne, le pas de la rediffusion du Diamant où l'on s'arrête et la pose de la caméra
//      d'affiche (autour de la voiture : `capture.ts`, `PoseAffiche`) ; **l'image vient du vrai jeu**, dans sa construction vidéo (la même que les vidéos), avec la GT, rendue à deux fois la taille ;
//   2. le titre est composé par-dessus dans le navigateur (Barlow Condensed italique du jeu, orange et crème de Track), puis l'image est ramenée à la taille exacte (ffmpeg, Lanczos).
// Les règles de CrazyGames (https://docs.crazygames.com/requirements/game-covers/) : rien d'important dans le coin en haut à gauche (leurs étiquettes), aucun texte promotionnel, aucune trace de Du Jour.
// Règles du dépôt : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu ».
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JEUX, MOTEURS, RACINE, construire, lancer, montageDu, servir, verifierFfmpeg } from "./crazygames-video.mjs";

/** Les formats du formulaire de CrazyGames. */
export const FORMATS = { paysage: { largeur: 1920, hauteur: 1080 }, portrait: { largeur: 800, hauteur: 1200 }, carre: { largeur: 800, hauteur: 800 } };

const base64 = (fichier) => readFileSync(fichier).toString("base64");

/**
 * La page du titre posée sur l'image du jeu. La disposition est celle du format : en paysage, le titre en bas à gauche ; en portrait et en carré, centré en bas. Jamais dans le coin
 * en haut à gauche (les étiquettes de CrazyGames), ni de texte autre que le nom du jeu.
 */
function pageDuTitre({ fond, police, format, titre }) {
  const { largeur, hauteur } = FORMATS[format];
  const paysage = format === "paysage";
  const taille = paysage ? 214 : format === "portrait" ? 150 : 138;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: "Barlow Condensed"; font-style: italic; font-weight: 800; src: url(data:font/woff2;base64,${police}) format("woff2"); }
html, body { margin: 0; width: ${largeur}px; height: ${hauteur}px; overflow: hidden; background: #26221F; }
.fond { position: absolute; inset: 0; width: ${largeur}px; height: ${hauteur}px; }
/* Un dégradé d'asphalte en bas : le titre se lit sur n'importe quel décor, et le haut de l'image reste celui du jeu. */
.voile { position: absolute; inset: 0; background: linear-gradient(to top, rgba(31, 27, 24, 0.94) 0%, rgba(31, 27, 24, 0.78) ${paysage ? 22 : 24}%, rgba(31, 27, 24, 0) ${paysage ? 50 : 46}%); }
.titre { position: absolute; ${paysage ? "left: 84px; bottom: 58px;" : `left: 0; right: 0; bottom: ${format === "portrait" ? 66 : 44}px; text-align: center;`} font-family: "Barlow Condensed", sans-serif; font-style: italic; font-weight: 800; text-transform: uppercase;
  font-size: ${taille}px; line-height: 0.86; letter-spacing: 0.005em; color: #F4EFE6; white-space: nowrap; filter: drop-shadow(0 6px 0 rgba(0, 0, 0, 0.35)); }
.titre span { display: inline-block; padding-right: 0.09em; }
.titre .piste { color: #FF6A33; text-shadow: 0 0.035em 0 #8E2E14; }
/* La bande de livrée sous le titre : orange et crème, penchée comme les lettres. */
.bande { display: block; height: ${paysage ? 16 : 12}px; margin-top: ${paysage ? 20 : 16}px; ${paysage ? "" : "margin-left: auto; margin-right: auto;"} width: ${paysage ? "100%" : "78%"}; transform: skewX(-18deg); background: linear-gradient(to right, #E8552D 0 62%, #F4EFE6 62% 70%, #E8552D 70% 100%); box-shadow: 0 5px 0 #8E2E14; }
</style></head><body>
<img class="fond" src="data:image/png;base64,${fond}">
<div class="voile"></div>
<div class="titre">${titre.map((m, i) => `<span class="${i === titre.length - 1 ? "piste" : ""}">${m}</span>`).join(" ")}<i class="bande"></i></div>
</body></html>`;
}

async function principal() {
  const a = process.argv.slice(2);
  const nomJeu = a.find((x) => !x.startsWith("--"));
  const jeu = JEUX[nomJeu];
  if (!jeu || jeu.moteur !== "track") {
    console.error("usage : npm run crazygames:couvertures -- track [--sans-construire] [--sortie <dossier>]");
    process.exit(2);
  }
  const iSortie = a.indexOf("--sortie");
  const sortie = resolve(RACINE, iSortie >= 0 ? a[iSortie + 1] : jeu.couvertures);
  const plan = JSON.parse(readFileSync(join(RACINE, jeu.couvertures, "plan.json"), "utf8"));
  verifierFfmpeg();
  const circuits = [...new Set(Object.values(plan.scenes).map((s) => s.circuit))];
  const { codes } = montageDu(jeu, false, circuits);
  const dossier = construire(jeu, a.includes("--sans-construire"));
  const police = readdirSync(join(dossier, "assets")).find((f) => /^barlow-condensed-latin-800-italic-.*\.woff2$/.test(f));
  if (!police) throw new Error("Barlow Condensed 800 italique introuvable dans la construction vidéo");
  mkdirSync(sortie, { recursive: true });
  const travail = join(sortie, "travail");
  rmSync(travail, { recursive: true, force: true });
  mkdirSync(travail, { recursive: true });

  const serveur = await servir(dossier);
  const url = `http://127.0.0.1:${serveur.address().port}`;
  const { chromium } = await import("playwright");
  const navigateur = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars", "--mute-audio"] });
  try {
    for (const [format, { largeur, hauteur }] of Object.entries(FORMATS)) {
      const scene = plan.scenes[format];
      if (!scene) throw new Error(`le plan n'a pas de scène « ${format} »`);
      // 1. L'image du jeu, à deux fois la taille (le jeu s'arrête à une densité de 2).
      const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 2, reducedMotion: "no-preference", locale: "en-US" });
      await contexte.addInitScript((r) => { for (const [k, v] of Object.entries(r)) localStorage.setItem(k, v); }, jeu.reglages);
      const page = await contexte.newPage();
      page.on("pageerror", (e) => console.error(`  erreur de la page : ${e.message}`));
      const moteur = MOTEURS.track;
      const passage = { circuit: scene.circuit, debut: scene.pas, duree: 1 };
      await moteur.ouvrir(page, url, jeu, passage, format, codes);
      await moteur.aller(page, passage);
      if ((await moteur.pas(page)) !== scene.pas) throw new Error(`${format} : la rediffusion est au pas ${await moteur.pas(page)}, ${scene.pas} attendu`);
      // Une image « sans durée » : la voiture reste au pas voulu, la caméra d'affiche se pose.
      await page.evaluate((pose) => { window.__capture.camera(pose); window.__capture.images(1, 0.001); }, scene.pose ?? null);
      const fond = join(travail, `fond-${format}.png`);
      await page.screenshot({ path: fond, type: "png", animations: "allow", caret: "initial" });
      await contexte.close();
      // 2. Le titre par-dessus, rendu à deux fois la taille puis ramené à la taille exacte.
      const c2 = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 2 });
      const p2 = await c2.newPage();
      await p2.setContent(pageDuTitre({ fond: base64(fond), police: base64(join(dossier, "assets", police)), format, titre: plan.titre }));
      await p2.evaluate(() => document.fonts.ready);
      const compose = join(travail, `compose-${format}.png`);
      await p2.screenshot({ path: compose, type: "png" });
      await c2.close();
      const final = join(sortie, `${format}.png`);
      lancer("ffmpeg", ["-y", "-loglevel", "error", "-i", compose, "-vf", `scale=${largeur}:${hauteur}:flags=lanczos`, "-compression_level", "9", "-frames:v", "1", "-update", "1", final], { stdio: ["ignore", "ignore", "inherit"] });
      const sonde = JSON.parse(lancer("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "json", final]));
      const s = sonde.streams[0];
      if (s.width !== largeur || s.height !== hauteur) throw new Error(`${final} : ${s.width} × ${s.height} au lieu de ${largeur} × ${hauteur}`);
      console.log(`${format}.png : ${s.width} × ${s.height} (circuit ${scene.circuit}, pas ${scene.pas})`);
    }
  } finally {
    await navigateur.close();
    serveur.close();
  }
  rmSync(travail, { recursive: true, force: true });
  console.log(`Couvertures : ${sortie}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
