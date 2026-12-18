// Lot PJ1 — **mesure du seuil de copie des fantômes de la campagne de Jump** (hors CI, quelques minutes) : `npm run measure:copie-fantomes-jump -w @cdj/api`
// (`-- --niveaux 1-1,3-2` : seulement ceux-là ; `-- --graines 4` : moins de parties du joueur fictif).
//
// Pour chacun des 40 niveaux du registre, quatre références publiques : le Diamant (la preuve de l'auteur) et l'Or, l'Argent, le Bronze (parties du joueur fictif). On mesure :
//   1. **des parties indépendantes** : chaque fantôme contre chacun des trois autres (12 couples par niveau), puis **d'autres parties finies du joueur fictif** (graines que l'outil des fantômes n'a pas
//      utilisées) contre les quatre fantômes. Le joueur fictif **suit la solution de l'auteur avec des fautes** : ses parties se ressemblent plus que celles de deux joueurs humains, leur maximum est
//      un plancher pessimiste du seuil (une partie humaine diffère plus : elle n'a ni la solution ni la précision du joueur fictif) ;
//   2. **des copies déguisées** de chaque fantôme : exacte, départ retardé de 120 pas, 2 / 5 / 10 / 20 / 30 % des pas retouchés au hasard, et les **bords des sauts décalés** au hasard de ± 1, 2, 4, 8 pas
//      (une copie « humanisée ») — leur ressemblance, et si la partie déguisée finit encore (une copie qui ne finit plus n'a rien à gagner).
// Rien n'est écrit : la sortie est le tableau du README du lot et de `docs/jump/campagne-lot-jcg6.md`.
import { demoAttempts, repriseParPhase, replayAttempt, toRuns, type JumpReplay } from "@cdj/jump-sim";
import { NIVEAUX_CAMPAGNE, ouvrirNiveauCampagne, placeDeIndice, placeId, type NiveauOuvert } from "@cdj/jump-sim/src/campagne";
import { COMMANDE_DE_COURSE, SEUIL_COPIE_FANTOME_JUMP, pasDeCommandes, ressemblanceJump } from "../src/jumpCopie";

const arg = (nom: string) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const seulement = arg("--niveaux")?.split(",");
const GRAINES = Number(arg("--graines") ?? 6);
const ESSAIS = 10;
/** Des graines que l'outil des fantômes (`campagne:fantomes`, 0x6a6700 + 0 à 149) n'a pas utilisées. */
const GRAINE_DE_BASE = 0x6b0000;
const VIES = [4, 6, 9, 14] as const;

function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const bitsDe = (r: JumpReplay): number[] => [...pasDeCommandes(r)];
const replayDe = (modele: JumpReplay, bits: readonly number[]): JumpReplay => ({ ...modele, runs: toRuns(bits) });

/** La partie jusqu'à son arrivée (les pas d'après sont coupés, le serveur les refuserait) ; `null` si elle n'arrive pas. */
function coupeALArrivee(niveau: NiveauOuvert, modele: JumpReplay, bits: readonly number[]): { replay: JumpReplay; ticks: number } | null {
  // On cherche l'arrivée en rejouant des préfixes : le serveur refuse des pas après la fin, `replayAttempt` le dit.
  let n = bits.length;
  for (let essai = 0; essai < 3; essai++) {
    const replay = replayDe(modele, bits.slice(0, n));
    try {
      const r = replayAttempt(niveau.niveau.level, replay, niveau.niveau.id);
      return r.finished ? { replay, ticks: r.time } : null;
    } catch (e) {
      const m = /pas (\d+)\)/.exec((e as Error).message);
      if (!m) return null;
      n = Number(m[1]) - 1; // « Pas après la fin de l'essai (pas k) » : l'essai se termine au pas k - 1
    }
  }
  return null;
}

