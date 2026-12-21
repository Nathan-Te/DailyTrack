import { beforeAll, describe, expect, it, vi } from "vitest";
import { salonSessionStart } from "@cdj/sim";
import { SalonClock } from "../src/salon";
import { SalonController, type SalonHost } from "../src/salonMode";
import { loadCircuit, type SalonEngine } from "../src/salonEngine";
import { computeCircuit, computeRobotRun, type RobotRunData } from "../src/salonJobs";
import type { SalonApi, SalonBoard, SalonRow } from "../src/salonApi";
import type { GhostEntry } from "../src/salonGhosts";
import { ROBOTS, avecRobots, estRef, graineRobot, refRobot, robotsActifs, robotsAMontrer, type CourseRobot } from "../src/salonRobots";
import { chargerLangue, setLangue } from "../src/i18n";

// Lots TCG6 et T-SR : les robots du Salon (Du Jour et Live Lobby) — calculés par le jeu, identiques pour tous, jamais envoyés au serveur. Leur nom vient du catalogue du Salon,
// que `loadRobots` charge (le test ne le charge pas à la main : il vérifie aussi cela).
beforeAll(async () => {
  await chargerLangue("en");
  setLangue("fr", { ecrire: false });
});

// Lot TM1 : 2 970 012 et non 2 970 011 — le Salon suit le générateur (v25) et, sur l'ancienne session, deux robots (niveaux 1 et 5) finissaient au même temps au centième ; l'assertion (cinq temps différents) ne change pas.
const session = 2_970_012;
const len = 120_000;

const humain = (rank: number, ref: string, ms: number, mine = false): SalonRow => ({ rank, ref, name: `P${rank}`, ms, gap: 0, ...(mine ? { mine: true as const } : {}) });
const tableau = (rows: SalonRow[]): SalonBoard => ({ session, version: 1, players: rows.length, participants: rows.length, rows, me: rows.find((r) => r.mine) ?? null } as unknown as SalonBoard);
const course = (slot: number, ms: number): CourseRobot => ({ slot, ms, splits: [ms / 2], replay: `r${slot}` });

describe("robots : l'option (lot T-SR)", () => {
  it("active sur Du Jour et au Live Lobby, coupée par ?sansRobots hors production, jamais pour un spectateur", () => {
    expect(robotsActifs("?mode=salon", false, false, false)).toBe(true); // Du Jour : robots par défaut
    expect(robotsActifs("?mode=salon&sansRobots", false, false, false)).toBe(false); // l'outil d'essai des e2e
    expect(robotsActifs("?mode=salon&sansRobots", false, false, true)).toBe(true); // en production le paramètre est ignoré
    expect(robotsActifs("?mode=salon&robots&sansRobots", false, true, false)).toBe(true); // le Live Lobby a toujours ses robots
    expect(robotsActifs("?mode=salon&watch=best", true, false, false)).toBe(false); // un spectateur n'a jamais de robots
    expect(robotsActifs("?mode=salon&robots", true, true, false)).toBe(false);
  });
});

describe("robots : la place et le classement montré", () => {
  it("cinq voitures en piste au plus : les robots complètent ce que les joueurs laissent libre", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(robotsAMontrer)).toEqual([5, 4, 3, 2, 1, 0, 0]);
    expect(ROBOTS).toHaveLength(5);
  });

  it("une référence de robot n'est jamais celle d'un joueur", () => {
    expect(ROBOTS.every((r) => estRef(refRobot(r.slot)))).toBe(true);
    expect(estRef("a1b2c3d4e5f6")).toBe(false);
    expect(new Set(ROBOTS.map((r) => graineRobot(session, r.slot))).size).toBe(5);
  });

  it("fusionne robots et joueurs par temps, le joueur d'abord à égalité, et refait rangs et écarts", () => {
    const b = tableau([humain(1, "h1", 30_000), humain(2, "h2", 33_000, true)]);
    const courses = new Map([[0, course(0, 31_000)], [1, course(1, 33_000)], [2, course(2, 40_000)]]);
    const v = avecRobots(b, courses, 2, (d) => `Robot ${d.nom}`);
    expect(v.rows.map((r) => r.ref)).toEqual(["h1", "robot-0", "h2", "robot-1"]); // le robot 2 n'est pas montré : 2 robots seulement
    expect(v.rows.map((r) => r.rank)).toEqual([1, 2, 3, 4]);
    expect(v.rows.map((r) => r.gap)).toEqual([0, 1000, 3000, 3000]);
    expect(v.rows.filter((r) => r.robot).map((r) => r.name)).toEqual(["Robot Apex", "Robot Gizmo"]);
    expect(v.me?.rank).toBe(3);
    expect(v.participants).toBe(4);
    expect(v.players).toBe(2); // les présents : de vrais joueurs seulement
    expect(b.rows.every((r) => !r.robot)).toBe(true); // le classement du serveur n'est pas modifié
  });

  it("sans course prête, le classement est celui du serveur", () => {
    const b = tableau([humain(1, "h1", 30_000)]);
    expect(avecRobots(b, new Map(), 3, () => "x")).toBe(b);
  });
});

