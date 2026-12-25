# Le parcours de Daily Track sur Du Jour (lot PDJ1)

> Fiche du lot PDJ1 (plateforme et Track). Renvoi dans [`apps/web/CLAUDE.md`](../../apps/web/CLAUDE.md). README : `docs/plateforme/lots/lot-PDJ1-parcours-du-jour.md`. Reprend, sur Du Jour et **en recette d'abord**, ce que les lots TCG1 à TCG9 et PCG1 à PCG4 ont fait pour CrazyGames : [tutoriel](tutoriel-lot-tcg3.md), [campagne](campagne-lot-tcg4.md), [menu et Garage](menu-lot-tcg5.md).

## L'option `parcoursDailyTrack` (lot VP1 : en production)
- **Une seule option** commande le tutoriel au premier passage, le menu, la campagne et le Garage enrichi : `parcoursDailyTrack(search)` (`apps/web/src/parcours.ts`). Depuis le lot VP1 (décision de Nathan, 25/12) elle est **vraie partout, production comprise** ; l'adresse ne peut que la couper (`?parcours=0` ou `?prod` : l'ancien accueil, pour les essais). Elle est fausse dans le build CrazyGames (`VITE_MENU_PRINCIPAL=1` : il garde son menu à lui).
- **Dans `main.ts`**, `PARCOURS` s'écrit avec `import.meta.env.VITE_MENU_PRINCIPAL` en clair (le build CrazyGames retire le parcours). Test : `test/parcours.test.ts`.
- Les e2e de l'ancien accueil gardent `&prod` ou `&parcours=0` ; `parcours.spec.ts` couvre le parcours.

## Le menu de Du Jour
- `menu/menu.ts` a **deux variantes** : `crazygames` (inchangée) et `dujour` (`preparerMenu(variante)`, appelée par `main.ts` dès l'import). La variante Du Jour **remplace l'accueil de Track** : tuile **Circuit du jour** (la plus grande : l'action principale de la manette, `#menu-jour`), **Campagne**, **Salon**, **Garage**, **Réglages** ; **pas d'Éditeur** (aucune annonce « Coming soon »). Ce que l'ancien accueil offrait reste là : « ‹ DU JOUR » (`#home-portail`), profil, boutons Classement, Jours passés, Comment jouer, le message en direct (`annonceUi.ts` pose le bandeau dans le menu). Titre « Du Jour / Track » : jamais « DAILY TRACK » (textes `parcours.*`, `catalogue.accueil.parcours.*.ts`, fr et en).
- La tuile du circuit du jour dit le thème, le compte à rebours jusqu'au prochain circuit et le temps du joueur (`parcours.jour.*`).

## Le tutoriel au premier passage
Sur Du Jour avec l'option, le tutoriel se lance quand l'appareil n'a **aucune course de Track** (aucune clé `cdj:best:*` : `joueurNouveau`) et que l'adresse ne choisit rien ; il se passe d'un geste ; sa fin mène au menu (« Aller au menu »). Les autres le trouvent dans « Comment jouer » (`?tutoriel` marche toujours). **Limite** : un joueur déjà connu du serveur sur un appareil neuf, sans record local, revoit le tutoriel une fois.

## La campagne hors journée, reliée au profil du serveur
- **Ne compte ni dans la journée, ni dans le cumul, ni dans la série** (comme avant : `campaign_runs` est une table à part, le classement par circuit est celui de PCG2).
- **La progression suit le joueur** : `campagne/copieServeur.ts` lit `GET /api/campagne/me` (PCG2 : le meilleur temps par circuit, identifiant en en-tête `X-Player-Id`, jamais dans l'adresse) à l'ouverture du menu et de l'écran de la campagne (au plus 1,5 s d'attente), et **en garde une copie sur l'appareil** : clé **`cdj:campagne:serveur`** (`[{ circuit, ms }]`), **donnée de jeu** (effacée au « Nouveau départ », nommée dans les deux pages des mentions légales). `lireProgression` ajoute la copie aux records de l'appareil : **le meilleur temps de chaque circuit l'emporte, la progression ne recule jamais**. Hors ligne ou refusé : on garde la copie d'avant et les records.
- **Un temps fait hors ligne** reste sur l'appareil et n'est pas renvoyé tout seul au serveur (décision laissée à Nathan : renvoi automatique ou non).

## Le Garage fusionné
- **Le Garage de Du Jour garde ses règles** (`DEBLOCAGES` : jours joués, médailles, lues du serveur) et **les coupes finies débloquent aussi les voitures de la table CrazyGames** (`DEBLOCAGES_CRAZYGAMES`), « ce qui vient en premier ». Règle du client : `menu/regleDuJour.ts` (`regle.r` avec `fusion: true` : `voituresDebloquees` fait **l'union** de la liste du serveur et de celle de la campagne ; `noterDeblocages` écrit toujours celle du serveur). Règle du serveur (même union, `cdj.ts`) : `voitureDuJour` et `enregistrerChoix` lisent `campaign_runs` **seulement pour une voiture que le Garage de Du Jour ne donne pas** (une requête indexée, au plus 40 lignes : un joueur qui n'en a pas besoin ne coûte rien de plus ; `GET /api/garage` ne change pas). Test : `apps/api/test/garageCampagne.test.ts` (SQLite et libSQL).
- **Aucune voiture déjà débloquée ne se reverrouille** : l'union ne retire rien, et la progression de la campagne ne recule pas.
- **La GT** (de départ sur CrazyGames) **reste à 10 jours joués sur Du Jour** : ne comptent que les voitures **gagnées** dans la campagne (`voituresGagneesParLaCampagne`, `packages/sim/src/garageCrazyGames.ts` : une coupe finie, des Diamants). La fiche d'une voiture ajoute « Ou : finir la coupe 2 » à sa condition du Garage de Du Jour.

## Budgets
`track.horsThree` était au plafond (159 Ko ; le lot l'a relevé à 160 Ko, mesure 159 205 o en recette, section « Relèvements » de `budgets.md`, à confirmer par Nathan) : le parcours y ajoute le moins possible (le reste est dans `menu/parcoursDuJour.ts` et le morceau `menu-`, à la demande, ligne `track.menu`). **Règle : tout nouveau code du parcours va dans un morceau à la demande.**
