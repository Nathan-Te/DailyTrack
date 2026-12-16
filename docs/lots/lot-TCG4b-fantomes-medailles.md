# Lot TCG4b (Track, retouche) — Des fantômes des médailles qui roulent pour de vrai

Au lot TCG4, chaque fantôme rejouait la trajectoire du pilote **accélérée ou ralentie** : le Diamant partait 8 % plus vite que le pilote dès la première seconde. **Désormais, chaque fantôme est une vraie course de la simulation**, que la voiture du joueur pourrait faire aussi, et **les seuils des médailles sont les temps de ces courses**, au pas près. Les circuits ne changent pas (mêmes graines, mêmes empreintes) ; golden et `SIM_VERSION` inchangés. Règle : `docs/track/campagne-lot-tcg4.md`, « Les fantômes des médailles ».

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?campagne`** › « Courir le 1-1 », à fond dès le départ : les quatre fantômes partent avec toi, et le Diamant ne prend de l'avance que dans les virages. Puis **`/track/?campagne&debug&ouverte`** › Coupe 8 › un circuit.

## Ce qui a changé
- **Outil `npm run campagne:fantomes -w @cdj/sim`** (hors CI, ≈ 5 min ; `packages/sim/scripts/campagne-fantomes.ts` et `fantomesCampagne.ts`) : pour chaque circuit, de 80 à 460 courses valides du pilote (`grip` de 1,2 à 0,25, `look` de 0,2 à 0,8, `cut` et `wall` si le circuit en a). **Diamant** = la plus rapide ; **Or, Argent, Bronze** = les plus proches de Diamant × 1,045, × 1,07 et × 1,13, chacune plus lente que la précédente. Le pilote décide son volant 60 fois par seconde, sur 17 crans : les rediffusions sont deux fois plus petites, et les temps changent de ± 0,02 s au plus (mesuré sur le 1-1 et le 8-5).
- **Seuils** : écrits dans `campagne-track.json` (`medailles`). **Rediffusions** : `packages/sim/src/campagne-fantomes/coupe-<n>.json`, lues par `fantomesDuCircuit` (`campagneFantomes.ts`). `campagne:choisir` n'écrit plus de seuils : on lance `campagne:fantomes` après lui.
- **Dans le jeu** : `campagne/coursesMedailles.ts` (pur, testé) rejoue les quatre courses **au même pas que la course du joueur**, interpolées comme sa voiture ; `fantomesMedailles.ts` les dessine (teinte, nom, effacement après la ligne, médaille gagnée, coupure : inchangés). « Dépassé ! » compare les avancées du joueur et de chaque fantôme sur le tracé du pilote. Le fil de travail ne rend plus que ses positions : 3 valeurs par pas au lieu de 11.
- **Retirés** : `pasDuFantome`, `pasArriveeFantome` et la lecture de la trajectoire (cap, roulis, volant…).
## Tests
- `packages/sim/test/campagne-a…e.test.ts` (cinq fichiers au lieu de quatre, de 3 à 8,5 s chacun) : chaque fantôme est rejoué par `replayRace` sur le circuit refait ; il est valide, finit exactement à son seuil, et l'ordre est Diamant < Or < Argent < Bronze.
- **Plein gaz** : pendant les 3 premières secondes, aucun fantôme ne va plus loin que la voiture plein gaz, pas après pas. La référence est la plus lointaine de deux courses plein gaz : une ligne droite à plat, et le même circuit avec le même volant. Il en faut deux, car la ligne droite seule est battue à bon droit par 8 circuits qui partent sur une plaque, un turbo ou une descente. **Témoin** (`campagne-a`) : l'ancien fantôme Diamant du 1-1 échoue à ce test.
- **Registre figé** : les rediffusions sont des données. Un changement du générateur ou du pilote ne les touche pas : le test refait le circuit (empreinte) et rejoue chaque fantôme.
- `apps/web/test/campagne.test.ts` : les courses partent de la ligne avec le joueur, sont toujours au même pas que lui, restent à moins d'1 m les unes des autres à 0,5 s, finissent à leur seuil et repartent au nouveau départ ; une rediffusion illisible est écartée. **e2e** `campagne.spec.ts` : le retard du pilote se calcule sur les nouveaux seuils ; les fantômes partent au pas 0 et finissent au temps exact de leur médaille. **`perf.spec.ts` corrigé** : sa recherche de « GTAO » / « SMAA » dans tout le JS construit trouvait ces lettres par hasard dans le base64 des rediffusions (`coupe-1`, `coupe-6`) ; elle retire d'abord les longues chaînes base64url (un vrai `SMAAPass` est toujours trouvé).

## Captures (départ du 1-1, le joueur roule comme le pilote ; outil : `CAPTURES=1 npx playwright test captures-lot-tcg4b --project=chromium` dans `apps/web`)
| 1,5 s : tout le monde ensemble | 7 s : séparés après le premier virage |
|---|---|
| ![](img/lot-TCG4b-depart.jpg) | ![](img/lot-TCG4b-virages.jpg) |

## Les 40 circuits (secondes ; « Diamant − pilote » : écart au temps du pilote automatique du registre)
| circuit | Diamant | Or | Argent | Bronze | Diamant − pilote | circuit | Diamant | Or | Argent | Bronze | Diamant − pilote |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-1 | 31,471 | 32,873 | 33,557 | 35,561 | −0,36 | 5-1 | 49,011 | 51,235 | 52,430 | 55,246 | −0,83 |
| 1-2 | 31,924 | 33,361 | 34,174 | 36,190 | −0,42 | 5-2 | 50,047 | 52,298 | 53,542 | 56,572 | −1,29 |
| 1-3 | 33,436 | 34,938 | 35,752 | 37,975 | −0,40 | 5-3 | 50,749 | 53,017 | 54,317 | 57,414 | −1,33 |
| 1-4 | 33,568 | 35,074 | 35,910 | 37,925 | −0,30 | 5-4 | 49,695 | 51,962 | 53,162 | 54,805 | −0,90 |
| 1-5 | 32,634 | 34,111 | 34,782 | 36,936 | −0,72 | 5-5 | 50,627 | 52,920 | 54,215 | 57,045 | −1,51 |
| 2-1 | 36,357 | 38,003 | 38,912 | 41,091 | −0,75 | 6-1 | 54,098 | 56,550 | 57,921 | 61,092 | −0,95 |
| 2-2 | 35,929 | 37,549 | 38,473 | 40,595 | −1,58 | 6-2 | 53,213 | 55,590 | 56,733 | 59,866 | −0,63 |
| 2-3 | 34,977 | 36,570 | 37,433 | 39,403 | −0,55 | 6-3 | 54,135 | 56,560 | 57,897 | 61,184 | −1,01 |
| 2-4 | 33,901 | 35,423 | 36,268 | 38,330 | −0,56 | 6-4 | 51,307 | 53,699 | 54,876 | 58,074 | −0,91 |
| 2-5 | 36,192 | 37,820 | 38,692 | 40,922 | −1,58 | 6-5 | 57,058 | 59,620 | 61,033 | 64,475 | −0,49 |
| 3-1 | 42,713 | 44,643 | 45,929 | 48,532 | +0,01 | 7-1 | 53,465 | 55,869 | 57,229 | 60,400 | −0,78 |
| 3-2 | 41,735 | 43,623 | 44,777 | 46,943 | −0,70 | 7-2 | 58,474 | 61,101 | 62,565 | 66,220 | −0,91 |
| 3-3 | 40,884 | 42,702 | 43,803 | 46,243 | −1,08 | 7-3 | 55,694 | 58,195 | 59,603 | 60,858 | −1,11 |
| 3-4 | 42,538 | 44,450 | 45,485 | 48,306 | −0,34 | 7-4 | 54,678 | 57,123 | 58,521 | 61,934 | −2,82 |
| 3-5 | 39,539 | 41,305 | 42,306 | 44,688 | −1,14 | 7-5 | 61,540 | 64,310 | 65,856 | 69,606 | −0,84 |
| 4-1 | 45,627 | 47,672 | 48,894 | 51,829 | −1,23 | 8-1 | 58,852 | 61,499 | 62,963 | 66,439 | −0,55 |
| 4-2 | 44,972 | 47,018 | 48,054 | 49,108 | −0,60 | 8-2 | 64,993 | 67,905 | 69,614 | 72,998 | −0,18 |
| 4-3 | 45,611 | 47,657 | 48,810 | 51,540 | −0,91 | 8-3 | 65,604 | 68,558 | 69,983 | 73,987 | −0,67 |
| 4-4 | 41,717 | 43,604 | 44,605 | 47,174 | −0,79 | 8-4 | 64,593 | 67,574 | 69,114 | 73,041 | −0,20 |
| 4-5 | 47,133 | 49,250 | 50,431 | 51,361 | −0,75 | 8-5 | 64,019 | 66,881 | 68,439 | 72,262 | −0,69 |

Le Diamant est en moyenne 0,83 s plus rapide que le pilote (de −2,82 s à +0,01 s), contre 8 % au lot TCG4. Bronze trop proche de l'Argent sur 4 circuits à sauts (4-2, 4-5, 5-4, 7-3 : × 1,09 à 1,10 au lieu de × 1,13) : aucune course plus prudente ne passe leurs sauts. Rapport complet : `docs/track/campagne-fantomes-rapport.md`.

## Taille et budgets
**Fantômes** : 8 fichiers, de 53 à 101 ko (12 à 23 ko compressés), **652 ko en tout (141 ko compressés)**. Chacun devient un morceau `coupe-<n>-…` chargé par `import()` à l'ouverture de la campagne, pour la coupe du circuit chargé seulement. **Budgets** (`node scripts/budgets.mjs`, comparé à `main`) : `track.jsCss` −12 o, `track.horsThree` −12 o, `track.miniatures` −28 o (le tracé ne garde que les positions). Aucune ligne à proposer.

## Pour les joueurs
rien (la campagne est éteinte sur Du Jour)
## Décisions pour Nathan
- **Le Diamant devient bien plus facile** : 0,83 s sous le pilote en moyenne, au lieu de 8 %. Pour le durcir, il faudrait un pilote plus rapide : la recherche n'en trouve pas (le meilleur réglage ne gagne que 1 à 5 %).
- Les 4 Bronze trop proches de l'Argent (ci-dessus) : à accepter, ou à remplacer par un réglage plus lent (par exemple un gaz bridé), qui serait un nouveau bouton du pilote.
- Les étiquettes des quatre fantômes se chevauchent au départ (capture de gauche) : à espacer plus tard, si cela gêne.
## Vérifié / pas vérifié
Vérifié en local : typecheck, tests de la campagne (sim et jeu), `legerete`, e2e `campagne.spec.ts`, construction, budgets, captures, `npm run verifier` (résultat dans la PR). Pas vérifié : le jeu sur un vrai téléphone. Le coût du rejeu de 4 courses à chaque pas est celui du Salon, qui en rejoue 6.
