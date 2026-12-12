// Lot TCG6 — le Live Lobby de Daily Track (CrazyGames : option `salonRobots`, adresse d'essai `?robots`), en français : chargé **avec le module du Live Lobby** (`lobby.ts`,
// `ajouterTextes`), jamais au premier écran de Du Jour ; réuni à la zone « salon » pour les tests et le relevé des traductions (`catalogue.salon.ts`). Le Salon s'y appelle
// « Live Lobby » (le nom de la tuile du menu) : `lobby.ts` met ces textes à la place de ceux du Salon (`salon.titre`…), comme le menu renomme « Accueil de Track ».
export const fr = {
  // Les robots : un nom de robot, toujours (le jeu ne fait jamais passer un robot pour un joueur).
  "lobby.robot.nom": "Robot {nom}",
  // Le chrono de la session (plaque du haut) et le podium
  "lobby.live": "LIVE",
  "lobby.compte": "Fin de session dans",
  "lobby.joueurs": { one: "{n} pilote", other: "{n} pilotes" },
  "lobby.podium.titre": "Podium de la session",
  // Le Salon s'appelle « Live Lobby » ici (remplacent `salon.titre`, `salon.circuit`, `salon.boot.*`, `salon.classement.*`, `salon.partage.titre`, `salon.arrivee.pseudo`, `podium.titre`, `podium.aria`).
  "lobby.nom": "Live Lobby",
  "lobby.circuit": "Live Lobby {heure} · {theme}",
  "lobby.boot.sansServeur": "Le Live Lobby a besoin du serveur",
  "lobby.boot.sansSalon": "Le Live Lobby a besoin du serveur (cette API n'a pas de Live Lobby)",
  "lobby.boot.injoignable": "Live Lobby injoignable : {raison}",
  "lobby.classement.chargement": "Live Lobby {heure} · classement en chargement…",
  "lobby.classement.vide": "Live Lobby {heure} · personne n'a encore de temps",
  "lobby.classement.titre": "Live Lobby {heure} · {classes} · {presents}",
  "lobby.partage.titre": "Live Lobby {heure}",
  "lobby.arrivee.accueil": "Menu",
  "lobby.arrivee.pseudo": "Choisis ton pseudo pour entrer au classement du Live Lobby",
  "lobby.podium.fin": "Live Lobby {heure} · terminé",
  "lobby.podium.aria": "Résultats du Live Lobby",
};
