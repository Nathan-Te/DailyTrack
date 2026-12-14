import { copyText } from "./clipboard";
import { FX_DEFAUT, type ReglagesFx } from "./sensationsLogique";
import { storageKey, gameStorage } from "./storage";

// Lot JCG3 — le panneau de dosage des sensations de Jump (`?debug&fx`, sur le modèle de celui de Track, lot TCG1 : `apps/web/src/sensationsPanneau.ts`) : un curseur par effet, appliqué tout de suite,
// et « Copier les réglages » (JSON, dans l'ordre de `FX_DEFAUT`) à envoyer à la conversation de la plateforme → retouche « b ». Chargé à la demande : rien dans le premier chargement.
// Outil interne de Nathan, en français (exempté du test des chaînes en dur : packages/ui/test/applications.ts). Présentation seule : une partie reste classée.

interface Curseur {
  reg: keyof ReglagesFx;
  nom: string;
  min: number;
  max: number;
  pas: number;
}

/** Les curseurs, dans l'ordre d'une partie : départ, saut, voie et morceaux, points de passage, mort, arrivée. Un par clé de `FX_DEFAUT` (test). */
export const CURSEURS_FX: readonly Curseur[] = [
  { reg: "decompte", nom: "Départ : taille du « 3, 2, 1, Partez ! » (0 : l'annonce du HUD)", min: 0, max: 2, pas: 0.05 },
  { reg: "bip", nom: "Départ : volume des bips", min: 0, max: 2, pas: 0.05 },
  { reg: "eclatGo", nom: "Départ : éclat de lumière au « Partez ! »", min: 0, max: 2, pas: 0.05 },
  { reg: "coupGo", nom: "Départ : coup de zoom au « Partez ! »", min: 0, max: 2, pas: 0.05 },
  { reg: "saut", nom: "Saut : nuage au décollage", min: 0, max: 3, pas: 0.05 },
  { reg: "atterrissage", nom: "Saut : nuage à la réception", min: 0, max: 3, pas: 0.05 },
  { reg: "voieLente", nom: "Seconde voie : éclat, onde et son à l'entrée", min: 0, max: 2, pas: 0.05 },
  { reg: "morceau", nom: "Passage d'un morceau : trait de lumière et tic", min: 0, max: 2, pas: 0.05 },
  { reg: "flashPoint", nom: "Point de passage : flash du bord de l'écran", min: 0, max: 2, pas: 0.05 },
  { reg: "ecartGrand", nom: "Point de passage : écart en grand, durée (s ; 0 : coupé)", min: 0, max: 2.5, pas: 0.05 },
  { reg: "serie", nom: "Série en avance : affichée dès (0 : jamais)", min: 0, max: 6, pas: 1 },
  { reg: "carillon", nom: "Carillon : volume", min: 0, max: 2, pas: 0.05 },
  { reg: "carillonPas", nom: "Carillon : demi-tons de plus par point en avance", min: 0, max: 5, pas: 1 },
  { reg: "grandMot", nom: "Grands mots (RECORD, ARRIVÉE, cause de la mort) : taille", min: 0, max: 2, pas: 0.05 },
  { reg: "mortGel", nom: "Mort : image figée (ms ; 0 : coupé)", min: 0, max: 200, pas: 5 },
  { reg: "mortRalenti", nom: "Mort : durée du court ralenti (s ; 0 : coupé)", min: 0, max: 0.6, pas: 0.01 },
  { reg: "mortRalentiVitesse", nom: "Mort : vitesse du ralenti (×)", min: 0.1, max: 1, pas: 0.05 },
  { reg: "mortFlash", nom: "Mort : flash rouge du bord de l'écran", min: 0, max: 2, pas: 0.05 },
  { reg: "mortMarque", nom: "Mort : anneau et nom de la cause", min: 0, max: 2, pas: 0.05 },
  { reg: "secousseMort", nom: "Mort : secousse (× celle du lot 14)", min: 0, max: 4, pas: 0.05 },
  { reg: "sonMort", nom: "Mort : volume du coup", min: 0, max: 2, pas: 0.05 },
  { reg: "confettis", nom: "Arrivée : confettis", min: 0, max: 3, pas: 0.05 },
  { reg: "fanfare", nom: "Record et arrivée : volume de la fanfare", min: 0, max: 2, pas: 0.05 },
  { reg: "foule", nom: "Arrivée : volume de la foule", min: 0, max: 2, pas: 0.05 },
  { reg: "ralenti", nom: "Arrivée : durée du ralenti (s ; 0 : coupé)", min: 0, max: 4, pas: 0.1 },
  { reg: "ralentiVitesse", nom: "Arrivée : vitesse du ralenti (×)", min: 0.1, max: 1, pas: 0.05 },
  { reg: "zoomArrivee", nom: "Arrivée : zoom (0 : aucun)", min: 0, max: 0.4, pas: 0.01 },
];

