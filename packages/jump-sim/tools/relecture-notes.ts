import { TICK_RATE } from "../src/constants";

// Lot JCG8 — **les critères de la relecture de la campagne** (outil hors CI, mais **le test « prêt à figer » les relit** : `test/campagnePretAFiger.test.ts`). Une seule définition : les planches
// (`campagne-planches.ts`) et le test notent avec les mêmes seuils. Règles écrites aussi dans `docs/jump/campagne-lot-jcg6.md`, « La relecture (lot JCG8) ».

export type Note = "ok" | "attention" | "refuse";
export const SYMBOLE: Record<Note, string> = { ok: "✔", attention: "⚠", refuse: "✘" };
const pire = (...n: Note[]): Note => (n.includes("refuse") ? "refuse" : n.includes("attention") ? "attention" : "ok");

/** Les seuils des médailles du registre, en pas (le Diamant est le temps de l'auteur). */
export interface Seuils {
  author: number;
  gold: number;
  silver: number;
  bronze: number;
}

// ——— Les médailles : des écarts sains ———

/** Chaque écart entre deux médailles d'au moins 1,5 s, un écart qui ne tombe pas sous 45 % du précédent (un palier trop étroit rend deux médailles presque confondues), et le Bronze entre 135 et 185 % du Diamant. */
export const ECART_MIN_S = 1.5;
export const BRONZE_MIN = 1.35;
export const BRONZE_MAX = 1.85;
/** Un écart d'au moins cette part du précédent. */
export const ECART_RETRECI = 0.45;

export interface BilanMedailles {
  ecarts: [number, number, number];
  bronzePct: number;
  note: Note;
  problemes: string[];
}

export function bilanMedailles(m: Seuils): BilanMedailles {
  const s = (v: number) => v / TICK_RATE;
  const ecarts: [number, number, number] = [s(m.gold - m.author), s(m.silver - m.gold), s(m.bronze - m.silver)];
  const bronze = m.bronze / m.author;
  const problemes: string[] = [];
  let note: Note = "ok";
  ecarts.forEach((e, k) => {
    if (e < ECART_MIN_S) {
      problemes.push(`écart ${["Diamant-Or", "Or-Argent", "Argent-Bronze"][k]} de ${e.toFixed(1)} s (< ${ECART_MIN_S})`);
      note = e < 1 ? "refuse" : pire(note, "attention");
    }
  });
  for (let k = 1; k < 3; k++) {
    if (ecarts[k]! < ecarts[k - 1]! * ECART_RETRECI) {
      problemes.push(`l'écart tombe sous 45 % du précédent (${ecarts[k - 1]!.toFixed(1)} → ${ecarts[k]!.toFixed(1)} s)`);
      note = pire(note, "attention");
    }
  }
  if (bronze < BRONZE_MIN || bronze > BRONZE_MAX) {
    problemes.push(`Bronze à ${Math.round(bronze * 100)} % du Diamant (hors ${BRONZE_MIN * 100}–${BRONZE_MAX * 100})`);
    note = bronze < BRONZE_MIN - 0.1 || bronze > BRONZE_MAX + 0.1 ? "refuse" : pire(note, "attention");
  }
  return { ecarts, bronzePct: Math.round(bronze * 100), note, problemes };
}

// ——— La courbe de difficulté ———

/** Dans un monde la difficulté composite monte « sans à-coup » : un niveau n'est pas plus facile que le précédent de plus de 2, ni plus dur de plus de 8. */
export const PAS_MIN = -2;
export const PAS_MAX = 8;
/** Le premier niveau d'un monde n'est pas plus facile que le premier du monde d'avant de plus de 2 (la difficulté monte d'un monde à l'autre) ; le dernier d'un monde est plus dur que le premier. */
export const PREMIER_MIN = -2;

export function noteCourbe(difficultes: readonly number[][], monde: number, niveau: number): { note: Note; texte: string } {
  const d = difficultes[monde]![niveau]!;
  if (niveau === 0) {
    if (monde === 0) return { note: "ok", texte: `départ de la campagne (${d})` };
    const avant = difficultes[monde - 1]![0]!;
    const pas = d - avant;
    return { note: pas >= PREMIER_MIN ? "ok" : "refuse", texte: `premier du monde : ${d} (${pas >= 0 ? "+" : ""}${pas} sur le premier du monde d'avant)` };
  }
  const pas = d - difficultes[monde]![niveau - 1]!;
  const note: Note = pas >= PAS_MIN && pas <= PAS_MAX ? (pas < 0 || pas > 6 ? "attention" : "ok") : "refuse";
  return { note, texte: `${d} (${pas >= 0 ? "+" : ""}${pas} sur le niveau d'avant)` };
}

