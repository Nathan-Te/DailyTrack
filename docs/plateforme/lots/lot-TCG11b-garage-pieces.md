# Lot TCG11b (plateforme et Track) — Le Garage enrichi de Track

Branche `claude/plateforme-track-garage-tcg11b` (le nom contient `plateforme` : le lot touche `TABLES_VIDEES`, les mentions légales et `ROUTES_CRAZYGAMES`). Règle : `docs/track/garage-pieces-lot-tcg11b.md`. Maquette : MQ2. **Pour les joueurs : rien** (tout est derrière `parcoursDailyTrack`, donc en recette ; la production de Du Jour est identique).

## Ce qui est fait
- **34 pièces à gagner**, aucun achat ; voitures, couleurs, motifs inchangés, rien de reverrouillé. Table et conditions ci-dessous ; règles pures et testées (`packages/sim` : `pieces.ts` Du Jour, `piecesCampagne.ts`, `garageCrazyGames.ts` ; séries 7/14/21/30 jours).
- **En course et au Garage 3D** : flammes (turbo), traînée, plaque (pseudo sur sa propre voiture seulement) ; numéro, autocollants (deux emplacements) et jantes dans le nuanceur de livrée. Garage : catégories, compteur « 20 / 34 parts earned » (testé), bouton « Turbo ».
- **Serveur** : colonne `garage_choices.pieces` (donc `TABLES_VIDEES`, effacement d'un joueur, changement de code), `GET`/`PUT /api/garage` (le serveur **recalcule** les pièces gagnées et refuse les autres), `garage.pieces.nouvelles` dans la réponse d'un envoi, `/api/garage` dans `ROUTES_CRAZYGAMES.track`, mentions légales FR et EN.
- **Aperçu des pièces verrouillées** (retour de Nathan sur l'aperçu de la PR) : un clic sur une pièce pas gagnée la montre sur la voiture (flammes et traînée : le Turbo s'allume ; klaxon : on l'entend), sans l'équiper ni l'enregistrer ; la fiche indique la condition. Capture : `img/tcg11b-5-apercu-verrouillee.png`.
- **Arrivée** : « Nouvelle pièce » + « Essayer » (équipe) + « Voir au Garage » ; **klaxon** (≤ 1,2 s) seulement à l'arrivée, seulement pour soi, jamais au Salon, coupé par `muteAudio` sur CrazyGames.
- Textes FR et EN (`catalogue.base.pieces.*`, à la demande). Chez les autres (Salon, fantômes) : PE1.

| catégorie | à gagner (départ en tête) | exemples de conditions Du Jour (la campagne : circuits finis, coupes, Diamants) |
|---|---|---|
| Flammes 6 | orange · bleue, verte, violette, rose, blanche, arc-en-ciel | 4, 9, 18, 25 jours · 8 ors · série de 14 |
| Plaque 3 | blanche · noire, dégradée, damier | 12, 28 jours · série de 30 |
| Traînée 4 | aucune · étincelles, ruban, fumée, filantes | 6, 22 jours · série de 7 · 1 Diamant |
| Autocollants 10 | aucun · étoile, éclair, flamme, nuage, visage, soleil, lune, fleur, poisson, couronne | 1 à 35 jours · 3 ors · 5 Diamants |
| Jantes 6 | argent · noir, bronze, blanc, assortie, lagon, or | 2 à 20 jours · 4 ors · 2 Diamants |
| Klaxon 5 | duo · fanfare, cloche, coucou, gamme, clown | 10, 19, 45 jours · 5 ors · série de 21 |

Du Jour : la règle de Du Jour **ou** celle de la campagne ; CrazyGames : la campagne seule.

## Images par seconde : flammes et traînée (`mesure-tcg11b.spec.ts`, hors CI)
Profil téléphone (844 × 390 @2, processeur ×4), Chromium en rendu **logiciel** : temps d'envoi d'une image (ms), deux passages (voiture à l'arrêt, puis roulant sous `?demo`).
| qualité | sans pièce | flammes (turbo) | flammes + plaque | traînée seule | flammes + traînée |
|---|---|---|---|---|---|
| 1 (la plus basse) | 3,4–3,5 | 3,8–4,4 | 3,1–4,1 | 3,5–3,8 | 3,4–4,2 |
| 2 | 3,3–4,3 | 3,9–4,4 | 3,4–3,8 | 3,6–4,0 | 3,8–4,2 |
| 3 | 2,6 | 2,7 | 2,9 | — | 2,7 |
- Coût **statique** : flammes +4 appels de rendu et +36 triangles ; traînée : un seul `Points` ; plaque : un panneau. **Le bruit de la mesure (± 0,6 ms) est plus grand que l'écart** : en rendu logiciel, ni les flammes ni la traînée ne se voient dans le temps d'image. **Non mesuré** : un vrai téléphone (« à tester » avec le compteur de `?debug`).
- **Décision (provisoire, à confirmer sur un téléphone)** : flammes gardées à tous les niveaux ; **traînée coupée au niveau 1 et par « Réduire les effets »** (précaution : le surcoût y est le plus lourd en proportion).
- Un bogue vu aux captures et corrigé : au Garage la course est figée (`elapsed` = 0), les flammes du bouton « Turbo » ne s'animaient pas ; elles suivent maintenant le temps réel de l'image.

## Captures
| 1 · Flammes violettes, « Turbo » | 2 · Plaque noire | 3 · Autocollant et jantes or | 4 · Arrivée : « Nouvelle pièce » |
|---|---|---|---|
| ![](img/tcg11b-1-flammes-turbo.png) | ![](img/tcg11b-2-plaque.png) | ![](img/tcg11b-3-autocollants-jantes.png) | ![](img/tcg11b-4-arrivee.png) |

## Vérifié / pas vérifié
- Tests : sim (règles, séries, CrazyGames), serveur (13 : vérification, effacement), web (10 : 34 pièces, textes, compteur, klaxon, équipement), mentions, « aucune trace » CrazyGames, `sonMelange`, charte CSS, budgets ; e2e **`garage-pieces.spec.ts`** « équiper, courir, débloquer » (26 s) — **déclaré dans la fiche et `durees.json`, en Régression** (le budget Essentiel de la CI de PR, 1000 s, est plein : tout spec Essentiel de plus le faisait échouer). **`npm run verifier`** : unitaires SQLite (295 fichiers) et libSQL (103) verts, constructions vertes ; e2e Track 88 / 89 : `profil.spec.ts` (« un record fait sur un appareil… ») a échoué une fois sous charge et **passe seul en 34 s** (non reproduit, jamais touché par le lot). **CI de la PR : verte au premier commit de code** (18 min, `zones`, `Budgets`, `CrazyGames`, unitaires, e2e-pr, jeu fictif, image de l'API).
- **`banc-track.json` régénéré** (`UPDATE_BANC=1`) : écarts voulus = `+corps.garage.pieces` et `+progres.serie` à l'envoi ; `+corps.pieces` et `+progres.serie` sur `GET /api/garage`. Rien d'autre. Golden de la sim inchangés.
- Non vérifié : un téléphone ; CrazyGames bout en bout (build et routes testés, pas le service réel).

## Décisions pour Nathan
1. **Budget** : `track.horsThree` mesure 160 715 o pour un plafond de 160 Ko (+1,35 Ko sur `main`, dont ≈ 0,4 Ko absent de la production). **Relèvement à 162 Ko proposé** (journal de `budgets.md`) ; refusé : on retire ce commit et on cherche ≈ 0,8 Ko. Ligne **`track.pieces`** posée à 17 Ko (14,9 Ko mesurés, à la demande).
2. Le klaxon de départ `duo` joue à l'arrivée pour tout le monde derrière le parcours (change le son d'arrivée).
3. Une pièce de la campagne équipée sur Du Jour peut être ramenée au départ par le serveur tant que les parties de campagne ne l'ont pas atteinte. Le client CrazyGames n'envoie pas ses choix (TCG5) : tout passe par la sauvegarde du compte.
4. `GET /api/garage` sur Du Jour coûte une lecture indexée de plus (`campaign_runs`, ≤ 40 lignes).
5. Le spec e2e en Régression (voir plus haut).

## Scénario de test
Aperçu de la PR, `/track/?menu`, Garage : équiper des flammes violettes, une traînée, une plaque ; faire le circuit du jour (flammes au turbo, plaque visible) ; finir le 1-1 de la campagne : une pièce se débloque, « Essayer » l'équipe ; à l'arrivée, le klaxon.

**Dernière CI (commit « aperçu »)** : rouge sur `e2e-pr (1/4)`, uniquement `profil.spec.ts` (« un record fait sur un appareil… », `#finish .online .rank` absent) — le même test qui avait échoué une fois dans `npm run verifier` ; **non reproduit** : 2 passages complets des 6 specs de cette part en local (45 / 45), 7 / 7 du fichier, vert dans la CI du commit précédent. À relancer (règle d'arrêt, `CLAUDE.md` racine) ; si elle revient, c'est Nathan qui tranche.