const DEGUISEMENTS: { nom: string; fois?: number; faire: (bits: readonly number[], h: () => number) => number[] }[] = [
  { nom: "exacte", faire: (b) => [...b] },
  { nom: "départ retardé de 120 pas", faire: (b) => [...new Array<number>(120).fill(0), ...b] },
  { nom: "une pause d'un pas au quart", faire: (b) => [...b.slice(0, Math.floor(b.length / 4)), COMMANDE_DE_COURSE, ...b.slice(Math.floor(b.length / 4))] },
  ...[2, 5, 10, 20, 30].map((p) => ({
    nom: `${p} % des pas retouchés`,
    faire: (b: readonly number[], h: () => number) => b.map((x) => (h() * 100 < p ? (x & 8) | Math.floor(h() * 8) : x)),
  })),
  ...[1, 2, 4, 8].map((k) => ({ nom: `bords des sauts décalés de ±${k}`, fois: 6, faire: (b: readonly number[], h: () => number) => decaler(b, k, h) })),
];

/** Les bords (changements de commande) décalés au hasard de ±k pas, la durée totale gardée. */
function decaler(bits: readonly number[], k: number, h: () => number): number[] {
  const n = bits.length;
  const debuts: number[] = [0];
  for (let i = 1; i < n; i++) if (bits[i] !== bits[i - 1]) debuts.push(i);
  const nouveaux = debuts.map((d, i) => {
    if (i === 0) return 0;
    return d + Math.floor(h() * (2 * k + 1)) - k;
  });
  for (let i = 1; i < nouveaux.length; i++) nouveaux[i] = Math.min(n - 1, Math.max(nouveaux[i]!, nouveaux[i - 1]! + 1));
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < nouveaux.length; i++) {
    const fin = i + 1 < nouveaux.length ? nouveaux[i + 1]! : n;
    for (let t = nouveaux[i]!; t < fin; t++) out[t] = bits[debuts[i]!]!;
  }
  return out;
}

interface Stat {
  n: number;
  somme: number;
  min: number;
  max: number;
  /** Le niveau et les références du maximum. */
  ou: string;
}
const nouvelleStat = (): Stat => ({ n: 0, somme: 0, min: Infinity, max: -Infinity, ou: "" });
function noter(s: Stat, v: number, ou: string): void {
  s.n++;
  s.somme += v;
  if (v < s.min) s.min = v;
  if (v > s.max) {
    s.max = v;
    s.ou = ou;
  }
}
const f3 = (v: number) => (Number.isFinite(v) ? v.toFixed(3).replace(".", ",") : "-");

const entreFantomes = nouvelleStat();
const couples: { r: number; paire: string }[] = [];
const autresParties = nouvelleStat();
const maxParNiveau = new Map<string, number>();
const autresPartiesListe: number[] = [];
const copies = new Map<string, { sim: Stat; finies: number; total: number; simFinies: Stat }>();
for (const d of DEGUISEMENTS) copies.set(d.nom, { sim: nouvelleStat(), finies: 0, total: 0, simFinies: nouvelleStat() });

