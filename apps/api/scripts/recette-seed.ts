// `npm run recette:seed` (lot R1 de la plateforme) : remplit la base de RECETTE avec des joueurs fictifs déterministes, pour qu'un aperçu de
// branche ait tout de suite un classement, un fantôme du premier, des archives et des profils à regarder.
//
//   ENVIRONMENT=recette TURSO_DATABASE_URL=libsql://<base>-recette-<compte>.turso.io TURSO_AUTH_TOKEN=… npm run recette:seed [-- --days 7 --today AAAA-MM-JJ]
//
// Garde-fous (`recetteSeedTarget`, apps/api/src/config.ts, testé) : refus hors de ENVIRONMENT=recette, et refus si le nom de la base ne
// contient pas « recette ». Les courses passent par le VRAI `createApi` (rejeu serveur, temps recalculé, mêmes règles de jour ouvert, aucune
// écriture directe en base), avec une horloge injectée réglée sur chaque jour. Pilotes « Démo … » (les noms fictifs de `history:seed`),
// identifiant stable par nom (`fictionalId`) et marqués `demo` : relancer le script ne crée aucun doublon (le meilleur temps est gardé).
// Le Salon n'est pas rempli : une session finie est oubliée (27b), des joueurs fictifs y disparaîtraient en 10 minutes.
// Lot P1 : DailyJump aussi, **sur le jour courant** (celui qu'on teste sur l'aperçu : finir le niveau et voir son rang parmi eux) : les mêmes
// joueurs « Démo … » envoient de vraies rediffusions (perturbations de la preuve de l'auteur), par le même code que la démonstration
// (`seedJumpDays`, apps/api/src/jumpHistory.ts) et le vrai `createApi` (rejeu serveur). Relancer ne crée aucun doublon (meilleur essai gardé).
// Lot I2 : le **joueur de démonstration du portail** (« Démo », `seedPortailDemo`, apps/api/src/portailDemo.ts) : série de 5 jours, 2 journées
// parfaites, aujourd'hui Track fini (or) et Jump en cours ; le portail l'installe par `/?demo=joueur` (recette et aperçus seulement). Effacé
// puis recréé à chaque passage (la série reste de 5 jours). `--demo-seulement` : lui seul (les e2e du portail, en quelques secondes).
// Lot F2 : ses **amis** (`seedAmisDemo`, apps/api/scripts/amisDemo.ts) : 5, dont 3 réciproques et 1 qui n'a pas joué aujourd'hui.
import { FICTIONAL_NAMES, Rng, dailyCircuit, formatDay, mixSeed, parseDay, runFictional, styleFor } from "@cdj/sim";
import { parisDay, parisDayStart } from "@cdj/clock";
import { readFileSync, readdirSync } from "node:fs";
import { createApi } from "../src/api";
import { ConfigError, recetteSeedTarget } from "../src/config";
import type { SqlDb } from "../src/db";
import { fictionalId } from "../src/history";
import { seedJumpDays } from "../src/jumpHistory";
import { CLASSEMENT_DEMO_JOURS, seedClassementDemo } from "../src/classementDemo";
import { DEMO_JOUEUR_ID, seedPortailDemo } from "../src/portailDemo";
import { seedAmisDemo } from "./amisDemo";
import { seedAvatarsDemo } from "./avatarsDemo";
import { seedGroupesDemo } from "./groupesDemo";
import { seedRetoursDemo } from "./retoursDemo";
import { semerNouveautes } from "../src/diffusion";
import { ensureSchemaOn } from "../src/db";
import { empreinteDuSeed, lireMarqueurs, purgerTempsDeCampagneChanges, purgerTempsDeCampagneJumpChanges } from "../src/recetteSeed";
import { openLibsql } from "../src/libsql-open";
import { plusCouteuses, type ClientCompte } from "../src/comptage";
import { estLocale, exigerDistant } from "../src/distant";
import { dailyTower, PREMIER_JOUR_TOWER, TOWER_GENERATOR_VERSION, TOWER_SIM_VERSION } from "@cdj/tower-sim";
import { chargerRapier } from "@cdj/tower-sim/rapier";
import { jouerScripte, type Placement } from "./tower-aide";
import { FICHES_SERVEUR } from "../src/fiches.generated";
import { ESSAIS_DES_JEUX_NEUFS } from "./essais.generated";