const CLE = storageKey("fx");

/** Les réglages en JSON, dans l'ordre de `FX_DEFAUT` (ce que la retouche « b » attend). */
export const texteFx = (r: Readonly<ReglagesFx>): string => JSON.stringify(r, Object.keys(FX_DEFAUT));

/** Un texte de réglages (gardé, ou collé) : chaque valeur reste dans les bornes de son curseur ; une valeur absente ou illisible garde celle par défaut. */
export function lireFx(texte: string | null): ReglagesFx {
  const r: ReglagesFx = { ...FX_DEFAUT };
  try {
    const o = JSON.parse(texte ?? "{}") as Partial<Record<keyof ReglagesFx, unknown>>;
    for (const c of CURSEURS_FX) {
      const v = o[c.reg];
      if (typeof v === "number" && Number.isFinite(v)) r[c.reg] = Math.min(c.max, Math.max(c.min, v));
    }
  } catch {
    /* rien de lisible : les valeurs par défaut */
  }
  return r;
}

function garder(r: Readonly<ReglagesFx>) {
  try {
    if (texteFx(r) === texteFx(FX_DEFAUT)) gameStorage()?.removeItem(CLE);
    else gameStorage()?.setItem(CLE, texteFx(r));
  } catch {
    /* stockage indisponible */
  }
}

/** Monte le panneau (`#fx-panneau`, créé ici) ; `appliquer` reçoit le dosage à chaque mouvement d'un curseur (et une fois au départ : celui gardé d'une visite à l'autre). */
export function monterPanneauFx(appliquer: (r: ReglagesFx) => void): void {
  let gardes: string | null = null;
  try {
    gardes = gameStorage()?.getItem(CLE) ?? null;
  } catch {
    /* rien de gardé */
  }
  const r = lireFx(gardes);
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, classe = "", texte = ""): HTMLElementTagNameMap[K] => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    return e;
  };
  const racine = el("div");
  racine.id = "fx-panneau";
  const tete = el("div", "head");
  const plier = el("button", "", "–");
  plier.type = "button";
  plier.title = "Replier";
  tete.append(el("strong", "", "Sensations de saut"), plier);
  const corps = el("div", "body");
  const etat = el("div", "status");
  const lignes: { c: Curseur; input: HTMLInputElement; valeur: HTMLElement; ligne: HTMLElement }[] = [];
  const fmt = (v: number, pas: number) => (pas >= 1 ? String(v) : v.toFixed(2));
  const relire = () => {
    for (const l of lignes) {
      l.input.value = String(r[l.c.reg]);
      l.valeur.textContent = fmt(r[l.c.reg], l.c.pas);
      l.ligne.classList.toggle("changed", r[l.c.reg] !== FX_DEFAUT[l.c.reg]);
    }
    const n = CURSEURS_FX.filter((c) => r[c.reg] !== FX_DEFAUT[c.reg]).length;
    etat.textContent = n === 0 ? "Réglages par défaut" : `${n} réglage(s) modifié(s) (présentation seule : la partie reste classée)`;
  };
  const changer = () => {
    garder(r);
    relire();
    appliquer({ ...r });
  };
  for (const c of CURSEURS_FX) {
    const ligne = el("label", "row");
    const valeur = el("span", "value");
    const input = el("input");
    input.type = "range";
    input.min = String(c.min);
    input.max = String(c.max);
    input.step = String(c.pas);
    input.dataset.cle = c.reg;
    input.addEventListener("input", () => {
      r[c.reg] = Number(input.value);
      changer();
    });
    input.addEventListener("change", () => input.blur()); // le clavier revient au jeu
    ligne.append(el("span", "", c.nom), valeur, input);
    corps.append(ligne);
    lignes.push({ c, input, valeur, ligne });
  }
  const actions = el("div", "actions");
  const bouton = (texte: string, faire: (b: HTMLButtonElement) => void | Promise<void>) => {
    const b = el("button", "", texte);
    b.type = "button";
    b.addEventListener("click", async () => {
      b.blur();
      await faire(b);
    });
    actions.append(b);
  };
  bouton("Copier les réglages", async (b) => {
    const ok = await copyText(texteFx(r));
    b.textContent = ok ? "Copié ✓" : "Copie impossible";
    setTimeout(() => (b.textContent = "Copier les réglages"), 1600);
  });
  bouton("Par défaut", () => {
    Object.assign(r, FX_DEFAUT);
    changer();
  });
  corps.append(etat, actions);
  plier.addEventListener("click", () => {
    plier.blur();
    const plie = racine.classList.toggle("folded");
    plier.textContent = plie ? "+" : "–";
    plier.title = plie ? "Déplier" : "Replier";
  });
  racine.append(tete, corps);
  document.body.append(racine);
  relire();
  appliquer({ ...r });
}
