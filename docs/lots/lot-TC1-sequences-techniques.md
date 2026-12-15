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

TABLEAU

## Vérifié
VERIFIE

## Non vérifié, décisions pour Nathan
- Le rythme ressenti : seul un humain le juge (scénario et quelques jours v24 sur l'aperçu).
- Le temps à plein gaz ne baisse que d'un point et demi : la voiture accélère fort et les sorties de virage comptent ; la **pleine vitesse** (≥ 95 % de la pointe du plat) est la mesure qui baisse nettement. Aller plus loin = plus de serrés ou des circuits plus courts (au prix de la durée).
- Le Canyon garde son saut long de signature (`paroi-long-saut`, sans variante courte) : 1 par circuit environ.
- Le repli sur les tentatives de la v23 sert quelques jours sur 200 (jamais de circuit de secours).
- La campagne n'a pas changé ; TCG11 pourra prendre ces figures parmi les candidates.

## Captures (`CAPTURES=1 npx playwright test captures-lot-tc1 --project=chromium`, dans `apps/web`)
![Chicane serrée](img/lot-TC1-1-chicane-serree.jpg) ![Épingles enchaînées](img/lot-TC1-2-epingles-enchainees.jpg)
![Revêtement qui change](img/lot-TC1-3-revetement-terre.jpg) ![Saut de placement](img/lot-TC1-4-saut-placement.jpg)

## Pour les joueurs
- [Track] Les circuits demandent plus de technique : enchaînements, chicanes, épingles, et moins de sauts à fond. // Tracks are more technical: linked sequences, chicanes, hairpins, and fewer full-speed jumps.