const HOUR_MS = 3_600_000;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

let target;
try {
  target = recetteSeedTarget(process.env);
} catch (e) {
  if (e instanceof ConfigError) {
    console.error(`recette:seed refusé : ${e.message}`);
    process.exit(1);
  }
  throw e;
}

const demoSeulement = process.argv.includes("--demo-seulement");
const days = Number(arg("days") ?? 7);
if (!Number.isInteger(days) || days < 1 || days > 30) {
  console.error("--days : un nombre de jours entre 1 et 30");
  process.exit(1);
}
// Le dernier jour rempli : aujourd'hui à Paris (l'heure réelle n'est lue qu'ici, puis passée à l'API par une horloge injectée).
const today = arg("today") ? parseDay(arg("today")!) : parisDay(Date.now());
if (today === null || today === undefined) {
  console.error("--today : une date AAAA-MM-JJ");
  process.exit(1);
}

// Lot R14 : une base distante (Turso) s'écrit en clair, avec `--distant`.
if (target.kind === "turso") exigerDistant(target.url, process.argv, "recette:seed écrit des joueurs fictifs (des milliers de lignes lues, des centaines écrites).");

// SQLite (`node:sqlite`, Node 22) n'est chargé que pour une base locale : contre Turso, le script tourne aussi sur un Node plus ancien.
// Lot R14 : `--mesure` (base **locale** `file:` seulement) compte les lignes lues et écrites de ce passage (`src/comptage.ts`) et les affiche à la fin.
const mesure = process.argv.includes("--mesure");
if (mesure && (target.kind !== "turso" || !estLocale(target.url))) {
  console.error("recette:seed --mesure : une base libSQL locale (TURSO_DATABASE_URL=file:/chemin/recette.db) est nécessaire — jamais Turso.");
  process.exit(1);
}
let compte: ClientCompte | null = null;
let db: SqlDb;
if (target.kind === "turso") {
  if (mesure) {
    const ouverte = await openLibsql({ url: target.url, authToken: target.authToken, comptage: true });
    compte = ouverte.compte;
    db = ouverte;
  } else db = await openLibsql({ url: target.url, authToken: target.authToken });
} else db = (await import("../src/node-sqlite")).openSqlite(target.path);
console.log(`base de recette : ${target.kind === "turso" ? new URL(target.url.replace(/^libsql:/, "https:")).hostname : target.path} · ${days} jour(s) jusqu'au ${formatDay(today)}`);
// La base répond-elle ? Sinon chaque course serait refusée (erreur 500) sans dire pourquoi.
try {
  await db.first("SELECT 1 AS ok");
} catch (e) {
  console.error(`recette:seed : la base de recette ne répond pas (adresse ou jeton faux ?) — ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}

// Lot R14 : `recette:seed` n'écrit que ce qui manque (src/recetteSeed.ts). Un marqueur par segment (courses de Track d'un jour, essai de Jump du jour, classement d'un jour, « Démo » du
// jour) dans `meta` ; un segment déjà fait, de la génération de données courante et du même contenu, est sauté. `--refaire` ignore les marqueurs (tout est rejoué, comme avant le lot).
await ensureSchemaOn(db);
const refaire = process.argv.includes("--refaire");
const marqueurs = await lireMarqueurs(db);
const aFaire = (segment: string, empreinte: string) => refaire || marqueurs.etat(segment, empreinte) !== "fait";
let saut = 0;

// Lot TCG11 : les temps de campagne faits sur un tracé qui a changé sont effacés (recette seulement ; une fois la campagne publiée, plus aucun circuit ne change).
const purges = await purgerTempsDeCampagneChanges(db, marqueurs);
if (purges) console.log(`campagne : temps de la recette effacés pour ${purges} circuit(s) au tracé changé`);
const purgesJump = await purgerTempsDeCampagneJumpChanges(db, marqueurs);
if (purgesJump) console.log(`campagne de Jump : temps et étoiles de la recette effacés pour ${purgesJump} niveau(x) changé(s)`);

// Les niveaux figés de DailyJump du dépôt (les mêmes que ceux de l'image du serveur).
const levelsDir = new URL("../../jump/public/levels/", import.meta.url);
const frozen: Record<string, unknown> = {};
for (const f of readdirSync(levelsDir).sort()) {
  const date = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1];
  if (date) frozen[date] = JSON.parse(readFileSync(new URL(f, levelsDir), "utf8"));
}

let clock = 0;
const api = createApi({ db, now: () => clock, demoPlayers: true, allowCopies: true, limits: { windowMs: 600_000, perClient: 1e9, perPlayer: 1e9 } });
const submit = async (body: unknown) => {
  const res = await api.handle(new Request("http://recette.local/api/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
};

const started = Date.now();
let total = 0;
for (let day = today - days + 1; day <= today && !demoSeulement; day++) {
  const date = formatDay(day);
  const segment = `track:${date}`;
  const empreinte = empreinteDuSeed();
  if (!aFaire(segment, empreinte)) {
    saut++;
    console.log(`${date} : déjà fait (marqueur ${segment})`);
    continue;
  }
  const circuit = dailyCircuit(day);
  // Même tirage que l'historique de démonstration (graine propre au jour) : 8 à 15 pilotes, niveaux variés.
  const rng = new Rng(mixSeed(day, 0x11d3));
  const wanted = 8 + rng.int(8);
  const names = rng.shuffle(FICTIONAL_NAMES);
  let accepted = 0;
  let refused = 0;
  for (let p = 0; p < names.length && accepted < wanted; p++) {
    const skill = (rng.int(1000) / 1000) ** 1.3;
    let run: { code: string; finishMs: number } | null = null;
    for (let attempt = 0; attempt < 4 && !run; attempt++) {
      const style = styleFor(Math.min(1, skill + attempt * 0.12));
      run = runFictional(circuit.track, { ...style, wobble: style.wobble / (1 + attempt) }, mixSeed(day, p * 31 + attempt));
    }
    if (!run) continue;
    // Midi à Paris, une seconde par pilote : le jour est ouvert, et l'ordre d'arrivée est stable.
    clock = parisDayStart(day) + 12 * HOUR_MS + (p + 1) * 1000;
    const res = await submit({ playerId: fictionalId(names[p]!), name: names[p]!, date, replay: run.code });
    if (res.status === 200) accepted++;
    else {
      refused++;
      if (refused === 1) console.log(`  ${date} : refus du serveur (${res.status} ${String(res.body.error ?? "")}) — la course ne compte pas`);
    }
  }
  total += accepted;
  console.log(`${date} : ${accepted} pilote(s) classé(s)${refused ? `, ${refused} refus` : ""}`);
  if (!refused) await marqueurs.poser(segment, empreinte);
}
console.log(`\n${total} temps envoyés par createApi (rejoués par le serveur) en ${((Date.now() - started) / 1000).toFixed(0)} s.`);

// DailyJump : les joueurs fictifs du jour courant.
const jumpStarted = Date.now();
const dateDuJour = formatDay(today);
const segmentJump = `jump:${dateDuJour}`;
const empreinteJump = empreinteDuSeed(JSON.stringify(frozen[dateDuJour] ?? null));
let jumps = 0;
if (!demoSeulement) {
  if (!aFaire(segmentJump, empreinteJump)) {
    saut++;
    console.log(`DailyJump ${dateDuJour} : déjà fait (marqueur ${segmentJump})`);
  } else {
    let refusJump = 0;
    jumps = await seedJumpDays({
      db,
      frozen,
      days: [today],
      onDay: (d) => {
        refusJump += d.refused;
        console.log(`DailyJump ${d.date} : ${d.accepted} joueur(s) classé(s), ${d.lives} vie(s) gardée(s) (morts rejouées)${d.refused || d.firstError ? `, ${d.refused} refus (${d.firstError}) — l'essai ne compte pas` : ""}`);
      },
    });
    if (!refusJump) await marqueurs.poser(segmentJump, empreinteJump);
    console.log(`${jumps} essais DailyJump envoyés par createApi (rejoués par le serveur) en ${((Date.now() - jumpStarted) / 1000).toFixed(0)} s.`);
  }
}

// Lot TP : Tower, le 3ᵉ jeu. Des joueurs « Démo … » envoient de **vraies parties scriptées** (rejouées par le serveur, par le vrai `createApi`) sur le jour courant, pour que l'onglet « Tower » du
// classement et la cartouche aient de quoi s'afficher. **Seulement si Tower est `on` sur cette recette** : l'interrupteur est à Nathan (`/admin/` › Jeux), le seed ne le change jamais ; `off` ou
// `preview` (les parties d'un aperçu sont rangées à part, jamais publiques) : sauté, dit en clair. Un marqueur par jour, comme les autres segments (lot R14).
if (!demoSeulement && today >= PREMIER_JOUR_TOWER) {
  const segmentTower = `tower:${dateDuJour}`;
  const empreinteTower = empreinteDuSeed(`tower s${TOWER_SIM_VERSION} g${TOWER_GENERATOR_VERSION}`);
  if (!aFaire(segmentTower, empreinteTower)) {
    saut++;
    console.log(`Tower ${dateDuJour} : déjà fait (marqueur ${segmentTower})`);
  } else {
    clock = parisDayStart(today) + 12 * HOUR_MS;
    const get = async (chemin: string) => {
      const res = await api.handle(new Request(`http://recette.local${chemin}`));
      return { status: res.status, body: (await res.json()) as Record<string, any> };
    };
    const jourTower = await get(`/api/tower/day/${dateDuJour}`);
    if (jourTower.status !== 200) {
      console.log(`Tower ${dateDuJour} : sauté (${jourTower.status} ${String(jourTower.body.error ?? "")} — Tower n'est pas \`on\` sur cette recette ; l'interrupteur est à l'éditeur)`);
    } else {
      const towerStarted = Date.now();
      const R = await chargerRapier();
      const contenu = dailyTower(today, jourTower.body.generatorVersion, jourTower.body.tirage);
      const noms = new Rng(mixSeed(today, 0x70e3)).shuffle(FICTIONAL_NAMES).slice(0, 8);
      let acceptes = 0;
      let refusTower = 0;
      for (let i = 0; i < noms.length; i++) {
        // Des parties différentes (rotations et décalages tirés du joueur), jamais « intelligentes » : de vraies rediffusions de hauteurs variées.
        const choix: Placement[] = Array.from({ length: 40 }, (_, k) => ({ rot: (i + k) % 4, dx: ((i * 3 + k * 2) % 5) - 2 }));
        const { partie, code } = jouerScripte(R, contenu, choix);
        partie.dispose();
        clock = parisDayStart(today) + 12 * HOUR_MS + (i + 1) * 1000;
        const res = await api.handle(
          new Request("http://recette.local/api/tower/submit", { method: "POST", headers: { "Content-Type": "application/json", "X-Player-Id": fictionalId(noms[i]!) }, body: JSON.stringify({ replay: code, name: noms[i] }) }),
        );
        const corps = (await res.json()) as Record<string, unknown>;
        if (res.status === 200) acceptes++;
        else {
          refusTower++;
          if (refusTower === 1) console.log(`  Tower ${dateDuJour} : refus du serveur (${res.status} ${String(corps.error ?? "")}) — la partie ne compte pas`);
        }
      }
      if (!refusTower) await marqueurs.poser(segmentTower, empreinteTower);
      console.log(`Tower ${dateDuJour} : ${acceptes} joueur(s) classé(s) (parties scriptées rejouées par le serveur) en ${((Date.now() - towerStarted) / 1000).toFixed(0)} s${refusTower ? `, ${refusTower} refus` : ""}.`);
    }
  }
}

