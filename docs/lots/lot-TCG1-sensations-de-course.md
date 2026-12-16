# Lot TCG1 (Track) — Les sensations de course

Départ, points de passage, arrivée, caméra et sons : **présentation seule** (`packages/sim` intact, golden inchangés, rediffusions et rejeu identiques). Règle : `docs/regles/web/sensations-de-course-lot-tcg1.md`.

## Essayer (2 clics)
Ouvrir l'aperçu de la PR sur `/track/?debug&fx` (ou `/track/admin/` › « Panneau des sensations de course ») → « Courir » : départ, un turbo, deux points de passage, arrivée. Bouger les curseurs (panneau à gauche, appliqués tout de suite), puis **« Copier les réglages »** et coller le JSON dans la conversation de la plateforme (retouche « b »).

## Avant / après (18/10/2026, rallye ; le record gardé est le même tour 0,8 s plus lent)
| | avant (main) | après |
|---|---|---|
| Départ (« PARTEZ ! » en très grand, éclat) | ![](img/lot-TCG1-depart-avant.jpg) | ![](img/lot-TCG1-depart-apres.jpg) |
| 2ᵉ point de passage (écart en grand, vert, « 2 d'affilée ! ») | ![](img/lot-TCG1-point-de-passage-avant.jpg) | ![](img/lot-TCG1-point-de-passage-apres.jpg) |
| Super turbo (coup de champ de vision, traînées au bord) | ![](img/lot-TCG1-turbo-avant.jpg) | ![](img/lot-TCG1-turbo-apres.jpg) |
| Arrivée (ralenti, caméra qui tourne, confettis, fumigènes) | ![](img/lot-TCG1-arrivee-avant.jpg) | ![](img/lot-TCG1-arrivee-apres.jpg) |

Outil : `CAPTURES=1 npx playwright test captures-lot-tcg1 --project=chromium` (avant : `LABEL=avant BASE=<main servi à part>`).

## Ce qui change
- **Départ** : « 3, 2, 1, PARTEZ ! / GO! » en très grand (les feux du portique du lot 43 restent), éclat au départ ; les bips existaient.
- **Points de passage** : le prochain portique s'allume à l'approche (80 → 10 m) ; au passage il éclate vert (en avance ou à égalité) ou rouge (en retard), le bord de l'écran flashe de la même couleur, l'écart s'affiche en grand ≈ 1 s puis vole jusqu'à la plaque du HUD ; carillon qui monte de 2 demi-tons par vert d'affilée ; « 2 d'affilée ! », « 3 in a row! ».
- **Arrivée** (circuit du jour et jours passés) : le portique crache des confettis, deux fumigènes, une gerbe accompagne la voiture ; ralenti de 2,4 s à ×0,3, la caméra tourne autour de la voiture, puis l'écran d'arrivée. **Toute touche ou tout toucher coupe le ralenti** (la touche garde son effet) ; recommencer est toujours instantané.
- **Caméra** : coup de champ de vision (12°) à l'entrée d'un turbo, secousses de réception et de mur plus fortes (×1,6), traînées au bord de l'écran au super turbo, flash au point de passage.
- **Réglage « Réduire les effets »** (Réglages › Graphismes) : ni secousses, ni flash, ni flou.

## Sons ajoutés (tous **procéduraux**, Web Audio, aucun fichier : `docs/credits.md`)
Souffle du turbo ; souffle du super turbo (plus grave, qui enfle) ; carillon des points de passage qui monte ; foule à l'arrivée (rumeur, « whoo », applaudissements ; plus forte et plus longue avec une médaille) ; clics de l'interface dosés. Ils vivent dans l'extension du son chargée au premier geste (`track.son`).

## Vérifié / non vérifié
- Vérifié en local : typecheck, tests unitaires `apps/web` et `packages/ui` (dont `test/sensations.test.ts`, nouveau), `npm run traductions`, `npm run consignes`, budgets (`track.horsThree` : +2,0 Ko, marge 1,55 Ko ; les effets visibles sont chargés à la demande au démarrage). La CI (dont `replay`, `ghost`, `graphismes`, `perf`) : voir la PR.
- Non vérifié : le rendu sur un vrai téléphone ; le son à l'oreille (procédural, testé par les tests de la boîte du son seulement).
- Le ralenti n'est pas joué sous `?debug` (sauf avec `fx`) : les e2e enchaînent les arrivées sans le voir.

## Décisions laissées à Nathan
1. **Le dosage par défaut** (« franchement punchy ») : retouche « b » avec le JSON du panneau.
2. **Vert / rouge** : Track n'a pas de jetons à lui ; le lot emprunte `--tower-bonus` et `--jump-danger` du socle. La plaque `#splits` garde ses couleurs (décision 4 de TCG0, ouverte).
3. **Le « flou » est un motif** (traînées au bord, `#flou`) : la charte interdit `filter: blur`, et un vrai flou demanderait une passe plein écran (palier 3 seulement).
4. **Écran d'arrivée** : c'est l'écran actuel, montré après le ralenti (refaire l'écran de la maquette = lot des menus).
5. **Zones** : la fiche `docs/regles/web/…`, `docs/credits.md` et `docs/track/passation.md`, demandés par le prompt, sont hors des zones de Track : le job `zones` peut échouer sur eux seuls.

## Pour les joueurs
- [Track] Le départ s'annonce en très grand : « 3, 2, 1, PARTEZ ! ». // The start countdown is huge now: "3, 2, 1, GO!".
- [Track] Les portiques de contrôle s'allument, éclatent en vert ou en rouge et l'écart s'affiche en grand ; un carillon monte à chaque vert d'affilée. // Checkpoints light up and burst green or red, the gap shows big, and a chime climbs with each green in a row.
- [Track] Arrivée en ralenti avec confettis, fumigènes et la foule ; une touche le coupe. // Slow-motion finish with confetti, smoke and a cheering crowd; any key skips it.
- [Track] Plus de punch au turbo (champ de vision, souffle, traînées) et nouveau réglage « Réduire les effets ». // More punch on boosts (field of view, whoosh, speed streaks) and a new "Reduce effects" setting.
