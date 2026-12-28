import { appliquerTextes, chargerLangue, lier, onLangue } from "../src/i18n";

// Lot TCG7 — la confidentialité **dans le jeu** (jamais un lien vers un site) : un bouton « Privacy » hors course ouvre un écran qui dit ce que le jeu garde et envoie ; au tout premier lancement une courte
// mention, qui ne bloque rien, y renvoie. La mention se souvient d'avoir été vue (une clé du navigateur, jeu seulement). **Aucune touche Échap** : l'écran se ferme par son bouton.
export const CLE_MENTION = "cdj:cg:mention-vue";

function lu(doc: Document, cle: string): boolean {
  try {
    return doc.defaultView?.localStorage.getItem(cle) === "1";
  } catch {
    return true; // pas de stockage : on ne la remontre pas à chaque fois
  }
}
function ecrit(doc: Document, cle: string): void {
  try {
    doc.defaultView?.localStorage.setItem(cle, "1");
  } catch {
    /* sans stockage, rien à garder */
  }
}

/** L'écran « Confidentialité » : quatre paragraphes et « Fermer ». Rend de quoi l'ouvrir. */
export function monterVie(doc: Document = document): { ouvrir(): void; fermer(): void } {
  const bouton = doc.createElement("button");
  bouton.type = "button";
  bouton.id = "cg-vie-bouton";
  bouton.className = "doux-panneau"; // lot TR7 : les couleurs de l'interface douce (de même l'écran et la mention)
  lier(bouton, "cg.vie.bouton");

  const ecran = doc.createElement("section");
  ecran.id = "cg-vie";
  ecran.className = "doux-panneau";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-modal", "true");
  ecran.hidden = true;
  const titre = lier(doc.createElement("h2"), "cg.vie.titre");
  titre.id = "cg-vie-titre";
  ecran.setAttribute("aria-labelledby", "cg-vie-titre");
  const paragraphes = ["cg.vie.garde", "cg.vie.compte", "cg.vie.sauvegarde", "cg.vie.sdk"].map((cle) => lier(doc.createElement("p"), cle));
  const fermerBouton = lier(doc.createElement("button"), "cg.vie.fermer");
  fermerBouton.type = "button";
  fermerBouton.id = "cg-vie-fermer";
  ecran.append(titre, ...paragraphes, fermerBouton);

  const fermer = (): void => {
    if (ecran.hidden) return;
    ecran.hidden = true;
    bouton.focus({ preventScroll: true });
  };
  const ouvrir = (): void => {
    ecran.hidden = false;
    fermerBouton.focus({ preventScroll: true });
  };
  bouton.addEventListener("click", ouvrir);
  fermerBouton.addEventListener("click", fermer);
  doc.body.append(bouton, ecran);
  onLangue(() => appliquerTextes(doc));
  void chargerLangue().then(() => appliquerTextes(doc));
  return { ouvrir, fermer };
}

/** La mention du premier lancement : une ligne en bas, qui s'efface seule au bout de 12 s ou au premier clic dessus ; elle ne s'affiche qu'une fois. */
export function monterMention(vie: { ouvrir(): void }, doc: Document = document, duree = 12000): void {
  if (lu(doc, CLE_MENTION)) return;
  ecrit(doc, CLE_MENTION);
  const mention = doc.createElement("div");
  mention.id = "cg-mention";
  mention.className = "doux-panneau";
  mention.setAttribute("role", "status");
  const texte = lier(doc.createElement("span"), "cg.vie.mention");
  const ouvrir = lier(doc.createElement("button"), "cg.vie.bouton");
  ouvrir.type = "button";
  const retirer = (): void => mention.remove();
  ouvrir.addEventListener("click", () => {
    retirer();
    vie.ouvrir();
  });
  mention.append(texte, ouvrir);
  doc.body.append(mention);
  setTimeout(retirer, duree);
  void chargerLangue().then(() => appliquerTextes(doc));
}
