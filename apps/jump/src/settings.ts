import type { KeyValue } from "./memory";
import { storageKey } from "./storage";
import { BUTTON_SIZES, type ButtonSize } from "./touch";

// Réglages du joueur (lot 8) : son, vibrations, tremblement, effets visuels, mouvement réduit. Mémorisés sous `jump:settings`, lectures et
// écritures **toujours protégées** (le jeu marche sans stockage). Ils ne touchent jamais à la simulation : une partie n'est jamais
// `tuned` à cause d'eux (seuls les réglages du personnage, `?debug&tune`, le font).

export const SETTINGS_KEY = storageKey("settings");
/** À monter quand un défaut change de sens (un enregistrement plus ancien reprend alors ce défaut). */
export const SETTINGS_VERSION = 1;

export type EffectsLevel = "normal" | "reduit" | "aucun";
export const EFFECTS_LEVELS: readonly EffectsLevel[] = ["normal", "reduit", "aucun"];
/** Lot 14 : « Secousses de l'écran » (la mort seulement) : Normales, Réduites (moitié) ou Aucune. Même vocabulaire que les effets. */
export type ShakeLevel = EffectsLevel;

export interface PlayerSettings {
  /** Volume général, effets sonores, ambiance (lot 9) : 0 … 1. */
  volume: number;
  sfx: number;
  ambience: number;
  vibration: boolean;
  /** Secousses de l'écran (lot 14 : la mort ; Réduites par défaut si le système demande un mouvement réduit). */
  shake: ShakeLevel;
  effects: EffectsLevel;
  /** Mouvement réduit : ni secousse, ni particules, ni traînée, écrasement discret. Par défaut : ce que demande le système. */
  reducedMotion: boolean;
  /** Lot JCG3 : « Réduire les effets » : ni éclat de lumière (départ, points de passage, mort), ni coup de zoom, ni image figée ; les grands mots et les sons restent. Non par défaut. */
  reduceFx: boolean;
  /** Lot P2 (plateforme) : le fantôme du premier du classement (oui par défaut). `?ghost=` l'emporte sans toucher au réglage. */
  firstGhost: boolean;
  /** Lot P3 (plateforme) : les taches de tout le monde (les morts des autres joueurs du jour, plus pâles que les tiennes ; oui par défaut). */
  othersStains: boolean;
  /** Lot I5 : « Son : oui / non » de la pause (coupe tout le son sans toucher aux volumes ; oui par défaut). */
  sound: boolean;
  /** Lot JCG4 : le tutoriel d'arrivée a été fait (fini ou passé) : il ne se relance plus tout seul. Un réglage gardé (`jump:settings`, `CLES_GARDEES`) : le « Nouveau départ » ne le remet pas à zéro. */
  tutoriel: boolean;
  /** Taille des boutons tactiles dessinés (petits, moyens, grands ; moyens par défaut) : seul le visuel change, les zones de toucher suivent les flèches. */
  buttonSize: ButtonSize;
}

export function defaultSettings(systemReducedMotion = false): PlayerSettings {
  return { volume: 0.8, sfx: 1, ambience: 0.7, vibration: true, shake: systemReducedMotion ? "reduit" : "normal", effects: "normal", reducedMotion: systemReducedMotion, reduceFx: false, firstGhost: true, othersStains: true, sound: true, tutoriel: false, buttonSize: "medium" };
}

const unit = (v: unknown, d: number): number => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === "boolean" ? v : d);

