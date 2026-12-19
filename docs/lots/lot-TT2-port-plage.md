# Lot TT2 (Track) — Le thème Port-Plage

Dixième thème de Track, **hors rotation** (comme le Volcan, `docs/lots/lot-TT1b-volcan-contraste.md`). Fiche en vigueur : `docs/track/theme-port-plage-lot-tt2.md`. Ni jours figés, ni golden, ni `SIM_VERSION` ne bougent ; la campagne non plus.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?theme=port`** (`&seed=2026-12-27`, `&seed=2027-01-05` pour deux autres circuits) : jouer deux ou trois circuits et **tomber une fois à l'eau**. Puis regarder la planche.

## La planche (la GT : quais, promenade, saut au-dessus de l'eau, conteneurs, vue large, chute)
![Le Port-Plage](img/tt2-planche.jpg)

Pas de vue de nuit : **le thème n'a pas de variante de nuit** (donc pas de phare qui tourne, selon la consigne). Outil : `node apps/web/e2e/captures-lot-tt2.mjs`.

## Ce que livre le lot
- **Le thème** : mer turquoise et bleu profond **animée** (vagues qui glissent), sable clair, route anthracite ; palmiers, cabanes, piles de conteneurs, grues, **un portique qui enjambe la route** (figure « sous la grue »), phare rare, bateaux, bouées, promenade en planches ; horizon de port (grues, conteneurs, cargos, phares, côte) ; ciel bleu à nuages ; **éclaboussure** à la chute. **Bord vivant** : jets d'eau au décollage, fanions au vent qui s'agitent, mouettes.
- **La mer est un vide** : chute ordinaire (35 % des bas-côtés), aucune physique nouvelle. Le sable est un revêtement existant.
- **Quatre figures** (`figuresPort.ts`, `only: ["port"]`) : `saut-de-quai` (la signature `quaiJump`), `chicane-conteneurs`, `virages-promenade`, `sous-la-grue`, **validées par le pilote** (deux sens, trois largeurs) ; 24 circuits sans secours, dans la fenêtre 30–40 s (`port.test.ts`).
- **Tests étendus** (le thème est dans les échantillons de `decorPose`, `terrain`, `voitureModeles`, `post`) : `persoLisibilite` (« lisibilité au Port-Plage »), `bord` (jets, fanions, mouettes, aucun canon), `planning` (refusé comme le Volcan).
- **Lisibilité en plein soleil** : le premier turquoise (`#16bccb`) se fondait au « Lagon » de la voiture (ΔE 9 < 12) : refait en `#0ab4a0` ; **le liseré clair est vérifié sur le sable** (ΔE > 12 une fois le sable assombri de `e9d6a2` à `d9bd80`). Seul écart accepté : un néon cyan sur la mer (ΔE 9,6 : seuil 8, la mer n'est vue que de loin).
- **Halo au Volcan** (TT1b) : **accepté par Nathan, il reste actif**. Le Port-Plage n'a pas de halo (rien ne brille).
- **`variete365.test.ts` rangé** : la **mesure du temps de génération** (moyenne < 1 s, pire < 4,5 s, qui échouait par hasard en CI : TCG11c, TCG11d, TT1b) **sort de la CI de PR** ; la voici dans **`npm run measure:generator`**, qui écrit « GÉNÉRATION TROP LENTE » et sort en erreur au-delà des mêmes limites. **Les vérifications de contenu restent dans l'Essentiel** (365 circuits finis, aucun secours, fenêtre 30–40 s). Ce n'est pas affaiblir le test : c'est le ranger.

## Budgets
| ligne | mesure | plafond |
|---|---:|---|
| `track.horsThree` | 164 366 o | 166 Ko : **tient** (marge 1,6 Ko) |
| `track.bord` | 5 871 o | 7 Ko : **tient** |
| `track.decor` | **19 227 o** (+2 680) | 19 Ko : **dépassé de 227 o** → **relèvement proposé 19 → 22 Ko** (`budgets.md` : mesure + 2,8 Ko) |

Si Nathan refuse : ne pas fusionner, ou sortir de la ligne le décor du Port-Plage (qui compte chaque thème que le jeu sait charger).

## Décisions laissées à Nathan
- Le relèvement de `track.decor` ci-dessus.
- **Une ligne dans `docs/regles/racine/tests-et-ci.md`** (zone partagée : hors de celles d'un lot de Track, le job `zones` la refuserait) : « *Une durée mesurée n'est pas un test de PR : le temps de génération de Track est dans `npm run measure:generator`.* » À ajouter par un lot de la plateforme.
- Jouer le thème sur un vrai téléphone (rendu logiciel seulement ici : le coût de l'eau animée et des mouettes n'y est pas mesuré).

## Vérifié / non vérifié
Vérifié : `packages/sim` en entier (949 tests, golden compris), les tests web de pose, de terrain, de lisibilité, du bord, des modèles de voiture et du post-traitement, `tsc`, la construction, les captures (cinq vues regardées). Non vérifié : la CI (voir la PR) ; pas de musique propre au thème (`musique/` n'est pas une zone de Track).

**Pour les joueurs : rien** (thème hors rotation).
