# Lot VP1 (plateforme) — Préparer la grande mise en production (25/12)

## Ce que Nathan doit faire, dans l'ordre
1. Attendre la fusion de UI3-T et TR6 (UI3-J est là), puis fusionner cette PR.
2. Décider des écrans encore fermés (tableau) : les ouvrir demande un lot à part, avant la mise en production.
3. Donner la date de bascule (le lendemain du clic ; surlendemain après 22 h). Un agent lance `npm run regrouper-bascules -- <date>`, tu fusionnes sa PR. **Sans elle, le bouton refuse.**
4. Vérifier que la sauvegarde est installée et son jeton Turso valable (annexe C).
5. Bouton en mode `repetition` (rien ne part), puis en mode `production`.
6. Après le ✅ : ouvrir le portail, Track, Jump ; publier la nouveauté (brouillon en bas).

## État des lieux
- Production : `prod-2026-12-05-2229`, commit `ba40952f`, bascule du 07/12. Vérifié en ligne le 25/12 : Track générateur v23, Jump v26 (simulation 14), `smoke --lecture-seule` tout vert.
- Jeux en production : Track, Jump, Tower, Blocks, Gravity, Pinball `on` ; Rush, Vertige, Pile poil fermés.
- Fusionné depuis (68 PR puis [#459](https://github.com/Nathan-Te/DailyTrack/pull/459)) :
  - **Track** : [#388](https://github.com/Nathan-Te/DailyTrack/pull/388)–#394, #397, #405, #406, #412, #418, #420–#424 (TCG : campagne, menu, tutoriel, Garage), #426–#441, #445 (thèmes, obstacles, murs, boucles), #444–#454 (rendu doux TR1–TR5), #455 (interface).
  - **Jump** : #384, #386, #407–#419 (campagne, menu, tutoriel, look), #421–#442 (canons, Désert, plateformes, gravité, ennemis, caméra, mécanique du jour), #446, #456, #459 (interface).
  - **Plateforme et autres** : #383 (jours figés), #443–#453 (nouveau portail U7/U8, socle d'interface), #395–#403, #410, #413, #415 (CrazyGames, maquettes, budgets, Tower), #408 (parcours, hors production).
  - Blocks, Gravity, Pinball : aucun changement. Tower : une fonction exportée, mêmes versions.

## Si `main` partait tel quel
**Rien ne partirait** : le garde-fou refuse (répétition locale). Personne ne verrait de changement.
- Jump : les bascules g27 à g30 sont datées du 18 au 25/12, avant le jour de bascule. Les jours 23 à 28/12 du dépôt ont été figés avec un code que la production n'a jamais eu : ils seraient en conflit.
- Track : 97 jours du dépôt identiques, 19 ajoutés (07 au 25/12) avec le code en production.
- Après `regrouper-bascules` (essayé au 26/12, 02/01 et 08/01, chacun suivi de la répétition) : les jours d'avant la date gardent le niveau servi ; temps, fantômes et archives ne bougent pas ; 0 différence.

## Base de données
Dans l'ordre : tables `campaign_runs`, `jump_campaign_runs`, `jump_looks` (et 4 index), colonne `garage_choices.pieces` (la colonne `stars` arrive avec sa table). Essayé sur base neuve et sur base créée par l'ancien serveur : **l'ancien serveur tourne sur la base migrée** (smoke complet), donc pendant le déploiement et après un retour arrière. Un retour arrière après le jour de bascule reste refusé par le bouton.

## Interrupteurs, si l'on ne touche à rien
| Fonction | Track | Jump |
|---|---|---|
| Campagne | **finie, fermée** — mais `?campagne` dans l'adresse l'ouvre | **finie, fermée** |
| Menu principal | **fini, fermé** — `?menu` l'ouvre | **fini, fermé** |
| Tutoriel | **fini, fermé** | ouvert au joueur qui n'a rien joué sur l'appareil |
| Personnalisation | voitures du Garage ; **pièces, peintures, effets : fermés** | Look : **fermé** (avec la campagne) |
| Nouveaux thèmes et mécaniques | ouverts (dès la bascule) ; Port-Plage hors rotation | ouverts (dès la bascule) |
| Rendu doux de la course | **fermé** (`DOUX_EN_PRODUCTION`, ta décision) | — |
| Interface douce, nouveau portail | ouverts | ouverts |

Salon : les robots du circuit du jour arrivent. Les autres jeux gardent leur état de `/admin/`.

## Secrets et réglages
**Aucun nouveau** pour playdujour.com (ni secret GitHub, ni variable, ni `firebase.json`). Facultatif, CrazyGames seulement : ajouter `track=<gameId>` à la variable `CG_JEUX` (GitHub › Settings › Secrets and variables › Actions › Variables), quand Daily Track a son identifiant.

## Risques, du plus grave au moins grave
1. **Bascules dépassées** : le bouton refuse tant que l'étape 3 n'est pas faite. Chaque jour d'attente change la date.
2. **CI complète rouge sur `main`** (le bouton l'exige) : 10 specs Track. Corrigés ici ; à confirmer par la nuit ou le bouton.
3. **Adresses d'essai ouvertes** : `/track/?menu` et `?campagne` montrent le menu et la campagne en production (voulu par le code, à toi de dire si ça te va).
4. UI3-T et TR6 peuvent casser des specs que seule la CI complète lance.
5. `tactile.spec.ts` « la souris simule le doigt » échoue ici, passait en CI la nuit : à surveiller.

## Recherche de défauts
Construction locale : joueur existant (amis, série, temps, Garage) passé de l'ancienne version à la nouvelle sur la même base, en ordinateur, Android et iPhone simulés par Chromium ; joueur neuf sur une construction de production. **Aucune erreur** de console ni de serveur, aucun débordement ; record, série, amis et clés du navigateur conservés.
- Noté : un joueur Jump connu du serveur mais sans historique sur l'appareil (transfert) reçoit le tutoriel.
- **Non vérifié** : Firefox et Safari réels (absents d'ici), vrai téléphone, Salon à plusieurs, recette, écrans de UI3-J (fusionné après l'essai).

## Corrigé ici
- `npm run regrouper-bascules` et son test ; la procédure le décrit.
- Banc de fluidité (`?banc`) : il s'arrêtait sur « pas inconnu : bord ».
- Specs Track périmés (thèmes 8 → 10, pièces 77 → 101, pas « bord », rendu et accueil d'essai hors production). La finition reste comparée au palier 1, et le bord de route est borné à part. **Les specs ajoutent `rendu=ancien` : à revoir le jour où le rendu doux passe en production.**
- Tests Jump et serveur qui dépendaient des dates du calendrier.

## CI de la PR
- [Run 51786290251](https://github.com/Nathan-Te/DailyTrack/actions/runs/51786290251) : rouge, mon test neuf n'avait pas de durée déclarée (corrigé).
- [Run 51789668260](https://github.com/Nathan-Te/DailyTrack/actions/runs/51789668260) : tous les tests verts ; seul le job de synthèse `e2e` a échoué (« Artifact download failed after 5 retries », panne de GitHub). Relancé une fois par ce commit.

## Attend les autres lots
Après UI3-T et TR6 : `npm run relecture`, CI complète, relevé de fluidité, puis date de bascule.

## « Quoi de neuf » (brouillon)
- FR : Du Jour change de peau : nouvelle page d'accueil, épingle tes jeux préférés. Sur Track, de nouveaux décors, des obstacles, des murs et des boucles. Sur Jump, des canons, le désert, des plateformes qui bougent et la gravité à l'envers. Tes temps, tes fantômes et ta série ne bougent pas.
- EN : Du Jour has a new look: a new home page, and you can pin your favourite games. Track gets new scenery, obstacles, walls and loops. Jump gets cannons, the desert, moving platforms and flipped gravity. Your times, ghosts and streak stay as they are.

## Pour les joueurs
rien
