import { BONUS_PLATEAU_VIDE, COLONNES, dailyBlocks, LIGNES, peutPoser, PIECES, type Piece, POINTS_EFFACEMENT, POSES_SANS_EFFACEMENT_MAX, rangee, TAILLE_SERIE } from "../src/index";
import { evaluerGrille, POIDS_DIAMANT } from "../src/evaluation";
import { coupFaible } from "../src/faible";
import { caseDe, casesDePiece, caseTournee, casesPleines, configSurprises, derouler, type Element, ELEMENTS, estSpecial, grilleDeCases, MASQUE_A, MASQUE_B, numeroDeFamille, PartieSurprises, type Porte, type PoseSurprises, ROTATION } from "../src/surprises/index";
import { arg, nombre, premierJour } from "./aide";

// Lot B9 — les premières mesures des surprises : `npm run mesure:surprises -w @cdj/blocks-sim -- [--graines=300] [--bots=faible,moyen,fort] [--configs=sans,A,B,AB,bombe…] [--rythme=9] [--durete=0] [--options=3] [--jusqua=2000] [--json]`.
// Les bots du jeu, adaptés simplement : ils voient l'effet entier d'une pose (chaîne comprise), jamais ce qui vient après la série. **Faible** : il joue comme sans surprises et ne sort un pouvoir que bloqué. **Moyen** : la meilleure pose
// immédiate ; il sort un pouvoir quand il améliore nettement la suite. **Fort** : le meilleur ordre de la série, en faisceau ; il garde ses pouvoirs pour un blocage, ou les joue avant de les perdre.

interface Etat {
  cases: Uint8Array;
  combo: number;
  sans: number;
  gain: number;
}
/** Une pièce à poser, dans un sens donné : `tours` quarts de tour d'abord (une pièce libérée par « Tourner »). */
interface Sens {
  e: number;
  tours: number;
  piece: Piece;
  porte: Porte | null;
  cases: number[];
}
interface Coup {
  e: number;
  tours: number;
  col: number;
  ligne: number;
}
const RANGS = new Uint8Array(LIGNES);
const evaluer = (cases: Uint8Array): number => {
  const g = grilleDeCases(cases);
  for (let l = 0; l < LIGNES; l++) RANGS[l] = rangee(g, l);
  return evaluerGrille(RANGS);
};
function sensDe(p: PartieSurprises): Sens[] {
  const out: Sens[] = [];
  p.dernieresPieces.forEach((piece, e) => {
    if (!piece) return;
    let q = piece;
    let porte = p.portes[e]!;
    const vus = new Set<number>();
    for (let tours = 0; tours < (p.tournantes[e] ? 4 : 1); tours++) {
      if (!vus.has(q.id)) out.push({ e, tours, piece: q, porte, cases: casesDePiece(q) });
      vus.add(q.id);
      if (porte) porte = { special: porte.special, case: caseTournee(q, porte.case) };
      q = PIECES[ROTATION[q.id]!]!;
    }
  });
  return out;
}
/** L'effacement après des cases ajoutées : la même règle que la partie. */
function apres(cases: Uint8Array, de: Etat, points: number, compte: boolean): Etat {
  const m = casesPleines(cases);
  let { combo, sans } = de;
  let gain = de.gain + points;
  if (m.n > 0) {
    combo++;
    sans = 0;
    gain += derouler(cases, m.liste, POINTS_EFFACEMENT * m.n * m.n * combo, combo, (options & 2) !== 0).total;
    if (cases.every((v) => v === 0)) gain += BONUS_PLATEAU_VIDE;
  } else if (compte && ++sans >= POSES_SANS_EFFACEMENT_MAX) combo = 0;
  return { cases, combo, sans, gain };
}
function essayer(de: Etat, s: Sens, col: number, ligne: number): Etat {
  const cases = de.cases.slice();
  const fam = numeroDeFamille(s.piece.famille);
  for (const c of s.cases) cases[ligne * COLONNES + col + c] = caseDe(fam, s.porte?.case === c ? s.porte.special : null);
  return apres(cases, de, s.piece.cases, true);
}
const etatDe = (p: PartieSurprises): Etat => ({ cases: p.cases, combo: p.combo, sans: p.sansEffacement, gain: 0 });
const valeur = (e: Etat): number => POIDS_DIAMANT.point * e.gain + evaluer(e.cases);