/** Lit un enregistrement (texte JSON ou null) : chaque champ absent ou invalide reprend son défaut. */
export function parseSettings(raw: string | null, systemReducedMotion = false): PlayerSettings {
  const d = defaultSettings(systemReducedMotion);
  if (!raw) return d;
  let o: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return d;
    o = parsed as Record<string, unknown>;
  } catch {
    return d;
  }
  if (o.v !== SETTINGS_VERSION) return d;
  return {
    volume: unit(o.volume, d.volume),
    sfx: unit(o.sfx, d.sfx),
    ambience: unit(o.ambience, d.ambience),
    vibration: bool(o.vibration, d.vibration),
    // Avant le lot 14, « oui / non » : non devient Aucune, oui reprend le défaut.
    shake: EFFECTS_LEVELS.includes(o.shake as ShakeLevel) ? (o.shake as ShakeLevel) : o.shake === false ? "aucun" : d.shake,
    effects: EFFECTS_LEVELS.includes(o.effects as EffectsLevel) ? (o.effects as EffectsLevel) : d.effects,
    reducedMotion: bool(o.reducedMotion, d.reducedMotion),
    reduceFx: bool(o.reduceFx, d.reduceFx),
    firstGhost: bool(o.firstGhost, d.firstGhost),
    othersStains: bool(o.othersStains, d.othersStains),
    sound: bool(o.sound, d.sound),
    tutoriel: bool(o.tutoriel, d.tutoriel),
    buttonSize: BUTTON_SIZES.includes(o.buttonSize as ButtonSize) ? (o.buttonSize as ButtonSize) : d.buttonSize,
  };
}

export function loadSettings(store: KeyValue | null, systemReducedMotion = false): PlayerSettings {
  let raw: string | null = null;
  try {
    raw = store?.getItem(SETTINGS_KEY) ?? null;
  } catch {
    raw = null;
  }
  return parseSettings(raw, systemReducedMotion);
}

/** Écrit les réglages ; rend faux si le stockage manque ou lève (rien n'est perdu pour la partie en cours). */
export function saveSettings(store: KeyValue | null, s: PlayerSettings): boolean {
  if (!store) return false;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: SETTINGS_VERSION, ...s }));
    return true;
  } catch {
    return false;
  }
}

/** Ce que les réglages (et `?fx=off`) permettent à l'affichage : affichage seulement, la simulation n'en sait rien. */
export interface FeelLevels {
  /** Part des particules gardées (0 : aucune ; la mort compris). */
  particles: number;
  /** Poussière de course, frottement de glisse, traînée : les effets continus. */
  continuous: boolean;
  /** Amplitude du tremblement (0 : aucun). */
  shake: number;
  /** Amplitude de l'écrasement et de l'étirement (1 : ceux du lot 8 ; ceux du lot 1 valent ≈ 0,7). */
  squash: number;
  /** Le fanion se lève en douceur (sinon il est posé tout de suite en haut). */
  animate: boolean;
  /**
   * Lot 8b : amplitude des mouvements du corps (rebond à chaque pas, penché, respiration, inclinaison du dérapage) : 0 avec le mouvement
   * réduit ou « effets : aucun », 0,6 en effets réduits. Les pieds et les yeux, eux, font partie du personnage : toujours animés.
   */
  body: number;
  vibration: boolean;
  /** Lot 9 : décor allégé (la moitié) et un seul plan de parallaxe, avec les effets réduits ou « aucun » (et `?fx=off`). */
  decorLite: boolean;
  parallaxLite: boolean;
  /** Lot 9 : défilement de la parallaxe (1) ou plans figés à l'écran (0, mouvement réduit). */
  parallaxMotion: number;
}

/**
 * Niveaux d'effets. `fxParam` : faux avec `?fx=off` (comme « effets : aucun », sans toucher au réglage mémorisé). Le mouvement réduit
 * coupe particules, secousses et traînée, et garde un écrasement discret. Les taches de peinture ne dépendent jamais de ceci.
 */
export function feelLevels(s: PlayerSettings, fxParam = true): FeelLevels {
  const effects: EffectsLevel = fxParam ? s.effects : "aucun";
  const calm = s.reducedMotion;
  const particles = calm || effects === "aucun" ? 0 : effects === "reduit" ? 0.5 : 1;
  const shakeAmp = calm || s.shake === "aucun" || effects === "aucun" ? 0 : (s.shake === "reduit" ? 0.5 : 1) * (effects === "reduit" ? 0.5 : 1);
  return {
    particles,
    continuous: particles === 1,
    shake: shakeAmp,
    squash: calm ? 0.35 : effects === "aucun" ? 0.7 : effects === "reduit" ? 0.85 : 1,
    animate: !calm && effects !== "aucun",
    body: calm || effects === "aucun" ? 0 : effects === "reduit" ? 0.6 : 1,
    vibration: s.vibration,
    decorLite: effects !== "normal",
    parallaxLite: effects !== "normal",
    parallaxMotion: calm ? 0 : 1,
  };
}
