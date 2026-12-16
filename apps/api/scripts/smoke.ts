// Essai de bout en bout d'une API en marche (CI : l'image Docker contre un serveur libSQL ; poste local) :
//   npm run smoke -w @cdj/api -- http://localhost:8080 [--origin https://nathan-te.github.io]
// Santé, circuit du jour (généré par la première requête), un temps du jour rejoué par le serveur, classement, fantôme, Salon (maintenant,
// envoi, classement). **Crée un joueur « Fumée »** : à ne pas lancer contre la vraie base de production.
// Lot P0 (plateforme) : DailyJump (`/api/jump/info`, `/api/jump/day/<aujourd'hui>` calculé par le serveur et égal à celui du jeu, chaque jour
// figé de l'image servi depuis son fichier) ; lecture seule.
// Lot P1 : DailyJump classé. Le joueur d'essai envoie **la preuve de l'auteur** du niveau du jour (fichier figé du dépôt s'il y en a un, sinon
// `dailyLevel`, la règle du jeu) : le serveur la rejoue, rend le temps de l'auteur, sans mort, son rang ; le classement le montre ; une autre
// version est refusée (409). **Garde-fou** : un serveur `production` (`/api/jump/info`) n'est accepté qu'en local (l'image de la CI) ; une
// adresse distante de production est refusée avant toute écriture (les workflows ne lancent déjà `smoke` que contre la recette ou la CI).
// Lot P3 : les morts de tout le monde. Le joueur d'essai envoie un lot de vies (des morts d'essais fictifs du niveau du jour) et une vie forgée
// (en-tête incohérent : un point de passage absent) : le lot est accepté, la vie forgée écartée seule ; la carte des morts et l'échantillon du
// carnage répondent ; un inconnu est refusé (404). Relancé sur la même base, un autre joueur « Fumée » : rien ne s'accumule de façon gênante
// (30 morts au plus chacun).
// Lot P4 : **`--lecture-seule`**, la vérification de la production après chaque déploiement (`production.yml`) : des GET seulement, sans
// identifiant de joueur, **rien n'est jamais écrit** (`smokeRead.ts`) ; c'est **le seul mode permis contre la production**. Options :
// `--environnement production` (ce que `/api/jump/info` doit dire), `--resume <fichier>` (le résumé du run, Markdown), `--retour <commande>`
// (la commande de retour arrière à copier, écrite dans le résumé en cas d'échec). Le mode complet vérifie aussi la lecture regroupée.
//   npm run smoke -w @cdj/api -- https://<API> --lecture-seule --environnement production
//   lot R8 : `--vide` ajoute la vérification d'après la remise à zéro du lancement (aucun classé, génération annoncée), sur l'adresse du service
//   npm run smoke -w @cdj/api -- https://recette.playdujour.com --lecture-seule --environnement recette --par-hosting --joueur-demo   (lot I3 : le cache de Hosting)
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { bestPilotRun, dailyCircuit, encodeReplay, formatDay, parseDay, runPilot, salonCircuit } from "@cdj/sim";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, dailyLevel, declareFrozenGenerators, decodeReplay, demoAttempts, encodeReplay as encodeJump, jumpMedalFor, lifeReplay, repriseParPhase, replayAttempt } from "@cdj/jump-sim";
import { dailyTower, PREMIER_JOUR_TOWER } from "@cdj/tower-sim";
import { FICHES_SERVEUR } from "../src/fiches.generated";
import { ESSAIS_DES_JEUX_NEUFS } from "./essais.generated";
import { chargerRapier } from "@cdj/tower-sim/rapier";
import { jumpDailyOf } from "../src/jump";
import { GRAINES_MORTS_MAX, GRAINE_MORTS, mortsFictives } from "./mortsFictives";
import { jouerScripte } from "./tower-aide";
import { DEMO_JOUEUR_ID } from "../src/portailDemo";
import { readOnlySmoke, smokeRefusal, smokeSummary, varyParHosting, verifierVide } from "./smokeRead";
import { exigerDistant } from "../src/distant";
import { fetchFiable, lireJson } from "./appelFiable";

const base = (process.argv[2] ?? "http://localhost:8080").replace(/\/+$/, "");
const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const origin = option("--origin");
/** `fetch` qui réessaie un refus passager de l'infrastructure (voir `appelFiable.ts`). */
const fiable = (u: string, i?: RequestInit) => fetchFiable((a, b) => fetch(a, b), u, i, { journal: (l) => console.log(l) });
const readOnly = process.argv.includes("--lecture-seule");
// Lot R14 : le mode complet écrit (des joueurs « Fumée » dans la base du serveur visé) : contre un serveur déployé, `--distant` le dit en clair. Le mode lecture seule n'écrit rien.
if (!readOnly) exigerDistant(base, process.argv, "smoke crée des joueurs « Fumée » et leurs résultats dans la base du serveur visé.");

