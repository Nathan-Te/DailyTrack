// Le HUD de la partie (lot DA8, d'après `docs/gravity/maquettes/3-interface.jpg`) : des plaques foncées, les mêmes dans les deux ambiances. À gauche le score et le multiplicateur (sa jauge des 10 pièces), puis les bonus en cours ;
// à droite la médaille visée, à côté de la pause du kit ; **rien au centre** ; en bas, une seule plaque : l'annonce du moment (la mort et sa cause, un danger, un mode, un thème, une vitesse), sur une ligne. La distance et les pièces
// sont dans la pause (`PartieDuJeu.hud().pause`) et à l'arrivée (`bilan()`). **Il ne lit que des nombres de la simulation** (`EtatHud`) ; couleurs : les jetons de la variante douce (`hud.css`) ; textes : les catalogues, rien en dur.
// Les plaques tiennent dans les deux rangées du haut et la rangée et demie du bas, où il n'y a ni pièce, ni danger, ni portail (`test/interface.test.ts`, `e2e/interface.spec.ts`).
import { grouper, type Seuils } from "@cdj/gravity-sim";
import type { OptionsPartie } from "@cdj/kit/jeu/types";
import { MODE_AFFICHE, VITESSE_AFFICHEE, type AnnonceMode, type AnnonceVitesse } from "./modesLogique";
import { DANGER_AFFICHE, type AnnonceDanger } from "./dangersLogique";
import "./hud.css";

export interface EtatHud {
  score: number;
  mult: number;
  /** Les pièces d'affilée (la jauge : `chaine % 10`). */
  chaine: number;
  bouclier: boolean;
  /** Les pas d'aimant restants (120 par seconde). */
  aimant: number;
  /** Les seuils, quand on les a (le calcul des jours sans fichier se fait en arrière-plan) : sinon rien n'est montré. */
  seuils: Seuils | null;
  /** Le thème traversé et les pas depuis qu'on y est entré. */
  theme: { id: string; age: number } | null;
  /** La cause de la mort (clé `mort.<cause>`), ou null. */
  mort: string | null;
  robot: boolean;
  /** Le pas de la simulation (l'âge des annonces). */
  tick: number;
  annonceMode: AnnonceMode | null;
  annonceVitesse: AnnonceVitesse | null;
  annonceDanger: AnnonceDanger | null;
  /** Lot GR5 : la mention des réglages d'essai (« Réglage d'essai · départ 8 m/s »), ou null : une partie normale n'en montre pas. */
  reglage: string | null;
}

const MEDAILLES = [
  { seuil: "bronze", nom: "medaille.bronze", couleur: "var(--dj-bronze)" },
  { seuil: "silver", nom: "medaille.argent", couleur: "var(--dj-argent)" },
  { seuil: "gold", nom: "medaille.or", couleur: "var(--dj-or)" },
  { seuil: "author", nom: "medaille.diamant", couleur: "var(--dj-diamant)" },
] as const;
/** Combien de pas l'annonce d'un thème reste affichée (2,5 s : une phrase à lire). */
export const THEME_AFFICHE = 300;

/** L'annonce du moment : sa clé au catalogue, ou null. **Une seule à la fois**, la plus utile d'abord : la mort, un danger, un mode, un thème, une vitesse. */
export function annonceDuMoment(e: EtatHud): string | null {
  const vue = (a: { depuis: number } | null, duree: number): boolean => a !== null && e.tick >= a.depuis && e.tick - a.depuis <= duree;
  if (e.mort) return `mort.${e.mort}`;
  if (vue(e.annonceDanger, DANGER_AFFICHE)) return `annonce.${e.annonceDanger!.danger}`;
  if (vue(e.annonceMode, MODE_AFFICHE)) return e.annonceMode!.consigne ? `annonce.${e.annonceMode!.mode}` : `mode.${e.annonceMode!.mode}`;
  if (e.theme && e.theme.age >= 0 && e.theme.age <= THEME_AFFICHE) return `annonce.${e.theme.id}`;
  return vue(e.annonceVitesse, VITESSE_AFFICHEE) ? `portail.${e.annonceVitesse!.type}` : null;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, classe: string, ...enfants: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = classe;
  e.append(...enfants);
  return e;
};
const svg = (d: string): SVGSVGElement => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 20 20");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  s.append(p);
  return s;
};

