# Lot TC1 (Track) — Des séquences plus techniques, moins de sauts à fond

Générateur **v24** (`GENERATOR_VERSION` 24 ; `SIM_VERSION` 14 inchangée ; la v23 reste dans le code). Règle : `docs/regles/web/sequences-techniques-lot-tc1.md` ; consignes : `packages/sim/CLAUDE.md`, « Séquences techniques (lot TC1, v24) ».

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?scenario=techniques`** (les sept séquences à la suite). Puis un jour technique de la v24 : **`/track/?seed=2026-12-16`** (Ville) ou **`?seed=2026-12-18`** (Rallye). Sur l'aperçu, tout jour après le 06/12 (fin du registre) est déjà en v24 : `/track/` aussi. Le prompt citait `?debug&jour=+1`, qui n'existe pas dans le jeu. La galerie `/track/?debug&galerie=30` montre les 30 prochains.

## Les figures ajoutées (`figuresTechniques.ts`, `FIGURES_TC1`, `since: 24`)
Chacune avec son miroir, les trois largeurs (sauf mention), validée par le pilote (`figures.test.ts`) **et par les pilotes fictifs du Salon** (niveaux 0,6 et 1 : `techniques24.test.ts`).

| figure | variantes | ce qu'elle demande |
|---|---|---|
| `chicane-serree` | 3 | chicane et S serrés, droite courte entre deux |
| `epingles-enchainees` | 3 | deux épingles de même sens puis deux de l'autre |
| `devers-contre-virage` | 2 | dévers, virage large, contre-virage serré |
| `virages-en-pente` | 2 | descente dans un virage, montée dans l'autre (un creux) |
| `retrecissement-enchaine` | 2 | la route se resserre entre deux virages (pas sur l'étroite) |
| `revetement-enchaine` | 2 | terre, glace ou sable au milieu de l'enchaînement (5 thèmes) |
| `saut-placement` | 2 | petit saut lent, à prendre bien placé, virage à la réception |

**Transitions courtes** (`liaison24`) : un virage large ou un S large entre deux figures, jamais dans les six blocs après un boost (`secureBraking` inchangé). **Sauts longs** : aucun tiré librement, un seul un jour aérien (`MAX_SAUTS_LONGS`) ; les figures imposées par le thème prennent leur variante sans saut long quand elle existe. **Rythmes** : un aérien sur deux devient technique (un an : technique 87 → 104 jours, aérien 83 → 60, jamais deux jours de suite) ; un jour technique exige deux séquences, plus de serrés (`SERRES_EN_PLUS_24`), ni saut de la grammaire ni portion rapide. **Lisibilité** : pas de point de contrôle dans une séquence ni juste avant.

## La mesure : 200 jours dès le 01/01/2027, v23 contre v24
`TECHNIQUES=1 TC1_COMPARE=23,24 npm run measure:generator` (section 6 ; `TC1_JSON`, `TC1_TABLE` pour deux processus en parallèle).

| mesure | v23 | v24 |
|---|---|---|
| temps à pleine vitesse (≥ 95 % de la pointe du plat) | 32,0 % | **25,8 %** |
| temps à plein gaz | 86,7 % | 85,2 % |
| temps au-delà de la pointe du plat | 18,7 % | 14,8 % |
| sauts longs par circuit (moyenne · circuits qui en ont) | 0,32 · 32 % | **0,19 · 18 %** |
| vitesse moyenne | 44,3 m/s | 43,0 m/s |
| freinages du pilote | 4,0 | **4,7** |
| technicité | 12,7 | **14,4** |
| moments de choix | 14,2 | 16,0 |
| durée de l'auteur (moyenne · min · max) | 37,8 s · 32,2 · 40,0 | 38,1 s · 30,9 · 40,0 |
| transitions courtes · séquences techniques par circuit | 0 · 0 | 0,41 · 0,55 |
| rythmes (technique · rapide · mixte · vertical · aérien) | 48 · 41 · 23 · 42 · 46 | 60 · 41 · 28 · 42 · 29 |
| circuits de secours · jours au repli v23 | 0 · — | 0 · 6 |
| génération (moyenne · pire) | 343 · 1 854 ms | 421 · 2 082 ms |
| génération au profil téléphone (×4 : moyenne · pire) | 1 165 · 4 053 ms | 1 425 · 4 838 ms |

Sauts longs par thème : Rallye 0,54 → 0, Col 0,42 → 0,17, Ville 0,36 → 0,04, Canyon 1,04 → 1,08 (sa signature), Stade 0,04 → 0,16 (sa vedette). Les jours techniques passent de 34 % à 23 % du temps à pleine vitesse.

## Vérifié
- `packages/sim` : 61 fichiers, 889 tests verts (dont `figures.test.ts`, `techniques24*.test.ts`, `variete*.test.ts`, `golden-daily.test.ts` : seul le vecteur v24 est régénéré, ceux des versions publiées refusent toute réécriture ; `golden.test.ts`, `registreJours.test.ts`).
- En cours de lot, trois défauts trouvés et corrigés : un point de contrôle juste avant une séquence ; la crête des virages en pente qui faisait décoller les pilotes fictifs ; une zone de freinage sur terre (`variete.test.ts`). Génération (`variete365.test.ts`, 365 jours) : le pire jour passait 4,6 s, puis la moyenne 916 ms en CI (limite 800) ; séquences exigées jusqu'à 120 tentatives, repli à 130, tirage sans espoir écarté avant la pose : moyenne 382–394 ms en local (v23 : 323–375), pire 1,8 s (v23 : 2,0 s), golden inchangé.
- Test ajusté sans seuil relâché : `nouveauxThemes.test.ts` (Ville, serrés) compose chaque date en 12 tentatives au lieu de 6 : la v24 écarte avant la pose les tirages sans espoir (> 39 s), donc moins de compositions par tentative ; les règles vérifiées et le seuil (> 70 dates sur 80) sont les mêmes.
- Robots du Salon : sur un Col v24, les lacets à bords ouverts faisaient tomber les robots rapides à chaque reprise ; trois reprises plus prudentes après les quatre d'avant (`salonJobs.ts`, courses déjà trouvées inchangées). Démo régénérée (`npm run history:seed`).
- Captures : `captures-lot-tc1.spec.ts` (outil, hors CI) ; 2 regardées.
- `npm run verifier` et CI : voir la PR.

## Non vérifié, décisions pour Nathan
- **Budgets relevés (décision de Nathan)** : `track.miniatures` 37 → 40 Ko (36 759 → 38 509 o), `track.salon` 39 → 42 Ko (38 830 → 40 643 o) ; ligne d'historique dans `budgets.md`. Le premier chargement ne bouge pas.
- **Banc de réponses de Track** (`apps/api/test/fixtures/banc-track.json`, zone partagée, **réécrit dans ce lot avec l'accord de Nathan** : le job `zones` le signale) : 25 réponses sur 266 changent — 13 réponses de jour et d'administration par `generatorVersion` seul (23 → 24 ; circuits, temps et médailles des jours figés identiques), 12 du Salon (circuit `g24` : temps, écarts, rediffusions). `UPDATE_BANC=1 npx vitest run --project sqlite apps/api/test/bancTrack.test.ts` ; vert sur SQLite et libSQL.
- Le rythme ressenti : seul un humain le juge (scénario et quelques jours v24 sur l'aperçu).
- Le temps à plein gaz ne baisse que d'un point et demi : la voiture accélère fort et les sorties de virage comptent ; la **pleine vitesse** (≥ 95 % de la pointe du plat) est la mesure qui baisse nettement. Aller plus loin = plus de serrés ou des circuits plus courts (au prix de la durée).
- Le Canyon garde son saut long de signature (`paroi-long-saut`, sans variante courte) : 1 par circuit environ.
- Le repli sur les tentatives de la v23 sert 6 jours sur 200 (jamais de circuit de secours).
- **La génération est plus lente** : +23 % au profil téléphone (moyenne 1,4 s, pire 4,8 s dans le fil de travail, pendant la demande du planning). À accepter, ou un lot pour l'alléger.
- La campagne n'a pas changé ; TCG11 pourra prendre ces figures parmi les candidates.

## Captures (`CAPTURES=1 npx playwright test captures-lot-tc1 --project=chromium`, dans `apps/web`)
![Chicane serrée](img/lot-TC1-1-chicane-serree.jpg) ![Épingles enchaînées](img/lot-TC1-2-epingles-enchainees.jpg)
![Revêtement qui change](img/lot-TC1-3-revetement-terre.jpg) ![Saut de placement](img/lot-TC1-4-saut-placement.jpg)

## Pour les joueurs
- [Track] Les circuits demandent plus de technique : enchaînements, chicanes, épingles, et moins de sauts à fond. // Tracks are more technical: linked sequences, chicanes, hairpins, and fewer full-speed jumps.
