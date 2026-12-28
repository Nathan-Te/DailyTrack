import type { Resultat, VuePartie } from "@cdj/tower-sim";
import { medailleObtenue, medailleVisee, NOMS_MEDAILLES, TICKS_PAR_SECONDE } from "@cdj/tower-sim";
import type { Suite } from "@cdj/profile";
import { barreJeu, el, formatNombre, formatRang, formatTemps, nomMedaille, suivreDialogue, type TraducteurCommun } from "@cdj/ui";
import { echelleMedailles, medailleDouce } from "@cdj/ui/src/doux";
import { type EnvoiTower } from "./apiTower";
import { boutonJouer, coeurs } from "./composants";
import type { EtatEnvoi } from "./envoi";
import { formatHauteur, formatPalier } from "./formatHauteur";
import { langueCourante, t, traducteurDuSocle } from "./i18n";
import { hoteSuite, poserSuite } from "./jeuSuivant";
import { type EtatMedailles, SANS_MEDAILLES, TYPE_MEDAILLE } from "./medailles";

// L'écran d'arrivée de Tower (lots T1, T3, T4 ; habillage : lot UI4-T) : **un panneau de côté** (en bas en portrait), la tour reste visible. La médaille et la hauteur stable d'abord, en grand,
// « Encore 4,094 m pour l'Or » ; les pièces, les vies et le record en étiquettes ; REJOUER, seule action forte ; le CLASSEMENT (lot T4 : ce que le serveur a REJOUÉ, « hors ligne, non classé »
// sans serveur, le formulaire du pseudo au premier envoi) ; la réplique, Partager, Classement, l'accueil ; l'échelle des quatre médailles, le détail de la partie, le message en direct. Le panneau
// entre en glissant et la médaille saute (la fête) ; un toucher ou une touche finit toutes les animations, sans rien avaler. « Jeu suivant du jour » n'est pas dans le DOM tant qu'il n'y a rien.

/** Ce que l'arrivée montre d'une partie finie. */
export interface DonneesFin {
  vue: VuePartie;
  r: Resultat;
  /** Les vies au départ (3). */
  vies: number;
  medailles?: EtatMedailles;
  /** Une ligne sous les médailles (la meilleure de la session, le Diamant du bot), déjà écrite. */
  note?: string | null;
  /** Les hauteurs (m) des paliers franchis pendant la partie. */
  franchis?: number[];
  /** La partie peut être classée (le jour d'aujourd'hui, le jeu normal) : sinon le bloc « Classement » n'est pas dans le DOM. */
  classable?: boolean;
  /** Le jour joué et son numéro : la barre « ‹ DU JOUR », la date et le numéro. */
  jour?: number | null;
  numero?: number | null;
}

/** L'état de l'envoi tel que l'arrivée l'affiche. */
export interface VueEnvoi {
  etat: EtatEnvoi;
  /** Ce que le serveur a rejoué pour cette partie, s'il a répondu. */
  reponse: EnvoiTower | null;
  /** Cette partie bat le record du navigateur (même avant que le serveur ait répondu). */
  nouveauRecord: boolean;
  /** Cette partie ne bat pas le record du jour : rien n'est envoyé. */
  pasMieux: boolean;
}

export interface Fin {
  readonly ouverte: boolean;
  readonly hoteMessage: HTMLElement;
  /** Lot TP : « Jeu suivant du jour » (ou la journée parfaite) ; `null` : rien à proposer, l'emplacement reste caché. */
  majSuite(suite: Suite | null): void;
  montrer(d: DonneesFin): void;
  /** Le classement : l'état de l'envoi, la réponse du serveur, le formulaire du pseudo. */
  majEnvoi(v: VueEnvoi): void;
  /** Le résultat du partage (« Copié dans le presse-papiers »), et le texte à sélectionner si rien n'a marché. */
  majPartage(message: string, secours: string | null): void;
  /** Les médailles ont fini de se calculer (le bot, hors production) pendant que l'écran est ouvert. */
  majMedailles(medailles: EtatMedailles): void;
  cacher(): void;
  traduire(): void;
}

export interface OptionsFin {
  onRejouer(): void;
  /** Le haut de l'écran : le contenu joué (« Suite d'essai », la date du jour, « Paliers »). */
  eyebrow(): string;
  onPartager(): void;
  onClassement(): void;
  /** Lot T7 : « Accueil de Tower » (retour à l'accueil du jeu, comme le retour par B à la manette). */
  onAccueil(): void;
  /** Le pseudo choisi dans le formulaire du premier envoi. */
  onPseudo(nom: string): void;
  onRecharger(): void;
}

