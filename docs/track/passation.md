# Passation — Track (`track`)

> À coller dans une nouvelle conversation d'orchestration de Track, avec `docs/seed.md` et `docs/orchestration.md` (état des lots § 2, suite proposée § 9). Règles : `CLAUDE.md`, `apps/web/CLAUDE.md`, `packages/sim/CLAUDE.md`. Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Track (jour ; fiche `on`, premier jour 2026-10-13) ; dernier README de lot : R17 (18/11), le test du Salon serveur ne dépend plus de l'heure (`docs/lots/lot-R17-salon-serveur-test-stable.md`).
- L'état des lots est dans `docs/orchestration.md` § 2 ; ses lots sont dans `docs/lots/`.
- 07/12 et 08/12 : lots TCG0, les maquettes de **Daily Track pour CrazyGames** (`docs/crazygames/track/maquettes/`), TCG1, **les sensations de course** (grand décompte, portiques vert / rouge, ralenti de l'arrivée, foule ; panneau `?debug&fx`, réglage « Réduire les effets » ; règle `docs/regles/web/sensations-de-course-lot-tcg1.md`), et TCG2, **un bord de route vivant et des décors pleins** (pas « bord » des paliers 2 et 3) : READMEs dans `docs/lots/`. Présentation seule.
- 10/12 : lot TCG3, **le tutoriel d'arrivée** (`?tutoriel` : un circuit fixe, une consigne à la fois validée par le geste, « Passer le tutoriel » par K ou B, « Prêt à courir ! » ; « Essayer le tutoriel » dans « Comment jouer » ; option `tutorielAuLancement`, éteinte sur Du Jour) : `docs/lots/lot-TCG3-tutoriel-arrivee.md`, règle `docs/track/tutoriel-lot-tcg3.md`. Jamais classé ; golden inchangés.
- 10/12 : lot TCG4, **la campagne et les fantômes des médailles** (`?campagne` : 8 coupes de 5 circuits figés dans `packages/sim/src/campagne-track.json`, finir un circuit ouvre le suivant, fantômes Bronze / Argent / Or / Diamant tirés de la course du pilote, « Dépassé ! », arrivée Suivant / Rejouer / Menu ; option `campagne`, éteinte sur Du Jour) : `docs/lots/lot-TCG4-campagne.md`, règle `docs/track/campagne-lot-tcg4.md`. Rien n'est envoyé ; golden et `SIM_VERSION` inchangés.

## Prochain lot
Le build CrazyGames (il allume `tutorielAuLancement` et `campagne` ; « Passer », la fin du tutoriel et « Menu » de la campagne mèneront à son menu ; la progression de la campagne passera sur la sauvegarde du compte). Après PCG1 : le classement par circuit de la campagne. Retouche TCG1b : Nathan dose les effets (`?debug&fx`, « Copier les réglages », bord de route compris) et le JSON devient `FX_DEFAUT`. Puis la suite de Daily Track sur CrazyGames (découpage au README de TCG0, `docs/crazygames/track/maquettes/README.md`).

## Décisions en attente
- Daily Track (CrazyGames) : déblocage des voitures (GT offerte ?), écart vert / rouge, fantômes de remplissage du salon (README de TCG0, « Décisions »).
- TCG4 : l'ordre des thèmes et les 40 circuits proposés (rejouer quelques circuits, surtout la coupe 8) ; noms des coupes et des circuits (provisoires) ; marge de `track.horsThree` (≈ 0,28 Ko, le client de démonstration est passé à la demande pour tenir) — README du lot.
- TCG1 : le dosage par défaut des effets (retouche « b ») ; des jetons vert / rouge propres à Track (le lot emprunte `--tower-bonus` et `--jump-danger`) ; fiche et passation hors des zones de Track (job `zones`) — README du lot.
- TCG3 : `docs/regles/web/**` refusé par la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) : la fiche de règles est dans `docs/track/` en attendant ; K et B pour « Passer » ; marge de `track.horsThree` à 0,50 Ko — README du lot.
- TCG2 : la ligne de budget `track.bord` (morceau `bordJeu-`, 3 995 o mesurés, plafond proposé 5 Ko ; `scripts/budgets.mjs` est partagé) ; `docs/track/**` et `docs/regles/web/**` dans les zones de la fiche de Track (le job `zones` les refuse) — README du lot.
