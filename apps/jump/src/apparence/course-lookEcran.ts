import { el, suivreDialogue } from "@cdj/ui";
import { CATEGORIES_LOOK, LOOK_DEFAUT, OBJETS_LOOK, avancementLook, objetLook, type CategorieLook, type Look, type ObjetLook } from "@cdj/jump-sim/src/look";
import { lier, messageErreur, onLangue, t } from "../i18n";
import { Acteur } from "./course-lookActeur";
import { equiper, etatLocal, lireEtat, lireGarde, marquerVus, nouveaux, type EtatLook, type HoteLook } from "./course-lookDonnees";
import { jumpySvg, yeuxSvg } from "./course-lookDessin";
import { avancement, condition, conditionCourte, nomCategorie, nomObjet, vignette } from "./course-lookTextes";
import "./course-look.css";

// Lot JCG7 — **l'écran Look** (maquette `docs/jump/maquettes/look.html`, écran « Look ») : en tête le retour et le compte « 12 / 34 objets » ; à gauche Jumpy sur son socle avec le look (l'objet
// choisi par-dessus le look équipé : un aperçu, même d'un objet pas encore gagné ; **le personnage du jeu**, `Portrait`), son nom, sa catégorie et « Saut », « Mort », « Arrivée » pour voir les effets —
// **il ne bouge que par ces trois boutons ou un toucher sur lui** (choisir une catégorie, un objet ou « Équiper » ne le fait pas sauter : retour de Nathan, illisible) ; à droite les six catégories, la grille de
// leurs objets (gagné, équipé, ou verrouillé avec ce qui le débloque) et le détail de l'objet choisi avec « Équiper ». Ouvert depuis la tuile Look du menu ; jamais en production (le menu non plus) ;
// chargé à la demande (`course-…`). Jamais Échap : « ‹ » revient au menu (B à la manette).

export interface OptionsEcranLook {
  hote: HoteLook;
  /** « Réduire les effets » : les particules sont coupées (le saut reste). */
  reduit: () => boolean;
  /** Retour au menu (le menu redessine sa tuile). */
  fermer: () => void;
  /** Le son du saut quand on touche Jumpy. */
  onSaut?: () => void;
}

export interface EcranLook {
  ouvrir(): Promise<void>;
  fermer(): void;
  ouvert(): boolean;
}

const ICONES_CAT: Record<CategorieLook, () => Element> = {
  corps: () => jumpySvg({ ...LOOK_DEFAUT, corps: "menthe" }),
  yeux: () => yeuxSvg("ronds"),
  chapeau: () => jumpySvg({ ...LOOK_DEFAUT, chapeau: "haut" }),
  trainee: () => vignette(objetLook("etincelles")!),
  mort: () => vignette(objetLook("nuage")!),
  arrivee: () => vignette(objetLook("confettis")!),
};