/** Toutes les poses d'un état, avec leur valeur. */
function poses(de: Etat, sens: readonly Sens[], voir: (c: Coup, e: Etat, v: number) => void): void {
  const g = grilleDeCases(de.cases);
  for (const s of sens) for (let ligne = 0; ligne + s.piece.hauteur <= LIGNES; ligne++) for (let col = 0; col + s.piece.largeur <= COLONNES; col++) {
    if (!peutPoser(g, s.piece, col, ligne)) continue;
    const e = essayer(de, s, col, ligne);
    voir({ e: s.e, tours: s.tours, col, ligne }, e, valeur(e));
  }
}
interface Plan {
  coups: Coup[];
  valeur: number;
  complet: boolean;
}
/** Le faisceau : `profondeur` 1 = la meilleure pose immédiate (moyen), 3 = la série entière (fort). */
function planifier(p: PartieSurprises, profondeur: number, largeur: number): Plan {
  const sens = sensDe(p);
  const reste = Math.min(profondeur, p.restantesCount);
  let faisceau: { etat: Etat; coups: Coup[]; v: number }[] = [{ etat: etatDe(p), coups: [], v: -Infinity }];
  let mort: Plan = { coups: [], valeur: -Infinity, complet: false };
  for (let n = 0; n < reste; n++) {
    const suivants = new Map<string, { etat: Etat; coups: Coup[]; v: number }>();
    let seuil = -Infinity;
    for (const b of faisceau) {
      let enfants = 0;
      poses(b.etat, sens.filter((s) => !b.coups.some((c) => c.e === s.e)), (coup, etat, v) => {
        enfants++;
        if (v <= seuil) return;
        const cle = `${b.coups.reduce((m, c) => m | (1 << c.e), 1 << coup.e)}.${etat.combo}.${etat.sans}.${etat.cases.join("")}`;
        const deja = suivants.get(cle);
        if (deja && deja.v >= v) return;
        suivants.set(cle, { etat, coups: [...b.coups, coup], v });
        if (suivants.size > largeur * 4) {
          const tri = [...suivants].sort((x, y) => y[1].v - x[1].v).slice(0, largeur);
          suivants.clear();
          for (const [k, x] of tri) suivants.set(k, x);
          seuil = tri.at(-1)![1].v;
        }
      });
      if (enfants === 0 && b.coups.length > 0 && b.v > mort.valeur) mort = { coups: b.coups, valeur: b.v, complet: false };
    }
    if (suivants.size === 0) return mort;
    faisceau = [...suivants.values()].sort((x, y) => y.v - x.v).slice(0, largeur);
  }
  return { coups: faisceau[0]!.coups, valeur: faisceau[0]!.v, complet: reste > 0 };
}

/** Les emplois d'un pouvoir qui valent la peine d'être essayés : toutes les pièces, ou les six meilleures cases. */
function candidats(p: PartieSurprises, rang: number): number[] {
  const cibles = p.cibles(rang);
  if (p.reserve[rang] !== "marteau" && p.reserve[rang] !== "case") return cibles;
  return cibles
    .map((c) => {
      const cases = p.cases.slice();
      if (p.reserve[rang] === "marteau") return { c, v: evaluer((derouler(cases, [c], 0, 1), cases)) };
      cases[c] = caseDe(1, null);
      return { c, v: valeur(apres(cases, etatDe(p), 1, false)) };
    })
    .sort((a, b) => b.v - a.v)
    .slice(0, 6)
    .map((x) => x.c);
}

