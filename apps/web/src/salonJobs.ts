import { decodeReplay, parseTrack, replayRace, runFictional, salonCircuit, styleFor, mixSeed, type PaletteName, type ThemeName, type Track } from "@cdj/sim";
import { demoPlan, pilotRef } from "./salonPlan";
import { ROBOTS, graineRobot } from "./salonRobots";

// Les deux tâches lourdes du Salon, partagées par le fil de travail (`salonWorker.ts`) et le repli sur le fil principal
// (`salonEngine.ts`) : générer le circuit d'une session (≈ 0,5 s), et faire rouler un pilote fictif (≈ 0,1 s la course).

export interface CircuitData {
  session: number;
  id: string;
  spec: string;
  palette: PaletteName;
  theme: ThemeName;
  authorMs: number;
  fallback: boolean;
  /** Noms des figures du circuit, dans l'ordre. */
  figures: string[];
}

export interface PilotRunData {
  ref: string;
  name: string;
  /** Temps **recalculé** par un rejeu de la rediffusion (jamais celui annoncé par le pilote). */
  ms: number;
  splits: number[];
  replay: string;
  /** Instant prévu de l'envoi (ms depuis le début de la session). */
  at: number;
}

/** Lot TCG6 : la course d'un robot du Live Lobby (`salonRobots.ts`) — le temps est celui du rejeu, jamais une annonce. */
export interface RobotRunData {
  slot: number;
  ms: number;
  splits: number[];
  replay: string;
}

/** Circuits déjà construits dans ce contexte (le fil de travail garde les derniers : les pilotes fictifs roulent dessus). */
const tracks = new Map<number, { track: Track; data: CircuitData }>();

/** Lot TT1 : le thème imposé au Salon d'essai (`?theme=`, hors production), ou `null` : celui de la session. Changer de thème oublie les circuits construits. */
let themeImpose: ThemeName | null = null;
export function imposerTheme(theme: ThemeName | null | undefined): void {
  if ((theme ?? null) === themeImpose) return;
  themeImpose = theme ?? null;
  tracks.clear();
}

export function computeCircuit(session: number): CircuitData {
  const known = tracks.get(session);
  if (known) return known.data;
  const c = salonCircuit(session, themeImpose ?? undefined);
  const data: CircuitData = { session, id: c.id, spec: c.spec, palette: c.palette, theme: c.theme, authorMs: c.authorMs, fallback: c.fallback, figures: c.figures.map((f) => f.name) };
  if (!c.fallback) {
    tracks.set(session, { track: c.track, data });
    while (tracks.size > 3) tracks.delete(tracks.keys().next().value!);
  }
  return data;
}

function trackOf(session: number): Track | null {
  const data = computeCircuit(session);
  if (data.fallback) return null;
  return tracks.get(session)?.track ?? parseTrack(data.id, data.spec);
}

/**
 * Un envoi d'un pilote fictif : le pilote automatique roule (un échec le refait en plus sage, comme l'historique du lot 11), puis la
 * rediffusion est **rejouée** et c'est ce rejeu qui donne le temps : même chemin de validation qu'une vraie course.
 */
export function computePilotRun(session: number, sessionMs: number, pilot: number, attempt: number): PilotRunData | null {
  const plan = demoPlan(session, sessionMs).find((p) => p.index === pilot);
  const a = plan?.attempts[attempt];
  const track = trackOf(session);
  if (!plan || !a || !track) return null;
  for (let retry = 0; retry < 4; retry++) {
    const style = styleFor(Math.min(1, a.skill + retry * 0.12));
    const run = runFictional(track, { ...style, wobble: style.wobble / (1 + retry) }, mixSeed(a.seed, retry));
    if (!run) continue;
    const verdict = replayRace(track, decodeReplay(run.code));
    if (!verdict.finished || verdict.respawns > 0) continue;
    return { ref: plan.ref, name: plan.name, ms: verdict.finishMs, splits: verdict.splits, replay: run.code, at: a.at };
  }
  return null;
}

/**
 * Lot TCG6 : la course du robot `slot` sur le circuit de la session. Elle ne dépend que de la session et de la place du robot (niveau et graine fixes) : **le même résultat sur tout
 * navigateur**, sans un mot au serveur. Comme pour un pilote fictif, un échec (sorti de la route, repris) refait la course en plus sage, puis plus lente ; la rediffusion est rejouée et c'est ce rejeu
 * qui donne le temps. `null` si le circuit n'existe pas (secours) ou si aucune tentative n'aboutit.
 */
export function computeRobotRun(session: number, slot: number): RobotRunData | null {
  const def = ROBOTS.find((r) => r.slot === slot);
  const track = trackOf(session);
  if (!def || !track) return null;
  // Lot TC1 : après les quatre reprises d'avant (de plus en plus hardies, inchangées : une course déjà trouvée reste la même), trois reprises plus prudentes. Mesuré (générateur v24,
  // session 2 970 011, Col) : les lacets à bords ouverts faisaient tomber les robots rapides à chaque reprise, et deux robots sur cinq manquaient à la session.
  for (let retry = 0; retry < 7; retry++) {
    const niveau = retry < 4 ? Math.min(1, def.niveau + retry * 0.12) : Math.max(0, def.niveau - (retry - 3) * 0.12);
    const style = styleFor(niveau);
    const run = runFictional(track, { ...style, wobble: style.wobble / (1 + retry) }, mixSeed(graineRobot(session, slot), retry));
    if (!run) continue;
    const verdict = replayRace(track, decodeReplay(run.code));
    if (!verdict.finished || verdict.respawns > 0) continue;
    return { slot, ms: verdict.finishMs, splits: verdict.splits, replay: run.code };
  }
  return null;
}

export { pilotRef };
