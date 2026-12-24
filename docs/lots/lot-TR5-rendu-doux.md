# Lot TR5 (Track) — le rendu doux sur Nuit et Volcan, puis les dix thèmes ensemble

Recette et aperçus : **dix thèmes doux**. Production : inchangée. Règle : [`docs/regles/web/rendu-doux.md`](../regles/web/rendu-doux.md).

## Essayer (aperçu de la PR : rouler, puis « Avant / Après »)
[Nuit](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?theme=nuit&debug) · [Volcan](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?theme=volcan&debug) · [Coupe 8, looping](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?campagne=8-1&debug&ouverte) · [Ville](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?theme=ville&debug) · [Banquise](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?theme=banquise&debug) · [Lagon](https://playdujour-recette--pr-454-er4mk9qx.web.app/track/?theme=lagon&debug)

## Les dix thèmes (même circuit, le 8-1 ; départ, course, obstacles)
![Les dix thèmes](img/tr5-dix-themes.jpg)

## Nuit, avant / après
![Nuit](img/tr5-nuit.jpg)

## Volcan, avant / après
![Volcan](img/tr5-volcan.jpg)

## Ce qui a changé
- **Nuit** : ciel bleu profond, étoiles, grande lune, liserés cyan et rose sur les rebords, marquage lumineux, halos sur la route, ville aux fenêtres allumées.
- **Volcan** : crépuscule rouge sombre, sol de lave, cônes à grands pans, bassins de lave au bord de la piste, rebords de basalte plus bas avec un liseré pâle.
- **Loopings et murs** : ils gardaient l'ancienne palette ; ils prennent la douce.
- **Relecture** : Ville (route foncée), Banquise (rebords plus bleus, plus d'icebergs proches, lointain plus dense), Lagon (rebords à 60 % de hauteur), Stade (rebords vert et blanc : il ressemblait au Canyon), Rallye (route moins brune).

## Triangles (ancien → doux simple / fin ; plafonds : piste 30 000 / 55 000, décor et `dense` 40 000)
| thème | piste | décor | lot `dense` |
|---|---|---|---|
| Nuit | 18 552 → 26 946 / 44 116 | 47 439 → 26 867 | 30 252 → 27 460 |
| Volcan | 10 680 → 19 140 / 37 034 | 45 931 → 28 423 | 41 850 → 18 900 |

Les huit autres restent sous les mêmes plafonds (testé).

## Lisibilité face à la route (ΔE 2000 · contraste, ancien → doux ; seuil ΔE > 12, tout passe)
| élément | Nuit | Volcan | Ville | Banquise |
|---|---|---|---|---|
| rebords, murs | 11·1,02 → 23·2,25 | 24·2,88 → **19·2,30** | 44·4,75 → 35·3,28 | 15·1,19 → 32·2,89 |
| marquage | 78·13,24 → **49·6,41** | 42·4,52 → 42·4,45 | 61·9,45 → 47·5,94 | 44·5,82 → 48·6,59 |
| plaque de boost | 83·11,15 → **66·5,40** | 48·3,70 → 49·3,64 | 65·7,39 → 55·4,64 | 51·3,65 → 53·4,13 |
| obstacles acier | 42·5,36 → **28·2,59** | 17·1,78 → 18·1,75 | 33·3,55 → 23·2,23 | 19·1,93 → 22·2,19 |
| points de passage | 61·7,80 → **43·3,78** | 36·2,59 → 38·2,55 | 35·2,80 → 22·1,76 | 33·2,30 → 36·2,61 |

Ville : contraste des points de passage 1,36 (TR4) → 1,76, acier ΔE 17 → 23. La Nuit perd du contraste parce que l'ancienne route était presque noire. Ces chiffres comparent les matières, pas les pixels éclairés.

## Poids
Premier chargement de production : **318 844 o JS + CSS, identique à `main`** (mesuré). Ce que coûtera la bascule : voir la règle.

## Vérifié / non vérifié
- Tests : `doux.test.ts` (dix thèmes : budgets, lisibilité, pose, jamais l'orange de la voiture, lave distincte de la voiture et des plaques, bascule à `false`).
- À l'écran : campagne 8-1 (looping) et 9-3, Salon (Nuit), spectateur (Volcan), sans erreur.
- `packages/sim`, générateur, golden, rediffusions, jours figés : non touchés.
- Plus de 5 captures regardées pendant la mise au point.
- **Fluidité non mesurée sur un vrai téléphone** (aucun relevé joint, rien d'allégé).

## Ce qui reste faible
- **Nuit** : les halos sur la route sont discrets ; les arrondis des rebords se voient peu sous le liseré.
- **Volcan** : les bassins près de la piste se remarquent peu à côté du grand sol de lave ; la route tire sur le prune.
- **Rallye** : le ciel vert d'eau et jaune reste un peu à part.
- **Lagon** : îlots et palmiers petits de loin.

## Pour les joueurs
rien
