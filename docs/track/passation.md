# Passation — Track (`track`)

> À coller dans une nouvelle conversation d'orchestration de Track, avec `docs/seed.md` et `docs/orchestration.md` (état des lots § 2, suite proposée § 9). Règles : `CLAUDE.md`, `apps/web/CLAUDE.md`, `packages/sim/CLAUDE.md`. Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- Track (jour ; fiche `on`, premier jour 2026-10-13) ; dernier README de lot : R17 (18/11), le test du Salon serveur ne dépend plus de l'heure (`docs/lots/lot-R17-salon-serveur-test-stable.md`).
- L'état des lots est dans `docs/orchestration.md` § 2 ; ses lots sont dans `docs/lots/`.
- 07/12 : lot TCG0, les maquettes de **Daily Track pour CrazyGames** (`docs/crazygames/track/maquettes/`, README du lot) ; aucun code du jeu n'a changé.
- 07/12 et 08/12 : lots TCG1, **les sensations de course** (grand décompte, portiques vert / rouge, ralenti de l'arrivée, foule ; panneau `?debug&fx`, réglage « Réduire les effets » ; règle `docs/regles/web/sensations-de-course-lot-tcg1.md`), et TCG2, **un bord de route vivant et des décors pleins** (pas « bord » des paliers 2 et 3) : READMEs dans `docs/lots/`. Présentation seule.
- 10/12 : lot TCG3, **le tutoriel d'arrivée** (`?tutoriel` : un circuit fixe, une consigne à la fois validée par le geste, « Passer le tutoriel » par K ou B, « Prêt à courir ! » ; « Essayer le tutoriel » dans « Comment jouer » ; option `tutorielAuLancement`, éteinte sur Du Jour) : `docs/lots/lot-TCG3-tutoriel-arrivee.md`, règle `docs/track/tutoriel-lot-tcg3.md`. Jamais classé ; golden inchangés.

## Prochain lot
Le build CrazyGames (il allume `tutorielAuLancement` ; « Passer » et la fin mèneront à son menu). Retouche TCG1b : Nathan dose les effets (`?debug&fx`, « Copier les réglages », bord de route compris) et le JSON devient `FX_DEFAUT`. Puis la suite de Daily Track sur CrazyGames (découpage au README de TCG0, `docs/crazygames/track/maquettes/README.md`).

## Décisions en attente
- Daily Track (CrazyGames) : déblocage des voitures (GT offerte ?), règles de la campagne, fantômes des médailles (rediffusion ralentie ou bot), écart vert / rouge, fantômes de remplissage du salon, tutoriel (README de TCG0, « Décisions »).
- TCG1 : le dosage par défaut des effets (retouche « b ») ; des jetons vert / rouge propres à Track (le lot emprunte `--tower-bonus` et `--jump-danger`) ; fiche et passation hors des zones de Track (job `zones`) — README du lot.
- TCG3 : `docs/regles/web/**` refusé par la validation des fiches (`CHEMINS_HERITES.track`, `packages/core/src/fiche.ts`, zone partagée) : la fiche de règles est dans `docs/track/` en attendant ; K et B pour « Passer » ; marge de `track.horsThree` à 0,50 Ko — README du lot.
- TCG2 : la ligne de budget `track.bord` (morceau `bordJeu-`, 3 995 o mesurés, plafond proposé 5 Ko ; `scripts/budgets.mjs` est partagé) ; `docs/track/**` et `docs/regles/web/**` dans les zones de la fiche de Track (le job `zones` les refuse) — README du lot.
