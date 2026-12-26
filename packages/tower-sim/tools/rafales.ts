// Lot T10 — les joueurs automatiques qui règlent les rafales : le MÂT (une colonne de deux cases), la tour LARGE (toute la plateforme) et le MIXTE (large en bas, étroit en haut), sur les mêmes jours. Chacun remplit son
// couloir sans trou et essaie chaque pose, la prochaine rafale comprise (`src/bot/batisseur.ts`).
//   npm run rafales:tower -w @cdj/tower-sim -- [--jours=60] [--du=AAAA-MM-JJ] [--sans] [--rafales='{"force40":80}'] [--joueurs=mat2,large,mixte] [--bruit=0.1] [--json]
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { parseDay, Rng } from "@cdj/core";
import { boitesE, dailyTower, GENERATEUR_RAFALES, Partie, type ParamsRafales, rafalesResolues, type Rapier, type Resultat } from "../src";
import { choisirCible, commandeVers } from "../src/bot/batisseur";
import { type Couloir, couloirPar, type PoidsSurface } from "../src/bot/surface";
import { chargerRapier } from "../src/rapier";

const POIDS = JSON.parse(process.env.POIDS ?? "{}") as Partial<PoidsSurface>;
/** Les couloirs, par points [hauteur, largeur] en mètres ; `P` : la largeur de la plateforme. */
export const JOUEURS: Record<string, (P: number) => Couloir> = {
  mat2: () => couloirPar([[0, 2]]),
  mat3: () => couloirPar([[0, 3]]),
  etroit4: () => couloirPar([[0, 4]]),
  large: (P) => couloirPar([[0, P]]),
  /** Le mixte bien fait : toute la plateforme jusqu'à 12 m, puis de plus en plus étroit, 3 m de large dès 24 m. */
  mixte: (P) => couloirPar([[0, P], [12, P], [24, 3]]),
  mixte4: (P) => couloirPar([[0, P], [12, P], [24, 4]]),
  /** Des mixtes moins bien faits : trop fins en haut, ou trop vite. */
  mixteFin: (P) => couloirPar([[0, P], [8, P], [22, 3], [30, 2]]),
  mixteTard: (P) => couloirPar([[0, P], [16, P], [28, 3]]),
};

export interface Mesure {
  resultat: Resultat;
  /** Pièces perdues pendant une rafale (ou dans son calme), et hors rafale ; vies prises par la rafale la plus chère. */
  perduesRafale: number;
  perduesAutres: number;
  pireRafale: number;
  /** Hauteurs (m) juste avant et juste après la dernière rafale. */
  avantDerniere: number;
  /** Le numéro de la rafale où la partie a fini (−1 : non). */
  hauteurFatale: number;
}

const ESSAIS = Number(process.env.ESSAIS ?? 8);
const MARGE = Number(process.env.MARGE ?? 125);
const EPREUVE = Number(process.env.EPREUVE ?? 20);

