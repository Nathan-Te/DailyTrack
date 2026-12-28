# Lot TR7 (Track) — le même rendu sur CrazyGames que sur Du Jour

## Scénario de test
Ouvrir côte à côte le circuit **1-1 de la campagne** (K passe le tutoriel s'il s'affiche) :
- **Du Jour** (aperçu) : [1-1 sur Du Jour](https://playdujour-recette--pr-471-79juz39w.web.app/track/?campagne=1-1)
- **CrazyGames** : pas d'aperçu en ligne. Télécharger l'artefact `daily-track-zip` du [run de CI](https://github.com/Nathan-Te/DailyTrack/actions/runs/52281782814), puis `npm run crazygames:essayer -- track --zip <chemin du zip>` → <http://127.0.0.1:4178/?campagne=1-1>

## Ce qui a changé
- **Rendu doux sur CrazyGames** : l'exception de `main.ts` est retirée (dix thèmes, voitures, personnalisation, effets).
- **Ambiance jour / nuit** : CrazyGames restait toujours claire ; il suit maintenant le réglage de l'appareil, comme Du Jour. La charte (`identite.md`, § 14) dit encore le contraire : document de Nathan, non modifié.
- **Compte, confidentialité, mention** (propres à CrazyGames) : couleurs et polices de l'interface douce au lieu du violet et or.
- **Tests** : `apps/web/test/crazygamesMemeRendu.test.ts` (liste fermée des conditions sur ce build) ; e2e du zip (rendu doux chargé, ambiance claire et nuit). `doux.test.ts` exigeait l'ancien rendu sur CrazyGames : il attend maintenant la nouvelle condition.

## Du Jour (gauche) et CrazyGames (droite)
![Canyon, 5-1](img/lot-TR7/canyon.jpg)
![Lagon, 7-1](img/lot-TR7/lagon.jpg)
![Nuit, 8-1](img/lot-TR7/nuit.jpg)
![Menu, clair](img/lot-TR7/menu-light.jpg)
![Menu, nuit](img/lot-TR7/menu-dark.jpg)

## Écarts restants
| écart sur CrazyGames | raison |
|---|---|
| menu d'arrivée (Campagne en tête, Défi du jour, Live Lobby, Éditeur grisé, titre sur deux lignes, ni classement ni jours passés ni profil) | menu d'arrivée, demandé par CrazyGames |
| ni « ‹ DU JOUR », ni mentions, retours, amis, message en direct, communauté, jeu suivant ; « ‹ MENU » à la place | aucune trace de Du Jour |
| compte, sauvegarde, confidentialité, fête `happytime` ; pas de publicité à ce jour | comptes et plateforme |
| ni bouton plein écran, ni touche Échap | CrazyGames les réserve |
| GT en voiture de départ, déblocages calculés sur l'appareil (« 9 / 10 » au lieu de « 8 / 10 » aux captures) | règle du jeu, pas le dessin : mêmes voitures |
| **Live Lobby** : nom, chrono « LIVE », podium en marches, là où Du Jour a le Salon | **gardé, à trancher** : maquette CrazyGames, mêmes couleurs et polices |
| tutoriel proposé tant qu'il n'est pas fait (Du Jour : joueur neuf) ; tactile décidé par le SDK ; musique de Track seule | parcours, appareil et son, pas le rendu |

## Poids et démarrage
Chromium sans carte graphique, processeur non ralenti, médiane de 7 lancements, deux tours alternés, fichiers servis en local.

| | avant | après |
|---|---|---|
| zip (limite 20 Mo) | 10 860 658 o, 300 fichiers | 10 892 286 o, 317 fichiers |
| premier lancement jusqu'à la première course (tutoriel), hors musique, gzip | 501,2 Ko, 53 fichiers | 523,1 Ko, 59 fichiers |
| temps jusqu'à cette course | 5,0 – 5,1 s | 5,7 s |
| retour : temps jusqu'au menu | 2,1 s | 2,4 – 2,5 s |
| JavaScript du fil principal (première course / menu) | 0,68 / 0,36 s | 0,87 / 0,47 s |

Processeur ralenti × 4 : 5,9 – 6,9 s → 7,0 – 7,4 s ; menu 3,0 – 3,2 s → 3,6 – 3,8 s. Aucun plafond relevé.

## Non vérifié, hors périmètre
- Aucun essai sur un vrai téléphone ni sur le portail CrazyGames ; le Live Lobby avec un serveur n'a pas été capturé.
- **Couvertures et vidéos CrazyGames** : elles montrent l'ancien rendu, à refaire dans un lot à part.
- **Pour Jump (DA5)** : `pagesDuSocle` laisse aussi son build CrazyGames toujours clair.

**Pour les joueurs : rien.**