type Bot = "faible" | "moyen" | "fort";
/** Ce qu'un pouvoir doit rapporter pour que le bot moyen le joue sans y être forcé (dix fois des points, ou des trous évités). */
const GAIN_VOULU = 200;
/** Le pouvoir à jouer maintenant, ou `null`. */
function pouvoirVoulu(p: PartieSurprises, bot: Bot, sans: Plan): { rang: number; cible: number } | null {
  if (p.reserve.length === 0) return null;
  const force = p.sursis || (bot === "fort" && !sans.complet);
  const perdu = (p.annonce()?.remplace ?? null) !== null && p.annonce()!.dans === 1 && bot !== "faible";
  if (bot !== "moyen" && !force && !perdu) return null;
  const [prof, larg] = bot === "fort" ? [TAILLE_SERIE, 3] : [1, 1];
  let meilleur: { rang: number; cible: number } | null = null;
  let mieux = p.sursis ? -Infinity : sans.valeur + (force || perdu ? 0 : GAIN_VOULU);
  let complet = sans.complet;
  p.reserve.forEach((pouvoir, rang) => {
    if (p.reserve.indexOf(pouvoir) !== rang || (perdu && !force && rang !== 0)) return;
    if (pouvoir === "echanger" && !force) return; // un joueur ne sait pas ce qu'il recevra : seulement pour se débloquer
    for (const cible of p.sursis && bot === "faible" ? p.cibles(rang) : candidats(p, rang)) {
      const c = p.copie();
      const avant = c.score;
      c.jouerPouvoir(rang, cible);
      if (c.finie) continue;
      const plan = planifier(c, prof, larg);
      const v = plan.valeur + POIDS_DIAMANT.point * (c.score - avant) - (c.sursis ? 1e6 : 0);
      if (bot === "fort" && complet && !plan.complet) continue;
      if (v > mieux || (bot === "fort" && plan.complet && !complet)) {
        mieux = v;
        complet = plan.complet;
        meilleur = { rang, cible };
      }
    }
  });
  if (meilleur === null && p.sursis) for (let rang = 0; rang < p.reserve.length; rang++) for (const cible of p.cibles(rang)) {
    const c = p.copie();
    c.jouerPouvoir(rang, cible);
    if (!c.finie) return { rang, cible };
  }
  return meilleur;
}

interface Compte {
  arrives: number;
  serts: number;
  points: number;
  cases: number;
  /** Les emplois où, sans lui, la partie était finie. */
  sauves: number;
}
interface Bilan {
  score: number;
  poses: number;
  combo: number;
  chaineMax: number;
  fusions: number;
  comptes: Record<Element, Compte>;
}
function jouerUne(jour: number, bot: Bot, elements: number, rythme: number, jusqua: number): Bilan {
  const p = new PartieSurprises(dailyBlocks(jour), configSurprises(elements, rythme, durete, options));
  const comptes = Object.fromEntries(ELEMENTS.map((e) => [e, { arrives: 0, serts: 0, points: 0, cases: 0, sauves: 0 }])) as Record<Element, Compte>;
  let chaineMax = 0;
  let fusions = 0;
  let serie = 0;
  const lire = (etapes: PoseSurprises["etapes"], total: number): void => {
    chaineMax = Math.max(chaineMax, etapes.at(-1)?.rang ?? 0);
    const multi = etapes.reduce((m, e) => (e.genre === "etoile" ? m * (e.fusion ? 3 : 2) : m), 1);
    fusions += etapes.filter((e) => e.fusion).length;
    let aimant = false;
    for (const e of etapes) {
      if (e.genre === "etoile") comptes.etoile.points += Math.round(total / 2 / Math.max(1, multi / 2));
      const qui = e.genre === "lignes" ? (aimant ? comptes.aimant : null) : comptes[e.genre];
      aimant = e.genre === "aimant" || (e.genre === "lignes" && aimant);
      if (!qui) continue;
      if (e.genre !== "lignes") qui.serts++;
      qui.points += e.points * multi;
      qui.cases += e.cases.length;
    }
  };
  let plan: Coup[] = [];
  while (!p.finie && p.poses < jusqua) {
    if (p.serie !== serie) {
      serie = p.serie;
      plan = [];
    }
    const neuf = plan.length === 0;
    const pr: Plan = !neuf ? { coups: plan, valeur: 0, complet: true } : bot === "faible" ? { coups: [], valeur: -Infinity, complet: true } : planifier(p, bot === "fort" ? TAILLE_SERIE : 1, 8);
    const pouvoir = neuf ? pouvoirVoulu(p, bot, pr) : null;
    if (pouvoir) {
      const sauve = p.sursis;
      const coup = p.jouerPouvoir(pouvoir.rang, pouvoir.cible)!;
      comptes[coup.pouvoir].serts++;
      comptes[coup.pouvoir].points += coup.gain;
      if (sauve) comptes[coup.pouvoir].sauves++;
      lire(coup.etapes, coup.chaine);
      plan = [];
      continue;
    }
    let c: Coup | undefined;
    if (bot === "faible") {
      const f = coupFaible(p);
      // Une pièce libérée : il la tourne jusqu'à ce qu'elle rentre.
      if (!f) {
        const e = p.tournantes.findIndex((t, i) => t && p.piece(i));
        p.tournerEncore(e);
        continue;
      }
      c = { ...f, e: f.emplacement, tours: 0 };
    } else {
      plan = [...pr.coups];
      c = plan.shift();
    }
    if (!c) throw new Error("aucun coup");
    for (let k = 0; k < c.tours; k++) p.tournerEncore(c.e);
    const annonce = p.annonce();
    const pose = p.poser(c.e, c.col, c.ligne);
    if (!pose) throw new Error("coup illégal");
    lire(pose.etapes, pose.chaine);
    if (pose.serieNouvelle && annonce && annonce.dans === 1) comptes[annonce.element].arrives++;
  }
  return { score: p.score, poses: p.poses, combo: p.comboMax, chaineMax, fusions, comptes };
}

