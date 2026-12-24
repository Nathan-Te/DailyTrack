import { el } from "@cdj/ui";
import { objetLook, type Look } from "@cdj/jump-sim/src/look";
import { onLangue, t } from "../i18n";
import { Acteur } from "./course-lookActeur";
import { equiper, etatLocal, lireEtat, type EtatLook, type HoteLook } from "./course-lookDonnees";
import { condition, nomCategorie, nomObjet } from "./course-lookTextes";
import "./course-look.css";

// Lot JCG7 — **le déblocage à l'arrivée** (maquette, écran « Déblocage ») : un objet vient d'être gagné ; la carte le montre porté par Jumpy (qui saute, meurt ou arrive selon la catégorie), dit ce qui l'a
// débloqué, et « L'essayer » l'équipe tout de suite (« ✓ Équipé ») ; « Continuer » ferme la carte. S'il y en a plusieurs, le premier est montré et les autres sont nommés (« Aussi débloqué : … »). Avec un compte,
// le serveur vérifie l'objet comme toujours ; la partie qui le débloque peut être encore en route : un refus est retenté une fois, 2,5 s plus tard. Jamais en production (comme le menu et la campagne).

export interface OptionsDeblocage {
  hote: HoteLook;
  /** Les objets gagnés, dans l'ordre de la table (le premier est montré). */
  ids: readonly string[];
  /** « Réduire les effets ». */
  reduit: () => boolean;
  /** Le look vient d'être équipé : le personnage en course le porte. */
  onEquipe?: (look: Look) => void;
}

export interface CarteDeblocage {
  readonly el: HTMLElement;
  fermer(): void;
}

const RETENTE_MS = 2500;

export function carteDeblocage(o: OptionsDeblocage): CarteDeblocage | null {
  const objet = objetLook(o.ids[0] ?? "");
  if (!objet) return null;
  const autres = o.ids.slice(1).map(objetLook).filter((x): x is NonNullable<typeof x> => !!x);
  let etat: EtatLook = etatLocal(o.hote);
  let equipe = etat.look[objet.cat] === objet.id;

  const vitrine = el("div", { classe: "lkd__vitrine", attrs: { "aria-hidden": "true" } });
  const puce = el("span", { classe: "lkd__puce" });
  const nom = el("h2", { classe: "lkd__nom", attrs: { id: "look-deblocage-nom" } });
  const raison = el("p", { classe: "lkd__raison" });
  const essayer = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", id: "look-deblocage-essayer" } }) as HTMLButtonElement;
  const continuer = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", id: "look-deblocage-continuer" } }) as HTMLButtonElement;
  const aussi = el("p", { classe: "lkd__aussi" });
  const carte = el(
    "section",
    { classe: "lkd", attrs: { id: "look-deblocage", "data-objet": objet.id, role: "group" } },
    vitrine,
    el("div", { classe: "lkd__tx" }, puce, nom, raison, el("div", { classe: "lkd__actions" }, essayer, continuer), aussi),
  );

  const apercu = (): Look => ({ ...etat.look, [objet.cat]: objet.id });
  const acteur = new Acteur(vitrine, apercu(), { corps: 40, reduit: o.reduit, perso: o.hote.perso });
  /** Un effet (traînée, mort, arrivée) se montre en action ; une couleur, des yeux ou un chapeau se voient au repos (il ne saute pas pour rien). */
  const montrer = (): void => {
    if (objet.cat === "trainee" || objet.cat === "mort" || objet.cat === "arrivee") acteur.essayer(objet.cat);
  };

  function dessiner(): void {
    carte.setAttribute("aria-label", t("look.deblocage.aria"));
    puce.textContent = `${t("look.deblocage.titre")} · ${nomCategorie(objet!.cat)}`;
    nom.textContent = nomObjet(objet!);
    raison.textContent = t("look.deblocage.raison", { cond: condition(objet!) });
    essayer.textContent = equipe ? t("look.deblocage.equipe") : t("look.deblocage.essayer");
    essayer.disabled = equipe;
    essayer.dataset.etat = equipe ? "equipe" : "essayer";
    continuer.textContent = t("look.deblocage.continuer");
    aussi.textContent = autres.length > 0 ? t("look.deblocage.aussi", { noms: autres.map(nomObjet).join(", ") }) : t("look.deblocage.plusTard");
  }

  async function tenter(): Promise<boolean> {
    etat = await lireEtat(o.hote).catch(() => etatLocal(o.hote));
    if (!etat.gagnes.has(objet!.id)) return false;
    const r = await equiper(o.hote, etat, apercu());
    etat = r.etat;
    return r.ok;
  }

  essayer.addEventListener("click", () => {
    if (equipe) return;
    essayer.disabled = true;
    void (async () => {
      let ok = await tenter();
      if (!ok) {
        await new Promise((fin) => window.setTimeout(fin, RETENTE_MS));
        ok = await tenter();
      }
      equipe = ok;
      if (ok) o.onEquipe?.(etat.look);
      else raison.textContent = t("look.refuse");
      essayer.disabled = equipe;
      if (ok) dessiner();
      acteur.porter(apercu());
      montrer();
    })();
  });
  continuer.addEventListener("click", () => fermer());

  let ferme = false;
  function fermer(): void {
    if (ferme) return;
    ferme = true;
    acteur.detruire();
    carte.remove();
  }

  dessiner();
  onLangue(() => !ferme && dessiner());
  // L'acteur se pose une fois la carte dans la page (sa taille).
  requestAnimationFrame(() => {
    if (ferme) return;
    acteur.redimensionner(Math.max(28, vitrine.clientWidth * 0.36));
    acteur.demarrer();
    window.setTimeout(() => !ferme && montrer(), 350);
  });
  return { el: carte, fermer };
}