// Lot K4f : les jeux neufs qui ont écrit leur module d'essais (`<code>-essais.ts`, généré dans `essais.generated.ts`) : même principe que Tower, **sans qu'aucun script ne porte leur nom**. Seulement si le jeu est
// `on` (un jeu `off` ou en aperçu : sauté, dit en clair). Une partie par variante du module, jouée par un joueur « Démo … » (les entrées de deux joueurs ne sont jamais les mêmes).
for (const f of FICHES_SERVEUR.filter((x) => ESSAIS_DES_JEUX_NEUFS[x.id] !== undefined)) {
  const essais = ESSAIS_DES_JEUX_NEUFS[f.id]!;
  if (demoSeulement || today < parseDay(f.premierJour)!) continue;
  const segment = `${f.id}:${dateDuJour}`;
  const empreinte = empreinteDuSeed(`${f.id} ${f.versions.sim} ${f.versions.generateur} v${essais.variantes}`);
  if (!aFaire(segment, empreinte)) {
    saut++;
    console.log(`${f.id} ${dateDuJour} : déjà fait (marqueur ${segment})`);
    continue;
  }
  clock = parisDayStart(today) + 12 * HOUR_MS;
  const jourDuJeu = await api.handle(new Request(`http://recette.local/api/${f.id}/day/${dateDuJour}`));
  const corpsJour = (await jourDuJeu.json()) as Record<string, any>;
  if (jourDuJeu.status !== 200) {
    console.log(`${f.id} ${dateDuJour} : sauté (${jourDuJeu.status} ${String(corpsJour.error ?? "")} — le jeu n'est pas \`on\` sur cette recette ; l'interrupteur est à l'éditeur)`);
    continue;
  }
  const debut = Date.now();
  const noms = new Rng(mixSeed(today, 0x6e75)).shuffle(FICTIONAL_NAMES).slice(0, Math.min(8, essais.variantes));
  let acceptes = 0;
  let refus = 0;
  for (let i = 0; i < noms.length; i++) {
    const partie = essais.partie(today, { simVersion: corpsJour.simVersion, generatorVersion: corpsJour.generatorVersion }, i);
    clock = parisDayStart(today) + 12 * HOUR_MS + (i + 1) * 1000;
    const res = await api.handle(
      new Request(`http://recette.local/api/${f.id}/submit`, { method: "POST", headers: { "Content-Type": "application/json", "X-Player-Id": fictionalId(noms[i]!) }, body: JSON.stringify({ replay: partie.rediffusion, name: noms[i] }) }),
    );
    const corps = (await res.json()) as Record<string, unknown>;
    if (res.status === 200) acceptes++;
    else {
      refus++;
      if (refus === 1) console.log(`  ${f.id} ${dateDuJour} : refus du serveur (${res.status} ${String(corps.error ?? "")}) — la partie ne compte pas`);
    }
  }
  if (!refus) await marqueurs.poser(segment, empreinte);
  console.log(`${f.id} ${dateDuJour} : ${acceptes} joueur(s) classé(s) (parties scriptées rejouées par le serveur) en ${((Date.now() - debut) / 1000).toFixed(0)} s${refus ? `, ${refus} refus` : ""}.`);
}

