# Lot JM2 (Jump) — Le saut mural et l'inversion de gravité

Fiche de référence (règles, formats, mesures) : [saut-mural-et-gravite-lot-jm2.md](../saut-mural-et-gravite-lot-jm2.md). Deuxième lot de la série « mécaniques » (après [JM1](lot-jm1-plateformes-mobiles.md)), en parallèle de TM4 (Track).

## Scénario pour Nathan (2 clics)
1. Sur le lien d'aperçu de la PR, ouvrir `/jump/?bac=gravite` (ajouter `&theme=usine`, `glace`, `nuit`, `neon`, `foret` ou `desert`) : les 15 morceaux s'enchaînent, découverte d'abord, puis du plus simple au plus retors. Grimper la cheminée en rebondissant, courir au plafond après le portique.
2. Jouer un jour de la nouvelle version : `/jump/?seed=2027-01-28` (mur accrocheur) ou `?seed=2027-01-26` (portiques) ; puis rouvrir `/jump/?tutoriel` (deux consignes de plus).

## Les deux capacités
- **Saut mural** : **écart avec la demande, à valider**. Le saut mural existe depuis le lot 1 sur *tous* les murs ; le limiter aux murs marqués casserait **400 des 850 variantes du catalogue (47 %)**, leurs preuves et la campagne. Les murs marqués (`W`, ruban crème) ajoutent donc un **glissement lent** (≈ 1,9 tuile/s au lieu de ≈ 5) : le temps de réagir. Même bouton, même saut.
- **Inversion de gravité** : portiques `U` (à l'envers) et `D` (à l'endroit), déclenchés quand le centre de Jumpy y entre. Simulation jouée dans un **repère miroir** : saut, saut mural, portage et mort identiques à l'envers ; ennemis, scies, canons, lasers, plateformes et étoiles marchent dans les deux sens ; ressort, bloc friable et sable sont inertes à l'envers. La mort remet la gravité à l'endroit.
- **Une version** : sim **v19**, générateur **g30**, bascule au **25/12/2026**. Un niveau sans `W` ni portique se joue comme en v18 ; références v3 à v18 intactes ; nouvelles références `daily-golden-v19`, `replay-golden-v19`, `replay-golden-gravite-v19`.

## Les 15 morceaux (étiquettes `gravite` / `accroche`, exigences 1 à 5)
- Gravité (9) : `envers-decouverte`, `envers-pics`, `envers-fosses`, `envers-alternance`, `envers-chute`, `envers-scie`, `envers-canon`, `envers-vent`, `envers-radeau` (canon, vent, scie, rail).
- Mur accrocheur (6) : `grimpe-douce`, `grimpe-haute`, `grimpe-alternee`, `grimpe-pics`, `grimpe-scie`, `descente-accroche`.
- Prouvés par le solveur (marge ±3 pas ≥ 50 %, phases et voies lentes), ouverts à tous les thèmes. **La première apparition de chaque capacité dans un niveau est un morceau de découverte** (exigence ≤ 3) : 0 violation mesurée.

## Mesures (120 dates, `measure:jump`)
- **54 jours sur 120 (45 %)** contiennent une capacité nouvelle (28 gravité, 29 mur accrocheur, 18 à deux morceaux) ; **niveau de secours : 0**.
- Temps de l'auteur 28,0 · 29,5 · 31,8 s ; exigence/min 427 · 485 · 547 (fenêtre 425–570) ; plus longue course sans saut 1,26 s (max 1,98 s) ; génération 160 ms en moyenne (max 1,06 s).
- `envers-canon`, `envers-vent`, `grimpe-alternee` : 0 emploi sur ces 120 dates (à regarder sur 365).

## Rendu, effets, tutoriel (`apps/jump`)
Ruban du mur accrocheur et portiques à flèches (dessin chargé **à la demande**, `course-gravite`), Jumpy retourné en 0,16 s, liseré papier discret quand on est à l'envers, caméra du jour estimée dans le repère miroir ; 4 événements (`graviteInverse`, `graviteRetablie`, `accrocheDebut`, `accrocheFin`) avec sons synthétisés, étincelles de glisse, sans secousse. Tutoriel : « Accroche » puis « Portique » ; « Comment jouer » : 2 points de plus ; `?bac=gravite` et page `/jump/admin/`.
Captures : `img/jm2-cheminee.png`, `jm2-couloir-envers.png`, `jm2-jumpy-envers.png`, `jm2-tutoriel.png`.

## Vérifié / non vérifié
- Vérifié : `jump-sim` 1418 tests (le seul rouge, `voies`, venait d'un `voies:modules --only` : relancé en entier, vert) ; `apps/jump` (hors les 13 tests réglés ensuite) ; `npm run typecheck` ; budgets ; e2e `gravite` et captures (Chromium) ; 4 captures dont 3 regardées. La CI est à lire sur la PR.
- Non vérifié : Firefox / WebKit, jeu sur téléphone (Comment jouer en paysage, le liseré), les cinq autres thèmes à l'œil, les sons (réglés sans écoute), un joueur qui court au plafond au clavier.

## À décider par Nathan
- **Saut mural sur tous les murs** (plus un glissement lent sur les murs marqués) au lieu de « seulement les murs marqués » : voir plus haut. **Décision de Nathan (21/12) : on fusionne ainsi.** Un rebond renforcé sur `W` a été essayé et écarté (aucun passage ne devient impossible sans lui : le saut mural se répète sans limite) ; seule la restriction aux murs marqués créerait une contrainte, dans un lot à part.
- **Bascule du 25/12/2026** (`bascules.json`) : à décaler si la mise en production a lieu après le 24/12. **Jours 23 et 24/12 figés dans cette PR** avec le code g29 d'avant le lot (même décision que JM1).
- **Budget `jump.jsCss` 422 → 429 Ko** (mesure 426 123 o, +6,7 Ko dont ≈ 4 Ko côté jeu) : relèvement proposé ; le dessin est déjà à la demande, le reste est la simulation et le catalogue que le premier chargement lit.
- **Tutoriel en v19, 18,1 s** (borne de test 18 → 22 s) ; sel du jour g30 = celui de g29 (tests de variété verts sans le changer) ; `DAILY_SALT_G30`, 50 % de jours à capacité (`GRAVITY_DAY_PERMILLE`) à ajuster si c'est trop ou pas assez.
- **Hors zones Jump, par précédent JM1** : `apps/api/test/fixtures/banc-*.json` régénérés (`UPDATE_BANC=1`, non relus), `niveauxFil.test.ts` (dates), démo `apps/jump/public/demo` (`jump:seed`), `scripts/unit-durees.json`, `budgets.md`, `config/jeux/jump.json` (+ projections) : la PR est traitée comme une PR de la plateforme.

## Pour les joueurs
- [Jump] Saut mural et inversion de gravité : de nouveaux passages à grimper et à courir à l'envers. // Wall jumps and gravity flips: new sections to climb and run upside down.