export function monterEcranLook(o: OptionsEcranLook): EcranLook {
  let etat: EtatLook = etatLocal(o.hote);
  let cat: CategorieLook = "corps";
  let choisi: ObjetLook | null = null;
  let estOuvert = false;
  let neufs = new Set<string>();

  const racine = el("div", { classe: "lk", attrs: { id: "look", role: "dialog", "aria-modal": "true", hidden: true } });
  lier(racine, "look.aria", undefined, "aria-label");

  // ——— L'en-tête ———
  const retour = el("button", { classe: "lk__retour", attrs: { type: "button", id: "look-retour" }, texte: "‹" }) as HTMLButtonElement; // i18n-ok: flèche de retour (le nom est l'aria-label)
  lier(retour, "look.retour", undefined, "aria-label");
  retour.addEventListener("click", () => fermer());
  const compte = el("span", { classe: "lk__chiffre", attrs: { id: "look-compte" } });
  const barre = el("i");
  const haut = el(
    "header",
    { classe: "lk__haut" },
    retour,
    lier(el("h2", { classe: "lk__titre" }), "look.titre"),
    el("div", { classe: "lk__compte" }, el("div", {}, compte, " ", lier(el("small"), "look.compte.unite")), el("div", { classe: "lk__barre" }, barre)),
  );

  // ——— La scène : Jumpy et ses essais ———
  const socle = el("span", { classe: "lk__socle", attrs: { "aria-hidden": "true" } });
  const zone = el("div", { classe: "lk__zone" }, socle);
  const heros = el("button", { classe: "lk__heros", attrs: { type: "button", id: "look-heros" } }, zone) as HTMLButtonElement;
  lier(heros, "look.heros.aria", undefined, "aria-label");
  const nom = el("p", { classe: "lk__nom", attrs: { id: "look-nom" } });
  const sous = el("p", { classe: "lk__sous", attrs: { id: "look-sous" } });
  const essai = (id: string, cle: string, c: CategorieLook) => {
    const b = el("button", { classe: "lk__essai", attrs: { type: "button", id } }) as HTMLButtonElement;
    lier(b, cle);
    b.addEventListener("click", () => acteur.essayer(c));
    return b;
  };
  const essais = el("div", { classe: "lk__essais", attrs: { role: "group" } }, essai("look-essai-saut", "look.essai.saut", "trainee"), essai("look-essai-mort", "look.essai.mort", "mort"), essai("look-essai-arrivee", "look.essai.arrivee", "arrivee"));
  lier(essais, "look.essais.aria", undefined, "aria-label");
  const scene = el("section", { classe: "lk__scene" }, heros, nom, sous, essais);
  heros.addEventListener("click", () => {
    o.onSaut?.();
    acteur.sauter();
  });

  // ——— Le panneau ———
  const onglets = el("div", { classe: "lk__onglets", attrs: { role: "tablist" } });
  lier(onglets, "look.cat.aria", undefined, "aria-label");
  const grille = el("div", { classe: "lk__grille", attrs: { id: "look-grille", role: "list" } });
  const dNom = el("h3", { classe: "lk__detail-nom", attrs: { id: "look-detail-nom" } });
  const dTexte = el("p", { classe: "lk__detail-texte", attrs: { id: "look-detail-texte" } });
  const jauge = el("div", { classe: "lk__jauge" }, el("i"));
  const message = el("p", { classe: "lk__message", attrs: { id: "look-message", "aria-live": "polite" } });
  const bouton = el("button", { classe: ["dj-bouton", "dj-bouton--jump", "lk__equiper"], attrs: { type: "button", id: "look-equiper" } }) as HTMLButtonElement;
  bouton.addEventListener("click", () => void equiperChoisi());
  const detail = el("div", { classe: "lk__detail" }, el("div", { classe: "lk__detail-tx" }, dNom, dTexte, jauge, message), bouton);
  const panneau = el("section", { classe: "lk__panneau" }, onglets, grille, detail);

  racine.append(el("div", { classe: "lk__decor", attrs: { "aria-hidden": "true" } }), haut, scene, panneau);
  document.body.append(racine);
  suivreDialogue(racine, { focusInitial: () => bouton });

  const taille = (): number => Math.max(48, Math.min(zone.clientWidth * 0.42, zone.clientHeight * 0.55));
  const acteur = new Acteur(zone, apercu(), { corps: 90, reduit: o.reduit, perso: o.hote.perso, sol: () => zone.clientHeight - socle.offsetHeight * 0.88 });
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => estOuvert && acteur.redimensionner(taille())) : null;
  ro?.observe(zone);

  /** Ce que Jumpy porte à l'écran : le look équipé, et l'objet choisi par-dessus. */
  function apercu(): Look {
    const l = { ...etat.look };
    if (choisi) l[choisi.cat] = choisi.id;
    return l;
  }
  const gagne = (x: ObjetLook): boolean => etat.gagnes.has(x.id);
  const courant = (): ObjetLook => (choisi && choisi.cat === cat ? choisi : objetLook(etat.look[cat])!);

  function dessinerOnglets(): void {
    onglets.replaceChildren(
      ...CATEGORIES_LOOK.map((c) => {
        const tous = OBJETS_LOOK.filter((x) => x.cat === c);
        const b = el(
          "button",
          { classe: ["lk-onglet", c === cat && "lk-onglet--choisi"], attrs: { type: "button", role: "tab", id: `look-cat-${c}`, "aria-selected": c === cat ? "true" : "false" } },
          el("span", { classe: "lk-onglet__icone", attrs: { "aria-hidden": "true" } }, ICONES_CAT[c]()),
          el("span", { classe: "lk-onglet__nom", texte: nomCategorie(c) }),
          el("small", { texte: t("look.cat.compte", { n: tous.filter(gagne).length, total: tous.length }) }),
        ) as HTMLButtonElement;
        b.addEventListener("click", () => {
          cat = c;
          choisi = null;
          dessiner();
        });
        return b;
      }),
    );
  }

  function dessinerGrille(): void {
    grille.setAttribute("aria-label", t("look.grille.aria", { cat: nomCategorie(cat) }));
    const ratio = (x: ObjetLook): number => {
      if (gagne(x)) return 2;
      const a = avancementLook(x, etat.progres);
      return a ? a.fait / a.n : 0;
    };
    const parmi = OBJETS_LOOK.filter((x) => x.cat === cat).sort((a, b) => ratio(b) - ratio(a) || OBJETS_LOOK.indexOf(a) - OBJETS_LOOK.indexOf(b));
    grille.replaceChildren(
      ...parmi.map((x) => {
        const mien = gagne(x);
        const eq = etat.look[x.cat] === x.id;
        const et = el("span", { classe: "lk-objet__etat", texte: eq ? t("look.equipe") : mien ? t("look.etat.atoi") : conditionCourte(x) });
        const b = el(
          "button",
          {
            classe: ["lk-objet", eq && "lk-objet--equipe", !mien && "lk-objet--verrou", choisi?.id === x.id && "lk-objet--choisi"],
            attrs: { type: "button", role: "listitem", id: `look-objet-${x.id}`, "data-gagne": mien ? "1" : "0", "aria-pressed": choisi?.id === x.id ? "true" : "false" },
          },
          el("span", { classe: "lk-objet__vig", attrs: { "aria-hidden": "true" } }, vignette(x)),
          el("span", { classe: "lk-objet__nom", texte: nomObjet(x) }),
          et,
        ) as HTMLButtonElement;
        if (neufs.has(x.id)) b.append(el("span", { classe: "lk-objet__neuf", texte: t("look.etat.nouveau") }));
        b.addEventListener("click", () => {
          choisi = x;
          message.textContent = "";
          dessiner();
        });
        return b;
      }),
    );
  }

  function dessinerDetail(): void {
    const x = courant();
    const mien = gagne(x);
    const eq = etat.look[x.cat] === x.id;
    dNom.textContent = nomObjet(x);
    dTexte.textContent = mien ? (x.cond.t === "depart" ? condition(x) : t("look.gagne", { cond: condition(x) })) : avancement(x, etat.progres);
    const a = avancementLook(x, etat.progres);
    jauge.hidden = mien || !a;
    (jauge.firstElementChild as HTMLElement).style.width = `${a ? Math.min(100, (a.fait / a.n) * 100) : 100}%`;
    bouton.textContent = eq ? t("look.equipe") : mien ? t("look.equiper") : t("look.verrou");
    bouton.disabled = eq || !mien;
    bouton.dataset.etat = eq ? "equipe" : mien ? "equiper" : "verrou";
    nom.textContent = nomObjet(choisi ?? x);
    sous.textContent = choisi && !gagne(choisi) ? t("look.apercu") : nomCategorie(cat);
  }

  function dessiner(): void {
    compte.textContent = t("look.compte", { n: etat.nombre, total: etat.total });
    barre.style.width = `${(etat.nombre / etat.total) * 100}%`;
    racine.dataset.source = etat.source;
    racine.dataset.look = JSON.stringify(etat.look);
    dessinerOnglets();
    dessinerGrille();
    dessinerDetail();
    acteur.porter(apercu());
  }

  async function equiperChoisi(): Promise<void> {
    const x = courant();
    if (!gagne(x) || etat.look[x.cat] === x.id) return;
    bouton.disabled = true;
    const r = await equiper(o.hote, etat, { ...etat.look, [x.cat]: x.id });
    etat = r.etat;
    choisi = null;
    message.textContent = r.ok ? "" : r.code === "look_locked" ? t("look.refuse") : messageErreur(r.code);
    if (r.ok && lireGarde(o.hote.store).attente) message.textContent = t("look.horsLigne");
    dessiner();
  }

  function fermer(): void {
    if (!estOuvert) return;
    estOuvert = false;
    acteur.arreter();
    racine.hidden = true;
    document.body.classList.remove("look-ouvert");
    o.fermer();
  }

  onLangue(() => estOuvert && dessiner());

  return {
    async ouvrir() {
      estOuvert = true;
      choisi = null;
      etat = etatLocal(o.hote);
      neufs = new Set(nouveaux(o.hote, etat.gagnes));
      racine.hidden = false;
      document.body.classList.add("look-ouvert");
      acteur.redimensionner(taille());
      acteur.demarrer();
      dessiner();
      bouton.focus({ preventScroll: true });
      // Le serveur fait foi quand le joueur a un compte : l'écran se redessine avec sa réponse.
      const e = await lireEtat(o.hote).catch(() => etat);
      if (!estOuvert) return;
      etat = e;
      neufs = new Set(nouveaux(o.hote, etat.gagnes));
      marquerVus(o.hote, etat.gagnes);
      racine.dataset.pret = "1";
      dessiner();
    },
    fermer,
    ouvert: () => estOuvert,
  };
}
