# Passation — Blocks (`blocks`)

> **À coller telle quelle** dans une nouvelle conversation d'orchestration du jeu, avec le seed (`docs/blocks/seed.md`). Sections 1 à 7 générées (ne pas retoucher ; `npm run nouveau-jeu -- --id blocks --passation` les remet à jour) ; **les trois dernières sont tenues par la conversation**, puis `npm run tableau`.

## 1. Où en est ce jeu
- **Blocks** (`blocks`) est un jeu de la plateforme **Du Jour** (un niveau par jour, identique pour tous, classement validé par rediffusion côté serveur). L'état de départ est `off` (absent de l'accueil, la page dit « Bientôt »), **Nathan le publie depuis `/admin/` › Jeux : `off` → `preview` → `on`**.
- **Le jeu a dépassé son squelette** : sa simulation, son rendu et ses textes sont ceux de Blocks. L'état exact (ce qui est fait, ce qui reste, les décisions à relire) est dans `docs/blocks/consignes.md`, `apps/blocks/CLAUDE.md` et les README de `docs/blocks/lots/` ; **cette passation ne le résume pas**.
- **Classement** : `score` ↓, `combo` ↓ (fiche `config/jeux/blocks.json`). Variante de départ : `score` (`packages/blocks-sim/src/variante.ts` : tout ce qui dépend du sens du classement y est rangé).
- **Catégorie** : `arcade` (fiche, lot A3) — un jeu d'arcade a son niveau du jour et son classement, mais ne compte ni dans la journée (journée parfaite, série, ligne de partage), ni dans le classement cumulé ; il a sa section « Arcade » sur l'accueil et ses onglets après le séparateur « Arcade » de /classement/.
- **Vision** : `docs/blocks/seed.md` (**ne pas modifier**, c'est Nathan qui le fait).
- **Teinte de l'étiquette** : #B8D8F4 / #1F4E79 — **à choisir par Nathan** (charte § 3 ; la fiche, `etiquette`).
- **Premier jour** : `2026-11-02` — à régler au lancement du jeu (`premierJour` de la fiche, une ligne).

## 2. La plateforme en bref — et où lire les règles (elles ne sont pas recopiées ici)
- **Du Jour** : un portail (`playdujour.com`) et des jeux quotidiens (un niveau par jour, identique pour tous, minuit à Paris), un profil commun, un serveur unique (`apps/api`) qui **rejoue chaque partie** pour classer. Un monorepo ; français et anglais.
- **Lis, dans cet ordre** : `CLAUDE.md` (racine : carte du dépôt, règles communes, ce qu'on n'ouvre pas, discipline de l'agent) ; `packages/kit/CLAUDE.md` (ce que le kit donne déjà) ; `docs/regles/racine/un-jeu-une-fiche.md`, `ajouter-une-fiche-suffit.md`, `creer-un-jeu.md`, `publication-des-jeux.md`, `tests-et-ci.md`, `adresses-et-mise-en-production.md` ; `docs/plateforme/kit-de-jeu.md`.

## 2 bis. Les jeux qui existent
- **Cibles** (`cibles`) — classement : touches ↓ — jeu témoin, jamais en production
- **Jump** (`jump`) — classement : ticks ↑
- **Tower** (`tower`) — classement : hauteur_mm ↓
- **Track** (`track`) — classement : ms ↑
- Les jeux **ne s'importent jamais l'un l'autre**. Track, Jump et Tower ne sont pas branchés par `brancherJeu` (le kit) ; ce jeu l'est.

## 3. Tes zones (liste fermée)
- `apps/blocks/**`
- `packages/blocks-sim/**`
- `apps/api/src/blocks*.ts`
- `apps/api/test/blocks*.test.ts`
- `apps/api/scripts/blocks-*.ts`
- `docs/blocks/**`
- **Exceptions tolérées, rien d'autre** : ta fiche `config/jeux/blocks.json` et ce que `npm run fiches` en tire, ta ligne de `docs/plateforme/budgets.md`, tes clés de catalogue (et `docs/plateforme/traductions.md` régénéré par `npm run traductions`).
- **Tout le reste est partagé** (le serveur hors de ces fichiers, `scripts/**`, `.github/**`, `packages/**` communs, la charte, ce fichier) : un lot de jeu qui en a besoin **s'arrête et le propose** dans son README. Une PR de ce jeu porte l'étiquette `jeu:blocks` (ou `blocks` dans son nom de branche) ; le job `zones` échoue si elle sort de ses zones.

## 4. Ce que le jeu écrit (le kit écrit le reste : `packages/kit/CLAUDE.md`)
- Sa simulation (`packages/blocks-sim`), le rendu et les entrées de sa scène (`apps/blocks/src/scene.ts`), sa définition (`definition.ts`, la glue de `brancherJeu`), ses catalogues fr + en, son contrat serveur (`apps/api/src/blocks.ts`) et son module d'essais (`apps/api/scripts/blocks-essais.ts`). **Aucun écran** : le kit les écrit. Si le jeu a besoin d'écrire une ligne hors de ses zones, c'est un défaut du kit à corriger dans un lot de la plateforme.

## 5. Les règles de la plateforme (intitulés seulement ; le texte est dans `CLAUDE.md`, « Règles communes à tous les lots »)
- Un lot = une session = une branche = une PR brouillon.
- Rapport honnête
- Tests jamais affaiblis
- Zones partagées
- Toute nouvelle table liée à un joueur ou à une partie rejoint la liste de la remise à […]
- Mentions légales et confidentialité (lot R5 ; lot I6 : aussi en anglais)
- Sécurité (lot R7)
- « Pour les joueurs » dans toute PR de lot (lot N2) — obligatoire
- Recette avant production
- Toute interface hors partie suit la charte `docs/plateforme/identite.md`

## 6. La charte visuelle
- `docs/plateforme/identite.md` (direction « Cartouches ») prime. **Maquettes d'abord** pour l'étiquette et le HUD, validées par Nathan avant le code ; aucune couleur ni chaîne d'interface en dur (jetons et catalogues `fr` + `en` de `@cdj/ui`).

## 7. La méthode
- **Un lot = une session = une branche = une PR brouillon.** L'agent s'arrête quand les critères d'arrêt du lot sont verts ; rapport honnête (vérifié / non vérifié) ; README de lot de 150 lignes au plus ; section « Pour les joueurs » dans la PR (une ligne `- [Blocks] … // …` par changement visible, ou `rien`).
- Avant de pousser : `npm run verifier` ; attendre la CI : `npm run attendre-ci` (une seule commande, silencieuse). Fusionner `main` une seule fois, juste avant de s'arrêter.
- **Ordre conseillé** : (1) Nathan écrit le seed ; (2) maquettes de l'étiquette et du HUD ; (3) la simulation et son golden (`npm run golden:blocks -w @cdj/blocks-sim`, jamais sans monter la version) ; (4) le rendu et les sensations ; (5) le serveur (le contrat minimal suffit longtemps) ; (6) les textes fr + en ; (7) la publication, par Nathan.
- **Ne pas modifier** les visions (`docs/seed.md`, `docs/*/seed*.md`, `docs/plateforme/seed-phase-*.md`) ni la charte : c'est Nathan qui le fait.

## Où on en est
- 28/12 : lot UI4-B (plateforme), **Blocks prend la nouvelle interface** (`docs/blocks/lots/lot-UI4-B-interface.md`) : écrans du kit en variante douce, partie refaite, grille plus grande au téléphone.
- 28/12 : lot DA7 (plateforme), **les six décors en style jouet** (`docs/plateforme/lots/lot-DA7-decors-jouets.md`), pièces bloquées endormies ; sur la recette et les aperçus seulement.
- 27/12 : lot DA3 (plateforme), **blocs jouets** (`docs/plateforme/lots/lot-DA3-blocs-jouets.md`) : pièces, grille, symboles et décors Port et Nuit, sur la recette et les aperçus seulement.
- Blocks (arcade, branché par le kit) est en ligne ; dernier README de lot : B10 (`docs/blocks/lots/lot-B10-symboles.md`), les symboles en version finale. Règles v4, tirage v7, bot v6 ; médailles 1 100 / 2 700 / 6 500 / 16 000. Les joueurs les auront à la prochaine mise en production.
- Les jours figés d'avant (tirage 6) gardent leurs règles, leurs seuils et leurs scores.

## Prochain lot
Aucun d'écrit. Pistes : recaler les médailles sur les vrais scores ; garder le record de la meilleure chaîne ; adopter « Vibration » et « Volume des effets » du kit.

## Décisions en attente
- Nathan (UI4-B) : essayer l'aperçu (scénario en tête du README) ; valider le relèvement de `blocks.demande` à 70 Ko (accepté pendant le lot).
- Nathan (DA7) : juger les six décors et leur fluidité sur un téléphone (liens du README), puis décider de l'allumer en production.
- Nathan (DA3) : valider le nouveau style (« Avant / Après » dans `?debug`) — README du lot.
- Nathan : jouer une vraie partie au téléphone, puis mettre en production (questions du README de B10).
- Nathan : les médailles, après quelques jours de vrais scores (une ligne de la fiche).
