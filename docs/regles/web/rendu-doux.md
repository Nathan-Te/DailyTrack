# Le rendu doux (lots TR1 à TR6)

> Renvoyé par [`apps/web/CLAUDE.md`](../../../apps/web/CLAUDE.md). Décision de Nathan (23/12) : le rendu doux devient le socle. Le Canyon est le thème de référence. **Les dix thèmes sont faits** (lots TR3 à TR5) ; reste la bascule (« Bascule en production »). Rapports : [TR1](../../lots/lot-TR1-rendu-doux.md), [TR2](../../lots/lot-TR2-rendu-doux.md), [TR3](../../lots/lot-TR3-rendu-doux.md), [TR4](../../lots/lot-TR4-rendu-doux.md), [TR5](../../lots/lot-TR5-rendu-doux.md), [TR6](../../lots/lot-TR6-voitures-douces.md).

## Socle et bascule
- **Un thème est doux s'il a sa ligne** dans `THEMES_DOUX` (`apps/web/src/scene/themesDoux.ts`), ancien sinon. Les tables d'origine (`lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts`) restent celles de l'ancien rendu ; `douxJeu.ts` pose les lignes à la place au démarrage, avec le pas de scène `doux`. Tout est chargé à la demande.
- **La bascule est faite** (lot VP1, décision de Nathan du 25/12) : `DOUX_EN_PRODUCTION = true` (`main.ts`). **Du Jour et CrazyGames ont le même rendu** (lot TR7, décision de Nathan du 28/12) : aucune option du build CrazyGames ne touche à la scène ni à l'ambiance (`test/crazygamesMemeRendu.test.ts`, et l'e2e du zip) ; `?rendu=ancien` (case de la page d'admin) rend l'ancien sur les deux. **Relevé de fluidité sur un vrai téléphone : non fait avant la bascule.**
- `?debug` : bouton « Avant / Après » ; compteur d'images avec relevé de la course (moyenne, pire seconde, niveau) et « Copier ».
- **Garde** : `apps/web/test/doux.test.ts` — les thèmes sans ligne sont identiques à l'ancien, budgets de triangles, lisibilité, jamais l'orange de la voiture.

## Les dix thèmes : une phrase chacun (l'heure, la lumière, la couleur), et à quoi on les reconnaît
| thème | phrase | reconnaissable à |
|---|---|---|
| Canyon | Fin d'après-midi chaude sous un ciel bleu ; ombres bleutées, brume pêche ; l'ocre domine. | rochers ronds à strates, mesas, blocs bleu et crème |
| Stade | Grand midi d'été : soleil haut et blanc, ombres courtes, ciel bleu franc ; le vert vif de la pelouse domine. | tribunes pleines le long de la piste, tontes, mâts |
| Campagne | Matin doux : soleil bas rosé-doré, brume claire ; le vert tendre et le blond des champs dominent. | collines rondes, arbres en boules, parcelles |
| Rallye (palette `desert`) | Fin de journée en forêt : lumière basse et ambrée, ombres longues ; le vert sombre et la terre dominent. | lisière de sapins au bord de la piste, buttes boisées, rondins |
| Ville | Fin d'après-midi : soleil doré rasant, ombres bleutées ; la pierre rose-beige et les vitres couleur du ciel dominent. | tours arrondies, fenêtres séparées par des trumeaux, dalles ; route gris-bleu |
| Lagon | Grand soleil de vacances : ciel bleu vif, sable blond ; l'eau turquoise est la vedette. | eau visible de la voiture, palmiers, îlots ronds, voiliers |
| Col (palette `alpin`) | Fin de matinée à l'air vif : soleil franc, alpages ; le vert des prés et le blanc des sommets dominent. | sommets enneigés à grands pans, sapins, chalets, télésiège |
| Banquise (palette `neige`) | Lumière froide et rasante : neige blanc cassé aux ombres bleues, glace translucide. | icebergs arrondis, igloos, manchots, cabane rouge |
| Nuit | Nuit bleue et profonde : grande lune douce, étoiles ; le bleu nuit domine, les néons percent. | liserés cyan et rose sur les rebords, marquage lumineux, tours aux fenêtres allumées, lampadaires |
| Volcan | Crépuscule rouge sombre : la lave éclaire par-dessous ; la lave est la vedette. | sol de lave, cônes à grands pans au cratère incandescent, fumées rondes, basalte, liseré pâle |

**Stade : les tribunes pleines le long de la piste sont gardées** (décision de Nathan, lot TR4). Pour le rendu doux, elles remplacent la règle du 23/10 (« la foule dans la tribune du départ seulement »), qui reste celle de l'ancien rendu.

## Formes
`douxFormes.ts` : rochers arrondis à strates larges, galets de rebord (6 m), boîtes biseautées (portique, panneaux, tribunes, barrières : ≤ 44 triangles, dans le volume d'origine), touffes, buissons (`buisson` : posé, jamais enfoncé), arbres en boules, sapins ronds, horizons (mesas, collines, forêt, tribunes, tours), nuages. `rebordDoux(…, regulier)` : blocs réguliers de couleurs alternées, moins chers en triangles. **`decor/bordDoux.ts` (`bordDePiste`)** : ce qui doit se voir de la voiture monte du sol lointain jusqu'à la route, à côté d'elle. Le biseau ne s'applique pas sous 0,25 m d'épaisseur. Règles de pose du décor inchangées (`decor-regles-de-pose-lot-37.md`) ; un galet reste au-delà du bord de la route.

**Budget (chaque thème, triangles)** : piste ≤ 30 000 au palier simple, ≤ 55 000 au palier fin ; décor ≤ 40 000 ; lot `dense` ≤ 40 000.

**Champs d'une ligne propres à certains thèmes (lot TR5)** : `lisere` (deux couleurs : bande lumineuse sur la face intérieure des rebords), `marquage` (couleur du marquage qui ne s'éteint pas), `neons` (flaques de couleur sur la route), `lune`, `rebordHaut` (part de la hauteur d'origine des rebords : présentation seule, la limite de la piste ne bouge pas), `motifSol: "lave"`, `stratesAnciennes`. Les pièces propres à la nuit sont dans `scene/douxNuit.ts`. **Les murs et loopings** sont posés hors de la scène composée (`main.ts`, `poserMurs`) : ils reçoivent la palette douce par `palette()` de `douxJeu.ts`.

**Champs d'une ligne (lot TR4)** : `motifSol: "propre"` garde le sol de l'ancien rendu (le Lagon : son eau et son sable) ; `glace` recolore la glace de la route ; `remplacer: [[ancienne, nouvelle]]` recolore des couleurs de la piste fixées par `trackMesh.ts` (la neige des bas-côtés : `SURFACE_COLORS.snow`, testé).

## Recette d'un thème, dans cet ordre
1. **Lumière** (`lumiere`, `ciel3`, `soleil`) : partir de la ligne de l'ancien. Les ombres se débouchent par l'hémisphère et l'ambiante, avec une teinte du ciel : aucune face noire.
2. **Route** : la foncer ou l'éclaircir jusqu'à ce que plaques, obstacles, marquage et points de passage restent lisibles (ΔE 2000 > 12 ; viser un contraste au moins égal à l'ancien).
3. **Rebords, bas-côtés, remblai, terre** : mêmes familles de teintes, la route doit s'en détacher.
4. **Horizon et nuages** : trois plans du plus dense au plus pâle ; la brume ne doit pas les blanchir.
5. **Décor** : un module `decor/<thème>Doux.ts`, moins d'éléments mais plus beaux.
6. **Test** : ajouter le thème aux cas de `doux.test.ts`, puis regarder départ, virage, plaques, obstacles (`e2e/captures-lot-tr5.spec.ts`, `CAPTURES=1` : même circuit, caméra de course).

## Pièges
- **La lave ne se voit pas d'elle-même** : le terrain et les rebords la cachent de la voiture. Il faut le sol dessiné (`motifSol: "lave"`), des rebords plus bas et des bassins hauts près de la route.
- Abaisser les rebords (`rebordHaut`) : le test de pose doit recevoir la même hauteur (`verifier(…, rebord)`), sinon les poteaux sont dits enterrés.
- Un rebord sombre se perd contre une route sombre : un liseré clair, jamais de la couleur de la lave ni de la voiture.
- Une route grise sous une lumière chaude se lit brune (Rallye) : la tirer vers le bleu.
- La lumière agit sur la route aussi : après toute retouche d'ambiante, refaire le tableau de lisibilité.
- L'orange de la voiture (ΔE > 12) guette les terres cuites et les couchers de soleil.
- Les halos et le blanc pur brûlent sous un soleil chaud (l'arche du point de passage) : blanc cassé, halos réduits.
- Un brun de terre foncé sur la route se lit comme un trou.
- Importer dans `douxJeu.ts` un module du premier chargement peut scinder un morceau et faire grossir le jeu : recevoir la table en paramètre, puis mesurer (`node scripts/budgets.mjs`).
- Le mode manuel des captures ne dessine pas : rendre quelques images avant la photo.
- **`installer` avant le premier `chargerDecor`** (`main.ts`) : sinon l'ancien module du décor reste en mémoire et le décor doux ne s'affiche jamais (le cas de TR2 ; testé).
- **Le décor n'est posé qu'à l'arrêt** (accueil, pause, arrivée) : une capture met le jeu en pause et attend `__cdj.decor.dansScene` ; en rendu logiciel la qualité tombe et cache le décor (`&quality=2`).
- **La route court au-dessus du sol** : ce qui est posé au sol ne se voit pas de la voiture (`bordDePiste`).
- Une boîte biseautée sans face du dessous flottait de 18 cm : ses côtés descendent maintenant jusqu'à la base.
- Une couleur foncée de rebord se fond dans la route : refaire le tableau de lisibilité après toute couleur de rebord.

- **`douxJeu.ts` relaie le décor doux champ par champ** (`aiguillage`) : un champ oublié disparaît sans erreur (lot TR4 : sans `eau`, le Lagon doux n'avait plus d'eau).
- **`boule` s'enfonce sous sa base** (faute de pose) : `buisson` pour un tas posé. Des palmes débordent sur la route : élargir `demi` dans `bordDePiste`.
- Le test de pose doit lire le relief du décor **doux** (`verifier(c, poses, decor.theme.terrain)`), pas celui de l'ancien.
- **`bordDePiste`** : `depuisBasCotes` (partir du bas-côté), `degageVirages` (rien à l'intérieur d'une courbe ni avant elle), `sel` (une suite de tirages à part), `pris` partagé entre deux appels pour ne rien superposer.
- Des fenêtres une à une dépassent le budget de la Ville : une bande par étage et un trumeau par face, sur le front de rue seulement.

## Les voitures (lot TR6)
Les dix voitures gardent leurs plans, leurs clés, leurs roues et leurs plafonds ([standard des voitures](../../lots/lot-40c-voitures-qualite/standard.md)) ; seul le dessin change.
- **Une recette, pas dix modèles** : `scene/douxVoiture.ts` (à la demande, dans `douxJeu`) pose `RENDU_DOUX.recette` (`voiture/pieces.ts`) ; `construireVoiture`, `boite`, `levre` et `roue` la lisent. **Sans elle (production, « Avant ») la voiture est celle d'avant, sommet pour sommet** (testé). `activer` suit `poserLignes`. Une nouvelle voiture n'a rien à faire de plus que son plan.
- **Caisse** : `courbes` passe par chaque clé avec une pente continue, jamais plus haut qu'elles ; un pli franc au pied du pare-brise et de la lunette, un mur droit entre deux clés à moins de 13 cm (benne, poste ouvert). `RAYONS_DOUX` arrondit flanc et épaule ; `RONDEUR` garde le pick-up, le fourgon et la compacte de rallye plus carrés.
- **Ailes** : un arc complet autour de la roue, à 1,04 m ; son sommet se tasse sous 0,9 m (au-dessus commence le toit du motif bicolore). **Phares et feux** : `ruban` les plie avec la tôle sur une grille commune ; une lampe et son boîtier coupés autrement se traversent.
- **Peinture** : `REFLET` ajoute dans le nuanceur des nappes claires fixes dans le monde (elles glissent quand la voiture tourne), tirées du ciel du thème ; une peinture mate n'en prend presque rien. Sous un ciel sombre, un fond de couleur et un liseré froid : la caisse reste lisible la Nuit. Le reflet reste **en bandes** : une nappe large voile la couleur.
- **Motifs** : ils se calculent en mètres dans le repère de la voiture ; changer la forme ne les déforme pas, mais une pièce qui passe `cadre.toit` devient « toit ».
- **Fantômes** : `new Pieces()` sans recette, jamais doux. **Vignettes du Garage** : la voiture fine quand la recette est posée.
- **Triangles** : 3 440 à 3 910 triangles au palier 1, 9 348 à 11 112 aux paliers 2 et 3 ; garder 90 de marge au palier 1. **Regarder** : `/track/vitrine/?planche=voiture` (bouton « Avant / Après » ; ses scènes gardent l'ancien décor), captures `e2e/captures-lot-tr6.spec.ts`. **Garde** : `test/voituresDouces.test.ts`.

## Ce que chaque thème garde
- **Nuit** (et Néon, palette qu'aucun thème n'utilise) : le noir du ciel et les lampes ; on arrondit, on n'éclaircit pas. La route se lit par le marquage et les rebords lumineux.
- **Volcan** : la lave qui éclaire par-dessous (hémisphère orange), le basalte noir près de la piste, le ciel sombre et la brume lointaine (`solLumineux`, `eclatDecor`, `talus`). Ne pas déboucher le basalte.
- **Banquise, Col** : la neige ne doit pas brûler (blanc cassé, ombres bleues) et la glace de piste reste distincte de la neige, de la route et de la luge (testé) ; brume courte.

## Bascule en production (étape 2 faite au lot VP1 ; les autres restent)
1. **Avant** : relevé de fluidité d'un vrai téléphone (`?debug`, « Copier »). Sous 50 images/s de moyenne, alléger d'abord la piste au palier simple.
2. `main.ts` : `DOUX_EN_PRODUCTION = true` (CrazyGames compris depuis TR7). Le rendu doux devient un module à la demande de la production : `douxJeu` ≈ 13 Ko (voitures comprises), `douxFormes` 4,8, `bordDoux` 0,8, décors doux 10,8 (gzip), soit ≈ 30 Ko chargés après le premier écran. Le premier chargement ne doit pas bouger : `node scripts/budgets.mjs` avant / après.
3. **Budgets** : `track.decor` compte les anciens décors ; y compter les décors doux (`mesureDecor`, `scripts/budgets.mjs`, zone partagée : lot de la plateforme) et poser une ligne pour `douxJeu` + `douxFormes`.
4. **Retrait de l'ancien** (lot à part, après une mise en production sans retour) : les anciens `decor/<thème>.ts` (≈ 13,5 Ko gzip à la demande, moins ce que le doux réutilise : `commun.ts`, `lagon.ts` pour l'eau, `ville.ts` pour le front de rue) ; l'aiguillage de `douxJeu.ts`, en écrivant les valeurs douces dans `lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts` (le premier chargement lit ces tables : remesurer) ; `?rendu=ancien`, « Avant / Après » et les cas « ancien » de `doux.test.ts`. Gain de premier chargement : quasi nul, le doux est à la demande.
5. **Après** : vignettes, couvertures et vidéos, une seule fois, après les voitures et la nouvelle interface.
