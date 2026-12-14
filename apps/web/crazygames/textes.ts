// Lot TCG7 — les textes que le build CrazyGames ajoute au catalogue de Daily Track (aucun octet de plus pour Du Jour : le plugin `neutraliser.ts` les écrit dans les catalogues de cette construction
// seulement). L'anglais est la langue par défaut ; le français suit la langue de CrazyGames (`langueDuSdk`). Aucun nom de plateforme du site, aucun lien.
export const AJOUTS = {
  fr: {
    "erreur.cg_token_invalid": "Connecte-toi avec CrazyGames pour entrer au classement.",
    "erreur.cg_wrong_game": "Ce compte CrazyGames ne peut pas jouer ici.",
    "cg.connexion.invite": "Connecte-toi pour entrer au classement",
    "cg.connexion.pseudo": "Connecté : {pseudo}",
    "cg.classement.vide": "Personne n'est encore classé : fais le premier temps !",
    "cg.pause.bouton": "Pause",
    "cg.vie.bouton": "Confidentialité",
    "cg.vie.titre": "Confidentialité",
    "cg.vie.garde": "Ce que ce jeu garde sur ton appareil : tes meilleurs temps, ta campagne (médailles, voitures débloquées), ta voiture et ta couleur, tes réglages (son, commandes, langue) et un identifiant technique.",
    "cg.vie.compte": "Connecté avec CrazyGames, ton pseudo, tes temps et la rediffusion de tes courses (pour les vérifier) sont envoyés aux classements de ce jeu : le Défi du jour, les circuits de la campagne et le Live Lobby. Ta photo de profil n'est jamais enregistrée. Invité, rien n'est envoyé.",
    "cg.vie.sauvegarde": "Connecté, ta progression (campagne, médailles, voitures, réglages) est aussi enregistrée dans la sauvegarde de ton compte CrazyGames, pour la retrouver d'un appareil à l'autre. Invité, elle reste sur cet appareil.",
    "cg.vie.sdk": "CrazyGames, la plateforme qui héberge ce jeu, a ses propres règles de confidentialité.",
    "cg.vie.fermer": "Fermer",
    "cg.vie.mention": "Ce jeu garde ta progression sur ton appareil.",
    "cg.barre.menu": "MENU",
    "cg.barre.menu.aria": "Retour au menu",
  },
  en: {
    "erreur.cg_token_invalid": "Sign in to join the leaderboard.",
    "erreur.cg_wrong_game": "This CrazyGames account can't be used here.",
    "cg.connexion.invite": "Sign in to join the leaderboard",
    "cg.connexion.pseudo": "Signed in as {pseudo}",
    "cg.classement.vide": "Nobody is ranked yet: set the first time!",
    "cg.pause.bouton": "Pause",
    "cg.vie.bouton": "Privacy",
    "cg.vie.titre": "Privacy",
    "cg.vie.garde": "What this game keeps on your device: your best times, your campaign (medals, unlocked cars), your car and colour, your settings (sound, controls, language) and a technical identifier.",
    "cg.vie.compte": "Signed in with CrazyGames, your username, your times and the replays of your runs (to check them) are sent to this game's leaderboards: the Daily Challenge, the campaign circuits and the Live Lobby. Your profile picture is never saved. As a guest, nothing is sent.",
    "cg.vie.sauvegarde": "Signed in, your progress (campaign, medals, cars, settings) is also saved in your CrazyGames account save, so you find it again on any device. As a guest, it stays on this device.",
    "cg.vie.sdk": "CrazyGames, the platform that hosts this game, has its own privacy rules.",
    "cg.vie.fermer": "Close",
    "cg.vie.mention": "This game keeps your progress on your device.",
    "cg.barre.menu": "MENU",
    "cg.barre.menu.aria": "Back to the menu",
  },
} as const;

/**
 * Les textes de Du Jour que ce build dit autrement (par clé, dans chaque langue) : **un classement vide ne s'affiche pas** — un message invite à faire le premier temps. (« Personne n'est encore
 * classé » disait seulement le vide ; le défi du jour disait déjà « sois le premier ».)
 */
export const ECRASEMENTS: { fr: Readonly<Record<string, string>>; en: Readonly<Record<string, string>> } = {
  fr: {
    "campagne.classement.vide": "Personne n'est encore classé sur ce circuit : fais le premier temps !",
    "salon.classement.vide": "Live Lobby {heure} · fais le premier temps !",
    "lobby.classement.vide": "Live Lobby {heure} · fais le premier temps !",
    "palmares.vide": "Personne n'a encore de temps aujourd'hui : fais le premier !",
  },
  en: {
    "campagne.classement.vide": "Nobody is ranked on this circuit yet: set the first time!",
    "salon.classement.vide": "Live Lobby {heure} · set the first time!",
    "lobby.classement.vide": "Live Lobby {heure} · set the first time!",
    "palmares.vide": "Nobody has a time yet today: set the first one!",
  },
};
