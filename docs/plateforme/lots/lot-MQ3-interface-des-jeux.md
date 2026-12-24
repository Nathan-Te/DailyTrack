# Lot MQ3 — Maquettes : l'interface de Track et de Jump dans le nouveau style

Des maquettes seulement : rien ne change sous `apps/`, `packages/`, `config/`. [Track](../../track/maquettes/interface-moderne.html) · [Jump](../../jump/maquettes/interface-moderne.html) : un fichier autonome chacune, sur captures du jeu (construction de recette, Track en rendu doux). Outils : [`maquettes/outil-interface/`](../maquettes/outil-interface/) (`captures.mjs`, `assembler.mjs`, `mesurer.mjs`, `images.mjs`), écrans dans `docs/<jeu>/maquettes/outil/interface.ecrans.js`.

**Scénario de test** : télécharger les deux HTML depuis la PR, les ouvrir ; onglets 1 à 6 (ou flèches), « Côte à côte / Aujourd'hui / Proposé », ordinateur / téléphone, EN / FR, ambiance, puis les variantes du menu (1) et de l'arrivée (4). Chaque écran dit ce qui change, disparaît, et ce qui diffère sur CrazyGames.

| Track, menu (aujourd'hui / proposé) | Track, en course | Track, arrivée |
|---|---|---|
| ![](lot-MQ3/1-track-menu.jpg) | ![](lot-MQ3/2-track-course.jpg) | ![](lot-MQ3/3-track-arrivee.jpg) |
| **Jump, menu** | **Jump, arrivée** | **Jump, arrivée claire / nuit** |
| ![](lot-MQ3/4-jump-menu.jpg) | ![](lot-MQ3/5-jump-arrivee.jpg) | ![](lot-MQ3/6-jump-ambiances.jpg) |

## Décisions (maquettes validées par Nathan le 24/12)
Accord donné sur les maquettes ; les recommandations ci-dessous (après chaque →) sont retenues comme base des lots suivants.
1. **Menu : A « scène ouverte » ou B « colonne » ?** → **A** (le décor et la voiture / Jumpy restent le sujet). Avec A, **Jump : le jaune passe de Campagne à « Défi du jour »** (une seule action forte) → oui, sauf sur CrazyGames (Campagne).
2. **Arrivée : A « panneau de côté » ou B « au centre » ?** → **A** (on voit la piste, les boutons sous le pouce droit). Y ajouter « Encore 0,409 s pour l'Or » (seul élément neuf, caché par défaut dans la maquette) → oui.
3. **Les panneaux suivent-ils la lune / le soleil du portail ?** → **oui** (les plaques de course et le décor ne changent pas ; CrazyGames : claire). Les jeux ne lisent pas ce choix aujourd'hui : à brancher.
4. **Charte (§ 9, § 11) : plus de voile à rayures ni de cadres noirs** ; un aplat uni (34 % en clair, 55 % la nuit) seulement derrière un panneau qui arrête le jeu, aucun sur le menu ni le Garage ; boutons tactiles translucides ; **même habillage sur CrazyGames** (zips à retéléverser) → oui. La charte reste à toi.
5. **En course : une seule médaille visée** (la prochaine) au lieu de la liste de quatre de Jump → oui ; la liste reste sur la fiche du niveau et à l'arrivée.

À confirmer aussi en les regardant : les vignettes des niveaux de Jump deviennent des numéros ; sur téléphone, l'arrivée du défi de Jump n'affiche plus l'échelle des médailles ni « prochain niveau dans ».

## Découpage proposé (dans cet ordre)
1. **Socle, `@cdj/ui` (plateforme)** : variante douce des composants pour les jeux (sur le modèle de `composantsDoux.css`), ambiances dans les jeux, aplat à la place des rayures, plaques de course et boutons tactiles, **pastilles 1, 2, 3 du podium** (peu lisibles, U8b : portail passé de 2,0–2,9 à 4,7–7,1 ; même correction) ; charte révisée d'abord.
2. **Arrivées** (Track, Jump, en parallèle) : le moment le plus important, petit périmètre.
3. **En course** (HUD et commandes tactiles), par jeu.
4. **Menu et campagne**, par jeu.
5. **Classement, pause, réglages, jour, Garage (Track), Look (Jump)**, par jeu ; puis les zips CrazyGames.

Commun : jetons, boutons, panneaux, rangs et podium, médailles, aplat, plaques, ambiance. Propre à chaque jeu : police du titre, couleur d'action, disposition du menu et de la campagne, HUD, Garage / Look.

## Coût sur les budgets (estimation, non mesurée)
La feuille douce du portail pèse 1,6 Ko gzip : compter **+1 à +2 Ko de CSS au premier chargement** de chaque jeu, après retrait des rayures et des cadres. **Track ne l'absorbe pas** : `track.jsCss` 319 572 / 320 000 o, `track.horsThree` 171 984 / 173 000 o (construction locale hors production) → prévoir +3 Ko sur ces deux lignes, ou retirer ailleurs. Jump : 428 233 / 438 000 o, ça tient.

## Vérifié / non vérifié
- Maquettes (`mesurer.mjs`, deux ambiances, ordinateur et téléphone, FR, variantes principales) : 2 306 textes, **aucun sous 4,5 : 1 (3 en grand)**, plus bas 4,7 sur une surface, 5,9 sur le décor ; **aucune cible sous 44 px** au téléphone ; aucune erreur de page.
- **Part de l'écran prise en course, aujourd'hui → proposé** : Track 13,3 → 3,1 % (ordinateur), 21,0 → 15,2 % (téléphone) ; Jump 5,1 → 1,7 %, 19,4 → 11,5 %.
- « Aujourd'hui » est le jeu de la **recette** (la production de Track n'a pas encore le menu à tuiles).
- Non vérifié : un vrai téléphone, l'anglais écran par écran, les variantes secondaires une à une, les animations en jeu, la manette, le portrait. Les classements, pseudos et temps sont ceux de la démonstration ; « 3e sur 128 » et les seuils du défi de Jump sont illustratifs.

**Pour les joueurs** : rien.