export function monterFin(racine: HTMLElement, o: OptionsFin): Fin {
  const voile = el("div", { classe: "voile voile--fin", attrs: { id: "fin-ecran", hidden: true } });
  const barre = el("div", { classe: "accueil__barre fin__barre" });
  const eyebrow = el("span", { classe: "doux-legende" });
  const medailleHote = el("span", { classe: "fin__heros" });
  const legendeHauteur = el("span", { classe: "doux-legende" });
  const hauteur = el("span", { classe: "fin__hauteur" });
  const medailleNom = el("span", { classe: "fin__medaille-nom", attrs: { id: "fin-medaille", hidden: true } });
  const noteMedailles = el("p", { classe: "fin__encore", attrs: { id: "fin-medailles-note" } });
  const plusHaute = el("span", { classe: "fin__max" });
  const replique = el("p", { classe: "fin__replique" });
  // Les étiquettes : le record (seulement quand il est battu), les pièces, les vies.
  const record = el("li", { classe: "doux-puce doux-puce--forte", attrs: { hidden: true, id: "fin-record" } });
  const legendePosees = el("span");
  const posees = el("b", { attrs: { id: "fin-posees" } });
  const viesHote = el("li", { classe: "doux-puce fin__coeurs" });
  const puces = el("ul", { classe: "doux-puces" }, record, el("li", { classe: "doux-puce" }, legendePosees, posees), viesHote);
  // Lot T3 : l'échelle des quatre médailles du jour et, hors production, la ligne du Diamant du bot.
  const legendeMedailles = el("span", { classe: "doux-legende" });
  const grilleMedailles = el("div", { classe: "fin__echelle" });
  const noteSession = el("p", { classe: "fin__note", attrs: { id: "fin-medailles-session", hidden: true } });
  const tuileMedailles = el("div", { classe: "fin__bloc", attrs: { id: "fin-medailles", hidden: true } }, legendeMedailles, grilleMedailles, noteSession);
  // Lot T4 : la place au classement du jour — ce que le serveur a rejoué, l'attente, « hors ligne, non classé », le formulaire du pseudo.
  const legendeRang = el("span", { classe: "doux-legende" });
  const rangValeur = el("span", { classe: "fin__rang-valeur", attrs: { id: "fin-rang" } });
  const rangSous = el("span", { classe: "fin__rang-sous", attrs: { id: "fin-rang-statut", role: "status" } });
  const secondaire = (classe: string | null, attrs: Record<string, string | boolean>) => el("button", { classe: ["dj-bouton", "dj-bouton--secondaire", classe], attrs: { type: "button", ...attrs } });
  const recharger = secondaire("fin__recharger", { id: "fin-recharger", hidden: true });
  const champ = el("input", { classe: "champ", attrs: { id: "fin-pseudo", type: "text", maxlength: 20, autocomplete: "off" } });
  const pseudoOk = secondaire(null, { id: "fin-pseudo-ok" });
  pseudoOk.type = "submit";
  const pseudoErreur = el("div", { classe: "fin__erreur", attrs: { role: "alert" } });
  const suggestions = el("div", { classe: "fin__suggestions" });
  const formulaire = el("form", { classe: "fin__pseudo", attrs: { hidden: true } }, champ, pseudoOk, pseudoErreur, suggestions);
  const tuileRang = el("div", { classe: "doux-bloc fin__bloc", attrs: { id: "fin-classement", hidden: true } }, legendeRang, rangValeur, rangSous, recharger, formulaire);
  recharger.addEventListener("click", () => o.onRecharger());
  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    o.onPseudo(champ.value);
  });
  const rejouer = boutonJouer("", () => o.onRejouer(), "fin-rejouer");
  const partager = secondaire(null, { id: "fin-partager" });
  const classement = secondaire(null, { id: "fin-voir-classement", hidden: true });
  const accueil = secondaire(null, { id: "fin-accueil" });
  accueil.addEventListener("click", () => o.onAccueil());
  partager.addEventListener("click", () => o.onPartager());
  classement.addEventListener("click", () => o.onClassement());
  const retourPartage = el("p", { classe: "fin__partage", attrs: { role: "status", id: "fin-partage-message" } });
  const secours = el("textarea", { classe: "champ fin__secours", attrs: { readonly: true, rows: 3, hidden: true, id: "fin-partage-texte" } });
  const legendePartie = el("span", { classe: "doux-legende" });
  const ligne = (id: string) => {
    const nom = el("span");
    const valeur = el("b", { attrs: { id } });
    return { racine: el("div", { classe: "fin__ligne" }, nom, valeur), nom, valeur };
  };
  const tombees = ligne("fin-tombees");
  const franchis = ligne("fin-paliers");
  const temps = ligne("fin-temps");
  const hoteMessage = el("div", { classe: "message-direct message-direct--fin" });
  const suiteHote = hoteSuite();
  const panneau = el(
    "main",
    { classe: "doux-panneau fin__panneau", attrs: { role: "dialog", "aria-modal": "true" } },
    eyebrow,
    el("div", { classe: "fin__score" }, medailleHote, el("div", { classe: "fin__score-texte" }, legendeHauteur, hauteur, medailleNom)),
    noteMedailles,
    puces,
    rejouer,
    tuileRang,
    el("div", { classe: "fin__actions" }, partager, classement, accueil),
    retourPartage,
    secours,
    suiteHote,
    replique,
    tuileMedailles,
    el("div", { classe: "fin__bloc" }, legendePartie, plusHaute, tombees.racine, franchis.racine, temps.racine),
    hoteMessage,
  );
  voile.append(el("div", { classe: "fin__cote" }, barre, panneau));
  racine.append(voile);
  // Un toucher ou une touche passe la fête : les animations se terminent, l'appui suit son cours.
  const passer = (): void => voile.getAnimations?.({ subtree: true }).forEach((a) => a.finish());
  voile.addEventListener("pointerdown", passer, { capture: true });
  voile.addEventListener("keydown", passer, { capture: true });
  suivreDialogue(voile, { focusInitial: () => rejouer });

  let ouverte = false;
  let donnees: DonneesFin | null = null;
  let envoi: VueEnvoi | null = null;
  const communs = (): TraducteurCommun => traducteurDuSocle() as unknown as TraducteurCommun;
  /** Le texte d'un code d'erreur : le catalogue commun, sinon une phrase générale. */
  const texteErreur = (code: string): string => {
    const cle = `erreur.${code}`;
    const texte = traducteurDuSocle().t(cle as never);
    return texte === cle ? t("classement.refuse") : texte;
  };
  const dessinerEnvoi = (): void => {
    const d = donnees;
    tuileRang.hidden = !d?.classable;
    record.hidden = !(envoi?.nouveauRecord || envoi?.reponse?.improved);
    classement.hidden = !d?.classable;
    if (!d?.classable) return;
    legendeRang.textContent = t("fin.classement");
    classement.textContent = t("fin.voirClassement");
    recharger.hidden = true;
    formulaire.hidden = true;
    const e = envoi?.etat ?? { statut: "idle", code: "", suggestions: [] };
    const rep = envoi?.reponse ?? null;
    rangValeur.textContent = "—";
    if (envoi?.pasMieux) {
      if (rep) rangValeur.textContent = formatRang(rep.rank, langueCourante());
      rangSous.textContent = t("fin.rang.pasMieux");
    } else if (rep && e.statut !== "name" && e.statut !== "version" && e.statut !== "revoked") {
      rangValeur.textContent = formatRang(rep.rank, langueCourante());
      rangSous.textContent = t(rep.improved ? "fin.rang.record" : "fin.rang.sur", { total: formatNombre(rep.participants, langueCourante()) });
    } else if (e.statut === "sending") {
      rangSous.textContent = t(e.code === "lent" ? "fin.rang.enCours" : "fin.rang.envoi");
    } else if (e.statut === "version") {
      rangSous.textContent = t("fin.rang.version");
      recharger.hidden = false;
      recharger.textContent = t("fin.recharger");
    } else if (e.statut === "name") {
      rangSous.textContent = t("fin.rang.pseudo");
      formulaire.hidden = false;
      champ.placeholder = t("fin.pseudo");
      champ.setAttribute("aria-label", t("fin.pseudo"));
      pseudoOk.textContent = t("fin.pseudo.ok");
      pseudoErreur.textContent = e.code ? texteErreur(e.code) : "";
      suggestions.replaceChildren(
        ...e.suggestions.map((nom) => {
          const b = el("button", { classe: "dj-bouton dj-bouton--secondaire fin__suggestion", attrs: { type: "button" }, texte: nom });
          b.addEventListener("click", () => {
            champ.value = nom;
            o.onPseudo(nom);
          });
          return b;
        }),
      );
    } else if (e.statut === "revoked" || e.statut === "refused") {
      rangSous.textContent = texteErreur(e.code);
    } else if (e.statut === "offline" || e.statut === "off" || e.statut === "idle") {
      rangSous.textContent = t(e.code === "trop_envois" ? "fin.rang.tropEnvois" : e.statut === "offline" && e.code === "attente" ? "fin.rang.attente" : "fin.rang.horsLigne"); // lot D2 : en file = « Envoi en attente », jamais « hors ligne »
    }
  };
  const traduire = () => {
    panneau.setAttribute("aria-label", t("fin.aria"));
    eyebrow.textContent = o.eyebrow();
    legendeHauteur.textContent = t("fin.hauteurStable");
    record.textContent = t("fin.record");
    legendePosees.textContent = t("fin.posees");
    legendePartie.textContent = t("fin.partie");
    tombees.nom.textContent = t("fin.tombees");
    franchis.nom.textContent = t("fin.paliers");
    temps.nom.textContent = t("fin.temps");
    rejouer.textContent = t("fin.rejouer");
    partager.textContent = t("fin.partager");
    accueil.textContent = t("jeu.accueil");
    if (!donnees) return;
    const { vue, r, vies } = donnees;
    const session = donnees.note ?? null;
    const medailles = donnees.medailles ?? SANS_MEDAILLES;
    barre.replaceChildren(barreJeu(communs(), { href: "../", jour: donnees.jour ?? 0, ...(donnees.numero ? { numero: donnees.numero } : {}) }));
    barre.hidden = donnees.jour == null;
    legendeMedailles.textContent = t("fin.medailles");
    tuileMedailles.hidden = !medailles.medailles && !medailles.enCalcul;
    medailleNom.hidden = noteMedailles.hidden = tuileMedailles.hidden;
    medailleHote.replaceChildren();
    if (medailles.medailles) {
      const m = medailles.medailles;
      const obtenue = medailleObtenue(r.hauteurMm, m);
      const nomDe = (nom: (typeof NOMS_MEDAILLES)[number]) => nomMedaille(traducteurDuSocle(), TYPE_MEDAILLE[nom]);
      medailleNom.textContent = obtenue ? nomDe(obtenue) : "";
      medailleNom.hidden = !obtenue;
      if (obtenue) medailleHote.append(medailleDouce(TYPE_MEDAILLE[obtenue], nomDe(obtenue)));
      const visee = medailleVisee(r.hauteurMm, m);
      // L'échelle des quatre seuils : les obtenues cochées, la prochaine entourée.
      grilleMedailles.replaceChildren(
        echelleMedailles(
          t("fin.medailles"),
          NOMS_MEDAILLES.map((nom) => {
            const eue = r.hauteurMm >= m[nom];
            return { type: TYPE_MEDAILLE[nom], nom: nomDe(nom), valeur: formatHauteur(m[nom]), ...(eue ? { etat: "eue" as const, mention: "✓" } : nom === visee?.nom ? { etat: "viser" as const, mention: t("fin.viser") } : {}) };
          }),
        ),
      );
      noteMedailles.replaceChildren(visee ? t(`fin.encore.${visee.nom}`, { reste: formatHauteur(visee.reste) }) : t("fin.medailles.toutes"));
      if (medailles.provisoire) noteMedailles.append(` ${t("medailles.provisoire")}.`);
    } else if (medailles.enCalcul) {
      medailleNom.textContent = "…";
      grilleMedailles.replaceChildren();
      noteMedailles.textContent = t("fin.medailles.calcul");
    }
    noteSession.hidden = !session;
    noteSession.textContent = session ?? "";
    hauteur.textContent = formatHauteur(r.hauteurMm);
    plusHaute.textContent = t("fin.plusHaute", { hauteur: formatHauteur(r.hauteurMaxMm) });
    replique.textContent = t(r.motif === "pieces" ? "fin.phrase.pieces" : "fin.phrase.vies");
    viesHote.replaceChildren(coeurs(vies, r.vies, t("hud.vies.aria", { n: r.vies, total: vies })));
    posees.textContent = `${r.posees}/${vue.total}`;
    tombees.valeur.textContent = String(r.tombees);
    const liste = donnees.franchis ?? [];
    franchis.valeur.textContent = liste.length === 0 ? t("fin.paliers.aucun") : liste.map((m) => formatPalier(m)).join(" · ");
    temps.valeur.textContent = formatTemps((r.ticks * 1000) / TICKS_PAR_SECONDE, langueCourante());
    dessinerEnvoi();
  };
  return {
    get ouverte() {
      return ouverte;
    },
    hoteMessage,
    majSuite(suite) {
      poserSuite(suiteHote, suite);
    },
    montrer(d) {
      donnees = d;
      envoi = null;
      retourPartage.textContent = "";
      secours.hidden = true;
      traduire();
      ouverte = true;
      voile.hidden = false;
    },
    majEnvoi(v) {
      envoi = v;
      dessinerEnvoi();
    },
    majPartage(message, texte) {
      retourPartage.textContent = message;
      secours.hidden = texte === null;
      if (texte !== null) {
        secours.value = texte;
        secours.select();
      }
    },
    majMedailles(medailles) {
      if (!donnees) return;
      donnees = { ...donnees, medailles };
      traduire();
    },
    cacher() {
      ouverte = false;
      voile.hidden = true;
    },
    traduire,
  };
}