// Lot I3 : les joueurs du classement du jour (avant « Démo » : son rang du jour se lit parmi eux).
// `--demo-seulement` les saute (les e2e du portail, en quelques secondes) sauf avec `--classement` (les e2e du classement du jour).
// Lot R14 : jour par jour, et seulement ceux qui manquent. Les joueurs ne sont effacés puis recréés que si le contenu d'un jour déjà écrit a changé (versions, format).
if (!demoSeulement || process.argv.includes("--classement")) {
  const classementStarted = Date.now();
  const fenetre = Array.from({ length: CLASSEMENT_DEMO_JOURS }, (_, i) => today - CLASSEMENT_DEMO_JOURS + 1 + i);
  const empreinteDe = (d: number) => empreinteDuSeed(JSON.stringify(frozen[formatDay(d)] ?? null)); // propre au jour : la fenêtre glisse sans rien périmer
  const manquants = fenetre.filter((d) => aFaire(`classement:${formatDay(d)}`, empreinteDe(d)));
  const perimes = fenetre.some((d) => marqueurs.etat(`classement:${formatDay(d)}`, empreinteDe(d)) === "perime");
  if (!manquants.length) {
    saut++;
    console.log("Classement du jour (lot I3) : déjà fait pour les trois jours");
  } else {
    const classement = await seedClassementDemo({ db, frozen, today, seulement: refaire || perimes ? undefined : manquants, repartir: refaire || perimes });
    if (!classement.refus.length) for (const d of fenetre) await marqueurs.poser(`classement:${formatDay(d)}`, empreinteDe(d));
    console.log(
      `Classement du jour (lot I3) : ${classement.joueurs} joueurs de démonstration (${classement.effaces} effacés puis recréés ; jours écrits : ${(refaire || perimes ? fenetre : manquants).map(formatDay).join(", ")}) — ${classement.track} course(s) Track, ${classement.jump} essai(s) Jump rejoués par le serveur en ${((Date.now() - classementStarted) / 1000).toFixed(0)} s${classement.refus.length ? `, ${classement.refus.length} refus (${classement.refus[0]}) — ne comptent pas` : ""}.`,
    );
  }
}

