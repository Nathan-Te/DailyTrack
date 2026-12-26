# Lot T10 (Tower) — Une tour doit être large pour monter

*26 décembre 2026. Branche `claude/vigilant-einstein-kicsru`, PR brouillon, étiquette `jeu:tower`.*

**À essayer sur l'aperçu de la PR** (`<aperçu>` = l'adresse du commentaire « Aperçu » de la PR) :
1. `<aperçu>/tower/?scenario=mat` — un mât de 30 m ; pose une pièce, la rafale arrive : il s'abat.
2. `<aperçu>/tower/?scenario=large` — les mêmes douze blocs en large, la même rafale : rien ne tombe.
3. `<aperçu>/tower/?debug&tune` — la partie du jour, avec les curseurs « Rafales » (force, rythme, courbe, vies).

## Les trois stratégies, avant et après (60 jours, `npm run rafales:tower`)
| | mât (une colonne) | tour large | mixte (large en bas, étroit en haut) |
|---|---|---|---|
| **avant** : hauteur médiane ; une partie sur dix dépasse ; record | 37 m ; 71 m ; **89 m** | 32 m ; 47 m ; 56 m | 37 m ; 55 m ; 62 m |
| **après** | **13 m** ; 28 m ; 35 m | 27 m ; 36 m ; 46 m | **30 m** ; 44 m ; 52 m |
| jours (sur 60, au mètre près) au-dessus de la tour large, avant → après | 33 → **4** | — | 48 → 36, 7 à égalité |
| pièces posées (sur 40) et vies à la fin, après | 19 ; 0 | 38 ; 1,8 | 37 ; 1,3 |

**Mes joueurs automatiques sont soigneux, pas humains** : le mât aussi choisit la meilleure de plusieurs poses et anticipe la rafale. Objectifs :
- mât sous la tour large : **55 jours sur 60 (92 %)**, pour 90 % demandés ; un jour à égalité ;
- meilleure stratégie : le mixte (36 jours gagnés, 7 égalités, 17 perdus contre la tour large) ;
- record : 55 m sur 240 parties, sous les 70 m demandés ;
- **moins net** : « une tour large ne perd presque rien ». Elle perd 3,8 blocs par partie (1,4 sans rafale) et 18 parties sur 60 finissent sans vie (6 avant). Mon bâtisseur laisse des porte-à-faux qu'un joueur attentif éviterait.

