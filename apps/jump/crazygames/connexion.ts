import type { CompteCG } from "@cdj/kit/crazygames";
import { appliquerTextes, chargerLangue, lier, onLangue } from "../src/i18n";
import { enPartie } from "./partie";

// Lot CG0 — le compte CrazyGames dans le jeu : un invité voit « Sign in to join the leaderboard » (le bouton ouvre la fenêtre de connexion de CrazyGames) ; un joueur connecté voit son pseudo et sa photo.
// Posé hors de l'écran de jeu (un seul bandeau en bas), caché pendant une partie. Une connexion en cours de session recharge le jeu **quand le joueur n'est pas en partie** : le jeu relit alors son profil
// (jeton, pseudo, classement du serveur).

export function monterConnexion(compte: CompteCG, doc: Document = document): void {
  if (!compte.disponible()) return;
  const racine = doc.createElement("div");
  racine.id = "cg-compte";
  doc.body.append(racine);
  const dessiner = (): void => {
    const u = compte.utilisateur();
    racine.replaceChildren();
    if (u === null) {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "cg-compte__bouton";
      lier(b, "cg.connexion.invite");
      b.addEventListener("click", () => void compte.connecter());
      racine.append(b);
      return;
    }
    if (u.profilePictureUrl) {
      const img = doc.createElement("img");
      img.className = "cg-compte__photo";
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.src = u.profilePictureUrl;
      racine.append(img);
    }
    const p = doc.createElement("span");
    p.className = "cg-compte__pseudo";
    lier(p, "cg.connexion.pseudo", { pseudo: u.username });
    racine.append(p);
  };
  dessiner();
  // L'anglais se charge après le démarrage : les textes liés se redessinent quand la langue arrive.
  onLangue(() => appliquerTextes(racine));
  void chargerLangue().then(() => appliquerTextes(racine));
  let rechargerPlusTard = false;
  const recharger = (): void => location.reload();
  compte.surChangement(() => {
    if (enPartie(doc)) rechargerPlusTard = true;
    else recharger();
  });
  new MutationObserver(() => {
    if (rechargerPlusTard && !enPartie(doc)) recharger();
  }).observe(doc.body, { attributes: true, subtree: true, childList: true });
}