// Lot I2 : le joueur de démonstration du portail (après les autres : son rang du jour se lit parmi eux).
// Lot R14 : une fois par jour (sa série de 5 jours dépend de la date : il est recréé quand le jour change, pas à chaque passage). S'il manque (profil supprimé depuis le panneau), il est recréé.
const segmentDemo = `demo:${dateDuJour}`;
const empreinteDemo = empreinteDuSeed(JSON.stringify(frozen[dateDuJour] ?? null));
const demoPresent = marqueurs.etat(segmentDemo, empreinteDemo) === "fait" && !!(await db.first("SELECT 1 AS x FROM players WHERE id = ?", [DEMO_JOUEUR_ID]));
if (!refaire && demoPresent) {
  saut++;
  console.log(`Joueur de démonstration « Démo » : déjà à jour pour ${dateDuJour} (marqueur ${segmentDemo})`);
} else {
  const demoStarted = Date.now();
  const demo = await seedPortailDemo({ db, frozen, today });
  await marqueurs.poser(segmentDemo, empreinteDemo);
  console.log(
    `Joueur de démonstration « Démo » (portail, /?demo=joueur) : Garage ${demo.garage.map((t) => `${t.date} ${t.medal ?? "sans médaille"}`).join(", ") || "—"} ; Track ${demo.track.map((t) => `${t.date} ${t.medal ?? "sans médaille"}`).join(", ")} ; Jump ${demo.jump.map((j) => j.date).join(", ") || "—"} ; ${demo.morts} mort(s) aujourd'hui — ${((Date.now() - demoStarted) / 1000).toFixed(0)} s.`,
  );
}
// Lot F2 : les amis de « Démo » (5, dont 3 réciproques et 1 qui n'a pas joué aujourd'hui), par le vrai `createApi`. « Démo » (effacé puis recréé chaque jour) et les joueurs du classement (recréés quand
// leur contenu change) perdent leurs amitiés avec leur profil : ce passage constate (une lecture indexée) et ne recrée que ce qui manque ; rien d'écrit quand « Démo » a déjà ses amis.
const amisDemo = await seedAmisDemo({ db, today });
if (amisDemo.deja) console.log("Amis de « Démo » (lot F2) : déjà là (rien d'écrit)");
else if (!amisDemo.amis.length) console.log("Amis de « Démo » (lot F2) : sautés (« Démo » ou les joueurs du classement n'existent pas encore sur cette base)");
else console.log(`Amis de « Démo » (lot F2) : ${amisDemo.amis.length} ami(s), dont ${amisDemo.reciproques.length} réciproque(s)${amisDemo.absent ? `, et un qui n'a pas joué aujourd'hui (${amisDemo.absent})` : " (aucun pilote de l'historique sans résultat aujourd'hui)"}.`);
// Lot C1 : trois retours de joueurs (dont un avec la réponse de l'éditeur à lire dans « Mes messages »), par le vrai `createApi` ; constate d'abord (une lecture indexée), n'écrit rien s'ils sont là.
const retoursDemo = await seedRetoursDemo({ db, today });
if (retoursDemo.deja) console.log("Retours de la recette (lot C1) : déjà là (rien d'écrit)");
else if (!retoursDemo.crees) console.log("Retours de la recette (lot C1) : sautés (« Démo » n'existe pas encore sur cette base)");
else console.log(`Retours de la recette (lot C1) : ${retoursDemo.crees} retour(s), dont un avec la réponse de l'éditeur.`);
// Lot C1, partie B : quatre joueurs avec une image (par le vrai `createApi`) ; constate d'abord, n'écrit rien s'il y en a déjà.
const avatarsDemo = await seedAvatarsDemo({ db, today });
if (avatarsDemo.deja) console.log("Images de la recette (lot C1) : déjà là (rien d'écrit)");
else if (!avatarsDemo.crees) console.log("Images de la recette (lot C1) : sautées (« Démo » n'existe pas encore sur cette base)");
else console.log(`Images de la recette (lot C1) : ${avatarsDemo.crees} joueur(s) avec une image.`);
// Lot C1, partie C : trois groupes (dont un à moins de 3 classés), par le vrai `createApi` ; constate d'abord, n'écrit rien s'il y en a déjà.
const groupesDemo = await seedGroupesDemo({ db, today });
if (groupesDemo.deja) console.log("Groupes de la recette (lot C1) : déjà là (rien d'écrit)");
else if (!groupesDemo.crees) console.log("Groupes de la recette (lot C1) : sautés (« Démo » ou les joueurs du classement n'existent pas encore sur cette base)");
else console.log(`Groupes de la recette (lot C1) : ${groupesDemo.crees} groupe(s), dont un à moins de 3 classés.`);
if (saut) console.log(`\n${saut} segment(s) déjà faits, sautés (rien d'écrit pour eux ; --refaire pour tout rejouer).`);