/** Les moyennes par monde doivent monter strictement ; rend les problèmes (vide : la courbe est bonne). */
export function problemesCourbe(difficultes: readonly number[][]): string[] {
  const p: string[] = [];
  const moy = difficultes.map((m) => m.reduce((a, b) => a + b, 0) / m.length);
  for (let k = 1; k < moy.length; k++) if (moy[k]! <= moy[k - 1]!) p.push(`monde ${k + 1} : moyenne ${moy[k]!.toFixed(1)} ≤ monde ${k} (${moy[k - 1]!.toFixed(1)})`);
  difficultes.forEach((m, k) => {
    if (m[m.length - 1]! <= m[0]!) p.push(`monde ${k + 1} : le dernier niveau n'est pas plus dur que le premier`);
    for (let n = 1; n < m.length; n++) {
      const pas = m[n]! - m[n - 1]!;
      if (pas < PAS_MIN || pas > PAS_MAX) p.push(`${k + 1}-${n + 1} : pas de difficulté ${pas}`);
    }
    if (k > 0 && m[0]! - difficultes[k - 1]![0]! < PREMIER_MIN) p.push(`${k + 1}-1 : plus facile que ${k}-1`);
  });
  return p;
}

// ——— La lisibilité ———

export function noteLisibilite(m: { aveugles: number; surgis: number; tendues: number; concentration: number; apresReprise: number; place: string }): { note: Note; texte: string } {
  // Lot JCG10 : aucun saut à l'aveugle (« un danger peut être retors, jamais invisible ») : un seul suffit à refuser, `campagnePretAFiger.test.ts` le garantit sur les 48 niveaux.
  const a: Note = m.aveugles === 0 ? "ok" : "refuse";
  const s: Note = m.surgis <= 1 ? "ok" : m.surgis <= 2 ? "attention" : "refuse";
  const t: Note = m.tendues === 0 ? "ok" : m.tendues === 1 ? "attention" : "refuse";
  const c: Note = m.concentration >= 0.55 ? "attention" : "ok";
  const r: Note = m.apresReprise > 0.15 ? "attention" : "ok";
  // Le premier niveau est jugé sans indulgence : aucun défaut.
  const strict: Note = m.place === "1-1" && (m.aveugles > 0 || m.surgis > 0 || m.tendues > 0) ? "refuse" : "ok";
  return {
    note: pire(a, s, t, c, r, strict),
    texte: `${m.aveugles} saut(s) à l'aveugle, ${m.surgis} danger(s) surgi(s) hors de l'écran, ${m.tendues} reprise(s) tendue(s)${m.concentration >= 0.55 ? `, point chaud (${Math.round(m.concentration * 100)} % des morts dans un morceau)` : ""}`,
  };
}

// ——— L'intérêt ———

/** Un morceau « très repris » : présent dans au moins `REPRIS` niveaux de la campagne. Un niveau qui en aligne `TROP_REPRIS` ou plus est noté. */
export const REPRIS = 6;
export const TROP_REPRIS = 7;

export function noteInteret(m: { familles: number; minFamilles?: number; proche: { place: string; r: number }; repris: number; fort: string }): { note: Note; texte: string } {
  const mini = m.minFamilles ?? 3;
  const f: Note = m.familles >= mini ? "ok" : m.familles === mini - 1 ? "attention" : "refuse";
  const r: Note = m.proche.r <= 0.3 ? "ok" : m.proche.r <= 0.4 ? "attention" : "refuse";
  const u: Note = m.repris < TROP_REPRIS ? "ok" : m.repris < TROP_REPRIS + 3 ? "attention" : "refuse";
  return { note: pire(f, r, u), texte: `moment fort : ${m.fort} ; ${m.familles} familles de dangers ; le plus proche : ${m.proche.place} (${Math.round(m.proche.r * 100)} % de morceaux communs) ; ${m.repris} morceau(x) très repris` };
}
