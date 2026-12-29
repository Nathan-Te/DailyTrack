# Relecture des traductions (anglais)

Fichier **produit** par `npm run traductions` (lot I6 de la plateforme, `scripts/traductions.ts`) : ne pas le modifier à la main, modifier les catalogues puis relancer la commande (le test `packages/ui/test/traductions.test.ts` échoue si ce fichier n'est pas à jour). Pour Nathan : toutes les chaînes anglaises, la clé et le français en face, rangées par application puis par écran (le premier mot de la clé). Commencer par les **choix discutables** listés dans `docs/plateforme/lots/lot-I6-finitions.md`.

3935 clés. Les paramètres (`{n}`, `{temps}`…) sont remplacés à l'affichage ; un pluriel s'écrit `one : …` · `other : …`. Les outils internes (`?debug&tune`, administration, galerie des morceaux) restent en français et ne sont pas ici ; les mentions légales anglaises sont une page statique (`apps/portail/legal/`), la page 404 porte les deux langues (`apps/portail/404.html`).

## Catalogue commun (`@cdj/ui` : composants, noms des jeux, médailles, erreurs du serveur, répliques de Jump)

### Amis (`amis.*`, `packages/ui/src/catalogue.amis.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `amis.selecteur.groupe` | Qui voir dans le classement | Who to show in the leaderboard |
| `amis.selecteur.tous` | Tous | All |
| `amis.selecteur.tousN` | Tous · {n} | All · {n} |
| `amis.selecteur.amis` | Amis | Friends |
| `amis.selecteur.amisN` | Amis · {n} | Friends · {n} |
| `amis.ajouter` | Ajouter en ami | Add as friend |
| `amis.retirer` | Retirer | Remove |
| `amis.retirer.aria` | Retirer {pseudo} de mes amis | Remove {pseudo} from my friends |
| `amis.fermer` | Fermer | Close |
| `amis.signaler` | Signaler l'image | Report the picture |
| `amis.signale` | Image signalée, merci | Picture reported, thank you |
| `amis.reessayer` | Réessayer | Try again |
| `amis.chargement` | Chargement… | Loading… |
| `amis.horsLigne` | Hors ligne : réessaie dans un moment. | Offline: try again in a moment. |
| `amis.erreur.generique` | Quelque chose n'a pas marché. Réessaie dans un moment. | Something went wrong. Try again in a moment. |
| `amis.reciproque` | vous deux | you both |
| `amis.ajouteParToi` | ajouté par toi | added by you |
| `amis.pasJoue` | pas encore joué | not played yet |
| `amis.absents` | Pas encore joué aujourd'hui | Not played today yet |
| `amis.rangEntreAmis` | {rang} entre amis | {rang} among friends |
| `amis.feuille.rang` | {rang} sur {classes} | {rang} of {classes} |
| `amis.feuille.jeu` | Jeu | Game |
| `amis.feuille.resultat` | Résultat | Result |
| `amis.feuille.medaille` | Médaille | Medal |
| `amis.feuille.aucun` | Rien de fini aujourd'hui. | Nothing finished today. |
| `amis.feuille.retire` | {pseudo} n'est plus dans tes amis. | {pseudo} is no longer in your friends. |
| `amis.prevenu` | {pseudo} n'est pas prévenu. Tu verras simplement ses temps dans « Amis ». Tu peux le retirer quand tu veux. | {pseudo} won't be notified. You'll just see their times in “Friends”. You can remove them whenever you like. |
| `amis.compteur` | one : {n} ami · other : {n} amis | one : {n} friend · other : {n} friends |
| `amis.max` | {max} au plus | {max} at most |
| `amis.vide` | Pas encore d'ami. Ajoute un pseudo ou envoie ton lien pour comparer vos temps. | No friends yet. Add a name or send your link to compare your times. |
| `amis.classementVide` | Tu n'as pas encore d'ami. Invite quelqu'un ou ajoute un pseudo : vous verrez vos temps côte à côte. | You have no friends yet. Invite someone or add a name: you'll see your times side by side. |
| `amis.inviter` | Inviter un ami | Invite a friend |
| `amis.ajout.titre` | Ajouter par pseudo | Add by name |
| `amis.ajout.bouton` | Ajouter | Add |
| `amis.ajout.suggestions` | Pseudos qui ressemblent | Similar names |
| `amis.ajout.suggestion` | {pseudo} · Ajouter | {pseudo} · Add |
| `amis.ajout.fait` | {pseudo} est dans tes amis. | {pseudo} is in your friends. |
| `amis.inviter.lien` | Inviter un ami (lien) | Invite a friend (link) |
| `amis.invitation.lien` | Ton lien d'invitation | Your invitation link |
| `amis.invitation.actif` | Ton lien est actif. Pour le retrouver ou en changer, crée un nouveau lien. | Your link is active. To see it again or change it, create a new link. |
| `amis.invitation.nouveau` | Nouveau lien | New link |
| `amis.invitation.avertissement` | Un nouveau lien rend l'ancien inutilisable. | A new link makes the old one useless. |
| `amis.invitation.copier` | Copier le lien | Copy the link |
| `amis.invitation.copie` | Lien copié. | Link copied. |
| `amis.invitation.pasDeCopie` | Copie impossible : sélectionne le lien à la main. | Couldn't copy: select the link by hand. |
| `amis.invitation.partager` | Partager | Share |
| `amis.invitation.partageTexte` | Compare tes temps aux miens sur Du Jour. | Compare your times with mine on Du Jour. |
| `amis.invitation.titre` | {pseudo} t'invite sur Du Jour | {pseudo} invites you to Du Jour |
| `amis.invitation.texte` | Des jeux du jour, les mêmes pour tout le monde. Accepte pour comparer vos temps. | Daily games, the same for everyone. Accept to compare your times. |
| `amis.invitation.accepter` | Accepter | Accept |
| `amis.invitation.pseudo` | Choisis ton pseudo | Pick your name |
| `amis.invitation.suggestions` | Pseudos libres | Free names |
| `amis.invitation.fait` | C'est fait : {pseudo} est dans tes amis, et toi dans les siens. | Done: {pseudo} is in your friends, and you're in theirs. |
| `amis.selecteur.monGroupe` | Mon groupe | My group |
| `amis.selecteur.monGroupeN` | Mon groupe · {n} | My group · {n} |

### annonce (`annonce.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `annonce.fermer` | Fermer le message | Dismiss the message |
| `annonce.important` | Important | Important |

### Aperçu de partage (quand on colle le lien) (`apercu.*`, `packages/ui/src/catalogue.interrupteur.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `apercu.bandeau` | Aperçu — pas encore public | Preview — not public yet |
| `apercu.brouillon` | Brouillon | Draft |

### Arrivée (`arrivee.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `arrivee.jeuSuivant` | Jeu suivant du jour : {jeu} › | Next game of the day: {jeu} › |
| `arrivee.jeuSuivant.aria` | Jeu suivant du jour : {jeu}, à jouer | Next game of the day: {jeu}, to play |
| `arrivee.parfaite` | Journée parfaite ! | Perfect day! |

### Barre des jeux (`barre.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `barre.retour` | DU JOUR | DU JOUR |
| `barre.retour.aria` | Retour au portail Du Jour | Back to Du Jour |
| `barre.jour` | {date} · {numero} | {date} · {numero} |

### bientot (`bientot.*`, `packages/ui/src/catalogue.interrupteur.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bientot.titre` | Bientôt | Coming soon |
| `bientot.texte` | {nom} n'est pas encore ouvert. Reviens bientôt ! | {nom} isn't open yet. Come back soon! |
| `bientot.retour` | ‹ Du Jour | ‹ Du Jour |

### Classement (`classement.*`, `packages/ui/src/catalogue.classement.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `classement.podium.aria` | Podium | Podium |
| `classement.libre` | Place à prendre | Spot up for grabs |
| `classement.avance` | {ecart} d'avance | {ecart} ahead |
| `classement.monte` | one : {n} place gagnée depuis ta dernière visite · other : {n} places gagnées depuis ta dernière visite | one : {n} place gained since your last visit · other : {n} places gained since your last visit |
| `classement.descend` | one : {n} place perdue depuis ta dernière visite · other : {n} places perdues depuis ta dernière visite | one : {n} place lost since your last visit · other : {n} places lost since your last visit |

### Commandes (`commandes.*`, `packages/ui/src/catalogue.commandes.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.onglets` | Types de commandes | Control types |
| `commandes.onglet.clavier` | Clavier | Keyboard |
| `commandes.onglet.manette` | Manette | Gamepad |
| `commandes.onglet.tactile` | Tactile | Touch |
| `commandes.touche.vide` | Aucune | None |
| `commandes.touche.changer` | {action} : changer la touche {numero}, actuellement {touche} | {action}: change key {numero}, currently {touche} |
| `commandes.liaison.changer` | {action} : changer le bouton, actuellement {touche} | {action}: change the button, currently {touche} |
| `commandes.attente` | Appuie sur une touche… | Press a key… |
| `commandes.attente.manette` | Appuie sur un bouton… | Press a button… |
| `commandes.attente.aide` | Échap annule. | Esc cancels. |
| `commandes.touche.echap` | Échap | Esc |
| `commandes.fixe.echap` | Pause et retour | Pause and back |
| `commandes.fixe.start` | Pause | Pause |
| `commandes.fixe.b` | Retour dans les menus | Back in menus |
| `commandes.fixe.label` | Fixe | Fixed |
| `commandes.refus.fixe` | {touche} est fixe : elle ne peut pas être changée. | {touche} is fixed: it can't be changed. |
| `commandes.refus.invalide` | Cette touche ne peut pas servir. | This key can't be used. |
| `commandes.echange` | {touche} était sur « {action} » : les deux touches sont échangées. | {touche} was on “{action}”: the two keys are swapped. |
| `commandes.echange.manette` | {touche} était sur « {action} » : les deux boutons sont échangés. | {touche} was on “{action}”: the two buttons are swapped. |
| `commandes.perdue` | Touche échangée | Key swapped |
| `commandes.change` | {action} : {touche} | {action}: {touche} |
| `commandes.retablir` | Rétablir les touches d'origine | Restore default controls |
| `commandes.retabli` | Les touches d'origine sont rétablies. | Default controls restored. |
| `commandes.tactile.absent` | Les réglages des commandes tactiles apparaissent ici sur un téléphone ou une tablette. | Touch control settings appear here on a phone or tablet. |

### Communauté (Discord, Ko-fi) (`communaute.*`, `packages/ui/src/catalogue.communaute.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `communaute.groupe` | Communauté | Community |
| `communaute.discord` | Rejoindre le Discord | Join the Discord |
| `communaute.kofi` | Soutenir sur Ko-fi | Support on Ko-fi |

### Erreurs (`erreur.*`, `packages/ui/src/catalogue.ts`, `packages/ui/src/catalogue.amis.ts`, `packages/ui/src/catalogue.retours.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `erreur.not_found` | Cette adresse n'existe pas. | This address doesn't exist. |
| `erreur.method_not_allowed` | Cette action n'est pas permise ici. | That action isn't allowed here. |
| `erreur.invalid_json` | La demande est illisible. | The request couldn't be read. |
| `erreur.too_large` | La demande est trop lourde. | The request is too big. |
| `erreur.rate_limited` | Trop de demandes d'un coup : réessaie dans quelques minutes. | Too many requests at once: try again in a few minutes. |
| `erreur.too_fast` | Doucement : attends quelques secondes avant de renvoyer. | Easy: wait a few seconds before sending again. |
| `erreur.busy` | Le serveur est très occupé : réessaie dans une minute. | The server is very busy: try again in a minute. |
| `erreur.internal` | Le serveur a eu un problème. Réessaie plus tard. | The server ran into a problem. Try again later. |
| `erreur.db_unavailable` | Le serveur ne joint pas sa base de données. Réessaie plus tard. | The server can't reach its database. Try again later. |
| `erreur.unauthorized` | Accès refusé. | Access denied. |
| `erreur.forbidden` | Action refusée. | Action refused. |
| `erreur.invalid_action` | Cette action n'est pas valide. | That action isn't valid. |
| `erreur.identite_incomplete` | L'identité de ce jeu n'est pas complète. | This game's identity isn't complete. |
| `erreur.unknown_result` | Aucun résultat à ce jour-là. | No result on that day. |
| `erreur.invalid_news` | Cette nouveauté n'est pas complète. | That update isn't complete. |
| `erreur.unknown_news` | Cette nouveauté n'existe pas. | That update doesn't exist. |
| `erreur.invalid_message` | Ce message n'est pas valide. | That message isn't valid. |
| `erreur.invalid_cursor` | Cette page des nouveautés n'existe pas. | That page of updates doesn't exist. |
| `erreur.game_unavailable` | Ce jeu n'est pas encore ouvert. Reviens bientôt ! | This game isn't open yet. Come back soon! |
| `erreur.invalid_player` | Identifiant de joueur invalide. | Invalid player ID. |
| `erreur.unknown_player` | Ce profil n'a encore aucun résultat. | This profile has no results yet. |
| `erreur.code_revoked` | Ce code n'est plus valide : il a été remplacé. Charge ton nouveau code. | This code is no longer valid: it was replaced. Load your new code. |
| `erreur.invalid_code` | Ce code de transfert est invalide. | This transfer code is invalid. |
| `erreur.id_taken` | Cet identifiant est déjà pris. | This ID is already taken. |
| `erreur.invalid_name` | Ce pseudo n'est pas valide. | That name isn't valid. |
| `erreur.name_required` | Choisis un pseudo pour être classé. | Pick a name to get ranked. |
| `erreur.name_forbidden` | Ce pseudo n'est pas permis. | That name isn't allowed. |
| `erreur.name_taken` | Ce pseudo est déjà utilisé. C'est le tien ? Charge ton code. | That name is already taken. Is it yours? Load your code. |
| `erreur.invalid_date` | Date invalide. | Invalid date. |
| `erreur.invalid_view` | Cette vue du classement n'existe pas. | This leaderboard view does not exist. |
| `erreur.unknown_day` | Ce jour n'a pas de classement. | This day has no leaderboard. |
| `erreur.day_closed` | Ce jour est terminé : son classement est figé. | This day is over: its leaderboard is final. |
| `erreur.day_started` | Ce jour a déjà commencé : il ne peut plus changer. | This day has already started: it can't change any more. |
| `erreur.not_daily` | Ce n'est pas le niveau du jour. | That's not today's level. |
| `erreur.too_far` | Ce jour est trop loin dans le futur. | That day is too far in the future. |
| `erreur.invalid_since` | Période invalide. | Invalid period. |
| `erreur.invalid_kind` | Type de demande invalide. | Invalid request type. |
| `erreur.invalid_variant` | Variante invalide. | Invalid variant. |
| `erreur.invalid_theme` | Thème invalide. | Invalid theme. |
| `erreur.invalid_level` | Niveau invalide. | Invalid level. |
| `erreur.circuit_unavailable` | Le circuit n'est pas disponible pour l'instant. Réessaie dans un moment. | The track isn't available right now. Try again in a moment. |
| `erreur.level_unavailable` | Le niveau n'est pas disponible pour l'instant. Réessaie dans un moment. | The level isn't available right now. Try again in a moment. |
| `erreur.invalid_replay` | Cette partie est illisible : elle n'a pas été comptée. | This game couldn't be read: it wasn't counted. |
| `erreur.not_finished` | Cette partie n'est pas allée jusqu'au bout. | This game wasn't played to the end. |
| `erreur.replay_copy` | Cette partie est la copie d'une autre. | This game is a copy of another one. |
| `erreur.track_mismatch` | Cette partie n'est pas celle du bon jour. | This game isn't the right one for this day. |
| `erreur.sim_version` | Une nouvelle version du jeu est disponible : recharge la page. | A new version of the game is out: reload the page. |
| `erreur.version` | Une nouvelle version du jeu est disponible : recharge la page. | A new version of the game is out: reload the page. |
| `erreur.no_ghost` | Pas de fantôme à montrer. | No ghost to show. |
| `erreur.not_party_of_the_day` | Pas le jeu Party du jour. | Free play: not today's Party game. |
| `erreur.not_ranked` | Ce fantôme se débloque quand tu es classé ce jour-là. | This ghost unlocks once you are ranked that day. |
| `erreur.invalid_session` | Session du Salon invalide. | Invalid Room session. |
| `erreur.unknown_session` | Cette session du Salon est terminée. | This Room session is over. |
| `erreur.session_future` | Cette session du Salon n'a pas encore commencé. | This Room session hasn't started yet. |
| `erreur.session_closed` | Cette session du Salon est close. | This Room session is closed. |
| `erreur.invalid_ref` | Référence invalide. | Invalid reference. |
| `erreur.too_many_refs` | Trop de références demandées. | Too many references requested. |
| `erreur.invalid_lives` | Ces essais sont illisibles. | These attempts couldn't be read. |
| `erreur.too_many_lives` | Trop d'essais envoyés d'un coup. | Too many attempts sent at once. |
| `erreur.invalid_friend` | Cet ami n'est pas valide. | That friend isn't valid. |
| `erreur.friend_self` | Tu ne peux pas être ton propre ami. | You can't be your own friend. |
| `erreur.unknown_friend` | Ce joueur est introuvable. | That player can't be found. |
| `erreur.friend_exists` | Ce joueur est déjà dans tes amis. | That player is already in your friends. |
| `erreur.friends_full` | Ta liste d'amis est pleine : 100 au plus. Retires-en un d'abord. | Your friends list is full: 100 at most. Remove one first. |
| `erreur.their_friends_full` | La liste d'amis de ce joueur est pleine. | That player's friends list is full. |
| `erreur.invalid_invitation` | Ce lien d'invitation n'est plus valable. Demande-en un nouveau. | This invitation link is no longer valid. Ask for a new one. |
| `erreur.invalid_filter` | Ce filtre n'existe pas. | That filter doesn't exist. |
| `erreur.invalid_group` | Ce nom ou cette description n'est pas accepté (nom de 3 à 24 caractères, description de 140 au plus). | That name or description isn't accepted (name of 3 to 24 characters, description up to 140). |
| `erreur.group_name_taken` | Ce nom de groupe est déjà pris. | That group name is already taken. |
| `erreur.already_in_group` | Tu es déjà dans un groupe : quitte-le d'abord. | You're already in a group: leave it first. |
| `erreur.unknown_group` | Ce groupe n'existe pas, ou ce lien d'invitation ne marche plus. | That group doesn't exist, or that invitation link no longer works. |
| `erreur.group_full` | Ce groupe est complet (30 membres). | That group is full (30 members). |
| `erreur.not_group_chief` | Seul le chef du groupe peut faire cela. | Only the group's leader can do that. |
| `erreur.group_rename_limit` | Un groupe se renomme une fois par semaine. | A group can be renamed once a week. |
| `erreur.unknown_member` | Ce joueur n'est pas dans le groupe. | That player isn't in the group. |
| `erreur.invalid_image` | Cette image n'est pas acceptée : choisis-en une autre. | That picture isn't accepted: pick another one. |
| `erreur.avatar_limit` | Tu as déjà changé ton image aujourd'hui : reviens demain. | You already changed your picture today: come back tomorrow. |
| `erreur.avatar_banned` | L'envoi d'image n'est plus possible pour ce profil. | Sending a picture is no longer possible for this profile. |
| `erreur.unknown_avatar` | Cette image n'existe plus. | That picture no longer exists. |
| `erreur.invalid_report` | Ce signalement n'est pas valide. | That report isn't valid. |
| `erreur.invalid_feedback` | Ton message est vide, trop long ou d'un type inconnu. | Your message is empty, too long or of an unknown type. |
| `erreur.unknown_feedback` | Ce message n'existe pas. | That message doesn't exist. |
| `erreur.feedback_limit` | Tu as déjà envoyé 5 messages aujourd'hui. Reviens demain. | You've already sent 5 messages today. Come back tomorrow. |
| `erreur.feedback_full` | Ce fil est complet : écris un nouveau message. | This thread is full: write a new message. |

### Icônes (`icone.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `icone.chevron` | Retour | Back |
| `icone.flamme` | Série | Streak |
| `icone.crane` | Morts | Deaths |
| `icone.drapeau` | Arrivée | Finish |
| `icone.horloge` | Temps | Time |
| `icone.profil` | Profil | Profile |
| `icone.camera` | Caméra | Camera |

### Langue (`langue.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `langue.groupe` | Langue | Language |
| `langue.fr.court` | FR | FR |
| `langue.en.court` | EN | EN |
| `langue.fr.nom` | Français | Français |
| `langue.en.nom` | English | English |

### manette (`manette.*`, `packages/ui/src/catalogue.manette.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `manette.valider` | Valider | Confirm |
| `manette.retour` | Retour | Back |
| `manette.onglets` | Onglets | Tabs |
| `manette.aide.aria` | Aide de la manette : A valide, B revient, LB et RB changent d'onglet. | Gamepad help: A confirms, B goes back, LB and RB switch tabs. |
| `manette.aide.aria.sans` | Aide de la manette : A valide, B revient. | Gamepad help: A confirms, B goes back. |

### Marque (`marque.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `marque.logo` | DU JOUR | DU JOUR |
| `marque.nom` | Du Jour | Du Jour |

### Médailles (`medaille.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `medaille.diamant` | Diamant | Diamond |
| `medaille.or` | Or | Gold |
| `medaille.argent` | Argent | Silver |
| `medaille.bronze` | Bronze | Bronze |
| `medaille.obtenue` | {medaille} : obtenue | {medaille}: earned |
| `medaille.pasEncore` | {medaille} : pas encore | {medaille}: not yet |

### Musique (`musique.*`, `packages/ui/src/catalogue.musique.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `musique.titre` | Musique | Music |
| `musique.volume` | Volume de la musique | Music volume |
| `musique.valeur` | {n} % | {n}% |
| `musique.couper` | Couper la musique | Mute the music |
| `musique.suivant` | Morceau suivant | Next track |
| `musique.enEcoute` | En écoute : {titre} — {artiste} | Now playing: {titre} — {artiste} |

### Noms des jeux (`jeu.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `jeu.track.nom` | Track | Track |
| `jeu.track.titre` | TRACK | TRACK |
| `jeu.jump.nom` | Jump | Jump |
| `jeu.jump.titre` | JUMP | JUMP |
| `jeu.tower.nom` | Tower | Tower |
| `jeu.cibles.nom` | Cibles | Targets |
| `jeu.pilepoil.nom` | Pile poil | Pile poil |
| `jeu.pinball.nom` | Pinball | Pinball |
| `jeu.gravity.nom` | Gravity | Gravity |
| `jeu.vertige.nom` | Vertige | Vertige |
| `jeu.rush.nom` | Rush | Rush |
| `jeu.blocks.nom` | Blocks | Blocks |

### nouveauDepart (`nouveauDepart.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `nouveauDepart.message` | Nouveau départ : tout le monde repart de zéro. Bonne chance ! | Fresh start: everyone begins from zero. Good luck! |
| `nouveauDepart.fermer` | Fermer ce message | Dismiss this message |

### pleinEcran (`pleinEcran.*`, `packages/ui/src/catalogue.ts`, `packages/ui/src/catalogue.iphone.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `pleinEcran.entrer` | Plein écran | Full screen |
| `pleinEcran.quitter` | Quitter le plein écran | Exit full screen |
| `pleinEcran.iphone` | Pour jouer en plein écran : Partager › Sur l'écran d'accueil | To play full screen: Share › Add to Home Screen |
| `pleinEcran.iphone.fermer` | Fermer cette astuce | Dismiss this tip |
| `pleinEcran.aide.titre` | Jouer en plein écran | Play full screen |
| `pleinEcran.aide.avant` | Pour jouer en plein écran : touche | To play full screen: tap |
| `pleinEcran.aide.partager` | Partager | Share |
| `pleinEcran.aide.apres` | puis « Sur l'écran d'accueil ». | then “Add to Home Screen”. |
| `pleinEcran.aide.profil` | Ton profil se retrouve avec ton code de transfert. | You get your profile back with your transfer code. |
| `pleinEcran.aide.copier` | Copier mon code | Copy my code |
| `pleinEcran.aide.copie` | Code copié : colle-le dans l'application. | Code copied: paste it in the app. |
| `pleinEcran.aide.pasDeCopie` | Copie impossible ici : ouvre ton profil pour copier ton code. | Can't copy here: open your profile to copy your code. |
| `pleinEcran.aide.lien` | Voir mon code de transfert | See my transfer code |
| `pleinEcran.aide.fermer` | Fermer | Close |

### Profil (`profil.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `profil.avatar` | Ton profil : {nom} | Your profile: {nom} |
| `profil.aucun` | Pas encore de profil | No profile yet |
| `profil.ouvrir` | Ton profil | Your profile |

### Répliques de Jump (portail et jeu) (`jump.*`, `packages/ui/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `jump.replique.foret` | Le vent souffle. Rarement dans ton sens. | The wind is blowing. Hardly ever your way. |
| `jump.replique.usine` | Les tapis roulants ne t'attendront pas. La scie non plus. | The conveyor belts won't wait for you. Neither will the saw. |
| `jump.replique.glace` | Ça glisse. Les pics, eux, ne bougent pas. | It's slippery. The spikes, sadly, aren't. |
| `jump.replique.nuit` | Les plateformes clignotent. Toi, tu ne verras rien venir. | The platforms blink. You won't see it coming. |
| `jump.replique.neon` | Une plateforme sur deux. Devine laquelle. | Every other platform is there. Guess which. |
| `jump.replique.desert` | Ne traîne pas. Le sable, lui, a tout son temps. | Don't linger. The sand has all the time in the world. |

### retrouver (`retrouver.*`, `packages/ui/src/catalogue.iphone.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `retrouver.titre` | Retrouver mon profil | Get my profile back |
| `retrouver.aide` | Cette application a son propre stockage : elle ne connaît pas encore ton profil. Dans Safari, copie ton code de transfert (Du Jour › Profil › Copier mon code), puis colle-le ici. | This app has its own storage: it doesn't know your profile yet. In Safari, copy your transfer code (Du Jour › Profile › Copy my code), then paste it here. |
| `retrouver.coller` | Coller mon code | Paste my code |
| `retrouver.champ` | Ou colle ton code ici | Or paste your code here |
| `retrouver.verifier` | Vérifier | Check |
| `retrouver.verification` | Vérification… | Checking… |
| `retrouver.vide` | Colle d'abord ton code de transfert. | Paste your transfer code first. |
| `retrouver.illisible` | Ce n'est pas un code de transfert valide : copie-le de nouveau, en entier. | That isn't a valid transfer code: copy it again, in full. |
| `retrouver.deja` | C'est déjà le profil de cet appareil. | That is already this device's profile. |
| `retrouver.presseVide` | Le presse-papiers est vide ou refusé : colle ton code dans le champ. | The clipboard is empty or was refused: paste your code in the field. |
| `retrouver.horsLigne` | Le serveur est injoignable : réessaie dans un instant. | The server can't be reached: try again in a moment. |
| `retrouver.trouve` | one : Profil trouvé : {nom}, {n} jour fini. · other : Profil trouvé : {nom}, {n} jours finis. | one : Profile found: {nom}, {n} day done. · other : Profile found: {nom}, {n} days done. |
| `retrouver.confirmer` | Reprendre ce profil | Use this profile |
| `retrouver.annuler` | Ce n'est pas le mien | That's not mine |
| `retrouver.echec` | Impossible d'enregistrer le profil sur cet appareil. | Couldn't save the profile on this device. |
| `retrouver.passer` | Commencer sans profil | Start without a profile |

### Ta course (barre des classements) (`tacourse.*`, `packages/ui/src/catalogue.tacourse.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tacourse.titre` | Ta course | Your race |
| `tacourse.passerPremier` | {ecart} pour passer 1er | {ecart} to take 1st |
| `tacourse.doubler` | {ecart} pour doubler {nom} | {ecart} to pass {nom} |
| `tacourse.avanceSur` | {ecart} d'avance sur {nom} | {ecart} ahead of {nom} |
| `tacourse.perte` | {nom} te prend {ecart} sur {jeu} | {nom} beats you by {ecart} in {jeu} |
| `tacourse.medaille` | Prochaine médaille : {medaille}, à {ecart} | Next medal: {medaille}, {ecart} away |
| `tacourse.rejouer` | Rejouer {jeu} | Replay {jeu} |
| `tacourse.jouer` | Jouer | Play |
| `tacourse.groupeCompte` | Ton temps compte : tu es {rang} de ton groupe | Your time counts: you are {rang} in your group |
| `tacourse.groupeNonCompte` | Ton temps ne compte pas encore : seuls les 3 meilleurs comptent | Your time doesn't count yet: only the 3 best do |

### Un bug ? Une idée ? (`retours.*`, `packages/ui/src/catalogue.retours.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `retours.titre` | Un bug ? Une idée ? | Found a bug? Got an idea? |
| `retours.intro` | Dis-nous ce qui ne va pas, ou ce que tu aimerais voir. Seul l'éditeur lit ton message. | Tell us what's wrong, or what you'd like to see. Only the publisher reads your message. |
| `retours.type` | C'est plutôt… | It's more like… |
| `retours.type.bug` | Un bug | A bug |
| `retours.type.suggestion` | Une idée | An idea |
| `retours.type.autre` | Autre chose | Something else |
| `retours.message` | Ton message | Your message |
| `retours.message.aide` | Du texte seul, {max} caractères au plus. | Plain text, {max} characters at most. |
| `retours.compteur` | {n} / {max} | {n} / {max} |
| `retours.contexte.titre` | Ce qui part avec ton message | What goes with your message |
| `retours.contexte.aide` | Rien de caché : voilà tout ce qui est joint. | Nothing hidden: this is everything that is attached. |
| `retours.contexte.page` | Page | Page |
| `retours.contexte.jour` | Jour | Day |
| `retours.contexte.version` | Version du site | Site version |
| `retours.contexte.navigateur` | Navigateur | Browser |
| `retours.contexte.systeme` | Système | System |
| `retours.contexte.ecran` | Écran | Screen |
| `retours.contexte.langue` | Langue | Language |
| `retours.contexte.reference` | Ta référence publique | Your public reference |
| `retours.contexte.sansReference` | aucune (pas de profil) | none (no profile) |
| `retours.contexte.inconnue` | inconnue | unknown |
| `retours.page.portail` | le portail | the portal |
| `retours.page.track` | Track | Track |
| `retours.page.jump` | Jump | Jump |
| `retours.page.tower` | Tower | Tower |
| `retours.sansProfil` | Tu n'as pas de profil : on recevra ton message, mais aucune réponse ne pourra te parvenir. | You don't have a profile: we'll get your message, but no reply can reach you. |
| `retours.envoyer` | Envoyer | Send |
| `retours.envoi` | Envoi… | Sending… |
| `retours.annuler` | Annuler | Cancel |
| `retours.fermer` | Fermer | Close |
| `retours.merci` | Merci, c'est reçu. | Thanks, we got it. |
| `retours.merciReponse` | Si on te répond, ce sera dans « Mes messages », dans ton profil. | If we reply, it will be in “My messages”, in your profile. |
| `retours.merciSansReponse` | Sans profil, on ne pourra pas te répondre. | Without a profile, we won't be able to reply. |
| `retours.voirMessages` | Mes messages | My messages |
| `retours.horsLigne` | Hors ligne : ton message n'est pas parti. Réessaie dans un moment. | Offline: your message didn't go out. Try again in a moment. |
| `retours.vide` | Écris un message d'abord. | Write a message first. |

### version (`version.*`, `packages/ui/src/catalogue.version.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `version.perimee` | Nouvelle version en ligne — recharger | New version online — reload |
| `version.recharger` | Recharger | Reload |
| `version.rechargerAria` | Recharger la page pour passer à la nouvelle version | Reload the page to switch to the new version |

## Portail Du Jour (accueil, profil commun, classement du jour, vitrine et démonstration de la recette)

### amisPage (`amisPage.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `amisPage.titre` | Amis et groupes | Friends & groups |
| `amisPage.description` | Tes amis et ton groupe sur Du Jour : ce qu'ils ont joué aujourd'hui, un pseudo à ajouter, un lien à envoyer. | Your friends and your group on Du Jour: what they played today, a name to add, a link to send. |
| `amisPage.mes.titre` | Mes amis | My friends |
| `amisPage.mes.nombre` | one : {n} ami · other : {n} amis | one : {n} friend · other : {n} friends |
| `amisPage.mes.joue` | one : {nombre}, {n} a joué aujourd'hui · other : {nombre}, {n} ont joué aujourd'hui | one : {nombre}, {n} has played today · other : {nombre}, {n} have played today |
| `amisPage.mes.vide` | Pas encore d'ami : ajoute un pseudo ou envoie ton lien. | No friends yet: add a name or send your link. |
| `amisPage.carte.profil` | Voir le profil | See profile |
| `amisPage.carte.profil.aria` | Voir le profil de {pseudo} | See {pseudo}'s profile |
| `amisPage.carte.rangTemps` | {rang} entre amis, {temps} | {rang} among friends, {temps} |
| `amisPage.carte.faits` | one : {n} jeu sur {total} aujourd'hui · other : {n} jeux sur {total} aujourd'hui | one : {n} game of {total} today · other : {n} games of {total} today |
| `amisPage.groupe.titre` | Mon groupe | My group |
| `amisPage.groupe.chef` | Chef : {pseudo} | Leader: {pseudo} |
| `amisPage.groupe.creer` | Créer un groupe | Create a group |
| `amisPage.groupe.classement` | Classement | Leaderboard |
| `amisPage.groupe.membres` | Les membres de ton groupe | Your group's members |
| `amisPage.membre.toi` | Toi | You |
| `amisPage.membre.chef` | chef | leader |
| `amisPage.membre.parfaite` | parfaite | perfect |
| `amisPage.membre.partiel` | {n} sur {total} | {n} of {total} |
| `amisPage.membre.rien` | pas joué | not played |
| `amisPage.sansProfil` | Pas encore de profil : finis un jeu pour l'ouvrir, tu pourras ensuite ajouter des amis. Un ami t'a invité ? Ouvre son lien. | No profile yet: finish a game to open one, then you can add friends. Did a friend invite you? Open their link. |
| `amisPage.chargement` | Chargement de tes amis… | Loading your friends… |
| `amisPage.invitation.chargement` | Lecture de l'invitation… | Reading the invitation… |

### Aperçu de partage (quand on colle le lien) (`apercu.*`, `apps/portail/src/catalogueApercu.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `apercu.titre` | Du Jour — les jeux du jour | Du Jour — today's games |
| `apercu.description` | Chaque jour, un circuit Track et un niveau Jump, les mêmes pour tout le monde. Joue, compare, partage ta journée. | Every day, one Track circuit and one Jump level, the same for everyone. Play, compare, share your day. |
| `apercu.image` | Le logo DU JOUR et deux cartouches posées sur l'étagère : Track et Jump. | The DU JOUR logo and two cartridges on the shelf: Track and Jump. |
| `apercu.nouveautes.titre` | Nouveautés — Du Jour | What's new — Du Jour |
| `apercu.nouveautes.description` | Ce qui change dans Du Jour, Track et Jump : les nouveautés, mise à jour par mise à jour, en français et en anglais. | What changes in Du Jour, Track and Jump: updates one by one, in French and in English. |
| `apercu.messages.titre` | Mes messages — Du Jour | My messages — Du Jour |
| `apercu.messages.description` | Tes messages à l'éditeur de Du Jour et ses réponses. | Your messages to the Du Jour publisher, and the replies. |
| `apercu.groupe.titre` | Rejoins mon groupe sur Du Jour | Join my group on Du Jour |
| `apercu.groupe.description` | Un circuit Track et un niveau Jump chaque jour, les mêmes pour tout le monde. Rejoins mon groupe : notre classement est la moyenne de nos 3 meilleurs. | One Track circuit and one Jump level every day, the same for everyone. Join my group: our ranking is the average of our 3 best. |
| `apercu.amis.titre` | Rejoins-moi sur Du Jour | Join me on Du Jour |
| `apercu.amis.description` | Un circuit Track et un niveau Jump chaque jour, les mêmes pour tout le monde. Ajoutons-nous en amis pour comparer nos temps. | One Track circuit and one Jump level every day, the same for everyone. Let's add each other as friends to compare our times. |

### Classement (`classement.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `classement.titre` | Classement du jour | Today's leaderboard |
| `classement.description` | Le classement du jour de Du Jour au chrono : le temps cumulé de tous les jeux, ou jeu par jeu, avec la médaille de chaque joueur. | Today's Du Jour leaderboard, against the clock: the combined time across every game, or game by game, with each player's medal. |
| `classement.egalite` | Au chrono. À égalité : le premier arrivé à ce temps. | Against the clock. Tie: whoever got there first. |
| `classement.egaliteHauteur` | À la hauteur. À égalité : plus de vies, puis plus vite. | By height. Tie: more lives, then faster. |
| `classement.egalitePoints` | Aux points. À égalité : le premier arrivé à ce score. | By points. Tie: whoever got there first. |
| `classement.vues.aria` | Vues du classement | Leaderboard views |
| `classement.vues.arcade` | Arcade | Arcade |
| `classement.vues.party` | Party | Party |
| `classement.vue.cumul` | Cumulé | Combined |
| `classement.separation` | Un jeu sur deux | One game out of two |
| `classement.veille` | ‹ Veille | ‹ Previous day |
| `classement.lendemain` | Lendemain › | Next day › |
| `classement.veille.aria` | Voir le classement de la veille | See the previous day's leaderboard |
| `classement.lendemain.aria` | Voir le classement du lendemain | See the next day's leaderboard |
| `classement.classes` | one : {n} joueur classé · other : {n} joueurs classés | one : {n} player ranked · other : {n} players ranked |
| `classement.toi` | Toi | You |
| `classement.pasFini` | pas fini | not finished |
| `classement.vide` | Personne n'a encore fini de jeu ce jour-là. | Nobody has finished a game that day yet. |
| `classement.chargement` | Chargement du classement… | Loading the leaderboard… |
| `classement.ferme` | Jour terminé : ce classement est figé. | Day over: this leaderboard is final. |
| `classement.invite` | Finis un jeu pour entrer au classement. | Finish a game to enter the leaderboard. |
| `classement.amis.indispo` | Le classement de tes amis ne répond pas : voici tous les joueurs. | Your friends' leaderboard isn't answering: here is everyone. |
| `classement.mode.aria` | Qui est classé | Who is ranked |
| `classement.mode.joueurs` | Joueurs | Players |
| `classement.mode.groupes` | Groupes | Groups |
| `classement.groupes.toi` | Ton groupe | Your group |
| `classement.groupes.detail` | one : {n} classé · les 3 meilleurs comptent · other : {n} classés · les 3 meilleurs comptent | one : {n} ranked · the 3 best count · other : {n} ranked · the 3 best count |
| `classement.groupes.encore` | one : {n} classé · encore {reste} pour entrer · other : {n} classés · encore {reste} pour entrer | one : {n} ranked · {reste} more to get in · other : {n} ranked · {reste} more to get in |
| `classement.groupes.pasClasse` | pas classé | not ranked |
| `classement.groupes.regle` | Au chrono : la moyenne des 3 meilleurs de chaque groupe ({min} classés au moins). | Against the clock: the average of each group's 3 best ({min} ranked at least). |
| `classement.groupes.compte` | one : {n} groupe classé · other : {n} groupes classés | one : {n} group ranked · other : {n} groups ranked |
| `classement.groupes.vide` | Aucun groupe classé ce jour-là. | No group ranked that day. |
| `classement.fronton` | Classements | Leaderboards |
| `classement.compte.legende` | Il reste pour faire mieux | Time left to do better |
| `classement.groupes.titre` | Groupes | Groups |
| `classement.groupes.tous` | Tous les groupes › | All groups › |
| `classement.colonne.joueur` | Joueur | Player |
| `classement.colonne.temps` | Temps | Time |
| `classement.colonne.resultat` | Résultat | Result |

### Démonstration (recette seulement) (`demo.*`, `apps/portail/src/catalogueDemo.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `demo.titre` | Joueur de démonstration | Demo player |
| `demo.texte` | Ce lien installe sur cet appareil le joueur « {nom} » de la recette, pour voir le portail plein. Il remplacera le profil de cet appareil ({actuel}), dans tous les jeux. | This link installs the test server's player "{nom}" on this device, to see the portal full. It will replace this device's profile ({actuel}), in every game. |
| `demo.installer` | Installer le joueur de démonstration | Install the demo player |
| `demo.annuler` | Garder mon profil | Keep my profile |

### groupePage (`groupePage.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `groupePage.titre` | Groupe | Group |
| `groupePage.titreNom` | {nom} · Groupe | {nom} · Group |
| `groupePage.description` | Un groupe de joueurs de Du Jour : ses membres et son classement du jour. | A group of Du Jour players: its members and its leaderboard of the day. |
| `groupePage.chargement` | Chargement du groupe… | Loading the group… |
| `groupePage.inconnu` | Ce groupe n'existe pas (ou plus). | This group doesn't exist (any more). |
| `groupePage.chef` | Chef | Leader |
| `groupePage.membres` | one : {n} membre sur {max} · other : {n} membres sur {max} | one : {n} member of {max} · other : {n} members of {max} |
| `groupePage.membres.titre` | Membres | Members |
| `groupePage.invite` | Tu es invité dans « {nom} » | You're invited to “{nom}” |
| `groupePage.rejoindre` | Rejoindre le groupe | Join the group |
| `groupePage.rejoindre.aide` | Tu comptes dans son classement dès ton arrivée. Tu ne peux être que dans un seul groupe. | You count in its ranking as soon as you join. You can only be in one group. |
| `groupePage.rejoint` | Tu fais partie du groupe. Tu comptes dans son classement dès aujourd'hui. | You're in the group. You count in its ranking from today. |
| `groupePage.plein` | Ce groupe est complet. | This group is full. |
| `groupePage.dejaMembre` | Tu fais déjà partie d'un groupe : quitte-le d'abord (Profil › Mon groupe). | You're already in a group: leave it first (Profile › My group). |
| `groupePage.sansProfil` | Finis un jeu pour ouvrir ton profil, puis rouvre ce lien. | Finish a game to open your profile, then open this link again. |
| `groupePage.invitationMorte` | Ce lien d'invitation n'est plus valable : demande-en un nouveau au chef du groupe. | This invitation link is no longer valid: ask the group's leader for a new one. |
| `groupePage.classement` | Classement du jour · {date} | Leaderboard of the day · {date} |
| `groupePage.aucunRang` | Pas de classement des groupes pour ce jour. | No group ranking for this day. |
| `groupePage.regle` | Le score d'un groupe est la moyenne de ses {min} meilleurs. Il faut {min} classés au moins. | A group's score is the average of its {min} best. At least {min} must be ranked. |
| `groupePage.rang` | {rang} sur {sur} | {rang} of {sur} |
| `groupePage.moins` | Moins de {min} classés | Fewer than {min} ranked |
| `groupePage.partager` | Partager le lien d'invitation | Share the invitation link |
| `groupePage.gerer` | Gérer mon groupe | Manage my group |
| `groupePage.lienCopie` | Lien d'invitation copié. | Invitation link copied. |
| `groupePage.lienCopie.echec` | Copie impossible ici : ouvre Profil › Mon groupe. | Can't copy here: open Profile › My group. |

### groupeProfil (`groupeProfil.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `groupeProfil.confirmer` | Confirmer : {action} | Confirm: {action} |
| `groupeProfil.nom` | Nom du groupe | Group name |
| `groupeProfil.description` | Description (140 caractères) | Description (140 characters) |
| `groupeProfil.creer` | Créer le groupe | Create the group |
| `groupeProfil.cree` | Groupe créé. Montre le lien d'invitation à tes amis. | Group created. Show the invitation link to your friends. |
| `groupeProfil.aucun` | Tu n'es dans aucun groupe. | You're not in any group. |
| `groupeProfil.regles` | Un nom de 3 à 24 caractères, unique ; jusqu'à {max} membres ; tu en es le chef. | A unique name of 3 to 24 characters; up to {max} members; you're its leader. |
| `groupeProfil.lien.titre` | Lien d'invitation | Invitation link |
| `groupeProfil.lien.aide` | Tout membre peut le partager. Le chef peut le renouveler : l'ancien lien cesse alors de marcher. | Any member can share it. The leader can renew it: the old link then stops working. |
| `groupeProfil.lien` | Lien d'invitation du groupe | The group's invitation link |
| `groupeProfil.copier` | Copier le lien | Copy the link |
| `groupeProfil.lienCopie` | Lien copié. | Link copied. |
| `groupeProfil.lienAMain` | Copie impossible ici : sélectionne le lien à la main. | Can't copy here: select the link by hand. |
| `groupeProfil.renouveler` | Nouveau lien | New link |
| `groupeProfil.renouvele` | Nouveau lien : l'ancien ne marche plus. | New link: the old one no longer works. |
| `groupeProfil.arrivee` | Tu comptes dans le classement du groupe depuis le {date}. | You've counted in the group's ranking since {date}. |
| `groupeProfil.passerChef` | Passer le chef | Make leader |
| `groupeProfil.chefPasse` | {pseudo} est le nouveau chef. | {pseudo} is the new leader. |
| `groupeProfil.retirer` | Retirer | Remove |
| `groupeProfil.retire` | {pseudo} a été retiré du groupe. | {pseudo} was removed from the group. |
| `groupeProfil.quitter` | Quitter le groupe | Leave the group |
| `groupeProfil.quitte` | Tu as quitté le groupe. | You left the group. |
| `groupeProfil.chef.titre` | Réservé au chef | Leader only |
| `groupeProfil.renommer` | Renommer | Rename |
| `groupeProfil.renommer.attente` | Renommer (une fois par semaine) | Rename (once a week) |
| `groupeProfil.renomme` | Groupe renommé. | Group renamed. |
| `groupeProfil.decrire` | Enregistrer la description | Save the description |
| `groupeProfil.decrit` | Description enregistrée. | Description saved. |
| `groupeProfil.emblemeChoisir` | Choisir un emblème | Choose an emblem |
| `groupeProfil.emblemeFait` | Emblème enregistré. | Emblem saved. |
| `groupeProfil.emblemeRetirer` | Retirer l'emblème | Remove the emblem |
| `groupeProfil.emblemeRetire` | Emblème retiré. | Emblem removed. |
| `groupeProfil.dissoudre` | Dissoudre le groupe | Dissolve the group |
| `groupeProfil.dissous` | Groupe dissous. | Group dissolved. |

### Mes messages (`messages.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `messages.vide` | Tu n'as encore rien envoyé. « Un bug ? Une idée ? » est en bas de chaque page. | You haven't sent anything yet. “Found a bug? Got an idea?” is at the bottom of every page. |
| `messages.nonLu` | Nouvelle réponse | New reply |
| `messages.toi` | Toi | You |
| `messages.editeur` | L'éditeur | The publisher |
| `messages.statut.nouveau` | Envoyé | Sent |
| `messages.statut.lu` | Lu | Read |
| `messages.statut.en_cours` | En cours | In progress |
| `messages.statut.traite` | Traité | Done |
| `messages.statut.refuse` | Pas retenu | Not retained |
| `messages.repondre.aide` | Ta réponse (texte seul, {max} caractères au plus) | Your reply (plain text, {max} characters at most) |
| `messages.envoyer` | Envoyer la réponse | Send reply |
| `messages.plein` | Ce fil est complet : écris un nouveau message. | This thread is full: write a new message. |
| `messages.fil.retour` | ‹ Mes messages | ‹ My messages |
| `messages.erreur` | Impossible de charger tes messages. Réessaie dans un moment. | Couldn't load your messages. Try again in a moment. |
| `messages.reessayer` | Réessayer | Try again |
| `messages.nombre` | {n} messages | {n} messages |
| `messages.fil.aria` | Ouvrir le message : {extrait} | Open the message: {extrait} |

### messagesPage (`messagesPage.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `messagesPage.titre` | Mes messages | My messages |
| `messagesPage.description` | Tes messages à l'éditeur de Du Jour (bugs, idées) et ses réponses. | Your messages to the Du Jour publisher (bugs, ideas) and the replies. |
| `messagesPage.sansProfil` | Pas encore de profil : finis un jeu pour l'ouvrir, tu pourras ensuite recevoir des réponses. Tu peux quand même écrire avec « Un bug ? Une idée ? ». | No profile yet: finish a game to open one, then you can get replies. You can still write with “Found a bug? Got an idea?”. |
| `messagesPage.chargement` | Chargement de tes messages… | Loading your messages… |

### nouveautes (`nouveautes.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `nouveautes.titre` | Nouveautés | What's new |
| `nouveautes.description` | Les nouveautés de Du Jour, de Track et de Jump : ce qui change, mise à jour par mise à jour. | What's new in Du Jour, Track and Jump: what changes, update by update. |
| `nouveautes.plusAnciennes` | Plus anciennes | Older |
| `nouveautes.plusAnciennes.aria` | Voir les nouveautés plus anciennes | Show older updates |
| `nouveautes.vide` | Rien à lire pour l'instant : les prochaines mises à jour s'afficheront ici. | Nothing to read yet: the next updates will show up here. |
| `nouveautes.chargement` | Chargement des nouveautés… | Loading updates… |
| `nouveautes.erreur` | Les nouveautés ne se chargent pas : réessaie dans un instant. | Updates won't load: try again in a moment. |
| `nouveautes.lignes.aria` | Ce qui change | What changes |

### Partage de la journée (`partage.*`, `apps/portail/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partage.titre` | Du Jour #{numero} | Du Jour #{numero} |
| `partage.titreSansNumero` | Du Jour | Du Jour |

### Portail (`portail.*`, `apps/portail/src/catalogue.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `portail.titre` | Du Jour | Du Jour |
| `portail.description` | Du Jour : un jeu par jour, le même pour tous. Track et Jump. | Du Jour: one game a day, the same for everyone. Track and Jump. |
| `portail.jeux.titre` | Les jeux du jour | Today's games |
| `portail.brouillon` | Brouillon | Draft |
| `portail.arcade.titre` | Arcade | Arcade |
| `portail.favoris.invite` | Touche l'étoile pour garder tes jeux en haut. | Tap the star to keep your games at the top. |
| `portail.favoris.demain` | Ton choix compte pour ta journée à partir de demain. | Your choice counts for your day from tomorrow. |
| `portail.favoris.echec` | Ton choix n'a pas pu être enregistré. Réessaie dans un instant. | Your choice couldn't be saved. Try again in a moment. |
| `portail.nouveau` | Nouveau | New |
| `portail.favoris.ajouter` | Ajouter {jeu} à mes jeux | Add {jeu} to my games |
| `portail.favoris.retirer` | Retirer {jeu} de mes jeux | Remove {jeu} from my games |
| `portail.track.accroche` | Un circuit par jour, le même pour tous. | One track a day, the same for everyone. |
| `portail.jump.accroche` | Un niveau de plateforme par jour, le même pour tous. | One platform level a day, the same for everyone. |
| `portail.tower.accroche` | Une tour par jour, les mêmes pièces pour tous. | One tower a day, the same pieces for everyone. |
| `portail.cibles.accroche` | Trente secondes, vingt cibles, les mêmes pour tous. | Thirty seconds, twenty targets, the same for everyone. |
| `portail.pilepoil.accroche` | À remplacer : l'accroche de Pile poil. | To replace: the tagline of Pile poil. |
| `portail.pinball.accroche` | À remplacer : l'accroche de Pinball. | To replace: the tagline of Pinball. |
| `portail.gravity.accroche` | À remplacer : l'accroche de Gravity. | To replace: the tagline of Gravity. |
| `portail.vertige.accroche` | À remplacer : l'accroche de Vertige. | To replace: the tagline of Vertige. |
| `portail.rush.accroche` | Un chevalier, des gelées, un golem : bats le boss le plus vite possible. | A knight, some slimes, a golem: take the boss down as fast as you can. |
| `portail.blocks.accroche` | À remplacer : l'accroche de Blocks. | To replace: the tagline of Blocks. |
| `portail.jouer` | Jouer | Play |
| `portail.jouer.aria` | Jouer à {jeu} | Play {jeu} |
| `portail.ambiance.nuit` | Passer en ambiance nuit | Switch to night mode |
| `portail.ambiance.claire` | Passer en ambiance claire | Switch to light mode |
| `portail.journee.finie` | Journée terminée. | Day complete. |
| `portail.journee.montrer` | Fais voir tes temps à tes amis. | Show your friends your times. |
| `portail.pied` | Nouveau jour à minuit, heure de Paris. Ton profil est le même dans tous les jeux. | A new day at midnight, Paris time. Your profile is the same in every game. |
| `portail.mentions` | Mentions légales et confidentialité | Legal notice and privacy |
| `portail.retours.lien` | Un bug ? Une idée ? | Found a bug? Got an idea? |
| `portail.discord` | Rejoindre le Discord | Join the Discord |
| `portail.kofi` | Me soutenir sur Ko-fi | Support me on Ko-fi |
| `portail.compte.legende` | Prochains niveaux dans | Next levels in |
| `portail.avancement` | one : {n} fini sur {total} · other : {n} finis sur {total} | one : {n} of {total} done · other : {n} of {total} done |
| `portail.avancement.epingle` | {n} fini sur {total} épinglé | {n} of {total} pinned done |
| `portail.avancement.epingles` | one : {n} fini sur {total} épinglés · other : {n} finis sur {total} épinglés | one : {n} of {total} pinned done · other : {n} of {total} pinned done |
| `portail.numeroTheme` | {numero} · {theme} | {numero} · {theme} |
| `portail.statut.pasJoue` | Pas encore joué | Not played yet |
| `portail.statut.enCours` | En cours | In progress |
| `portail.statut.enCoursMorts` | one : En cours · {n} mort · other : En cours · {n} morts | one : In progress · {n} death · other : In progress · {n} deaths |
| `portail.statut.fini` | Fini | Done |
| `portail.statut.vies` | one : {n} vie · other : {n} vies | one : {n} life · other : {n} lives |
| `portail.statut.rang` | {rang} sur {classes} | {rang} of {classes} |
| `portail.continuer` | Continuer | Continue |
| `portail.continuer.aria` | Continuer {jeu} | Continue {jeu} |
| `portail.rejouer` | Rejouer | Play again |
| `portail.rejouer.aria` | Rejouer à {jeu} | Play again: {jeu} |
| `portail.serie.legende` | Série | Streak |
| `portail.serie.valeur` | one : {n} jour · other : {n} jours | one : {n} day · other : {n} days |
| `portail.serie.parfaites` | one : {n} journée parfaite · other : {n} journées parfaites | one : {n} perfect day · other : {n} perfect days |
| `portail.serie.aProlonger` | Joue aujourd'hui pour la garder | Play today to keep it |
| `portail.serie.parfaiteAujourdhui` | Journée parfaite aujourd'hui | Perfect day today |
| `portail.serie.epinglesFinis` | Tes jeux épinglés sont finis | Your pinned games are done |
| `portail.accueil` | Bienvenue ! Un jeu par jour, le même pour tous : choisis ta première cartouche. | Welcome! One game a day, the same for everyone: pick your first cartridge. |
| `portail.horsLigne` | Serveur injoignable : tes statuts reviendront dès qu'il répondra. | Can't reach the server: your progress will show up once it's back. |
| `portail.delai` | Le serveur ne répond pas : tes statuts reviendront plus tard. | The server isn't answering: your progress will show up later. |
| `portail.journee` | Journée {numero} | Day {numero} |
| `portail.classement.legende` | Classement du jour | Today's leaderboard |
| `portail.classement.cumul` | {temps} cumulés | {temps} combined |
| `portail.classement.manque` | Finis {jeu} pour le cumul | Finish {jeu} for the combined time |
| `portail.classement.inviter` | Finis un jeu pour entrer au classement | Finish a game to enter the leaderboard |
| `portail.classement.entreAmis` | {rang} entre amis | {rang} among friends |
| `portail.partager` | Partager ma journée | Share my day |
| `portail.partage.partage` | Journée partagée. | Day shared. |
| `portail.partage.copie` | Ligne copiée : colle-la où tu veux. | Line copied: paste it wherever you like. |
| `portail.partage.pasDeCopie` | Copie impossible ici : sélectionne la ligne à la main. | Can't copy here: select the line by hand. |
| `portail.nav.aria` | Navigation du portail | Site navigation |
| `portail.nav.aujourdhui` | Aujourd'hui | Today |
| `portail.nav.classements` | Classements | Leaderboards |
| `portail.nav.amis` | Amis et groupes | Friends and groups |
| `portail.nav.profil` | Profil | Profile |
| `portail.nav.amis.court` | Amis | Friends |
| `portail.cloche.nom` | Nouveautés et messages | News and messages |
| `portail.cloche.nonLu` | Nouveautés et messages : quelque chose n'est pas lu | News and messages: something is unread |
| `portail.cloche.titre` | Nouveautés et messages | News and messages |
| `portail.cloche.fermer` | Fermer | Close |
| `portail.cloche.nouveaute` | Dernière nouveauté · {date} | Latest news · {date} |
| `portail.cloche.messages` | Mes messages | My messages |
| `portail.cloche.reponses` | one : {n} réponse à lire · other : {n} réponses à lire | one : {n} reply to read · other : {n} replies to read |
| `portail.cloche.aucuneReponse` | Aucune réponse à lire | No replies to read |
| `portail.cloche.vide` | Rien de nouveau pour l'instant. | Nothing new for now. |
| `portail.semaine.aria` | Ta semaine | Your week |
| `portail.semaine.serie` | one : Série de {n} jour · other : Série de {n} jours | one : {n}-day streak · other : {n}-day streak |
| `portail.semaine.legende` | {serie}, {parfaites} | {serie}, {parfaites} |
| `portail.semaine.nom` | {jour} : {etat} | {jour}: {etat} |
| `portail.semaine.parfaite` | journée parfaite | perfect day |
| `portail.semaine.jouee` | journée jouée | day played |
| `portail.semaine.encours` | aujourd'hui, en cours | today, in progress |
| `portail.semaine.rien` | rien de joué | nothing played |
| `portail.semaine.avenir` | à venir | coming up |
| `portail.arcade.sous` | Un classement par jeu, pour le plaisir. Ces jeux ne comptent pas dans ta journée. | A leaderboard for each game, just for fun. These games don't count towards your day. |
| `portail.journee.titre` | Ta journée | Your day |
| `portail.vue.aria` | Classement à montrer | Leaderboard to show |
| `portail.vue.tous` | Tous | Everyone |
| `portail.vue.amis` | Amis | Friends |
| `portail.vue.groupe` | Mon groupe | My group |
| `portail.vue.faits` | {n} sur {total} | {n} of {total} |
| `portail.vue.toutVoir` | Tout le classement › | Full leaderboard › |
| `portail.vue.groupeRang` | one : {rang} sur {n} groupe · other : {rang} sur {n} groupes | one : {rang} of {n} group · other : {rang} of {n} groups |
| `portail.vue.groupeMoins` | Moins de 3 classés | Fewer than 3 ranked |
| `portail.vue.groupeVoir` | Le classement des groupes › | The groups leaderboard › |
| `portail.vue.moi` | Toi | You |
| `portail.amis.titre` | Tes amis aujourd'hui | Your friends today |
| `portail.amis.parfaite` | Journée parfaite | Perfect day |
| `portail.amis.dernier` | {jeu} {quand} | {jeu} {quand} |
| `portail.amis.alInstant` | à l'instant | just now |
| `portail.amis.minutes` | il y a {n} min | {n} min ago |
| `portail.amis.heures` | il y a {n} h | {n} h ago |
| `portail.amis.fait` | {jeu} : fini | {jeu}: done |
| `portail.amis.pasFait` | {jeu} : pas fini | {jeu}: not done |
| `portail.amis.liste` | Mes amis et mes groupes › | My friends and groups › |
| `portail.amis.ajouter` | Ajouter un ami › | Add a friend › |
| `portail.groupe.titre` | Ton groupe | Your group |
| `portail.groupe.membres` | one : {n} membre · other : {n} membres | one : {n} member · other : {n} members |
| `portail.groupe.ligne` | {membres} · {rang} | {membres} · {rang} |
| `portail.groupe.voir` | Voir le groupe | View the group |
| `portail.groupe.aucun` | Créer ou rejoindre un groupe › | Create or join a group › |
| `portail.theme.cdj.stade` | Stade | Stadium |
| `portail.theme.cdj.rallye` | Rallye | Rally |
| `portail.theme.cdj.banquise` | Banquise | Ice floe |
| `portail.theme.cdj.nuit` | Nuit | Night |
| `portail.theme.cdj.campagne` | Campagne | Countryside |
| `portail.theme.cdj.canyon` | Canyon | Canyon |
| `portail.theme.cdj.col` | Col alpin | Mountain pass |
| `portail.theme.cdj.ville` | Ville | City |
| `portail.theme.cdj.volcan` | Volcan | Volcano |
| `portail.theme.cdj.lagon` | Lagon | Lagoon |
| `portail.theme.jump.foret` | Forêt | Forest |
| `portail.theme.jump.usine` | Usine | Factory |
| `portail.theme.jump.glace` | Glace | Ice |
| `portail.theme.jump.nuit` | Nuit | Night |
| `portail.theme.jump.neon` | Néon | Neon |
| `portail.theme.jump.desert` | Désert | Desert |
| `portail.theme.tower.port` | Port | Harbour |
| `portail.theme.tower.chantier` | Chantier | Building site |
| `portail.theme.tower.canyon` | Canyon | Canyon |
| `portail.theme.tower.banquise` | Banquise | Ice floe |
| `portail.theme.tower.jungle` | Jungle | Jungle |
| `portail.theme.tower.nuit` | Nuit | Night |
| `portail.theme.cibles.sable` | Sable | Sand |
| `portail.theme.cibles.ardoise` | Ardoise | Slate |
| `portail.theme.blocks.port` | Port | Harbour |
| `portail.theme.blocks.chantier` | Chantier | Building site |
| `portail.theme.blocks.canyon` | Canyon | Canyon |
| `portail.theme.blocks.banquise` | Banquise | Ice floe |
| `portail.theme.blocks.jungle` | Jungle | Jungle |
| `portail.theme.blocks.nuit` | Nuit | Night |
| `portail.theme.rush.prairie` | Prairie | Meadow |
| `portail.theme.rush.carriere` | Carrière | Quarry |
| `portail.theme.rush.sousbois` | Sous-bois | Woods |
| `portail.theme.vertige.clair` | Clair (à remplacer) | Light (to replace) |
| `portail.theme.vertige.sombre` | Sombre (à remplacer) | Dark (to replace) |
| `portail.theme.gravity.foret` | Forêt | Forest |
| `portail.theme.gravity.usine` | Usine | Factory |
| `portail.theme.gravity.glace` | Glace | Ice |
| `portail.theme.gravity.nuit` | Nuit | Night |
| `portail.theme.gravity.neon` | Néon | Neon |
| `portail.theme.pinball.foire` | Fête foraine | Funfair |
| `portail.theme.pinball.ocean` | Océan | Ocean |
| `portail.theme.pinball.espace` | Espace | Space |
| `portail.theme.pinball.volcan` | Volcan | Volcano |

### Profil (`profil.*`, `apps/portail/src/cataloguePages.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `profil.titre` | Ton profil | Your profile |
| `profil.retour.aria` | Retour à {jeu} | Back to {jeu} |
| `profil.description` | Ton profil Du Jour : ta photo, ton pseudo, ta série, tes médailles et les statistiques de chaque jeu. | Your Du Jour profile: your picture, name, streak, medals and stats for each game. |
| `profil.sansProfil` | Pas encore de profil sur le serveur : finis un jeu pour l'ouvrir. Tu as un code ? Charge-le ci-dessous. | No profile on the server yet: finish a game to open one. Got a code? Load it below. |
| `profil.inconnu` | Ce profil n'a encore aucun résultat : finis un jeu pour l'ouvrir. | This profile has no results yet: finish a game to open it. |
| `profil.pseudo.lien` | Changer de pseudo | Change name |
| `profil.pseudo.champ` | Nouveau pseudo | New name |
| `profil.pseudo.changer` | Changer | Change |
| `profil.pseudo.change` | Pseudo changé : {nom}. | Name changed: {nom}. |
| `profil.pseudo.libres` | Pseudos libres : | Free names: |
| `profil.pseudo.regle` | 1 à 20 lettres ou chiffres (espaces, points, tirets permis). | 1 to 20 letters or digits (spaces, dots and dashes allowed). |
| `profil.code.titre` | Code de transfert | Transfer code |
| `profil.code.aide` | Garde-le comme un mot de passe : il ouvre ton profil sur un autre appareil, dans tous les jeux. | Keep it like a password: it opens your profile on another device, in every game. |
| `profil.code.copier` | Copier mon code | Copy my code |
| `profil.code.copie` | Code copié. | Code copied. |
| `profil.code.pasDeCopie` | Copie impossible ici : sélectionne le code à la main. | Can't copy here: select the code by hand. |
| `profil.code.charger` | Charger un code | Load a code |
| `profil.code.champ` | Code reçu (CDJ2.…) | Code you received (CDJ2.…) |
| `profil.code.verifier` | Vérifier | Check |
| `profil.code.apercu` | one : Profil de {nom} : {n} jour fini. Il remplacera celui de cet appareil, dans tous les jeux. · other : Profil de {nom} : {n} jours finis. Il remplacera celui de cet appareil, dans tous les jeux. | one : {nom}'s profile: {n} day done. It will replace this device's profile, in every game. · other : {nom}'s profile: {n} days done. It will replace this device's profile, in every game. |
| `profil.code.confirmer` | Charger ce profil | Load this profile |
| `profil.code.annuler` | Annuler | Cancel |
| `profil.code.charge` | Profil chargé : {nom}. | Profile loaded: {nom}. |
| `profil.code.deja` | C'est déjà le profil de cet appareil. | That's already this device's profile. |
| `profil.code.illisible` | Ce code est illisible : copie-le en entier, sans rien ajouter. | This code can't be read: copy all of it, without adding anything. |
| `profil.serie.titre` | Tous les jeux | All games |
| `profil.meilleureSerie.legende` | Meilleure série | Best streak |
| `profil.parfaites.legende` | Journées parfaites | Perfect days |
| `profil.jeux.titre` | Par jeu | By game |
| `profil.jeux.nombre` | one : {n} jeu · other : {n} jeux | one : {n} game · other : {n} games |
| `profil.jeux.jour` | Jeux du jour | Today's games |
| `profil.jeux.arcade` | Arcade | Arcade |
| `profil.jours` | one : {n} jour fini · other : {n} jours finis | one : {n} day done · other : {n} days done |
| `profil.meilleurRang` | Meilleure place : {rang} sur {classes}, {date} | Best place: {rang} of {classes}, {date} |
| `profil.pasClasse` | Pas encore classé | Not ranked yet |
| `profil.medailles` | Médailles | Medals |
| `profil.langue.titre` | Langue | Language |
| `profil.chargement` | Chargement du profil… | Loading your profile… |
| `profil.avatar.aide` | Choisis une image et recadre-la en carré : elle est réduite à 256 × 256 sur ton appareil, sans les informations de ta photo (lieu, appareil). | Pick an image and crop it to a square: it is shrunk to 256 × 256 on your device, without your photo's information (place, device). |
| `profil.avatar.choisir` | Choisir une image | Pick an image |
| `profil.avatar.apercu` | Aperçu du recadrage | Crop preview |
| `profil.avatar.zoom` | Zoom | Zoom |
| `profil.avatar.utiliser` | Utiliser cette image | Use this image |
| `profil.avatar.annuler` | Annuler | Cancel |
| `profil.avatar.illisible` | Cette image n'a pas pu être lue. | This image couldn't be read. |
| `profil.avatar.lourde` | Cette image est trop lourde, même réduite. | This image is too heavy, even shrunk. |
| `profil.avatar.retirer` | Retirer mon image | Remove my image |
| `profil.avatar.fait` | Ton image est enregistrée. | Your image is saved. |
| `profil.avatar.retiree` | Ton image est retirée : tes initiales reviennent. | Your image is removed: your initials are back. |
| `profil.avatar.limite` | Un changement d'image par jour : reviens demain. | One image change a day: come back tomorrow. |
| `profil.avatar.interdit` | L'envoi d'images est interdit sur ce profil. | Sending images is forbidden on this profile. |
| `profil.avatar.refus` | Cette image est refusée (WebP ou JPEG, carrée, 40 Ko au plus, sans métadonnées). | This image is refused (WebP or JPEG, square, 40 KB at most, no metadata). |
| `profil.avatar.regles` | Pas d'image qui blesse ou qui choque : on les retire sans délai. Voir les mentions légales. | No image that hurts or shocks: we remove them without delay. See the legal notice. |
| `profil.messages.titre` | Mes messages | My messages |
| `profil.messages.aide` | Les réponses de l'éditeur à tes bugs et à tes idées. | The publisher's replies to your bugs and ideas. |
| `profil.messages.lien` | Lire mes messages | Read my messages |
| `profil.messages.nonLu` | {n} réponse à lire | {n} reply to read |
| `profil.groupe.titre` | Mon groupe | My group |
| `profil.groupe.aide` | Crée un groupe ou rejoins-en un par lien d'invitation : tout le groupe a son classement, la moyenne de ses 3 meilleurs du jour. | Create a group or join one with an invitation link: each group has its own leaderboard, the average of its 3 best of the day. |

### Vitrine des composants (recette seulement) (`vitrine.*`, `apps/portail/src/catalogueVitrine.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `vitrine.titre` | Vitrine du socle — Du Jour | Component showcase — Du Jour |
| `vitrine.intro` | Chaque composant de @cdj/ui dans tous ses états, en français et en anglais, sur fond crème et sur asphalte. Page de recette : elle n'existe pas en production. | Every @cdj/ui component in every state, in French and English, on cream and on asphalt. A staging page: it doesn't exist in production. |
| `vitrine.section.marque` | Logo et barres | Logo and bars |
| `vitrine.section.boutons` | Boutons | Buttons |
| `vitrine.section.pleinEcran` | Plein écran et astuce de l'iPhone | Full screen and iPhone tip |
| `vitrine.pleinEcran.aide` | Ouvrir l'aide du plein écran | Open the full screen help |
| `vitrine.pleinEcran.retrouver` | Ouvrir « Retrouver mon profil » | Open “Get my profile back” |
| `vitrine.fantome` | Fantôme suivant | Next ghost |
| `vitrine.section.bandeau` | Message en direct | Live message |
| `vitrine.bandeau.information` | Maintenance ce soir à 22 h : le classement sera figé dix minutes. | Maintenance tonight at 10 pm: the leaderboard will freeze for ten minutes. |
| `vitrine.bandeau.important` | Le serveur redémarre dans quelques instants. | The server restarts in a few moments. |
| `vitrine.section.cartouches` | Cartouches | Cartridges |
| `vitrine.section.cadre` | Écran posé sur la scène d'un jeu | Screen on a game's scene |
| `vitrine.cadre.intro` | creerCadre : voile à rayures sur la scène, barre des jeux en plaque crème, l'étiquette du jeu, puis le pied (Track, puis Jump). | creerCadre: striped veil over the scene, game bar on a cream plate, the game's label, then the footer (Track, then Jump). |
| `vitrine.cadre.titre` | Arrivée | Finish |
| `vitrine.section.tuiles` | Tuile et afficheur | Tile and display |
| `vitrine.section.medailles` | Médailles | Medals |
| `vitrine.section.icones` | Icônes | Icons |
| `vitrine.section.couleurs` | Couleurs | Colours |
| `vitrine.section.contrastes` | Contrastes | Contrast |
| `vitrine.fond.creme` | Sur crème | On cream |
| `vitrine.fond.asphalte` | Sur asphalte | On asphalt |
| `vitrine.etat.normal` | normal | normal |
| `vitrine.etat.survol` | survol | hover |
| `vitrine.etat.appui` | appui | pressed |
| `vitrine.etat.focus` | focus | focus |
| `vitrine.etat.desactive` | désactivé | disabled |
| `vitrine.bouton.marque` | Jouer | Play |
| `vitrine.bouton.secondaire` | Rejouer | Replay |
| `vitrine.bouton.track` | Courir | Race |
| `vitrine.bouton.jump` | Jouer | Play |
| `vitrine.etiquette.track` | Circuit du jour · Canyon | Today's track · Canyon |
| `vitrine.etiquette.jump` | En cours · 37 morts | In progress · 37 deaths |
| `vitrine.tuile.legende` | Série | Streak |
| `vitrine.tuile.valeur` | one : {n} jour · other : {n} jours | one : {n} day · other : {n} days |
| `vitrine.tuile.sous` | one : {n} journée parfaite · other : {n} journées parfaites | one : {n} perfect day · other : {n} perfect days |
| `vitrine.afficheur.legende` | Prochains niveaux dans | Next levels in |
| `vitrine.contraste.texte` | Texte | Text |
| `vitrine.contraste.fond` | Fond | Background |
| `vitrine.contraste.rapport` | Rapport | Ratio |
| `vitrine.contraste.seuil` | Seuil | Minimum |
| `vitrine.contraste.ok` | passe | pass |
| `vitrine.contraste.ko` | échoue | fail |
| `vitrine.contraste.exemple` | Aa | Aa |
| `vitrine.section.doux` | Nouvelle interface des jeux | New game interface |
| `vitrine.doux.intro` | La variante douce des jeux. Aucun jeu ne l'utilise encore. Bascule le jeu, l'ambiance et la taille. | The soft variant for games. No game uses it yet. Switch game, mood and size. |
| `vitrine.doux.axe.jeu` | Jeu | Game |
| `vitrine.doux.axe.ambiance` | Ambiance | Mood |
| `vitrine.doux.axe.format` | Taille | Size |
| `vitrine.doux.choix.track` | Track | Track |
| `vitrine.doux.choix.jump` | Jump | Jump |
| `vitrine.doux.choix.claire` | Claire | Light |
| `vitrine.doux.choix.nuit` | Nuit | Night |
| `vitrine.doux.choix.ordinateur` | Ordinateur | Computer |
| `vitrine.doux.choix.tel` | Téléphone couché | Phone, sideways |
| `vitrine.doux.ecran.menu` | Menu | Menu |
| `vitrine.doux.ecran.course` | En course | Racing |
| `vitrine.doux.ecran.arrivee` | Arrivée | Finish |
| `vitrine.doux.ecran.classement` | Classement | Leaderboard |
| `vitrine.doux.ecran.pause` | Écran à cadre (pause) | Framed screen (pause) |
| `vitrine.doux.menu` | Menu du jeu | Game menu |
| `vitrine.doux.jour.track` | Circuit du jour | Daily circuit |
| `vitrine.doux.jour.jump` | Défi du jour | Daily challenge |
| `vitrine.doux.jour.detail` | Pas encore joué aujourd'hui | Not played today |
| `vitrine.doux.campagne` | Campagne | Campaign |
| `vitrine.doux.campagne.detail` | Monde 1, niveau 1 | World 1, level 1 |
| `vitrine.doux.salon` | Salon | Room |
| `vitrine.doux.carnage` | Carnage | Carnage |
| `vitrine.doux.salon.detail` | 3 joueurs en ligne | 3 players online |
| `vitrine.doux.garage` | Garage | Garage |
| `vitrine.doux.look` | Look | Look |
| `vitrine.doux.garage.detail` | 1 sur 10 | 1 of 10 |
| `vitrine.doux.reglages` | Réglages | Settings |
| `vitrine.doux.classement` | Classement | Leaderboard |
| `vitrine.doux.jours` | Jours passés | Past days |
| `vitrine.doux.aide` | Comment jouer | How to play |
| `vitrine.doux.profil` | Profil | Profile |
| `vitrine.doux.pause` | Pause | Pause |
| `vitrine.doux.reprendre` | Reprendre | Resume |
| `vitrine.doux.gauche` | Gauche | Left |
| `vitrine.doux.droite` | Droite | Right |
| `vitrine.doux.frein` | Frein | Brake |
| `vitrine.doux.gaz` | Gaz | Gas |
| `vitrine.doux.saut` | Saut | Jump |
| `vitrine.doux.argent` | Médaille Argent | Silver medal |
| `vitrine.doux.record` | Nouveau record ! | New record! |
| `vitrine.doux.ecart` | Encore {ecart} pour l'Or | {ecart} from Gold |
| `vitrine.doux.echelle` | Les quatre médailles | The four medals |
| `vitrine.doux.obtenue` | obtenue | earned |
| `vitrine.doux.viser` | à viser | next |
| `vitrine.doux.suivant` | Suivant | Next |
| `vitrine.doux.rejouer` | Rejouer | Play again |
| `vitrine.doux.partager` | Partager | Share |
| `vitrine.doux.filtre` | Qui classer | Who to rank |
| `vitrine.doux.tous` | Tous | Everyone |
| `vitrine.doux.amis` | Amis | Friends |
| `vitrine.doux.groupe` | Mon groupe | My group |
| `vitrine.doux.info` | Niveau du {date} | Level of {date} |
| `vitrine.section.classement` | Classements (podium, liste, seuils, « Ta course ») | Leaderboards (podium, list, thresholds, “Your race”) |
| `vitrine.classement.podium` | Le podium : plein, avec une marche libre (deux classés), vide ; sur crème et sur asphalte | The podium: full, with a free step (two ranked), empty; on cream and on asphalt |
| `vitrine.classement.liste` | La liste : écart au premier, places gagnées et perdues, ta ligne, seuils des médailles ; sur crème et sur asphalte | The list: gap to first, places gained and lost, your row, medal thresholds; on cream and on asphalt |
| `vitrine.classement.groupes` | Le podium des groupes : emblème carré, trois photos des membres qui comptent ; plein et avec une marche libre | The groups podium: square emblem, photos of the three members who count; full and with a free step |
| `vitrine.classement.course` | « Ta course » : derrière un joueur, dans une vue par jeu, premier, un groupe ; sur crème et sur asphalte | “Your race”: behind a player, in a game view, first, a group; on cream and on asphalt |
| `vitrine.classement.toi` | Toi | You |
| `vitrine.classement.tonGroupe` | Ton groupe | Your group |
| `vitrine.classement.pasFini` | pas fini | not finished |
| `vitrine.classement.diamant` | Diamant | Diamond |
| `vitrine.classement.or` | Or | Gold |
| `vitrine.classement.argent` | Argent | Silver |
| `vitrine.section.amis` | Les amis | Friends |
| `vitrine.amis.selecteur` | Sélecteur Tous / Amis (portail, Track, Jump, Tower) | All / Friends selector (portal, Track, Jump, Tower) |
| `vitrine.amis.feuille` | Feuille d'un joueur | Player sheet |
| `vitrine.amis.feuille.chargement` | Chargement | Loading |
| `vitrine.amis.feuille.fiche` | Joueur à ajouter | Player to add |
| `vitrine.amis.feuille.ami` | Un ami | A friend |
| `vitrine.amis.feuille.erreur` | Erreur | Error |
| `vitrine.amis.liste` | Ligne et liste d'amis | Friend row and list |
| `vitrine.amis.ajout` | Ajout par pseudo et lien d'invitation | Add by name and invitation link |
| `vitrine.amis.carte` | Carte d'invitation (avec et sans profil) | Invitation card (with and without a profile) |
| `vitrine.amis.vide` | Classement « Amis » sans ami | “Friends” leaderboard with no friend |
| `vitrine.section.blocs` | Blocs | Blocks |
| `vitrine.blocs.intro` | Une pièce de chaque forme, par thème du jour, avec les états des yeux : dessinée en Canvas 2D (pour un jeu en grille) à gauche, et par le dessinateur de Tower (Three.js) à droite. Les deux lisent la même description ; l'écart mesuré est la part de pixels qui diffèrent nettement (le crénelage des bords en donne un peu). | One piece of every shape, per theme of the day, with the eye states: drawn in Canvas 2D (for a grid game) on the left, and by Tower's drawer (Three.js) on the right. Both read the same description; the measured gap is the share of pixels that clearly differ (edge anti-aliasing accounts for a little). |
| `vitrine.blocs.canvas` | Canvas 2D | Canvas 2D |
| `vitrine.blocs.tower` | Tower (Three.js) | Tower (Three.js) |
| `vitrine.blocs.ecart` | écart | gap |
| `vitrine.blocs.sansWebgl` | WebGL indisponible : seul le Canvas 2D est montré | WebGL unavailable: only Canvas 2D is shown |
| `vitrine.blocs.theme.port` | Port | Harbour |
| `vitrine.blocs.theme.chantier` | Chantier | Building site |
| `vitrine.blocs.theme.canyon` | Canyon | Canyon |
| `vitrine.blocs.theme.banquise` | Banquise | Ice floe |
| `vitrine.blocs.theme.jungle` | Jungle | Jungle |
| `vitrine.blocs.theme.nuit` | Nuit | Night |
| `vitrine.blocs.etat.calme` | calme | calm |
| `vitrine.blocs.etat.inquiet` | inquiet | worried |
| `vitrine.blocs.etat.panique` | paniqué | panicking |
| `vitrine.blocs.etat.affole` | affolé | frantic |
| `vitrine.blocs.etat.chute` | chute | falling |
| `vitrine.blocs.etat.figee` | figée | frozen |
| `vitrine.blocs.etat.soulage` | soulagée | relieved |
| `vitrine.blocs.etat.glissante` | glissante | slippery |
| `vitrine.blocs.etat.plisse` | coup de vent | windblown |
| `vitrine.blocs.etat.clin` | clin d'œil | blink |
| `vitrine.blocs.etat.regardGauche` | regard à gauche | looking left |
| `vitrine.blocs.etat.regardDroite` | regard à droite | looking right |
| `vitrine.section.plateformes` | Plateformes | Platformers |
| `vitrine.plateformes.intro` | La direction artistique d'un jeu de plateformes, reprise par tout jeu qui lit le module commun des plateformes : les cinq thèmes sur une petite grille (sol, bloc surélevé, tapis roulants, glace), dessinés par le dessinateur Three.js commun, celui que Jump appelle en jeu. Le décor posé dépend du niveau d'un jeu : il n'est pas montré ici. | The art direction of a platform game, reused by any game that reads the shared platformers module: the five themes on a small grid (floor, raised block, conveyor belts, ice), drawn by the shared Three.js drawer, the one Jump calls in play. The placed decor depends on a game's level: it is not shown here. |
| `vitrine.plateformes.sansWebgl` | WebGL indisponible : seuls les blocs à mécanique sont montrés | WebGL unavailable: only the mechanic blocks are shown |
| `vitrine.plateformes.theme.foret` | Forêt | Forest |
| `vitrine.plateformes.theme.usine` | Usine | Factory |
| `vitrine.plateformes.theme.glace` | Glace | Ice |
| `vitrine.plateformes.theme.nuit` | Nuit | Night |
| `vitrine.plateformes.theme.neon` | Néon | Neon |
| `vitrine.plateformes.poses` | Le personnage | The character |
| `vitrine.plateformes.pose.arret` | à l'arrêt | standing |
| `vitrine.plateformes.pose.course` | en course | running |
| `vitrine.plateformes.pose.montee` | en montée | rising |
| `vitrine.plateformes.pose.chute` | en chute | falling |
| `vitrine.plateformes.pose.mur` | contre un mur | on a wall |
| `vitrine.plateformes.blocs` | Blocs à mécanique (couleurs réservées) | Mechanic blocks (reserved colours) |
| `vitrine.plateformes.bloc.clignotant` | clignotant (plein) | blinking (solid) |
| `vitrine.plateformes.bloc.absent` | clignotant (absent) | blinking (absent) |
| `vitrine.plateformes.bloc.alterneA` | alterné A (barre) | alternating A (bar) |
| `vitrine.plateformes.bloc.alterneB` | alterné B (losange) | alternating B (diamond) |
| `vitrine.plateformes.bloc.vent` | zone de vent | wind zone |

## Track

### Accueil (`accueil.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.aria` | Accueil de Track | Track home |
| `accueil.circuitDuJour` | Circuit du Jour | Track of the Day |
| `accueil.sousTitre` | Circuit du jour · {theme} | Today's track · {theme} |
| `accueil.mecanique` | Aujourd'hui : {mecanique} | Today: {mecanique} |
| `accueil.apercu.aria` | Tracé du circuit {theme} | Layout of the {theme} track |
| `accueil.meilleur` | Meilleur temps | Best time |
| `accueil.pasCourse` | Tu n'as pas encore couru aujourd'hui. | You haven't raced yet today. |
| `accueil.rang.sur` | sur {total} | of {total} |
| `accueil.medailles` | Médailles du circuit | Track medals |
| `accueil.fantome` | Fantôme à battre | Ghost to beat |
| `accueil.fantome.aria` | Fantôme à battre : {nom}, {temps} | Ghost to beat: {nom}, {temps} |
| `accueil.courir` | Courir | Race |
| `accueil.recourir` | Recourir | Race again |
| `accueil.tactile` | Pour conduire, mets ton téléphone en paysage. | To drive, turn your phone sideways. |
| `accueil.prochain` | Prochain circuit dans {temps} (minuit, heure de Paris) | Next track in {temps} (midnight, Paris time) |
| `accueil.liens` | Autres pages | Other pages |
| `accueil.archives` | Archives | Archives |
| `accueil.campagne` | Campagne | Campaign |
| `accueil.reglages` | Réglages | Settings |
| `accueil.aide` | Comment jouer | How to play |
| `accueil.profil` | Mon profil Du Jour | My Du Jour profile |
| `accueil.salon.titre` | Salon | Room |
| `accueil.salon.aria` | Salon | Room |
| `accueil.salon.lead` | Un nouveau circuit toutes les 10 minutes, avec les fantômes des autres joueurs et un classement de session. | A new track every 10 minutes, with other players' ghosts and a session leaderboard. |
| `accueil.salon.rejoindre` | Rejoindre le Salon | Join the Room |
| `accueil.salon.recherche` | Recherche du Salon… | Looking for the Room… |
| `accueil.salon.etat` | one : En cours : {theme} · prochain circuit dans {temps} · {n} joueur présent · other : En cours : {theme} · prochain circuit dans {temps} · {n} joueurs présents | one : Running: {theme} · next track in {temps} · {n} player here · other : Running: {theme} · next track in {temps} · {n} players here |
| `accueil.salon.sansServeur` | Le Salon a besoin du serveur : il n'est pas relié à celui-ci. | The Room needs the server: it isn't connected to one here. |
| `accueil.salon.muet` | Le Salon ne répond pas pour l'instant. Le circuit du jour reste jouable. | The Room isn't answering right now. Today's track is still playable. |

### Aperçu de partage (quand on colle le lien) (`apercu.*`, `apps/web/src/catalogue.apercu.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `apercu.titre` | Track — Du Jour | Track — Du Jour |
| `apercu.description` | Un circuit par jour, le même pour tous. Un tour, un chrono, le fantôme du premier à battre. | One track a day, the same for everyone. One lap, one time, the leader's ghost to beat. |
| `apercu.image` | L'étiquette de Track : asphalte, bandes de livrée orange, TRACK en capitales. | The Track label: asphalt, orange livery stripes, TRACK in capitals. |

### Archives (`archives.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `archives.titre` | Archives | Archives |
| `archives.aria` | Archives | Archives |
| `archives.hasard` | Circuit au hasard | Random track |
| `archives.themeDuJour` | Thème du jour | Today's theme |
| `archives.themes` | Thème du circuit | Track theme |
| `archives.aujourdhui` | aujourd'hui | today |
| `archives.revoir` | Revoir le meilleur tour | Watch the best lap |
| `archives.revoir.titre` | Revoir le tour du premier | Watch the winner's lap |
| `archives.vignette` | Vue aérienne du circuit n° {numero} du {date} | Aerial view of track #{numero} of {date} |
| `archives.vignetteSansNumero` | Vue aérienne du circuit du {date} | Aerial view of the track of {date} |
| `archives.pilotes` | one : {n} pilote · other : {n} pilotes | one : {n} driver · other : {n} drivers |
| `archives.note` | Les jours passés, les circuits au hasard et les thèmes forcés se rejouent sans classement (touches N : au hasard, T : thème suivant). | Past days, random tracks and forced themes are replayed unranked (N key: random, T key: next theme). |

### Arrivée (`arrivee.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `arrivee.titre` | Arrivée | Finish |
| `arrivee.circuit` | Circuit {numero} · {theme} | Track {numero} · {theme} |
| `arrivee.circuitSansNumero` | {theme} | {theme} |
| `arrivee.recordNouveau` | Nouveau record | New record |
| `arrivee.premierTemps` | Premier temps | First time |
| `arrivee.recordActuel` | Record {temps} | Record {temps} |
| `arrivee.medaille` | Médaille {medaille} | {medaille} medal |
| `arrivee.medaille.auteur` | Meilleur que l'auteur ! | Faster than the author! |
| `arrivee.sansMedaille` | Pas de médaille · bronze à {temps} | No medal · bronze at {temps} |
| `arrivee.classement` | Classement du jour | Today's leaderboard |
| `arrivee.sur` | sur {total} | of {total} |
| `arrivee.places` | one : +{n} place · other : +{n} places | one : +{n} place · other : +{n} places |
| `arrivee.reprises` | one : {n} reprise au point de contrôle · other : {n} reprises au point de contrôle | one : {n} respawn at a checkpoint · other : {n} respawns at a checkpoint |
| `arrivee.sansReprise` | Sans reprise | No respawn |
| `arrivee.reglagesModifies` | Réglages modifiés : course non classée ni enregistrée | Modified settings: run neither ranked nor saved |
| `arrivee.voitureEssai` | Voiture d'essai : course non classée ni enregistrée | Trial car: run neither ranked nor saved |
| `arrivee.recourir` | Recourir | Race again |
| `arrivee.revoir` | Revoir le tour | Watch the lap |
| `arrivee.revoir.aria` | Revoir le tour : le meilleur du jour | Watch the lap: today's best |
| `arrivee.accueil` | Accueil de Track | Track home |
| `arrivee.indice` | {recommencer} : rejouer · {pause} : pause | {recommencer}: race again · {pause}: pause |
| `arrivee.legendeSuite` | Il te reste aujourd'hui | Still to play today |
| `arrivee.sansServeur` | Course non classée : ce jeu n'est pas relié à un serveur. Ton record reste sur cet appareil. | Run not ranked: this game isn't linked to a server. Your record stays on this device. |
| `arrivee.horsLigne` | Hors ligne : course non classée. Ton record reste sur cet appareil. | Offline: run not ranked. Your record stays on this device. |
| `arrivee.horsLigneDetail` | Hors ligne : course non classée ({detail}) | Offline: run not ranked ({detail}) |
| `arrivee.jourPasse` | Jour passé : le classement est figé, ce temps n'y entre pas. | Past day: the leaderboard is frozen, this time doesn't count. |
| `arrivee.envoi` | Envoi au classement… | Sending to the leaderboard… |
| `arrivee.envoiLent` | Envoi en cours… | Sending… |
| `arrivee.envoiAttente` | Envoi en attente : ton temps sera pris en compte dès que possible | Waiting to send: your time will be counted as soon as possible |
| `arrivee.chargement` | Chargement du classement… | Loading the leaderboard… |
| `arrivee.tempsServeur` | temps du serveur : {temps} | server time: {temps} |
| `arrivee.changerPseudo` | Changer de pseudo | Change name |
| `arrivee.choisirPseudo` | Choisis ton pseudo pour entrer au classement | Pick a name to enter the leaderboard |
| `arrivee.nouveauPseudo` | Nouveau pseudo | New name |
| `arrivee.pseudo.placeholder` | Ton pseudo | Your name |
| `arrivee.pseudo.invalide` | 1 à 20 caractères : lettres, chiffres, espace . _ ' - | 1 to 20 characters: letters, digits, space . _ ' - |
| `arrivee.pseudo.ok` | OK | OK |
| `arrivee.pseudo.enregistre` | Pseudo : {nom} | Name: {nom} |
| `arrivee.monProfil` | Mon profil Du Jour › | My Du Jour profile › |
| `arrivee.echelle` | Les quatre médailles | The four medals |
| `arrivee.obtenue` | ✓ obtenue | ✓ got it |
| `arrivee.aViser` | à viser | next |
| `arrivee.encore.bronze` | Encore {ecart} pour le Bronze | {ecart} to go for Bronze |
| `arrivee.encore.argent` | Encore {ecart} pour l'Argent | {ecart} to go for Silver |
| `arrivee.encore.or` | Encore {ecart} pour l'Or | {ecart} to go for Gold |
| `arrivee.encore.diamant` | Encore {ecart} pour le Diamant | {ecart} to go for Diamond |

### blocs (`blocs.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `blocs.index.aria` | Blocs plus complexes | More complex blocks |
| `blocs.index.titre` | Blocs plus complexes | More complex blocks |
| `blocs.index.intro` | Chaque bloc se joue seul. Garde, retouche ou écarte : dis-le à l'agent. | Each block plays on its own. Keep, adjust or drop: tell the agent. |
| `blocs.index.famille` | Famille : {famille} | Family: {famille} |
| `blocs.famille.effet` | bloc à effet | effect block |
| `blocs.famille.bombee` | route bombée | crowned road |
| `blocs.famille.releve` | virage très relevé | steep banking |
| `blocs.famille.tube` | tube de glace | ice tube |
| `blocs.famille.mur` | mur roulable | wallride |
| `blocs.famille.boucle` | boucle | loop |

### Cadre des écrans (`cadre.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `cadre.retourTrack` | Retour à l'accueil de Track | Back to Track home |

### campagne (`campagne.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `campagne.meta` | Campagne · {circuit} · {theme} | Campaign · {circuit} · {theme} |
| `campagne.coupe` | Coupe {n} | Cup {n} |
| `campagne.coupe.verrou` | Finis la coupe {n} pour l'ouvrir | Finish cup {n} to open it |
| `campagne.coupe.nom.1` | Grands Gradins | Big Bleachers |
| `campagne.coupe.nom.2` | Premiers Sillons | First Furrows |
| `campagne.coupe.nom.3` | Poussière Folle | Wild Dust |
| `campagne.coupe.nom.4` | Rues Vives | Busy Streets |
| `campagne.coupe.nom.5` | Feu des Mesas | Mesa Fire |
| `campagne.coupe.nom.6` | Plein Gel | Deep Freeze |
| `campagne.coupe.nom.7` | Eaux Turquoise | Turquoise Waters |
| `campagne.coupe.nom.8` | Néons Noirs | Black Neon |
| `campagne.coupe.nom.9` | Cœur de Braise | Heart of Embers |
| `campagne.coupe.nom.10` | Toit du Monde | Roof of the World |
| `campagne.circuit.nom.1_1` | Tribune Sud | South Stand |
| `campagne.circuit.nom.1_2` | Pelouse Folle | Turf Rush |
| `campagne.circuit.nom.1_3` | Chicane Haute | High Chicane |
| `campagne.circuit.nom.1_4` | Tour d'Honneur | Victory Lap |
| `campagne.circuit.nom.1_5` | Grande Finale | Grand Final |
| `campagne.circuit.nom.2_1` | Chemin des Blés | Wheat Lane |
| `campagne.circuit.nom.2_2` | Pré Fleuri | Meadow Run |
| `campagne.circuit.nom.2_3` | Moulin Vieux | Old Mill |
| `campagne.circuit.nom.2_4` | Haie Vive | Hedgerow |
| `campagne.circuit.nom.2_5` | Grand Verger | Orchard Loop |
| `campagne.circuit.nom.3_1` | Gravier Rouge | Red Gravel |
| `campagne.circuit.nom.3_2` | Sous-Bois | Forest Cut |
| `campagne.circuit.nom.3_3` | Pont de Bois | Timber Bridge |
| `campagne.circuit.nom.3_4` | Épingle Sèche | Dry Hairpin |
| `campagne.circuit.nom.3_5` | Étape Reine | Queen Stage |
| `campagne.circuit.nom.4_1` | Place Centrale | Central Square |
| `campagne.circuit.nom.4_2` | Rue des Toits | Rooftop Row |
| `campagne.circuit.nom.4_3` | Grand Boulevard | Grand Avenue |
| `campagne.circuit.nom.4_4` | Passerelle | Skybridge |
| `campagne.circuit.nom.4_5` | Tour de Verre | Glass Tower |
| `campagne.circuit.nom.5_1` | Piste des Cactus | Cactus Trail |
| `campagne.circuit.nom.5_2` | Gorge Étroite | Narrow Gorge |
| `campagne.circuit.nom.5_3` | Soleil Couchant | Sundown |
| `campagne.circuit.nom.5_4` | Arche de Pierre | Stone Arch |
| `campagne.circuit.nom.5_5` | Saut du Faucon | Falcon Leap |
| `campagne.circuit.nom.6_1` | Blanc Total | Whiteout |
| `campagne.circuit.nom.6_2` | Lac Gelé | Frozen Lake |
| `campagne.circuit.nom.6_3` | Crête de Givre | Frost Ridge |
| `campagne.circuit.nom.6_4` | Longue Glissade | Long Slide |
| `campagne.circuit.nom.6_5` | Cap Polaire | Polar Cape |
| `campagne.circuit.nom.7_1` | Plage Blanche | White Beach |
| `campagne.circuit.nom.7_2` | Récif | The Reef |
| `campagne.circuit.nom.7_3` | Jetée Longue | Long Jetty |
| `campagne.circuit.nom.7_4` | Palmier Penché | Leaning Palm |
| `campagne.circuit.nom.7_5` | Grande Marée | High Tide |
| `campagne.circuit.nom.8_1` | Phares Allumés | Headlights On |
| `campagne.circuit.nom.8_2` | Néon Bleu | Blue Neon |
| `campagne.circuit.nom.8_3` | Sillage Lunaire | Moon Trail |
| `campagne.circuit.nom.8_4` | Minuit Pile | Midnight Mark |
| `campagne.circuit.nom.8_5` | Aube Lointaine | Far Dawn |
| `campagne.circuit.nom.9_1` | Coulée Noire | Black Flow |
| `campagne.circuit.nom.9_2` | Pierre Ponce | Pumice Road |
| `campagne.circuit.nom.9_3` | Bouche de Feu | Fire Mouth |
| `campagne.circuit.nom.9_4` | Cendres Vives | Live Ashes |
| `campagne.circuit.nom.9_5` | Grand Cratère | Great Crater |
| `campagne.circuit.nom.10_1` | Premier Lacet | First Switchback |
| `campagne.circuit.nom.10_2` | Neige Haute | High Snow |
| `campagne.circuit.nom.10_3` | Mur de Roche | Rock Wall |
| `campagne.circuit.nom.10_4` | Ciel Ouvert | Open Sky |
| `campagne.circuit.nom.10_5` | Le Sommet | The Summit |
| `campagne.circuit.sansMedaille` | fini, sans médaille | done, no medal |
| `campagne.cibles.aria` | Médaille à viser : {medaille}, {temps} | Next medal: {medaille}, {temps} |
| `campagne.fantome` | Fantôme {medaille} | {medaille} ghost |
| `campagne.depasse` | Dépassé ! | Overtake! |
| `campagne.depasse.detail` | Fantôme {medaille} dépassé | {medaille} ghost passed |
| `campagne.fantomes.oui` | Fantômes : affichés | Ghosts: shown |
| `campagne.fantomes.non` | Fantômes : masqués | Ghosts: hidden |
| `campagne.arrivee.medaille` | Médaille {medaille} | {medaille} medal |
| `campagne.arrivee.diamant` | Médaille Diamant | Diamond medal |
| `campagne.arrivee.aucune` | Pas encore de médaille | No medal yet |
| `campagne.arrivee.record` | Nouveau record ! | New record! |
| `campagne.arrivee.premier` | Circuit fini ! | Track done! |
| `campagne.arrivee.recordActuel` | Ton record : {temps} | Your record: {temps} |
| `campagne.arrivee.ouvert` | Le {nom} est ouvert | {nom} is open |
| `campagne.arrivee.coupeOuverte` | La coupe {n} est ouverte | Cup {n} is open |
| `campagne.arrivee.fin` | Toute la campagne est finie ! | The whole campaign is done! |
| `campagne.arrivee.rejouer` | Rejouer | Retry |
| `campagne.arrivee.coupeSuivante` | Suivant : coupe {n} | Next: Cup {n} |
| `campagne.arrivee.suivant` | Suivant | Next |
| `campagne.arrivee.menu` | Menu | Menu |
| `campagne.place.legende` | Classement du circuit | Circuit leaderboard |
| `campagne.place` | #{rang} / {total} | #{rang} / {total} |
| `campagne.place.envoi` | Envoi du temps… | Sending your time… |
| `campagne.place.local` | Hors ligne : ton temps reste sur cet appareil. | Offline: your time stays on this device. |
| `campagne.place.pseudo` | Choisis un pseudo pour entrer au classement du circuit. | Pick a nickname to join the circuit leaderboard. |
| `campagne.place.pseudo.ok` | Entrer au classement | Join the leaderboard |
| `campagne.place.refuse` | Ce temps n'a pas été classé : {detail} | This time wasn't ranked: {detail} |
| `campagne.classement` | Classement | Leaderboard |
| `campagne.classement.titre` | Classement · {nom} | Leaderboard · {nom} |
| `campagne.classement.aria` | Classement du circuit | Circuit leaderboard |
| `campagne.classement.total` | Joueurs classés : {total} | Players ranked: {total} |
| `campagne.classement.vide` | Personne n'est encore classé sur ce circuit. | Nobody is ranked on this circuit yet. |
| `campagne.classement.toi` | Toi | You |
| `campagne.classement.absent` | pas fini | not finished |
| `campagne.classement.erreur` | Classement indisponible pour le moment. | The leaderboard isn't available right now. |

### Commandes (`commandes.*`, `apps/web/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.gauche` | Tourner à gauche | Steer left |
| `commandes.action.droite` | Tourner à droite | Steer right |
| `commandes.action.accelerer` | Accélérer | Accelerate |
| `commandes.action.freiner` | Freiner | Brake |
| `commandes.action.point` | Dernier point de contrôle | Last checkpoint |
| `commandes.action.recommencer` | Recommencer depuis le départ | Restart from the start |
| `commandes.action.camera` | Changer de caméra | Change camera |
| `commandes.action.pause` | Pause | Pause |
| `commandes.action.classement` | Classement | Leaderboard |
| `commandes.action.fantome` | Changer de fantôme | Change ghost |
| `commandes.action.son` | Couper le son | Mute |
| `commandes.action.passer` | Passer le tutoriel | Skip tutorial |
| `commandes.manette.tourner` | Tourner | Steer |
| `commandes.fixe.stick` | Stick · croix | Stick · D-pad |

### Commandes tactiles (`tactile.*`, `apps/web/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tactile.direction.nom` | Direction | Steering |
| `tactile.direction.aide` | Boutons, glissière, volant ou gyroscope. | Buttons, slider, wheel or gyroscope. |
| `tactile.direction.boutons` | Boutons | Buttons |
| `tactile.direction.glissiere` | Glissière | Slider |
| `tactile.direction.volant` | Volant | Wheel |
| `tactile.direction.gyro` | Gyroscope | Gyroscope |
| `tactile.inverse.nom` | Disposition inversée | Mirrored layout |
| `tactile.inverse.aide` | Pédales à gauche, direction à droite. | Pedals on the left, steering on the right. |
| `tactile.cote.gauche` | à gauche | on the left |
| `tactile.cote.droite` | à droite | on the right |
| `tactile.taille.nom` | Taille des commandes | Controls size |
| `tactile.taille.small` | Petits | Small |
| `tactile.taille.medium` | Moyens | Medium |
| `tactile.taille.large` | Grands | Large |
| `tactile.sensibilite.nom` | Sensibilité | Sensitivity |
| `tactile.sensibilite.aide` | Plus c'est haut, moins il faut de mouvement. | The higher, the less movement it takes. |
| `tactile.zoneMorte.nom` | Zone morte | Dead zone |
| `tactile.accelerateur.nom` | Accélérateur | Throttle |
| `tactile.accelerateur.aide` | Automatique : la voiture accélère seule, tu ne touches que le frein. | Automatic: the car accelerates by itself, you only touch the brake. |
| `tactile.accelerateur.bouton` | Bouton gaz | Gas button |
| `tactile.accelerateur.auto` | Automatique | Automatic |
| `tactile.vibration.nom` | Vibration | Vibration |
| `tactile.vibration.aide` | Au point de contrôle et aux chocs, si ton téléphone sait vibrer. | At checkpoints and on hits, if your phone can vibrate. |
| `tactile.reinit` | Réglages tactiles par défaut | Default touch settings |
| `tactile.indice` | {direction} · {pedales} | {direction} · {pedales} |
| `tactile.indice.fleches` | ← → {cote} pour tourner | ← → {cote} to steer |
| `tactile.indice.pedales` | frein et gaz {cote} | brake and gas {cote} |
| `tactile.indice.auto` | touche {cote} pour freiner | touch {cote} to brake |
| `tactile.frein` | Frein | Brake |
| `tactile.gaz` | Gaz | Gas |
| `tactile.pointDeControle` | Recommencer au dernier point de contrôle | Restart from the last checkpoint |
| `tactile.depart` | Recommencer depuis le départ | Restart from the start |
| `tactile.rotation` | Tourne ton téléphone : on conduit mieux en paysage. | Turn your phone: it drives better in landscape. |
| `tactile.rotation.ok` | Jouer quand même | Play anyway |
| `tactile.indice.glissiere` | Glisse la glissière {cote} pour tourner | Slide the slider {cote} to steer |
| `tactile.indice.volant` | Tourne le volant au doigt, {cote} | Turn the wheel with your finger, {cote} |
| `tactile.angle.nom` | Angle maximal | Maximum angle |
| `tactile.angle.aide` | Le volant s'arrête là : 90° ou 135°. C'est aussi sa sensibilité. | The wheel stops there: 90° or 135°. It is also its sensitivity. |
| `tactile.indice.gyro` | Incline le téléphone pour tourner | Tilt the phone to steer |
| `tactile.indice.gyroPedales` | frein {frein}, gaz {gaz} | brake {frein}, gas {gaz} |
| `tactile.gyro.calage` | Gyroscope : tiens le téléphone droit… | Gyroscope: hold the phone upright… |
| `tactile.gyro.jauge.calage` | Calage | Setting |
| `tactile.gyro.jauge.pret` | Prêt | Ready |
| `tactile.gyro.jauge.reglage` | Jauge d'inclinaison en course | Tilt gauge in a race |
| `tactile.gyro.carte.attente` | Pour tourner en inclinant le téléphone, Track a besoin du capteur de mouvement. | To steer by tilting your phone, Track needs the motion sensor. |
| `tactile.gyro.carte.attentePetit` | Rien n'est enregistré ni envoyé : le capteur ne sert qu'à tourner. | Nothing is stored or sent: the sensor is only used to steer. |
| `tactile.gyro.carte.autoriser` | Autoriser le gyroscope | Allow the gyroscope |
| `tactile.gyro.carte.demande` | En attente de ton autorisation… | Waiting for your permission… |
| `tactile.gyro.carte.ok` | Gyroscope actif. Tiens le téléphone droit pendant le décompte : c'est ta position neutre. | Gyroscope on. Hold the phone upright during the countdown: that is your neutral position. |
| `tactile.gyro.carte.okPetit` | Le neutre est repris à chaque course. Essaie ci-dessous. | The neutral is taken again each race. Try it below. |
| `tactile.gyro.carte.refus` | Gyroscope refusé. Retour au mode {mode}. | Gyroscope refused. Back to {mode} mode. |
| `tactile.gyro.carte.refusPetit` | Pour l'autoriser plus tard : réglages du téléphone, accès au mouvement et à l'orientation du navigateur, puis recharge la page. | To allow it later: phone settings, the browser's motion and orientation access, then reload the page. |
| `tactile.gyro.carte.absent` | Ce téléphone n'a pas de capteur d'inclinaison utilisable. Retour au mode {mode}. | This phone has no usable tilt sensor. Back to {mode} mode. |
| `tactile.gyro.carte.absentPetit` | Aucun mouvement reçu : le gyroscope est désactivé sur cet appareil ou absent. | No motion received: the gyroscope is disabled on this device or missing. |
| `tactile.gyro.essai.nom` | Essai | Test |
| `tactile.gyro.essai.aide` | Incline le téléphone : le curseur doit bouger. | Tilt the phone: the cursor should move. |
| `tactile.gyro.sensibilite.aide` | Inclinaison pour braquer à fond : {deg}° | Tilt for full lock: {deg}° |
| `tactile.gyro.filtre.nom` | Filtrage des tremblements | Tremor filtering |
| `tactile.gyro.filtre.aide` | Léger : aucun retard perceptible. | Light: no perceptible lag. |
| `tactile.gyro.recentrer` | Recentrer le gyroscope | Recentre the gyroscope |
| `tactile.gyro.recentrer.aide` | Aussi dans la pause. Tiens le téléphone droit. | Also in the pause menu. Hold the phone upright. |
| `tactile.gyro.recentrage` | Recentrage… tiens droit | Recentring… hold upright |
| `tactile.gyro.recentre` | Gyroscope recentré | Gyroscope recentred |

### Comment jouer (`aide.*`, `apps/web/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.titre` | Comment jouer | How to play |
| `aide.parti` | C'est parti | Let's go |
| `aide.tutoriel` | Essayer le tutoriel | Try the tutorial |
| `aide.zone.libre` | Libre | Clear |
| `aide.schema.legende` | En haut à gauche : pause, dernier point de contrôle, recommencer. Le centre reste libre. | Top left: pause, last checkpoint, restart. The centre stays clear. |
| `aide.point.tourner.doigts` | Tourne avec ← → en bas à gauche. | Steer with ← → at the bottom left. |
| `aide.point.pedales.doigts` | Gaz et frein en bas à droite. | Gas and brake at the bottom right. |
| `aide.point.but` | Passe les points. Plaques de couleur : lis le panneau, la verte annule. | Hit the checkpoints. Coloured pads: read the sign, green cancels. |
| `aide.point.tourner.clavier` | Tourne avec {gauche} · {droite}. | Steer with {gauche} · {droite}. |
| `aide.point.pedales.clavier` | Accélère avec {accelerer}, freine avec {freiner} (dérapage en virage). | Accelerate with {accelerer}, brake with {freiner} (drift in turns). |
| `aide.zone.frein` | Frein | Brake |
| `aide.zone.gaz` | Gaz | Gas |
| `aide.touche.echap` | Échap | Esc |
| `aide.touche.stickGauche` | Stick gauche | Left stick |
| `aide.touche.croix` | Croix | D-pad |
| `aide.clavier.deplacer` | Accélérer, tourner à gauche, freiner / reculer, tourner à droite | Accelerate, steer left, brake / reverse, steer right |
| `aide.clavier.frein` | Freiner — en tournant, la voiture dérape | Brake — while steering, the car drifts |
| `aide.clavier.pointDeControle` | Retour au dernier point de contrôle (le chrono continue) | Back to the last checkpoint (the clock keeps running) |
| `aide.clavier.depart` | Recommencer depuis le départ | Restart from the start |
| `aide.clavier.camera` | Changer de caméra (proche, loin, capot) | Change camera (near, far, hood) |
| `aide.clavier.pause` | Pause et menu | Pause and menu |
| `aide.clavier.classement` | Montrer ou replier le classement | Show or fold the leaderboard |
| `aide.clavier.fantome` | Changer de fantôme | Change ghost |
| `aide.clavier.son` | Couper ou remettre le son | Mute or unmute |
| `aide.manette.tourner` | Tourner | Steer |
| `aide.manette.accelerer` | Accélérer | Accelerate |
| `aide.manette.freiner` | Freiner / reculer | Brake / reverse |
| `aide.manette.pointDeControle` | Retour au dernier point de contrôle | Back to the last checkpoint |
| `aide.manette.depart` | Recommencer depuis le départ | Restart from the start |
| `aide.manette.pause` | Pause et menu | Pause and menu |
| `aide.manette.camera` | Changer de caméra | Change camera |

### couleur (`couleur.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `couleur.orange` | Orange Track | Track orange |
| `couleur.grenat` | Grenat | Garnet |
| `couleur.fuchsia` | Fuchsia | Fuchsia |
| `couleur.glycine` | Glycine | Wisteria |
| `couleur.petrole` | Pétrole | Petrol |
| `couleur.lagon` | Lagon | Lagoon |
| `couleur.olive` | Olive | Olive |
| `couleur.poudre` | Rose poudré | Powder pink |

### Course (surimpressions) (`course.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `course.menu.aria` | Menu du jeu | Game menu |
| `course.rang.aria` | Classement du jour : {rang}, ouvrir ou fermer | Today's leaderboard: {rang}, open or close |
| `course.rang.salon.aria` | Classement de la session : {rang}, ouvrir ou fermer | Session leaderboard: {rang}, open or close |
| `course.pause.aria` | Pause | Pause |
| `course.fige` | FIGÉ | FROZEN |
| `course.aide.puce` | Comment jouer · {point} : point de contrôle · {recommencer} : recommencer · {camera} : caméra · {fantome} : fantôme · {pause} : pause | How to play · {point}: checkpoint · {recommencer}: restart · {camera}: camera · {fantome}: ghost · {pause}: pause |
| `course.aide.titre` | Comment jouer | How to play |
| `course.meta.jour` | Circuit {numero} · {date} · {theme} | Track {numero} · {date} · {theme} |
| `course.meta.sansNumero` | Circuit du {date} · {theme} | Track of {date} · {theme} |
| `course.notice.essaiVariante` | variante {variante} : essai, non classé | variant {variante}: trial, unranked |
| `course.notice.essaiVarianteTheme` | variante {variante}, thème forcé : essai, non classé | variant {variante}, forced theme: trial, unranked |
| `course.notice.essaiTheme` | thème forcé : essai, non classé | forced theme: trial, unranked |
| `course.notice.horsLigne` | hors ligne, non classé | offline, unranked |
| `course.notice.demo` | mode démo | demo mode |
| `course.notice.dateInvalide` | date invalide : circuit d'aujourd'hui | invalid date: today's track |
| `course.notice.reglages` | Réglages modifiés : course non classée | Modified settings: run not ranked |
| `course.notice.voitureEssai` | Voiture d'essai ({nom}) : course non classée | Trial car ({nom}): run not ranked |
| `course.notice.pasDisponible` | Ce circuit n'est pas encore disponible : voici celui du jour | This track isn't available yet: here is today's |
| `course.notice.essaisReserves` | Thème et variante forcés : réservés aux essais | Forced theme and variant: trials only |
| `course.scenario.pilotage` | Circuit de pilotage | Handling track |
| `course.scenario.surfaces` | Circuit des surfaces | Surfaces track |
| `course.scenario.largeurs` | Circuit des largeurs | Widths track |
| `course.scenario.vitesse` | Circuit de vitesse | Speed track |
| `course.scenario.glace` | Circuit de glace | Ice track |
| `course.scenario.relief` | Circuit du relief | Relief track |
| `course.scenario.cuves` | Circuit des cuves | Bowls track |
| `course.scenario.air` | Circuit de l'air | Air track |
| `course.scenario.basCotes` | Bas-côtés et vibreurs | Shoulders and kerbs |
| `course.scenario.herbe` | Circuit de l'herbe de course | Racing turf circuit |
| `course.scenario.techniques` | Séquences techniques | Technical sequences |
| `course.scenario.plaques` | Plaques spéciales | Special pads |
| `course.scenario.sauts` | Sauts et transitions | Jumps and transitions |
| `course.scenario.blocs` | Blocs plus complexes | More complex blocks |
| `course.scenario.figures` | Les figures | The figures |
| `course.scenario.figure` | Figure : {nom} | Figure: {nom} |
| `course.scenario.murs` | Les murs (essai) | Walls (test) |
| `course.scenario.essai` | Circuit d'essai | Test track |
| `course.objectif.aria` | Objectif de médaille : {medaille}, {temps} | Medal target: {medaille}, {temps} |
| `course.pc` | PC {n}/{total} | CP {n}/{total} |
| `course.pc.aria` | Point de contrôle {n} sur {total}, {ecart} | Checkpoint {n} of {total}, {ecart} |
| `course.pc.sansReference` | Point de contrôle {n} sur {total} | Checkpoint {n} of {total} |
| `course.fantome.vs` | vs {nom} | vs {nom} |
| `course.fantome.vsPuis` | vs {nom} → {suivant} | vs {nom} → {suivant} |
| `course.fantome.tonRecord` | ton record | your record |
| `course.fantome.aucun` | aucun | none |
| `course.fantome.premier` | premier : {nom} | leader: {nom} |
| `course.fantome.devantToi` | devant toi : {nom} | ahead of you: {nom} |
| `course.fantome.suivant` | {nom} (au prochain départ) | {nom} (next start) |
| `course.fantome.annonce` | Fantôme : {nom} | Ghost: {nom} |
| `course.fantome.pasDePremier` | Pas encore de premier | No leader yet |
| `course.depart` | PARTEZ ! | GO! |
| `course.serie` | {n} d'affilée ! | {n} in a row! |
| `course.arrivee` | ARRIVÉE | FINISH |
| `course.portique.depart` | DÉPART | START |
| `course.portique.arrivee` | ARRIVÉE | FINISH |
| `course.portique.direction` | DIRECTION BLOQUÉE | STEERING LOCKED |
| `course.portique.freins` | FREINS COUPÉS | NO BRAKES |
| `course.portique.regulateur` | RÉGULATEUR | CRUISE CONTROL |
| `course.portique.fragile` | FRAGILE | FRAGILE |
| `course.portique.remise` | REMISE À ZÉRO | RESET |
| `course.portique.glissante` | GLISSANTE | SLIPPERY |
| `course.portique.rebond` | REBOND | BOUNCE |
| `course.chute` | Chute ! | Fall! |
| `course.chronoTourne.tactile` | Le chrono tourne : GAZ, en bas à droite | The clock is running: GAS, bottom right |
| `course.chronoTourne.clavier` | Le chrono tourne : {accelerer} pour accélérer | The clock is running: {accelerer} to accelerate |
| `course.camera.proche` | Caméra : proche | Camera: close |
| `course.camera.loin` | Caméra : loin | Camera: far |
| `course.camera.capot` | Caméra : capot | Camera: hood |
| `course.camera.libre` | Caméra libre : glisse pour tourner, molette ou pincement pour zoomer | Free camera: drag to turn, wheel or pinch to zoom |
| `course.effet.moteurCoupe` | Moteur coupé | Engine cut |
| `course.effet.superTurbo` | Super turbo | Super turbo |
| `course.effet.turbo` | Turbo | Turbo |
| `course.effet.direction` | Direction bloquée {s} s | Steering locked {s} s |
| `course.effet.freins` | Freins coupés {s} s | No brakes {s} s |
| `course.effet.regulateur` | Régulateur {s} s | Cruise control {s} s |
| `course.effet.fragile` | Fragile {s} s | Fragile {s} s |
| `course.effet.glissanteJusque` | Glissante jusqu'au point de passage | Slippery until the checkpoint |
| `course.effet.casse` | Cassée ! | Broken! |
| `course.annonce.direction` | Direction bloquée ! | Steering locked! |
| `course.annonce.freins` | Freins coupés ! | No brakes! |
| `course.annonce.regulateur` | Régulateur : la vitesse est tenue | Cruise control: speed held |
| `course.annonce.fragile` | Voiture fragile : pas de choc ! | Fragile car: no knocks! |
| `course.annonce.glissante` | Route glissante : lever le pied ! | Slippery road: ease off! |
| `course.annonce.rebond` | Rebond ! | Bounce! |
| `course.annonce.remise` | Remise à zéro | Reset |
| `course.annonce.casse` | Voiture cassée ! | Car broken! |
| `course.annonce.finEffet` | Effet terminé | Effect over |
| `course.obstacle.touche` | Obstacle ! On repart | Obstacle! Back on your way |
| `course.sol.dirt` | Terre | Dirt |
| `course.sol.ice` | Glace | Ice |
| `course.sol.grass` | Herbe | Grass |
| `course.sol.sand` | Sable | Sand |
| `course.sol.gravel` | Gravier | Gravel |
| `course.sol.snow` | Neige poudreuse | Powder snow |
| `course.sol.turf` | Herbe de course | Racing turf |
| `course.sol.sled` | Glace de piste | Track ice |
| `course.scenario.tutoriel` | Tutoriel | Tutorial |
| `course.scenario.campagne` | Campagne | Campaign |

### cp (`cp.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `cp.aria` | La campagne | The campaign |
| `cp.titre` | Campagne | Campaign |
| `cp.retour` | Retour au menu | Back to the menu |
| `cp.compte` | {n} / {total} circuits | {n} / {total} tracks |
| `cp.coupes.aria` | Les dix coupes | The ten cups |
| `cp.circuits.aria` | Les cinq circuits de la coupe {n} | The five tracks of cup {n} |
| `cp.coupe.finie.aria` | Coupe {n}, {nom} : finie | Cup {n}, {nom}: finished |
| `cp.coupe.encours.aria` | Coupe {n}, {nom} : {faits} circuits sur 5 | Cup {n}, {nom}: {faits} of 5 tracks |
| `cp.circuit.fini` | {nom} : {medaille} | {nom}: {medaille} |
| `cp.circuit.afaire` | {nom} : à faire | {nom}: to do |
| `cp.circuit.verrou` | {nom} : verrouillé | {nom}: locked |
| `cp.jouer` | Jouer | Play |
| `cp.verrouille` | Verrouillé | Locked |
| `cp.visee` | à viser | next |
| `cp.verrou` | Finis le {nom} pour l'ouvrir | Finish {nom} to unlock |
| `cp.record` | Ton record | Your best |
| `cp.place` | Classement | Leaderboard |
| `cp.place.vide` | finis-le pour être classé | finish it to rank |
| `cp.voiture` | Prochaine voiture | Next car |
| `cp.voiture.coupe` | Finis la coupe {n} · {fait}/{nombre} | Finish cup {n} · {fait}/{nombre} |
| `cp.voiture.diamants` | {nombre} Diamants · {fait}/{nombre} | {nombre} Diamonds · {fait}/{nombre} |
| `cp.voiture.fini` | Toutes les voitures sont gagnées | Every car is won |
| `cp.finie.coupe` | Coupe {n} finie ! | Cup {n} finished! |
| `cp.finie.voiture` | {nom} gagnée | {nom} unlocked |
| `cp.finie.suite` | La coupe {n} est ouverte | Cup {n} is open |
| `cp.finie.campagne` | Campagne finie ! | Campaign finished! |
| `cp.finie.cap` | Cap sur les Diamants : {n} / 50 | Heading for the Diamonds: {n} / 50 |

### Erreurs (`erreur.*`, `apps/web/src/catalogue.base.*.ts`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `erreur.local.network` | Serveur injoignable. | Server unreachable. |
| `erreur.local.timeout` | Le serveur ne répond pas. | The server isn't answering. |
| `erreur.local.http_error` | Le serveur a répondu par une erreur. | The server answered with an error. |
| `erreur.local.inconnue` | Quelque chose n'a pas marché. | Something went wrong. |
| `erreur.campaign_ghost_copy` | Cette course est la copie d'un fantôme de médaille. | This run is a copy of a medal ghost. |

### fantomes (`fantomes.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fantomes.compteur` | one : {n} fantôme sur {max} · other : {n} fantômes sur {max} | one : {n} ghost of {max} · other : {n} ghosts of {max} |
| `fantomes.compteur.aria` | one : {n} fantôme choisi sur {max} · other : {n} fantômes choisis sur {max} | one : {n} ghost chosen of {max} · other : {n} ghosts chosen of {max} |
| `fantomes.propose` | proposé | suggested |
| `fantomes.toutDecocher` | Tout décocher | Untick all |
| `fantomes.max` | 5 fantômes au maximum : décoches-en un pour en choisir un autre. | 5 ghosts at most: untick one to pick another. |
| `fantomes.case.aria` | Fantôme de {nom} | {nom}'s ghost |
| `fantomes.choisir` | Choisir mes fantômes ({n}) | Choose my ghosts ({n}) |
| `fantomes.libelle` | ma sélection · {n} | my selection · {n} |
| `fantomes.saute.mine` | Pas encore de record | No record yet |
| `fantomes.saute.selection` | Aucun fantôme choisi | No ghost chosen |
| `fantomes.manque` | Un fantôme n'a pas pu être chargé | A ghost could not be loaded |

### Fantômes (`fantome.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fantome.bouton` | Fantôme : {nom} | Ghost: {nom} |

### figures (`figures.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `figures.index.aria` | Les nouvelles figures | The new figures |
| `figures.index.titre` | Nouvelles figures | New figures |
| `figures.index.intro` | Chaque figure se joue seule, en boucle. Garde, écarte ou retouche : dis-le à l'agent. | Each figure plays on its own, in a loop. Keep, drop or tweak: tell the agent. |
| `figures.index.essayer` | Essayer | Try |
| `figures.index.variante` | Variante 2 | Variant 2 |
| `figures.index.tour` | Rouler le tour des figures | Drive the figures tour |
| `figures.index.themes` | Thèmes : {liste} | Themes: {liste} |
| `figures.index.tous` | Tous les thèmes | All themes |
| `figures.sautSortieVirage.titre` | Saut à l'élan | Momentum jump |
| `figures.sautSortieVirage.quoi` | Pas de plaque : la vitesse gardée dans le virage d'avant fait passer le vide. | No boost pad: the speed you kept through the corner clears the gap. |
| `figures.tremplinReleve.titre` | Tremplin en sortie de relevé | Ramp out of a banked turn |
| `figures.tremplinReleve.quoi` | On décolle en train de tourner : se redresser avant la rampe, ou figer la caisse au frein. | You take off still turning: straighten up before the ramp, or freeze the car with the brake. |
| `figures.chicaneTremplin.titre` | Chicane avant le tremplin | Chicane before the ramp |
| `figures.chicaneTremplin.quoi` | Assez vite pour le vide, assez propre pour arriver droit sur la rampe. | Fast enough for the gap, clean enough to hit the ramp straight. |
| `figures.receptionVirage.titre` | Réception dans un virage | Landing in a corner |
| `figures.receptionVirage.quoi` | On retombe au début d'un grand virage : pas trop vite, et tourner dès que les roues touchent. | You land at the start of a big corner: not too fast, and turn as soon as the wheels touch. |
| `figures.sautGlace.titre` | Saut vers la glace | Jump onto ice |
| `figures.sautGlace.quoi` | On retombe sur la glace : la réception glisse, le virage se prépare en roue libre. | You land on ice: the landing slides, the corner is set up off the throttle. |
| `figures.sautFalaise.titre` | Saut de la falaise | Cliff jump |
| `figures.sautFalaise.quoi` | Deux cellules de vide, réception deux niveaux plus bas. | Two cells of void, landing two levels lower. |
| `figures.bossesTerre.titre` | Bosses en série | Dirt bumps |
| `figures.bossesTerre.quoi` | Trois bosses de terre : garder la voiture droite pour tourner à la sortie. | Three dirt bumps in a row: keep the car straight to turn at the end. |
| `figures.demiTourMixte.titre` | Demi-tour route et terre | Road and dirt hairpin |
| `figures.demiTourMixte.quoi` | L'adhérence change au milieu du demi-tour. | Grip changes halfway through the hairpin. |
| `figures.demiTourGlace.titre` | Demi-tour route et glace | Road and ice hairpin |
| `figures.demiTourGlace.quoi` | Lâcher les gaz sur la glace, les reprendre quand les pneus mordent. | Lift on the ice, get back on the throttle when the tyres bite. |
| `figures.ruesEnEscalier.titre` | Rues en escalier | Stepped streets |
| `figures.ruesEnEscalier.quoi` | Un angle, une pente, un angle : freiner dans la pente, relancer à plat. | A corner, a slope, a corner: brake on the slope, accelerate on the flat. |
| `figures.filDuRasoir.titre` | Fil du rasoir | Razor's edge |
| `figures.filDuRasoir.quoi` | Route de 14 m sans rebords, un virage au milieu : la précision d'abord. | A 14 m road with no barriers and a corner halfway: precision first. |
| `figures.deversDescente.titre` | Relevés en descente | Banked turns downhill |
| `figures.deversDescente.quoi` | La pente pousse, le dévers retient : on passe vite si l'on vise bien. | The slope pushes, the banking holds: aim well and you stay fast. |
| `figures.sautBiais.titre` | Saut en biais | Cambered jump |
| `figures.sautBiais.quoi` | La route et la rampe penchent d'un côté : on décolle de travers. Figer la caisse au frein pour retomber à plat. | The road and the kicker lean to one side: you take off tilted. Brake in the air to freeze the car and land flat. |
| `figures.sautAngle.titre` | Réception en angle | Angled landing |
| `figures.sautAngle.quoi` | On décolle à la fin d'un virage, la caisse tourne encore, et l'arrivée tourne aussi : laisser tourner, puis figer dans l'axe. | You take off at the end of a corner, still turning, and the landing turns too: let the car rotate, then freeze it in line. |
| `figures.sautCourbe.titre` | Saut dans un virage | Jump in a corner |
| `figures.sautCourbe.quoi` | La rampe est dans le virage : on décolle en tournant et on retombe décalé. Arriver droit sur le bord. | The kicker is in the corner: you take off turning and land offset. Reach the lip straight. |
| `figures.sautReceptionRelevee.titre` | Réception dans un relevé | Landing in a banked turn |
| `figures.sautReceptionRelevee.quoi` | On retombe au début d'un virage relevé : la pente aide à tourner dès le contact, pas trop vite à la rampe. | You land at the start of a banked turn: the slope helps you turn on touchdown. Not too fast on the kicker. |
| `figures.sautDrop.titre` | Saut en contrebas | Drop |
| `figures.sautDrop.quoi` | Deux niveaux plus bas, sans plaque : on vole longtemps, et le virage d'après arrive vite. | Two levels down, no boost pad: a long flight, and the next corner comes quickly. |
| `figures.sautStepUp.titre` | Saut vers plus haut | Step-up |
| `figures.sautStepUp.quoi` | Le bord d'en face est plus haut : il faut assez d'élan (la descente, ou la plaque), sinon c'est le mur. | The far edge is higher: you need enough speed (the downhill, or the pad), or it's the wall. |
| `figures.sautElan.titre` | Saut à l'élan, sans freiner | Momentum jump, no braking |
| `figures.sautElan.quoi` | Un vide au même niveau, sans plaque : sortir propre de la chicane, pied au plancher. Freiner, c'est tomber court. | A gap at the same level, no boost pad: a clean chicane exit, foot down. Brake and you fall short. |
| `figures.sautDouble.titre` | Double saut enchaîné | Linked double jump |
| `figures.sautDouble.quoi` | On retombe sur la pente du second appel : une réception trop longue fait rater le second saut. | You land on the slope to the second kicker: land too long and you miss the second jump. |
| `figures.sautBosse.titre` | Appel sur une crête | Crest take-off |
| `figures.sautBosse.quoi` | Pas de tremplin : le haut d'une montée raide fait décoller. | No kicker: the top of a steep climb sends you flying. |
| `figures.sautHerbe.titre` | Réception sur un autre revêtement | Landing on another surface |
| `figures.sautHerbe.quoi` | On retombe sur l'herbe de course (ou la terre) et on tourne dessus : l'adhérence change au contact. | You land on racing grass (or dirt) and turn on it: the grip changes on touchdown. |
| `figures.sautChicane.titre` | Saut, puis chicane | Jump, then chicane |
| `figures.sautChicane.quoi` | Une chute de deux niveaux, puis tout de suite une chicane : freiner dès que les roues touchent. | A two-level drop, then a chicane right away: brake as soon as the wheels touch. |
| `figures.sautGlisse.titre` | Réception en glisse | Landing on ice |
| `figures.sautGlisse.quoi` | Décoller de travers ou en tournant et retomber sur la glace : la voiture glisse, on la laisse aller sans gaz. | Take off sideways or mid-turn and land on ice: the car slides, let it run without throttle. |
| `figures.transitionCrete.titre` | Crête qui allège | Crest that unloads |
| `figures.transitionCrete.quoi` | Le virage commence au sommet : la voiture est légère au moment de braquer. | The corner starts at the top: the car is light as you turn in. |
| `figures.transitionCompression.titre` | Compression au creux | Compression |
| `figures.transitionCompression.quoi` | Le virage commence au fond : la voiture s'écrase et tient mieux, on peut y entrer plus vite. | The corner starts at the bottom: the car squats and grips more, you can carry more speed. |
| `figures.transitionDevers.titre` | Dévers qui naît et meurt | Camber in and out |
| `figures.transitionDevers.quoi` | La route penche peu à peu avant un virage : vers l'intérieur, elle aide ; vers l'extérieur (variante 2), elle pousse dehors. | The road leans little by little before a corner: inwards it helps; outwards (variant 2) it pushes you wide. |
| `figures.transitionPente.titre` | Virages en pente | Sloped corners |
| `figures.transitionPente.quoi` | Le virage lui-même monte, puis un autre descend : freiner plus tôt dans la descente. | The corner itself climbs, then another one drops: brake earlier going down. |
| `figures.transitionEsse.titre` | S relevé en descente | Banked S downhill |
| `figures.transitionEsse.quoi` | Deux virages relevés qui plongent : le relevé change de côté pendant la descente. | Two banked corners that dive: the banking switches sides on the way down. |
| `figures.transitionRetrecissement.titre` | Rétrécissement sur une crête | Narrowing over a crest |
| `figures.transitionRetrecissement.quoi` | La route se resserre en montant, et un virage serré attend derrière la crête. | The road narrows as it climbs, and a tight corner waits behind the crest. |
| `figures.transitionAppui.titre` | Revêtement qui change en appui | Surface change mid-corner |
| `figures.transitionAppui.quoi` | La seconde moitié d'un long virage est sur la glace (ou l'herbe de course) : lever le pied en appui. | The second half of a long corner is ice (or racing grass): lift off while loaded. |
| `figures.chicaneSerree.titre` | Chicane serrée | Tight chicane |
| `figures.chicaneSerree.quoi` | Deux ou trois virages serrés qui alternent : on freine avant le premier, on se place pour le suivant. | Two or three tight corners in alternation: brake before the first, set up for the next. |
| `figures.epinglesEnchainees.titre` | Épingles enchaînées | Linked hairpins |
| `figures.epinglesEnchainees.quoi` | Deux demi-tours en sens contraires : chaque épingle serrée se prend en deux virages, freiner tôt, relancer entre les deux. | Two U-turns in opposite directions: each tight hairpin is two corners, brake early, power out in between. |
| `figures.deversContreVirage.titre` | Dévers, virage, contre-virage | Camber, corner, counter-corner |
| `figures.deversContreVirage.quoi` | La route penche, se redresse, puis un virage large et un contre-virage serré : sortir du premier déjà placé pour le second. | The road leans, levels out, then a wide corner and a tight counter-corner: exit the first already lined up for the second. |
| `figures.viragesEnPente.titre` | Descente et montée en virage | Dropping and climbing corners |
| `figures.viragesEnPente.quoi` | Un virage qui descend, un virage qui remonte : la voiture s'écrase au creux, l'adhérence change en tournant. | One corner drops, the next one climbs: the car squats in the dip and grip changes mid-turn. |
| `figures.retrecissementEnchaine.titre` | Rétrécissement entre deux virages | Narrowing between corners |
| `figures.retrecissementEnchaine.quoi` | Après un virage large, la route se resserre à 14 m et un virage serré attend : moins de place pour corriger. | After a wide corner the road narrows to 14 m and a tight corner follows: less room to correct. |
| `figures.revetementEnchaine.titre` | Revêtement qui change dans l'enchaînement | Surface change mid-sequence |
| `figures.revetementEnchaine.quoi` | Au milieu des virages, la route passe sur la terre, la glace ou le sable puis revient : doser le gaz à chaque changement. | Halfway through the corners the road turns to dirt, ice or sand and back: adjust the throttle at each change. |
| `figures.sautPlacement.titre` | Petit saut de placement | Placement hop |
| `figures.sautPlacement.quoi` | Un petit saut à vitesse moyenne, juste après un virage : décoller droit et au milieu, un virage serré attend après la réception. | A small jump at medium speed, right after a corner: take off straight and centred, a tight corner waits after landing. |
| `figures.blocDirection.titre` | Direction bloquée | Steering locked |
| `figures.blocDirection.quoi` | Le portique violet bloque le volant 1,5 s : sois aligné avant la bande. Variante 2 : on saute volant bloqué. | The purple gantry locks the steering for 1.5 s: line up before the strip. Variant 2: a jump with the steering locked. |
| `figures.blocFreins.titre` | Freins coupés | No brakes |
| `figures.blocFreins.quoi` | Plus de frein pendant 3 s : lève le pied tôt avant le virage large. Variante 2 : deux virages larges enchaînés. | No brakes for 3 s: lift early before the wide corner. Variant 2: two wide corners in a row. |
| `figures.blocRegulateur.titre` | Régulateur | Cruise control |
| `figures.blocRegulateur.quoi` | 4 s à la vitesse que tu avais à la bande, gaz et frein sans effet : tu ne fais que tourner. Variante 2 : à la sortie d'un virage serré. | 4 s at the speed you had on the strip, gas and brake do nothing: you only steer. Variant 2: out of a tight corner. |
| `figures.blocFragile.titre` | Voiture fragile | Fragile car |
| `figures.blocFragile.quoi` | 8 s de voiture fragile : une réception brutale ou de travers, ou un rebord pris de face, la casse. Pose les sauts bien à plat, jusqu'à la remise à zéro. | 8 s of fragile car: a hard or crooked landing, or hitting a wall head-on, breaks it. Land the jumps flat, until the reset. |
| `figures.blocRemise.titre` | Remise à zéro | Reset |
| `figures.blocRemise.quoi` | Freins coupés, puis le portique blanc de la remise à zéro les rend juste avant un virage serré : freine après lui. | No brakes, then the white reset gantry gives them back just before a tight corner: brake after it. |
| `figures.blocBombee.titre` | Route bombée | Crowned road |
| `figures.blocBombee.quoi` | Une chaussée arrondie, sans rebords : le sommet porte, les côtés font glisser vers le vide. Variante 2 : deux virages. | A rounded road with no walls: the top holds you, the sides slide you towards the void. Variant 2: two corners. |
| `figures.blocReleveFort.titre` | Virage relevé à 45° | 45° banked corner |
| `figures.blocReleveFort.quoi` | Un virage ample relevé à 45° se prend à fond, plaqué contre la pente. Variante 2 : un S de deux amples relevés. | A long corner banked at 45° is taken flat out, pressed into the slope. Variant 2: an S of two banked long corners. |
| `figures.blocTube.titre` | Tube de glace | Ice tube |
| `figures.blocTube.quoi` | Façon bobsleigh : des demi-tubes sur la glace de piste. Monte sur la paroi extérieure des virages, redescends dans le tube. Variante 2 : des virages plus serrés. | Bobsleigh style: half-pipes on track ice. Ride up the outer wall in the corners, drop back into the tube. Variant 2: tighter corners. |
| `figures.blocMur.titre` | Mur roulable | Wallride |
| `figures.blocMur.quoi` | Le fond disparaît : monte sur la paroi avant le vide et longe-la à pleine vitesse. Trop bas tu tombes, trop haut tu passes par-dessus. Variante 2 : plus long. | The floor disappears: climb the wall before the gap and ride it flat out. Too low you fall, too high you go over. Variant 2: longer. |
| `figures.plaqueMoteurDescente.titre` | Moteur coupé avant une descente | Engine off before a descent |
| `figures.plaqueMoteurDescente.quoi` | Plus d'accélération : tu gardes ton élan, la descente te le rend. Freine et tourne ; la plaque verte rallume le moteur. | No more acceleration: you keep your momentum and the descent gives it back. Brake and steer; the green pad restarts the engine. |
| `figures.plaqueDirectionSaut.titre` | Direction bloquée avant un saut | No steering before a jump |
| `figures.plaqueDirectionSaut.quoi` | Volant droit sur la ligne qui mène au saut : accélère, ne tourne pas. La plaque verte rend la direction après la réception. | Wheel locked straight on the run-up to the jump: accelerate, do not turn. The green pad gives the steering back after the landing. |
| `figures.obstacleBarriere.titre` | Barrière | Barrier |
| `figures.obstacleBarriere.quoi` | Une barre se lève et s'abaisse en travers de la route. Les feux au-dessus disent quand passer : vert, on y va ; orange, ça se referme. Le panneau, 48 m avant, donne le rythme. | A bar rises and falls across the road. The lights above tell you when to go: green, go; amber, it is closing. The sign, 48 m before, gives the rhythm. |
| `figures.obstaclePistons.titre` | Pistons | Pistons |
| `figures.obstaclePistons.quoi` | Trois pistons sortent du sol l'un après l'autre, un feu par voie : passer par celle qui est rentrée, sans freiner. | Three pistons come out of the floor one after the other, one light per lane: take the lane that is down, without braking. |
| `figures.obstaclePortes.titre` | Portes coulissantes | Sliding doors |
| `figures.obstaclePortes.quoi` | Deux vantaux qui se referment depuis les bords. L'ouverture se lit aux feux ; plus on passe sur le côté, moins elle dure : viser le milieu. | Two leaves close in from the edges. The lights show the opening; the further to the side you pass, the shorter it lasts: aim for the middle. |
| `figures.obstacleLevis.titre` | Pont-levis | Drawbridge |
| `figures.obstacleLevis.quoi` | Le tablier d'une cellule se lève au-dessus du vide : tant qu'il est levé, c'est un mur. Passer pendant qu'il est baissé. | A whole cell of deck lifts above the gap: while it is up, it is a wall. Cross while it is down. |
| `figures.obstacleDouble.titre` | Deux obstacles de suite | Two obstacles in a row |
| `figures.obstacleDouble.quoi` | Deux obstacles animés différents à quelques blocs l'un de l'autre : régler la vitesse pour le premier, puis pour le second. | Two different moving obstacles a few blocks apart: set your speed for the first, then for the second. |
| `figures.obstacleVirage.titre` | Virage, obstacle, virage | Corner, obstacle, corner |
| `figures.obstacleVirage.quoi` | L'obstacle est entre deux virages en sens inverse : le rythme se prend dans l'élan de la sortie du premier. | The obstacle sits between two opposite corners: the rhythm is taken in the momentum coming out of the first. |
| `figures.obstacleDescente.titre` | Obstacle au bas d'une descente | Obstacle at the bottom of a descent |
| `figures.obstacleDescente.quoi` | La pente donne de la vitesse et l'obstacle est tout en bas : lever le pied dans la descente pour y arriver au vert. | The slope gives speed and the obstacle is right at the bottom: ease off on the way down to reach it on green. |
| `figures.plaquesDirectionFreins.titre` | Direction bloquée puis freins coupés | No steering, then no brakes |
| `figures.plaquesDirectionFreins.quoi` | Deux plaques d'affilée, la plaque verte entre les deux : le volant inerte sur la ligne droite, puis trois secondes sans frein avant un virage large. | Two pads in a row, the green pad between them: the wheel locked on the straight, then three seconds without brakes before a wide corner. |
| `figures.plaquesDirectionRegulateur.titre` | Direction bloquée puis régulateur | No steering, then cruise control |
| `figures.plaquesDirectionRegulateur.quoi` | Le volant inerte, puis un virage large pris à la vitesse que le régulateur tient : on ne fait que tourner. | The wheel locked, then a wide corner taken at the speed the cruise control holds: you only steer. |
| `figures.plaqueMoteurDirection.titre` | Moteur coupé puis direction bloquée | Engine off, then no steering |
| `figures.plaqueMoteurDirection.quoi` | La descente sans moteur, la plaque verte, puis le volant inerte sur la droite : on garde son élan, on ne tourne pas. | The descent without an engine, the green pad, then the wheel locked on the straight: keep your momentum, do not turn. |

### garage (`garage.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `garage.ouvrir` | Garage | Garage |
| `garage.nouveau` | Nouveau | New |
| `garage.arrivee.nouvelle` | one : Nouvelle voiture : · other : Nouvelles voitures : | one : New car: · other : New cars: |
| `garage.arrivee.voir` | Voir au Garage | See it in the Garage |
| `garage.aria` | Garage de Track | Track Garage |
| `garage.titre` | Garage | Garage |
| `garage.sousTitre` | one : {n} voiture sur {total} · other : {n} voitures sur {total} | one : {n} of {total} cars · other : {n} of {total} cars |
| `garage.voitures` | Les voitures | The cars |
| `garage.tienne` | Ta voiture | Your car |
| `garage.debloquee` | Débloquée | Unlocked |
| `garage.verrouillee` | Verrouillée | Locked |
| `garage.couleur` | Couleur | Colour |
| `garage.motif` | Motif | Livery |
| `garage.teinte` | Couleur du motif | Livery colour |
| `garage.teinte.grisee` | Hachurée : trop proche de la couleur de ta voiture, le motif resterait illisible. | Hatched: too close to your car's colour, the livery would not stand out. |
| `garage.tourner` | Glisse pour tourner autour | Drag to turn it around |
| `garage.equitable` | Toutes les voitures roulent pareil : seul le style change. | Every car drives the same: only the look changes. |
| `garage.horsLigne` | Hors connexion : tes voitures débloquées restent là ; la progression reviendra avec le réseau. | Offline: your unlocked cars stay here; progress comes back with the network. |
| `garage.condition.or` | one : Décroche l'or (ou le Diamant) sur un circuit du jour. · other : Décroche l'or (ou le Diamant) sur {n} circuits du jour. | one : Get gold (or Diamond) on a daily track. · other : Get gold (or Diamond) on {n} daily tracks. |
| `garage.condition.jours` | one : Termine un circuit du jour. · other : Termine {n} circuits du jour. | one : Finish a daily track. · other : Finish {n} daily tracks. |
| `garage.condition.auteur` | one : Bats le temps de l'auteur sur un circuit du jour. · other : Bats le temps de l'auteur sur {n} circuits du jour. | one : Beat the Author time on a daily track. · other : Beat the Author time on {n} daily tracks. |
| `garage.progres.or` | one : {fait}/{n} médaille d'or · other : {fait}/{n} médailles d'or | one : {fait}/{n} gold medal · other : {fait}/{n} gold medals |
| `garage.progres.jours` | one : {fait}/{n} jour · other : {fait}/{n} jours | one : {fait}/{n} day · other : {fait}/{n} days |
| `garage.progres.auteur` | one : {fait}/{n} médaille Diamant · other : {fait}/{n} médailles Diamant | one : {fait}/{n} Diamond medal · other : {fait}/{n} Diamond medals |
| `garage.condition.coupe` | Finis les cinq circuits de la coupe {n} de la campagne. | Finish all five tracks of Cup {n} in the campaign. |
| `garage.condition.diamants` | one : Décroche un Diamant dans la campagne. · other : Décroche {n} Diamants dans la campagne. | one : Get a Diamond in the campaign. · other : Get {n} Diamonds in the campaign. |
| `garage.progres.coupe` | one : {fait}/{n} circuit fini · other : {fait}/{n} circuits finis | one : {fait}/{n} track finished · other : {fait}/{n} tracks finished |
| `garage.progres.diamants` | one : {fait}/{n} Diamant · other : {fait}/{n} Diamants | one : {fait}/{n} Diamond · other : {fait}/{n} Diamonds |
| `garage.carte.coupe` | Finir la coupe {n} · {fait}/{total} | Finish Cup {n} · {fait}/{total} |
| `garage.carte.diamants` | {n} Diamants · {fait}/{total} | {n} Diamonds · {fait}/{total} |
| `garage.pieces.titre` | Pièces | Parts |
| `garage.pieces.compteur` | one : {n} / {total} pièce gagnée · other : {n} / {total} pièces gagnées | one : {n} / {total} part earned · other : {n} / {total} parts earned |
| `garage.pieces.aria` | Les pièces | The parts |
| `garage.hasard` | Au hasard | Random |
| `garage.config` | Configuration {n} | Setup {n} |
| `garage.config.garder` | Garder | Keep |
| `garage.config.gardee` | Gardée | Kept |
| `garage.config.reprendre` | Reprendre | Load |
| `garage.config.garder.aria` | Garder ta voiture dans la configuration {n} | Keep your car as setup {n} |
| `garage.config.reprendre.aria` | Reprendre la configuration {n} | Load setup {n} |
| `garage.groupe.peinture` | Peinture | Paint |
| `garage.groupe.livree` | Livrées | Liveries |
| `garage.groupe.sticker` | Décor | Decals |
| `garage.groupe.jantes` | Jantes | Rims |
| `garage.groupe.kit` | Kits | Kits |
| `garage.groupe.flammes` | Flammes | Flames |
| `garage.groupe.plaque` | Plaque | Plate |
| `garage.groupe.trainee` | Traînée | Trail |
| `garage.groupe.klaxon` | Klaxon | Horn |
| `garage.cat.peinture` | Couleurs du Garage | Garage colours |
| `garage.cat.finition` | Finition | Finish |
| `garage.cat.deuxTons` | Deux tons | Two-tone |
| `garage.cat.livree` | Grande livrée | Full livery |
| `garage.cat.zone` | Emplacement du numéro | Number placement |
| `garage.cat.taille` | Taille | Size |
| `garage.cat.police` | Police du numéro | Number font |
| `garage.cat.roue` | Forme | Shape |
| `garage.cat.janteFini` | Finition des jantes | Rim finish |
| `garage.cat.aileron` | Aileron | Wing |
| `garage.cat.lame` | Lame avant | Front splitter |
| `garage.cat.jupes` | Jupes | Side skirts |
| `garage.cat.capot` | Capot | Hood |
| `garage.cat.echappement` | Échappement | Exhaust |
| `garage.champ.couleur2` | Seconde couleur | Second colour |
| `garage.champ.teinte1` | Première teinte | First shade |
| `garage.champ.teinte2` | Seconde teinte | Second shade |
| `garage.champ.autocollantTaille` | Taille des autocollants | Sticker size |
| `garage.champ.numeroZone` | Emplacement du numéro | Number placement |
| `garage.champ.numeroTaille` | Taille du numéro | Number size |
| `garage.peinture.auto` | Automatique | Automatic |
| `garage.lisere.note` | Un liseré clair garde ta voiture visible sur la piste. | A light pinstripe keeps your car visible on the track. |
| `garage.zone.aileron.note` | Il faut un aileron : choisis-en un dans Kits. | You need a wing: pick one in Kits. |
| `garage.kit.aucun` | Cette voiture ne prend pas de kit. | This car takes no kit. |
| `garage.numero.dizaine` | Dix de plus | Ten more |
| `garage.sticker.capot` | Capot | Hood |
| `garage.sticker.toit` | Toit | Roof |
| `garage.sticker.aileron` | Aileron | Wing |
| `garage.cat.flammes` | Flammes | Flames |
| `garage.cat.plaque` | Plaque | Plate |
| `garage.cat.trainee` | Traînée | Trail |
| `garage.cat.sticker` | Autocollants | Stickers |
| `garage.cat.jantes` | Couleur des jantes | Rim colour |
| `garage.cat.klaxon` | Klaxon | Horn |
| `garage.piece.equipee` | Équipée | Fitted |
| `garage.piece.apercu` | Aperçu sur ta voiture : pas encore gagnée. | Preview on your car: not earned yet. |
| `garage.piece.depart` | De départ | Starter |
| `garage.piece.condition.jours` | one : Termine un circuit du jour. · other : Termine {n} circuits du jour. | one : Finish a daily circuit. · other : Finish {n} daily circuits. |
| `garage.piece.condition.or` | one : Décroche l'or (ou le Diamant) sur un circuit du jour. · other : Décroche l'or (ou le Diamant) sur {n} circuits du jour. | one : Win gold (or Diamond) on a daily circuit. · other : Win gold (or Diamond) on {n} daily circuits. |
| `garage.piece.condition.auteur` | one : Bats le temps de l'auteur sur un circuit du jour. · other : Bats le temps de l'auteur sur {n} circuits du jour. | one : Beat the author's time on a daily circuit. · other : Beat the author's time on {n} daily circuits. |
| `garage.piece.condition.serie` | Joue {n} jours de suite. | Play {n} days in a row. |
| `garage.piece.condition.circuits` | one : Finis un circuit de la campagne. · other : Finis {n} circuits de la campagne. | one : Finish a campaign circuit. · other : Finish {n} campaign circuits. |
| `garage.piece.progres.jours` | one : {fait}/{n} jour · other : {fait}/{n} jours | one : {fait}/{n} day · other : {fait}/{n} days |
| `garage.piece.progres.or` | one : {fait}/{n} médaille d'or · other : {fait}/{n} médailles d'or | one : {fait}/{n} gold medal · other : {fait}/{n} gold medals |
| `garage.piece.progres.auteur` | one : {fait}/{n} médaille Diamant · other : {fait}/{n} médailles Diamant | one : {fait}/{n} Diamond medal · other : {fait}/{n} Diamond medals |
| `garage.piece.progres.serie` | {fait}/{n} jours de suite | {fait}/{n} days in a row |
| `garage.piece.progres.circuits` | one : {fait}/{n} circuit fini · other : {fait}/{n} circuits finis | one : {fait}/{n} circuit finished · other : {fait}/{n} circuits finished |
| `garage.piece.progres.coupe` | one : {fait}/{n} circuit fini · other : {fait}/{n} circuits finis | one : {fait}/{n} circuit finished · other : {fait}/{n} circuits finished |
| `garage.piece.progres.diamants` | one : {fait}/{n} Diamant · other : {fait}/{n} Diamants | one : {fait}/{n} Diamond · other : {fait}/{n} Diamonds |
| `garage.piece.ou` | Ou : {condition} | Or: {condition} |
| `garage.turbo` | Turbo | Turbo |
| `garage.turbo.aria` | Turbo : montrer les flammes | Turbo: show the flames |
| `garage.klaxon.ecouter` | Écouter | Listen |
| `garage.klaxon.ecouter.aria` | Écouter le klaxon {nom} | Listen to the {nom} horn |
| `garage.numero` | Numéro | Number |
| `garage.numero.moins` | Numéro précédent | Previous number |
| `garage.numero.plus` | Numéro suivant | Next number |
| `garage.numero.note` | Aucun : ta voiture porte le numéro du circuit. | None: your car wears the circuit's number. |
| `garage.sticker.portiere` | Portière | Door |
| `garage.sticker.malle` | Malle | Trunk |
| `garage.plaque.note` | Ton pseudo n'apparaît que sur ta propre voiture : jamais chez les autres. | Your username shows only on your own car, never on anyone else's screen. |
| `garage.klaxon.note` | Joué à l'arrivée, pour toi seul. | Played at the finish, for you alone. |
| `garage.arrivee.piece` | Nouvelle pièce : | New part: |
| `garage.arrivee.pieces` | Nouvelles pièces : | New parts: |
| `garage.arrivee.autres` | one : +{n} autre · other : +{n} autres | one : +{n} more · other : +{n} more |
| `garage.arrivee.essayer` | Essayer | Try it |
| `garage.arrivee.essayee` | Équipée | Fitted |
| `garage.arrivee.voirPiece` | Voir au Garage | See it in the Garage |
| `garage.groupe.neon` | Néons | Neons |
| `garage.groupe.fumee` | Fumée | Smoke |
| `garage.groupe.arrivee` | Arrivée | Finish |
| `garage.cat.neon` | Couleur des néons | Neon colour |
| `garage.cat.neonMode` | Mode des néons | Neon mode |
| `garage.cat.fumee` | Fumée de pneus | Tyre smoke |
| `garage.cat.flammeStyle` | Forme des flammes | Flame shape |
| `garage.cat.arrivee` | Effet d'arrivée | Finish effect |
| `garage.turbo.super` | Super turbo | Super turbo |
| `garage.turbo.super.aria` | Super turbo : montrer les flammes | Super turbo: show the flames |
| `garage.drift` | Drift | Drift |
| `garage.drift.aria` | Drift : montrer la fumée de pneus au dérapage | Drift: show the tyre smoke while sliding |
| `garage.neon.note` | Bien visibles la nuit, discrets en plein jour. Ils restent avec « Réduire les effets ». | Easy to see at night, discreet in full daylight. They stay on with “Reduce effects”. |
| `garage.fumee.note` | Au dérapage et au départ. Au niveau de qualité le plus bas, la fumée est plus rare. | When sliding and at the start. At the lowest quality level the smoke is sparser. |
| `garage.arrivee.note` | Joué à la ligne, avec le klaxon. | Played at the line, with the horn. |
| `garage.flammes.note` | « Réduire les effets » atténue les flammes et coupe les pétarades (on lève le pied à haut régime). | “Reduce effects” tones the flames down and turns off the exhaust pops (lifting off at high revs). |

### Ligne à partager (`lignePartage.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `lignePartage.titre` | Du Jour · Track #{numero} | Du Jour · Track #{numero} |
| `lignePartage.titreSansNumero` | Du Jour · Track {date} | Du Jour · Track {date} |

### lobby (`lobby.*`, `apps/web/src/catalogue.salon.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `lobby.live` | LIVE | LIVE |
| `lobby.compte` | Fin de session dans | Session ends in |
| `lobby.joueurs` | one : {n} pilote · other : {n} pilotes | one : {n} racer · other : {n} racers |
| `lobby.podium.titre` | Podium de la session | Session podium |
| `lobby.nom` | Live Lobby | Live Lobby |
| `lobby.circuit` | Live Lobby {heure} · {theme} | Live Lobby {heure} · {theme} |
| `lobby.boot.sansServeur` | Le Live Lobby a besoin du serveur | The Live Lobby needs the server |
| `lobby.boot.sansSalon` | Le Live Lobby a besoin du serveur (cette API n'a pas de Live Lobby) | The Live Lobby needs the server (this API has no Live Lobby) |
| `lobby.boot.injoignable` | Live Lobby injoignable : {raison} | Live Lobby unreachable: {raison} |
| `lobby.classement.chargement` | Live Lobby {heure} · classement en chargement… | Live Lobby {heure} · loading the leaderboard… |
| `lobby.classement.vide` | Live Lobby {heure} · personne n'a encore de temps | Live Lobby {heure} · no time yet |
| `lobby.classement.titre` | Live Lobby {heure} · {classes} · {presents} | Live Lobby {heure} · {classes} · {presents} |
| `lobby.partage.titre` | Live Lobby {heure} | Live Lobby {heure} |
| `lobby.arrivee.accueil` | Menu | Menu |
| `lobby.arrivee.pseudo` | Choisis ton pseudo pour entrer au classement du Live Lobby | Pick a name to enter the Live Lobby leaderboard |
| `lobby.podium.fin` | Live Lobby {heure} · terminé | Live Lobby {heure} · over |
| `lobby.podium.aria` | Résultats du Live Lobby | Live Lobby results |

### mecanique (`mecanique.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mecanique.plaques` | plaques spéciales | special pads |
| `mecanique.obstacles` | obstacles | obstacles |
| `mecanique.sauts` | grands sauts | big jumps |
| `mecanique.techniques` | séquences techniques | technical sequences |
| `mecanique.murs` | murs | walls |

### menu (`menu.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `menu.aria` | Menu de Daily Track | Daily Track menu |
| `menu.titre.haut` | Daily | Daily |
| `menu.titre.bas` | Track | Track |
| `menu.campagne` | Campagne | Campaign |
| `menu.campagne.etat` | Coupe {coupe} · {theme} — circuit {circuit}/5 | Cup {coupe} · {theme} — track {circuit}/5 |
| `menu.campagne.fini` | Toutes les coupes sont finies | Every cup is finished |
| `menu.jour` | Défi du jour | Daily Challenge |
| `menu.jour.etat` | {theme} · nouveau circuit dans {temps} | {theme} · new track in {temps} |
| `menu.salon` | Live Lobby | Live Lobby |
| `menu.salon.vide` | Rejoins la session en cours | Join the session in progress |
| `menu.salon.etat` | one : {n} pilote en ligne · other : {n} pilotes en ligne | one : {n} racer online · other : {n} racers online |
| `menu.salon.horsligne` | Hors ligne | Offline |
| `menu.garage` | Garage | Garage |
| `menu.garage.etat` | one : {n} / {total} voiture · other : {n} / {total} voitures | one : {n} / {total} car · other : {n} / {total} cars |
| `menu.reglages` | Réglages | Settings |
| `menu.editeur` | Éditeur | Editor |
| `menu.editeur.etat` | Bientôt disponible | Coming soon |
| `menu.tourner` | Glisse pour la faire tourner | Drag to spin |
| `menu.retour` | Menu | Menu |
| `menu.pret` | Aller au menu | Go to menu |
| `menu.nouvelle` | Nouvelle voiture : {nom} ! | New car: {nom}! |
| `menu.essayer` | L'essayer | Try it |
| `menu.essayee` | Équipée ! | Equipped! |

### Miniatures (`miniature.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `miniature.alt` | Vue aérienne du circuit du {date} | Aerial view of the track of {date} |

### motif (`motif.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `motif.course` | Double bande | Racing stripes |
| `motif.flancs` | Flancs | Sides |
| `motif.filet` | Filet | Pinstripe |
| `motif.bicolore` | Bicolore | Two-tone |
| `motif.chevrons` | Chevrons | Chevrons |
| `motif.damier` | Damier | Checkers |
| `motif.rond` | Rond | Roundel |
| `motif.unie` | Unie | Plain |

### Mots communs (`commun.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commun.reessayer` | Réessayer | Try again |
| `commun.valider` | Valider | Confirm |
| `commun.toi` | Toi | You |

### Page (titre, chargement) (`page.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Track — Du Jour | Track — Du Jour |
| `page.description` | Un circuit court par jour, le même pour tout le monde : une minute dans le navigateur, un fantôme à battre, un résultat à partager. | One short track a day, the same for everyone: a minute in your browser, a ghost to beat, a result to share. |
| `page.sansJs` | Track a besoin de JavaScript. | Track needs JavaScript. |

### Palmarès (`palmares.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `palmares.titre` | Classement | Leaderboard |
| `palmares.titreJour` | Classement du jour | Today's leaderboard |
| `palmares.titreFige` | Classement figé · {date} | Frozen leaderboard · {date} |
| `palmares.court` | Classement | Leaderboard |
| `palmares.sousTitre` | one : {theme} · {n} classé · other : {theme} · {n} classés | one : {theme} · {n} ranked · other : {theme} · {n} ranked |
| `palmares.titreEtPilotes` | one : {titre} · {n} pilote · other : {titre} · {n} pilotes | one : {titre} · {n} driver · other : {titre} · {n} drivers |
| `palmares.titreSansPilote` | {titre} : personne | {titre}: nobody |
| `palmares.charge` | Chargement du classement… | Loading the leaderboard… |
| `palmares.vide` | Personne n'a encore de temps aujourd'hui : sois le premier ! | Nobody has a time yet today: be the first! |
| `palmares.sansServeur` | Pas de classement ici : ce jeu n'est pas relié à un serveur. Tu peux jouer, ton record reste sur cet appareil. | No leaderboard here: this game isn't connected to a server. You can still race, your record stays on this device. |
| `palmares.horsLigne` | Hors ligne : le serveur ne répond pas. Tu peux jouer, la course ne sera pas classée. | Offline: the server isn't answering. You can still race, but the run won't be ranked. |
| `palmares.erreur` | {erreur} Tu peux jouer quand même : la course ne sera classée que si le serveur répond. | {erreur} You can still race: the run is only ranked if the server answers. |
| `palmares.toi` | toi | you |
| `palmares.revoir` | Revoir le meilleur tour | Watch the best lap |
| `palmares.tout` | Tout le classement | Full leaderboard |
| `palmares.replier` | Replier le classement | Fold the leaderboard |
| `palmares.deplier` | Déplier le classement | Unfold the leaderboard |
| `palmares.ecran.aria` | Classement du jour | Today's leaderboard |

### parcours (`parcours.*`, `apps/web/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `parcours.aria` | Menu de Track | Track menu |
| `parcours.titre.haut` | Du Jour | Du Jour |
| `parcours.titre.bas` | Track | Track |
| `parcours.jour` | Circuit du jour | Daily circuit |
| `parcours.jour.etat` | {theme} · prochain circuit dans {temps} | {theme} · next circuit in {temps} |
| `parcours.jour.pas` | Pas encore couru aujourd'hui | Not raced yet today |
| `parcours.jour.temps` | Ton temps : {temps} | Your time: {temps} |
| `parcours.salon` | Salon | Lobby |
| `parcours.classement` | Classement | Leaderboard |
| `parcours.archives` | Jours passés | Past days |
| `parcours.aide` | Comment jouer | How to play |
| `parcours.profil` | Profil | Profile |
| `parcours.liens` | Autres écrans de Track | Other Track screens |
| `parcours.retour` | Menu | Menu |
| `parcours.garage.ou` | Ou : {condition} | Or: {condition} |
| `parcours.fin` | Aller au menu | Go to the menu |

### Partage de la journée (`partage.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partage.copier` | Copier | Copy |
| `partage.copie` | Copié | Copied |
| `partage.partager` | Partager | Share |
| `partage.champ` | Copie impossible ici : copie ce message (Ctrl+C) | Can't copy here: copy this message (Ctrl+C) |

### Pause (`pause.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `pause.titre` | Pause | Pause |
| `pause.info.circuit` | Circuit {numero} · {theme} | Track {numero} · {theme} |
| `pause.info.circuitSansNumero` | {theme} | {theme} |
| `pause.info.record` | record | record |
| `pause.reprendre` | Reprendre | Resume |
| `pause.recommencer` | Recommencer | Restart |
| `pause.pointDeControle` | Dernier point de contrôle | Last checkpoint |
| `pause.fantome` | Fantôme · {nom} | Ghost · {nom} |
| `pause.son.actif` | Son : activé | Sound: on |
| `pause.son.coupe` | Son : coupé | Sound: off |
| `pause.reglages` | Réglages | Settings |
| `pause.aide` | Comment jouer | How to play |
| `pause.accueil` | Accueil de Track | Track home |
| `pause.mentions` | Mentions légales et confidentialité | Legal notice and privacy |
| `pause.retours` | Un bug ? Une idée ? | Found a bug? Got an idea? |
| `pause.quitter` | Quitter cette course ? Le tour en cours ne sera pas enregistré. | Leave this run? The lap in progress won't be saved. |
| `pause.rester` | Rester | Stay |
| `pause.retourAccueil` | Retour à l'accueil | Back to home |

### piece (`piece.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `piece.jantes.argent` | Argent | Silver |
| `piece.jantes.noir` | Noires | Black |
| `piece.jantes.bronze` | Bronze | Bronze |
| `piece.jantes.blanc` | Blanches | White |
| `piece.jantes.assortie` | Couleur carrosserie | Body colour |
| `piece.jantes.lagon` | Lagon | Lagoon |
| `piece.jantes.or` | Or | Gold |
| `piece.flammes.orange` | Orange | Orange |
| `piece.flammes.bleue` | Bleue | Blue |
| `piece.flammes.verte` | Verte | Green |
| `piece.flammes.violette` | Violette | Violet |
| `piece.flammes.rose` | Rose | Pink |
| `piece.flammes.blanche` | Blanche | White |
| `piece.flammes.arc` | Arc-en-ciel | Rainbow |
| `piece.trainee.aucune` | Aucune | None |
| `piece.trainee.etincelles` | Étincelles | Sparks |
| `piece.trainee.ruban` | Ruban de lumière | Light ribbon |
| `piece.trainee.fumee` | Fumée colorée | Colour smoke |
| `piece.trainee.filantes` | Étoiles filantes | Shooting stars |
| `piece.sticker.aucun` | Aucun | None |
| `piece.sticker.etoile` | Étoile | Star |
| `piece.sticker.eclair` | Éclair | Bolt |
| `piece.sticker.flamme` | Flamme | Flame |
| `piece.sticker.nuage` | Nuage | Cloud |
| `piece.sticker.visage` | Sourire | Smiley |
| `piece.sticker.soleil` | Soleil | Sun |
| `piece.sticker.lune` | Lune | Moon |
| `piece.sticker.fleur` | Fleur | Flower |
| `piece.sticker.poisson` | Poisson | Fish |
| `piece.sticker.couronne` | Couronne | Crown |
| `piece.klaxon.duo` | Duo | Duo |
| `piece.klaxon.fanfare` | Fanfare | Fanfare |
| `piece.klaxon.cloche` | Cloche | Bell |
| `piece.klaxon.coucou` | Coucou | Cuckoo |
| `piece.klaxon.gamme` | Gamme | Scale |
| `piece.klaxon.clown` | Pouet | Squeaker |
| `piece.plaque.blanche` | Blanche | White |
| `piece.plaque.noire` | Noire | Black |
| `piece.plaque.degrade` | Dégradée | Sunset |
| `piece.plaque.damier` | Damier | Checkered |
| `piece.flammes.doree` | Dorée | Golden |
| `piece.flammes.cyan` | Cyan | Cyan |
| `piece.flammes.lime` | Citron vert | Lime |
| `piece.sticker.coeur` | Cœur | Heart |
| `piece.sticker.crane` | Crâne | Skull |
| `piece.sticker.trefle` | Trèfle | Clover |
| `piece.sticker.diamant` | Diamant | Gem |
| `piece.sticker.fusee` | Fusée | Rocket |
| `piece.sticker.cible` | Cible | Target |
| `piece.sticker.ancre` | Ancre | Anchor |
| `piece.sticker.piment` | Piment | Chili |
| `piece.peinture.voiture` | Celle de la voiture | Car colour |
| `piece.peinture.orange` | Orange | Orange |
| `piece.peinture.grenat` | Grenat | Garnet |
| `piece.peinture.fuchsia` | Fuchsia | Fuchsia |
| `piece.peinture.glycine` | Glycine | Wisteria |
| `piece.peinture.petrole` | Bleu pétrole | Petrol blue |
| `piece.peinture.lagon` | Lagon | Lagoon |
| `piece.peinture.olive` | Olive | Olive |
| `piece.peinture.poudre` | Bleu poudré | Powder blue |
| `piece.peinture.blanc` | Blanc | White |
| `piece.peinture.noir` | Noir | Black |
| `piece.peinture.rouge` | Rouge | Red |
| `piece.peinture.cobalt` | Cobalt | Cobalt |
| `piece.peinture.jaune` | Jaune | Yellow |
| `piece.peinture.sapin` | Vert sapin | Pine green |
| `piece.peinture.argent` | Argent | Silver |
| `piece.peinture.graphite` | Graphite | Graphite |
| `piece.peinture.bordeaux` | Bordeaux | Burgundy |
| `piece.peinture.violet` | Violet | Violet |
| `piece.peinture.turquoise` | Turquoise | Turquoise |
| `piece.peinture.rose` | Rose | Pink |
| `piece.peinture.citron` | Citron vert | Lime |
| `piece.peinture.corail` | Corail | Coral |
| `piece.peinture.bleunuit` | Bleu nuit | Midnight blue |
| `piece.peinture.or` | Or | Gold |
| `piece.finition.brillant` | Brillant | Gloss |
| `piece.finition.mat` | Mat | Matte |
| `piece.finition.metal` | Métallisé | Metallic |
| `piece.finition.nacre` | Nacré | Pearl |
| `piece.finition.chrome` | Satiné chromé | Satin chrome |
| `piece.deuxTons.aucun` | Une couleur | Single colour |
| `piece.deuxTons.toit` | Toit | Roof |
| `piece.deuxTons.capot` | Capot | Hood |
| `piece.deuxTons.bas` | Bas de caisse | Lower body |
| `piece.livree.aucune` | Aucune | None |
| `piece.livree.flammes` | Flammes | Flames |
| `piece.livree.damier` | Damier | Checkered |
| `piece.livree.degrade` | Dégradé | Gradient |
| `piece.livree.rallye` | Rallye | Rally |
| `piece.livree.camouflage` | Camouflage | Camouflage |
| `piece.livree.eclaboussures` | Éclaboussures | Splatter |
| `piece.livree.tigre` | Tigre | Tiger |
| `piece.livree.circuit` | Circuit néon | Neon circuit |
| `piece.livree.pixels` | Pixels | Pixels |
| `piece.livree.vagues` | Vagues | Waves |
| `piece.livree.eclairs` | Éclairs | Lightning |
| `piece.livree.vitesse` | Lignes de vitesse | Speed lines |
| `piece.zone.plaques` | Plaques | Plates |
| `piece.zone.portieres` | Portières | Doors |
| `piece.zone.capot` | Capot | Hood |
| `piece.zone.toit` | Toit | Roof |
| `piece.zone.aileron` | Aileron | Wing |
| `piece.taille.petit` | Petit | Small |
| `piece.taille.moyen` | Moyen | Medium |
| `piece.taille.grand` | Grand | Large |
| `piece.police.classique` | Classique | Classic |
| `piece.police.carree` | Carrée | Square |
| `piece.police.pochoir` | Pochoir | Stencil |
| `piece.roue.origine` | D'origine | Stock |
| `piece.roue.cinq` | Cinq branches | Five spoke |
| `piece.roue.branches` | À branches | Split spoke |
| `piece.roue.multi` | Multibranches | Multi spoke |
| `piece.roue.turbine` | Turbine | Turbine |
| `piece.roue.disque` | Flasque | Dish |
| `piece.roue.etoile` | Étoile | Star |
| `piece.roue.nervures` | Nervurées | Ribbed |
| `piece.janteFini.origine` | Brillante | Gloss |
| `piece.janteFini.mat` | Mate | Matte |
| `piece.janteFini.chrome` | Chromée | Chrome |
| `piece.janteFini.satine` | Satinée | Satin |
| `piece.aileron.origine` | D'origine | Stock |
| `piece.aileron.aucun` | Aucun | None |
| `piece.aileron.becquet` | Becquet | Lip spoiler |
| `piece.aileron.gt` | Aileron GT | GT wing |
| `piece.aileron.haut` | Aileron haut | High wing |
| `piece.lame.origine` | D'origine | Stock |
| `piece.lame.lame` | Lame avant | Front splitter |
| `piece.jupes.origine` | D'origine | Stock |
| `piece.jupes.jupes` | Jupes latérales | Side skirts |
| `piece.capot.origine` | D'origine | Stock |
| `piece.capot.prises` | Prises d'air | Hood scoops |
| `piece.echappement.origine` | D'origine | Stock |
| `piece.echappement.double` | Deux grosses sorties | Twin big pipes |
| `piece.echappement.quad` | Quatre sorties | Quad pipes |
| `piece.trainee.eclairs` | Éclairs | Lightning |
| `piece.trainee.arcenciel` | Arc-en-ciel | Rainbow |
| `piece.neon.aucun` | Aucun | None |
| `piece.neon.violet` | Violet | Purple |
| `piece.neon.cyan` | Cyan | Cyan |
| `piece.neon.bleu` | Bleu | Blue |
| `piece.neon.vert` | Vert | Green |
| `piece.neon.rose` | Rose | Pink |
| `piece.neon.jaune` | Jaune | Yellow |
| `piece.neon.orange` | Orange | Orange |
| `piece.neon.rouge` | Rouge | Red |
| `piece.neon.blanc` | Blanc | White |
| `piece.neon.arc` | Arc-en-ciel | Rainbow |
| `piece.neonMode.fixe` | Fixes | Steady |
| `piece.neonMode.pulse` | Pulsés | Pulsing |
| `piece.fumee.classique` | Classique | Classic |
| `piece.fumee.rose` | Rose | Pink |
| `piece.fumee.bleue` | Bleue | Blue |
| `piece.fumee.verte` | Verte | Green |
| `piece.fumee.violette` | Violette | Purple |
| `piece.fumee.jaune` | Jaune | Yellow |
| `piece.fumee.orange` | Orange | Orange |
| `piece.fumee.rouge` | Rouge | Red |
| `piece.fumee.cyan` | Cyan | Cyan |
| `piece.fumee.blanche` | Blanche | White |
| `piece.fumee.arc` | Arc-en-ciel | Rainbow |
| `piece.flammeStyle.goutte` | Goutte | Teardrop |
| `piece.flammeStyle.jet` | Jet | Jet |
| `piece.flammeStyle.torche` | Torche | Torch |
| `piece.flammeStyle.comete` | Comète | Comet |
| `piece.flammeStyle.plume` | Plume | Plume |
| `piece.arrivee.classique` | Classique | Classic |
| `piece.arrivee.confettis` | Confettis | Confetti |
| `piece.arrivee.feu` | Feu d'artifice | Fireworks |
| `piece.arrivee.eclair` | Éclair | Lightning |

### Podium du Salon (`podium.*`, `apps/web/src/catalogue.salon.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `podium.titre` | Salon {heure} · terminé | Room {heure} · over |
| `podium.aucun` | Personne n'a terminé de tour. | Nobody finished a lap. |
| `podium.indisponible` | Classement indisponible. | Leaderboard unavailable. |
| `podium.maPlace` | Ta place : {rang} sur {total} · {temps} | Your place: {rang} of {total} · {temps} |
| `podium.sansTemps` | Tu n'as pas de temps dans cette session. | You have no time in this session. |
| `podium.suivant` | Circuit suivant dans | Next track in |
| `podium.aria` | Résultats du Salon | Room results |

### Réglages (`reglages.*`, `apps/web/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `reglages.titre` | Réglages | Settings |
| `reglages.sections` | Sections des réglages | Settings sections |
| `reglages.onglet.graphics` | Graphismes | Graphics |
| `reglages.onglet.sound` | Son | Sound |
| `reglages.onglet.game` | Jeu | Game |
| `reglages.onglet.controls` | Commandes | Controls |
| `reglages.oui` | Oui | Yes |
| `reglages.non` | Non | No |
| `reglages.graphismes.nom` | Qualité graphique | Graphics quality |
| `reglages.graphismes.aide` | Ne change rien à la course : seulement l'image. En Auto, le jeu allège seul l'image si ça ralentit. | Never changes the race: only the picture. On Auto, the game lightens the picture by itself if it starts to lag. |
| `reglages.graphismes.auto` | Auto | Auto |
| `reglages.graphismes.economie` | Économie | Battery saver |
| `reglages.graphismes.equilibree` | Équilibrée | Balanced |
| `reglages.graphismes.maximale` | Maximale | Maximum |
| `reglages.graphismes.actuel` | Choisie pour cet appareil : {niveau}. | Picked for this device: {niveau}. |
| `reglages.graphismes.attente` | Appliqué à la fin de la course. | Applied when the race ends. |
| `reglages.graphismes.tropLourd` | Trop lourd pour cet appareil : Auto allégerait l'image. | Too heavy for this device: Auto would lighten the picture. |
| `reglages.bridage` | Ton appareil limite l'affichage à 30 images par seconde (économie d'énergie). Le jeu est plus fluide sans. | Your device is limiting the display to 30 frames per second (power saving). The game runs smoother without it. |
| `reglages.graphismes.detail.economie` | Décor simple, le plus fluide : pour les appareils modestes ou pour économiser la batterie. | Simple scenery, the smoothest: for modest devices or to save battery. |
| `reglages.graphismes.detail.equilibree` | Décor soigné et vivant : drapeaux, foule, nuages, reflets. | Polished, lively scenery: flags, crowd, clouds, reflections. |
| `reglages.graphismes.detail.maximale` | Tout ce que ton appareil supporte : ombres, brume, finitions. | Everything your device can handle: shadows, haze, finishing touches. |
| `reglages.particules.nom` | Particules | Particles |
| `reglages.particules.aide` | Fumée, poussière, étincelles, flammes, confettis. | Smoke, dust, sparks, flames, confetti. |
| `reglages.traces.nom` | Traces de pneus | Tyre marks |
| `reglages.secousses.nom` | Secousses de caméra | Camera shake |
| `reglages.secousses.aide` | Chocs, réceptions et vibreurs. | Hits, landings and kerbs. |
| `reglages.reduire.nom` | Réduire les effets | Reduce effects |
| `reglages.reduire.aide` | Ni secousses, ni flash, ni flou de vitesse. | No shake, no flash, no speed blur. |
| `reglages.sensation.nom` | Sensation de vitesse | Sense of speed |
| `reglages.sensation.aide` | Champ de vision qui s'ouvre, lignes de vitesse, vibration à très haute vitesse. | Widening field of view, speed lines, shaking at very high speed. |
| `reglages.sensation.off` | Aucune | None |
| `reglages.sensation.soft` | Douce | Soft |
| `reglages.sensation.normal` | Normale | Normal |
| `reglages.sensation.strong` | Forte | Strong |
| `reglages.ombres.nom` | Ombres | Shadows |
| `reglages.ombres.aide` | Ombres portées de la voiture (le jeu les retire seul si ça ralentit). | The car's cast shadow (the game drops it by itself if it starts to lag). |
| `reglages.son.muet.nom` | Muet | Mute |
| `reglages.son.muet.aide` | La touche {son} fait de même. | The {son} key does the same. |
| `reglages.son.avec` | Son | Sound |
| `reglages.son.volume` | Volume général | Master volume |
| `reglages.son.moteur` | Moteur | Engine |
| `reglages.son.effets.nom` | Effets | Effects |
| `reglages.son.effets.aide` | Crissements, roulement, vent, bruitages. | Skids, rolling, wind, sound effects. |
| `reglages.camera.nom` | Caméra par défaut | Default camera |
| `reglages.camera.aide` | Au départ ; la touche {camera} ou le bouton caméra la change aussi. | At the start; the {camera} key or the camera button changes it too. |
| `reglages.camera.proche` | Proche | Close |
| `reglages.camera.loin` | Loin | Far |
| `reglages.camera.capot` | Capot | Hood |
| `reglages.fantome.nom` | Fantôme affiché | Ghost shown |
| `reglages.fantome.aide` | Au prochain départ. Le premier et le joueur devant demandent le classement. | From the next start. The first and the driver ahead need the leaderboard. |
| `reglages.fantome.mine` | Mon record | My record |
| `reglages.fantome.first` | Le premier | The first |
| `reglages.fantome.ahead` | Le joueur devant | The driver ahead |
| `reglages.fantome.none` | Aucun | None |
| `reglages.classement.nom` | Classement en course | Leaderboard in the race |
| `reglages.classement.aide` | Affiché dans un coin ; la touche {classement} le replie. | Shown in a corner; the {classement} key folds it. |
| `reglages.temps.nom` | Temps intermédiaires | Split times |
| `reglages.temps.aide` | Ton temps à chaque point de contrôle, comparé au fantôme. | Your time at each checkpoint, against the ghost. |
| `reglages.unite.nom` | Unité de vitesse | Speed unit |
| `reglages.aide` | Comment jouer | How to play |
| `reglages.tutoriel` | Rejouer le tutoriel | Replay the tutorial |
| `reglages.langue.titre` | Langue | Language |
| `reglages.profil` | Mon profil Du Jour | My Du Jour profile |
| `reglages.mentions` | Mentions légales | Legal notice |
| `reglages.retours` | Un bug ? Une idée ? | Found a bug? Got an idea? |
| `reglages.reinit` | Rétablir les réglages par défaut | Reset settings to default |

### Revoir le meilleur tour (`revoir.*`, `apps/web/src/catalogue.salon.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `revoir.titre` | Rediffusion de {nom} — {temps} | Replay of {nom} — {temps} |
| `revoir.barre` | Lecture du tour | Lap playback |
| `revoir.progression` | Progression du tour | Lap progress |
| `revoir.pause` | Pause | Pause |
| `revoir.reprendre` | Reprendre | Resume |
| `revoir.retour` | Retour de {n} secondes | Back {n} seconds |
| `revoir.retourCourt` | −{n} s | −{n} s |
| `revoir.vitesse` | Vitesse {vitesse} | Speed {vitesse} |
| `revoir.vitesses` | Vitesse de lecture | Playback speed |
| `revoir.cameraActive` | Caméra : {nom} (C) | Camera: {nom} (C) |
| `revoir.cameras.proche` | proche | close |
| `revoir.cameras.loin` | loin | far |
| `revoir.cameras.capot` | capot | hood |
| `revoir.cameras.libre` | libre | free |
| `revoir.touches` | Espace ou {pause} : pause · ← : retour 5 s · → : avance 5 s · 1 2 3 4 : vitesse ¼ ½ 1 2 · {camera} : caméra (libre : glisser, molette) · {recommencer} : depuis le début | Space or {pause}: pause · ←: back 5 s · →: forward 5 s · 1 2 3 4: speed ¼ ½ 1 2 · {camera}: camera (free: drag, wheel) · {recommencer}: from the start |
| `revoir.arrivee.titre` | Rediffusion | Replay |
| `revoir.arrivee.rejouer` | Rejouer la rediffusion | Watch the replay again |
| `revoir.arrivee.courir` | Courir contre ce fantôme | Race this ghost |
| `revoir.arrivee.aide` | {recommencer} : rejouer la rediffusion | {recommencer}: watch the replay again |
| `revoir.arrivee.temps` | Temps de la rediffusion | Replay time |
| `revoir.illisible` | Rediffusion illisible : course normale | Replay unreadable: normal race |
| `revoir.aucune` | Aucun tour à revoir : course normale | No lap to watch: normal race |
| `revoir.premierNom` | le premier | the leader |

### Salon (`salon.*`, `apps/web/src/catalogue.salon.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `salon.titre` | Salon | Room |
| `salon.circuit` | Salon {heure} · {theme} | Room {heure} · {theme} |
| `salon.compte.legende` | Suivant dans | Next in |
| `salon.compte.derniere` | Dernière chance | Last chance |
| `salon.compte.joueurs` | one : {n} joueur · other : {n} joueurs | one : {n} player · other : {n} players |
| `salon.finale.derniere` | Dernière chance : plus de départ | Last chance: no more starts |
| `salon.circuit.indisponible` | Circuit indisponible, nouvel essai… | Track unavailable, trying again… |
| `salon.depasse` | {nom} t'a dépassé | {nom} passed you |
| `salon.attente` | En attente du premier temps de la session… | Waiting for the first time of the session… |
| `salon.fantomes.all` | tous les fantômes | all ghosts |
| `salon.fantomes.top` | les premiers seulement | top ghosts only |
| `salon.fantomes.off` | aucun fantôme | no ghosts |
| `salon.tonTour` | Ton tour | Your lap |
| `salon.premier` | premier : {nom} | first: {nom} |
| `salon.boot.sansServeur` | Le Salon a besoin du serveur | The Room needs the server |
| `salon.boot.sansSalon` | Le Salon a besoin du serveur (cette API n'a pas de Salon) | The Room needs the server (this API has no Room) |
| `salon.boot.injoignable` | Salon injoignable : {raison} | Room unreachable: {raison} |
| `salon.boot.circuit` | Le circuit de cette session n'a pas pu être préparé | This session's track couldn't be prepared |
| `salon.boot.repli` | {raison} : circuit du jour à la place | {raison}: today's track instead |
| `salon.classement.chargement` | Salon {heure} · classement en chargement… | Room {heure} · loading the leaderboard… |
| `salon.classement.vide` | Salon {heure} · personne n'a encore de temps | Room {heure} · no time yet |
| `salon.classement.titre` | Salon {heure} · {classes} · {presents} | Room {heure} · {classes} · {presents} |
| `salon.classement.classes` | one : {n} classé · other : {n} classés | one : {n} ranked · other : {n} ranked |
| `salon.classement.presents` | one : {n} présent · other : {n} présents | one : {n} here · other : {n} here |
| `salon.partage.titre` | Salon {heure} | Room {heure} |
| `salon.arrivee.titre` | Arrivée | Finish |
| `salon.arrivee.meilleur` | Meilleur tour de la session | Best lap of the session |
| `salon.arrivee.precedent` | Ton meilleur : {temps} ({ecart}) | Your best: {temps} ({ecart}) |
| `salon.arrivee.nonClassee` | Réglages modifiés : course non classée | Settings changed: run not ranked |
| `salon.arrivee.reprises` | one : {n} reprise au point de contrôle · other : {n} reprises au point de contrôle | one : {n} respawn at a checkpoint · other : {n} respawns at a checkpoint |
| `salon.arrivee.sansReprise` | Sans reprise | No respawn |
| `salon.arrivee.rang` | {rang} sur {total} | {rang} of {total} |
| `salon.arrivee.rangLegende` | Classement de la session | Session leaderboard |
| `salon.arrivee.tempsServeur` | temps du serveur : {temps} | server time: {temps} |
| `salon.arrivee.envoi` | Envoi au classement de la session… | Sending to the session leaderboard… |
| `salon.arrivee.tropTard` | Trop tard : cette session est terminée | Too late: this session is over |
| `salon.arrivee.pseudo` | Choisis ton pseudo pour entrer au classement du Salon | Pick a name to enter the Room leaderboard |
| `salon.arrivee.pseudoChamp` | Ton pseudo | Your name |
| `salon.arrivee.pseudoInvalide` | 1 à 20 caractères : lettres, chiffres, espace . _ ' - | 1 to 20 characters: letters, digits, space . _ ' - |
| `salon.arrivee.chargerCode` | Charger un code | Load a code |
| `salon.arrivee.rejouer` | Rejouer | Race again |
| `salon.arrivee.revoir` | Revoir le meilleur tour | Watch the best lap |
| `salon.arrivee.accueil` | Accueil de Track | Track home |
| `salon.arrivee.aide` | {recommencer} : rejouer · Tab : classement | {recommencer}: race again · Tab: leaderboard |
| `salon.arrivee.terminee` | Session terminée | Session over |
| `salon.arrivee.nonCompte` | Session terminée : tour non compté | Session over: lap not counted |
| `salon.robot.nom` | Robot {nom} | Bot {nom} |

### sauts (`sauts.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `sauts.index.aria` | Sauts et transitions | Jumps and transitions |
| `sauts.index.titre` | Sauts et transitions | Jumps and transitions |
| `sauts.index.intro` | Chaque élément se joue seul. Garde, retouche ou écarte : dis-le à l'agent. | Each element plays on its own. Keep, adjust or drop: tell the agent. |
| `sauts.index.sauts` | Sauts | Jumps |
| `sauts.index.transitions` | Transitions | Transitions |
| `sauts.index.miroir` | Miroir | Mirror |
| `sauts.index.parties` | Approche : {approche} · appel : {appel} · vol : {vol} · réception : {reception} · sortie : {sortie} · vitesse : {vitesse} | Approach: {approche} · take-off: {appel} · flight: {vol} · landing: {reception} · exit: {sortie} · speed: {vitesse} |
| `sauts.partie.droite` | ligne droite | straight |
| `sauts.partie.virage` | virage | corner |
| `sauts.partie.descente` | descente | downhill |
| `sauts.partie.chicane` | chicane | chicane |
| `sauts.partie.plat` | tremplin plat | flat kicker |
| `sauts.partie.devers` | tremplin en dévers | cambered kicker |
| `sauts.partie.bosse` | crête | crest |
| `sauts.partie.cuve` | bord de cuve | bowl lip |
| `sauts.partie.marche` | marche | step |
| `sauts.partie.axe` | dans l'axe | straight ahead |
| `sauts.partie.tournant` | tournant | turning |
| `sauts.partie.decalee` | décalée | offset |
| `sauts.partie.angle` | en angle | at an angle |
| `sauts.partie.basse` | plus basse | lower |
| `sauts.partie.haute` | plus haute | higher |
| `sauts.partie.surface` | autre revêtement | other surface |
| `sauts.partie.etroite` | plus étroite | narrower |
| `sauts.partie.boost` | plaque | boost pad |
| `sauts.partie.elan` | élan | momentum |

### teinte (`teinte.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `teinte.auto` | Auto | Auto |
| `teinte.creme` | Crème | Cream |
| `teinte.asphalte` | Asphalte | Asphalt |
| `teinte.lagon` | Lagon | Lagoon |

### Thèmes (`theme.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.stade` | Stade | Stadium |
| `theme.rallye` | Rallye | Rally |
| `theme.banquise` | Banquise | Ice floe |
| `theme.nuit` | Nuit | Night |
| `theme.campagne` | Campagne | Countryside |
| `theme.canyon` | Canyon | Canyon |
| `theme.col` | Col alpin | Mountain pass |
| `theme.ville` | Ville | City |
| `theme.lagon` | Lagon | Lagoon |
| `theme.volcan` | Volcan | Volcano |

### tutoriel (`tutoriel.*`, `apps/web/src/catalogue.course.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tutoriel.titre` | Tutoriel | Tutorial |
| `tutoriel.etapes.aria` | Consigne {n} sur {total} | Step {n} of {total} |
| `tutoriel.passer` | Passer le tutoriel | Skip tutorial |
| `tutoriel.accelerer.titre` | Maintiens pour accélérer | Hold to accelerate |
| `tutoriel.accelerer.clavier` | Garde {accelerer} enfoncé. | Keep {accelerer} pressed. |
| `tutoriel.accelerer.tactile` | Garde le pouce sur GAZ, en bas à droite. | Keep your thumb on GAS, bottom right. |
| `tutoriel.accelerer.manette` | Garde {m_accelerer} enfoncé. | Keep {m_accelerer} pressed. |
| `tutoriel.tourner.titre` | Tourne dans le virage | Steer into the turn |
| `tutoriel.tourner.clavier` | {gauche} pour la gauche, {droite} pour la droite. | {gauche} for left, {droite} for right. |
| `tutoriel.tourner.tactile` | Gauche et droite : les flèches du côté de la direction. | Left and right: the arrows on the steering side. |
| `tutoriel.tourner.manette` | Le stick gauche pour tourner. | Use the left stick to steer. |
| `tutoriel.pointDePassage.titre` | Passe le point de passage | Go through the checkpoint |
| `tutoriel.pointDePassage.texte` | Ton temps y est comparé à ton record. | Your time there is compared to your best. |
| `tutoriel.turbo.titre` | Prends la plaque turbo | Hit the boost pad |
| `tutoriel.turbo.texte` | Roule dessus : elle te propulse. | Drive over it: it launches you. |
| `tutoriel.freiner.titre` | Freine avant l'épingle | Brake before the hairpin |
| `tutoriel.freiner.clavier` | {freiner} pour freiner, puis tourne. | {freiner} to brake, then steer. |
| `tutoriel.freiner.tactile` | FREIN, en bas à droite, puis tourne. | BRAKE, bottom right, then steer. |
| `tutoriel.freiner.manette` | {m_freiner} pour freiner, puis tourne. | {m_freiner} to brake, then steer. |
| `tutoriel.revenir.titre` | Reviens au point de passage | Back to the checkpoint |
| `tutoriel.revenir.clavier` | Sorti de piste ou coincé ? {point} te ramène au dernier. | Off the track or stuck? {point} takes you back to the last one. |
| `tutoriel.revenir.tactile` | Sorti de piste ou coincé ? Le drapeau, en haut à gauche, te ramène au dernier. | Off the track or stuck? The flag, top left, takes you back to the last one. |
| `tutoriel.revenir.manette` | Sorti de piste ou coincé ? {m_point} te ramène au dernier. | Off the track or stuck? {m_point} takes you back to the last one. |
| `tutoriel.finir.titre` | Franchis l'arrivée | Cross the finish line |
| `tutoriel.finir.texte` | Plus que la ligne : fonce ! | Just the line left: go for it! |
| `tutoriel.fin.titre` | Prêt à courir ! | You're ready! |
| `tutoriel.fin.texte` | Tu connais les commandes : le circuit du jour t'attend, le même pour tout le monde. | You know the controls: today's track is waiting, the same for everyone. |
| `tutoriel.fin.jour` | Courir le circuit du jour | Race today's track |
| `tutoriel.fin.rejouer` | Rejouer le tutoriel | Replay the tutorial |

### voiture (`voiture.*`, `apps/web/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `voiture.civile.nom` | Sparrow | Sparrow |
| `voiture.evolution.nom` | Weasel | Weasel |
| `voiture.gt.nom` | Moray | Moray |
| `voiture.proto.nom` | Dragonfly | Dragonfly |
| `voiture.fourgon.nom` | Pelican | Pelican |
| `voiture.rallye.nom` | Badger | Badger |
| `voiture.roadster.nom` | Gecko | Gecko |
| `voiture.pickup.nom` | Armadillo | Armadillo |
| `voiture.muscle.nom` | Boar | Boar |
| `voiture.monoplace.nom` | Sailfish | Sailfish |
| `voiture.civile.description` | Compacte cinq portes, hayon, petit becquet. À toi dès le premier jour. | Five-door hatchback with a small spoiler. Yours from day one. |
| `voiture.evolution.description` | Coupé trapu : passages de roue larges, aileron sur deux jambes, quatre phares ronds. | Stocky coupé: wide arches, a wing on two legs, four round headlights. |
| `voiture.gt.description` | GT basse et large : capot long, grand aileron sur cols de cygne. | Low, wide GT: long bonnet, big swan-neck wing. |
| `voiture.proto.description` | Prototype d'endurance : bulle étroite, ailes détachées, dérive. | Endurance prototype: narrow bubble, separate wings, a fin. |
| `voiture.fourgon.description` | Fourgonnette de livraison d'autrefois : ailes séparées, gros phares ronds, flanc plein pour la livrée. | Old-style delivery van: separate wings, big round headlights, a whole side for the livery. |
| `voiture.rallye.description` | Compacte de rallye : haute, élargie, bavettes, rampe de quatre phares, grand becquet. | Rally hatchback: tall, widened, mud flaps, four-light pod, big spoiler. |
| `voiture.roadster.description` | Roadster deux places, découvert : sièges crème, pare-brise bas, arceau. | Open two-seater roadster: cream seats, low windscreen, roll hoop. |
| `voiture.pickup.description` | Pick-up tout-terrain : benne ouverte, caisse haute, pare-buffle, arceau. | Off-road pickup: open bed, high body, bull bar, roll bar. |
| `voiture.muscle.description` | Muscle car : capot très long à écope, arrière court en queue de canard. | Muscle car: very long bonnet with a scoop, short ducktail rear. |
| `voiture.monoplace.description` | Monoplace carénée : nez pointu, roues à demi apparentes, grande dérive dorsale. | Streamlined single-seater: pointed nose, half-exposed wheels, tall dorsal fin. |

## Jump

### Accueil (`accueil.*`, `apps/jump/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.aria` | Accueil de Jump | Jump home |
| `accueil.mecanique` | Aujourd'hui : {mecanique} | Today: {mecanique} |
| `accueil.niveau` | Niveau {numero} · {theme} | Level {numero} · {theme} |
| `accueil.niveauDate` | Niveau du {date} · {theme} | Level of {date} · {theme} |
| `accueil.accroche` | Un niveau de plateformes par jour, le même pour tous. | One platform level a day, the same for everyone. |
| `accueil.record.legende` | Ton record | Your best |
| `accueil.record.pasEncore` | Pas encore | Not yet |
| `accueil.record.vise` | {medaille} à {temps} | {medaille} at {temps} |
| `accueil.record.auteurBattu` | Temps de l'auteur battu | Author time beaten |
| `accueil.serie.legende` | Série Jump | Jump streak |
| `accueil.serie.jours` | one : {n} jour · other : {n} jours | one : {n} day · other : {n} days |
| `accueil.serie.medailles` | one : {n} médaille · other : {n} médailles | one : {n} medal · other : {n} medals |
| `accueil.jouer` | JOUER | PLAY |
| `accueil.continuer` | CONTINUER | CONTINUE |
| `accueil.rejouer` | REJOUER | PLAY AGAIN |
| `accueil.archives` | Archives | Archives |
| `accueil.aide` | Comment jouer | How to play |
| `accueil.reglages` | Réglages | Settings |
| `accueil.carnage.morts` | one : {total} mort · other : {total} morts | one : {total} death · other : {total} deaths |
| `accueil.carnage.tous` | aujourd'hui, tous joueurs | today, all players |
| `accueil.carnage.aucun` | Personne n'est encore mort aujourd'hui. Ça ne va pas durer. | Nobody has died yet today. That won't last. |
| `accueil.carnage.voir` | Voir le carnage | Watch the carnage |
| `accueil.classement.titre` | Classement du jour | Today's leaderboard |
| `accueil.classement.tout` | Tout le classement › | Full leaderboard › |
| `accueil.classement.vide` | Personne n'est encore classé. La place est chaude. | Nobody's ranked yet. The seat is warm. |
| `accueil.prochain` | Prochain niveau dans {temps} | Next level in {temps} |
| `accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `accueil.etat.pasJoue` | Pas encore joué | Not played yet |
| `accueil.etat.enCours` | Pas encore d'arrivée · {morts} · {essais} | No finish yet · {morts} · {essais} |
| `accueil.etat.fini` | {medaille}Meilleur : {temps} · {morts} | {medaille}Best: {temps} · {morts} |

### Aperçu de partage (quand on colle le lien) (`apercu.*`, `apps/jump/src/catalogue.apercu.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `apercu.titre` | Jump — Du Jour | Jump — Du Jour |
| `apercu.description` | Un niveau par jour, le même pour tous. Les scies tournent déjà. Tu vas mourir. Beaucoup. | One level a day, the same for everyone. The saws are already spinning. You will die. A lot. |
| `apercu.image` | L'étiquette jaune de Jump : JUMP, le petit personnage carré et une scie. | The yellow Jump label: JUMP, the little square character and a saw. |

### Archives (`archives.*`, `apps/jump/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `archives.aria` | Archives | Archives |
| `archives.titre` | ARCHIVES | ARCHIVES |
| `archives.intro` | Les niveaux des jours passés : rejouables, jamais classés. Ta série ne bouge pas. | Past days' levels: replayable, never ranked. Your streak doesn't move. |
| `archives.vide` | Pas encore d'archives : elles commencent le lendemain du niveau n° 1. | No archives yet: they start the day after level #1. |
| `archives.sousTitre` | {date} · {theme} | {date} · {theme} |
| `archives.pasJoue` | pas joué | not played |
| `archives.pasArrivee` | pas d'arrivée · {morts} | no finish · {morts} |

### Arrivée (`arrivee.*`, `apps/jump/src/catalogue.arrivee.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `arrivee.aria` | Arrivée | Finish |
| `arrivee.titre` | ARRIVÉE ! | FINISH! |
| `arrivee.mode.archive` | Archive du {date} : ne compte pas dans ta série | Archive of {date}: doesn't count for your streak |
| `arrivee.mode.futur` | À venir (aperçu) : ne compte pas dans ta série | Upcoming (preview): doesn't count for your streak |
| `arrivee.morts` | one : mort · other : morts | one : death · other : deaths |
| `arrivee.medaille.author` | Temps de l'auteur battu ! | Author time beaten! |
| `arrivee.medaille.gold` | Médaille d'or | Gold medal |
| `arrivee.medaille.silver` | Médaille d'argent | Silver medal |
| `arrivee.medaille.bronze` | Médaille de bronze | Bronze medal |
| `arrivee.medaille.aucune` | Pas de médaille | No medal |
| `arrivee.encore.author` | Encore {ecart} pour le Diamant | {ecart} from Diamond |
| `arrivee.encore.gold` | Encore {ecart} pour l'Or | {ecart} from Gold |
| `arrivee.encore.silver` | Encore {ecart} pour l'Argent | {ecart} from Silver |
| `arrivee.encore.bronze` | Encore {ecart} pour le Bronze | {ecart} from Bronze |
| `arrivee.echelle` | Les quatre médailles | The four medals |
| `arrivee.echelle.eue` | obtenue | earned |
| `arrivee.echelle.viser` | à viser | next |
| `arrivee.record` | Nouveau record du jour ! | New best of the day! |
| `arrivee.meilleur` | Meilleur du jour : {temps} | Today's best: {temps} |
| `arrivee.classement` | Classement du jour | Today's leaderboard |
| `arrivee.rejouer` | REJOUER | PLAY AGAIN |
| `arrivee.carnage` | Voir le carnage | Watch the carnage |
| `arrivee.partager` | Partager | Share |
| `arrivee.toutLeMonde` | Le carnage de tout le monde | Everyone's carnage |
| `arrivee.premier` | Regarder le premier ({nom}) | Watch first place ({nom}) |
| `arrivee.accueil` | Accueil de Jump | Jump home |
| `arrivee.classementTout` | Tout le classement › | Full leaderboard › |
| `arrivee.legendeSuite` | Il te reste aujourd'hui | Still to play today |
| `arrivee.sansFaute` | Essai sans faute | Flawless run |
| `arrivee.mortsEssai` | {morts} dans cet essai | {morts} in this run |
| `arrivee.jour` | {morts} aujourd'hui · {essais} | {morts} today · {essais} |
| `arrivee.serie.jour` | Série : {jours} | Streak: {jours} |
| `arrivee.serie.archive` | Archive : ne compte pas dans ta série | Archive: doesn't count for your streak |
| `arrivee.serie.apercu` | Aperçu : ne compte pas dans ta série | Preview: doesn't count for your streak |
| `arrivee.pseudo` | Ton pseudo | Your name |
| `arrivee.pseudo.ok` | OK | OK |
| `arrivee.partage.ok` | Partagé | Shared |
| `arrivee.partage.copie` | Copié dans le presse-papiers | Copied to the clipboard |
| `arrivee.partage.echec` | Copie impossible : sélectionne le texte ci-dessous | Couldn't copy: select the text below |
| `arrivee.aideClavier` | {recommencer} : rejouer | {recommencer}: play again |
| `arrivee.phrase.zero` | Zéro mort. On va vérifier que tu n'as pas triché. | Zero deaths. We'll be checking for cheats. |
| `arrivee.phrase.peu` | one : Une seule mort. Les pics sont vexés. · other : {morts} morts. Presque propre. Presque. | one : One death. The spikes are offended. · other : {morts} deaths. Almost clean. Almost. |
| `arrivee.phrase.moyen` | {morts} morts. Le niveau commence à te connaître. | {morts} deaths. The level is starting to know you. |
| `arrivee.phrase.beaucoup` | {morts} morts. La scie te remercie pour ta fidélité. | {morts} deaths. The saw thanks you for your loyalty. |
| `arrivee.phrase.carnage` | {morts} morts. À ce stade, c'est toi le décor. | {morts} deaths. At this point, you're part of the scenery. |

### Bandeaux (`bandeau.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bandeau.aria` | Arrivée | Finish |
| `bandeau.arrivee` | Arrivée ! | Finish! |
| `bandeau.rediffusion` | Rediffusion | Replay |
| `bandeau.solution` | Solution | Solution |
| `bandeau.rediffAuteur` | Rediffusion de l'auteur | Author's replay |
| `bandeau.rediffPremier` | Rediffusion du premier : {nom} | First place's replay: {nom} |
| `bandeau.essaiTitre` | Arrivée · essai {theme} | Finish · {theme} trial |
| `bandeau.essaiRef` | Essai du thème {theme} : rien n'est enregistré · Temps de l'auteur : {temps} | {theme} theme trial: nothing is saved · Author time: {temps} |
| `bandeau.sansMedaille` | Pas de médaille (bronze : {temps}) | No medal (bronze: {temps}) |
| `bandeau.medailleAuteur` | {medaille} · Temps de l'auteur : {auteur} | {medaille} · Author time: {auteur} |
| `bandeau.solutionRef` | Solution : {temps} | Solution: {temps} |
| `bandeau.solutionCouloir` | Solution : {temps} (couloir compris) | Solution: {temps} (run-up included) |
| `bandeau.solutionAucune` | Solution : — | Solution: — |
| `bandeau.meilleur` | Meilleur du jour : {temps} | Today's best: {temps} |
| `bandeau.meilleurAucun` | Meilleur du jour : — | Today's best: — |
| `bandeau.meilleurModifie` | Meilleur : — (réglages modifiés) | Best: — (tuned settings) |
| `bandeau.morts` | Morts : {n} · {essai} | Deaths: {n} · {essai} |
| `bandeau.sansFaute` | essai sans faute | flawless run |
| `bandeau.mortsEssai` | {n} dans cet essai | {n} in this run |
| `bandeau.recommencer` | Recommencer | Restart |
| `bandeau.suivant` | Morceau suivant | Next piece |
| `bandeau.aide` | {recommencer}, ou touche le bandeau | {recommencer}, or tap the banner |

### Cadre des écrans (`cadre.*`, `apps/jump/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `cadre.retourJump` | Retour à l'accueil de Jump | Back to Jump's home |

### Carnage (`carnage.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `carnage.titre` | CARNAGE | CARNAGE |
| `carnage.vies` | one : {n} vie · other : {n} vies | one : {n} life · other : {n} lives |
| `carnage.arrivees` | one : {n} arrivée · other : {n} arrivées | one : {n} finish · other : {n} finishes |
| `carnage.joueurs` | one : {n} joueur · other : {n} joueurs | one : {n} player · other : {n} players |
| `carnage.compteur` | {vies} · {arrivees} | {vies} · {arrivees} |
| `carnage.toutLeMonde` | {vies} de {joueurs} | {vies} from {joueurs} |
| `carnage.vague` | VAGUE | WAVE |
| `carnage.vagueValeur` | {n} / {total} | {n} / {total} |
| `carnage.vagueAria` | Vague {n} sur {total} | Wave {n} of {total} |
| `carnage.precedente` | Vague précédente | Previous wave |
| `carnage.suivante` | Vague suivante | Next wave |
| `carnage.pause` | Pause | Pause |
| `carnage.lecture` | Reprendre la lecture | Resume playback |
| `carnage.avancement` | Avancement : vague {n} sur {total} | Progress: wave {n} of {total} |
| `carnage.fermer` | Fermer | Close |
| `carnage.aide` | Une commande pour passer | Any input to skip |

### Classement (`classement.*`, `apps/jump/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `classement.aria` | Classement du jour | Today's leaderboard |
| `classement.titre` | CLASSEMENT | LEADERBOARD |
| `classement.sousTitre` | {theme} · {classes} | {theme} · {classes} |
| `classement.col.rang` | # | # |
| `classement.col.pseudo` | Pseudo | Name |
| `classement.col.medaille` | Médaille | Medal |
| `classement.col.temps` | Temps | Time |
| `classement.toi` | Toi | You |
| `classement.sansMedaille` | Pas de médaille | No medal |
| `classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody's ranked today yet. |
| `classement.course` | Voir la course du n° 1 | Watch #1's run |
| `classement.course.aria` | Voir la course du n° 1 : {nom} | Watch #1's run: {nom} |
| `classement.sansServeur` | Le classement a besoin du serveur. | The leaderboard needs the server. |

### Commandes (`commandes.*`, `apps/jump/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.clavier.courir` | {gauche} · {droite} : courir | {gauche} · {droite}: run |
| `commandes.clavier.sauter` | {sauter} : sauter | {sauter}: jump |
| `commandes.clavier.reprendre` | {reprendre} : dernier point de passage | {reprendre}: last checkpoint |
| `commandes.clavier.recommencer` | {recommencer} : recommencer à zéro | {recommencer}: start over from zero |
| `commandes.clavier.pause` | Échap ou {pause} : pause | Esc or {pause}: pause |
| `commandes.clavier.fantome` | {fantome} : fantôme | {fantome}: ghost |
| `commandes.manette.courir` | Courir | Run |
| `commandes.fixe.stick` | Stick · croix | Stick · D-pad |
| `commandes.action.gauche` | Aller à gauche | Move left |
| `commandes.action.droite` | Aller à droite | Move right |
| `commandes.action.sauter` | Sauter | Jump |
| `commandes.action.reprendre` | Dernier point de passage | Last checkpoint |
| `commandes.action.recommencer` | Recommencer à zéro | Start over from zero |
| `commandes.action.pause` | Pause | Pause |
| `commandes.action.fantome` | Fantôme suivant | Next ghost |
| `commandes.action.passer` | Passer le tutoriel | Skip tutorial |
| `commandes.manette.sauter` | {m_sauter} : sauter | {m_sauter}: jump |
| `commandes.manette.reprendre` | {m_reprendre} : dernier point de passage | {m_reprendre}: last checkpoint |
| `commandes.manette.recommencer` | {m_recommencer} : recommencer à zéro | {m_recommencer}: start over from zero |
| `commandes.manette.pause` | Start : pause | Start: pause |
| `commandes.tactile.direction` | Gauche et droite : en bas à gauche | Left and right: bottom left |
| `commandes.tactile.saut` | SAUT : en bas à droite | JUMP: bottom right |
| `commandes.tactile.pause` | En haut à gauche : pause, dernier point de passage, recommencer | Top left: pause, last checkpoint, start over |

### Commandes tactiles (`tactile.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tactile.gauche` | Gauche | Left |
| `tactile.droite` | Droite | Right |
| `tactile.saut` | SAUT | JUMP |
| `tactile.saut.aria` | Saut | Jump |
| `tactile.pointDePassage` | Reprendre au dernier point de passage | Back to the last checkpoint |
| `tactile.depart` | Recommencer à zéro | Start over from zero |
| `tactile.zone.bande` | bande | band |

### Comment jouer (`aide.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.aria` | Comment jouer | How to play |
| `aide.titre` | COMMENT JOUER | HOW TO PLAY |
| `aide.point1` | Va jusqu'au drapeau. Le chrono part à ta première commande. | Get to the flag. The clock starts with your first move. |
| `aide.point2` | Tu vas mourir. C'est gratuit : on repart aussitôt, depuis le dernier fanion — ou de zéro avant le premier. | You'll die. It's free: you're back at once, at the last checkpoint flag — or from zero before the first one. |
| `aide.point3` | Tiens le saut pour monter plus haut. Contre un mur, saute : tu rebondis. | Hold jump to go higher. Against a wall, jump: you bounce off. |
| `aide.point4` | Un mur marqué (rayé) t'accroche : tu y glisses lentement, le temps de viser, puis tu rebondis. | A marked (striped) wall grips you: you slide down it slowly, with time to aim, then bounce off. |
| `aide.point5` | Traverse un portique : le plafond devient ton sol, tout se joue la tête en bas. Un second portique te rend le sol. | Run through a gate: the ceiling becomes your floor and everything plays upside down. A second gate gives you the floor back. |
| `aide.parti` | C'est parti | Let's go |
| `aide.tutoriel` | Essayer le tutoriel | Try the tutorial |
| `aide.schema.legende` | À gauche, la direction ; à droite, le saut. Le milieu de l'écran reste au jeu. | Left side: direction. Right side: jump. The middle of the screen belongs to the game. |
| `aide.zone.libre` | le jeu | the game |
| `aide.course` | {pause} : pause · Échap : quitter | {pause}: pause · Esc: quit |

### Course (surimpressions) (`course.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `course.titre` | COURSE DU N° 1 | #1'S RUN |
| `course.joueur` | {nom} · {morts} | {nom} · {morts} |
| `course.morts` | one : {total} mort · other : {total} morts | one : {total} death · other : {total} deaths |
| `course.chrono` | CHRONO | TIME |
| `course.chronoAria` | {nom} : {temps}, {morts} | {nom}: {temps}, {morts} |
| `course.avancement` | Avancement de la course : {pc} % | Run progress: {pc}% |
| `course.vitesse` | Vitesse : ×{x} | Speed: ×{x} |
| `course.quitter` | Retour au classement | Back to leaderboard |

### decompte (`decompte.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `decompte.partez` | Partez ! | Go! |

### Erreurs (`erreur.*`, `apps/jump/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `erreur.local.reseau` | Classement indisponible | Leaderboard unavailable |
| `erreur.local.trop_envois` | Trop d'envois : nouvel essai dans un moment. | Too many submissions: trying again in a moment. |
| `erreur.local.version` | Une nouvelle version du jeu est disponible : recharge la page pour être classé. | A new version of the game is out: reload the page to get ranked. |
| `erreur.local.network` | Le serveur ne répond pas. | The server isn't answering. |
| `erreur.local.timeout` | Le serveur met trop de temps à répondre. | The server is taking too long to answer. |
| `erreur.local.inconnue` | Quelque chose n'a pas marché. Réessaie plus tard. | Something went wrong. Try again later. |

### Fantômes (`fantome.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fantome.bouton` | Fantôme : {nom} | Ghost: {nom} |
| `fantome.nom.mien` | le tien | yours |
| `fantome.nom.premier` | le premier | first place |
| `fantome.nom.aucun` | aucun | none |
| `fantome.premier` | {nom} · {rang} | {nom} · {rang} |

### fx (`fx.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fx.record` | NOUVEAU RECORD ! | NEW RECORD! |
| `fx.arrivee` | ARRIVÉE ! | FINISH! |
| `fx.serie` | {n} d'affilée ! | {n} in a row! |
| `fx.mort.pic` | Pics ! | Spikes! |
| `fx.mort.scie` | Scie ! | Saw! |
| `fx.mort.chute` | Chute ! | Fall! |
| `fx.mort.presse` | Écrasé ! | Crushed! |
| `fx.mort.stalactite` | Glace ! | Ice! |
| `fx.mort.laser` | Laser ! | Laser! |
| `fx.mort.boulet` | Boulet ! | Cannonball! |
| `fx.mort.ennemi` | Aïe ! | Ouch! |
| `fx.mort.dard` | Boule de feu ! | Fireball! |
| `fx.mort.scorpion` | Piqué ! | Stung! |
| `fx.mort.volant` | Percuté ! | Swooped! |
| `fx.mort.sauteur` | Aplati ! | Squished! |
| `fx.mort.epineux` | Ça pique ! | Prickly! |
| `fx.mort.rocher` | Roulé dessus ! | Rolled over! |
| `fx.mort.sable` | Englouti ! | Swallowed! |

### Jour (`jour.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `jour.titre` | Jump {numero} | Jump {numero} |
| `jour.archive` | archive du {date} | archive of {date} |
| `jour.futur` | à venir ({date}) | upcoming ({date}) |
| `jour.essai` | essai de thème ({date}) : rien n'est enregistré | theme trial ({date}): nothing is saved |
| `jour.apercu` | aperçu | preview |
| `jour.refuse` | Ce niveau n'est pas encore sorti | This level isn't out yet |
| `jour.nouveau` | Nouveau niveau disponible : recommence pour l'ouvrir | New level out: restart to open it |

### Ligne à partager (`lignePartage.*`, `apps/jump/src/catalogue.arrivee.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `lignePartage.titre` | Du Jour · Jump #{numero} | Du Jour · Jump #{numero} |
| `lignePartage.titreSansNumero` | Du Jour · Jump {date} | Du Jour · Jump {date} |
| `lignePartage.archive` | (archive) | (archive) |
| `lignePartage.futur` | (à venir) | (upcoming) |

### mecanique (`mecanique.*`, `apps/jump/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mecanique.mobile` | plateformes mobiles | moving platforms |
| `mecanique.mural` | saut mural | wall jumps |
| `mecanique.gravite` | gravité | gravity |
| `mecanique.canon` | canons et patrouilleurs | cannons and patrollers |
| `mecanique.ennemi` | nouveaux ennemis | new enemies |
| `mecanique.danger` | dangers du thème | theme hazards |

### menu (`menu.*`, `apps/jump/src/catalogue.accueil.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `menu.aria` | Menu principal de Daily Jump | Daily Jump main menu |
| `menu.titre` | Daily Jump | Daily Jump |
| `menu.heros.nom` | Jumpy | Jumpy |
| `menu.heros.aide` | Touche-moi pour sauter | Tap me to jump |
| `menu.campagne` | Campagne | Campaign |
| `menu.campagne.etat` | Monde {monde} · niveau {niveau}/8 | World {monde} · level {niveau}/8 |
| `menu.campagne.fini` | Terminée · {n} / 48 | Complete · {n} / 48 |
| `menu.campagne.debut` | 6 mondes · 48 niveaux | 6 worlds · 48 levels |
| `menu.jour` | Défi du jour | Daily Challenge |
| `menu.carnage` | Carnage | Carnage |
| `menu.carnage.etat` | one : {total} mort aujourd'hui · other : {total} morts aujourd'hui | one : {total} death today · other : {total} deaths today |
| `menu.carnage.verrou` | Après ton arrivée du jour | Unlocks after today's finish |
| `menu.retour` | Menu | Menu |
| `menu.pret` | Direction le menu ! | On to the menu! |
| `menu.dujour.aria` | Menu de Jump | Jump menu |
| `menu.dujour.titre.haut` | Du Jour | Du Jour |
| `menu.dujour.titre.nom` | Jump | Jump |
| `menu.dujour.classement` | Classement | Leaderboard |

### Messages courts (`toast.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `toast.pointDePassage` | Point de passage | Checkpoint |
| `toast.finDemo` | Fin de la démonstration | End of the demo |
| `toast.demoEssai` | Démonstration : seulement sur ?scenario=essai ou sur un niveau du jour | Demo: only on ?scenario=essai or on a daily level |
| `toast.rediffAuteur` | Rediffusion de l'auteur | Author's replay |
| `toast.pasDeSolution` | Pas de solution stockée pour ce morceau | No stored solution for this piece |
| `toast.solution` | Solution du morceau | Piece solution |
| `toast.pasDeMeilleur` | Pas encore de meilleur essai aujourd'hui : à toi de jouer | No best run today yet: your turn |
| `toast.personneClasse` | Personne n'est encore classé ce jour-là : à toi de jouer | Nobody's ranked that day yet: your turn |
| `toast.premierIndisponible` | Fantôme du premier indisponible : à toi de jouer | First place's ghost unavailable: your turn |
| `toast.rediffPremier` | Rediffusion de {nom}, premier du jour | Replay of {nom}, today's first |
| `toast.rediffMeilleur` | Rediffusion de ton meilleur essai | Replay of your best run |

### Mots communs (`commun.*`, `apps/jump/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commun.morts` | one : {n} mort · other : {n} morts | one : {n} death · other : {n} deaths |
| `commun.essais` | one : {n} essai · other : {n} essais | one : {n} attempt · other : {n} attempts |
| `commun.oui` | Oui | On |
| `commun.non` | Non | Off |
| `commun.montrer` | Montrer | Show |
| `commun.cacher` | Cacher | Hide |
| `commun.citation` | « {texte} » | “{texte}” |
| `commun.recharger` | Recharger | Reload |
| `commun.version` | sim v{sim} · {jour} | sim v{sim} · {jour} |
| `commun.versionDebug` | Jump · sim v{sim} · {jour} | Jump · sim v{sim} · {jour} |

### Outils (`outil.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `outil.module` | {id} · variante {variante} · {entree} | {id} · variant {variante} · {entree} |
| `outil.module.solution` | Solution · {id} · variante {variante} · {entree} | Solution · {id} · variant {variante} · {entree} |
| `outil.entree.elan` | élan | run-up |
| `outil.entree.arret` | arrêt | standing |

### Page (titre, chargement) (`page.*`, `apps/jump/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Jump — Du Jour | Jump — Du Jour |
| `page.description` | Jump : un niveau de plateformes court et brutal par jour, le même pour tout le monde. Tu vas mourir. Beaucoup. | Jump: one short, brutal platform level a day, the same for everyone. You will die. A lot. |
| `page.preparation` | Préparation du niveau… | Building the level… |
| `page.sansWebgl` | WebGL n'est pas disponible dans ce navigateur : Jump ne peut pas s'afficher. | WebGL isn't available in this browser: Jump can't be shown. |

### Partie (surimpressions) (`hud.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.aria` | Partie en cours | Game in progress |
| `hud.pause.aria` | Pause | Pause |
| `hud.astuces` | {reprendre} : point de passage · {recommencer} : recommencer · {fantome} : fantôme · {pause} : pause | {reprendre}: checkpoint · {recommencer}: restart · {fantome}: ghost · {pause}: pause |
| `hud.pc.aria` | Point de passage {pc} sur {total} | Checkpoint {pc} of {total} |
| `hud.ecart.aria` | Écart avec ton record : {ecart} | Gap to your best: {ecart} |
| `hud.objectif.aria` | Médaille visée : {medaille}, {temps} | Target medal: {medaille}, {temps} |
| `hud.objectif.auteurBattu` | Diamant obtenu | Diamond earned |
| `hud.mode.archive` | Archive | Archive |
| `hud.mode.essai` | Essai · {theme} | Trial · {theme} |
| `hud.reglagesModifies` | réglages modifiés : rien n'est enregistré | tuned settings: nothing is saved |
| `hud.gear.aria` | Réglages du personnage | Character settings |
| `hud.tourner` | Tourne ton téléphone : Jump se joue mieux en paysage | Turn your phone: Jump plays better in landscape |

### Pause (`pause.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `pause.aria` | Pause | Pause |
| `pause.titre` | PAUSE | PAUSE |
| `pause.etat` | {morts} · point {pc} | {morts} · checkpoint {pc} |
| `pause.reprendre` | REPRENDRE | RESUME |
| `pause.recommencer` | Recommencer à zéro | Start over from zero |
| `pause.pointDePassage` | Depuis le point de passage | From the checkpoint |
| `pause.son.oui` | Son : oui | Sound: on |
| `pause.son.non` | Son : non | Sound: off |
| `pause.reglages` | Réglages | Settings |
| `pause.aide` | Comment jouer | How to play |
| `pause.accueil` | Accueil de Jump | Jump home |
| `pause.mentions` | Mentions légales | Legal notice |
| `pause.retours` | Un bug ? Une idée ? | Found a bug? Got an idea? |

### Rang (`rang.*`, `apps/jump/src/catalogue.arrivee.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `rang.sur` | {rang} sur {total} | {rang} of {total} |
| `rang.classes` | one : {total} classé · other : {total} classés | one : {total} ranked · other : {total} ranked |
| `rang.titre` | Classement du jour | Today's leaderboard |
| `rang.titreFige` | Classement figé du {date} | Final leaderboard of {date} |
| `rang.indisponible` | Classement indisponible | Leaderboard unavailable |
| `rang.chargement` | Chargement du classement… | Loading the leaderboard… |
| `rang.ceJourLa` | Ton rang ce jour-là : {rang} | Your rank that day: {rang} |
| `rang.pasClasseCeJourLa` | {classes} · tu n'as pas été classé ce jour-là | {classes} · you weren't ranked that day |
| `rang.personne` | Personne n'a été classé ce jour-là | Nobody was ranked that day |
| `rang.version` | Une nouvelle version du jeu est disponible | A new version of the game is out |
| `rang.pseudo` | Choisis ton pseudo pour entrer au classement | Pick a name to join the leaderboard |
| `rang.attente` | Envoi en attente : ton temps sera pris en compte dès que possible | Waiting to send: your time will be counted as soon as possible |
| `rang.enCours` | Envoi en cours… | Sending… |
| `rang.abandon` | Classement indisponible : ton résultat n'a pas pu être envoyé. Rejoue pour le renvoyer, ou réessaie plus tard. | Leaderboard unavailable: your result could not be sent. Play again to resend it, or try again later. |
| `rang.tropEnvois` | Trop d'envois : nouvel essai dans un moment. | Too many submissions: trying again in a moment. |
| `rang.envoi` | Envoi au classement… | Sending to the leaderboard… |
| `rang.duJour` | Ton rang du jour : {rang} | Your rank today: {rang} |

### Réglages (`reglages.*`, `apps/jump/src/catalogue.reglages.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `reglages.aria` | Réglages | Settings |
| `reglages.titre` | RÉGLAGES | SETTINGS |
| `reglages.son` | Son | Sound |
| `reglages.volume` | Volume général | Master volume |
| `reglages.effetsSonores` | Effets sonores | Sound effects |
| `reglages.ambiance` | Ambiance | Ambience |
| `reglages.valeur` | {n} % | {n}% |
| `reglages.sensations` | Sensations | Feel |
| `reglages.vibrations` | Vibrations | Vibration |
| `reglages.vibrations.non` | Cet appareil ne vibre pas (iPhone, ordinateur). | This device doesn't vibrate (iPhone, computer). |
| `reglages.tremblement` | Secousses de l'écran | Screen shake |
| `reglages.tremblement.normal` | Normales | Normal |
| `reglages.tremblement.reduit` | Réduites | Reduced |
| `reglages.tremblement.aucun` | Aucune | None |
| `reglages.mouvement` | Mouvement réduit | Reduced motion |
| `reglages.mouvement.aide` | Ni secousse, ni particules, ni traînée ; le fond ne défile plus. | No shake, no particles, no trail; the background stops scrolling. |
| `reglages.reduire` | Réduire les effets | Reduce effects |
| `reglages.reduire.aide` | Moins d'éclats de lumière, ni coup de zoom ni image figée ; les grands mots et les sons restent. | Fewer flashes, no zoom punch and no freeze frame; the big words and the sounds stay. |
| `reglages.effets` | Effets visuels | Visual effects |
| `reglages.effets.normal` | Normal | Normal |
| `reglages.effets.reduit` | Réduit | Reduced |
| `reglages.effets.aucun` | Aucun | None |
| `reglages.effets.aide` | Les taches de peinture restent toujours. | Paint stains always stay. |
| `reglages.bridage` | Ton appareil limite l'affichage à 30 images par seconde (économie d'énergie). Le jeu est plus fluide sans. | Your device is limiting the display to 30 frames per second (power saving). The game runs smoother without it. |
| `reglages.premier` | Fantôme du premier | First place's ghost |
| `reglages.premier.aide` | Le meilleur essai du jour, en mauve, avec son pseudo, à côté de ton fantôme (cyan). Le fantôme (le tien, le premier, aucun) : le bouton en haut à gauche, la pause, ou la touche G. | Today's best run, in purple, with its name, next to your own ghost (cyan). The ghost (yours, first place, none): the button at the top left, the pause, or the G key. |
| `reglages.taches` | Taches de tout le monde | Everyone's stains |
| `reglages.taches.aide` | Les morts des autres joueurs du jour, plus pâles et plus petites que les tiennes : on voit où le niveau tue. | Other players' deaths today, paler and smaller than yours: you can see where the level kills. |
| `reglages.commandes` | Commandes | Controls |
| `reglages.tutoriel` | Rejouer le tutoriel | Replay the tutorial |
| `reglages.taille` | Taille des boutons | Button size |
| `reglages.taille.small` | Petits | Small |
| `reglages.taille.medium` | Moyens | Medium |
| `reglages.taille.large` | Grands | Large |
| `reglages.langue` | Langue | Language |
| `reglages.profil` | Mon profil Du Jour | My Du Jour profile |
| `reglages.mentions` | Mentions légales | Legal notice |
| `reglages.retours` | Un bug ? Une idée ? | Found a bug? Got an idea? |

### resultat (`resultat.*`, `apps/jump/src/catalogue.arrivee.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `resultat.aria` | Résultat de ton essai | Your result |
| `resultat.classement` | Classement | Leaderboard |
| `resultat.suite` | Suite : {jeu} › | Next: {jeu} › |
| `resultat.record` | Nouveau record ! | New record! |
| `resultat.premier` | Premier temps du jour | First time of the day |
| `resultat.ecart` | {ecart} vs ton record | {ecart} vs your record |

### Thèmes (`theme.*`, `apps/jump/src/catalogue.base.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.foret` | Forêt | Forest |
| `theme.usine` | Usine | Factory |
| `theme.glace` | Glace | Ice |
| `theme.nuit` | Nuit | Night |
| `theme.neon` | Néon | Neon |
| `theme.desert` | Désert | Desert |

### tutoriel (`tutoriel.*`, `apps/jump/src/catalogue.partie.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tutoriel.titre` | Tutoriel | Tutorial |
| `tutoriel.etapes.aria` | Consigne {n} sur {total} | Hint {n} of {total} |
| `tutoriel.passer` | Passer le tutoriel | Skip tutorial |
| `tutoriel.courir.titre` | Cours | Run |
| `tutoriel.courir.clavier` | Maintiens {droite} : tu cours vers la droite. | Hold {droite} to run to the right. |
| `tutoriel.courir.manette` | Pousse le stick (ou la croix) vers la droite pour courir. | Push the stick (or the d-pad) to the right to run. |
| `tutoriel.courir.tactile` | Garde un doigt sur la flèche de droite pour courir. | Keep a finger on the right arrow to run. |
| `tutoriel.sauter.titre` | Saute | Leap |
| `tutoriel.sauter.clavier` | Appuie sur {sauter} avant le bord du vide. | Press {sauter} before the edge of the gap. |
| `tutoriel.sauter.manette` | Appuie sur {m_sauter} avant le bord du vide. | Press {m_sauter} before the edge of the gap. |
| `tutoriel.sauter.tactile` | Touche SAUT avant le bord du vide. | Tap the jump button before the edge of the gap. |
| `tutoriel.pointDePassage.titre` | Fanion | Flag |
| `tutoriel.pointDePassage.texte` | Passe le fanion : si tu meurs, tu repars de là, sans perdre ton chrono. | Run through the flag: if you die, you restart from there with your clock kept. |
| `tutoriel.maintenir.titre` | Plus haut | Higher |
| `tutoriel.maintenir.clavier` | Tiens {sauter} pour monter plus haut ; un appui bref fait un petit saut. | Hold {sauter} to go higher; a quick tap makes a small hop. |
| `tutoriel.maintenir.manette` | Tiens {m_sauter} pour monter plus haut ; un appui bref fait un petit saut. | Hold {m_sauter} to go higher; a quick tap makes a small hop. |
| `tutoriel.maintenir.tactile` | Garde le doigt sur SAUT pour monter plus haut ; un appui bref fait un petit saut. | Keep your finger on the jump button to go higher; a quick tap makes a small hop. |
| `tutoriel.mur.titre` | Rebondis | Bounce |
| `tutoriel.mur.clavier` | Contre un mur, appuie sur {sauter} : tu rebondis. | Against a wall, press {sauter}: you bounce off it. |
| `tutoriel.mur.manette` | Contre un mur, appuie sur {m_sauter} : tu rebondis. | Against a wall, press {m_sauter}: you bounce off it. |
| `tutoriel.mur.tactile` | Contre un mur, touche SAUT : tu rebondis. | Against a wall, tap the jump button: you bounce off it. |
| `tutoriel.accroche.titre` | Accroche | Grip |
| `tutoriel.accroche.texte` | Accroche-toi au mur marqué : tu y glisses lentement, puis rebondis. | Cling to the marked wall: you slide down slowly, then bounce off. |
| `tutoriel.gravite.titre` | Portique | Gate |
| `tutoriel.gravite.texte` | Traverse le portique : le plafond devient ton sol. Repasse par le second pour revenir. | Run through the gate: the ceiling becomes your floor. Go through the second gate to come back. |
| `tutoriel.danger.titre` | Danger | Danger |
| `tutoriel.danger.texte` | Les scies tuent. Regarde leur va-et-vient et passe entre deux. | Saws kill. Watch them swing and slip through between two. |
| `tutoriel.reprendre.titre` | Reprendre | Go back |
| `tutoriel.reprendre.clavier` | {reprendre} te ramène au dernier fanion, chrono gardé. | {reprendre} takes you back to the last flag, clock kept. |
| `tutoriel.reprendre.manette` | {m_reprendre} te ramène au dernier fanion, chrono gardé. | {m_reprendre} takes you back to the last flag, clock kept. |
| `tutoriel.reprendre.tactile` | Touche le drapeau en haut : retour au dernier fanion, chrono gardé. | Tap the flag at the top: back to the last flag, clock kept. |
| `tutoriel.voieLente.titre` | Seconde voie | Second route |
| `tutoriel.voieLente.texte` | Une voie plus longue mais sans scie monte dans le mur. Facultatif : saute-y pour l'essayer. | A longer, saw-free route climbs inside the wall. Optional: jump in to try it. |
| `tutoriel.finir.titre` | Fonce | Go go go |
| `tutoriel.finir.texte` | Va jusqu'au drapeau ! | Reach the flag! |
| `tutoriel.fin.titre` | Prêt à sauter ! | You're ready! |
| `tutoriel.fin.texte` | Tu connais les commandes. Le niveau du jour t'attend. | You know the controls. Today's level is waiting. |
| `tutoriel.fin.jour` | Niveau du jour | Today's level |
| `tutoriel.fin.rejouer` | Rejouer le tutoriel | Replay the tutorial |

## Tower

### Accueil (`accueil.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.aria` | Accueil de Tower | Tower home |
| `accueil.titre` | Tower | Tower |
| `accueil.tour` | Tour n° {numero} · {theme} | Tower no. {numero} · {theme} |
| `accueil.tourSansNumero` | Tour du jour · {theme} | Today's tower · {theme} |
| `accueil.phrase.port` | « Au large, le vent se lève. Les pièces le savent. Elles ont peur. » | “Out at sea, the wind is rising. The pieces know. They're scared.” |
| `accueil.phrase.chantier` | « Le contremaître est parti déjeuner. Les pièces te font confiance. Un peu. » | “The foreman went to lunch. The pieces trust you. A little.” |
| `accueil.phrase.canyon` | « Le canyon retient son souffle. Les pièces aussi. » | “The canyon holds its breath. So do the pieces.” |
| `accueil.phrase.banquise` | « La glace est lisse et les pièces glissent. Elles aimeraient que tu y penses. » | “The ice is smooth and the pieces slide. They'd like you to remember that.” |
| `accueil.phrase.jungle` | « La jungle grimpe plus vite que toi. Les pièces s'y accrochent. » | “The jungle climbs faster than you do. The pieces cling on.” |
| `accueil.phrase.nuit` | « Il fait nuit. Les pièces ne voient rien, mais elles sentent la tour penser à tomber. » | “It's night. The pieces can't see, but they can feel the tower thinking about falling.” |
| `accueil.record` | Ton record | Your record |
| `accueil.record.aucun` | Pas encore joué | Not played yet |
| `accueil.record.sous` | {medaille} · {suivante} à {seuil} | {medaille} · {suivante} at {seuil} |
| `accueil.record.sansMedaille` | {suivante} à {seuil} | {suivante} at {seuil} |
| `accueil.serie` | Série Tower | Tower streak |
| `accueil.serie.jours` | one : {n} jour · other : {n} jours | one : {n} day · other : {n} days |
| `accueil.serie.medailles` | one : {n} médaille · other : {n} médailles | one : {n} medal · other : {n} medals |
| `accueil.jouer` | Jouer | Play |
| `accueil.attente` | Chargement de la tour… | Loading the tower… |
| `accueil.aide` | Comment jouer | How to play |
| `accueil.paliers` | Aujourd'hui · {pieces} pièces · plateforme {plateforme} | Today · {pieces} pieces · {plateforme} platform |
| `accueil.paliers.aria` | Les paliers du jour | Today's milestones |
| `accueil.plateforme.5` | très étroite | very narrow |
| `accueil.plateforme.6` | étroite | narrow |
| `accueil.plateforme.7` | moyenne | medium |
| `accueil.plateforme.8` | large | wide |
| `accueil.classement` | Classement du jour | Today's leaderboard |
| `accueil.toutLeClassement` | Tout le classement › | Full leaderboard › |
| `accueil.prochaine` | Prochaine tour dans | Next tower in |
| `accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `accueil.archives` | Archives | Archives |
| `accueil.reglages` | Réglages | Settings |
| `accueil.archive.note` | Archive : cette tour n'est pas classée. | Archive: this tower isn't ranked. |
| `accueil.archive.retour` | Tour du jour › | Today's tower › |

### annonce (`annonce.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `annonce.tampon.lierre` | LIERRE ! | IVY! |
| `annonce.tampon.figee` | FIGÉE ! | BOLTED! |
| `annonce.tampon.petite` | MINI ! | MINI! |
| `annonce.tampon.geante` | GÉANTE… | GIANT… |
| `annonce.tampon.vent` | AIMANT… | MAGNET… |
| `annonce.tampon.glissante` | GLISSANTE… | SLIPPERY… |
| `annonce.rafale` | RAFALE ! | GUST! |
| `annonce.rafale.derniere` | DERNIÈRE RAFALE ! | LAST GUST! |
| `annonce.ouf` | OUF ! | PHEW! |
| `annonce.palier` | Palier {metres} · {effet} sur la pièce suivante | Checkpoint {metres} · {effet} on the next piece |
| `annonce.palier.trois` | Palier {metres} · {effet} sur les trois pièces suivantes | Checkpoint {metres} · {effet} on the next three pieces |

### Archives (`archives.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `archives.aria` | Archives | Archives |
| `archives.titre` | Archives | Archives |
| `archives.intro` | Rejoue une tour passée. Une partie d'archive n'est jamais classée. | Replay a past tower. An archive game is never ranked. |
| `archives.vide` | Aucune tour passée pour l'instant. | No past tower yet. |
| `archives.pasJoue` | Pas jouée | Not played |
| `archives.tour` | Tour n° {numero} | Tower no. {numero} |
| `archives.sousTitre` | {date} · {theme} | {date} · {theme} |

### bot (`bot.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bot.reflechit` | Le bot réfléchit… | The bot is thinking… |
| `bot.diamant` | Diamant du jour : {hauteur} | Today's Diamond: {hauteur} |

### Chargement (`chargement.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `chargement.echec` | La physique n'a pas pu se charger. Recharge la page. | The physics couldn't load. Reload the page. |
| `chargement.texte` | Chargement de la physique… | Loading the physics… |

### Classement (`classement.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `classement.titre` | Classement | Leaderboard |
| `classement.classes` | one : {total} classé · other : {total} classés | one : {total} ranked · other : {total} ranked |
| `classement.toi` | Toi | You |
| `classement.vies` | one : {n} vie · other : {n} vies | one : {n} life · other : {n} lives |
| `classement.chargement` | Chargement du classement… | Loading the leaderboard… |
| `classement.indisponible` | Classement indisponible : hors ligne. | Leaderboard unavailable: you're offline. |
| `classement.vide` | Personne n'est encore classé. Sois le premier. | Nobody is ranked yet. Be the first. |
| `classement.fermer` | Fermer | Close |
| `classement.refuse` | Ta partie n'a pas pu être classée. | Your game couldn't be ranked. |

### Commandes (`commandes.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.gauche` | Aller à gauche | Move left |
| `commandes.action.droite` | Aller à droite | Move right |
| `commandes.action.tourner` | Tourner | Rotate |
| `commandes.action.descendre` | Descendre vite | Drop fast |
| `commandes.action.recommencer` | Recommencer | Restart |
| `commandes.action.pause` | Pause | Pause |
| `commandes.action.fantome` | Fantôme | Ghost |
| `commandes.action.taquetGauche` | Taquet à gauche | Bump left |
| `commandes.action.taquetDroite` | Taquet à droite | Bump right |
| `commandes.manette.deplacer` | Déplacer | Move |
| `commandes.manette.descendre` | Descendre vite | Drop fast |
| `commandes.fixe.stick` | Stick ou croix | Stick or d-pad |
| `commandes.fixe.stickBas` | Bas du stick ou de la croix | Stick or d-pad down |
| `commandes.tactile` | Six boutons à l'écran suffisent : gauche, droite, tourner et descendre (maintiens-le pour accélérer la chute), plus les deux petits boutons du taquet au-dessus de gauche et de droite (un coup vers le côté, avant la pose). | Six on-screen buttons are enough: left, right, rotate and drop (hold it to fall faster), plus the two small bump buttons above left and right (a knock to the side, before you place the piece). |

### Commandes tactiles (`commande.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commande.taquetGauche` | Taquet à gauche | Bump left |
| `commande.taquetDroite` | Taquet à droite | Bump right |
| `commande.gauche` | Gauche | Left |
| `commande.droite` | Droite | Right |
| `commande.tourner` | Tourner | Rotate |
| `commande.descendre` | Descendre vite (maintenir) | Drop fast (hold) |

### Comment jouer (`aide.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.ligne` | {gauche} {droite} déplacer · {tourner} tourner · {descendre} descendre · {taquetGauche} {taquetDroite} taquet · {pause} pause | {gauche} {droite} move · {tourner} rotate · {descendre} drop · {taquetGauche} {taquetDroite} bump · {pause} pause |
| `aide.titre` | Comment jouer | How to play |
| `aide.point1` | Pose les pièces une à une, le plus haut possible : la hauteur finale de la tour est ton score. | Stack the pieces one by one, as high as you can: the final height of the tower is your score. |
| `aide.point2` | Une pièce qui tombe sous la plateforme te coûte une vie. Tu en as trois. | A piece that falls below the platform costs you a life. You have three. |
| `aide.point3` | Tous les 8 mètres, un bonus ou un malus du jour s'applique à la pièce suivante. | Every 8 metres, a bonus or a penalty of the day applies to the next piece. |
| `aide.point4` | Toutes les cinq pièces environ, et après la dernière, une rafale secoue toute la tour, plus fort quand elle est haute : bâtis large avant de viser haut. | About every five pieces, and after the last one, a gust shakes the whole tower, harder when it is tall: build wide before you build high. |
| `aide.commandes` | Commandes | Controls |
| `aide.deplacer` | Déplacer | Move |
| `aide.tourner` | Tourner | Rotate |
| `aide.descendre` | Descendre vite | Drop fast |
| `aide.ok` | C'est parti | Let's go |
| `aide.pause` | Pause | Pause |
| `aide.manette` | À la manette : le stick ou la croix déplacent, {m_tourner} tourne, {m_descendre} descend, {m_taquetGauche} et {m_taquetDroite} lancent le taquet, Start met en pause. | On a gamepad: the stick or d-pad move, {m_tourner} rotates, {m_descendre} drops, {m_taquetGauche} and {m_taquetDroite} bump, Start pauses. |
| `aide.taquet` | Taquet | Bump |
| `aide.taquet.note` | Le taquet est un coup de côté donné à la pièce que tu tiens, avant de la poser : elle avance d'un mètre et demi d'un coup, exactement là où tu la pousses, sans aucun recalage. Si elle percute un bloc, elle t'échappe : tu ne la contrôles plus, elle tombe en poussant le bloc de toute sa force — de quoi faire tomber une pièce mal placée. Quand la pièce touche un appui, tu la gardes en main un quart de seconde (sauf si tu tiens « descendre ») : de quoi la glisser d'un taquet dans une fente à sa mesure. | The bump is a knock to the side given to the piece you are holding, before you place it: it moves a metre and a half in one go, exactly where you push it, with no adjustment. If it hits a block, it gets away from you: you no longer control it, and it falls, pushing the block with all its might — enough to topple a badly placed piece. When the piece touches a support, you keep hold of it for a quarter of a second (unless you hold drop): enough to bump it into a gap just its size. |
| `aide.reglables` | Les touches se changent dans Réglages › Commandes. | You can change the keys in Settings › Controls. |

### ecran (`ecran.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `ecran.retour` | Retour à Tower | Back to Tower |

### effet (`effet.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `effet.lierre` | Lierre | Ivy |
| `effet.figee` | Pièce figée | Frozen piece |
| `effet.petite` | Petite pièce | Small piece |
| `effet.geante` | Pièce géante | Giant piece |
| `effet.vent` | Aimant | Magnet |
| `effet.glissante` | Pièce glissante | Slippery piece |

### Fantômes (`fantome.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fantome.bouton` | Fantôme : {nom} | Ghost: {nom} |
| `fantome.aucun` | Aucun | None |
| `fantome.meilleure` | Ma meilleure | My best |
| `fantome.diamant` | Diamant | Diamond |

### Fin de partie (`fin.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fin.essai` | Réglage d'essai : partie non classée. | Test settings: run not ranked. |
| `fin.archive` | Archive : partie non classée. | Archive: this game isn't ranked. |
| `fin.medailles` | Médailles du jour | Today's medals |
| `fin.encore.bronze` | Encore {reste} pour le Bronze | {reste} to go for Bronze |
| `fin.encore.argent` | Encore {reste} pour l'Argent | {reste} to go for Silver |
| `fin.encore.or` | Encore {reste} pour l'Or | {reste} to go for Gold |
| `fin.encore.diamant` | Encore {reste} pour le Diamant | {reste} to go for Diamond |
| `fin.viser` | à viser | next |
| `fin.record` | Nouveau record | New record |
| `fin.medailles.toutes` | Tu as le Diamant. | You got the Diamond. |
| `fin.medailles.calcul` | Médailles en calcul… | Working out the medals… |
| `fin.medailles.session` | Meilleure médaille du jour : {medaille} | Best medal of the day: {medaille} |
| `fin.aria` | Fin de la partie | End of the game |
| `fin.eyebrow` | TOWER · Suite d'essai | TOWER · Practice run |
| `fin.eyebrow.jour` | TOWER · {date} | TOWER · {date} |
| `fin.eyebrow.paliers` | TOWER · Paliers | TOWER · Checkpoints |
| `fin.hauteurStable` | Hauteur stable | Stable height |
| `fin.plusHaute` | Plus haute atteinte : {hauteur} (ne compte pas) | Highest reached: {hauteur} (doesn't count) |
| `fin.partie` | Ta partie | Your game |
| `fin.posees` | Pièces posées | Pieces placed |
| `fin.tombees` | Pièces tombées | Pieces fallen |
| `fin.temps` | Temps | Time |
| `fin.rejouer` | Rejouer | Play again |
| `fin.phrase.pieces` | Les pièces respirent enfin. | The pieces can finally breathe. |
| `fin.phrase.vies` | Les pièces ne t'en veulent pas. Presque pas. | The pieces don't hold it against you. Not much. |
| `fin.eyebrow.tour` | TOWER · Tour n° {numero} · {theme} | TOWER · Tower no. {numero} · {theme} |
| `fin.classement` | Classement | Leaderboard |
| `fin.voirClassement` | Classement | Leaderboard |
| `fin.partager` | Partager | Share |
| `fin.rang.sur` | sur {total} | of {total} |
| `fin.rang.record` | sur {total} · nouveau record | of {total} · new record |
| `fin.rang.pasMieux` | Pas mieux que ton record du jour. | Not better than your record of the day. |
| `fin.rang.envoi` | Envoi de ta partie… | Sending your game… |
| `fin.rang.enCours` | Envoi en cours… | Sending… |
| `fin.rang.attente` | Envoi en attente : ta partie sera prise en compte dès que possible | Waiting to send: your game will be counted as soon as possible |
| `fin.rang.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `fin.rang.tropEnvois` | Trop d'envois : ta partie sera envoyée plus tard. | Too many sends: your game will be sent later. |
| `fin.rang.version` | Une nouvelle version du jeu est disponible. | A new version of the game is out. |
| `fin.rang.pseudo` | Choisis un pseudo pour entrer au classement. | Pick a name to join the leaderboard. |
| `fin.recharger` | Recharger | Reload |
| `fin.pseudo` | Ton pseudo | Your name |
| `fin.pseudo.ok` | Valider | Confirm |
| `fin.paliers` | Paliers franchis | Milestones passed |
| `fin.paliers.aucun` | Aucun | None |
| `fin.partage.copie` | Copié dans le presse-papiers. | Copied to the clipboard. |
| `fin.partage.partage` | Partagé. | Shared. |
| `fin.partage.echec` | Copie impossible : sélectionne le texte ci-dessous. | Couldn't copy: select the text below. |

### Jour (`jour.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `jour.pasEncore` | Ce jour n'est pas encore sorti : voici celui d'aujourd'hui. | That day isn't out yet: here is today's. |

### medailles (`medailles.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `medailles.provisoire` | Médailles provisoires | Provisional medals |

### Noms des jeux (`jeu.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `jeu.accueil` | Accueil de Tower | Tower home |

### Page (titre, chargement) (`page.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Tower — Du Jour | Tower — Du Jour |
| `page.sansWebgl` | Ton navigateur ne peut pas afficher Tower : WebGL est nécessaire. | Your browser can't show Tower: WebGL is required. |

### palier (`palier.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `palier.bonus` | bonus | bonus |
| `palier.malus` | malus | penalty |

### Partage de la journée (`partage.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partage.titre` | Du Jour · Tower #{numero} | Du Jour · Tower #{numero} |
| `partage.titreSansNumero` | Du Jour · Tower · {date} | Du Jour · Tower · {date} |

### Partie (surimpressions) (`hud.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.rafale.gauche` | gauche | left |
| `hud.rafale.droite` | droite | right |
| `hud.rafale.aria` | one : Rafale après cette pièce, d'abord vers la {sens} · other : Rafale dans {n} pièces, d'abord vers la {sens} | one : Gust after this piece, first to the {sens} · other : Gust in {n} pieces, first to the {sens} |
| `hud.rafale.derniere.aria` | one : Dernière rafale après cette pièce, d'abord vers la {sens} · other : Dernière rafale dans {n} pièces, d'abord vers la {sens} | one : Last gust after this piece, first to the {sens} · other : Last gust in {n} pieces, first to the {sens} |
| `hud.rafale.souffle.aria` | La rafale souffle vers la {sens} | The gust is blowing to the {sens} |
| `hud.archive` | Archive | Archive |
| `hud.aria` | Interface de la partie | Game interface |
| `hud.pause` | Pause | Pause |
| `hud.hauteur.aria` | Hauteur de la tour : {hauteur} | Tower height: {hauteur} |
| `hud.pieces.aria` | Pièce {n} sur {total} | Piece {n} of {total} |
| `hud.vies.aria` | one : {n} vie sur {total} · other : {n} vies sur {total} | one : {n} life out of {total} · other : {n} lives out of {total} |
| `hud.suivante` | Suivante | Next |
| `hud.suivante.aria` | Pièce suivante : {forme} | Next piece: {forme} |
| `hud.commandes` | Commandes | Controls |
| `hud.palier.aria` | Prochain palier à {metres} : {effet} ({type}) | Next checkpoint at {metres}: {effet} ({type}) |
| `hud.objectif.aria` | Prochaine médaille : {medaille}, à {hauteur} | Next medal: {medaille}, at {hauteur} |
| `hud.objectif.calcul` | Médailles en calcul… | Working out the medals… |
| `hud.objectif.diamant` | Diamant battu | Diamond beaten |

### Pause (`pause.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `pause.sons` | Sons | Sounds |
| `pause.sons.volume` | Volume | Volume |
| `pause.aide` | Comment jouer | How to play |
| `pause.reglages` | Réglages | Settings |
| `pause.mentions` | Mentions légales | Legal notice |
| `pause.retours` | Un bug ? Une idée ? | Found a bug? Got an idea? |
| `pause.aria` | Pause | Pause |
| `pause.titre` | Pause | Pause |
| `pause.etat` | Pièce {n} sur {total} · {hauteur} | Piece {n} of {total} · {hauteur} |
| `pause.phrase` | Les pièces retiennent leur souffle. | The pieces are holding their breath. |
| `pause.reprendre` | Reprendre | Resume |
| `pause.recommencer` | Recommencer | Restart |

### Réglages (`reglages.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `reglages.aria` | Réglages | Settings |
| `reglages.titre` | Réglages | Settings |
| `reglages.son` | Son | Sound |
| `reglages.affichage` | Affichage | Display |
| `reglages.commandes` | Commandes | Controls |
| `reglages.fantome` | Fantôme au départ | Ghost at the start |
| `reglages.fantome.aide` | Le fantôme posé quand une partie commence. Le Diamant se choisit en jeu, au bouton, une fois classé. | The ghost shown when a game starts. The Diamond is picked in game, with the button, once you're ranked. |
| `reglages.secousses` | Secousses de l'écran | Screen shake |
| `reglages.secousses.aide` | Quand une pièce tombe. Elles sont déjà coupées si ton système demande moins d'animations. | When a piece falls. Already off if your system asks for less motion. |
| `reglages.yeux` | Panique des yeux | Eye panic |
| `reglages.yeux.aide` | Les yeux des pièces s'écarquillent et tremblent quand la tour vacille. | The pieces' eyes widen and tremble when the tower wobbles. |
| `reglages.visee` | Visée | Aim guide |
| `reglages.visee.aide` | La grille et la ligne de chute qui aident à poser la pièce. | The grid and the drop line that help you place the piece. |
| `reglages.vibration` | Vibration | Vibration |
| `reglages.vibration.aide` | Une courte vibration du téléphone quand un taquet percute un bloc. Sans effet sur ordinateur. | A short buzz on phones when a bump hits a block. No effect on a computer. |
| `reglages.niveau.normal` | Normal | Normal |
| `reglages.niveau.reduit` | Réduit | Reduced |
| `reglages.niveau.aucun` | Aucun | None |
| `reglages.oui` | Oui | Yes |
| `reglages.non` | Non | No |
| `reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `reglages.mentions` | Mentions légales › | Legal notice › |
| `reglages.retours` | Un bug ? Une idée ? › | Found a bug? Got an idea? › |

### suite (`suite.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `suite.legende` | Il te reste aujourd'hui | Still to play today |

### Thèmes (`theme.*`, `apps/tower/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.port` | Port | Harbour |
| `theme.chantier` | Chantier | Building site |
| `theme.canyon` | Canyon | Canyon |
| `theme.banquise` | Banquise | Ice floe |
| `theme.jungle` | Jungle | Jungle |
| `theme.nuit` | Nuit | Night |

## Cibles

### Accueil (`accueil.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.sable` | Vingt cibles, trente secondes : le sable ne pardonne pas la lenteur. | Twenty targets, thirty seconds: sand does not forgive slowness. |
| `accueil.phrase.ardoise` | L'ardoise est sombre, tes réflexes doivent être clairs. | Slate is dark, your reflexes should be bright. |

### bilan (`bilan.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bilan.cause` | Le temps est écoulé | Time is up |
| `bilan.touches` | Touches réussies | Hits landed |
| `bilan.theme` | Thème | Theme |
| `bilan.vide` | Ligne vide (ignorée) | Empty line (ignored) |
| `bilan.duree` | Durée de la partie | Game length |
| `bilan.dureeValeur` | 30 s | 30 s |
| `bilan.cibles` | Total à viser | Total to aim for |

### Commandes (`commandes.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.gauche` | Curseur à gauche | Cursor left |
| `commandes.action.droite` | Curseur à droite | Cursor right |
| `commandes.action.haut` | Curseur en haut | Cursor up |
| `commandes.action.bas` | Curseur en bas | Cursor down |
| `commandes.action.toucher` | Toucher la case | Hit the square |

### Comment jouer (`aide.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | Une cible apparaît sur une case : touche cette case avant qu'elle disparaisse. | A target appears on a square: tap that square before it disappears. |
| `aide.point2` | Vingt cibles en trente secondes, de plus en plus brèves ; une cible ratée ne revient pas. | Twenty targets in thirty seconds, each one shorter; a missed target does not come back. |
| `aide.point3` | À score égal, le plus rapide à toucher sa dernière cible passe devant. | On equal scores, whoever hits their last target first comes out ahead. |

### kit (`kit.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### Page (titre, chargement) (`page.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Cibles — Du Jour | Targets — Du Jour |

### scene (`scene.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Plateau de 8 colonnes sur 6 lignes : touche la case où apparaît la cible | Board of 8 columns by 6 rows: tap the square where the target appears |

### Thèmes (`theme.*`, `apps/cibles/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.sable` | Sable | Sand |
| `theme.ardoise` | Ardoise | Slate |

## Blocks

### Accueil (`accueil.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.port` | « Le port s'éveille. Les pièces s'alignent sur le quai, la même suite pour tout le monde. » | “The harbor is waking up. The pieces line up on the quay, the same run for everyone.” |
| `accueil.phrase.chantier` | « Le chantier est ouvert. Les pièces attendent d'être posées, dans le même ordre pour tous. » | “The site is open. The pieces wait to be placed, in the same order for all.” |
| `accueil.phrase.canyon` | « Le canyon résonne. Chaque pièce y trouve sa place, la même pour tous. » | “The canyon echoes. Every piece finds its place, the same for all.” |
| `accueil.phrase.banquise` | « Sur la banquise, tout glisse sauf les pièces. Elles tombent dans le même ordre pour tous. » | “On the ice floe everything slides but the pieces. They fall in the same order for all.” |
| `accueil.phrase.jungle` | « La jungle a repoussé pendant la nuit. Les pièces s'y accrochent, les mêmes pour tous. » | “The jungle grew back overnight. The pieces cling to it, the same for all.” |
| `accueil.phrase.nuit` | « Il fait nuit. Les pièces brillent dans le noir, la même suite pour tout le monde. » | “It is night. The pieces glow in the dark, the same run for everyone.” |

### Commandes (`commandes.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.gauche` | Ombre à gauche | Shadow left |
| `commandes.action.droite` | Ombre à droite | Shadow right |
| `commandes.action.haut` | Ombre en haut | Shadow up |
| `commandes.action.bas` | Ombre en bas | Shadow down |
| `commandes.action.poser` | Poser la pièce | Place the piece |
| `commandes.action.piece1` | Choisir la pièce 1 | Pick piece 1 |
| `commandes.action.piece2` | Choisir la pièce 2 | Pick piece 2 |
| `commandes.action.piece3` | Choisir la pièce 3 | Pick piece 3 |
| `commandes.action.pieceAvant` | Pièce précédente | Previous piece |
| `commandes.action.pieceApres` | Pièce suivante | Next piece |

### Comment jouer (`aide.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | Pose les trois pièces dans l'ordre que tu veux : fais-les glisser dans la grille de 8 × 8. | Place the three pieces in any order you like: drag them into the 8 × 8 grid. |
| `aide.point2` | Chaque ligne ou colonne remplie disparaît. Enchaîne les effacements : le combo monte, survit à deux poses sans effacement et départage les scores égaux. | Every full row or column disappears. Chain clears: the combo grows, survives two placements without a clear and breaks ties. |
| `aide.point3` | Une case à symbole joue son effet quand tu l'effaces, et peut en lancer d'autres. Touche-la dans la grille pour savoir lequel. | A cell with a symbol plays its effect when you clear it, and can set off others. Tap it in the grid to see which. |

### Fin de partie (`fin.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fin.encore.bronze` | Encore {reste} points pour le Bronze | {reste} more points for Bronze |
| `fin.encore.argent` | Encore {reste} points pour l'Argent | {reste} more points for Silver |
| `fin.encore.or` | Encore {reste} points pour l'Or | {reste} more points for Gold |
| `fin.encore.diamant` | Encore {reste} points pour le Diamant | {reste} more points for Diamond |
| `fin.plusDePlace` | Plus de place ! | No room left! |

### kit (`kit.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### Page (titre, chargement) (`page.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Blocks — Du Jour | Blocks — Du Jour |

### Partage de la journée (`partage.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partage.combo` | combo ×{n} | combo ×{n} |

### Partie (surimpressions) (`hud.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.combo` | Combo | Combo |
| `hud.combo.lecteur` | Combo ×{n} | Combo ×{n} |
| `hud.combo.annonce` | Combo ×{n} ! | Combo ×{n}! |
| `hud.plateauVide` | Plateau vide ! +{n} | Board cleared! +{n} |
| `hud.aide.glisser` | Glisse une des trois pièces dans la grille | Drag one of the three pieces onto the grid |
| `hud.aide.bureau` | Glisse une pièce dans la grille, ou choisis-la (1, 2, 3) et déplace l'ombre aux flèches | Drag a piece onto the grid, or pick it (1, 2, 3) and move the shadow with the arrow keys |

### scene (`scene.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Grille de 8 sur 8 : fais glisser une des trois pièces pour la poser. | 8 by 8 grid: drag one of the three pieces to place it. |

### score (`score.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `score.valeur` | {n} pts | {n} pts |

### symbole (`symbole.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `symbole.bombe` | Bombe | Bomb |
| `symbole.eclair` | Éclair | Lightning |
| `symbole.etoile` | Étoile | Star |
| `symbole.peinture` | Peinture | Paint |
| `symbole.aimant` | Aimant | Magnet |
| `symbole.megabombe` | Mégabombe | Mega bomb |
| `symbole.supereclair` | Superéclair | Super lightning |
| `symbole.superetoile` | Superétoile | Super star |
| `symbole.bombe.aide` | Efface-la : elle détruit tout autour | Clear it: it blows up everything around |
| `symbole.eclair.aide` | Efface-le : sa ligne et sa colonne partent | Clear it: its row and column go |
| `symbole.etoile.aide` | Efface-la : tous les points doublent | Clear it: all points double |
| `symbole.peinture.aide` | Efface-la : toute sa couleur part | Clear it: its whole color goes |
| `symbole.aimant.aide` | Efface-le : tout tombe vers le bas | Clear it: everything falls down |
| `symbole.megabombe.aide` | Deux bombes collées : une explosion géante | Two bombs side by side: a giant blast |
| `symbole.supereclair.aide` | Collés : trois lignes et trois colonnes partent | Side by side: three rows and three columns go |
| `symbole.superetoile.aide` | Étoile collée : les points triplent | Star side by side: points triple |
| `symbole.eclat` | {x} ! | {x}! |
| `symbole.dans` | {x} dans {n} séries | {x} in {n} sets |
| `symbole.bientot` | {x} à la prochaine série | {x} in the next set |
| `symbole.puis` |  puis  |  then  |
| `symbole.prevision` | {x}  +{n} | {x}  +{n} |
| `symbole.chaine` | Chaîne ×{n} | Chain ×{n} |
| `symbole.totalChaine` | Chaîne ×{n}  +{x} | Chain ×{n}  +{x} |
| `symbole.grandeChaine` | Grande chaîne ×{n} ! | Big chain ×{n}! |
| `symbole.meilleure` | Meilleure chaîne | Best chain |
| `symbole.valeur` | ×{n} | ×{n} |
| `symbole.record` | ×{n}, ta plus longue depuis l'ouverture | ×{n}, your longest since you opened the game |

### Thèmes (`theme.*`, `apps/blocks/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.port` | Port | Harbor |
| `theme.chantier` | Chantier | Building site |
| `theme.canyon` | Canyon | Canyon |
| `theme.banquise` | Banquise | Ice floe |
| `theme.jungle` | Jungle | Jungle |
| `theme.nuit` | Nuit | Night |

## Rush

### Accueil (`accueil.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.prairie` | Suis le chemin jusqu'à l'arène. Le boss t'attend. | Follow the path to the arena. The boss is waiting. |
| `accueil.phrase.carriere` | Des monstres rôdent. Fonce, ou nettoie. | Monsters lurk. Rush, or clear them. |
| `accueil.phrase.sousbois` | Le sous-bois grouille de bêtes. Le boss attend au bout. | The woods swarm with beasts. The boss waits at the end. |

### boss (`boss.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `boss.nom.golem` | Golem | Golem |
| `boss.nom.reine` | Reine gelée | Frozen queen |
| `boss.nom.grandDuc` | Grand-duc | Great horned owl |
| `boss.nom.belier` | Bélier de carrière | Quarry ram |
| `boss.nom.chene` | Vieux chêne | Old oak |
| `boss.contre.golem` | le golem | the golem |
| `boss.contre.reine` | la reine gelée | the frozen queen |
| `boss.contre.grandDuc` | le grand-duc | the great horned owl |
| `boss.contre.belier` | le bélier | the quarry ram |
| `boss.contre.chene` | le vieux chêne | the old oak |
| `boss.contre.tous` | le boss du jour | the boss of the day |

### carte (`carte.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `carte.frenesie.nom` | Frénésie | Frenzy |
| `carte.frenesie.effet` | Chaque coup qui touche accélère les suivants ({n} % par cran, 5 crans). | Every hit that lands speeds up the next ones ({n} % per stack, 5 stacks). |
| `carte.lame_enflammee.nom` | Lame enflammée | Flaming blade |
| `carte.lame_enflammee.effet` | Le 3ᵉ coup laisse une zone qui brûle. | The 3rd strike leaves a burning zone. |
| `carte.ecrasement.nom` | Écrasement | Crush |
| `carte.ecrasement.effet` | +{n} % de dégâts contre les étourdis. | +{n} % damage against stunned enemies. |
| `carte.seconde_charge.nom` | Seconde charge | Second charge |
| `carte.seconde_charge.effet` | Ta compétence se lance deux fois avant de se recharger. | Your skill can be cast twice before it recharges. |
| `carte.bond_sismique.nom` | Bond sismique | Seismic leap |
| `carte.bond_sismique.effet` | Le bond déclenche une seconde onde, plus large. | The leap triggers a second, wider shockwave. |
| `carte.bouclier_ricochet.nom` | Bouclier ricochet | Ricochet shield |
| `carte.bouclier_ricochet.effet` | Le bouclier rebondit d'un ennemi à l'autre ({n} rebonds). | The shield bounces from enemy to enemy ({n} bounces). |
| `carte.lame_lourde.nom` | Lame lourde | Heavy blade |
| `carte.lame_lourde.effet` | +{n} % de dégâts. Coups un peu plus lents. | +{n}% damage. Slightly slower strikes. |
| `carte.allonge.nom` | Allonge | Reach |
| `carte.allonge.effet` | +{n} % de portée, arc plus large. | +{n}% range, wider arc. |
| `carte.cadence.nom` | Cadence | Tempo |
| `carte.cadence.effet` | Coups {n} % plus rapides. | Strikes {n}% faster. |
| `carte.moulinet.nom` | Moulinet | Windmill |
| `carte.moulinet.effet` | Le 3ᵉ coup frappe tout autour. | The 3rd strike hits all around. |
| `carte.recharge_vive.nom` | Recharge vive | Quick recharge |
| `carte.recharge_vive.effet` | Ta compétence se recharge {n} % plus vite. | Your skill recharges {n} % faster. |
| `carte.maitrise.nom` | Maîtrise | Mastery |
| `carte.maitrise.effet` | Compétence : +{n} % de dégâts, +{m} % de zone. | Skill: +{n} % damage, +{m} % area. |
| `carte.echo.nom` | Écho | Echo |
| `carte.echo.effet` | Une seconde compétence pour moitié moins. | A second skill for half the price. |
| `carte.signature.nom` | Signature | Signature |
| `carte.signature.effet` | {sig} | {sig} |
| `carte.onde_epee.nom` | Onde d'épée | Sword wave |
| `carte.onde_epee.effet` | Le 3ᵉ coup lance une onde courte. | The 3rd strike sends a short wave. |
| `carte.bottes_legeres.nom` | Bottes légères | Light boots |
| `carte.bottes_legeres.effet` | +{n} % de vitesse. Pour foncer au boss. | +{n}% speed. To rush the boss. |
| `carte.esquive_longue.nom` | Esquive longue | Long dodge |
| `carte.esquive_longue.effet` | L'esquive va {n} % plus loin. | The dodge goes {n}% farther. |
| `carte.esquive_vive.nom` | Esquive vive | Quick dodge |
| `carte.esquive_vive.effet` | Attente de l'esquive : −{n} s. | Dodge cooldown: −{n} s. |
| `carte.esquive_tranchante.nom` | Esquive tranchante | Cutting dodge |
| `carte.esquive_tranchante.effet` | L'esquive blesse ce qu'elle traverse. | The dodge hurts what it crosses. |
| `carte.coeur_en_plus.nom` | Cœur en plus | Extra heart |
| `carte.coeur_en_plus.effet` | +1 cœur maximum, et un cœur rendu. | +1 max heart, and one heart restored. |
| `carte.soin.nom` | Soin | Heal |
| `carte.soin.effet` | Rend 1 cœur. Peut revenir. | Restores 1 heart. May come back. |
| `carte.vol_de_vie.nom` | Vol de vie | Life steal |
| `carte.vol_de_vie.effet` | 1 cœur tous les {n} monstres tués. | 1 heart every {n} monsters slain. |
| `carte.brise_pierre.nom` | Brise-pierre | Stonebreaker |
| `carte.brise_pierre.effet` | +{n} % de dégâts contre {boss}. | +{n}% damage against {boss}. |
| `carte.aimant.nom` | Aimant | Magnet |
| `carte.aimant.effet` | Les gemmes viennent de {n} % plus loin. | Gems come from {n}% farther. |
| `carte.titre` | Les {n} prochains jours | The next {n} days |
| `carte.legende` | {date} · {theme} · {boss} — {m} m · {d} détours ({b} en boucle) · {tue} monstres dont {el} élites · épreuve à {ep} % · vases : {o} · sans rencontre {sr} s au plus · foncer {t} · un peu d'XP {tp} · beaucoup d'XP {tn}{fin} | {date} · {theme} · {boss} — {m} m · {d} detours ({b} loops) · {tue} monsters incl. {el} elites · trial room at {ep} % · vases: {o} · {sr} s at most without an encounter · rush {t} · a little XP {tp} · lots of XP {tn}{fin} |
| `carte.perdu` |  · perdu |  · lost |
| `carte.meilleure` |  → la plus rapide : {s} (+{ecart} s sur la suivante) |  → fastest: {s} (+{ecart} s on the next) |

### choix (`choix.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `choix.titre` | NIVEAU {n} ! | LEVEL {n}! |
| `choix.aria` | Niveau {n} : choisis une amélioration | Level {n}: pick an upgrade |
| `choix.aide` | Touche une carte · 1 2 3, ← → puis Entrée · croix puis A | Tap a card · 1 2 3, ← → then Enter · d-pad then A |
| `choix.palier` | {n} / {max} | {n} / {max} |
| `choix.unique` | Une seule fois | One time only |

### Commandes (`commandes.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.haut` | Aller en haut | Move up |
| `commandes.action.bas` | Aller en bas | Move down |
| `commandes.action.gauche` | Aller à gauche | Move left |
| `commandes.action.droite` | Aller à droite | Move right |
| `commandes.action.coup` | Coup | Strike |
| `commandes.action.esquive` | Esquive | Dodge |
| `commandes.action.competence` | Compétence | Skill |

### Commandes tactiles (`tactile.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tactile.stick` | Joystick de déplacement | Movement joystick |

### Comment jouer (`aide.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | Fais tomber le boss du jour le plus vite possible : ton temps est ton score. | Bring down the boss of the day as fast as you can: your time is your score. |
| `aide.point2` | Vise à la souris et clique pour frapper (maintenu, ça enchaîne trois coups), Espace pour esquiver, Z Q S D pour bouger, clic droit ou E pour ta compétence quand la jauge est pleine. Au doigt : le joystick, « Coup », « Esquive », « Compétence ». Une zone rouge au sol annonce chaque coup du boss. | Aim with the mouse and click to strike (hold to chain three strikes), Space to dodge, Z Q S D to move, right click or E for your skill when the gauge is full. On touch: joystick, Strike, Dodge, Skill. A red zone on the ground warns you before every boss blow. |
| `aide.point3` | Tu as trois cœurs. Les gelées et les chauves-souris font mal aussi. | You have three hearts. Slimes and bats hurt too. |

### comp (`comp.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `comp.tourbillon.nom` | Tourbillon | Whirlwind |
| `comp.tourbillon.effet` | Tournoie {n} s et fauche tout autour. | Spins for {n} s, cutting down everything around. |
| `comp.bond.nom` | Bond écrasant | Crushing leap |
| `comp.bond.effet` | Saute de {n} m : onde de choc, ennemis étourdis. | Leaps {n} m: shockwave, enemies stunned. |
| `comp.bouclier.nom` | Lancer de bouclier | Shield throw |
| `comp.bouclier.effet` | Traverse {n} ennemis, puis revient. | Pierces {n} enemies, then comes back. |

### depart (`depart.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `depart.titre` | TA COMPÉTENCE | YOUR SKILL |
| `depart.aria` | Choisis ta compétence avant de partir | Pick your skill before you start |

### epreuve (`epreuve.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `epreuve.debut` | SALLE D'ÉPREUVE | TRIAL ROOM |
| `epreuve.vague` | VAGUE {n}/{total} | WAVE {n}/{total} |
| `epreuve.fin` | SALLE VAINCUE | ROOM CLEARED |

### Fin de partie (`fin.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fin.boss` | Boss du jour : {boss} | Boss of the day: {boss} |
| `fin.competence` | Compétence : {nom} | Skill: {nom} |
| `fin.cartes` | Cartes choisies : {liste} | Cards picked: {liste} |
| `fin.aucuneCarte` | Aucune carte choisie | No card picked |
| `fin.diamant` | Le Diamant : {temps}{strategie} | The Diamond: {temps}{strategie} |

### kit (`kit.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### medailles (`medailles.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `medailles.titre` | Médailles des {n} prochains jours | Medals for the next {n} days |
| `medailles.col.jour` | Jour | Day |
| `medailles.col.pilote` | Pilote de référence | Reference pilot |
| `medailles.col.seuils` | Médailles | Medals |
| `medailles.col.humain` | Pilote humanisé | Humanised pilot |
| `medailles.diamant` | Diamant | Diamond |
| `medailles.or` | Or | Gold |
| `medailles.argent` | Argent | Silver |
| `medailles.bronze` | Bronze | Bronze |

### monstre (`monstre.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `monstre.nom.gelee` | Gelée | Jelly |
| `monstre.nom.chauveSouris` | Chauve-souris | Bat |
| `monstre.nom.gelaton` | Gélaton | Jellet |
| `monstre.nom.cracheur` | Cracheur | Spitter |
| `monstre.nom.chaman` | Chaman | Shaman |
| `monstre.nom.totem` | Totem | Totem |
| `monstre.nom.porteBouclier` | Porte-bouclier | Shield-bearer |
| `monstre.elite` | Élite | Elite |

### Page (titre, chargement) (`page.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Rush — Du Jour | Rush — Du Jour |

### Partie (surimpressions) (`hud.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.boss` | {nom} {pct} % | {nom} {pct}% |
| `hud.phase` | Phase {n} | Phase {n} |
| `hud.tues` | Tués {n} | Kills {n} |
| `hud.niveau` | Nv {n} | Lv {n} |
| `hud.xp` | XP {n} sur {total} | XP {n} of {total} |
| `hud.bossDistance` | BOSS {m} m | BOSS {m} m |
| `hud.coeurs` | Cœurs : {n} sur {total} | Hearts: {n} of {total} |

### scene (`scene.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Le niveau du jour : un chevalier, un chemin, l'arène du boss | Today's level: a knight, a path, the boss's arena |

### signature (`signature.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `signature.tourbillon` | Le tourbillon dure {n} % de plus. | The whirlwind lasts {n} % longer. |
| `signature.bond` | Le bond étourdit {n} s de plus. | The leap stuns {n} s longer. |
| `signature.bouclier` | Le bouclier traverse {n} ennemis de plus. | The shield pierces {n} more enemies. |

### strategie (`strategie.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `strategie.foncer` | foncer | rush |
| `strategie.peu` | un peu d'XP | a little XP |
| `strategie.beaucoup` | beaucoup d'XP | lots of XP |

### Thèmes (`theme.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.prairie` | Prairie | Meadow |
| `theme.carriere` | Carrière | Quarry |
| `theme.sousbois` | Sous-bois | Woods |

### tune (`tune.*`, `apps/rush/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `tune.ouvrir` | Réglages | Tuning |
| `tune.titre` | Sensations | Feel |
| `tune.note` | Un réglage de la simulation relance la partie, qui n'est plus classable. | Changing a simulation setting restarts the run, which is then not ranked. |
| `tune.json` | Réglages à copier | Settings to copy |
| `tune.exporter` | Exporter | Export |
| `tune.copie` | Copié | Copied |
| `tune.retablir` | Rétablir | Reset |
| `tune.fermer` | Fermer | Close |
| `tune.vitesse` | Vitesse du chevalier (cm/s) | Knight speed (cm/s) |
| `tune.portee` | Portée du coup (cm) | Strike reach (cm) |
| `tune.arc` | Demi-ouverture de l'arc (°) | Half arc (°) |
| `tune.cadence` | Durée d'un coup (ticks) | Strike length (ticks) |
| `tune.anticipation` | Anticipation du coup (ticks) | Strike wind-up (ticks) |
| `tune.degats` | Dégâts d'un coup (%) | Strike damage (%) |
| `tune.coupFinal` | Coup final (% d'un coup) | Finisher (% of a strike) |
| `tune.engagement` | Engagement dans le coup (%) | Lunge during a strike (%) |
| `tune.recul` | Recul des monstres | Monster knockback |
| `tune.fenetreEsquive` | Invincibilité de l'esquive (ticks) | Dodge invincibility (ticks) |
| `tune.golemVie` | Vie du golem | Golem health |
| `tune.golemCadence` | Repos du golem (ticks) | Golem rest (ticks) |
| `tune.rythme` | Rythme des ennemis (%, 100 = défaut) | Enemy tempo (%, 100 = default) |
| `tune.courseDelai` | Course : délai sans combat (ticks) | Run: calm delay (ticks) |
| `tune.courseMontee` | Course : montée (ticks) | Run: ramp-up (ticks) |
| `tune.courseFacteur` | Course : vitesse (% de la marche) | Run: speed (% of walk) |
| `tune.courseRayon` | Course : rayon d'alerte (cm) | Run: alert radius (cm) |
| `tune.xpGelee` | XP d'une gelée | Slime XP |
| `tune.xpChauve` | XP d'une chauve-souris | Bat XP |
| `tune.xpBase` | XP du niveau 2 | XP for level 2 |
| `tune.xpPas` | XP en plus par niveau | Extra XP per level |
| `tune.xpCamp` | XP d'un camp (% du chemin) | Camp XP (% of the path's) |
| `tune.aimant` | Aimant des gemmes (cm) | Gem magnet (cm) |
| `tune.lourdeDegats` | Lame lourde : dégâts (%/palier) | Heavy blade: damage (%/tier) |
| `tune.lourdeLenteur` | Lame lourde : lenteur (%/palier) | Heavy blade: slowness (%/tier) |
| `tune.allongePortee` | Allonge : portée (%/palier) | Reach: range (%/tier) |
| `tune.allongeArc` | Allonge : arc (°/palier) | Reach: arc (°/tier) |
| `tune.cadenceGain` | Cadence : gain (%/palier) | Tempo: gain (%/tier) |
| `tune.ondeDegats` | Onde d'épée : dégâts (% du 3ᵉ coup) | Sword wave: damage (% of the 3rd strike) |
| `tune.ondePortee` | Onde d'épée : portée (cm) | Sword wave: range (cm) |
| `tune.bottesVitesse` | Bottes : vitesse (%/palier) | Boots: speed (%/tier) |
| `tune.esquiveLongue` | Esquive longue (%/palier) | Long dodge (%/tier) |
| `tune.esquiveVive` | Esquive vive (ticks/palier) | Quick dodge (ticks/tier) |
| `tune.tranchanteDegats` | Esquive tranchante : dégâts (%) | Cutting dodge: damage (%) |
| `tune.volVie` | Vol de vie : monstres par cœur | Life steal: monsters per heart |
| `tune.briseDegats` | Brise-pierre : boss (%/palier) | Stonebreaker: boss (%/tier) |
| `tune.aimantGain` | Aimant : rayon (%/palier) | Magnet: radius (%/tier) |
| `tune.affinite` | Affinité du boss (%/palier favori) | Boss affinity (%/favoured tier) |
| `tune.arretImage` | Arrêt du coup final (ms) | Finisher hit stop (ms) |
| `tune.arretPhase` | Arrêt de la phase 2 (ms) | Phase 2 hit stop (ms) |
| `tune.secousse` | Secousse de caméra (%) | Camera shake (%) |
| `tune.eclats` | Éclats (%) | Particles (%) |
| `tune.angle` | Caméra : angle (° au-dessus de l'horizon) | Camera: angle (° above the horizon) |
| `tune.distance` | Caméra : distance de base (m) | Camera: base distance (m) |
| `tune.champ` | Caméra : champ (°) | Camera: field of view (°) |
| `tune.eclair` | Éclair blanc (images) | White flash (frames) |

## Vertige

### Accueil (`accueil.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.clair` | À remplacer : une phrase d'accroche pour le thème « Clair ». | To replace: a tagline for the “Light” theme. |
| `accueil.phrase.sombre` | À remplacer : une phrase d'accroche pour le thème « Sombre ». | To replace: a tagline for the “Dark” theme. |

### Commandes (`commandes.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.avant` | Avancer | Move forward |
| `commandes.action.arriere` | Reculer | Move back |
| `commandes.action.gauche` | Aller à gauche | Move left |
| `commandes.action.droite` | Aller à droite | Move right |
| `commandes.action.saut` | Sauter (et sauter d'un mur) | Jump (and wall jump) |
| `commandes.action.dash` | Dash | Dash |
| `commandes.action.reprendre` | Revenir au dernier palier (le chrono continue) | Back to the last platform (the clock keeps running) |

### Comment jouer (`aide.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | À remplacer : le but du jeu en une phrase. | To replace: the goal of the game in one sentence. |
| `aide.point2` | À remplacer : ce que fait le joueur, en une phrase. | To replace: what the player does, in one sentence. |
| `aide.point3` | À remplacer : comment les égalités se départagent. | To replace: how ties are broken. |

### confort (`confort.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `confort.ouvrir` | Confort | Comfort |
| `confort.titre` | Confort de jeu | Comfort settings |
| `confort.sensibilite` | Sensibilité de la souris | Mouse sensitivity |
| `confort.champ` | Champ de vision | Field of view |
| `confort.roulis` | Inclinaison de la caméra sur le mur | Camera tilt on the wall |
| `confort.balancement` | Balancement de la caméra à la marche | Camera sway while walking |
| `confort.fermer` | Fermer | Close |

### etat (`etat.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `etat.dash` | Dash | Dash |
| `etat.mur` | Course sur le mur | Wall run |
| `etat.gravite` | Gravité tournée | Gravity turned |

### kit (`kit.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### Page (titre, chargement) (`page.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Vertige — Du Jour | Vertige — Du Jour |

### Partie (surimpressions) (`hud.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.gemmes` | {n} / {total} gemmes | {n} / {total} gems |

### scene (`scene.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Vue à la première personne de Vertige : un parcours de plateformes au-dessus des nuages | First-person view of Vertige: a course of platforms above the clouds |
| `scene.tactile` | À jouer sur ordinateur, au clavier et à la souris, ou à la manette. | Play on a computer, with keyboard and mouse, or with a gamepad. |
| `scene.verrou` | Cliquer pour jouer | Click to play |
| `scene.verrou.reprise` | Cliquer pour reprendre la souris | Click to take the mouse back |

### Thèmes (`theme.*`, `apps/vertige/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.clair` | Clair (à remplacer) | Light (to replace) |
| `theme.sombre` | Sombre (à remplacer) | Dark (to replace) |

## Gravity

### Accueil (`accueil.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.foret` | Le sol, le plafond : même combat. Tant que tu touches quelque chose. | Floor or ceiling, same deal. As long as you're touching something. |
| `accueil.phrase.usine` | Sur les tapis, tout va plus vite. Toi aussi, que ça te plaise ou non. | On the belts, everything goes faster. So do you, like it or not. |
| `accueil.phrase.glace` | Impossible de prendre appui sur la glace : inverse avant, ou après. | You can't push off ice: flip before it, or after. |
| `accueil.phrase.nuit` | Les blocs s'allument et s'éteignent : traverse en rythme. | Blocks switch on and off: cross on the beat. |
| `accueil.phrase.neon` | Deux couleurs, une seule solide à la fois : suis le battement. | Two colors, only one solid at a time: follow the beat. |

### annonce (`annonce.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `annonce.foret` | Forêt : les courants d'air te portent | Forest: air currents carry you |
| `annonce.usine` | Usine : les tapis roulants te poussent | Factory: conveyor belts push you |
| `annonce.glace` | Glace : impossible de t'inverser dessus | Ice: no flipping on it |
| `annonce.nuit` | Nuit : les blocs clignotent avant de s'éteindre | Night: blocks blink before they go out |
| `annonce.neon` | Néon : une seule couleur est solide | Neon: only one color is solid |
| `annonce.gravite` | Gravité : touche pour l'inverser | Gravity: touch to flip it |
| `annonce.avion` | Avion : maintiens pour monter | Plane: hold to climb |
| `annonce.onde` | Onde : maintiens pour monter en diagonale | Wave: hold to climb diagonally |
| `annonce.ressort` | Ressort : touche pour bondir, même en l'air | Spring: touch to bounce, even in midair |
| `annonce.scies` | Nouveau : les scies, passe de l'autre côté | New: saws, go around the other side |
| `annonce.fragiles` | Nouveau : les sols fragiles, ne t'y attarde pas | New: fragile floors, don't linger |
| `annonce.lasers` | Nouveau : les lasers, un trait pâle prévient | New: lasers, a pale line warns you |

### aujourdhui (`aujourdhui.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aujourdhui.ordre` | L'ordre des thèmes, le même pour tous | Today's theme order, the same for everyone |
| `aujourdhui.boucle` | Un thème tous les {m} m, puis la boucle reprend, plus vite. | A new theme every {m} m, then the loop starts over, faster. |
| `aujourdhui.seuils` | Médailles du jour | Today's medals |
| `aujourdhui.seuils.calcul` | Médailles du jour : calcul en cours… | Today's medals: working them out… |

### bilan (`bilan.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bilan.distance` | Distance | Distance |
| `bilan.metres` | {m} m | {m} m |
| `bilan.pieces` | Pièces | Coins |
| `bilan.gemmes` | Gemmes | Gems |
| `bilan.theme` | Thème atteint | Theme reached |
| `bilan.mult` | Multiplicateur max | Max multiplier |

### Commandes (`commandes.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.toucher` | Toucher (inverser, voler, bondir) | Press (flip, fly, bounce) |

### Comment jouer (`aide.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | Tu cours tout seul, vers la droite. Le chemin est le même pour tout le monde aujourd'hui. | You run on your own, to the right. Everyone gets the same path today. |
| `aide.point2` | Touche l'écran, clique ou appuie sur Espace : la gravité s'inverse. Seulement quand tu touches une surface : sol, plafond ou plateforme. | Touch the screen, click or press Space: gravity flips. Only while you're touching a surface: floor, ceiling or platform. |
| `aide.point3` | Le rouge tue, le vide aussi, et le bord gauche de l'écran. Ramasse les pièces (10 points) et les gemmes (100). | Red kills. So do the void and the left edge of the screen. Grab coins (10 points) and gems (100). |
| `aide.bloc.usine` | Usine, tapis roulants : ils te poussent plus vite. | Factory: conveyor belts push you along faster. |
| `aide.bloc.glace` | Glace : trop glissante pour prendre appui. Pas d'inversion dessus. | Ice: too slippery to push off. No flipping on it. |
| `aide.bloc.nuit` | Nuit : des blocs s'allument et s'éteignent en rythme, et clignotent avant de s'éteindre. | Night: blocks switch on and off in rhythm, and blink before they go out. |
| `aide.bloc.neon` | Néon : deux couleurs, une seule est solide à la fois. | Neon: two colors, and only one is solid at a time. |
| `aide.bloc.foret` | Forêt, courants d'air : ils te portent vers le haut. | Forest: air currents lift you up. |
| `aide.bloc.inverseur` | Partout, l'inverseur : il change ta gravité dès que tu le touches. | Any theme: the gravity switch flips your gravity the moment you touch it. |
| `aide.mode.avion` | Portail avion : maintiens pour monter, relâche pour descendre. Le sol et le plafond ne tuent pas. | Plane gate: hold to climb, release to dive. The floor and ceiling don't kill you. |
| `aide.mode.onde` | Portail onde : maintiens pour monter à 45°, relâche pour descendre à 45°. Les piques bordent le couloir. | Wave gate: hold to climb at 45°, release to drop at 45°. Spikes line the corridor. |
| `aide.mode.ressort` | Portail ressort : chaque appui est un bond, même en l'air. | Spring gate: every press is a bounce, even in midair. |
| `aide.danger.scies` | Les scies (rouge) vont et viennent sur leur rail : passe de l'autre côté. | Saws (red) slide back and forth on their rail: go around on the other side. |
| `aide.danger.fragiles` | Les sols fragiles craquent quand tu t'y poses et tombent peu après : on peut s'y poser, pas y rester. | Fragile floors crack when you land on them and fall soon after: you can land, not stay. |
| `aide.danger.lasers` | Les lasers s'annoncent par un trait pâle, puis brûlent : ne reste pas sur leur chemin. | Lasers show a pale line first, then burn: don't stay in their way. |
| `aide.vitesse` | Portails ›, ›› et ››› : tu vas plus vite jusqu'au suivant ; deux tirets : plus lent. Des lignes filent quand ça va très vite. | Gates ›, ›› and ›››: you go faster until the next one; two dashes: slower. Lines streak by at top speed. |
| `aide.bouclier` | Bouclier : il te sauve une fois (un pique, une chute, le bord de l'écran). Il est au même endroit pour tout le monde. | Shield: saves you once (a spike, a fall, the screen edge). It sits in the same spot for everyone. |
| `aide.aimant` | Aimant : pendant 8 secondes, les pièces proches viennent à toi. | Magnet: for 8 seconds, nearby coins fly to you. |
| `aide.mult` | Multiplicateur : +1 toutes les 10 pièces d'affilée, jusqu'à ×5. Une pièce ratée, et il retombe à ×1. | Multiplier: +1 every 10 coins in a row, up to ×5. Miss a coin and it drops back to ×1. |

### essai (`essai.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `essai.robot` | Le robot joue | The robot is playing |
| `essai.reglage` | Réglage d'essai · {liste} | Test setting · {liste} |
| `essai.reglage.vitesse` | départ {v} m/s | start {v} m/s |
| `essai.reglage.plafond` | plafond {v} m/s | cap {v} m/s |
| `essai.reglage.pente` | +1 m/s tous les {v} m | +1 m/s every {v} m |
| `essai.reglage.courbe` | courbe {v} | curve {v} |
| `essai.reglage.gravite` | gravité {v} | gravity {v} |
| `essai.reglage.longueur` | {v} morceaux par thème | {v} chunks per theme |
| `essai.reglage.medailles` | médailles à {v} % | medals at {v}% |

### Fin de partie (`fin.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `fin.encore.bronze` | Encore {reste} points pour le Bronze | {reste} more points for Bronze |
| `fin.encore.argent` | Encore {reste} points pour l'Argent | {reste} more points for Silver |
| `fin.encore.or` | Encore {reste} points pour l'Or | {reste} more points for Gold |
| `fin.encore.diamant` | Encore {reste} points pour le Diamant | {reste} more points for Diamond |

### kit (`kit.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### mode (`mode.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mode.gravite` | Gravité | Gravity |
| `mode.avion` | Avion | Plane |
| `mode.onde` | Onde | Wave |
| `mode.ressort` | Ressort | Spring |

### mort (`mort.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mort.vide` | Tombé dans le vide | Fell into the void |
| `mort.pique` | Touché par un pique | Hit a spike |
| `mort.scie` | Découpé par une scie | Sliced by a saw |
| `mort.laser` | Grillé par un laser | Fried by a laser |
| `mort.bord` | Rattrapé par le bord de l'écran | Caught by the edge of the screen |
| `mort.temps` | Temps écoulé : dix minutes ! | Time's up: ten minutes! |

### Page (titre, chargement) (`page.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Gravity — Du Jour | Gravity — Du Jour |

### Partie (surimpressions) (`hud.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.detail` | {m} m · ×{mult} | {m} m · ×{mult} |
| `hud.pieces.une` | {n} pièce | {n} coin |
| `hud.pieces.autres` | {n} pièces | {n} coins |
| `hud.obtenue` | {medaille} obtenu | {medaille} earned |
| `hud.aimant` | {s} s | {s} s |

### Portail (`portail.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `portail.lent` | Plus lent | Slower |
| `portail.v1` | Plus vite › | Faster › |
| `portail.v2` | Plus vite ›› | Faster ›› |
| `portail.v3` | Plus vite ››› | Faster ››› |

### scene (`scene.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Le coureur et le niveau du jour : touche l'écran pour inverser la gravité, maintiens-le pour voler | The runner and today's level: touch the screen to flip gravity, hold it to fly |

### Thèmes (`theme.*`, `apps/gravity/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.foret` | Forêt | Forest |
| `theme.usine` | Usine | Factory |
| `theme.glace` | Glace | Ice |
| `theme.nuit` | Nuit | Night |
| `theme.neon` | Néon | Neon |
| `theme.foret.meca` | Courants d'air | Air currents |
| `theme.usine.meca` | Tapis roulants | Conveyor belts |
| `theme.glace.meca` | Sols de glace | Icy floors |
| `theme.nuit.meca` | Blocs clignotants | Blinking blocks |
| `theme.neon.meca` | Blocs alternés | Alternating blocks |

## Pinball

### Accueil (`accueil.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.foire` | Pommes d'amour et chamboule-tout : tout ce qui sonne rapporte. | Candy apples and tin cans: everything that rings scores. |
| `accueil.phrase.ocean` | Les bulles rebondissent doucement : vise les coquillages. | Bubbles bounce softly: aim for the shells. |
| `accueil.phrase.espace` | Entre planètes et satellites, la bille flotte presque. | Between planets and satellites, the ball almost floats. |
| `accueil.phrase.volcan` | Les braises brûlent, les rochers tiennent bon : frappe fort. | Embers burn, rocks hold firm: hit hard. |

### aujourdhui (`aujourdhui.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aujourdhui.boucle` | La mission réussie allume le verrou ; deux billes verrouillées lancent la multibille et ses jackpots, puis la mission revient plus haut. | Completing the mission lights the lock; two locked balls start multiball and its jackpots, then the mission comes back higher. |
| `aujourdhui.debloques` | Porte (cibles ou orbite), poteau sauveur (lampes des couloirs de retour) et aiguillage de la rampe : chacun se débloque en visant. | Gate (targets or orbit), kickback post (return lane lamps) and the ramp switch: each one unlocks when you aim for it. |
| `aujourdhui.mission` | Mission | Mission |
| `aujourdhui.mission.gain` | +{points} et un cran de multiplicateur, de plus en plus à chaque niveau | +{points} and one step of multiplier, more at every level |
| `aujourdhui.table` | Sur la table | On the table |
| `aujourdhui.plan` | Plan : {plan} | Layout: {plan} |
| `aujourdhui.medailles` | Médailles du jour | Today's medals |
| `aujourdhui.apercu` | Aperçu de la table du jour : {theme} | Preview of today's table: {theme} |
| `aujourdhui.seuils.calcul` | Seuils en calcul… | Thresholds being calculated… |

### Commandes (`commandes.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.gauche` | Batteur gauche | Left flipper |
| `commandes.action.droite` | Batteur droit | Right flipper |
| `commandes.action.lanceur` | Lanceur | Launcher |

### Comment jouer (`aide.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | Une table de flipper par jour, la même pour tous. Trois billes, quinze minutes au plus : fais le plus de points possible. | One pinball table a day, the same for everyone. Three balls, fifteen minutes at most: score as many points as you can. |
| `aide.point2` | Batteur gauche : {gauche} ; batteur droit : {droite} (ou la moitié gauche ou droite de l'écran). Pour lancer, maintiens {lanceur} (ou touche l'écran) puis relâche : plus tu tiens, plus la bille part fort. | Left flipper: {gauche}; right flipper: {droite} (or touch the left or right half of the screen). To launch, hold {lanceur} (or touch the screen) then let go: the longer you hold, the harder the ball goes. |
| `aide.point3` | Ton score du jour est celui de ta meilleure partie : rejoue autant que tu veux, seule la meilleure compte au classement. | Your score for the day is your best game: play as often as you like, only the best one counts on the leaderboard. |
| `aide.point4` | La mission du jour change avec la table : tours de manège, plongées dans le tourbillon, passages par les portails ou geysers déclenchés. Réussis-la : elle rapporte des points et un cran de multiplicateur, et elle allume le verrou (point 8). | Today's mission changes with the table: carousel laps, whirlpool dives, trips through the portals or geysers set off. Complete it: it earns points and one step of multiplier, and it lights the lock (point 8). |
| `aide.point5` | Le multiplicateur va de ×1 à ×6 et multiplie chaque point que tu marques. Il monte d'un cran quand tu réussis la mission et quand tu allumes les trois lampes du haut de la table. | The multiplier goes from ×1 to ×6 and multiplies every point you score. It goes up one step when you complete the mission and when you light the three lamps at the top of the table. |
| `aide.point6` | Bille sauvée : une bille perdue juste après son lancer revient au lanceur, une fois par bille. Les batteurs, eux, ne pardonnent rien : à toi de viser. | Ball save: a ball lost just after launch comes back to the launcher, once per ball. The flippers forgive nothing, though: aim well. |
| `aide.point7` | Les rampes et l'orbite se prennent en visant la flèche de leur entrée, assez vite : la bille roule au-dessus de la table et rapporte des points quand elle arrive au bout. Deux rails de suite avant que la jauge du combo ne se vide, et le combo monte : chaque rail rapporte plus. | Ramps and the orbit are taken by aiming at the arrow at their entrance, fast enough: the ball rolls above the table and scores when it reaches the end. Two rails in a row before the combo gauge runs out, and the combo goes up: each rail is worth more. |
| `aide.point8` | La boucle en une phrase : réussis la mission pour allumer le verrou (le trou marqué « VERROU »), puis verrouille-y deux billes pour lancer la multibille. Dans le détail, la multibille, ce sont trois billes en jeu (elles partent toutes seules du lanceur, même celles qui y reviennent : rien à tenir), et chaque prise de l'élément du thème rapporte un jackpot de plus en plus gros. Quand il ne reste qu'une bille, la mission revient, plus haut et plus généreuse. | The loop in one sentence: complete the mission to light the lock (the hole marked “LOCK”), then lock two balls in it to start multiball. In detail, multiball means three balls in play (they launch by themselves, even any that come back to the plunger lane: nothing to hold), and every hit on the theme element earns a bigger and bigger jackpot. When one ball is left, the mission comes back, higher and more generous. |
| `aide.point9` | Trois déblocages : la banque de cibles complète ouvre la porte (sans cibles, c'est l'orbite menée à son bout) — passe-la pour de gros points et un pas de mission ; allume les lampes des deux couloirs de retour, le poteau sort entre les batteurs et renvoie la bille — une seule fois par bille : une fois servi, il ne se réarme qu'à la bille suivante ; verrou allumé, la rampe à l'aiguillage mène la bille droit au verrou (en multibille : à l'élément du thème, pour un jackpot). | Three unlocks: completing the target bank opens the gate (with no targets, ride the orbit to its end) — go through it for big points and a mission step; light the lamps of both return lanes and the post pops up between the flippers and kicks the ball back — once per ball: once it has served, it only re-arms for the next ball; with the lock lit, the ramp switch sends the ball straight to the lock (in multiball: to the theme element, for a jackpot). |
| `aide.point10` | Les flèches peintes au sol disent quoi viser maintenant : discrètes quand rien ne presse, elles s'allument et clignotent selon le moment — jaune : l'élément de la mission (et la porte ouverte) ; bleu : le verrou allumé, et la rampe dont l'aiguillage y mène ; rose : l'élément du thème pendant la multibille, pour le jackpot ; vert : le rail suivant quand un combo est en cours. Trois flèches vives au plus. Seuls l'élément de la mission, le verrou et la porte ouverte portent une plaque. | The arrows painted on the table tell you what to aim at right now: dim when nothing is pressing, they light up and blink according to the moment — yellow: the mission element (and the open gate); blue: the lit lock, and the ramp whose switch leads to it; pink: the theme element during multiball, for the jackpot; green: the next rail while a combo is running. Three bright arrows at most. Only the mission element, the lock and the open gate carry a plate. |

### kit (`kit.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### mission (`mission.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mission.texte.manege` | Fais {but} tours de manège | Ride the carousel {but} times |
| `mission.texte.tourbillon` | Plonge {but} fois dans le tourbillon | Dive into the whirlpool {but} times |
| `mission.texte.portail` | Passe {but} fois par le portail | Go through the portal {but} times |
| `mission.texte.geyser` | Déclenche {but} geysers | Set off {but} geysers |

### module (`module.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `module.bumpers.foire` | Pommes d'amour | Candy apples |
| `module.cibles.foire` | Chamboule-tout | Tin-can toss |
| `module.spinner.foire` | Grande roue | Big wheel |
| `module.trou.foire` | Stand de tir | Shooting gallery |
| `module.bumpers.ocean` | Bulles | Bubbles |
| `module.cibles.ocean` | Coquillages | Shells |
| `module.spinner.ocean` | Hélice | Propeller |
| `module.trou.ocean` | Pieuvre | Octopus |
| `module.bumpers.espace` | Planètes | Planets |
| `module.cibles.espace` | Satellites | Satellites |
| `module.spinner.espace` | Radar | Radar |
| `module.trou.espace` | Sonde | Probe |
| `module.bumpers.volcan` | Braises | Embers |
| `module.cibles.volcan` | Rochers | Rocks |
| `module.spinner.volcan` | Moulin | Mill |
| `module.trou.volcan` | Cratère | Crater |
| `module.manege` | Manège | Carousel |
| `module.tourbillon` | Tourbillon | Whirlpool |
| `module.trouNoir` | Trou noir | Black hole |
| `module.portailA` | Portail A | Portal A |
| `module.portailB` | Portail B | Portal B |
| `module.asteroide` | Astéroïde | Asteroid |
| `module.porte` | Porte | Gate |
| `module.geyser` | Geyser | Geyser |
| `module.coulee` | Coulée | Lava flow |
| `module.rampe.foire` | Montagnes russes | Roller coaster |
| `module.rampe.ocean` | Toboggan | Water slide |
| `module.rampe.espace` | Tube orbital | Orbital tube |
| `module.rampe.volcan` | Wagonnet | Mine cart |
| `module.orbite.foire` | Grand huit | Big dipper |
| `module.orbite.ocean` | Courant | Current |
| `module.orbite.espace` | Orbite | Orbit |
| `module.orbite.volcan` | Galerie | Gallery |

### Page (titre, chargement) (`page.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Pinball — Du Jour | Pinball — Du Jour |

### Partie (surimpressions) (`hud.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.detail` | ×{mult} · Billes : {billes} | ×{mult} · Balls: {billes} |
| `hud.aide.lancer` | Maintiens, puis relâche pour lancer | Hold, then release to launch |
| `hud.clavier.lancer` | Maintiens, relâche : lancer | Hold, release: launch |
| `hud.score.aria` | Score : {score} | Score: {score} |
| `hud.mult.aria` | Multiplicateur ×{mult} | Multiplier ×{mult} |
| `hud.billes.aria` | Billes : {n} sur {total} | Balls: {n} of {total} |
| `hud.mission.nom.manege` | Manège | Carousel |
| `hud.mission.nom.tourbillon` | Tourbillon | Whirlpool |
| `hud.mission.nom.portail` | Portails | Portals |
| `hud.mission.nom.geyser` | Geysers | Geysers |
| `hud.mission.reussie` | Réussie | Complete |
| `hud.mission.gain` | +{points} | +{points} |
| `hud.rail.gain` | +{points} | +{points} |
| `hud.combo` | Combo ×{n} | Combo ×{n} |
| `hud.combo.aria` | Combo ×{n} | Combo ×{n} |
| `hud.niveau` | Niveau {n} | Level {n} |
| `hud.niveau.aria` | Mission, niveau {n} | Mission, level {n} |
| `hud.verrou.aria` | Billes verrouillées : {n} sur {total} | Locked balls: {n} of {total} |
| `hud.verrou.allume` | Verrou allumé | Lock is lit |
| `hud.mission.suite` | → verrou | → lock |
| `hud.mission.suite.aria` | Réussir la mission allume le verrou | Completing the mission lights the lock |
| `hud.poteau` | Poteau | Post |
| `hud.poteau.arme` | Poteau armé | Post armed |
| `hud.poteau.aria` | Poteau sauveur : {n} lampe(s) allumée(s) sur 2 | Kickback post: {n} lamp(s) lit out of 2 |
| `hud.poteau.arme.aria` | Poteau sauveur armé | Kickback post armed |
| `hud.porte.gain` | PORTE +{points} | GATE +{points} |
| `hud.multibille` | MULTIBILLE | MULTIBALL |
| `hud.multibille.aria` | Multibille : prochain jackpot {points} | Multiball: next jackpot {points} |
| `hud.jackpot.prochain` | Jackpot {points} | Jackpot {points} |
| `hud.jackpot.gain` | JACKPOT +{points} | JACKPOT +{points} |

### plan (`plan.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `plan.doublette` | Doublette | Double ramp |
| `plan.tremplin` | Tremplin | Ramp-up |
| `plan.bretelle` | Bretelle | Sliproad |
| `plan.boucle` | Boucle | Loop |

### plaque (`plaque.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `plaque.verrou` | VERROU | LOCK |
| `plaque.jackpot` | JACKPOT | JACKPOT |
| `plaque.portails` | PORTAILS | PORTALS |

### robot (`robot.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `robot.joue` | Le robot joue | The robot plays |

### scene (`scene.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | La table de flipper du jour : deux batteurs en bas, trois billes | Today's pinball table: two flippers at the bottom, three balls |
| `scene.sauvee` | Bille sauvée ! | Ball saved! |
| `scene.multibille` | MULTIBILLE ! | MULTIBALL! |
| `scene.porte.ouvre` | PORTE OUVERTE | GATE OPEN |
| `scene.poteau.arme` | POTEAU ARMÉ | POST ARMED |
| `scene.poteau.sauve` | BILLE RENVOYÉE ! | BALL KICKED BACK! |
| `scene.verrou.allume` | VERROU ALLUMÉ ! | LOCK IS LIT! |
| `scene.verrouillee` | BILLE VERROUILLÉE | BALL LOCKED |
| `scene.niveau` | MISSION NIVEAU {n} | MISSION LEVEL {n} |
| `scene.jackpot` | JACKPOT +{points} | JACKPOT +{points} |

### Thèmes (`theme.*`, `apps/pinball/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.foire` | Fête foraine | Funfair |
| `theme.ocean` | Océan | Ocean |
| `theme.espace` | Espace | Space |
| `theme.volcan` | Volcan | Volcano |

## Pile poil

### Accueil (`accueil.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `accueil.phrase.unique` | À remplacer (lot de la plateforme : mentions) : Arrête le curseur pile sur la cible. | To replace (platform lot: legal notice): Stop the cursor right on the target. |

### bilan (`bilan.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `bilan.piles` | « Pile » | “Pile” |
| `bilan.enchaine` | Plus long enchaînement | Longest chain |
| `bilan.ratees` | Ratées | Missed |
| `bilan.surDix` | {n} sur 10 | {n} out of 10 |

### Commandes (`commandes.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `commandes.action.arreter` | Arrêter le curseur | Stop the cursor |

### Comment jouer (`aide.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `aide.point1` | À remplacer (lot de la plateforme : mentions) : 10 jauges. Le curseur va et vient : touche l'écran (ou {arreter}) pour l'arrêter. | To replace (platform lot: legal notice): 10 gauges. The cursor sweeps back and forth: tap the screen (or {arreter}) to stop it. |
| `aide.point2` | À remplacer (lot de la plateforme : mentions) : Au centre de la cible : 100 points. Pile au centre : bonus, qui grimpe si tu enchaînes. | To replace (platform lot: legal notice): Centre of the target: 100 points. Dead centre: a bonus, which grows if you chain them. |
| `aide.point3` | À remplacer (lot de la plateforme : mentions) : De jauge en jauge, ça accélère et la cible rétrécit. Les trois dernières bougent. | To replace (platform lot: legal notice): Gauge after gauge, it speeds up and the target shrinks. The last three move. |

### kit (`kit.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `kit.accueil.aria` | Accueil du jeu | Game home |
| `kit.accueil.jouer` | Jouer | Play |
| `kit.accueil.aide` | Comment jouer | How to play |
| `kit.accueil.reglages` | Réglages | Settings |
| `kit.accueil.archives` | Archives | Archives |
| `kit.accueil.bientot` | Bientôt | Soon |
| `kit.accueil.aujourdhui` | Aujourd'hui | Today |
| `kit.accueil.record` | Ton record | Your record |
| `kit.accueil.record.aucun` | Pas encore joué aujourd'hui | Not played yet today |
| `kit.accueil.record.sous` | {medaille} · {envoi} | {medaille} · {envoi} |
| `kit.accueil.serie` | Ta série | Your streak |
| `kit.accueil.classement` | Classement du jour | Today's ranking |
| `kit.accueil.toutLeClassement` | Tout le classement › | Full ranking › |
| `kit.accueil.prochaine` | Prochaine partie dans | Next game in |
| `kit.accueil.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.accueil.attente` | Chargement du jeu… | Loading the game… |
| `kit.accueil.echec` | Le jeu n'a pas pu se charger. Réessaie. | The game could not load. Try again. |
| `kit.accueil.numero` | Partie n° {numero} · {theme} | Game no. {numero} · {theme} |
| `kit.accueil.sansNumero` | {theme} | {theme} |
| `kit.accueil.pasEncore` | Cette partie n'est pas encore sortie : voici celle d'aujourd'hui. | That game is not out yet: here is today's. |
| `kit.classement.titre` | Classement | Ranking |
| `kit.classement.vide` | Personne n'est encore classé aujourd'hui. | Nobody is ranked yet today. |
| `kit.classement.chargement` | Chargement du classement… | Loading the ranking… |
| `kit.classement.indisponible` | Classement indisponible pour le moment. | Ranking unavailable for now. |
| `kit.classement.fermer` | Fermer | Close |
| `kit.pause.aria` | Pause | Pause |
| `kit.pause.titre` | Pause | Pause |
| `kit.pause.reprendre` | Reprendre | Resume |
| `kit.pause.recommencer` | Recommencer | Restart |
| `kit.pause.aide` | Comment jouer | How to play |
| `kit.pause.reglages` | Réglages | Settings |
| `kit.pause.accueil` | Accueil | Home |
| `kit.pause.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.pause.mentions` | Mentions légales | Legal notice |
| `kit.pause.etat` | Score : {score} | Score: {score} |
| `kit.fin.aria` | Fin de la partie | End of the game |
| `kit.fin.titre` | Partie terminée | Game over |
| `kit.fin.rang` | {rang}e sur {n} | {rang} of {n} |
| `kit.fin.rang.attente` | Classement en cours… | Ranking in progress… |
| `kit.fin.record.nouveau` | Nouveau record | New record |
| `kit.fin.record.pasMieux` | Pas mieux que ton record du jour | Not better than today's record |
| `kit.fin.horsLigne` | Hors ligne, non classé : ta partie sera envoyée. | Offline, not ranked: your game will be sent. |
| `kit.fin.medailles` | Médailles du jour | Today's medals |
| `kit.fin.medaille.encore` | {medaille} : encore {reste} | {medaille}: {reste} to go |
| `kit.fin.partager` | Partager | Share |
| `kit.fin.partage.copie` | Copié | Copied |
| `kit.fin.partage.echec` | Copie impossible : sélectionne le texte. | Could not copy: select the text. |
| `kit.fin.rejouer` | Rejouer | Play again |
| `kit.fin.accueil` | Accueil | Home |
| `kit.fin.classement` | Classement | Ranking |
| `kit.fin.pseudo.label` | Choisis un pseudo pour être classé | Pick a nickname to be ranked |
| `kit.fin.pseudo.valider` | Valider | Confirm |
| `kit.fin.pseudo.suggestions` | Libres : | Available: |
| `kit.fin.archive` | Archive : partie non classée. | Archive: game not ranked. |
| `kit.fin.essai` | Partie d'essai : non classée. | Practice game: not ranked. |
| `kit.fin.bilan` | Bilan | Recap |
| `kit.envoi.enCours` | Envoi en cours… | Sending… |
| `kit.envoi.attente` | Envoi en attente : ta partie sera prise en compte dès que possible. | Sending is pending: your game will count as soon as possible. |
| `kit.envoi.deja` | Partie déjà enregistrée. | Game already recorded. |
| `kit.envoi.version` | Nouvelle version en ligne : recharge la page. | A new version is online: reload the page. |
| `kit.envoi.refuse` | Partie refusée par le serveur. | Game refused by the server. |
| `kit.envoi.revoque` | Ce code n'est plus valide. | This code is no longer valid. |
| `kit.reglages.aria` | Réglages | Settings |
| `kit.reglages.titre` | Réglages | Settings |
| `kit.reglages.son` | Son | Sound |
| `kit.reglages.affichage` | Affichage | Display |
| `kit.reglages.mouvement` | Animations | Animations |
| `kit.reglages.mouvement.normal` | Normales | Normal |
| `kit.reglages.mouvement.reduit` | Réduites | Reduced |
| `kit.reglages.vibration` | Vibration | Vibration |
| `kit.reglages.vibration.oui` | Activée | On |
| `kit.reglages.vibration.non` | Coupée | Off |
| `kit.reglages.effets` | Volume des effets | Effects volume |
| `kit.reglages.fantome` | Fantôme au départ | Ghost at the start |
| `kit.reglages.fantome.aucun` | Aucun | None |
| `kit.reglages.fantome.meilleure` | Ma meilleure | My best |
| `kit.reglages.commandes` | Commandes | Controls |
| `kit.reglages.profil` | Mon profil Du Jour › | My Du Jour profile › |
| `kit.reglages.mentions` | Mentions légales | Legal notice |
| `kit.reglages.retours` | Un bug ? Une idée ? | A bug? An idea? |
| `kit.aide.aria` | Comment jouer | How to play |
| `kit.aide.titre` | Comment jouer | How to play |
| `kit.aide.ok` | C'est parti | Let's go |
| `kit.hud.pause` | Pause | Pause |
| `kit.hud.fantome` | Fantôme : {nom} | Ghost: {nom} |
| `kit.fantome.aucun` | aucun | none |
| `kit.fantome.meilleure` | ma meilleure | my best |
| `kit.fantome.diamant` | Diamant | Diamond |
| `kit.commandes.action.pause` | Pause | Pause |
| `kit.commandes.action.recommencer` | Recommencer | Restart |
| `kit.commandes.action.fantome` | Fantôme | Ghost |
| `kit.commandes.tactile` | Au toucher, touche directement l'écran. | On a touch screen, just tap the screen. |
| `kit.suite.legende` | Jeu suivant du jour | Next game of the day |

### mot (`mot.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `mot.pile` | PILE ! | PILE! |
| `mot.bien` | BIEN | GOOD |
| `mot.touche` | OUF | PHEW |
| `mot.rate` | RATÉ | MISS |

### Page (titre, chargement) (`page.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `page.titre` | Pile poil — Du Jour | Pile poil — Du Jour |

### Partage de la journée (`partage.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partage.score` | {n} pts | {n} pts |
| `partage.piles` | pile ×{n} | pile ×{n} |

### partie (`partie.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `partie.bouge` | LA CIBLE BOUGE | THE TARGET MOVES |
| `partie.points` | +{n} | +{n} |
| `partie.pointsBonus` | +{n} +{b} | +{n} +{b} |
| `partie.zero` | 0 | 0 |
| `partie.consigne.toucher` | Touche l'écran pour arrêter le curseur | Tap the screen to stop the cursor |
| `partie.consigne.touche` | Appuie pour arrêter le curseur | Press to stop the cursor |

### Partie (surimpressions) (`hud.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `hud.valeur` | {n} | {n} |
| `hud.score` | {n} points | {n} points |
| `hud.enchaine` | PILE ×{n} | PILE ×{n} |

### scene (`scene.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `scene.aria` | Pile poil : appuie pour arrêter le curseur sur la cible | Pile poil: press to stop the cursor on the target |

### score (`score.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `score.valeur` | {n} | {n} |

### Thèmes (`theme.*`, `apps/pilepoil/src/catalogue.*.ts`)

| Clé | Français | Anglais |
|---|---|---|
| `theme.unique` | Dix jauges | Ten gauges |