const quantile = (v: number[], q: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))]!;
const N = nombre("graines", 300);
const rythme = nombre("rythme", 9);
const jusqua = nombre("jusqua", 2000);
const durete = nombre("durete", 0);
const options = nombre("options", 3); // 1 : accéléré, 2 : combinaisons
const MASQUES: Record<string, number> = { sans: 0, A: MASQUE_A, B: MASQUE_B, AB: MASQUE_A | MASQUE_B, ...Object.fromEntries(ELEMENTS.map((e, i) => [e, 1 << i])) };
for (const bot of (arg("bots") ?? "faible,moyen,fort").split(",") as Bot[]) {
  for (const nom of (arg("configs") ?? "sans,A,B,AB").split(",")) {
    const t0 = performance.now();
    const elements = MASQUES[nom] ?? nom.split("+").reduce((m, e) => m | MASQUES[e]!, 0);
    const bilans = Array.from({ length: N }, (_, i) => jouerUne(premierJour() + i, bot, elements, rythme, jusqua));
    const s = bilans.map((b) => b.score);
    const n = bilans.map((b) => b.poses);
    const c = bilans.map((b) => b.chaineMax);
    console.log(`${bot} | ${nom} | rythme ${rythme} | dureté ${durete} | options ${options} | fusions ${(bilans.reduce((a, b) => a + b.fusions, 0) / N).toFixed(1)}/partie | score ${quantile(s, 0.1)} / ${quantile(s, 0.5)} / ${quantile(s, 0.9)} | pièces ${quantile(n, 0.1)} / ${quantile(n, 0.5)} / ${quantile(n, 0.9)} | plafond ${n.filter((x) => x >= jusqua).length} | chaîne méd. ${quantile(c, 0.5)} max ${Math.max(...c)} | ${((performance.now() - t0) / 1000).toFixed(0)} s`);
    ELEMENTS.forEach((e, i) => {
      if (!(elements & (1 << i))) return;
      const t = bilans.reduce((a, b) => ({ arrives: a.arrives + b.comptes[e].arrives, serts: a.serts + b.comptes[e].serts, points: a.points + b.comptes[e].points, cases: a.cases + b.comptes[e].cases, sauves: a.sauves + b.comptes[e].sauves }), { arrives: 0, serts: 0, points: 0, cases: 0, sauves: 0 });
      const par = Math.max(1, t.serts);
      console.log(`   ${e.padEnd(9)} reçu ${(t.arrives / N).toFixed(1)}/partie · sert ${Math.round((100 * t.serts) / Math.max(1, t.arrives))} % · ${(t.points / par).toFixed(0)} pts et ${(t.cases / par).toFixed(1)} cases par emploi${estSpecial(e) ? "" : ` · ${Math.round((100 * t.sauves) / par)} % pour se débloquer`}`);
    });
  }
}
