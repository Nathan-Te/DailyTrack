# Tower — index des consignes

> Depuis le lot T1 (économie de jetons) ce fichier n'est plus chargé automatiquement : les règles de Tower sont dans `apps/tower/CLAUDE.md` (le jeu, le serveur, l'interface) et `packages/tower-sim/CLAUDE.md` (la simulation, Rapier, le bot), chargés à la demande ; le détail de chaque sujet est dans `docs/regles/tower/`. Les renvois « `docs/tower/consignes.md`, « <rubrique> » » des commentaires du code se retrouvent par le titre ci-dessous.

Vision : `docs/tower/seed.md` (**ne pas modifier**) ; cadrage : `docs/tower/cadrage.md` ; maquettes : `docs/tower/maquettes/`.

| rubrique | où |
|---|---|
| Règles de déterminisme de `tower-sim` | `packages/tower-sim/CLAUDE.md` (tel quel) |
| Rapier (règle du lot T1, définitive) | `packages/tower-sim/CLAUDE.md` (tel quel) |
| La partie (lot T1) | `packages/tower-sim/CLAUDE.md` (tel quel) |
| La grille et la pose juste (lot T6, simulation 4) | `docs/regles/tower/la-grille-et-la-pose-juste-lot-t6-simulation-4.md` |
| Une tour qui tient, la tolérance et le taquet (lot T8, simulation 5) | `docs/regles/tower/une-tour-qui-tient-la-tolerance-et-le-taquet-lot-t8-simu.md` |
| Les rafales (lot T10, simulation 6, générateur 4) | `docs/regles/tower/les-rafales-lot-t10-simulation-6.md` |
| Le dessin, la visée et le fantôme (lot T6) | `docs/regles/tower/le-dessin-la-visee-et-le-fantome-lot-t6.md` |
| Les paliers (lot T2, `paliers.ts` et `partie.ts`) | `docs/regles/tower/les-paliers-lot-t2-paliers-ts-et-partie-ts.md` |
| La rediffusion (lot T2, `rediffusion.ts`) | `docs/regles/tower/la-rediffusion-lot-t2-rediffusion-ts.md` |
| Le contenu du jour (lot T2, `generateur/`) | `docs/regles/tower/le-contenu-du-jour-lot-t2-generateur.md` |
| Les jours figés (lot T2, `jours.ts`, `tools/figer.ts`) | `docs/regles/tower/les-jours-figes-lot-t2-jours-ts-tools-figer-ts.md` |
| Le golden (lot T2, `test/fixtures/golden-tower.json`) | `docs/regles/tower/le-golden-lot-t2-test-fixtures-golden-tower-json.md` |
| Le bot de l'auteur, les médailles et les thèmes (lot T3) | `docs/regles/tower/le-bot-de-l-auteur-les-medailles-et-les-themes-lot-t3.md` |
| Le tirage du contenu (lot T3b, générateur 3) | `docs/regles/tower/le-tirage-du-contenu-lot-t3b-generateur-3.md` |
| Commandes (le banc d'essai et la partie) | `docs/regles/tower/commandes-le-banc-d-essai-et-la-partie.md` |
| Le serveur (lot T4) | `docs/regles/tower/le-serveur-lot-t4.md` |
| Le jeu branché au serveur (lot T4) | `docs/regles/tower/le-jeu-branche-au-serveur-lot-t4.md` |
| L'accueil et l'arrivée (lot T4) | `docs/regles/tower/l-accueil-et-l-arrivee-lot-t4.md` |
| Sensations (lot T5) — l'affichage vit, la simulation ne bouge pas | `docs/regles/tower/sensations-lot-t5-l-affichage-vit-la-simulation-ne-bouge.md` |
| Les visuels : décors, habillage des effets, taquet (lot T9) | `docs/regles/tower/les-visuels-decors-habillage-des-effets-taquet-lot-t9.md` |
| Les amis dans le classement (lot F2) | `docs/regles/tower/les-amis-dans-le-classement-lot-f2.md` |
| Musique commune (lot « musique ») | `docs/regles/tower/musique-commune-lot-musique.md` |
| Menus, Réglages, manette et commandes (lot T7) | `docs/regles/tower/menus-reglages-manette-et-commandes-lot-t7.md` |

**Lot DA1 — les visuels des blocs viennent du module commun `@cdj/visuels/blocs`** (`packages/visuels/CLAUDE.md`) : les palettes par thème, les formes, le relief (le dessin égal au collider), l'expression et la géométrie des yeux, le dessinateur Three.js (`Yeux`, `poserCouches`, `rect`, `cercle`…). **Les changer = changer le module (un lot de plateforme)**, pas `apps/tower` ; Tower n'en garde aucune copie (`test/visuelsBlocs.test.ts`). Ce qui reste dans Tower : ce qui dépend du jeu — la panique, le halo et la glace d'un effet, les habits, les décors, les particules, la palette courante et les jetons de la scène (`palette.ts`).

Sections gardées dans les `CLAUDE.md` : « Emplacements » (`apps/tower/CLAUDE.md`) ; « La fiche de Tower (lot K1) » (`apps/tower/CLAUDE.md`) ; « Tower naît `off` » (`apps/tower/CLAUDE.md`) ; « Orientations et interface (lot T1) » (`apps/tower/CLAUDE.md`) ; « Jetons et police de Tower » (`apps/tower/CLAUDE.md`) ; « Zones d'un lot de Tower (même principe que Track et Jump, `docs/orchestration.md` § 10) » (`apps/tower/CLAUDE.md`) ; « La CI de Tower (lot R15) » (`apps/tower/CLAUDE.md`) ; « Le chargement à la demande et les budgets (lot T4) » (`apps/tower/CLAUDE.md`) ; « Discord et Ko-fi sur l'accueil (lot S1) » (`apps/tower/CLAUDE.md`) ; « Les menus à la manette (lot M1) » (`apps/tower/CLAUDE.md`) ; « Les commandes réglables (lot M2) » (`apps/tower/CLAUDE.md`) ; « Interrupteur, génération et suite du jour (lot TP) » (`apps/tower/CLAUDE.md`) ; « « Un bug ? Une idée ? » (lot C1) » (`apps/tower/CLAUDE.md`) ; « « Mon groupe » dans le classement (lot C1, partie C) » (`apps/tower/CLAUDE.md`) ; « Le kit de jeu (lot K3) » (`apps/tower/CLAUDE.md`) ; « Des envois sans faux « serveur indisponible » (lot D2) » (`apps/tower/CLAUDE.md`).