describe("robots : les mêmes pour tous, jamais envoyés au serveur", () => {
  it("deux clients (deux instances du module) calculent les mêmes courses, de niveaux étalés", async () => {
    const calc = async (): Promise<RobotRunData[]> => {
      vi.resetModules();
      const jobs = await import("../src/salonJobs");
      return ROBOTS.map((r) => jobs.computeRobotRun(session, r.slot)!);
    };
    const a = await calc();
    const b = await calc();
    expect(a.every(Boolean)).toBe(true);
    expect(a).toEqual(b); // même rediffusion, même temps, mêmes passages
    // un éventail de niveaux : tous les temps sont différents et l'écart entre le plus rapide et le plus lent se voit
    const ms = a.map((r) => r.ms);
    expect(new Set(ms).size).toBe(5);
    expect(Math.max(...ms) - Math.min(...ms)).toBeGreaterThan(500);
    // le même calcul, une troisième fois sur le module déjà chargé : stable
    expect(computeRobotRun(session, 1)).toEqual(a[1]);
  }, 60_000);

  it("le contrôleur ne demande ni n'envoie jamais un robot, et montre cinq voitures au plus", async () => {
    const circuit = loadCircuit(computeCircuit(session))!;
    const start = salonSessionStart(session, len);
    const clock = new SalonClock(() => 0);
    clock.set(start + 5000);
    const appels = { submit: [] as string[], ghosts: [] as string[][], board: 0 };
    const rows = [humain(1, "h1", 30_000), humain(2, "h2", 31_000)];
    const api: SalonApi = {
      now: async () => ({ ok: true, data: { serverMs: start + 5000, session, startMs: start, endMs: start + len, trackId: circuit.id, players: 2 } }) as never,
      board: async () => ({ ok: true, data: tableau(rows) }),
      ghosts: async (_s, refs) => {
        appels.ghosts.push(refs);
        return { ok: true, data: { ghosts: refs.map((ref) => ({ ref, name: ref, ms: rows.find((r) => r.ref === ref)!.ms, replay: `x${ref}`, splits: [] })) } } as never;
      },
      submit: async (_s, _p, name) => {
        appels.submit.push(name);
        return { ok: false, code: "x" } as never;
      },
    };
    const engine: SalonEngine = {
      circuit: async () => circuit,
      pilotRun: async () => null,
      robotRun: async (_s, slot) => ({ slot, ms: 28_000 + slot * 1500, splits: [14_000], replay: `bot${slot}` }),
    };
    const c = new SalonController(api, engine, clock, len, circuit, true);
    c.robots = true;
    const vus: GhostEntry[][] = [];
    c.host = { ghostsChanged: (e: GhostEntry[]) => vus.push(e) } as unknown as SalonHost;
    await c.refreshBoard();
    await c.loadRobots(session);

    const derniers = vus[vus.length - 1]!;
    expect(derniers.length).toBeLessThanOrEqual(5);
    // deux joueurs en piste + trois robots = cinq voitures
    expect(derniers.filter((e) => e.robot)).toHaveLength(3);
    expect(derniers.filter((e) => !e.robot)).toHaveLength(2);
    expect(derniers.filter((e) => e.robot).map((e) => e.name)).toEqual(["Robot Apex", "Robot Gizmo", "Robot Turbo"]);
    // les robots sont au classement montré, marqués ; le classement du serveur n'en porte aucun
    expect(c.board!.rows.filter((r) => r.robot).map((r) => r.ref)).toEqual(["robot-0", "robot-1", "robot-2"]);
    expect(c.serverBoard!.rows.some((r) => r.robot)).toBe(false);
    // et rien ne part vers le serveur : aucune demande de fantôme de robot, aucun envoi
    expect(appels.ghosts.flat().some(estRef)).toBe(false);
    expect(appels.submit).toEqual([]);
  });

  it("sur Du Jour (sans habillage) : le nom est celui du catalogue du Salon, et la ligne à partager ne compte que de vrais joueurs", async () => {
    const circuit = loadCircuit(computeCircuit(session))!;
    const start = salonSessionStart(session, len);
    const clock = new SalonClock(() => 0);
    clock.set(start + 5000);
    const rows = [humain(1, "h1", 30_000), humain(2, "h2", 40_000, true)];
    const api: SalonApi = {
      now: async () => ({ ok: true, data: { serverMs: start + 5000, session, startMs: start, endMs: start + len, trackId: circuit.id, players: 2 } }) as never,
      board: async () => ({ ok: true, data: tableau(rows) }),
      ghosts: async (_s, refs) => ({ ok: true, data: { ghosts: refs.map((ref) => ({ ref, name: ref, ms: 1, replay: "x", splits: [] })) } }) as never,
      submit: async () => ({ ok: false, code: "x" }) as never,
    };
    const engine: SalonEngine = {
      circuit: async () => circuit,
      pilotRun: async () => null,
      robotRun: async (_s, slot) => ({ slot, ms: 20_000 + slot * 4000, splits: [], replay: `bot${slot}` }), // le robot 0 est le plus rapide, devant tout le monde
    };
    const c = new SalonController(api, engine, clock, len, circuit, true);
    c.robots = true; // Du Jour : des robots, aucun habillage (`peau` reste nulle)
    expect(c.peau).toBeNull();
    c.host = { ghostsChanged: () => undefined } as unknown as SalonHost;
    await c.refreshBoard();
    await c.loadRobots(session);
    const rangs = c.board!.rows.map((r) => `${r.rank}:${r.robot ? r.name : r.ref}`);
    expect(rangs[0]).toBe("1:Robot Apex"); // un robot peut être premier, marqué comme tel
    expect(c.board!.me!.rank).toBeGreaterThan(c.serverBoard!.me!.rank); // à l'écran, tu es derrière des robots…
    c.recordRun({ session, ms: 40_000, splits: [], respawns: 0, replay: "mine" });
    expect(c.myRank!.participants).toBe(6); // …l'écran compte tout ce qui est classé,
    expect(c.shareLine()).toMatch(/2(e|nd)\/2/); // …mais ce qu'on partage ne compte que les deux vrais joueurs
    expect(c.shareLine()).not.toMatch(/\/6/);
  });
});