// Lot P4 : la vérification en lecture seule (production comprise) : aucune écriture, puis la sortie.
// Lot I3 : `--par-hosting` (à lancer sur l'adresse de Firebase Hosting, jamais sur Cloud Run en direct) ajoute la vérification du cache : le portail
// rend la même adresse en version publique et en version personnelle (`Vary: X-Player-Id`), et Hosting doit les distinguer. `--joueur-demo` (recette
// seulement : `--environnement recette`) lit avec l'identifiant connu du joueur de démonstration pour constater qu'il reçoit son état ; sans lui,
// un identifiant inventé (rien n'est créé : la lecture rend 404 `unknown_player`).
if (readOnly) {
  const parHosting = process.argv.includes("--par-hosting");
  const demo = process.argv.includes("--joueur-demo");
  if (demo && option("--environnement") !== "recette") {
    console.error("--joueur-demo : le joueur de démonstration n'existe qu'en recette (--environnement recette)");
    process.exit(1);
  }
  const checks = await readOnlySmoke(base, (u, i) => fiable(u, i), { expectEnvironment: option("--environnement"), origin });
  // Lot R8 : après la remise à zéro du lancement, la base est vide (à lancer sur l'adresse du service, pas sur celle de Hosting).
  if (process.argv.includes("--vide")) checks.push(...(await verifierVide(base, (u, i) => fiable(u, i))));
  if (parHosting) checks.push(...(await varyParHosting(base, (u, i) => fiable(u, i), { joueur: demo ? DEMO_JOUEUR_ID : undefined })));
  for (const c of checks) console.log(`${c.ok ? "✓" : "✗"} ${c.label} — ${c.route} ${c.status}${c.detail ? ` — ${c.detail}` : ""}`);
  const failedChecks = checks.filter((c) => !c.ok).length;
  const summary = option("--resume");
  const target = option("--environnement") === "production" ? "de la production" : "en lecture seule";
  if (summary) appendFileSync(summary, smokeSummary(base, checks, option("--retour") ?? null, target));
  console.log(failedChecks ? `\n${failedChecks} vérification(s) en échec` : "\nTout est bon (lecture seule : rien n'a été écrit).");
  process.exit(failedChecks ? 1 : 0);
}

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; body: any; ms: number; headers: Headers }> {
  const t0 = performance.now();
  const res = await fiable(base + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(origin ? { Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await lireJson(res, method, base + path), ms: Math.round(performance.now() - t0), headers: res.headers };
}

let failed = 0;
function check(label: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed++;
}

const player = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
// Un pseudo appartient à son premier propriétaire (lot 30) : chaque exécution prend le sien, pour qu'on puisse relancer l'essai sur la même base.
// Run « Mettre en production » du 06/11/2026 : quatre chiffres (9 000 pseudos) finissent par retomber sur le pseudo d'un passage précédent, que la base de la recette garde (409 `name_taken`, et tout le smoke en cascade) :
// huit caractères tirés au hasard (36 puissance 8, soit 2,8 · 10^12), pour 13 caractères en tout (la limite est de 20).
const NAME = `Fumée${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("")}`;

// Garde-fou (lot P1, lot P4) : le mode complet jamais contre la production (sauf l'image lancée en local par la CI, contre son propre sqld) ;
// contre la production, seul `--lecture-seule` est permis (`smokeRefusal`, testé).
const where = await call("GET", "/api/jump/info").catch(() => null);
const refusal = smokeRefusal({ base, environment: typeof where?.body?.environment === "string" ? where.body.environment : null, readOnly });
if (refusal) {
  console.error(refusal);
  process.exit(1);
}

const health = await call("GET", "/api/health");
check("santé : base joignable, SALON_MINUTES absente", health.status === 200 && health.body.ok && health.body.db === "ok" && health.body.salonOverride === false, JSON.stringify(health.body));
if (origin) check(`CORS : ${origin} autorisée`, health.headers.get("access-control-allow-origin") === origin || health.headers.get("access-control-allow-origin") === "*");

const date: string = health.body.today;
const day = parseDay(date)!;
const info = await call("GET", `/api/day/${date}`);
check("circuit du jour servi (généré à la première requête, gardé en base)", info.status === 200 && !!info.body.trackId, `${info.ms} ms`);
const again = await call("GET", `/api/day/${date}`);
check("deuxième lecture : lu en base, plus de génération", again.body.trackId === info.body.trackId && again.ms < Math.max(300, info.ms), `${again.ms} ms`);

const circuit = dailyCircuit(day);
// Lot R9 : les classements refusent les copies (409 `replay_copy`). Le smoke tourne aussi sur la recette, dont la base garde les courses des passages
// d'avant : le joueur d'essai court d'une adhérence **tirée au hasard** à chaque passage (une autre course, donc d'autres entrées), jamais celle d'un passage précédent.
const gripAleatoire = () => Math.round((0.55 + Math.random() * 0.4) * 10_000) / 10_000;
// PR « Jours figés » #317 (09/11/2026) : certains circuits (un mur roulable, lot 58) ne se finissent que sur la paroi : le premier essai qui finit, sans la paroi puis sur elle (`wall`) ; le smoke ne doit jamais échouer sur le
// hasard du circuit du jour ou de la session du Salon (il fait partie de « Mettre en production »).
const premierQuiFinit = (track: Parameters<typeof runPilot>[0], grips: number[]) => {
  for (const wall of [false, true]) for (const grip of grips) {
    const r = runPilot(track, { grip, wall });
    if (r.valid) return r;
  }
  return null;
};
const run = premierQuiFinit(circuit.track, [gripAleatoire(), gripAleatoire(), gripAleatoire(), 0.9, 0.8]) ?? runPilot(circuit.track, { grip: 0.9 });
check("le pilote local finit le circuit du jour", run.valid && circuit.track.id === info.body.trackId);
const tcopy = await call("POST", "/api/submit", { playerId: player, name: NAME, date, replay: encodeReplay(circuit.authorReplay) });
check("DailyTrack : la copie de la rediffusion de l'auteur (le pilote) est refusée (409 replay_copy)", tcopy.status === 409 && tcopy.body.error === "replay_copy", `${tcopy.status} ${JSON.stringify(tcopy.body)}`);
const sub = await call("POST", "/api/submit", { playerId: player, name: NAME, date, replay: encodeReplay(run.replay) });
// Lot R12 : en cas de refus, le statut et le code d'erreur (jamais d'identifiant) — un « undefined ms » seul ne disait pas pourquoi (recette, run 40522211852).
check("temps du jour accepté, rejoué par le serveur", sub.status === 200 && sub.body.ms === run.finishMs && sub.body.rank >= 1, sub.status === 200 ? `${sub.body.ms} ms (pilote : ${run.finishMs} ms), ${sub.ms} ms de requête` : `${sub.status} ${sub.body.error ?? ""}, ${sub.ms} ms de requête`);
const taken = await call("GET", `/api/name?name=${encodeURIComponent(NAME.toUpperCase())}`);
check("pseudo réservé : le même, en majuscules, est pris (et rien d'autre n'est dit)", taken.status === 200 && taken.body.available === false && Object.keys(taken.body).every((k) => k === "available" || k === "suggestions"));
const mine = await fiable(`${base}/api/me`, { headers: { "X-Player-Id": player } });
const profile = (await lireJson(mine, "GET", `${base}/api/me`)) as any;
check("profil du joueur (identifiant en en-tête) : pseudo, temps du jour avec rediffusion, statistiques", mine.status === 200 && profile.name === NAME && profile.best?.ms === run.finishMs && profile.best?.replay === encodeReplay(run.replay) && profile.stats?.days === 1);
const board = await call("GET", `/api/day/${date}/leaderboard?player=${player}`);
check("classement du jour : le joueur y est", board.status === 200 && board.body.me?.name === NAME);
const ghost = await call("GET", `/api/day/${date}/ghost?kind=first`);
check("fantôme du premier servi", ghost.status === 200 && typeof ghost.body.replay === "string");
// Lot R9 : une course classée (le fantôme du premier est téléchargeable) renvoyée telle quelle sous un autre identifiant est refusée (le joueur n'est même pas
// créé). On renvoie la course que ce passage vient de classer, pas le premier de la base : sur la recette, le premier du jour peut venir d'un autre générateur
// (servi avant que la mise en production fige ce jour avec le code en production) et serait refusé pour sa version avant la règle des copies (28/10/2026).
const stranger = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const tghost = await fiable(`${base}/api/submit`, { method: "POST", headers: { "X-Player-Id": stranger, "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify({ name: `${NAME}Copie`, date, replay: encodeReplay(run.replay) }) });
const tghostBody = (await tghost.json().catch(() => ({}))) as { error?: string };
check("DailyTrack : une course classée renvoyée sous un autre identifiant est refusée (409 replay_copy)", tghost.status === 409 && tghostBody.error === "replay_copy", `${tghost.status} ${tghostBody.error ?? ""}`);

const now = await call("GET", `/api/salon/now?player=${player}`);
check("Salon : session en cours", now.status === 200 && Number.isInteger(now.body.session), `session ${now.body.session}`);
const salon = salonCircuit(now.body.session);
// Le pilote du générateur (celui qui fixe le temps de l'auteur et valide chaque circuit : adhérences de `PILOT_GRIPS`, paroi d'un mur roulable comprise) finit tout circuit du Salon ; une liste d'adhérences
// fixe n'en finissait pas 4 % (session 2990427 du 09/11/2026 : un mur roulable) — l'essai ne porte pas sur le pilote mais sur l'envoi d'une course valide.
const srun = bestPilotRun(salon.track) ?? premierQuiFinit(salon.track, [0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) ?? runPilot(salon.track, { grip: 0.9 });
check("le pilote local finit le circuit du Salon", srun.valid && salon.track.id === now.body.trackId);
const ssub = await call("POST", `/api/salon/${now.body.session}/submit`, { playerId: player, name: NAME, replay: encodeReplay(srun.replay) });
check("Salon : temps accepté (circuit de la session généré à ce premier envoi)", ssub.status === 200 && ssub.body.ms === srun.finishMs, `${ssub.ms} ms`);
const sboard = await call("GET", `/api/salon/${now.body.session}/board?player=${player}`);
check("Salon : classement de la session", sboard.status === 200 && sboard.body.rows?.length >= 1 && sboard.body.me?.ms === srun.finishMs);

const frozenFiles: Record<string, unknown> = {};
try {
  const dir = new URL("../../jump/public/levels/", import.meta.url);
  for (const f of readdirSync(dir)) {
    const d = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1];
    if (d) frozenFiles[d] = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
  }
} catch {
  /* sans le dépôt : le niveau généré (un jour figé ne serait alors pas le bon : le serveur le dirait, 409 version) */
}
// Lot V1 : comme le serveur et le jeu, le smoke déclare les niveaux figés d'avant le sac de thèmes (le thème d'un jour figé, et celui du premier jour du sac, en dépendent) :
// sans cela le niveau « du jeu » calculé ici ne serait pas celui du serveur.
declareFrozenGenerators(Object.fromEntries(Object.entries(frozenFiles).map(([d, f]) => [d, (f as { generatorVersion?: number }).generatorVersion as number])));

// --- DailyJump (lot P0) : l'espace /api/jump/, en lecture seule --------------------------------------------------------------
const jinfo = await call("GET", "/api/jump/info");
check(
  "DailyJump : /api/jump/info (versions, date de Paris, jours figés, environnement)",
  jinfo.status === 200 && jinfo.body.simVersion === JUMP_SIM_VERSION && jinfo.body.generatorVersion === JUMP_GENERATOR_VERSION && jinfo.body.today === date && Array.isArray(jinfo.body.frozenDays),
  JSON.stringify(jinfo.body),
);
const frozenDays: string[] = Array.isArray(jinfo.body.frozenDays) ? jinfo.body.frozenDays : [];
const jday = await call("GET", `/api/jump/day/${date}`);
const ours = frozenDays.includes(date) ? null : dailyLevel(day);
check(
  "DailyJump : niveau du jour calculé par le serveur (identifiant, empreinte, temps de l'auteur), le même que le jeu",
  jday.status === 200 && typeof jday.body.hash === "string" && (ours === null || (jday.body.id === ours.id && jday.body.hash === ours.hash && jday.body.authorTicks === ours.authorTicks)),
  `${jday.body.id} ${jday.body.hash} (${jday.body.source}), ${jday.ms} ms`,
);
const jagain = await call("GET", `/api/jump/day/${date}`);
check("DailyJump : deuxième lecture servie du cache", jagain.status === 200 && jagain.body.hash === jday.body.hash, `${jagain.ms} ms`);
// Lot JC1 : les 5 derniers jours figés passés seulement (et ceux à venir). Le contrôle de tous les jours figés est celui de `scripts/image-jours-figes.mjs` (étape suivante du job) ; les deux ensemble dépassaient les 120 lectures par adresse de DailyJump (429) dès 60 jours figés.
const jourPasses = frozenDays.filter((d) => d <= date);
for (const d of frozenDays.filter((j) => j > date || jourPasses.slice(-5).includes(j))) {
  const r = await call("GET", `/api/jump/day/${d}`);
  // « Mettre en production » fige aussi demain (freeze:days -- demain) : un jour figé à venir n'est pas encore servi (404), comme tout futur.
  if (d > date) check(`DailyJump : jour figé à venir ${d} pas encore servi`, r.status === 404, String(r.status));
  else check(`DailyJump : jour figé ${d} servi depuis son fichier (preuve rejouée)`, r.status === 200 && r.body.source === "fige", `${r.body.id} ${r.body.hash}`);
}
const jfuture = await call("GET", `/api/jump/day/${formatDay(day + 1)}`);
check("DailyJump : demain est refusé", jfuture.status === 404);

// --- DailyJump (lot P1) : un essai classé, rejoué par le serveur ------------------------------------------------------------------
const level = jumpDailyOf(day, frozenFiles);
// Lot R9 : la preuve de l'auteur est refusée (copie) ; le joueur d'essai envoie **la plus rapide des courses fictives qui arrivent**, d'une graine tirée au hasard à chaque
// passage (le smoke tourne aussi sur la recette : jamais les mêmes entrées qu'un passage précédent).
const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
let mineJ: { code: string; ticks: number; deaths: number } | null = null;
for (const a of demoAttempts(level.level, level.replay, seed, { attempts: 40, reprise: repriseParPhase(level) })) {
  if (a.end !== "arrivée") continue;
  const code = encodeJump(a.replay);
  const r = replayAttempt(level.level, a.replay, level.id);
  if (!r.finished || code === level.code || (mineJ && r.time >= mineJ.ticks)) continue;
  mineJ = { code, ticks: r.time, deaths: r.deaths.length };
}
if (!mineJ) throw new Error("aucune course fictive de DailyJump n'arrive : le smoke n'a rien à envoyer");
const monEssai = mineJ as { code: string; ticks: number; deaths: number };
const jmedal = jumpMedalFor(monEssai.ticks, level.medals);
const jbody = { levelId: level.id, simVersion: JUMP_SIM_VERSION, generatorVersion: JUMP_GENERATOR_VERSION, replay: monEssai.code };
const jcall = async (method: string, path: string, body?: unknown) => {
  const t0 = performance.now();
  const res = await fiable(base + path, {
    method,
    headers: { "X-Player-Id": player, ...(body ? { "Content-Type": "application/json" } : {}), ...(origin ? { Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: (await lireJson(res, method, base + path)) as any, ms: Math.round(performance.now() - t0), headers: res.headers };
};
check("DailyJump : le niveau du jour du serveur est celui du jeu", jday.body.id === level.id && jday.body.hash === level.hash, `${level.id} ${level.hash}`);
const jcopy = await jcall("POST", "/api/jump/submit", { ...jbody, replay: level.code });
check("DailyJump : la copie de la preuve de l'auteur est refusée (409 replay_copy)", jcopy.status === 409 && jcopy.body.error === "replay_copy", `${jcopy.status} ${JSON.stringify(jcopy.body)}`);
const jsub = await jcall("POST", "/api/jump/submit", jbody);
check(
  "DailyJump : essai du jour accepté, rejoué par le serveur (son temps et ses morts, pas ceux d'un envoi), rang rendu",
  jsub.status === 200 && jsub.body.ticks === monEssai.ticks && jsub.body.deaths === monEssai.deaths && jsub.body.medal === jmedal && jsub.body.rank >= 1 && jsub.body.participants >= jsub.body.rank,
  `${jsub.status} ${jsub.body.ticks} pas, rang ${jsub.body.rank}/${jsub.body.participants}, ${jsub.ms} ms`,
);
const jboard = await jcall("GET", `/api/jump/day/${date}/board`);
check(
  "DailyJump : classement du jour, la ligne du joueur d'essai (même rang)",
  jboard.status === 200 && jboard.body.me?.name === NAME && jboard.body.me?.ticks === monEssai.ticks && jboard.body.me?.rank === jsub.body.rank && jboard.body.top.length >= 1,
  `${jboard.body.participants} classé(s), ${jboard.ms} ms`,
);
const jold = await jcall("POST", "/api/jump/submit", { ...jbody, generatorVersion: JUMP_GENERATOR_VERSION + 1 });
check("DailyJump : une autre version est refusée (409, « nouvelle version »)", jold.status === 409 && jold.body.error === "version");
// Avant-hier, pas hier : pendant les 10 minutes de grâce après minuit de Paris (`JUMP_GRACE_MS`), hier est encore ouvert — le smoke prenait hier et échouait
// chaque nuit à 00 h 00-00 h 10 (CI de la PR 133, `api-image` et `deploy`). Avant-hier est fermé à toute heure : `day_closed`.
const jtwoDaysAgo = await jcall("POST", "/api/jump/submit", { ...jbody, levelId: `jour-${formatDay(day - 2)}-g${JUMP_GENERATOR_VERSION}` });
check("DailyJump : un jour passé est refusé (409, classement figé)", jtwoDaysAgo.status === 409 && jtwoDaysAgo.body.error === "day_closed", JSON.stringify(jtwoDaysAgo.body));

// --- DailyJump (lot P2) : le fantôme du premier et le profil DailyJump ----------------------------------------------------------
const jghost = await jcall("GET", `/api/jump/day/${date}/ghost/first`);
const firstRow = jboard.body.top?.[0];
check(
  "DailyJump : fantôme du premier (la rediffusion du premier du classement, versions du jeu)",
  jghost.status === 200 &&
    typeof jghost.body.replay === "string" &&
    jghost.body.replay.length > 0 &&
    jghost.body.name === firstRow?.name &&
    jghost.body.ticks === firstRow?.ticks &&
    jghost.body.simVersion === JUMP_SIM_VERSION &&
    jghost.body.mine === (firstRow?.name === NAME),
  `${jghost.status} premier « ${String(jghost.body.name)} », ${String(jghost.body.ticks)} pas, ${jghost.ms} ms`,
);
// Lot R9 : une course classée renvoyée sous un autre identifiant est refusée — l'essai que ce passage vient de classer, pas le premier de la base (voir DailyTrack).
const jghostCopy = await fiable(`${base}/api/jump/submit`, {
  method: "POST",
  headers: { "X-Player-Id": stranger, "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) },
  body: JSON.stringify({ ...jbody, name: `${NAME}Copie` }),
});
const jghostCopyBody = (await jghostCopy.json().catch(() => ({}))) as { error?: string };
// Le code d'erreur est dit en cas de refus (jamais d'identifiant) : un « 409 » seul ne disait pas lequel (recette, run 40625315531).
check("DailyJump : une course classée renvoyée sous un autre identifiant est refusée (409 replay_copy)", jghostCopy.status === 409 && jghostCopyBody.error === "replay_copy", `${jghostCopy.status} ${jghostCopyBody.error ?? ""}`);
const jme = await jcall("GET", "/api/jump/me");
const meToday = Array.isArray(jme.body.days) ? jme.body.days.find((d: { date: string }) => d.date === date) : null;
check(
  "DailyJump : /api/jump/me rend le jour classé du joueur d'essai (temps rejoué, médaille, morts)",
  jme.status === 200 && jme.body.name === NAME && meToday?.ticks === monEssai.ticks && (meToday?.medal ?? null) === jmedal && meToday?.deaths === monEssai.deaths && jme.body.stats?.days >= 1,
  `${jme.status} ${jme.body.stats?.days} jour(s), ${jme.ms} ms`,
);

// --- DailyJump (lot P3) : les morts de tout le monde --------------------------------------------------------------------------------
// Lot D5 : tous les niveaux n'ont pas de mort dans les six essais de la première graine (2026-12-04 : `api-image` rouge) : on cherche une graine utile (au plus `GRAINES_MORTS_MAX`).
const morts = mortsFictives(level);
if (!morts) throw new Error(`aucune mort fictive de DailyJump sur ${level.id} en ${GRAINES_MORTS_MAX} graines (à partir de 0x${GRAINE_MORTS.toString(16)}) : le smoke n'a aucune vie à envoyer`);
const deathLives: string[] = morts.vies;
const fromCheckpoint = deathLives.map((c) => decodeReplay(c)).find((r) => r.start.checkpoint >= 0);
// La vie forgée reprend sur un point de passage que le niveau n'a pas : refusée par l'en-tête en v3 comme en v4. (Avant : ses sections remises à
// l'arrêt ; un niveau v4 n'en a aucune, la vie forgée était alors la vraie, comptée « duplicate ».)
const forged = fromCheckpoint ? encodeJump({ ...fromCheckpoint, start: { ...fromCheckpoint.start, checkpoint: level.level.checkpoints.length } }) : "forgée";
const livesBody = { levelId: level.id, simVersion: JUMP_SIM_VERSION, generatorVersion: JUMP_GENERATOR_VERSION, lives: [...deathLives, forged] };
const unknown = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const jstranger = await fiable(`${base}/api/jump/lives`, {
  method: "POST",
  headers: { "X-Player-Id": unknown, "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) },
  body: JSON.stringify(livesBody),
});
check("DailyJump : un inconnu ne peut pas envoyer de vies (404 unknown_player)", jstranger.status === 404 && ((await lireJson(jstranger, "POST", `${base}/api/jump/lives`)) as any).error === "unknown_player");
const jlives = await jcall("POST", "/api/jump/lives", livesBody);
const verdicts: string[] = Array.isArray(jlives.body.results) ? jlives.body.results : [];
check(
  "DailyJump : un lot de vies accepté (chaque vie rejouée), la vie forgée écartée seule",
  jlives.status === 200 && deathLives.length > 0 && jlives.body.accepted === deathLives.length && verdicts.slice(0, deathLives.length).every((v) => v === "ok") && verdicts[deathLives.length] === "invalid",
  `${jlives.status} ${jlives.body.accepted} acceptée(s) sur ${jlives.body.received}, ${jlives.body.invalid} écartée(s), ${jlives.ms} ms`,
);
const jagainLives = await jcall("POST", "/api/jump/lives", { ...livesBody, lives: deathLives });
check("DailyJump : le même lot renvoyé n'est pas compté deux fois", jagainLives.status === 200 && jagainLives.body.accepted === 0 && jagainLives.body.duplicates === deathLives.length);
const jmap = await jcall("GET", `/api/jump/day/${date}/deaths`);
check(
  "DailyJump : carte des morts du jour (tuiles agrégées, joueurs, morts)",
  jmap.status === 200 && Array.isArray(jmap.body.tiles) && jmap.body.players >= 0 && jmap.body.deaths >= 0 && jmap.body.open === true,
  `${jmap.body.players} joueur(s), ${jmap.body.deaths} mort(s), ${jmap.body.tiles?.length} tuile(s) (recalculée au plus toutes les 3 min), ${jmap.ms} ms`,
);
const jcarnage = await jcall("GET", `/api/jump/day/${date}/carnage`);
check(
  "DailyJump : échantillon du carnage (rediffusions, sans identifiant)",
  jcarnage.status === 200 && Array.isArray(jcarnage.body.lives) && jcarnage.body.simVersion === JUMP_SIM_VERSION && !JSON.stringify(jcarnage.body).includes(player),
  `${jcarnage.body.lives?.length} vie(s) de ${jcarnage.body.players} joueur(s), ${jcarnage.ms} ms`,
);

// --- Lot P4 : la lecture regroupée (classement, fantôme, carte) et ses en-têtes de cache ------------------------------------------------
const jbundle = await fiable(`${base}/api/jump/day/${date}/bundle`, { headers: { "X-Player-Id": player, ...(origin ? { Origin: origin } : {}) } });
const bundleBody = (await lireJson(jbundle, "GET", `${base}/api/jump/day/${date}/bundle`)) as any;
check(
  "DailyJump : lecture regroupée (classement avec ta ligne, fantôme, carte, profil) en une requête, jamais en cache partagé",
  jbundle.status === 200 &&
    bundleBody.board?.me?.name === NAME &&
    bundleBody.board?.participants >= 1 &&
    typeof bundleBody.ghost?.replay === "string" &&
    Array.isArray(bundleBody.deaths?.tiles) &&
    bundleBody.profile?.name === NAME &&
    /\bprivate\b/.test(jbundle.headers.get("cache-control") ?? "") &&
    /x-player-id/i.test(jbundle.headers.get("vary") ?? ""),
  `${jbundle.status} ${String(bundleBody.board?.participants)} classé(s), Cache-Control « ${String(jbundle.headers.get("cache-control"))} »`,
);

// --- Lot TP : Tower, le jeu classé à la hauteur -------------------------------------------------------------------------------------------
// Tower naît `off` (404 `game_unavailable`). Hors production (recette, serveur local), le smoke l'ouvre **comme un aperçu de PR** (l'hôte d'un canal d'aperçu, jamais accepté par la
// production) : sa partie est rangée à part (`apercu = 1`, `hidden = 1`), jamais dans un classement public. Contre la production (l'image de la CI lancée en local), on vérifie seulement que
// le jeu est fermé. **Jamais la preuve de l'auteur** : la partie jouée est une partie scriptée de `tower-aide.ts`, sans intelligence.
const environnement = typeof where?.body?.environment === "string" ? where.body.environment : "local";
const entetesTower: Record<string, string> = environnement === "production" ? {} : { "X-Forwarded-Host": "recette--pr-1-abcdef0.web.app" };
const tcall = async (method: string, path: string, body?: unknown, avecJoueur = false) => {
  const res = await fiable(base + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(origin ? { Origin: origin } : {}), ...entetesTower, ...(avecJoueur ? { "X-Player-Id": player } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: (await lireJson(res, method, base + path)) as any, headers: res.headers };
};
// Répétition du 06/11/2026 (« Mettre en production », recette-verification) : par le site (Firebase Hosting), l'hôte d'aperçu de PR ci-dessus est RÉÉCRIT par Hosting : un jeu `off` sur la recette (Cibles, jamais
// ouvert là) répond alors `404 game_unavailable`, ce qui est son bon état (« un nouveau jeu naît `off` »), pas une panne. Directement sur le service (`*.run.app`, serveur local), l'en-tête passe : un 404 y reste
// un échec. `fermeParLeSite` : cette adresse est celle d'un site ET le jeu est fermé ; le jeu est alors noté « fermé » et ses routes ne se jouent pas.
const parLeSite = !/(^|\.)run\.app$|^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(base).hostname);
const fermeParLeSite = (r: { status: number; body: any }): boolean => environnement !== "production" && parLeSite && r.status === 404 && r.body?.error === "game_unavailable";
const tinfo = await tcall("GET", "/api/tower/info");
if (environnement === "production") {
  check("Tower : fermé (`off`) sur un serveur de production : 404 game_unavailable", tinfo.status === 404 && tinfo.body.error === "game_unavailable", `${tinfo.status} ${String(tinfo.body.error)}`);
} else if (fermeParLeSite(tinfo)) {
  check("Tower : fermé (`off`) sur la recette, que l'aperçu de PR ne rouvre pas par le site : 404 game_unavailable, rien à jouer", true, "fermé");
} else {
  check("Tower : /api/tower/info (versions, jour de Paris, environnement)", tinfo.status === 200 && tinfo.body.today === date && Number.isInteger(tinfo.body.simVersion) && Number.isInteger(tinfo.body.generatorVersion), `simulation v${String(tinfo.body.simVersion)}, générateur v${String(tinfo.body.generatorVersion)}, ${tinfo.body.frozenDays?.length ?? 0} jour(s) préparé(s)`);
  const tday = await tcall("GET", `/api/tower/day/${date}`);
  const tm = tday.body.medals;
  check("Tower : jour (médailles en mm, source), jamais la preuve de l'auteur", tday.status === 200 && tm?.author >= tm?.gold && tm?.gold >= tm?.silver && tm?.silver >= tm?.bronze && tm?.bronze > 0 && !JSON.stringify(tday.body).includes("preuve"), `${String(tday.body.source)}, tirage ${String(tday.body.tirage)}, Diamant ${String(tm?.author)} mm`);
  const R = await chargerRapier();
  const contenu = dailyTower(day, tday.body.generatorVersion, tday.body.tirage);
  // Le smoke tourne aussi sur la recette, dont la base garde les parties des passages précédents (rangées à part en aperçu, mais comptées par le refus des copies) : une partie scriptée
  // toujours identique est refusée (409 `replay_copy`) dès le deuxième passage du même jour, ce qui arrêtait le déploiement du site de la recette (cas du lot T7, 01/11/2026). Comme DailyJump (graine
  // tirée à chaque passage), chaque passage joue donc **ses** placements : un quart de tour (0 à 3) et un décalage (−4 à 4 demi-cases) tirés au hasard pour chaque pièce.
  const hasard = crypto.getRandomValues(new Uint8Array(contenu.pieces.length * 2));
  const choix = Array.from({ length: contenu.pieces.length }, (_, i) => ({ rot: hasard[2 * i]! % 4, dx: (hasard[2 * i + 1]! % 9) - 4 }));
  const { partie, code: tcode } = jouerScripte(R, contenu, choix);
  const local = partie.resultat()!;
  partie.dispose();
  const tbody = { replay: tcode, name: NAME };
  const tsub = await tcall("POST", "/api/tower/submit", tbody, true);
  check("Tower : une partie scriptée est rejouée par le serveur, qui garde son résultat", tsub.status === 200 && tsub.body.accepted === true && tsub.body.resultat?.hauteurMm === local.hauteurMm && tsub.body.resultat?.vies === local.vies && tsub.body.resultat?.ticks === local.ticks, `${tsub.status} ${String(tsub.body.resultat?.hauteurMm)} mm (local ${local.hauteurMm} mm), ${String(tsub.body.resultat?.vies)} vie(s)`);
  const tmal = await tcall("POST", "/api/tower/submit", { replay: "pas-une-rediffusion", name: NAME }, true);
  check("Tower : une rediffusion illisible est refusée (400 invalid_replay)", tmal.status === 400 && tmal.body.error === "invalid_replay", `${tmal.status} ${String(tmal.body.error)}`);
  const tme = await tcall("GET", "/api/tower/me", undefined, true);
  check("Tower : le profil rend la partie du jour du joueur d'essai", tme.status === 200 && tme.body.days?.some((d: { date: string; hauteurMm: number }) => d.date === date && d.hauteurMm === local.hauteurMm), `${tme.status} ${tme.body.days?.length ?? 0} jour(s)`);
  const tboard = await tcall("GET", `/api/tower/day/${date}/board`, undefined, true);
  check("Tower : classement du jour, ta ligne (ton identifiant n'y est jamais)", tboard.status === 200 && tboard.body.me?.name === NAME && !JSON.stringify(tboard.body).includes(player) && /\bprivate\b/.test(tboard.headers.get("cache-control") ?? ""), `${tboard.status} ${String(tboard.body.participants)} classé(s)`);
  const tportail = await tcall("GET", "/api/portail/jour", undefined, true);
  const tcartouche = tportail.body.jeux?.find((j: { jeu: string }) => j.jeu === "tower");
  // Avant sa première tour (`PREMIER_JOUR_TOWER`), le jeu n'existe pas dans la journée du portail : rien à lire.
  if (day >= PREMIER_JOUR_TOWER) {
    check("Tower : la journée du portail le liste (unité mm) avec ton score ; le cumul au temps ne le compte pas", !!tcartouche && tcartouche.unite === "mm" && tcartouche.etat?.statut === "fini" && tcartouche.etat?.score?.valeur === local.hauteurMm, `${tportail.status} ${String(tcartouche?.etat?.statut)}`);
  } else check("Tower : avant sa première tour, absent de la journée du portail", tportail.status === 200 && !tcartouche, `${tportail.status}`);
}

// --- Lot K4e : les jeux neufs des fiches (tout jeu autre que Track, Jump et Tower) ----------------------------------------------------------------
// Leurs routes sont celles du module des jeux. Sans module d'essais de leur côté (une partie scriptée, comme `tower-aide.ts`), le smoke complet ne joue pas à leur place : il vérifie ce qu'un joueur lit — le jeu
// est fermé (`off`) ou répond (versions, jour, classement vide) — et qu'**un jeu témoin n'existe pas sur un serveur de production**. Une partie scriptée d'un jeu neuf s'ajoute avec son module d'essais.
for (const f of FICHES_SERVEUR.filter((x) => !["track", "jump", "tower"].includes(x.id))) {
  const nom = f.id.charAt(0).toUpperCase() + f.id.slice(1);
  const ninfo = await tcall("GET", `/api/${f.id}/info`);
  if (environnement === "production") {
    const attendu = "temoin" in f && f.temoin === true ? ninfo.status === 404 : ninfo.status === 404 && ninfo.body.error === "game_unavailable";
    check(`${nom} : ${"temoin" in f && f.temoin === true ? "jeu témoin, absent du serveur de production (404)" : "fermé (`off`) sur un serveur de production : 404 game_unavailable"}`, attendu, `${ninfo.status} ${String(ninfo.body.error)}`);
    continue;
  }
  if (fermeParLeSite(ninfo)) {
    check(`${nom} : fermé (\`off\`) sur la recette, que l'aperçu de PR ne rouvre pas par le site : 404 game_unavailable, rien à jouer`, true, "fermé");
    continue;
  }
  check(`${nom} : /api/${f.id}/info (versions, jour de Paris)`, ninfo.status === 200 && Number.isInteger(ninfo.body.simVersion) && Number.isInteger(ninfo.body.generatorVersion) && ninfo.body.today === date, `${ninfo.status}`);
  const nday = await tcall("GET", `/api/${f.id}/day/${date}`);
  check(`${nom} : jour, jamais la preuve de l'auteur`, nday.status === 200 && !JSON.stringify(nday.body).includes("preuve"), `${nday.status}`);
  const nboard = await tcall("GET", `/api/${f.id}/day/${date}/board`);
  check(`${nom} : classement du jour`, nboard.status === 200 && Array.isArray(nboard.body.top), `${nboard.status}`);
  // Lot K4f : un jeu qui a écrit son module d'essais (`<code>-essais.ts`) est joué pour de vrai — une partie scriptée que le serveur rejoue. **Aucun script ne porte le nom du jeu** : la boucle suit les fiches.
  // Hors production seulement (le jeu est un aperçu : sa partie est rangée à part). La variante est tirée au hasard : la recette garde les parties des passages d'avant, et une copie est refusée.
  const essais = ESSAIS_DES_JEUX_NEUFS[f.id];
  if (!essais) continue;
  const partie = essais.partie(day, { simVersion: ninfo.body.simVersion, generatorVersion: ninfo.body.generatorVersion }, 1000 + Math.floor(Math.random() * 1_000_000));
  const nsub = await tcall("POST", `/api/${f.id}/submit`, { replay: partie.rediffusion, name: NAME }, true);
  check(
    `${nom} : une partie scriptée est rejouée par le serveur, qui garde son résultat`,
    nsub.status === 200 && nsub.body.accepted === true && Object.entries(partie.attendu).every(([k, v]) => nsub.body.score?.[k] === v),
    `${nsub.status} ${JSON.stringify(nsub.body.score ?? nsub.body.error)}`,
  );
  const nmal = await tcall("POST", `/api/${f.id}/submit`, { replay: "pas-une-rediffusion", name: NAME }, true);
  check(`${nom} : une rediffusion illisible est refusée (400 invalid_replay)`, nmal.status === 400 && nmal.body.error === "invalid_replay", `${nmal.status} ${String(nmal.body.error)}`);
  const nme = await tcall("GET", `/api/${f.id}/me`, undefined, true);
  check(`${nom} : le profil rend la partie du jour du joueur d'essai`, nme.status === 200 && nme.body.days?.some((d: { date: string }) => d.date === date), `${nme.status} ${nme.body.days?.length ?? 0} jour(s)`);
  const nboard2 = await tcall("GET", `/api/${f.id}/day/${date}/board`, undefined, true);
  check(`${nom} : classement du jour, ta ligne (ton identifiant n'y est jamais)`, nboard2.status === 200 && nboard2.body.me?.name === NAME && !JSON.stringify(nboard2.body).includes(player), `${nboard2.status} ${String(nboard2.body.participants)} classé(s)`);
}

// --- Lot I2 : le portail (la route regroupée de l'accueil et le profil commun) ---------------------------------------------------------
const pjour = await jcall("GET", "/api/portail/jour");
const etats = Object.fromEntries((Array.isArray(pjour.body.jeux) ? pjour.body.jeux : []).map((j: { jeu: string; etat?: unknown }) => [j.jeu, j.etat])) as Record<string, any>;
check(
  "portail : l'état du joueur d'essai dans chaque jeu (fini : temps rejoué, rang), sa série, sa journée parfaite ; jamais public",
  pjour.status === 200 &&
    etats.cdj?.statut === "fini" &&
    etats.cdj?.tempsMs === run.finishMs &&
    etats.jump?.statut === "fini" &&
    (etats.jump?.medaille ?? null) === jmedal &&
    pjour.body.joueur?.serie >= 1 &&
    pjour.body.joueur?.aujourdhuiParfaite === true,
  `${pjour.status} Track ${String(etats.cdj?.statut)} (${String(etats.cdj?.rang)}e sur ${String(etats.cdj?.classes)}), Jump ${String(etats.jump?.statut)}, série ${String(pjour.body.joueur?.serie)}, ${pjour.ms} ms`,
);
// Lot I3, refait au lot A1 : le temps cumulé et le classement du jour (le joueur d'essai a fini les deux jeux : la somme de ses deux temps rejoués).
check(
  "portail : le temps cumulé, la place et le nombre de classés du jour ; le numéro de journée commun",
  pjour.status === 200 &&
    pjour.body.joueur?.cumulMs === (etats.cdj?.tempsMs ?? NaN) + (etats.jump?.tempsMs ?? NaN) &&
    pjour.body.joueur?.rangDuJour >= 1 &&
    pjour.body.joueur?.classesDuJour >= pjour.body.joueur?.rangDuJour &&
    (pjour.body.journee === null || pjour.body.journee >= 1),
  `${String(pjour.body.joueur?.cumulMs)} ms cumulées, ${String(pjour.body.joueur?.rangDuJour)}e sur ${String(pjour.body.joueur?.classesDuJour)}, journée ${String(pjour.body.journee)}`,
);
const pclass = await jcall("GET", "/api/portail/classement");
check(
  "portail : le classement du jour au chrono (haut du classement, ta ligne avec ton cumul et tes médailles), jamais public avec ton identifiant",
  pclass.status === 200 &&
    pclass.body.vue === "cumul" &&
    Array.isArray(pclass.body.top) &&
    pclass.body.moi?.pseudo === NAME &&
    pclass.body.moi?.tempsMs === pjour.body.joueur?.cumulMs &&
    (pclass.body.moi?.resultats?.jump?.medaille ?? null) === jmedal &&
    /\bprivate\b/.test(pclass.headers.get("cache-control") ?? "") &&
    !JSON.stringify(pclass.body).includes(player),
  `${pclass.status} ${String(pclass.body.classes)} classé(s), toi : ${String(pclass.body.moi?.rang)}e, ${pclass.ms} ms`,
);
const pclassPublic = await call("GET", "/api/portail/classement");
check("portail : le classement du jour sans joueur est public (30 s au plus) et sans ta ligne", pclassPublic.status === 200 && !("moi" in pclassPublic.body) && /\bpublic\b/.test(pclassPublic.headers.get("cache-control") ?? ""));
const pprofil = await jcall("GET", "/api/portail/profil");
check(
  "portail : le profil commun (pseudo, série, jours finis par jeu)",
  pprofil.status === 200 && pprofil.body.pseudo === NAME && Array.isArray(pprofil.body.jeux) && pprofil.body.jeux.every((j: { joursFinis: number }) => j.joursFinis >= 1),
  `${pprofil.status} ${pprofil.ms} ms`,
);

console.log(failed ? `\n${failed} vérification(s) en échec` : "\nTout est bon.");
process.exit(failed ? 1 : 0);