const t0 = Date.now();
for (let i = 0; i < NIVEAUX_CAMPAGNE; i++) {
  const place = placeDeIndice(i);
  const id = placeId(place);
  if (seulement && !seulement.includes(id)) continue;
  const ouvert = await ouvrirNiveauCampagne(place);
  if (typeof ouvert === "string") throw new Error(`${id} : ${ouvert}`);
  const refs = ouvert.fantomes.map((f) => ({ nom: f.medaille, bits: pasDeCommandes(f.replay), replay: f.replay }));
  let maxNiveau = 0;

  // 1a. les fantômes entre eux
  for (const a of refs) for (const b of refs) if (a !== b) {
    const r = ressemblanceJump(a.bits, b.bits);
    noter(entreFantomes, r, `${id} ${a.nom}/${b.nom}`);
    couples.push({ r, paire: a.nom === "author" || b.nom === "author" ? "Diamant/bot" : "bot/bot" });
    maxNiveau = Math.max(maxNiveau, r);
  }
  // 1b. d'autres parties finies du joueur fictif
  const niveau = ouvert.niveau;
  const reprise = repriseParPhase(niveau);
  for (let g = 0; g < GRAINES; g++) {
    const tirees = demoAttempts(niveau.level, niveau.replay, GRAINE_DE_BASE + g, { attempts: ESSAIS, maxLives: VIES[g % VIES.length]!, reprise });
    tirees.forEach((a, k) => {
      if (a.end !== "arrivée") return;
      const bits = pasDeCommandes(a.replay);
      let m = 0;
      for (const ref of refs) m = Math.max(m, ressemblanceJump(bits, ref.bits));
      noter(autresParties, m, `${id} graine ${g} essai ${k}`);
      autresPartiesListe.push(m);
      maxNiveau = Math.max(maxNiveau, m);
    });
  }
  maxParNiveau.set(id, maxNiveau);

  // 2. les copies déguisées
  for (const ref of refs) {
    const base = bitsDe(ref.replay);
    DEGUISEMENTS.forEach((d, di) => {
      const c = copies.get(d.nom)!;
      for (let f = 0; f < (d.fois ?? 1); f++) {
        const h = hasard(0x5eed + i * 131 + di * 17 + refs.indexOf(ref) + f * 7919);
        const bits = d.faire(base, h);
        const coupee = coupeALArrivee(ouvert, ref.replay, bits);
        const sim = ressemblanceJump(Uint8Array.from(bits), ref.bits);
        noter(c.sim, sim, `${id} ${ref.nom}`);
        c.total++;
        if (coupee) {
          c.finies++;
          noter(c.simFinies, ressemblanceJump(pasDeCommandes(coupee.replay), ref.bits), `${id} ${ref.nom}`);
        }
      }
    });
  }
  process.stderr.write(`${id} ok\n`);
}

const ligne = (s: Stat) => `n = ${s.n} · min ${f3(s.min)} · moyenne ${f3(s.somme / Math.max(1, s.n))} · maximum ${f3(s.max)} (${s.ou})`;
console.log(`\nSeuil actuel : ${SEUIL_COPIE_FANTOME_JUMP}`);
console.log(`\n== Parties indépendantes ==`);
console.log(`les fantômes entre eux       : ${ligne(entreFantomes)}`);
console.log(`autres parties du joueur fictif contre les 4 fantômes : ${ligne(autresParties)}`);
for (const paire of ["Diamant/bot", "bot/bot"]) {
  const v = couples.filter((c) => c.paire === paire).map((c) => c.r).sort((a, b) => a - b);
  const q = (p: number) => f3(v[Math.min(v.length - 1, Math.floor(p * v.length))] ?? 0);
  console.log(`  ${paire} (${v.length} couples) : médiane ${q(0.5)} · 90 % ${q(0.9)} · 99 % ${q(0.99)} · maximum ${q(1)}`);
}
for (const seuil of [0.8, 0.9, 0.95]) console.log(`  parties du joueur fictif au-dessus de ${seuil} : ${autresPartiesListe.filter((v) => v >= seuil).length}/${autresPartiesListe.length}`);
const parNiveau = [...maxParNiveau.values()].sort((a, b) => a - b);
console.log(`maximum par niveau : de ${f3(parNiveau[0] ?? 0)} à ${f3(parNiveau[parNiveau.length - 1] ?? 0)} (médiane ${f3(parNiveau[Math.floor(parNiveau.length / 2)] ?? 0)})`);
console.log(`\n== Copies déguisées (${copies.get("exacte")!.total} copies de base : niveaux × 4 fantômes) ==`);
for (const [nom, c] of copies) {
  console.log(`${nom.padEnd(32)} ressemblance min ${f3(c.sim.min)} · moyenne ${f3(c.sim.somme / Math.max(1, c.sim.n))} · finissent ${c.finies}/${c.total}${c.finies > 0 ? ` · ressemblance des finies : min ${f3(c.simFinies.min)}` : ""}`);
}
console.log(`\n(${Math.round((Date.now() - t0) / 1000)} s)`);
