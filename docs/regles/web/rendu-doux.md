# Le rendu doux (lots TR1 et TR2)

> Renvoyé par [`apps/web/CLAUDE.md`](../../../apps/web/CLAUDE.md). Décision de Nathan (23/12) : le rendu doux devient le socle. Le Canyon est le thème de référence ; les neuf autres suivent la recette ci-dessous. Rapports : [TR1](../../lots/lot-TR1-rendu-doux.md), [TR2](../../lots/lot-TR2-rendu-doux.md).

## Socle et bascule
- **Un thème est doux s'il a sa ligne** dans `THEMES_DOUX` (`apps/web/src/scene/themesDoux.ts`), ancien sinon. Les tables d'origine (`lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts`) restent celles de l'ancien rendu ; `douxJeu.ts` pose les lignes à la place au démarrage, avec le pas de scène `doux`. Tout est chargé à la demande.
- **Une seule bascule** : `DOUX_EN_PRODUCTION` (`main.ts`), à `false` tant que tous les thèmes ne sont pas refaits : recette et aperçus en doux, production en ancien. `?prod` et `?rendu=ancien` (case de la page d'admin) rendent l'ancien.
- `?debug` : bouton « Avant / Après » ; compteur d'images avec relevé de la course (moyenne, pire seconde, niveau) et « Copier ».
- **Garde** : `apps/web/test/doux.test.ts` — les thèmes sans ligne sont identiques à l'ancien, budgets de triangles, lisibilité, jamais l'orange de la voiture.

## Formes
`douxFormes.ts` : rochers arrondis à strates larges, galets de rebord (6 m), boîtes biseautées (portique, panneaux, tribunes, barrières : ≤ 44 triangles, dans le volume d'origine), touffes, buissons, mesas d'horizon, nuages. Le biseau ne s'applique pas sous 0,25 m d'épaisseur. Règles de pose du décor inchangées (`decor-regles-de-pose-lot-37.md`) ; un galet reste au-delà du bord de la route.

**Budget (Canyon, triangles)** : piste ≤ 30 000 au palier simple, ≤ 55 000 au palier fin ; décor ≤ 40 000 ; lot `dense` ≤ 40 000.

## Recette d'un thème, dans cet ordre
1. **Lumière** (`lumiere`, `ciel3`, `soleil`) : partir de la ligne de l'ancien. Les ombres se débouchent par l'hémisphère et l'ambiante, avec une teinte du ciel : aucune face noire.
2. **Route** : la foncer ou l'éclaircir jusqu'à ce que plaques, obstacles, marquage et points de passage restent lisibles (ΔE 2000 > 12 ; viser un contraste au moins égal à l'ancien).
3. **Rebords, bas-côtés, remblai, terre** : mêmes familles de teintes, la route doit s'en détacher.
4. **Horizon et nuages** : trois plans du plus dense au plus pâle ; la brume ne doit pas les blanchir.
5. **Décor** : un module `decor/<thème>Doux.ts`, moins d'éléments mais plus beaux.
6. **Test** : ajouter le thème aux cas de `doux.test.ts`, puis regarder départ, virage, plaques, obstacles (`e2e/captures-lot-tr2.spec.ts`, `CAPTURES=1`).

## Pièges
- La lumière agit sur la route aussi : après toute retouche d'ambiante, refaire le tableau de lisibilité.
- L'orange de la voiture (ΔE > 12) guette les terres cuites et les couchers de soleil.
- Les halos et le blanc pur brûlent sous un soleil chaud (l'arche du point de passage) : blanc cassé, halos réduits.
- Un brun de terre foncé sur la route se lit comme un trou.
- Importer dans `douxJeu.ts` un module du premier chargement peut scinder un morceau et faire grossir le jeu : recevoir la table en paramètre, puis mesurer (`node scripts/budgets.mjs`).
- Le mode manuel des captures ne dessine pas : rendre quelques images avant la photo.

## Ce que chaque thème garde
- **Nuit, Néon** : le noir du ciel et les lampes ; on arrondit, on n'éclaircit pas. La route se lit par le marquage et les rebords lumineux.
- **Volcan** : la lave qui éclaire par-dessous (hémisphère orange), le basalte noir près de la piste, le ciel sombre et la brume lointaine (`solLumineux`, `eclatDecor`, `talus`). Ne pas déboucher le basalte.
- **Banquise** : la neige ne doit pas brûler (blanc cassé, ombres bleues) et la glace de piste reste distincte de la neige et de la route ; brume courte.
- **Stade, Campagne, Col, Ville, Rallye, Lagon** : leur heure du jour et leur sol ; seule la douceur des formes et des ombres change.
