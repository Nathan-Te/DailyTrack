# Lot VP1 (plateforme) — Préparer la grande mise en production (25/12)

## Ce que Nathan doit faire, dans l'ordre
1. Fusionner cette PR (CI verte). Elle porte la bascule du **26/12** : UI3-T, UI3-J et TR6 sont là.
2. Vérifier que la sauvegarde est installée et son jeton Turso valable (annexe C).
3. **Avant 22 h (Paris) le 25/12** : « Mettre en production », mode `production`. Après 22 h, la bascule du 26 est refusée : `npm run regrouper-bascules -- 2026-12-27`, nouvelle PR, puis le bouton.
4. Après le ✅ : ouvrir le portail, Track, Jump ; après minuit, lancer les niveaux du 26 ; publier la nouveauté (brouillon en bas).

## État des lieux
- Production : `prod-2026-12-05-2229`, commit `ba40952f`, bascule du 07/12. Vérifié en ligne le 25/12 : Track générateur v23, Jump v26 (simulation 14), `smoke --lecture-seule` tout vert.
- Jeux en production : Track, Jump, Tower, Blocks, Gravity, Pinball `on` ; Rush, Vertige, Pile poil fermés.
- Fusionné depuis (68 PR puis [#459](https://github.com/Nathan-Te/DailyTrack/pull/459)) :
  - **Track** : [#388](https://github.com/Nathan-Te/DailyTrack/pull/388)–#394, #397, #405, #406, #412, #418, #420–#424 (TCG : campagne, menu, tutoriel, Garage), #426–#441, #445 (thèmes, obstacles, murs, boucles), #444–#454 (rendu doux TR1–TR5), #455 (interface).
  - **Jump** : #384, #386, #407–#419 (campagne, menu, tutoriel, look), #421–#442 (canons, Désert, plateformes, gravité, ennemis, caméra, mécanique du jour), #446, #456, #459 (interface).
  - **Plateforme et autres** : #383 (jours figés), #443–#453 (nouveau portail U7/U8, socle d'interface), #395–#403, #410, #413, #415 (CrazyGames, maquettes, budgets, Tower), #408 (parcours, hors production).
  - Blocks, Gravity, Pinball : aucun changement. Tower : une fonction exportée, mêmes versions.

## Si `main` partait sans les bascules regroupées
**Rien ne partirait** : le garde-fou refuse (répétition locale). Personne ne verrait de changement.
- Jump : les bascules g27 à g30 sont datées du 18 au 25/12, avant le jour de bascule. Les jours 23 à 28/12 du dépôt ont été figés avec un code que la production n'a jamais eu : ils seraient en conflit.
- Track : 97 jours du dépôt identiques, 19 ajoutés (07 au 25/12) avec le code en production.
- **Fait dans cette PR, au 26/12** : jours 23 à 25/12 refaits avec le code en production, 26 à 28/12 retirés, Jump passe à g32 le 26. Après `regrouper-bascules` (essayé au 26/12, 02/01 et 08/01, chacun suivi de la répétition) : les jours d'avant la date gardent le niveau servi ; temps, fantômes et archives ne bougent pas ; 0 différence.

## Base de données
Dans l'ordre : tables `campaign_runs`, `jump_campaign_runs`, `jump_looks` (et 4 index), colonne `garage_choices.pieces` (la colonne `stars` arrive avec sa table). Essayé sur base neuve et sur base créée par l'ancien serveur : **l'ancien serveur tourne sur la base migrée** (smoke complet), donc pendant le déploiement et après un retour arrière. Un retour arrière après le jour de bascule reste refusé par le bouton.

## Interrupteurs après cette PR
Décision de Nathan (25/12) : **menus, campagne et rendu doux de Track partent avec la mise à jour**, avec le tutoriel et les pièces du Garage (même option).

| Fonction | Track | Jump |
|---|---|---|
| Menu, campagne | **ouverts** (ici) | **ouverts** (seconde PR, 25/12 au soir) |
| Tutoriel | **ouvert** au joueur nouveau (ici) | ouvert au joueur qui n'a rien joué sur l'appareil |
| Personnalisation | voitures, **pièces, peintures, effets ouverts** (ici) | Look : **ouvert** (avec la campagne) |
| Nouveaux thèmes et mécaniques | ouverts (dès la bascule) ; Port-Plage hors rotation | ouverts (dès la bascule) |
| Rendu doux de la course | **ouvert** (ici), sans relevé de fluidité préalable | — |
| Interface douce, nouveau portail | ouverts | ouverts |

Salon : les robots du circuit du jour arrivent. Les autres jeux gardent leur état de `/admin/`.

## Secrets et réglages
**Aucun nouveau** pour playdujour.com (ni secret GitHub, ni variable, ni `firebase.json`). Facultatif, CrazyGames seulement : ajouter `track=<gameId>` à la variable `CG_JEUX` (GitHub › Settings › Secrets and variables › Actions › Variables), quand Daily Track a son identifiant.

## Risques, du plus grave au moins grave
1. **Heure limite** : la bascule du 26 demande un clic avant 22 h le 25.
2. **CI complète rouge sur `main`** (le bouton l'exige) : 10 specs Track. Corrigés ici ; à confirmer par la nuit ou le bouton.
3. **Ouverts le jour même** : parcours et rendu doux de Track n'ont été essayés qu'en recette ; aucun relevé de fluidité. `?rendu=ancien` rend l'ancien rendu, `?parcours=0` l'ancien accueil ; sinon, retour arrière avant minuit.
4. UI3-T, UI3-J et TR6 viennent d'arriver : des specs que seule la CI complète lance peuvent encore être rouges ; le bouton s'arrête alors sans rien envoyer.
5. `tactile.spec.ts` « la souris simule le doigt » échoue ici, passait en CI la nuit : à surveiller.

## Recherche de défauts
Construction locale : joueur existant (amis, série, temps, Garage) passé de l'ancienne version à la nouvelle sur la même base, en ordinateur, Android et iPhone simulés par Chromium ; joueur neuf sur une construction de production. **Aucune erreur** de console ni de serveur, aucun débordement ; record, série, amis et clés du navigateur conservés.
- Noté : un joueur Jump connu du serveur mais sans historique sur l'appareil (transfert) reçoit le tutoriel.
- **Non vérifié** : Firefox et Safari réels (absents d'ici), vrai téléphone, Salon à plusieurs, recette, écrans de UI3-J (fusionné après l'essai).

## Corrigé ici
- `npm run regrouper-bascules` et son test ; la procédure le décrit.
- Banc de fluidité (`?banc`) : il s'arrêtait sur « pas inconnu : bord ».
- Specs Track périmés (thèmes 8 → 10, pièces 77 → 101, pas « bord », rendu et accueil d'essai hors production). La finition reste comparée au palier 1, et le bord de route est borné à part. **Plusieurs specs ajoutent `rendu=ancien` : les mesures d'appels de rendu portent sur l'ancien rendu, pas sur le doux (à reprendre).**
- Tests Jump et serveur qui dépendaient des dates du calendrier.

## CI de la PR
- [Run 51786290251](https://github.com/Nathan-Te/DailyTrack/actions/runs/51786290251) : rouge, mon test neuf n'avait pas de durée déclarée (corrigé).
- [Run 51789668260](https://github.com/Nathan-Te/DailyTrack/actions/runs/51789668260) : tous les tests verts ; seul le job de synthèse `e2e` a échoué (« Artifact download failed after 5 retries », panne de GitHub). Relancé une fois par ce commit.

## Après la fusion de UI3-T, UI3-J et TR6
Les specs corrigés (13) repassent sur le code fusionné. **Non faits** : `npm run relecture` et le parcours ancien → nouveau sur ces écrans ; le relevé de fluidité (le rendu doux reste fermé).

## « Quoi de neuf » (brouillon)
- FR : Du Jour change de peau : nouvelle page d'accueil, épingle tes jeux préférés. Sur Track, un menu, une campagne de 50 circuits, de quoi personnaliser ta voiture, un rendu plus doux, de nouveaux décors, des obstacles, des murs et des boucles. Sur Jump, des canons, le désert, des plateformes qui bougent et la gravité à l'envers. Tes temps, tes fantômes et ta série ne bougent pas.
- EN : Du Jour has a new look: a new home page, and you can pin your favourite games. Track gets a menu, a 50-track campaign, car customisation, a softer look, new scenery, obstacles, walls and loops. Jump gets cannons, the desert, moving platforms and flipped gravity. Your times, ghosts and streak stay as they are.

## Pour les joueurs
Voir la PR (le parcours et le rendu doux de Track se voient).