export function jouer(R: Rapier, jour: number, nom: string, rafales: Partial<ParamsRafales>, avecRafales: boolean, bruit = 0): Mesure {
  const contenu = dailyTower(jour, GENERATEUR_RAFALES);
  const partie = new Partie(R, avecRafales ? contenu : { ...contenu, rafales: [] }, undefined, { rafales });
  const couloir = JOUEURS[nom]!(contenu.plateformeDemi8 / 4);
  const rng = new Rng(jour * 31 + 7);
  let id = -1;
  let cible = { rot: 0, g8: 0 };
  const compteurs = { essais: 0, ticks: 0 };
  const m: Mesure = { resultat: null as never, perduesRafale: 0, perduesAutres: 0, pireRafale: 0, avantDerniere: 0, hauteurFatale: -1 };
  const historique: unknown[] = [];
  let parRafale = 0;
  let hAvant = 0;
  let enRafale = false;
  while (partie.etape !== "fini") {
    let c = 0;
    const a = partie.idActive;
    if (a >= 0) {
      if (a !== id) {
        id = a;
        cible = choisirCible(partie, { couloir, essais: ESSAIS, margePct: MARGE, epreuveMin: EPREUVE, poids: POIDS, rafales: rafalesResolues(rafales) }, compteurs);
        if (bruit > 0 && rng.int(1000) < bruit * 1000) cible.g8 += rng.int(2) ? 4 : -4;
      }
      c = commandeVers(partie, cible);
    }
    if (process.env.VUES && partie.tick % 60 === 0) historique.push(partie.vue().pieces.filter((p) => p.etat === "libre").map((p) => ({ id: p.id, k: p.kind, e: p.effet, x: p.x, y: p.y, a: p.angle, b: boitesE(p.kind, p.rot, p.taille) })));
    const avant = partie.nbTombees;
    partie.avancer(c);
    const r = partie.rafaleEnCours;
    if (r && !enRafale) {
      parRafale = 0;
      hAvant = partie.lecture().hauteurMm / 1000;
    }
    enRafale = r;
    const perdues = partie.nbTombees - avant;
    if (process.env.VUES && perdues > 0 && m.perduesAutres + m.perduesRafale === 0) {
      console.log(JSON.stringify({ jour, nom, P: contenu.plateformeDemi8, t: partie.tick, vues: historique.slice(-6) }));
    }
    if (process.env.TRACE && perdues > 0) {
      const v = partie.vue();
      console.error(jour - 0, nom, "t", v.tick, "posées", v.posees, "h", v.hauteurMm, r ? `rafale ${v.rafale?.souffle}` : "", v.pieces.filter((p) => p.etat === "perdue").slice(-perdues).map((p) => `${p.id}${p.kind}${p.effet ?? ""} x${p.x.toFixed(1)}`).join(" "), "penchées", v.pieces.filter((p) => p.etat === "libre" && Math.abs(p.angle) > 0.03).map((p) => `${p.id}${p.kind}${p.effet ?? ""}:${p.angle.toFixed(2)}@${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    }
    if (perdues > 0) {
      if (r || partie.etape === "stabilisation") {
        m.perduesRafale += perdues;
        parRafale += perdues;
        m.pireRafale = Math.max(m.pireRafale, parRafale);
        if (partie.lecture().vies <= 0 && m.hauteurFatale < 0) m.hauteurFatale = hAvant;
      } else m.perduesAutres += perdues;
    }
  }
  m.avantDerniere = hAvant;
  m.resultat = partie.resultat()!;
  partie.dispose();
  return m;
}

const arg = (nom: string): string | undefined => process.argv.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3);
interface Tache { jour: number; nom: string; config: number }
interface Config { rafales: Partial<ParamsRafales>; avec: boolean; bruit: number; nom: string }

if (!isMainThread) {
  const R = await chargerRapier();
  parentPort!.on("message", (t: (Tache & { c: Config }) | null) => {
    if (!t) process.exit(0);
    parentPort!.postMessage({ t, m: jouer(R, t.jour, t.nom, t.c.rafales, t.c.avec, t.c.bruit) });
  });
  parentPort!.postMessage(null);
} else {
  const du = parseDay(arg("du") ?? "2027-01-01")!;
  const n = Number(arg("jours") ?? 60);
  const noms = (arg("joueurs") ?? "mat2,large,mixte").split(",");
  const bruit = Number(arg("bruit") ?? 0);
  const listes = process.argv.filter((a) => a.startsWith("--rafales=")).map((a) => a.slice(10));
  const configs: Config[] = [];
  if (process.argv.includes("--sans")) configs.push({ rafales: {}, avec: false, bruit, nom: "sans rafale" });
  for (const l of listes.length ? listes : ["{}"]) configs.push({ rafales: JSON.parse(l) as Partial<ParamsRafales>, avec: true, bruit, nom: l });
  const taches: Tache[] = [];
  configs.forEach((_, config) => noms.forEach((nom) => { for (let j = 0; j < n; j++) taches.push({ jour: du + j, nom, config }); }));
  const res = new Map<string, Mesure>();
  const q = (v: number[], p: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(p * v.length))]!;
  const f = (x: number): string => x.toFixed(1).padStart(5);
  const ecrire = (c: Config, config: number): void => {
    console.log(`\n${c.nom}`);
    const de = (nom: string): Mesure[] => Array.from({ length: n }, (_, j) => res.get(`${config}/${nom}/${du + j}`)!);
    for (const nom of noms) {
      const ms = de(nom);
      const h = ms.map((m) => m.resultat.hauteurMm / 1000);
      const ref = noms.includes("large") ? de("large").map((m) => m.resultat.hauteurMm / 1000) : h;
      const moy = (g: (m: Mesure) => number): string => (ms.reduce((s, m) => s + g(m), 0) / n).toFixed(2);
      console.log(
        `  ${nom.padEnd(8)} médiane ${f(q(h, 0.5))}  P10 ${f(q(h, 0.1))}  P90 ${f(q(h, 0.9))}  max ${f(Math.max(...h))} | sous la large ${h.filter((x, j) => x < ref[j]!).length}/${n} | pièces ${moy((m) => m.resultat.posees)} vies ${moy((m) => m.resultat.vies)} perdues : rafale ${moy((m) => m.perduesRafale)}, autres ${moy((m) => m.perduesAutres)} | finies à 0 vie ${ms.filter((m) => m.resultat.motif === "vies").length} | hauteur fatale ${f(q(ms.filter((m) => m.hauteurFatale > 0).map((m) => m.hauteurFatale).concat(ms.some((m) => m.hauteurFatale > 0) ? [] : [NaN]), 0.5))} | ticks ${moy((m) => m.resultat.ticksGel)}`,
      );
      if (process.argv.includes("--detail")) console.log(`    ${ms.map((m, j) => `${j}:${h[j]!.toFixed(0)}/${m.resultat.posees}`).join(" ")}`);
    }
  };
  const restent = configs.map(() => noms.length * n);
  let i = 0;
  await new Promise<void>((fin) => {
    let actifs = availableParallelism();
    for (let k = actifs; k > 0; k--) {
      const w = new Worker(new URL(import.meta.url));
      w.on("message", (r: { t: Tache; m: Mesure } | null) => {
        if (r) {
          res.set(`${r.t.config}/${r.t.nom}/${r.t.jour}`, r.m);
          // Une configuration s'écrit dès que toutes ses parties sont jouées.
          if (--restent[r.t.config]! === 0) ecrire(configs[r.t.config]!, r.t.config);
        }
        const t = taches[i++];
        w.postMessage(t ? { ...t, c: configs[t.config] } : null);
        if (!t && --actifs === 0) fin();
      });
    }
  });
}
