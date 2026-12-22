# Lot JM3 (Jump) — De nouveaux ennemis et de nouveaux dangers

Fiche de référence (règles, formats, mesures) : [ennemis-et-dangers-lot-jm3.md](../ennemis-et-dangers-lot-jm3.md). Troisième lot de la série « mécaniques » (après [JM1](lot-jm1-plateformes-mobiles.md) et [JM2](lot-jm2-saut-mural-et-gravite.md)).

## Scénario pour Nathan (2 clics)
1. Sur le lien d'aperçu de la PR, ouvrir `/jump/?bac=ennemis` (ajouter `&theme=usine` ou `foret` pour voir les deux allures) : écraser un volant, passer sous un sauteur, mourir sur un épineux en voulant l'écraser, sauter des boulets, traverser un sol qui s'effondre.
2. Jouer un jour de la nouvelle version : `/jump/?seed=2027-04-09` (sols et boulets) ou `?seed=2027-03-06` (volants et épineux).

## Les nouveautés
- **Volant** (vague, ou piqué à rythme fixe) et **sauteur** : écrasables. **Épineux** : tue même par le dessus.
- **Boulet qui roule** d'une trappe visible ; **sol qui s'effondre en chaîne** derrière soi.
- Tout suit l'horloge ou l'instant du déclenchement ; chaque piqué, bond et lâcher s'annonce 0,4 s avant.
- À l'envers : tout marche. Plateformes mobiles : les ennemis et les boulets ne les montent pas (refus à la lecture du niveau).

## Les 16 morceaux (tous prouvés par le solveur, marges et phases)
- Découvertes : `volant-decouverte`, `sauteur-decouverte`, `epineux-decouverte`, `rocher-decouverte`, `chaine-decouverte`.
- Combinaisons : `volant-pique`, `volant-cheminee` (saut mural), `volant-fosse`, `sauteur-couloir`, `sauteur-plafond` (gravité), `epineux-ilots`, `rocher-marches`, `rocher-nacelle` (navette), `chaine-escalier`, `chaine-canon`, `bestiaire`.

## Mesure (365 jours)
- **60 % des jours** ont au moins un morceau nouveau (1,4 en moyenne) ; niveau de secours : 0 ; difficulté inchangée (exigence 23,8 avec, 24,1 sans).
- **4 morceaux ne sortent jamais** dans les niveaux du jour (`volant-decouverte`, `chaine-decouverte`, `chaine-canon`, `bestiaire`) et `sauteur-plafond` une seule fois ; ils sont dans `?bac=ennemis`.

## Captures
![Forêt](img/lot-jm3-foret.png)
![Usine](img/lot-jm3-usine.png)
![Boulets](img/lot-jm3-boulets.png)
![Sol qui s'effondre](img/lot-jm3-chaine.png)

## Vérifié / non vérifié
- Vérifié : tests de `jump-sim`, `apps/jump`, `apps/api` (saut) ; références v3 à v19 intactes (nouvelles : `daily-golden-v20`, `replay-golden-v20`, `replay-golden-dangers-v20`) ; `npm run typecheck` ; captures sous Chromium (4).
- Non vérifié : Firefox / WebKit, téléphone, les sons à l'oreille, les thèmes glace, nuit, néon et désert à l'œil, le plaisir de jeu et la difficulté à la main. La CI est à lire sur la PR.

## À décider par Nathan
- **Budget `jump.jsCss` 429 → 438 Ko** (mesure 434 777 o, +8,7 Ko) : relèvement proposé, dans un commit à part ; le dessin est déjà à la demande.
- **Bascule du 27/12/2026** : à décaler si la mise en production a lieu après le 26/12. Jours 25 et 26/12 figés dans cette PR avec le code d'avant le lot (comme JM1 et JM2).
- **Les morceaux trop faciles pour sortir** (voir la mesure) : les durcir dans un petit lot, ou les laisser au bac.
- `HAZARD_DAY_PERMILLE` 650 : à ajuster si c'est trop ou pas assez.
- **Hors zones Jump, comme JM2** : les trois bancs `apps/api/test/fixtures/banc-*.json` régénérés (`UPDATE_BANC=1`, non relus : la version 20 et les niveaux g31 changent les réponses), `niveauxFil.test.ts` (dates après le 27/12), `scripts/unit-durees.json`, `ciZones.test.ts` (tests d'une PR de Jump : seuil 65 → 66 s, mesuré), démo `apps/jump/public/demo` (`jump:seed`), `budgets.md` : la PR est traitée comme une PR de la plateforme.

## Pour les joueurs
- [Jump] Nouveaux ennemis (volants, sauteurs, épineux) et nouveaux dangers (boulets, sols qui s'effondrent). // New enemies (flyers, hoppers, spikies) and new hazards (rolling boulders, collapsing floors).