## Réglages retenus (`PARAMS_RAFALES`)
- **Rythme** : toutes les 5 pièces, à une près, selon la graine du jour ; sept en route, une dernière après la 40ᵉ pièce.
- **Force** : 1 % de la pesanteur au sol, 5,5 % à 20 m, 8 % à 40 m, 11 % au plus.
- **Durée** : 1 s d'annonce, puis 2 s dans un sens et 2 s dans l'autre (montée et descente d'un tiers de seconde), 0,75 s de calme. C'est la **durée** qui abat un mât : à la même force, une poussée plus courte le laisse se rattraper.
- **Plus fort** (7 % à 20 m, 10 % à 40 m), la tour large perd 5 blocs par partie : écarté. **Plus doux** (4 et 6 %), le mât atteint encore 32 m un jour sur dix (28 m avec la courbe retenue).
- **Pas de second levier** : les rafales suffisent.

## Un trou trouvé en mesurant : la pièce boulonnée
Un mât effondré laissait sa pièce boulonnée accrochée dans le ciel, et gardait ainsi 34 à 47 m. Désormais, après une rafale, une pièce boulonnée sous laquelle il n'y a plus rien se dévisse et tombe (simulation 6 seulement).

## Les vies
Aujourd'hui chaque bloc tombé coûte une vie, rafale ou non. Mesuré sur les mêmes 60 jours avec **« une vie au plus par rafale »** (réglage `viesMax`, écrit et **éteint**) :

| | parties finies sans vie : mât, large, mixte | hauteur médiane | mât sous la tour large |
|---|---|---|---|
| actuel | 60, 18, 21 | 13, 27, 30 m | 55 sur 60 |
| une vie au plus | 53, 9, **5** | 13, 27, 30 m | 53 sur 60 |

**Je te le recommande** : les hauteurs ne bougent pas, et bien moins de bonnes parties s'arrêtent sur une seule rafale. Le mât passe toutefois à 88 %, juste sous ton objectif : c'est à toi de trancher, après essai (curseur « vies perdues au plus par rafale »).

## L'ancien « coup de vent » devient l'aimant
Même effet (la pièce en main dérive pendant trois pièces), autre nom et autre image : un fer à cheval qui la tire. Je l'ai gardé plutôt que remplacé : il marche, il est différent des cinq autres, et changer son mécanisme aurait demandé un nouvel équilibrage. Il n'y a plus qu'un vent dans le jeu.

## Bot et médailles
- Le bot bâtit dans un couloir large qui se resserre en montant, essaie chaque pose avec la prochaine rafale, et garde la meilleure de trois façons de bâtir.
- **Diamant** : la hauteur du bot, entre 28 et 50 m (avant : 25 à 60). **Or 70 %, Argent 50 %, Bronze 30 %** (avant : 50, 30, 15). Le Diamant médian est à 31 m, donc le Bronze à 9 m, l'Argent à 15 m et l'Or à 22 m environ. Un débutant simulé (il bâtit large, sans essayer ses poses, et se trompe d'une case une fois sur quatre) finit à 13 m en médiane.

## Les jours
- Simulation 6, générateur 4, médailles version 3. **Aucun jour déjà joué ne change** : l'empreinte des 86 jours préparés (16/10 au 09/01) est la même avant et après le lot.
- **Le classement du jour de bascule** : le jour de la mise en production reste entièrement sans rafales ; les rafales commencent le **lendemain**, pour tout le monde. Aucun classement ne mélange les deux. Un onglet resté ouvert sur l'ancienne version est invité à recharger.
- « Mettre en production » remplace les jours à venir déjà préparés sans rafales, s'ils n'ont aucun résultat.

## Coût
- **Rejeu serveur** : 1,1 à 1,6 s pour une partie complète, contre 0,3 s avant (0,65 s au pire). Tous les blocs sont réveillés à chaque rafale, et une partie dure deux fois plus de ticks. Le délai de 15 s et la file de 4 tiennent. **Mais** les 30 unités par rejeu supposaient 0,45 s : à pleine charge (20 parties par minute et par instance), le fil de calcul travaille jusqu'à 30 s par minute au lieu de 9. Je n'ai pas relevé ce poids : cela refuserait des parties plus tôt.
- **Préparer un jour** : environ 40 s par jour et par cœur (90 s au plus avant).
- **Poids** : accueil 41,3 Ko (plafond 42), jeu 177,4 Ko (193), anglais 5,6 Ko (7) : les plafonds tiennent.
- Une partie dure environ 45 s de plus.

## Ce que tu dois sentir en jouant
La manche à air qui se lève, les blocs qui guettent le bon côté, puis deux grandes poussées où tu regardes ta tour pencher sans pouvoir rien faire. Avec une tour large, un « Ouf ! ». Avec un mât, le regret d'avoir visé haut trop tôt. Entre deux rafales, rien ne bouge.

## Pour les joueurs
- [Tower] Le vent se lève : des rafales mettent la tour à l'épreuve. Bâtis large avant de viser haut. // The wind picks up: gusts now test your tower. Build wide before you build high.

## Vérifié / non vérifié
- **Vérifié** : tests unitaires (dont : une partie sans rafale est la même au bit près qu'en simulation 5) ; golden de la simulation 6 identique sur Node et Chromium ; rediffusions des simulations 3, 4 et 5 intactes ; e2e de Tower (dont les deux scénarios).
- **Non vérifié** : le golden sur Firefox et WebKit (ils ne tournent que dans la CI de nuit et la CI complète) ; un vrai téléphone ; le son à l'oreille ; le plaisir de jeu.
- La référence du banc du serveur change exprès : un jour sans fichier passe au générateur 4.

## Décisions laissées à Nathan
- **La garde des zones** : le lot sort des zones de Tower par `docs/regles/tower/` (demandé par ton prompt) et `apps/api/test/fixtures/banc-tower.json` (la référence de son propre banc). Proposition : ajouter ces deux chemins aux `zones.jeu` de la fiche de Tower, comme Track a `docs/regles/web/**`.
- La force, après essai : les curseurs donnent les nombres à me rendre.
- « Une vie au plus par rafale » : voir « Les vies ».
- Le poids d'un rejeu (`unitesServeur`, 30) : le garder, ou le relever si le serveur peine.
- `docs/plateforme/kit-de-jeu.md` cite encore 20 300 ticks pour Tower (20 645 maintenant) : zone de la plateforme, non touchée.
