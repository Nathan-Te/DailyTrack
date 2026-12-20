# Lot TM1 (Track) — Les plaques spéciales (générateur v25)

Premier des trois lots de nouvelles mécaniques (plaques, obstacles animés, loopings et murs). Règle entière : `docs/regles/web/plaques-speciales-lot-tm1.md` (court renvoi dans `packages/sim/CLAUDE.md`).

## Pour les joueurs
- [Track] Nouvelles figures à plaques : moteur coupé avant une descente, direction bloquée avant un saut, plaque de fin d'effet verte. // New pad sequences: engine off before a descent, no steering before a jump, green end-of-effect pad.

## Décision de Nathan en cours de lot : glissante et rebond désactivés
Après la première version (deux plaques nouvelles), Nathan a jugé la **glissante** redondante avec la glace (Banquise, zones de glace, tube) et le **rebond** sans objet tant qu'il n'y a ni obstacle ni plateforme à atteindre. Ils sont **désactivés, pas supprimés** : le code (`Eg`, `Eb`, `FX_SLIPPERY`, `FX_BOUNCE`, pilote, rendu, tests de simulation) reste, mais **aucune figure du générateur ni aucun scénario ne les pose**. Réactiver = une figure dans `figuresPlaques.ts`, son tour dans `BLOCS_V25`, une ligne de catalogue (`figures.plaque*`), le scénario ; l'occasion naturelle est le lot des obstacles animés. Le relèvement de budget `track.salon` (42 → 43 Ko) proposé avant n'est **plus nécessaire** (41,93 Ko pour 42) : annulé.

## À savoir (écarts avec le prompt)
- **Plusieurs plaques existaient déjà** (lots 8 et 58) : turbo, super turbo, moteur coupé, direction bloquée, freins coupés, régulateur, fragile, remise à zéro. Ce que le lot apporte en jeu : la fin d'effet **verte** (elle était crème) et les anciennes plaques dans deux **figures neuves**.
- **`SIM_VERSION` reste 14** : `replay.ts` refuse toute rediffusion d'une autre version, la monter invaliderait **toutes** les rediffusions passées, ce que le prompt interdit aussi. **`GENERATOR_VERSION` passe de 24 à 25.** À toi de trancher si tu voulais autre chose.
- Date de la v25 : un jour **sans résultat** prend la dernière version. Sur l'aperçu de la PR, tout jour après le 06/12/2026 est en v25, p. ex. `?seed=2026-12-21` ; **en production, le premier jour v25 est celui que fixera « Mettre en production »**.

## Ce qui est livré
- **Fin d'effet `E0` verte**, avec damier ; portique, icône au sol, annonce et HUD de chaque effet (rendu, sons, étincelles et fumée de la voiture : le moteur coupé « tousse »).
- **`plaque-moteur-descente`** (Stade, Canyon, Rallye, Col, Campagne, Volcan) : le moteur coupé jusqu'à la plaque verte, après une descente (la pesanteur pousse, le frein reste), avant un virage large.
- **`plaque-direction-saut`** (Stade, Rallye, Canyon, Campagne, Nuit) : la direction bloquée sur la droite qui mène à un saut ; la plaque verte vient après la réception.
- Validées par le pilote (chaque variante, deux sens, trois largeurs, aucune reprise) et par les règles d'équité (`fauteEffets`). Chaque figure s'ouvre par deux droites : jamais de plaque cachée après un virage ou un point de passage.
- `?scenario=plaques` (≈ 30 s) : le moteur coupé avant une descente, puis la direction bloquée avant un saut. Une ligne dans « Comment jouer » (`aide.point.but`, fr + en).

## Mesure du générateur (270 jours depuis le 01/03/2027)
| | v24 | v25 (sans glissante ni rebond) |
|---|---|---|
| circuits de secours / hors fenêtre 30–40 s | 0 / 0 | 0 / 0 |
| durée d'auteur moyenne | 38,0 s | 38,0 s |
| circuits avec **une plaque** (anciennes et nouvelles) | 20 % | 22 % |
| circuits avec **une figure nouvelle** du lot | 0 % | **4 %** (moteur coupé 6, direction bloquée 4 sur 270 ; Campagne 21 %, ailleurs 0–3 %) |
| plus de plaques dans un circuit | 2 | 2 |
**Limite honnête : le lot change très peu le jeu pour l'instant.** Le budget de durée du générateur (30–40 s) refuse presque tous les tours qui exigent une figure de plus (livré : moteur coupé 3 tours sur 46, direction bloquée 3 sur 30 ; la première version, avec les deux plaques désactivées depuis, atteignait 13 %). Monter la présence est un réglage du générateur (durée des figures, tentatives exigées) **à décider avec toi**, ou on laisse venir les lots suivants (obstacles animés).

## Vérifié / non vérifié
- Vérifié : tests de `packages/sim` (dont `plaques.test.ts`, `plaques25.test.ts`), `apps/web`, `apps/portail`, `bancTrack` ; golden quotidien régénéré pour la v25 seule, versions d'avant et rediffusions de référence inchangées ; budgets (`track.salon` 41,93 / 42 Ko ; `track.jsCss` 311,94 / 312 Ko, **marge de 60 o seulement**) ; `consignes`, `fiches`, `traductions`, `tableau`.
- **Non vérifié** : un vrai téléphone (étincelles, fumée, sons) ; la lisibilité à l'œil sur chacun des 10 thèmes (contrôlée par les ΔE des couleurs et les figures sur 8 thèmes).
- **Fichier hors des zones de Track** : `apps/api/test/fixtures/banc-track.json`, régénéré parce que le banc compare `generatorVersion` (24 → 25) ; le job `zones` le signale. Même cas que TC1 (b33177d). **À toi de trancher** (accepter l'exception ou faire régénérer le banc par la plateforme).
- Test modifié : `apps/web/test/salonRobots.test.ts` — la session d'essai passe de 2 970 011 à 2 970 012 (deux robots finissaient au même temps avec la v25 ; l'assertion de cinq temps différents ne change pas).

## Captures (`apps/web/e2e/captures-lot-tm1.spec.ts`, `CAPTURES=1`)
`img/lot-TM1-3-moteur-coupe.jpg` (le moteur coupé d'avant : pas de portique, inchangé), `lot-TM1-4-direction-bloquee.jpg` (portique « direction bloquée »). Les deux captures de la glissante et du rebond sont retirées avec les plaques.

## Pour tester (2 clics)
Sur l'aperçu de la PR : `/track/?scenario=plaques`, puis `/track/?seed=2026-12-21`.
