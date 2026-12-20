# Lot TT2b (plateforme et Track, retouche) — du Port-Plage au Lagon : la mer devient le spectacle

Thème hors rotation (`/track/?theme=lagon`). Fiche : `docs/track/theme-lagon-lot-tt2.md`. **Pour les joueurs : rien** (hors rotation).

## Planche avant / après (six paires, mêmes jours et mêmes caméras que la planche de TT2)
![avant / après](img/tt2b-avant-apres.jpg)
Vignettes : `img/vignettes-lagon/` (20/12, 27/12, 05/01). Outil : `apps/web/e2e/captures-lot-tt2b.mjs`.

## Ce qui a changé
- **Renommage** Port-Plage → Lagon (`?theme=lagon`, `theme.lagon`, figures `saut-d-ilot`, `jetee-etroite`, `virages-pont`, `sous-l-arche`). **Circuits, golden, `SIM_VERSION`, `GENERATOR_VERSION` et jours figés inchangés** : mêmes tirages que le Port-Plage (essayé : plus de vide et de ponts, `terrain.test.ts` refuse).
- **La mer** (`decor/eau.ts`) : turquoise sur les hauts-fonds, bleu profond au large, écume au rivage, houles, reflets et scintillements. **Qualité 0 : dégradé + écume seulement.**
- **Le sol** : plages étroites qui plongent dans l'eau (`FormeTerrain`), sable / roche / sable mouillé.
- **Le décor** : îlots, palmiers penchés, aiguilles de roche, cabanes sur pilotis, voiliers, phare, village de pêcheurs ; **plus de murs de conteneurs** (un conteneur isolé de loin en loin) ; **arche de roche** sur la route ; horizon d'îles.
- **Bord vivant** : bouées qui dansent, gerbes d'eau au passage des ponts, fanions, mouettes, jets d'eau au décollage. Pas de variante de nuit : **le phare ne tourne pas**.

## Mesures (rendu logiciel SwiftShader, 800 × 450, médiane de 60 images — `e2e/mesure-lot-tt2b.mjs`)
| qualité | avec l'eau | sans (sol d'avant) |
|---|---|---|
| 0 | 61,5 ms | 61,6 ms |
| 1 | 83,1 ms | 81,3 ms |
| 2 | 110,0 ms | 110,8 ms |

Le coût de l'eau est **dans le bruit de la mesure** (±2 ms), y compris au niveau le plus bas. Budgets (octets compressés) : `track.decor` 21 803 / 22 Ko, `track.horsThree` 164 480 / 166 Ko, `track.bord` 6 375 / 7 Ko : **aucun relèvement** (`track.decor` n'a plus que 197 o de marge : le prochain thème devra en demander).

## Tests
`decorPose` (arche, bouées, 64 circuits sans faute), `terrain`, `bord` (bouées, gerbes), `persoLisibilite` (nouveau : la mer du large ; la mer turquoise a été éclaircie vers le vert pour garder ΔE > 12 de « Lagon »), figures et circuits du Lagon (`lagon.test.ts`). La ligne de `docs/regles/racine/tests-et-ci.md` sur les durées mesurées est ajoutée.

## À vérifier sur un vrai téléphone (non fait ici)
Le rendu logiciel ne dit rien d'un processeur graphique mobile : regarder la **fluidité au niveau 1 et 2** (houles, scintillements, halo), la lisibilité du **liseré sur le sable**, et si les **gerbes** (768 points au plus) gênent en bas de gamme.

## Scénario pour Nathan
Sur l'aperçu de la PR : `/track/?theme=lagon`, deux circuits, sauter d'un îlot à l'autre, tomber une fois à l'eau ; `?theme=lagon&seed=2027-01-05` pour la vue de la planche ; voir la planche.

## CI
Premier run (50554206104) : tout vert sauf `e2e/tactile.spec.ts:79` (Pixel 7, « pause, reprise… » : tick attendu > 171, reçu 151 dans les 5 s) — un circuit `spec` du Stade, sans rapport avec le Lagon, passé en local (18,8 s) : lenteur de la machine de CI ; ce README repousse une fois, comme la règle d'arrêt le demande.

## Limites connues
Trois vues sur six (pont, saut, îlots) montrent encore beaucoup de sable à l'intérieur des virages : la mer domine surtout sur les ponts et les droites ouvertes. Les vues ne sont pas toutes regardées à l'œil (cinq images vues, le reste par les tests).