// Lot N2 : **deux nouveautés publiées et aucun message actif** (la ligne « Nouveautés » de l'accueil et la page /nouveautes/ ont de quoi s'afficher sur la recette). Dates d'avant tout vrai
// contenu ; relancer ne crée aucun doublon et ne touche ni à une vraie nouveauté ni à un message en cours (un message de recette s'éteint tout seul).
const nouveautes = await semerNouveautes(db, Date.now());
console.log(`Nouveautés (lot N2) : ${nouveautes.creees} créée(s) sur 2 (aucun message en direct n'est posé).`);

// Lot R14 : le bilan du passage (avec `--mesure`, base locale) — ce que Turso facturerait, en estimation basse (src/comptage.ts).
if (compte) {
  const c = compte.comptage;
  console.log(`\nMESURE — ${c.instructions} instructions (dont ${c.enLot} en lot) · lignes lues ≈ ${compte.lues()} (parcourues ${c.parcourues} + renvoyées ${c.renvoyees}) · lignes écrites ${c.ecrites} (hors lots)`);
  for (const l of plusCouteuses(c, 8)) console.log(`  ${String(l.parcourues + l.renvoyees).padStart(7)} lues · ${String(l.ecrites).padStart(5)} écrites · ${String(l.appels).padStart(5)} appels · ${l.sql.slice(0, 110)}`);
}
