import { copyText } from "./clipboard";
import { FX_DEFAUT, type ReglagesFx } from "./sensationsLogique";
import { gameStorage } from "./storage";

// Lot TCG1 — le panneau de dosage des sensations de course (`?debug&fx`, sur le modèle de `?debug&tune`) : un curseur par effet, appliqué tout de suite, et
// « Copier les réglages » (JSON) à envoyer à la conversation de la plateforme → retouche « b ». Chargé à la demande : rien dans le premier chargement.
// Outil interne de Nathan, en français (exempté du test des chaînes en dur : packages/ui/test/applications.ts). Présentation seule : une course reste classée.

interface Curseur {
  cle: keyof ReglagesFx;
  nom: string;
  min: number;
  max: number;
  pas: number;
}

/** Les curseurs, dans l'ordre d'une course : départ, points de contrôle, turbo et caméra, arrivée, sons. */
export const CURSEURS_FX: readonly Curseur[] = [
  { cle: "decompte", nom: "Départ : taille du « 3, 2, 1, GO! » (0 : petit)", min: 0, max: 2, pas: 0.05 },
  { cle: "eclatGo", nom: "Départ : éclat au « GO! »", min: 0, max: 2, pas: 0.05 },
  { cle: "lueurPorte", nom: "Portique : lueur à l'approche", min: 0, max: 2, pas: 0.05 },
  { cle: "eclatPorte", nom: "Portique : éclat au passage", min: 0, max: 2, pas: 0.05 },
  { cle: "ecartGrand", nom: "Écart en grand : durée (s)", min: 0, max: 2.5, pas: 0.05 },
  { cle: "flash", nom: "Flash du point de contrôle", min: 0, max: 2, pas: 0.05 },
  { cle: "serie", nom: "Série de verts : affichée dès (0 : jamais)", min: 0, max: 6, pas: 1 },
  { cle: "carillon", nom: "Carillon : volume", min: 0, max: 2, pas: 0.05 },
  { cle: "carillonPas", nom: "Carillon : demi-tons de plus par vert", min: 0, max: 5, pas: 1 },
  { cle: "coupTurbo", nom: "Turbo : coup de champ de vision (°)", min: 0, max: 25, pas: 0.5 },
  { cle: "flou", nom: "Super turbo : flou au bord de l'écran", min: 0, max: 1, pas: 0.05 },
  { cle: "souffle", nom: "Turbo : volume du souffle", min: 0, max: 2, pas: 0.05 },
  { cle: "secousseSaut", nom: "Secousse : réception d'un saut", min: 0, max: 3, pas: 0.05 },
  { cle: "secousseMur", nom: "Secousse : contre un mur", min: 0, max: 3, pas: 0.05 },
  { cle: "confettis", nom: "Arrivée : confettis", min: 0, max: 3, pas: 0.05 },
  { cle: "fumigenes", nom: "Arrivée : fumigènes", min: 0, max: 3, pas: 0.05 },
  { cle: "foule", nom: "Arrivée : volume de la foule", min: 0, max: 2, pas: 0.05 },
  { cle: "ralenti", nom: "Arrivée : durée du ralenti (s ; 0 : coupé)", min: 0, max: 5, pas: 0.1 },
  { cle: "ralentiVitesse", nom: "Arrivée : vitesse du ralenti (×)", min: 0.1, max: 1, pas: 0.05 },
  { cle: "orbite", nom: "Arrivée : vitesse de la caméra (rad/s)", min: 0, max: 2, pas: 0.05 },
  { cle: "clics", nom: "Interface : volume des clics", min: 0, max: 2, pas: 0.05 },
  { cle: "bord", nom: "Bord de route : intensité (chevrons, bandes, foule, canons)", min: 0, max: 2, pas: 0.05 },
  { cle: "bordDensite", nom: "Bord de route : densité (spectateurs, confettis)", min: 0, max: 1, pas: 0.05 },
  { cle: "clignotants", nom: "Bord de route : clignotements (0 : fixes)", min: 0, max: 1, pas: 1 },
];

const CLE = "cdj:fx";

/** Les réglages en JSON, dans l'ordre de `FX_DEFAUT` (ce que la retouche « b » attend). */
export const texteFx = (r: Readonly<ReglagesFx>): string => JSON.stringify(r, Object.keys(FX_DEFAUT));

/** Un texte de réglages (gardé, ou collé) : chaque valeur reste dans les bornes de son curseur ; une valeur absente ou illisible garde celle par défaut. */
export function lireFx(texte: string | null): ReglagesFx {
  const r: ReglagesFx = { ...FX_DEFAUT };
  try {
    const o = JSON.parse(texte ?? "{}") as Partial<Record<keyof ReglagesFx, unknown>>;
    for (const c of CURSEURS_FX) {
      const v = o[c.cle];
      if (typeof v === "number" && Number.isFinite(v)) r[c.cle] = Math.min(c.max, Math.max(c.min, v));
    }
  } catch {
    /* rien de lisible : les valeurs par défaut */
  }
  return r;
}

function garder(r: Readonly<ReglagesFx>) {
  try {
    if (texteFx(r) === texteFx(FX_DEFAUT)) gameStorage().removeItem(CLE);
    else gameStorage().setItem(CLE, texteFx(r));
  } catch {
    /* stockage indisponible */
  }
}

/** Monte le panneau dans `racine` ; `appliquer` reçoit le dosage à chaque mouvement d'un curseur (et une fois au départ : celui gardé d'une visite à l'autre). */
export function monterPanneauFx(racine: HTMLElement, appliquer: (r: ReglagesFx) => void): void {
  let gardes: string | null = null;
  try {
    gardes = gameStorage().getItem(CLE);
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
  const tete = el("div", "head");
  const plier = el("button", "", "–");
  plier.type = "button";
  plier.title = "Replier";
  tete.append(el("strong", "", "Sensations de course"), plier);
  const corps = el("div", "body");
  const etat = el("div", "status");
  const lignes: { c: Curseur; input: HTMLInputElement; valeur: HTMLElement; ligne: HTMLElement }[] = [];
  const fmt = (v: number, pas: number) => (pas >= 1 ? String(v) : v.toFixed(2));
  const relire = () => {
    for (const l of lignes) {
      l.input.value = String(r[l.c.cle]);
      l.valeur.textContent = fmt(r[l.c.cle], l.c.pas);
      l.ligne.classList.toggle("changed", r[l.c.cle] !== FX_DEFAUT[l.c.cle]);
    }
    const n = CURSEURS_FX.filter((c) => r[c.cle] !== FX_DEFAUT[c.cle]).length;
    etat.textContent = n === 0 ? "Réglages par défaut" : `${n} réglage(s) modifié(s) (présentation seule : la course reste classée)`;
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
    input.dataset.cle = c.cle;
    input.addEventListener("input", () => {
      r[c.cle] = Number(input.value);
      changer();
    });
    input.addEventListener("change", () => input.blur()); // le clavier revient à la voiture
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
  racine.replaceChildren(tete, corps);
  racine.hidden = false;
  relire();
  appliquer({ ...r });
}
