// Lot CG0 — les textes que le build CrazyGames ajoute au catalogue de Daily Jump (aucun octet de plus pour Du Jour : le plugin `neutraliser.ts` les écrit dans les catalogues de cette construction
// seulement). L'anglais est la langue par défaut ; le français suit la langue de CrazyGames (`langueDuSdk`). Aucun nom de plateforme du site, aucun lien.
export const AJOUTS = {
  fr: {
    "erreur.cg_token_invalid": "Connecte-toi avec CrazyGames pour entrer au classement.",
    "erreur.cg_wrong_game": "Ce compte CrazyGames ne peut pas jouer ici.",
    "cg.connexion.invite": "Connecte-toi pour entrer au classement",
    "cg.connexion.pseudo": "Connecté : {pseudo}",
    "cg.vie.bouton": "Confidentialité",
    "cg.vie.titre": "Confidentialité",
    "cg.vie.garde": "Ce que ce jeu garde sur ton appareil : tes meilleurs temps par jour, tes réglages (son, commandes, langue) et un identifiant technique.",
    "cg.vie.compte": "Connecté avec CrazyGames, ton pseudo, ton temps du jour et la rediffusion de ta partie (pour la vérifier) sont envoyés au classement de ce jeu. Ta photo de profil n'est jamais enregistrée. Invité, rien n'est envoyé.",
    "cg.vie.sauvegarde": "Connecté, ta progression dans la campagne est aussi enregistrée dans la sauvegarde de ton compte CrazyGames, pour la retrouver d'un appareil à l'autre. Invité, elle reste sur cet appareil.",
    "cg.vie.sdk": "CrazyGames, la plateforme qui héberge ce jeu, a ses propres règles de confidentialité.",
    "cg.vie.fermer": "Fermer",
    "cg.vie.mention": "Ce jeu garde tes temps sur ton appareil.",
  },
  en: {
    "erreur.cg_token_invalid": "Sign in to join the leaderboard.",
    "erreur.cg_wrong_game": "This CrazyGames account can't be used here.",
    "cg.connexion.invite": "Sign in to join the leaderboard",
    "cg.connexion.pseudo": "Signed in as {pseudo}",
    "cg.vie.bouton": "Privacy",
    "cg.vie.titre": "Privacy",
    "cg.vie.garde": "What this game keeps on your device: your best times for each day, your settings (sound, controls, language) and a technical identifier.",
    "cg.vie.compte": "Signed in with CrazyGames, your username, your time of the day and the replay of your run (to check it) are sent to this game's leaderboard. Your profile picture is never saved. As a guest, nothing is sent.",
    "cg.vie.sauvegarde": "Signed in, your campaign progress is also saved in your CrazyGames account save, so you find it again on any device. As a guest, it stays on this device.",
    "cg.vie.sdk": "CrazyGames, the platform that hosts this game, has its own privacy rules.",
    "cg.vie.fermer": "Close",
    "cg.vie.mention": "This game keeps your times on your device.",
  },
} as const;

/**
 * Lot JCG3 — les textes de Du Jour que ce build dit autrement (par clé, dans chaque langue ; appliqués aux catalogues `.fr.ts` / `.en.ts` de Jump seulement) :
 * - **un classement vide ne s'affiche pas** : un message invite à faire le premier temps (« Personne n'est encore classé. La place est chaude. » disait seulement le vide) ;
 * - **Échap n'est jamais une touche du jeu** (`echap.ts`) : les rappels de touches disent « P : pause » et ne parlent plus de quitter par Échap.
 */
export const ECRASEMENTS: { fr: Readonly<Record<string, string>>; en: Readonly<Record<string, string>> } = {
  fr: {
    "accueil.classement.vide": "Personne n'a encore de temps aujourd'hui : fais le premier !",
    "classement.vide": "Personne n'a encore de temps aujourd'hui : fais le premier !",
    "aide.course": "{pause} : pause",
    "commandes.clavier.pause": "{pause} : pause",
  },
  en: {
    "accueil.classement.vide": "Nobody has a time yet today: set the first one!",
    "classement.vide": "Nobody has a time yet today: set the first one!",
    "aide.course": "{pause}: pause",
    "commandes.clavier.pause": "{pause}: pause",
  },
};