export class Hud {
  private readonly score = el("b", "g-score", "0");
  private readonly multNombre = el("b", "g-mult__nombre", "×1");
  private readonly jauge = el("u", "g-mult__jauge");
  private readonly mult = el("span", "g-mult", this.multNombre, el("i", "g-mult__piste", this.jauge));
  private readonly bouclier = el("span", "g-bonus g-bonus--bouclier", svg("M10 2 17 5v5c0 4-3 7-7 8-4-1-7-4-7-8V5z"));
  private readonly aimantTexte = el("span", "");
  private readonly aimant = el("span", "g-bonus g-bonus--aimant", svg("M3 17v-6a7 7 0 0 1 14 0v6h-4v-6a3 3 0 0 0-6 0v6z"), this.aimantTexte);
  private readonly bonus = el("div", "g-plaque g-plaque--bonus", this.bouclier, this.aimant);
  private readonly medaillePoint = el("i", "g-medaille__point");
  private readonly medailleTexte = el("span", "g-medaille__texte");
  private readonly medaille = el("div", "g-plaque g-medaille", this.medaillePoint, this.medailleTexte);
  private readonly annonce = el("div", "g-plaque g-annonce");
  private readonly essai = el("div", "g-essai", el("span", "g-robot"), el("span", "g-reglage"));
  /** Ce qui est déjà écrit : on ne touche à la page que quand une valeur change. */
  private dernier = { score: -1, mult: 1, chaine: -1, med: "", bonus: "", annonce: "", essai: "" };

  constructor(
    hote: HTMLElement,
    private readonly o: OptionsPartie,
  ) {
    const zones = o.zones!; // `hud: "surimpression"` (definition.ts) : le kit les donne toujours (vidées à chaque partie, `aria-hidden` : le score et la ligne du kit disent la même chose aux lecteurs d'écran)
    hote.classList.toggle("g-reduit", o.reduit);
    this.bonus.hidden = this.medaille.hidden = this.annonce.hidden = this.essai.hidden = true;
    zones.hautGauche.append(el("div", "g-plaque g-plaque--score", this.score, this.mult), this.bonus, this.essai);
    zones.hautDroite.append(this.medaille);
    zones.annonce.append(this.annonce);
    this.mult.addEventListener("animationend", () => this.mult.classList.remove("g-mult--chute"));
  }

  maj(e: EtatHud): void {
    const d = this.dernier;
    const { t, langue } = this.o;
    if (e.score !== d.score) this.score.textContent = grouper((d.score = e.score), langue);
    if (e.mult !== d.mult) {
      this.multNombre.textContent = `×${e.mult}`;
      // une pièce ratée : le multiplicateur retombe, bien visiblement
      this.mult.classList.toggle("g-mult--chute", e.mult < d.mult);
      d.mult = e.mult;
      d.chaine = -1;
    }
    if (e.chaine !== d.chaine) {
      d.chaine = e.chaine;
      this.jauge.style.transform = `scaleX(${e.mult >= 5 ? 1 : (e.chaine % 10) / 10})`;
    }
    // la médaille visée : la première dont le seuil n'est pas atteint ; toutes obtenues : le Diamant, obtenu
    if (e.seuils) {
      const cible = MEDAILLES.find((m) => e.score < e.seuils![m.seuil]);
      const m = cible ?? MEDAILLES[3];
      if (d.med !== (cible?.seuil ?? "toutes")) {
        d.med = cible?.seuil ?? "toutes";
        this.medailleTexte.textContent = cible ? `${t(m.nom)} ${grouper(e.seuils[m.seuil], langue)}` : t("hud.obtenue", { medaille: t(m.nom) });
        this.medaillePoint.style.background = m.couleur;
        this.medaille.hidden = false;
      }
    }
    const secondes = Math.ceil(e.aimant / 120);
    const bonus = `${e.bouclier}${secondes}`;
    if (bonus !== d.bonus) {
      d.bonus = bonus;
      this.bonus.hidden = !e.bouclier && secondes <= 0;
      this.bouclier.hidden = !e.bouclier;
      this.aimant.hidden = secondes <= 0;
      this.aimantTexte.textContent = t("hud.aimant", { s: secondes });
    }
    const annonce = annonceDuMoment(e) ?? "";
    if (annonce !== d.annonce) {
      d.annonce = annonce;
      this.annonce.hidden = !annonce;
      this.annonce.dataset.annonce = annonce;
      if (annonce) this.annonce.textContent = t(annonce);
    }
    const essai = `${e.robot}${e.reglage}`;
    if (essai !== d.essai) {
      d.essai = essai;
      const [robot, reglage] = this.essai.children as unknown as [HTMLElement, HTMLElement];
      this.essai.hidden = !e.robot && e.reglage === null;
      robot.hidden = !e.robot;
      robot.textContent = t("essai.robot");
      reglage.hidden = e.reglage === null;
      reglage.textContent = e.reglage;
    }
  }
}
